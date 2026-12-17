<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Modules\Blog\Models\Category;
use Modules\Blog\Models\Post;
use Modules\Blog\Models\PostEngagement;
use Tests\TestCase;

class RicherPostInsightsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_dashboard_displays_richer_post_insights_with_aggregated_metrics(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $category = Category::create([
            'name' => 'Modern Architecture',
            'slug' => 'modern-architecture',
            'status' => 'active',
        ]);

        $post = Post::create([
            'title' => 'Architecting the Next Generation of Admin Dashboards',
            'slug' => 'architecting-admin-dashboards',
            'content' => '<p>Detailed architectural breakdown of modern admin interfaces.</p>',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now(),
            'author_id' => $admin->id,
        ]);
        $post->categories()->attach($category->id);

        // Visitor 1: 5s, 76% scroll
        PostEngagement::create([
            'post_id' => $post->id,
            'visitor_hash' => hash('sha256', 'visitor-one'),
            'read_seconds' => 5,
            'max_scroll_depth' => 76,
            'last_engaged_at' => now(),
        ]);

        // Visitor 2: 9s, 100% scroll -> avg read = 7s (0m 7s), avg scroll = 88%
        PostEngagement::create([
            'post_id' => $post->id,
            'visitor_hash' => hash('sha256', 'visitor-two'),
            'read_seconds' => 9,
            'max_scroll_depth' => 100,
            'last_engaged_at' => now(),
        ]);

        $response = $this->actingAs($admin)->get(route('admin.dashboard'));

        $response->assertOk();
        $response->assertSee('Richer Post Insights');
        $response->assertSee('Track engagement metrics beyond just views.');
        $response->assertSee('Architecting the Next Generation of Admin Dashboards');
        $response->assertSee('Modern Architecture');
        $response->assertSee('0m 7s');
        $response->assertSee('88%');

        $showResponse = $this->actingAs($admin)->get(route('admin.posts.show', $post->id));
        $showResponse->assertOk();
        $showResponse->assertSee('Unique Visitors');
        $showResponse->assertSee('0m 7s');
        $showResponse->assertSee('88%');
    }

    public function test_post_visits_and_engagement_beacons_deduplicate_unique_visitors_and_persist_max_metrics(): void
    {
        $author = User::factory()->create();
        $author->assignRole('Author');

        $readerOne = User::factory()->create();
        $readerTwo = User::factory()->create();

        $post = Post::create([
            'title' => 'Glassmorphism: More Than Just a Design Aesthetic',
            'slug' => 'glassmorphism-design-aesthetic',
            'content' => '<p>Exploring layered translucent surfaces and contrast.</p>',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now(),
            'author_id' => $author->id,
        ]);

        // Reader 1 visits twice -> still 1 unique visitor
        $this->actingAs($readerOne)->get(route('frontend.posts.show', $post->slug))->assertOk();
        $this->actingAs($readerOne)->get(route('frontend.posts.show', $post->slug))->assertOk();

        // Reader 1 sends engagement telemetry (5s, 76%), then an older/smaller beacon should not regress metrics
        $this->actingAs($readerOne)->postJson(route('frontend.posts.engagement', $post->slug), [
            'read_seconds' => 5,
            'scroll_depth' => 76,
        ])->assertOk()->assertJson([
            'status' => 'ok',
            'unique_visitors' => 1,
            'avg_read_seconds' => 5,
            'avg_scroll_depth' => 76,
        ]);

        $this->actingAs($readerOne)->postJson(route('frontend.posts.engagement', $post->slug), [
            'read_seconds' => 2,
            'scroll_depth' => 30,
        ])->assertOk()->assertJson([
            'unique_visitors' => 1,
            'avg_read_seconds' => 5,
            'avg_scroll_depth' => 76,
        ]);

        // Reader 2 visits and reads 9s at 100% scroll
        Auth::logout();
        $this->app['auth']->forgetGuards();

        $this->actingAs($readerTwo)->get(route('frontend.posts.show', $post->slug))->assertOk();
        $this->actingAs($readerTwo)->postJson(route('frontend.posts.engagement', $post->slug), [
            'read_seconds' => 9,
            'scroll_depth' => 100,
        ])->assertOk()->assertJson([
            'status' => 'ok',
            'unique_visitors' => 2,
            'avg_read_seconds' => 7,
            'avg_scroll_depth' => 88,
        ]);

        $this->assertSame(2, PostEngagement::where('post_id', $post->id)->count());
    }

    public function test_engagement_endpoint_validates_payload_and_ignores_draft_posts(): void
    {
        $author = User::factory()->create();

        $draft = Post::create([
            'title' => 'Draft Post',
            'slug' => 'draft-post-insights',
            'content' => '<p>Unpublished content</p>',
            'status' => 'draft',
            'visibility' => 'public',
            'author_id' => $author->id,
        ]);

        $this->postJson(route('frontend.posts.engagement', $draft->slug), [
            'read_seconds' => 5,
            'scroll_depth' => 50,
        ])->assertNotFound();

        $published = Post::create([
            'title' => 'Published Post',
            'slug' => 'published-post-insights',
            'content' => '<p>Published content</p>',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now(),
            'author_id' => $author->id,
        ]);

        $this->postJson(route('frontend.posts.engagement', $published->slug), [
            'read_seconds' => -5,
            'scroll_depth' => 150,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['read_seconds', 'scroll_depth']);
    }

    public function test_admin_analytics_page_and_sidebar_menu_item_work_with_filters_and_sorting(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $postA = Post::create([
            'title' => 'Alpha Analytics Guide',
            'slug' => 'alpha-analytics-guide',
            'content' => '<p>Alpha body</p>',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now()->subDay(),
            'author_id' => $admin->id,
            'views' => 25,
        ]);

        $postB = Post::create([
            'title' => 'Beta Engagement Deep Dive',
            'slug' => 'beta-engagement-deep-dive',
            'content' => '<p>Beta body</p>',
            'status' => 'draft',
            'visibility' => 'public',
            'author_id' => $admin->id,
            'views' => 5,
        ]);

        PostEngagement::create([
            'post_id' => $postA->id,
            'visitor_hash' => hash('sha256', 'v1'),
            'read_seconds' => 45,
            'max_scroll_depth' => 92,
            'last_engaged_at' => now(),
        ]);

        $response = $this->actingAs($admin)->get(route('admin.analytics.index'));
        $response->assertOk();
        $response->assertSee('Post Analytics');
        $response->assertSee(route('admin.analytics.index'), false);
        $response->assertSee('Richer Post Insights');
        $response->assertSee('Alpha Analytics Guide');
        $response->assertSee('Beta Engagement Deep Dive');
        $response->assertSee('0m 45s');
        $response->assertSee('92%');

        // Filter by search & status
        $filtered = $this->actingAs($admin)->get(route('admin.analytics.index', [
            'search' => 'Alpha',
            'status' => 'published',
            'sort' => 'scroll_depth',
        ]));

        $filtered->assertOk();
        $filtered->assertSee('Alpha Analytics Guide');
        $filtered->assertDontSee('Beta Engagement Deep Dive');
    }

    public function test_blog_details_byline_renders_social_share_buttons_and_like_toggle(): void
    {
        $author = User::factory()->create([
            'name' => 'Architect_3',
            'bio' => 'Structural Engineer',
        ]);
        $author->assignRole('Author');

        $post = Post::create([
            'title' => 'Byline Share & Like Showcase',
            'slug' => 'byline-share-like-showcase',
            'content' => '<p>Body text for testing byline actions.</p>',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now(),
            'author_id' => $author->id,
            'reading_time' => 1,
            'views' => 12,
            'likes' => 1,
            'shares' => 0,
        ]);

        $page = $this->get(route('frontend.posts.show', $post->slug));
        $page->assertOk()
            ->assertSee('Architect_3')
            ->assertSee('Structural Engineer')
            ->assertSee('1 min read')
            ->assertSee('13 views')
            ->assertSee('bi-twitter-x', false)
            ->assertSee('bi-linkedin', false)
            ->assertSee('bi-whatsapp', false)
            ->assertSee('id="postLikeBtn"', false)
            ->assertSee('id="postLikesCount">1<', false);

        // Toggle like ON (session stores liked_post_ids)
        $this->postJson(route('frontend.posts.like', $post->slug))
            ->assertOk()
            ->assertJson(['status' => 'ok', 'liked' => true, 'likes' => 2]);

        // Toggle like OFF
        $this->postJson(route('frontend.posts.like', $post->slug))
            ->assertOk()
            ->assertJson(['status' => 'ok', 'liked' => false, 'likes' => 1]);

        // Track share click
        $this->postJson(route('frontend.posts.share', $post->slug), ['platform' => 'whatsapp'])
            ->assertOk()
            ->assertJson(['status' => 'ok', 'shares' => 1]);

        $this->assertSame(1, (int) $post->fresh()->likes);
        $this->assertSame(1, (int) $post->fresh()->shares);
    }

    public function test_blog_details_sidebar_renders_search_newsletter_categories_and_tags_and_subscribes(): void
    {
        $author = User::factory()->create();
        $category = \Modules\Blog\Models\Category::create([
            'name' => 'Structural Architecture',
            'slug' => 'structural-architecture',
            'status' => 'active',
        ]);
        $tag = \Modules\Blog\Models\Tag::create([
            'name' => 'Laravel13',
            'slug' => 'laravel-13',
        ]);

        $post = Post::create([
            'title' => 'Sidebar Widgets Showcase',
            'slug' => 'sidebar-widgets-showcase',
            'content' => '<p>Checking sidebar widgets on post details page.</p>',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now(),
            'author_id' => $author->id,
        ]);
        $post->categories()->attach($category->id);
        $post->tags()->attach($tag->id);

        $page = $this->get(route('frontend.posts.show', $post->slug));
        $page->assertOk()
            ->assertSee('id="sidebarSearchInput"', false)
            ->assertSee('id="sidebarNewsletterForm"', false)
            ->assertSee('Browse Categories')
            ->assertSee('Structural Architecture')
            ->assertSee('Popular Tags')
            ->assertSee('#Laravel13')
            ->assertSee(route('frontend.blog.index', ['category' => 'structural-architecture']), false)
            ->assertSee(route('frontend.blog.index', ['tag' => 'laravel-13']), false);

        // Newsletter subscription from sidebar works via JSON and persists subscriber
        $this->postJson(route('newsletter.subscribe'), [
            'email' => 'sidebar-reader@example.com',
        ])->assertOk()
            ->assertJson([
                'status' => 'ok',
                'message' => 'Thank you for subscribing to our newsletter!',
            ]);

        $this->assertDatabaseHas('newsletter_subscribers', [
            'email' => 'sidebar-reader@example.com',
            'status' => 'subscribed',
        ]);

        // Search filter link works cleanly on /blog
        $this->get(route('frontend.blog.index', ['search' => 'Sidebar Widgets']))
            ->assertOk()
            ->assertSee('Sidebar Widgets Showcase');
    }
}
