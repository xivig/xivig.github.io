<?php

namespace App\Policies;

use App\Models\User;
use Modules\Media\Models\Media;

class MediaPolicy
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
        return $user->can('manage media');
    }

    public function view(?User $user, Media $media): bool
    {
        if ($media->visibility === 'public' && $media->disk === 'public') {
            return true;
        }

        if (!$user) {
            return false;
        }

        return $user->id === $media->uploaded_by || $user->can('manage media');
    }

    public function create(User $user): bool
    {
        return $user->can('manage media');
    }

    public function update(User $user, Media $media): bool
    {
        return $user->can('manage media') || $user->id === $media->uploaded_by;
    }

    public function delete(User $user, Media $media): bool
    {
        return $user->can('manage media');
    }

    public function restore(User $user, Media $media): bool
    {
        return $user->can('manage media');
    }

    public function forceDelete(User $user, Media $media): bool
    {
        return $user->can('manage media');
    }
}
