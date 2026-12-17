<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MailMessage extends Model
{
    public const FOLDERS = [
        'inbox' => ['label' => 'Inbox', 'badge' => 'INBOX', 'icon' => 'bi-inbox'],
        'starred' => ['label' => 'Starred', 'badge' => 'STARRED', 'icon' => 'bi-star'],
        'sent' => ['label' => 'Sent', 'badge' => 'SENT', 'icon' => 'bi-send'],
        'drafts' => ['label' => 'Drafts', 'badge' => 'DRAFTS', 'icon' => 'bi-file-earmark'],
        'archive' => ['label' => 'Archive', 'badge' => 'ARCHIVE', 'icon' => 'bi-archive'],
        'spam' => ['label' => 'Spam', 'badge' => 'SPAM', 'icon' => 'bi-shield-exclamation'],
        'trash' => ['label' => 'Trash', 'badge' => 'TRASH', 'icon' => 'bi-trash3'],
    ];

    public const LABELS = [
        'Release' => 'bg-primary',
        'Security' => 'bg-success',
        'Design Tokens' => 'bg-info',
        'Roadmap' => 'bg-warning',
    ];

    protected $fillable = [
        'owner_id',
        'sender_id',
        'sender_name',
        'sender_email',
        'recipient_email',
        'subject',
        'body',
        'folder',
        'label',
        'is_unread',
        'is_starred',
        'attachments_json',
        'sent_at',
    ];

    protected $casts = [
        'is_unread' => 'boolean',
        'is_starred' => 'boolean',
        'attachments_json' => 'array',
        'sent_at' => 'datetime',
    ];

    public function owner()
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function sender()
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    public function getInitialsAttribute(): string
    {
        $parts = preg_split('/\s+/', trim((string) $this->sender_name)) ?: [];
        if (count($parts) >= 2) {
            return strtoupper(substr($parts[0], 0, 1) . substr(end($parts), 0, 1));
        }

        return strtoupper(substr($this->sender_name ?: 'U', 0, 2));
    }
}
