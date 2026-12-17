<?php

namespace Tests\Feature;

use App\Models\Gallery;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Blog\Models\Post;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ProductionReadinessTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['access dashboard', 'view system health'] as $perm) {
            Permission::findOrCreate($perm, 'web');
        }

        $adminRole = Role::findOrCreate('Admin', 'web');
        $adminRole->givePermissionTo(['access dashboard', 'view system health']);
    }

    public function test_defensive_security_headers_are_attached_to_responses(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
        $response->assertHeader('X-Frame-Options', 'SAMEORIGIN');
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->assertHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        $response->assertSee('rel="canonical"', false);
        $response->assertSee('property="og:title"', false);
    }

    public function test_custom_branded_error_views_render_cleanly_without_db_dependencies(): void
    {
        foreach ([403, 404, 419, 429, 500] as $code) {
            $html = view("errors.{$code}", [
                'exception' => new \RuntimeException('Test message'),
            ])->render();

            $this->assertStringContainsString("HTTP {$code}", $html);
            $this->assertStringContainsString('Return Home', $html);
        }

        $this->get('/this-route-definitely-does-not-exist-404')
            ->assertStatus(404)
            ->assertSee('HTTP 404')
            ->assertSee('Page Not Found');
    }

    public function test_api_promotes_due_scheduled_posts_and_hides_private_post_comments(): void
    {
        $author = User::factory()->create();
        $author->assignRole('Admin');

        $duePost = Post::create([
            'title' => 'API Scheduled Release',
            'slug' => 'api-scheduled-release',
            'content' => '<p>Scheduled API body.</p>',
            'status' => 'scheduled',
            'visibility' => 'public',
            'published_at' => now()->subMinute(),
            'author_id' => $author->id,
        ]);

        $privatePost = Post::create([
            'title' => 'Private Draft Comments Guard',
            'slug' => 'private-draft-comments-guard',
            'content' => '<p>Internal notes.</p>',
            'status' => 'published',
            'visibility' => 'private',
            'published_at' => now()->subMinute(),
            'author_id' => $author->id,
        ]);

        // Public API GET must not mutate scheduled posts inline; cron scheduler promotes due articles.
        $this->getJson('/api/posts')
            ->assertStatus(200)
            ->assertJsonMissing(['slug' => 'api-scheduled-release']);

        $this->assertSame('scheduled', $duePost->fresh()->status);

        \Illuminate\Support\Facades\Artisan::call('posts:publish-scheduled');

        $this->getJson('/api/posts')
            ->assertStatus(200)
            ->assertJsonFragment(['slug' => 'api-scheduled-release']);

        $this->assertSame('published', $duePost->fresh()->status);

        $this->getJson("/api/posts/{$privatePost->id}/comments")
            ->assertStatus(404);
    }

    public function test_sitemap_includes_blog_galleries_and_published_posts(): void
    {
        $author = User::factory()->create();
        $author->assignRole('Admin');

        Post::create([
            'title' => 'Sitemap Indexed Post',
            'slug' => 'sitemap-indexed-post',
            'content' => '<p>Indexed content.</p>',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now()->subMinute(),
            'author_id' => $author->id,
        ]);

        Gallery::create([
            'title' => 'Production Showcase Album',
            'slug' => 'production-showcase-album',
            'category' => 'Editorial',
            'status' => 'published',
            'created_by' => $author->id,
        ]);

        $this->get('/sitemap.xml')
            ->assertStatus(200)
            ->assertSee('/blog')
            ->assertSee('/posts/sitemap-indexed-post')
            ->assertSee('/galleries/production-showcase-album');
    }

    public function test_system_health_page_displays_production_readiness_checklist(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Admin');

        $this->actingAs($admin)
            ->get(route('admin.system.index'))
            ->assertStatus(200)
            ->assertSee('Production Readiness Checklist')
            ->assertSee('Debug Mode Disabled')
            ->assertSee('Scheduler Cron Heartbeat');
    }
}
