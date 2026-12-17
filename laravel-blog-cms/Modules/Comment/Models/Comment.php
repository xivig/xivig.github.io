<?php

namespace Modules\Comment\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;
use Modules\Blog\Models\Post;
use App\Models\User;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

class Comment extends Model
{
    use SoftDeletes, LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('comments')
            ->logOnly(['post_id', 'status', 'is_pinned'])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs()
            ->setDescriptionForEvent(fn (string $eventName) => "Comment #{$this->id} was {$eventName}");
    }

    protected $fillable = [
        'uuid',
        'post_id',
        'user_id',
        'parent_id',
        'guest_name',
        'guest_email',
        'content',
        'ip_address',
        'user_agent',
        'status',
        'spam_score',
        'spam_reasons',
        'likes',
        'dislikes',
        'is_pinned',
        'approved_by',
        'approved_at'
    ];

    protected $casts = [
        'is_pinned' => 'boolean',
        'spam_reasons' => 'array',
        'approved_at' => 'datetime',
    ];

    protected static function booted()
    {
        static::creating(function ($comment) {
            $comment->uuid = (string) Str::uuid();
        });
    }

    public function post()
    {
        return $this->belongsTo(Post::class, 'post_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function parent()
    {
        return $this->belongsTo(Comment::class, 'parent_id');
    }

    /**
     * Get approved replies for this comment (recursive).
     */
    public function replies()
    {
        return $this->hasMany(Comment::class, 'parent_id')
                    ->where('status', 'approved')
                    ->orderBy('created_at');
    }

    public function reactions()
    {
        return $this->hasMany(CommentReaction::class, 'comment_id');
    }
}
