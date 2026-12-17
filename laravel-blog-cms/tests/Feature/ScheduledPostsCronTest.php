<?php

namespace Tests\Feature;

use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Modules\Blog\Models\Post;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ScheduledPostsCronTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['access dashboard', 'create posts', 'edit posts', 'publish posts', 'view system health'] as $perm) {
            Permission::findOrCreate($perm, 'web');
        }

        $adminRole = Role::findOrCreate('Admin', 'web');
        $adminRole->givePermissionTo(['access dashboard', 'create posts', 'edit posts', 'publish posts', 'view system health']);

        Role::findOrCreate('Author', 'web');
        Role::findOrCreate('Subscriber', 'web');
    }

    public function test_blog_index_renders_inline_author_and_pill_read_link(): void
    {
        $admin = User::factory()->create(['name' => 'System Administrator']);
        $admin->assignRole('Admin');

        Post::create([
            'title' => 'Inline Author & Read Pill Check',
            'slug' => 'inline-author-read-pill-check',
            'content' => '<p>Checking card footer alignment.</p>',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now()->subMinute(),
            'author_id' => $admin->id,
        ]);

        $response = $this->get(route('frontend.blog.index'));

        $response->assertStatus(200);
        $response->assertSee('journal-read-link');
        $response->assertSee('display: inline-flex;');
        $response->assertSee('System Administrator');
    }

    public function test_artisan_command_publishes_due_scheduled_posts_and_leaves_future_or_trashed_untouched(): void
    {
        $author = User::factory()->create();
        $author->assignRole('Admin');

        $duePost = Post::create([
            'title' => 'Due Scheduled Article',
            'slug' => 'due-scheduled-article',
            'content' => '<p>Should go live on cron run.</p>',
            'status' => 'scheduled',
            'visibility' => 'public',
            'published_at' => now()->subMinutes(5),
            'author_id' => $author->id,
        ]);

        $futurePost = Post::create([
            'title' => 'Future Scheduled Article',
            'slug' => 'future-scheduled-article',
            'content' => '<p>Should remain scheduled.</p>',
            'status' => 'scheduled',
            'visibility' => 'public',
            'published_at' => now()->addHours(2),
            'author_id' => $author->id,
        ]);

        $trashedDuePost = Post::create([
            'title' => 'Trashed Due Scheduled Article',
            'slug' => 'trashed-due-scheduled-article',
            'content' => '<p>Should remain scheduled in trash.</p>',
            'status' => 'scheduled',
            'visibility' => 'public',
            'published_at' => now()->subMinutes(10),
            'author_id' => $author->id,
        ]);
        $trashedDuePost->delete();

        $exitCode = Artisan::call('posts:publish-scheduled');

        $this->assertSame(0, $exitCode);
        $this->assertSame('published', $duePost->fresh()->status);
        $this->assertSame('scheduled', $futurePost->fresh()->status);
        $this->assertSame('scheduled', $trashedDuePost->fresh()->status);
        $this->assertNotNull(Setting::getValue('scheduler_last_run_at'));
    }

    public function test_public_routes_do_not_publish_scheduled_posts_inline_and_cron_is_atomic(): void
    {
        $author = User::factory()->create();
        $author->assignRole('Admin');

        $duePost = Post::create([
            'title' => 'Cron Promoted Only Article',
            'slug' => 'cron-promoted-only-article',
            'content' => '<p>Visible only after scheduled cron publishes it.</p>',
            'status' => 'scheduled',
            'visibility' => 'public',
            'published_at' => now()->subMinutes(3),
            'author_id' => $author->id,
        ]);

        // Public GET requests must not execute database writes to promote scheduled posts.
        $this->get(route('frontend.blog.index'))
            ->assertStatus(200)
            ->assertDontSee('Cron Promoted Only Article');
        $this->assertSame('scheduled', $duePost->fresh()->status);

        $this->get(route('frontend.posts.show', $duePost->slug))
            ->assertNotFound();
        $this->assertSame('scheduled', $duePost->fresh()->status);

        // Scheduler command publishes due post atomically and is idempotent on repeat runs.
        $firstPublished = \App\Support\ScheduledPostPublisher::publishDue(true);
        $secondPublished = \App\Support\ScheduledPostPublisher::publishDue(true);

        $this->assertSame(1, $firstPublished);
        $this->assertSame(0, $secondPublished);
        $this->assertSame('published', $duePost->fresh()->status);

        $this->get(route('frontend.blog.index'))
            ->assertStatus(200)
            ->assertSee('Cron Promoted Only Article');
    }

    public function test_post_store_requires_publish_time_for_scheduled_status_and_handles_future_publish(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Admin');

        $this->actingAs($admin)
            ->post(route('admin.posts.store'), [
                'title' => 'Missing Timestamp Post',
                'content' => '<p>Body</p>',
                'status' => 'scheduled',
                'visibility' => 'public',
            ])
            ->assertSessionHasErrors('published_at');

        $futureAt = now()->addDays(2)->format('Y-m-d\TH:i');

        $this->actingAs($admin)
            ->post(route('admin.posts.store'), [
                'title' => 'Future Release Post',
                'content' => '<p>Scheduled body</p>',
                'status' => 'published',
                'visibility' => 'public',
                'published_at' => $futureAt,
            ])
            ->assertRedirect(route('admin.posts.index'));

        $this->assertDatabaseHas('posts', [
            'title' => 'Future Release Post',
            'status' => 'scheduled',
        ]);
    }

    public function test_admin_can_trigger_scheduler_from_system_status_and_non_privileged_users_are_blocked(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Admin');

        $subscriber = User::factory()->create();
        $subscriber->assignRole('Subscriber');

        $duePost = Post::create([
            'title' => 'Manual Cron Trigger Post',
            'slug' => 'manual-cron-trigger-post',
            'content' => '<p>Triggered from system panel.</p>',
            'status' => 'scheduled',
            'visibility' => 'public',
            'published_at' => now()->subMinute(),
            'author_id' => $admin->id,
        ]);

        $this->actingAs($subscriber)
            ->post(route('admin.system.run_scheduler'))
            ->assertStatus(403);

        $this->actingAs($admin)
            ->post(route('admin.system.run_scheduler'))
            ->assertRedirect(route('admin.system.index'))
            ->assertSessionHas('success');

        $this->assertSame('published', $duePost->fresh()->status);

        $this->actingAs($admin)
            ->get(route('admin.system.index'))
            ->assertStatus(200)
            ->assertSee('Post Scheduler')
            ->assertSee('Run Scheduler Now');
    }
}
