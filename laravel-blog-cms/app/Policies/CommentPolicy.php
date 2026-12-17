<?php

namespace App\Policies;

use App\Models\User;
use Modules\Comment\Models\Comment;

class CommentPolicy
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
        return $user->can('moderate comments');
    }

    public function moderate(User $user, Comment $comment): bool
    {
        return $user->can('moderate comments');
    }

    public function delete(User $user, Comment $comment): bool
    {
        return $user->can('moderate comments') || $user->id === $comment->user_id;
    }
}
