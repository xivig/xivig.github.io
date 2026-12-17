<?php

namespace App\Support;

use Illuminate\Http\Request;

trait AuthorizesAdminPermissions
{
    /**
     * Check whether the current user is an administrator or holds at least one listed permission.
     *
     * @param  array<int, string>  $permissions
     */
    protected function userHasAdminAccess(Request $request, array $permissions = []): bool
    {
        $user = $request->user();
        if (!$user) {
            return false;
        }

        if ($user->hasRole('Super Admin') || $user->hasRole('Admin')) {
            return true;
        }

        if (empty($permissions)) {
            return $user->can('access dashboard');
        }

        foreach ($permissions as $permission) {
            if ($user->can($permission)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Enforce admin permission check or abort with a consistent 403 HTTP/JSON response.
     *
     * @param  array<int, string>  $permissions
     */
    protected function authorizeAdmin(Request $request, array $permissions = [], string $message = 'You do not have permission to perform this action.')
    {
        if ($this->userHasAdminAccess($request, $permissions)) {
            return null;
        }

        if ($request->expectsJson()) {
            return response()->json(['message' => $message], 403);
        }

        abort(403, $message);
    }
}
