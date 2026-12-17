<?php

namespace App\Policies;

use App\Models\User;
use Modules\PageBuilder\Models\Page;

class PagePolicy
{
    public function before(User $user, string $ability): ?bool
    {
        if ($user->hasRole('Super Admin') || $user->hasRole('Admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool
    {
        return $user->can('manage pages');
    }

    public function create(User $user): bool
    {
        return $user->can('manage pages');
    }

    public function update(User $user, Page $page): bool
    {
        return $user->can('manage pages');
    }

    public function delete(User $user, Page $page): bool
    {
        return $user->can('manage pages');
    }

    public function restore(User $user, Page $page): bool
    {
        return $user->can('manage pages');
    }

    public function forceDelete(User $user, Page $page): bool
    {
        return $user->can('manage pages');
    }
}
