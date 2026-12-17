<?php

namespace App\Policies;

use App\Models\User;
use Modules\Blog\Models\Post;

class PostPolicy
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
        return $user->can('create posts')
            || $user->can('edit posts')
            || $user->can('edit any posts')
            || $user->can('publish posts')
            || $user->can('delete posts')
            || $user->can('delete any posts');
    }

    public function view(?User $user, Post $post): bool
    {
        if ($post->status === 'published' && $post->visibility === 'public') {
            return true;
        }

        if (!$user) {
            return false;
        }

        return $user->id === $post->author_id || $user->can('edit any posts') || $user->can('publish posts');
    }

    public function create(User $user): bool
    {
        return $user->can('create posts');
    }

    public function update(User $user, Post $post): bool
    {
        if ($user->can('edit any posts')) {
            return true;
        }

        return $user->id === $post->author_id && $user->can('edit posts');
    }

    public function publish(User $user): bool
    {
        return $user->can('publish posts');
    }

    public function delete(User $user, Post $post): bool
    {
        if ($user->can('delete any posts')) {
            return true;
        }

        return $user->id === $post->author_id && $user->can('delete posts');
    }

    public function restore(User $user, Post $post): bool
    {
        return $this->delete($user, $post);
    }

    public function forceDelete(User $user, Post $post): bool
    {
        return $this->delete($user, $post);
    }
}
