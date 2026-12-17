<?php

namespace Modules\Blog\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class PostEngagement extends Model
{
    protected $table = 'post_engagements';

    protected $fillable = [
        'post_id',
        'visitor_hash',
        'referrer_host',
        'utm_source',
        'user_id',
        'read_seconds',
        'max_scroll_depth',
        'last_engaged_at',
    ];

    protected $casts = [
        'read_seconds' => 'integer',
        'max_scroll_depth' => 'integer',
        'last_engaged_at' => 'datetime',
    ];

    public function post()
    {
        return $this->belongsTo(Post::class, 'post_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Format seconds into compact "Xm Ys" duration string.
     */
    public static function formatDuration(int|float|null $seconds): string
    {
        $total = max(0, (int) round((float) ($seconds ?? 0)));
        $minutes = intdiv($total, 60);
        $remainingSeconds = $total % 60;

        return "{$minutes}m {$remainingSeconds}s";
    }
}
