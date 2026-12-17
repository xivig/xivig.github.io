<?php

namespace App\Support;

use App\Models\Setting;
use App\Models\WorkspaceNotification;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Modules\Blog\Models\Post;

class ScheduledPostPublisher
{
    /**
     * Atomically and idempotently publish all due scheduled posts.
     */
    public static function publishDue(bool $recordHeartbeat = false): int
    {
        if (! Schema::hasTable('posts')) {
            return 0;
        }

        $lock = Cache::lock('scheduled_post_publisher_lock', 30);

        if (! $lock->get()) {
            return 0;
        }

        try {
            $now = Carbon::now(config('app.timezone'));

            $dueIds = Post::query()
                ->where('status', 'scheduled')
                ->whereNotNull('published_at')
                ->where('published_at', '<=', $now)
                ->pluck('id');

            $publishedCount = 0;

            foreach ($dueIds as $postId) {
                try {
                    // Atomic status transition ensures concurrent runs cannot double-publish.
                    $claimed = Post::query()
                        ->where('id', $postId)
                        ->where('status', 'scheduled')
                        ->where('published_at', '<=', $now)
                        ->update([
                            'status' => 'published',
                            'updated_at' => $now,
                        ]);

                    if ($claimed !== 1) {
                        continue;
                    }

                    $publishedCount++;
                    $post = Post::find($postId);
                    if (! $post) {
                        continue;
                    }

                    if (Schema::hasTable('activity_log') && function_exists('activity')) {
                        try {
                            activity('posts')
                                ->performedOn($post)
                                ->withProperties([
                                    'trigger' => $recordHeartbeat ? 'scheduler' : 'auto',
                                    'published_at' => optional($post->published_at)->toIso8601String(),
                                ])
                                ->log('Scheduled post published');
                        } catch (\Throwable $e) {
                            Log::warning('Scheduled post activity log failed', [
                                'post_id' => $post->id,
                                'error' => $e->getMessage(),
                            ]);
                        }
                    }

                    if ($post->author_id && Schema::hasTable('workspace_notifications')) {
                        try {
                            WorkspaceNotification::create([
                                'user_id' => $post->author_id,
                                'title' => 'Scheduled Post Published',
                                'message' => '"' . $post->title . '" has gone live at its scheduled publish time.',
                                'type' => 'success',
                                'icon' => 'bi-calendar-check',
                                'url' => route('frontend.posts.show', $post->slug),
                            ]);
                        } catch (\Throwable $e) {
                            Log::warning('Scheduled post notification failed', [
                                'post_id' => $post->id,
                                'error' => $e->getMessage(),
                            ]);
                        }
                    }
                } catch (\Throwable $e) {
                    Log::error('Scheduled post publication failed', [
                        'post_id' => $postId,
                        'error' => $e->getMessage(),
                    ]);
                }
            }

            // Archive any published posts that have passed their content expiration timestamp.
            if (Schema::hasColumn('posts', 'expires_at')) {
                $expiredIds = Post::query()
                    ->where('status', 'published')
                    ->whereNotNull('expires_at')
                    ->where('expires_at', '<=', $now)
                    ->pluck('id');

                foreach ($expiredIds as $expiredId) {
                    $expiredClaim = Post::query()
                        ->where('id', $expiredId)
                        ->where('status', 'published')
                        ->where('expires_at', '<=', $now)
                        ->update([
                            'status' => 'archived',
                            'updated_at' => $now,
                        ]);

                    if ($expiredClaim === 1 && ($expiredPost = Post::find($expiredId))) {
                        if (Schema::hasTable('activity_log') && function_exists('activity')) {
                            try {
                                activity('posts')
                                    ->performedOn($expiredPost)
                                    ->log('Published post archived at expiration date');
                            } catch (\Throwable) {
                                // Non-blocking log failure.
                            }
                        }
                    }
                }
            }

            if ($recordHeartbeat && Schema::hasTable('settings')) {
                Setting::setValue('scheduler_last_run_at', $now->toIso8601String(), 'system');
            }

            return $publishedCount;
        } finally {
            $lock->release();
        }
    }
}
