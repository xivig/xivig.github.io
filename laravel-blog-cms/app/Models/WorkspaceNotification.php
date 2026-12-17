<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;

class WorkspaceNotification extends Model
{
    protected $fillable = [
        'user_id',
        'title',
        'message',
        'category',
        'severity',
        'icon',
        'action_url',
        'read_at',
    ];

    protected $casts = [
        'read_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function getIsUnreadAttribute(): bool
    {
        return $this->read_at === null;
    }

    /**
     * Dispatch a persistent workspace notification for a user if the table exists.
     */
    public static function dispatchForUser(int $userId, array $attributes): ?self
    {
        if (!Schema::hasTable('workspace_notifications')) {
            return null;
        }

        return static::create([
            'user_id' => $userId,
            'title' => (string) ($attributes['title'] ?? 'Workspace Notification'),
            'message' => (string) ($attributes['message'] ?? ''),
            'category' => (string) ($attributes['category'] ?? 'System'),
            'severity' => (string) ($attributes['severity'] ?? 'primary'),
            'icon' => (string) ($attributes['icon'] ?? 'bi-bell'),
            'action_url' => $attributes['action_url'] ?? null,
        ]);
    }
}
