<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AuthorizesAdminPermissions;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Modules\Blog\Models\Post;
use Modules\Media\Services\MediaService;
use Spatie\Activitylog\Models\Activity;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class UserController extends Controller
{
    use AuthorizesAdminPermissions;

    /**
     * Allowed user account statuses.
     */
    private const STATUSES = ['active', 'inactive', 'suspended'];

    /**
     * Hierarchical display order for built-in Spatie roles.
     */
    private const ROLE_ORDER = [
        'Super Admin' => 1,
        'Admin' => 2,
        'Editor' => 3,
        'Author' => 4,
        'Moderator' => 5,
        'Subscriber' => 6,
    ];

    /**
     * Display paginated users with search/role/status filtering and Spatie roles & RBAC matrix.
     */
    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['access dashboard', 'manage users', 'manage roles'], 'You do not have permission to view users and roles.')) {
            return $denied;
        }

        $view = $request->query('view') === 'trash' ? 'trash' : 'active';
        $search = trim((string) $request->query('search', ''));
        $roleFilter = trim((string) $request->query('role', ''));
        $statusFilter = trim((string) $request->query('status', ''));

        $query = ($view === 'trash' ? User::onlyTrashed() : User::query())->with('roles');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($roleFilter !== '') {
            $query->whereHas('roles', function ($q) use ($roleFilter) {
                $q->where('name', $roleFilter);
            });
        }

        if (in_array($statusFilter, self::STATUSES, true)) {
            $query->where('status', $statusFilter);
        }

        $users = $query->latest()->paginate(15)->withQueryString();
        $roles = Role::with('permissions')
            ->get()
            ->sortBy(fn (Role $role) => sprintf('%02d-%s', self::ROLE_ORDER[$role->name] ?? 99, $role->name))
            ->values();
        $permissions = Permission::orderBy('id')->get();
        $rolePermissionTable = config('permission.table_names.role_has_permissions', 'role_has_permissions');

        $totalUsers = User::count();
        $activeUsers = User::where('status', 'active')->count();
        $inactiveUsers = User::where('status', '!=', 'active')->count();
        $trashCount = User::onlyTrashed()->count();

        return view('admin.users.index', compact(
            'users',
            'roles',
            'permissions',
            'rolePermissionTable',
            'view',
            'search',
            'roleFilter',
            'statusFilter',
            'totalUsers',
            'activeUsers',
            'inactiveUsers',
            'trashCount'
        ));
    }

    /**
     * Toggle a single role-permission assignment directly in the Spatie RBAC database tables.
     */
    public function togglePermission(Request $request)
    {
        $actor = $request->user();
        if (!$actor || (!$actor->hasRole('Super Admin') && !$actor->hasRole('Admin') && !$actor->can('manage roles'))) {
            return response()->json([
                'message' => 'You do not have permission to modify RBAC role capabilities.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'role_id' => ['required', 'integer', 'exists:roles,id'],
            'permission_id' => ['required', 'integer', 'exists:permissions,id'],
            'enabled' => ['required', 'boolean'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => $validator->errors()->first() ?: 'Invalid RBAC toggle payload.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $validated = $validator->validated();

        $role = Role::findOrFail($validated['role_id']);
        $permission = Permission::findOrFail($validated['permission_id']);
        $enabled = (bool) $validated['enabled'];

        if ($role->name === 'Super Admin') {
            return response()->json([
                'message' => 'Super Admin implicitly holds all permissions and cannot be modified.',
            ], 422);
        }

        // Prevent non-Super-Admin users from locking themselves out of role management.
        if (!$actor->hasRole('Super Admin') && !$enabled && $permission->name === 'manage roles' && $actor->hasRole($role->name)) {
            return response()->json([
                'message' => 'You cannot revoke "manage roles" from your own active role.',
            ], 422);
        }

        if ($enabled) {
            $role->givePermissionTo($permission);
        } else {
            $role->revokePermissionTo($permission);
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
        $role->load('permissions');

        if (Schema::hasTable('activity_log')) {
            activity('rbac')
                ->causedBy($actor)
                ->performedOn($role)
                ->withProperties([
                    'role' => $role->name,
                    'permission' => $permission->name,
                    'enabled' => $enabled,
                    'ip' => $request->ip(),
                ])
                ->event($enabled ? 'permission_granted' : 'permission_revoked')
                ->log(($enabled ? 'Granted' : 'Revoked') . " \"{$permission->name}\" on role \"{$role->name}\"");
        }

        $previewNames = $role->permissions->take(4)->pluck('name')->implode(', ');

        return response()->json([
            'status' => 'ok',
            'role_id' => $role->id,
            'role_name' => $role->name,
            'permission_id' => $permission->id,
            'permission_name' => $permission->name,
            'enabled' => $role->hasPermissionTo($permission),
            'role_permission_count' => $role->permissions->count(),
            'role_permission_preview' => ($previewNames ?: 'Full access or custom scope') . ($role->permissions->count() > 4 ? '...' : ''),
            'message' => ($enabled ? 'Granted' : 'Revoked') . " \"{$permission->name}\" for {$role->name}.",
        ]);
    }

    /**
     * Show the create user form.
     */
    public function create(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage users'], 'You do not have permission to create user accounts.')) {
            return $denied;
        }

        $roles = Role::orderBy('name')->get();
        $statuses = self::STATUSES;

        return view('admin.users.create', compact('roles', 'statuses'));
    }

    /**
     * Store a newly created user account and assign Spatie roles.
     */
    public function store(Request $request, MediaService $mediaService)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage users'], 'You do not have permission to create user accounts.')) {
            return $denied;
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:255', 'alpha_dash', 'unique:users,username'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::defaults()],
            'status' => ['required', Rule::in(self::STATUSES)],
            'roles' => ['nullable', 'array'],
            'roles.*' => ['string', 'exists:roles,name'],
            'website' => ['nullable', 'url', 'max:255'],
            'bio' => ['nullable', 'string', 'max:2000'],
            'avatar' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
        ]);

        $requestedRoles = $validated['roles'] ?? [];
        if (in_array('Super Admin', $requestedRoles, true) && !$request->user()->hasRole('Super Admin')) {
            abort(403, 'Only Super Admin may assign the Super Admin role.');
        }

        $avatarUrl = null;
        if ($request->hasFile('avatar')) {
            $media = $mediaService->upload($request->file('avatar'), null, $request->user()?->id);
            $avatarUrl = $media->url;
        }

        $user = User::create([
            'name' => $validated['name'],
            'username' => $validated['username'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'status' => $validated['status'],
            'website' => $validated['website'] ?? null,
            'bio' => $validated['bio'] ?? null,
            'avatar' => $avatarUrl,
        ]);

        $user->syncRoles($validated['roles'] ?? []);

        return redirect()
            ->route('admin.users.index')
            ->with('success', "User \"{$user->name}\" created successfully.");
    }

    /**
     * Show detailed view for a single user.
     */
    public function show(Request $request, User $user)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage users', 'manage roles'], 'You do not have permission to inspect user profiles.')) {
            return $denied;
        }

        $user->load('roles.permissions');

        $postsCount = Schema::hasTable('posts')
            ? Post::where('author_id', $user->id)->count()
            : 0;
        $publishedPostsCount = Schema::hasTable('posts')
            ? Post::where('author_id', $user->id)->where('status', 'published')->count()
            : 0;
        $recentPosts = Schema::hasTable('posts')
            ? Post::with('categories')->where('author_id', $user->id)->latest()->limit(6)->get()
            : collect();

        $userActivities = Schema::hasTable('activity_log')
            ? Activity::where(function ($q) use ($user) {
                $q->where('causer_id', $user->id)
                    ->orWhere(fn ($sq) => $sq->where('subject_type', User::class)->where('subject_id', $user->id));
            })->latest()->limit(8)->get()
            : collect();

        return view('admin.users.show', compact(
            'user',
            'postsCount',
            'publishedPostsCount',
            'recentPosts',
            'userActivities'
        ));
    }

    /**
     * Show the edit user form.
     */
    public function edit(Request $request, User $user)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage users'], 'You do not have permission to edit user accounts.')) {
            return $denied;
        }

        if ($user->hasRole('Super Admin') && !$request->user()->hasRole('Super Admin')) {
            abort(403, 'Only Super Admin may edit a Super Admin account.');
        }

        $user->load('roles');
        $roles = Role::orderBy('name')->get();
        $statuses = self::STATUSES;

        return view('admin.users.edit', compact('user', 'roles', 'statuses'));
    }

    /**
     * Update an existing user and sync roles.
     */
    public function update(Request $request, User $user, MediaService $mediaService)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage users'], 'You do not have permission to update user accounts.')) {
            return $denied;
        }

        if ($user->hasRole('Super Admin') && !$request->user()->hasRole('Super Admin')) {
            abort(403, 'Only Super Admin may update a Super Admin account.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:255', 'alpha_dash', Rule::unique('users', 'username')->ignore($user->id)],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['nullable', 'confirmed', Password::defaults()],
            'status' => ['required', Rule::in(self::STATUSES)],
            'roles' => ['nullable', 'array'],
            'roles.*' => ['string', 'exists:roles,name'],
            'website' => ['nullable', 'url', 'max:255'],
            'bio' => ['nullable', 'string', 'max:2000'],
            'avatar' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
            'remove_avatar' => ['nullable', 'boolean'],
        ]);

        if ($user->id === $request->user()?->id && $validated['status'] !== 'active') {
            return back()
                ->withInput()
                ->with('error', 'You cannot deactivate or suspend your own currently logged-in account.');
        }

        $data = [
            'name' => $validated['name'],
            'username' => $validated['username'],
            'email' => $validated['email'],
            'status' => $validated['status'],
            'website' => $validated['website'] ?? null,
            'bio' => $validated['bio'] ?? null,
        ];

        if (!empty($validated['password'])) {
            $data['password'] = Hash::make($validated['password']);
        }

        if ($request->boolean('remove_avatar')) {
            $data['avatar'] = null;
        }
        if ($request->hasFile('avatar')) {
            $media = $mediaService->upload($request->file('avatar'), null, $request->user()?->id);
            $data['avatar'] = $media->url;
        }

        $requestedRoles = $validated['roles'] ?? [];
        if (in_array('Super Admin', $requestedRoles, true) && !$request->user()->hasRole('Super Admin')) {
            abort(403, 'Only Super Admin may assign the Super Admin role.');
        }

        $user->update($data);
        $user->syncRoles($requestedRoles);

        return redirect()
            ->route('admin.users.index')
            ->with('success', "User \"{$user->name}\" updated successfully.");
    }

    /**
     * Delete a user account (excluding the currently authenticated user).
     */
    public function destroy(Request $request, User $user)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage users'], 'You do not have permission to delete user accounts.')) {
            return $denied;
        }

        if ($user->hasRole('Super Admin') && !$request->user()->hasRole('Super Admin')) {
            abort(403, 'Only Super Admin may delete a Super Admin account.');
        }

        if ($user->id === $request->user()?->id) {
            return redirect()
                ->route('admin.users.index')
                ->with('error', 'You cannot delete your currently authenticated account.');
        }

        $name = $user->name;
        $user->delete();

        return redirect()
            ->route('admin.users.index')
            ->with('success', "User \"{$name}\" moved to Trash.");
    }

    /**
     * Restore a soft-deleted user account from Trash.
     */
    public function restore(Request $request, int $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage users'], 'You do not have permission to restore user accounts.')) {
            return $denied;
        }

        $user = User::onlyTrashed()->findOrFail($id);
        if ($user->hasRole('Super Admin') && !$request->user()->hasRole('Super Admin')) {
            abort(403, 'Only Super Admin may restore a Super Admin account.');
        }

        $user->restore();

        return redirect()
            ->route('admin.users.index', ['view' => 'trash'])
            ->with('success', "User \"{$user->name}\" restored successfully.");
    }

    /**
     * Permanently delete a trashed user account.
     */
    public function forceDelete(Request $request, int $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage users'], 'You do not have permission to permanently delete user accounts.')) {
            return $denied;
        }

        $user = User::onlyTrashed()->findOrFail($id);
        if ($user->hasRole('Super Admin') && !$request->user()->hasRole('Super Admin')) {
            abort(403, 'Only Super Admin may permanently delete a Super Admin account.');
        }

        if ($user->id === $request->user()?->id) {
            return redirect()
                ->route('admin.users.index', ['view' => 'trash'])
                ->with('error', 'You cannot permanently delete your currently authenticated account.');
        }

        $name = $user->name;
        $user->forceDelete();

        return redirect()
            ->route('admin.users.index', ['view' => 'trash'])
            ->with('success', "User \"{$name}\" permanently deleted.");
    }
}
