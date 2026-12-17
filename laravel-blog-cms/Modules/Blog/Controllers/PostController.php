<?php

namespace Modules\Blog\Controllers;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\WorkspaceNotification;
use App\Support\AuthorizesAdminPermissions;
use App\Support\WebhookDispatcher;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Modules\Blog\Models\Post;
use Modules\Blog\Models\Category;
use Modules\Blog\Models\Tag;
use Modules\Blog\Models\PostRevision;
use Modules\SEO\Models\SEO;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Modules\Blog\Models\PostEngagement;

class PostController extends Controller
{
    use AuthorizesAdminPermissions;

    /**
     * Display a listing of posts.
     */
    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['create posts', 'edit posts', 'edit any posts', 'publish posts', 'delete posts', 'delete any posts'], 'You do not have permission to view posts.')) {
            return $denied;
        }

        $query = Post::with(['author', 'categories'])->latest();
        $status = $request->query('status');

        if ($status === 'trash') {
            $query->onlyTrashed();
        } elseif ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        // Search term
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('content', 'like', "%{$search}%");
            });
        }

        $posts = $query->paginate(15)->withQueryString();
        $activeCount = Post::count();
        $trashCount = Post::onlyTrashed()->count();

        return view('admin.posts.index', compact('posts', 'status', 'activeCount', 'trashCount'));
    }

    /**
     * Show the form for creating a new post.
     */
    public function create(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['create posts'], 'You do not have permission to create posts.')) {
            return $denied;
        }

        $categories = Category::where('status', 'active')->orderBy('name')->get();
        $tags = Tag::orderBy('name')->get();
        $reviewers = User::orderBy('name')->get(['id', 'name', 'email']);
        return view('admin.posts.create', compact('categories', 'tags', 'reviewers'));
    }

    /**
     * Store a newly created post.
     */
    public function store(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['create posts'], 'You do not have permission to create posts.')) {
            return $denied;
        }

        $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255',
            'content' => 'required|string',
            'excerpt' => 'nullable|string',
            'status' => 'required|in:draft,pending,scheduled,published,archived',
            'visibility' => 'required|in:public,private,password',
            'password' => [
                'nullable',
                'string',
                Rule::requiredIf(fn () => $request->visibility === 'password' && empty($post->password)),
            ],
            'published_at' => 'nullable|date',
            'expires_at' => 'nullable|date',
            'assigned_to' => 'nullable|exists:users,id',
            'review_notes' => 'nullable|string|max:2000',
            'categories' => 'nullable|array',
            'categories.*' => 'exists:categories,id',
            'tags' => 'nullable|array',
            'tags.*' => 'exists:tags,id',
            'featured_image' => 'nullable|string', // URL/Path from Media Picker
            'featured' => 'nullable|boolean',
            'allow_comments' => 'nullable|boolean',
            'locale' => 'nullable|in:en,es,fr,de,ar,bn',
        ]);

        [$status, $publishedAt] = $this->resolvePublishSchedule($request);

        if (in_array($status, ['published', 'scheduled'], true) && !$this->userHasAdminAccess($request, ['publish posts'])) {
            abort(403, 'You do not have permission to publish posts.');
        }

        $slug = $this->resolveUniquePostSlug($request->slug ?: $request->title);

        $post = DB::transaction(function () use ($request, $slug, $status, $publishedAt) {
            $created = Post::create([
                'title' => $request->title,
                'slug' => $slug,
                'content' => $request->content,
                'excerpt' => $request->excerpt,
                'status' => $status,
                'visibility' => $request->visibility,
                'password' => $request->visibility === 'password' && $request->filled('password')
                    ? Hash::make((string) $request->password)
                    : null,
                'published_at' => $publishedAt,
                'expires_at' => $request->filled('expires_at') ? Carbon::parse((string) $request->expires_at, config('app.timezone', 'UTC')) : null,
                'featured_image' => $request->featured_image,
                'featured' => $request->has('featured'),
                'allow_comments' => $request->has('allow_comments'),
                'locale' => $request->input('locale', 'en'),
                'translation_group' => (string) Str::uuid(),
                'author_id' => auth()->id(),
                'assigned_to' => $request->filled('assigned_to') ? (int) $request->assigned_to : null,
                'review_notes' => $request->review_notes,
            ]);

            if ($created->assigned_to && $created->assigned_to !== auth()->id() && Schema::hasTable('workspace_notifications')) {
                WorkspaceNotification::create([
                    'user_id' => $created->assigned_to,
                    'title' => 'Editorial Review Assigned',
                    'message' => '"' . $created->title . '" was assigned to you for review.',
                    'type' => 'info',
                    'icon' => 'bi-clipboard-check',
                    'url' => route('admin.posts.edit', $created->id),
                ]);
            }

            if ($request->filled('categories')) {
                $created->categories()->sync($request->categories);
            }
            if ($request->filled('tags')) {
                $created->tags()->sync($request->tags);
            }

            PostRevision::create([
                'post_id' => $created->id,
                'author_id' => auth()->id(),
                'title' => $created->title,
                'content' => $created->content,
                'excerpt' => $created->excerpt,
            ]);

            SEO::create([
                'model_type' => Post::class,
                'model_id' => $created->id,
                'meta_title' => $request->input('meta_title') ?? $created->title,
                'meta_description' => $request->input('meta_description') ?? $created->excerpt,
                'keywords' => $request->input('keywords'),
                'canonical' => $request->input('canonical'),
                'og_image' => $created->featured_image,
            ]);

            return $created;
        });

        if ($post->status === 'published' && $post->visibility === 'public') {
            WebhookDispatcher::dispatch('post.published', [
                'id' => $post->id,
                'title' => $post->title,
                'slug' => $post->slug,
                'url' => route('frontend.posts.show', $post->slug),
            ]);
        }

        return redirect()->route('admin.posts.index')->with('success', 'Post created successfully.');
    }

    /**
     * Show detailed post preview and engagement stats in admin.
     */
    public function show(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['create posts', 'edit posts', 'edit any posts', 'publish posts', 'delete posts', 'delete any posts'], 'You do not have permission to view this post.')) {
            return $denied;
        }

        $post = Post::with(['author', 'categories', 'seo'])->where('id', $id)->orWhere('slug', $id)->firstOrFail();

        if ($post->author_id !== $request->user()->id && !$this->userHasAdminAccess($request, ['edit any posts', 'publish posts'])) {
            abort(403, 'You do not have permission to inspect another author\'s post.');
        }

        $engagementStats = [
            'unique_visitors' => 0,
            'avg_read_time' => '0m 0s',
            'avg_scroll_depth' => 0,
        ];

        if (Schema::hasTable('post_engagements')) {
            $agg = PostEngagement::where('post_id', $post->id)
                ->selectRaw('COUNT(*) as unique_visitors, COALESCE(AVG(read_seconds), 0) as avg_read_seconds, COALESCE(AVG(max_scroll_depth), 0) as avg_scroll_depth')
                ->first();

            $engagementStats = [
                'unique_visitors' => (int) ($agg->unique_visitors ?? 0),
                'avg_read_time' => PostEngagement::formatDuration($agg->avg_read_seconds ?? 0),
                'avg_scroll_depth' => min(100, max(0, (int) round((float) ($agg->avg_scroll_depth ?? 0)))),
            ];
        }

        return view('admin.posts.show', compact('post', 'engagementStats'));
    }

    /**
     * Show the form for editing a post.
     */
    public function edit(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['edit posts', 'edit any posts'], 'You do not have permission to edit posts.')) {
            return $denied;
        }

        $post = Post::with(['categories', 'tags', 'revisions', 'seo'])->findOrFail($id);
        if ($post->author_id !== $request->user()->id && !$this->userHasAdminAccess($request, ['edit any posts'])) {
            abort(403, 'You do not have permission to edit another author\'s post.');
        }

        $categories = Category::where('status', 'active')->orderBy('name')->get();
        $tags = Tag::orderBy('name')->get();
        $reviewers = User::orderBy('name')->get(['id', 'name', 'email']);
        $translations = $post->translation_group
            ? Post::where('translation_group', $post->translation_group)->where('id', '!=', $post->id)->get(['id', 'title', 'locale', 'status', 'slug'])
            : collect();

        return view('admin.posts.edit', compact('post', 'categories', 'tags', 'reviewers', 'translations'));
    }

    /**
     * Update the post.
     */
    public function update(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['edit posts', 'edit any posts'], 'You do not have permission to update posts.')) {
            return $denied;
        }

        $post = Post::findOrFail($id);
        if ($post->author_id !== $request->user()->id && !$this->userHasAdminAccess($request, ['edit any posts'])) {
            abort(403, 'You do not have permission to update another author\'s post.');
        }

        $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255',
            'content' => 'required|string',
            'excerpt' => 'nullable|string',
            'status' => 'required|in:draft,pending,scheduled,published,archived',
            'visibility' => 'required|in:public,private,password',
            'password' => [
                'nullable',
                'string',
                Rule::requiredIf(fn () => $request->visibility === 'password' && empty($post->password)),
            ],
            'published_at' => 'nullable|date',
            'expires_at' => 'nullable|date',
            'assigned_to' => 'nullable|exists:users,id',
            'review_notes' => 'nullable|string|max:2000',
            'categories' => 'nullable|array',
            'categories.*' => 'exists:categories,id',
            'tags' => 'nullable|array',
            'tags.*' => 'exists:tags,id',
            'featured_image' => 'nullable|string',
            'featured' => 'nullable|boolean',
            'allow_comments' => 'nullable|boolean',
            'locale' => 'nullable|in:en,es,fr,de,ar,bn',
        ]);

        [$status, $publishedAt] = $this->resolvePublishSchedule($request);

        if (in_array($status, ['published', 'scheduled'], true) && !$this->userHasAdminAccess($request, ['publish posts'])) {
            abort(403, 'You do not have permission to publish posts.');
        }

        $slug = $this->resolveUniquePostSlug($request->slug ?: $request->title, (int) $post->id);
        $wasPublished = $post->status === 'published';

        DB::transaction(function () use ($request, $post, $slug, $status, $publishedAt) {
            if ($post->content !== $request->content || $post->title !== $request->title) {
                PostRevision::create([
                    'post_id' => $post->id,
                    'author_id' => auth()->id(),
                    'title' => $post->title,
                    'content' => $post->content,
                    'excerpt' => $post->excerpt,
                ]);
            }

            $hashedPassword = match (true) {
                $request->visibility !== 'password' => null,
                $request->filled('password') => Hash::make((string) $request->password),
                default => $post->password,
            };

            $previousAssignee = $post->assigned_to;

            $post->update([
                'title' => $request->title,
                'slug' => $slug,
                'content' => $request->content,
                'excerpt' => $request->excerpt,
                'status' => $status,
                'visibility' => $request->visibility,
                'password' => $hashedPassword,
                'published_at' => $publishedAt,
                'expires_at' => $request->filled('expires_at') ? Carbon::parse((string) $request->expires_at, config('app.timezone', 'UTC')) : null,
                'featured_image' => $request->featured_image,
                'featured' => $request->has('featured'),
                'allow_comments' => $request->has('allow_comments'),
                'locale' => $request->input('locale', $post->locale ?? 'en'),
                'translation_group' => $post->translation_group ?: (string) Str::uuid(),
                'assigned_to' => $request->filled('assigned_to') ? (int) $request->assigned_to : null,
                'review_notes' => $request->review_notes,
            ]);

            if ($post->assigned_to && $post->assigned_to !== $previousAssignee && $post->assigned_to !== auth()->id() && Schema::hasTable('workspace_notifications')) {
                WorkspaceNotification::create([
                    'user_id' => $post->assigned_to,
                    'title' => 'Editorial Review Assigned',
                    'message' => '"' . $post->title . '" was assigned to you for review.',
                    'type' => 'info',
                    'icon' => 'bi-clipboard-check',
                    'url' => route('admin.posts.edit', $post->id),
                ]);
            }

            $post->categories()->sync($request->categories ?? []);
            $post->tags()->sync($request->tags ?? []);

            $seo = SEO::firstOrNew([
                'model_type' => Post::class,
                'model_id' => $post->id,
            ]);

            $seo->fill([
                'meta_title' => $request->input('meta_title') ?? $post->title,
                'meta_description' => $request->input('meta_description') ?? $post->excerpt,
                'keywords' => $request->input('keywords'),
                'canonical' => $request->input('canonical'),
                'og_image' => $post->featured_image,
            ])->save();
        });

        if (!$wasPublished && $post->fresh()->status === 'published' && $post->fresh()->visibility === 'public') {
            WebhookDispatcher::dispatch('post.published', [
                'id' => $post->id,
                'title' => $post->title,
                'slug' => $post->slug,
                'url' => route('frontend.posts.show', $post->slug),
            ]);
        }

        return redirect()->route('admin.posts.index')->with('success', 'Post updated successfully.');
    }

    /**
     * Soft delete a post.
     */
    public function destroy(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['delete posts', 'delete any posts'], 'You do not have permission to delete posts.')) {
            return $denied;
        }

        $post = Post::findOrFail($id);
        if ($post->author_id !== $request->user()->id && !$this->userHasAdminAccess($request, ['delete any posts'])) {
            abort(403, 'You do not have permission to delete another author\'s post.');
        }

        $post->delete();

        return redirect()->route('admin.posts.index')->with('success', 'Post moved to Trash.');
    }

    /**
     * Copy / duplicate a post as a draft.
     */
    public function copy(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['create posts'], 'You do not have permission to duplicate posts.')) {
            return $denied;
        }

        $post = Post::withTrashed()->findOrFail($id);
        if ($post->author_id !== $request->user()->id && !$this->userHasAdminAccess($request, ['edit any posts'])) {
            abort(403, 'You do not have permission to duplicate another author\'s post.');
        }

        // Replicate post
        $newPost = $post->replicate();
        $newPost->uuid = (string) Str::uuid();
        $newPost->title = $post->title . ' (Copy)';
        $newPost->slug = Str::slug($newPost->title) . '-' . Str::random(4);
        $newPost->status = 'draft';
        $newPost->published_at = null;
        $newPost->views = 0;
        $newPost->likes = 0;
        $newPost->shares = 0;
        $newPost->save();

        // Sync categories and tags
        $newPost->categories()->sync($post->categories->pluck('id'));
        $newPost->tags()->sync($post->tags->pluck('id'));

        // Copy polymorphic SEO
        if ($post->seo) {
            $newSeo = $post->seo->replicate();
            $newSeo->model_id = $newPost->id;
            $newSeo->save();
        }

        // Copy revisions
        PostRevision::create([
            'post_id' => $newPost->id,
            'author_id' => auth()->id(),
            'title' => $newPost->title,
            'content' => $newPost->content,
            'excerpt' => $newPost->excerpt,
        ]);

        return redirect()->route('admin.posts.index')->with('success', 'Post duplicated as a draft successfully.');
    }

    /**
     * Handle bulk actions for posts.
     */
    public function bulk(Request $request)
    {
        $action = $request->input('action');
        $postIds = $request->input('post_ids', []);

        if (empty($postIds)) {
            return back()->with('error', 'No posts selected.');
        }

        if ($action === 'publish') {
            $this->authorizeAdmin($request, ['publish posts'], 'You do not have permission to publish posts.');
        } elseif ($action === 'draft') {
            $this->authorizeAdmin($request, ['edit posts', 'edit any posts'], 'You do not have permission to update posts.');
        } elseif (in_array($action, ['delete', 'restore', 'force_delete'], true)) {
            $this->authorizeAdmin($request, ['delete posts', 'delete any posts'], 'You do not have permission to delete posts.');
        }

        $posts = Post::withTrashed()->whereIn('id', $postIds)->get();
        $canAny = in_array($action, ['publish', 'draft'], true)
            ? $this->userHasAdminAccess($request, ['edit any posts', 'publish posts'])
            : $this->userHasAdminAccess($request, ['delete any posts']);

        if (!$canAny && $posts->contains(fn (Post $p) => $p->author_id !== $request->user()->id)) {
            abort(403, 'You do not have permission to run bulk actions on other authors\' posts.');
        }

        switch ($action) {
            case 'publish':
                foreach ($posts as $post) {
                    $post->update([
                        'status' => 'published',
                        'published_at' => $post->published_at ?: now()
                    ]);
                }
                $msg = 'Selected posts published successfully.';
                break;

            case 'draft':
                foreach ($posts as $post) {
                    $post->update(['status' => 'draft']);
                }
                $msg = 'Selected posts reverted to drafts.';
                break;

            case 'delete':
                foreach ($posts as $post) {
                    $post->delete(); // Soft delete
                }
                $msg = 'Selected posts moved to Trash.';
                break;

            case 'restore':
                foreach ($posts as $post) {
                    $post->restore();
                }
                $msg = 'Selected posts restored successfully.';
                break;

            case 'force_delete':
                foreach ($posts as $post) {
                    // Delete SEO
                    if ($post->seo) {
                        $post->seo->delete();
                    }
                    // Detach relations
                    $post->categories()->detach();
                    $post->tags()->detach();
                    $post->forceDelete();
                }
                $msg = 'Selected posts permanently deleted.';
                break;

            default:
                return back()->with('error', 'Invalid bulk action.');
        }

        return back()->with('success', $msg);
    }

    protected function resolvePublishSchedule(Request $request): array
    {
        $timezone = config('app.timezone', 'UTC');
        $now = Carbon::now($timezone);
        $status = (string) $request->status;
        $publishedAt = $request->filled('published_at')
            ? Carbon::parse((string) $request->published_at, $timezone)
            : null;

        if ($status === 'scheduled') {
            if (! $publishedAt) {
                throw ValidationException::withMessages([
                    'published_at' => 'Please select a publish date and time for a scheduled post.',
                ]);
            }

            if ($publishedAt->lessThanOrEqualTo($now)) {
                $status = 'published';
            }
        } elseif ($status === 'published') {
            if ($publishedAt && $publishedAt->greaterThan($now)) {
                $status = 'scheduled';
            } elseif (! $publishedAt) {
                $publishedAt = $now;
            }
        }

        return [$status, $publishedAt];
    }

    protected function resolveUniquePostSlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'post';
        $candidate = $base;
        $suffix = 2;

        while (
            Post::withTrashed()
                ->where('slug', $candidate)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $candidate = "{$base}-{$suffix}";
            $suffix++;
        }

        return $candidate;
    }

    /**
     * Render the monthly Editorial Content Scheduling Calendar.
     */
    public function calendar(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['create posts', 'edit posts', 'edit any posts', 'publish posts'], 'You do not have permission to view the editorial calendar.')) {
            return $denied;
        }

        $timezone = config('app.timezone', 'UTC');
        $monthParam = trim((string) $request->query('month', ''));

        try {
            $cursor = preg_match('/^\d{4}-\d{2}$/', $monthParam)
                ? Carbon::createFromFormat('Y-m', $monthParam, $timezone)->startOfMonth()
                : Carbon::now($timezone)->startOfMonth();
        } catch (\Throwable) {
            $cursor = Carbon::now($timezone)->startOfMonth();
        }

        $startOfGrid = (clone $cursor)->startOfWeek(Carbon::SUNDAY);
        $endOfGrid = (clone $cursor)->endOfMonth()->endOfWeek(Carbon::SATURDAY);

        $calendarPosts = Post::with(['author', 'assignee'])
            ->where(function ($q) use ($startOfGrid, $endOfGrid) {
                $q->whereBetween('published_at', [$startOfGrid, $endOfGrid])
                    ->orWhere(function ($q2) use ($startOfGrid, $endOfGrid) {
                        $q2->whereNull('published_at')
                            ->whereBetween('created_at', [$startOfGrid, $endOfGrid]);
                    });
            })
            ->orderBy('published_at')
            ->get();

        $postsByDay = [];
        foreach ($calendarPosts as $item) {
            $dateKey = ($item->published_at ?? $item->created_at)->timezone($timezone)->format('Y-m-d');
            $postsByDay[$dateKey][] = $item;
        }

        $pendingQueue = Post::with(['author', 'assignee'])
            ->where('status', 'pending')
            ->latest()
            ->limit(12)
            ->get();

        return view('admin.posts.calendar', [
            'currentMonth' => $cursor,
            'prevMonth' => (clone $cursor)->subMonth()->format('Y-m'),
            'nextMonth' => (clone $cursor)->addMonth()->format('Y-m'),
            'startOfGrid' => $startOfGrid,
            'endOfGrid' => $endOfGrid,
            'postsByDay' => $postsByDay,
            'pendingQueue' => $pendingQueue,
        ]);
    }

    /**
     * Background JSON autosave for post drafts (never mutates published post status).
     */
    public function autosave(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['create posts', 'edit posts', 'edit any posts'], 'You do not have permission to autosave posts.')) {
            return $denied;
        }

        $validated = $request->validate([
            'post_id' => ['nullable', 'integer', 'exists:posts,id'],
            'title' => ['required', 'string', 'max:255'],
            'excerpt' => ['nullable', 'string'],
            'content' => ['required', 'string'],
        ]);

        if (!empty($validated['post_id'])) {
            $post = Post::findOrFail((int) $validated['post_id']);
            if ($post->author_id !== $request->user()->id && !$this->userHasAdminAccess($request, ['edit any posts'])) {
                return response()->json(['message' => 'Forbidden'], 403);
            }

            $post->update([
                'title' => $validated['title'],
                'excerpt' => $validated['excerpt'] ?? $post->excerpt,
                'content' => $validated['content'],
            ]);
        } else {
            $post = Post::create([
                'title' => $validated['title'],
                'slug' => $this->resolveUniquePostSlug($validated['title']),
                'excerpt' => $validated['excerpt'] ?? null,
                'content' => $validated['content'],
                'status' => 'draft',
                'visibility' => 'public',
                'author_id' => $request->user()->id,
            ]);
        }

        return response()->json([
            'success' => true,
            'post_id' => $post->id,
            'saved_at' => now()->format('H:i:s'),
        ]);
    }

    /**
     * Approve a pending review article (publishes immediately or keeps future schedule).
     */
    public function approve(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['publish posts'], 'You do not have permission to approve and publish posts.')) {
            return $denied;
        }

        $post = Post::findOrFail($id);
        $now = Carbon::now(config('app.timezone', 'UTC'));
        $targetStatus = ($post->published_at && $post->published_at->greaterThan($now)) ? 'scheduled' : 'published';

        $post->update([
            'status' => $targetStatus,
            'published_at' => $post->published_at ?? $now,
            'approved_by' => $request->user()->id,
            'approved_at' => $now,
            'review_notes' => $request->filled('review_notes') ? trim((string) $request->review_notes) : $post->review_notes,
        ]);

        if ($post->author_id && $post->author_id !== $request->user()->id && Schema::hasTable('workspace_notifications')) {
            WorkspaceNotification::create([
                'user_id' => $post->author_id,
                'title' => 'Article Approved',
                'message' => '"' . $post->title . '" was approved and marked ' . $targetStatus . '.',
                'type' => 'success',
                'icon' => 'bi-patch-check',
                'url' => route('admin.posts.edit', $post->id),
            ]);
        }

        return back()->with('success', "Post approved ({$targetStatus}).");
    }

    /**
     * Return a pending article to draft with reviewer feedback notes.
     */
    public function requestChanges(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['publish posts', 'edit any posts'], 'You do not have permission to request editorial changes.')) {
            return $denied;
        }

        $request->validate([
            'review_notes' => ['required', 'string', 'max:2000'],
        ]);

        $post = Post::findOrFail($id);
        $post->update([
            'status' => 'draft',
            'review_notes' => trim((string) $request->review_notes),
        ]);

        if ($post->author_id && $post->author_id !== $request->user()->id && Schema::hasTable('workspace_notifications')) {
            WorkspaceNotification::create([
                'user_id' => $post->author_id,
                'title' => 'Changes Requested',
                'message' => 'Feedback added on "' . $post->title . '": ' . Str::limit((string) $request->review_notes, 90),
                'type' => 'warning',
                'icon' => 'bi-exclamation-circle',
                'url' => route('admin.posts.edit', $post->id),
            ]);
        }

        return back()->with('success', 'Post returned to draft with reviewer feedback.');
    }

    /**
     * Return revision comparison payload for side-by-side/line diff inspection.
     */
    public function compareRevision(Request $request, $postId, $revisionId)
    {
        if ($denied = $this->authorizeAdmin($request, ['edit posts', 'edit any posts'], 'You do not have permission to inspect post revisions.')) {
            return $denied;
        }

        $post = Post::findOrFail($postId);
        if ($post->author_id !== $request->user()->id && !$this->userHasAdminAccess($request, ['edit any posts'])) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $revision = PostRevision::with('author')
            ->where('post_id', $post->id)
            ->findOrFail($revisionId);

        $revLines = preg_split('/\R/', trim(strip_tags((string) $revision->content))) ?: [];
        $curLines = preg_split('/\R/', trim(strip_tags((string) $post->content))) ?: [];

        $diff = [];
        $max = max(count($revLines), count($curLines));
        for ($i = 0; $i < $max; $i++) {
            $oldLine = $revLines[$i] ?? null;
            $newLine = $curLines[$i] ?? null;
            if ($oldLine === $newLine) {
                $diff[] = ['type' => 'same', 'text' => (string) $oldLine];
            } else {
                if ($oldLine !== null && $oldLine !== '') {
                    $diff[] = ['type' => 'removed', 'text' => $oldLine];
                }
                if ($newLine !== null && $newLine !== '') {
                    $diff[] = ['type' => 'added', 'text' => $newLine];
                }
            }
        }

        return response()->json([
            'success' => true,
            'revision_id' => $revision->id,
            'author' => $revision->author?->name ?? 'System',
            'created_at' => $revision->created_at->format('Y-m-d H:i'),
            'revision_title' => $revision->title,
            'current_title' => $post->title,
            'diff' => array_slice($diff, 0, 120),
        ]);
    }

    /**
     * Roll back a post cleanly to a saved revision after snapshotting current content.
     */
    public function rollbackRevision(Request $request, $postId, $revisionId)
    {
        if ($denied = $this->authorizeAdmin($request, ['edit posts', 'edit any posts'], 'You do not have permission to restore post revisions.')) {
            return $denied;
        }

        $post = Post::findOrFail($postId);
        if ($post->author_id !== $request->user()->id && !$this->userHasAdminAccess($request, ['edit any posts'])) {
            abort(403, 'You do not have permission to restore revisions on another author\'s post.');
        }

        $revision = PostRevision::where('post_id', $post->id)->findOrFail($revisionId);

        PostRevision::create([
            'post_id' => $post->id,
            'author_id' => $request->user()->id,
            'title' => $post->title,
            'content' => $post->content,
            'excerpt' => $post->excerpt,
        ]);

        $post->update([
            'title' => $revision->title,
            'content' => $revision->content,
            'excerpt' => $revision->excerpt ?? $post->excerpt,
        ]);

        return back()->with('success', 'Post rolled back to revision from ' . $revision->created_at->format('M d, Y H:i') . '.');
    }

    /**
     * Create or switch to a localized draft translation sharing the same translation_group.
     */
    public function createTranslation(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['create posts', 'edit posts', 'edit any posts'], 'You do not have permission to translate posts.')) {
            return $denied;
        }

        $validated = $request->validate([
            'locale' => ['required', 'in:en,es,fr,de,ar,bn'],
        ]);

        $source = Post::with(['categories', 'tags', 'seo'])->findOrFail($id);
        $group = $source->translation_group ?: (string) Str::uuid();
        if (!$source->translation_group) {
            $source->update(['translation_group' => $group]);
        }

        $targetLocale = $validated['locale'];
        $existing = Post::where('translation_group', $group)
            ->where('locale', $targetLocale)
            ->first();

        if ($existing) {
            return redirect()->route('admin.posts.edit', $existing->id)
                ->with('success', "Opened existing {$targetLocale} translation.");
        }

        $translated = Post::create([
            'title' => '[' . strtoupper($targetLocale) . '] ' . $source->title,
            'slug' => $this->resolveUniquePostSlug($source->slug . '-' . $targetLocale),
            'content' => $source->content,
            'excerpt' => $source->excerpt,
            'featured_image' => $source->featured_image,
            'status' => 'draft',
            'visibility' => $source->visibility === 'password' ? 'private' : $source->visibility,
            'locale' => $targetLocale,
            'translation_group' => $group,
            'allow_comments' => $source->allow_comments,
            'author_id' => $request->user()->id,
        ]);

        $translated->categories()->sync($source->categories->pluck('id')->all());
        $translated->tags()->sync($source->tags->pluck('id')->all());

        return redirect()->route('admin.posts.edit', $translated->id)
            ->with('success', 'Created linked ' . strtoupper($targetLocale) . ' translation draft.');
    }
}
