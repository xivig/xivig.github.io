<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\WorkspaceNotification;
use App\Support\ScheduledPostPublisher;
use Carbon\Carbon;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Modules\Blog\Models\Post;
use Modules\Blog\Models\PostEngagement;
use Modules\Blog\Models\PostRevision;
use Modules\Media\Models\Media;
use Modules\PageBuilder\Models\Page;
use Modules\SEO\Models\Redirect;
use Tests\TestCase;

class RecommendedFeaturesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_editorial_workflow_approval_assignment_autosave_calendar_and_revisions(): void
    {
        $author = User::factory()->create();
        $author->assignRole('Author');

        $editor = User::factory()->create();
        $editor->assignRole('Editor');

        // 1. Autosave creates a draft cleanly without publishing.
        $autosaveRes = $this->actingAs($author)->postJson(route('admin.posts.autosave'), [
            'title' => 'Autosaved Architecture Draft',
            'excerpt' => 'Initial summary',
            'content' => "<p>First line of prose</p>\n<p>Second line of prose</p>",
        ]);
        $autosaveRes->assertOk()->assertJson(['success' => true]);
        $postId = $autosaveRes->json('post_id');
        $post = Post::findOrFail($postId);
        $this->assertSame('draft', $post->status);

        // 2. Submitting as pending review assigned to editor creates a workspace notification.
        $this->actingAs($author)->put(route('admin.posts.update', $post->id), [
            'title' => 'Architecture Draft v2',
            'slug' => $post->slug,
            'excerpt' => 'Updated summary',
            'content' => "<p>First line of prose</p>\n<p>Revised line two</p>",
            'status' => 'pending',
            'visibility' => 'public',
            'assigned_to' => $editor->id,
        ])->assertRedirect(route('admin.posts.index'));

        $post->refresh();
        $this->assertSame('pending', $post->status);
        $this->assertSame($editor->id, $post->assigned_to);
        $this->assertTrue(
            WorkspaceNotification::where('user_id', $editor->id)
                ->where('title', 'Editorial Review Assigned')
                ->exists()
        );

        // 3. Editor can inspect revision diff and roll back after another edit.
        $revisions = PostRevision::where('post_id', $post->id)->orderBy('id')->get();
        $this->assertGreaterThanOrEqual(1, $revisions->count());
        $firstRevision = $revisions->first();

        $this->actingAs($editor)->getJson(route('admin.posts.revisions.show', [$post->id, $firstRevision->id]))
            ->assertOk()
            ->assertJson(['success' => true, 'revision_id' => $firstRevision->id]);

        // 4. Editor requests changes -> returns to draft with reviewer feedback notification.
        $this->actingAs($editor)->post(route('admin.posts.request_changes', $post->id), [
            'review_notes' => 'Please add benchmark metrics before publishing.',
        ])->assertRedirect();

        $post->refresh();
        $this->assertSame('draft', $post->status);
        $this->assertSame('Please add benchmark metrics before publishing.', $post->review_notes);
        $this->assertTrue(
            WorkspaceNotification::where('user_id', $author->id)
                ->where('title', 'Changes Requested')
                ->exists()
        );

        // 5. Editor approves & publishes -> sets approved_by/approved_at and notifies author.
        $this->actingAs($editor)->post(route('admin.posts.approve', $post->id), [
            'review_notes' => 'Approved for release.',
        ])->assertRedirect();

        $post->refresh();
        $this->assertSame('published', $post->status);
        $this->assertSame($editor->id, $post->approved_by);
        $this->assertNotNull($post->approved_at);

        // 6. Rollback restores older revision content while creating a backup revision.
        $countBeforeRollback = PostRevision::where('post_id', $post->id)->count();
        $this->actingAs($editor)->post(route('admin.posts.revisions.rollback', [$post->id, $firstRevision->id]))
            ->assertRedirect();
        $post->refresh();
        $this->assertSame($firstRevision->title, $post->title);
        $this->assertSame($countBeforeRollback + 1, PostRevision::where('post_id', $post->id)->count());

        // 7. Editorial content calendar renders cleanly.
        $this->actingAs($editor)->get(route('admin.posts.calendar'))
            ->assertOk()
            ->assertSee($post->title);
    }

    public function test_content_expiration_hides_expired_posts_and_auto_archives_them(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $expired = Post::create([
            'title' => 'Flash Offer Expired',
            'slug' => 'flash-offer-expired',
            'content' => '<p>Expired announcement</p>',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now()->subDays(5),
            'expires_at' => now()->subHour(),
            'author_id' => $admin->id,
        ]);

        // Public blog index and direct article route hide expired posts immediately.
        $this->get(route('frontend.blog.index'))
            ->assertOk()
            ->assertDontSee('Flash Offer Expired');
        $this->get(route('frontend.posts.show', $expired->slug))
            ->assertNotFound();

        // Scheduler automatically archives expired published posts.
        Carbon::setTestNow(now());
        ScheduledPostPublisher::publishDue();
        Carbon::setTestNow();

        $expired->refresh();
        $this->assertSame('archived', $expired->status);
    }

    public function test_media_library_variants_duplicates_focal_point_and_orphaned_scan(): void
    {
        Storage::fake('public');
        Storage::fake('local');

        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $this->assertSame('Team launch banner', Media::suggestAltText('team-launch_banner.webp'));

        $img1 = UploadedFile::fake()->image('hero-banner.png', 1000, 600);
        $originalBytes = file_get_contents($img1->getRealPath());
        $res1 = $this->actingAs($admin)->postJson(route('admin.media.store'), [
            'file' => $img1,
        ]);
        $res1->assertOk()->assertJson(['success' => true]);
        $mediaId = $res1->json('media.id');
        $media = Media::findOrFail($mediaId);

        $this->assertNotEmpty($media->file_hash);
        if (function_exists('imagewebp')) {
            $this->assertIsArray($media->variants);
        }

        // Uploading identical binary triggers duplicate detection metadata cleanly.
        $img2 = UploadedFile::fake()->image('hero-banner-copy.png', 1000, 600);
        file_put_contents($img2->getRealPath(), $originalBytes);

        $res2 = $this->actingAs($admin)->postJson(route('admin.media.store'), [
            'file' => $img2,
        ]);
        $res2->assertOk()->assertJson(['success' => true]);
        $this->assertNotEmpty($res2->json('duplicates'));

        // Focal point update persists cleanly.
        $this->actingAs($admin)->postJson(route('admin.media.metadata', $media->id), [
            'alt_text' => 'Updated Hero Alt',
            'focal_point' => '25,75',
        ])->assertOk()->assertJsonPath('media.focal_point', '25,75');

        $media->refresh();
        $this->assertSame('25,75', $media->focal_point);

        // Orphaned scan detects unreferenced media.
        $this->actingAs($admin)->getJson(route('admin.media.orphaned'))
            ->assertOk()
            ->assertJson(['success' => true])
            ->assertJsonPath('count', 2);

        // Once referenced in a post, orphan count drops.
        Post::create([
            'title' => 'Uses Media',
            'slug' => 'uses-media',
            'content' => '<p>Embedded</p>',
            'featured_image' => $media->path,
            'status' => 'published',
            'author_id' => $admin->id,
        ]);

        $this->actingAs($admin)->getJson(route('admin.media.orphaned'))
            ->assertOk()
            ->assertJsonPath('count', 1);
    }

    public function test_seo_redirect_loop_guard_json_ld_and_broken_link_diagnostics(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        // 1. Self-redirect loop is rejected.
        $this->actingAs($admin)->post(route('admin.seo.redirects.store'), [
            'old_url' => '/same-path',
            'new_url' => '/same-path',
            'type' => 301,
        ])->assertSessionHasErrors('new_url');

        // 2. Chained redirect loop is rejected.
        Redirect::create([
            'old_url' => '/step-two',
            'new_url' => '/step-one',
            'type' => 301,
        ]);
        $this->actingAs($admin)->post(route('admin.seo.redirects.store'), [
            'old_url' => '/step-one',
            'new_url' => '/step-two',
            'type' => 301,
        ])->assertSessionHasErrors('new_url');

        // 3. Schema.org JSON-LD appears on homepage & published article.
        $post = Post::create([
            'title' => 'Structured Data Article',
            'slug' => 'structured-data-article',
            'excerpt' => 'Schema testing',
            'content' => '<p>Broken link to <a href="/posts/does-not-exist-anywhere">missing post</a>.</p>',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now()->subMinute(),
            'author_id' => $admin->id,
        ]);

        $this->get('/')
            ->assertOk()
            ->assertSee('application/ld+json', false)
            ->assertSee('"@type":"WebSite"', false);

        $this->get(route('frontend.posts.show', $post->slug))
            ->assertOk()
            ->assertSee('"@type":"BlogPosting"', false)
            ->assertSee('"@type":"BreadcrumbList"', false);

        // 4. Diagnostics scanner catches the broken internal link.
        $this->actingAs($admin)->getJson(route('admin.seo.diagnostics'))
            ->assertOk()
            ->assertJsonPath('broken_links_count', 1)
            ->assertJsonPath('broken_links.0.href', '/posts/does-not-exist-anywhere');
    }

    public function test_page_builder_template_export_and_import(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $page = Page::create([
            'title' => 'Landing Blueprint',
            'slug' => 'landing-blueprint',
            'layout' => 'full-width',
            'template' => 'default',
            'content_json' => [
                ['type' => 'hero', 'heading' => 'Welcome Engineers'],
            ],
            'status' => 'published',
            'author_id' => $admin->id,
        ]);

        $exportRes = $this->actingAs($admin)->get(route('admin.pages.export', $page->id));
        $exportRes->assertOk()
            ->assertJson(['schema' => 'xivig-page-template-v1', 'title' => 'Landing Blueprint']);

        $jsonPayload = $exportRes->getContent();

        $importRes = $this->actingAs($admin)->post(route('admin.pages.import'), [
            'template_json' => $jsonPayload,
        ]);
        $imported = Page::where('title', 'Landing Blueprint (Imported)')->first();
        $this->assertNotNull($imported);
        $this->assertSame('draft', $imported->status);
        $this->assertSame('full-width', $imported->layout);
        $importRes->assertRedirect(route('admin.pages.edit', $imported->id));
    }

    public function test_analytics_referrer_utm_tracking_and_csv_export(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $post = Post::create([
            'title' => 'Telemetry Benchmark Guide',
            'slug' => 'telemetry-benchmark-guide',
            'content' => '<p>Detailed metrics walkthrough.</p>',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now()->subMinute(),
            'author_id' => $admin->id,
        ]);

        $this->withHeaders(['Referer' => 'https://news.ycombinator.com/item?id=12345'])
            ->get(route('frontend.posts.show', $post->slug) . '?utm_source=hackernews')
            ->assertOk();

        $engagement = PostEngagement::where('post_id', $post->id)->first();
        $this->assertNotNull($engagement);
        $this->assertSame('news.ycombinator.com', $engagement->referrer_host);
        $this->assertSame('hackernews', $engagement->utm_source);

        $this->actingAs($admin)->get(route('admin.analytics.index'))
            ->assertOk()
            ->assertSee('news.ycombinator.com')
            ->assertSee('hackernews');

        $csvRes = $this->actingAs($admin)->get(route('admin.analytics.export'));
        $csvRes->assertOk();
        $this->assertStringContainsString('text/csv', (string) $csvRes->headers->get('Content-Type'));
        $csvContent = $csvRes->streamedContent();
        $this->assertStringContainsString('Telemetry Benchmark Guide', $csvContent);
        $this->assertStringContainsString('news.ycombinator.com', $csvContent);
    }
}
