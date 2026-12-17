<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function before(User $user, string $ability): ?bool
    {
        if (in_array($ability, ['delete', 'forceDelete'], true)) {
            return null;
        }

        if ($user->hasRole('Super Admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasRole('Admin') || $user->can('manage users');
    }

    public function create(User $user): bool
    {
        return $user->hasRole('Admin') || $user->can('manage users');
    }

    public function update(User $user, User $target): bool
    {
        if ($target->hasRole('Super Admin')) {
            return false;
        }

        return $user->hasRole('Admin') || $user->can('manage users') || $user->id === $target->id;
    }

    public function delete(User $user, User $target): bool
    {
        if ($user->id === $target->id || $target->hasRole('Super Admin')) {
            return false;
        }

        return $user->hasRole('Super Admin') || $user->hasRole('Admin') || $user->can('manage users');
    }

    public function restore(User $user, User $target): bool
    {
        return $user->hasRole('Admin') || $user->can('manage users');
    }

    public function forceDelete(User $user, User $target): bool
    {
        return $this->delete($user, $target);
    }
}
