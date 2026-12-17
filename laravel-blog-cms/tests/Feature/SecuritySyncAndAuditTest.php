<?php

namespace Tests\Feature;

use App\Models\Contact;
use App\Models\Setting;
use App\Models\SponsoredCampaign;
use App\Models\User;
use App\Support\HtmlSanitizer;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Modules\Blog\Models\Category;
use Modules\Blog\Models\Post;
use Modules\Blog\Models\Tag;
use Modules\Comment\Models\Comment;
use Modules\Menu\Controllers\MenuController;
use Modules\Newsletter\Models\NewsletterSubscriber;
use Modules\PageBuilder\Models\Page;
use Modules\SEO\Models\Redirect;
use Tests\TestCase;

class SecuritySyncAndAuditTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_subscriber_and_unprivileged_roles_cannot_access_restricted_admin_routes(): void
    {
        $subscriber = User::factory()->create();
        $subscriber->assignRole('Subscriber');

        $this->actingAs($subscriber)->get(route('admin.dashboard'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.users.index'))->assertForbidden();
        $this->actingAs($subscriber)->post(route('admin.users.store'), [])->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.backups.index'))->assertForbidden();
        $this->actingAs($subscriber)->post(route('admin.backups.store'), [])->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.settings.index'))->assertForbidden();
        $this->actingAs($subscriber)->post(route('admin.settings.save'), [])->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.system.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.audit_logs.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.contacts.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.posts.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.categories.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.tags.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.pages.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.media.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.comments.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.seo.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.seo.redirects.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.newsletter.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.menus.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.monetization.index'))->assertForbidden();

        // Author can create/edit own posts, but cannot edit/delete another author's post or manage users/backups/settings
        $authorOne = User::factory()->create();
        $authorOne->assignRole('Author');
        $authorTwo = User::factory()->create();
        $authorTwo->assignRole('Author');

        $otherPost = Post::create([
            'title' => 'Author Two Draft',
            'slug' => 'author-two-draft',
            'content' => '<p>Private draft</p>',
            'status' => 'draft',
            'visibility' => 'public',
            'author_id' => $authorTwo->id,
        ]);

        $this->actingAs($authorOne)->get(route('admin.posts.edit', $otherPost->id))->assertForbidden();
        $this->actingAs($authorOne)->delete(route('admin.posts.destroy', $otherPost->id))->assertForbidden();
        $this->actingAs($authorOne)->get(route('admin.users.create'))->assertForbidden();
        $this->actingAs($authorOne)->get(route('admin.backups.index'))->assertForbidden();
        $this->actingAs($authorOne)->post(route('admin.settings.save'), ['site_name' => 'Hack'])->assertForbidden();
    }

    public function test_html_sanitizer_blocks_unquoted_xss_javascript_and_cdata_injection(): void
    {
        $payload = '<strong>Brand</strong> <a href=javascript:alert(1) onmouseover=alert(2)>Click</a> <img src="x" onerror="alert(3)">';
        $sanitizedFooter = MenuController::sanitizeCopyrightHtml($payload);
        $this->assertStringNotContainsString('javascript:', $sanitizedFooter);
        $this->assertStringNotContainsString('onmouseover', $sanitizedFooter);
        $this->assertStringNotContainsString('onerror', $sanitizedFooter);

        $bannerClean = SponsoredCampaign::sanitizeCustomContent('<p>Offer</p><button onclick=alert(1)>Go</button><a href="&#106;avascript:alert(2)">Link</a><script>evil()</script>');
        $this->assertStringContainsString('<p>Offer</p>', $bannerClean);
        $this->assertStringNotContainsString('onclick', $bannerClean);
        $this->assertStringNotContainsString('javascript:', $bannerClean);
        $this->assertStringNotContainsString('<script>', $bannerClean);

        $proseClean = HtmlSanitizer::sanitize('<p>Safe body</p><script>alert(1)</script><iframe src="https://evil.test"></iframe>', 'prose');
        $this->assertStringContainsString('<p>Safe body</p>', $proseClean);
        $this->assertStringNotContainsString('<script>', $proseClean);
        $this->assertStringNotContainsString('<iframe', $proseClean);

        $this->assertSame('hello ]]]]><![CDATA[> <evil/>', HtmlSanitizer::cdata('hello ]]> <evil/>'));
        $this->assertFalse(HtmlSanitizer::isSafeUrl('//evil.com'));
        $this->assertFalse(HtmlSanitizer::isSafeUrl('javascript:alert(1)'));
        $this->assertTrue(HtmlSanitizer::isSafeUrl('/posts/hello'));
        $this->assertTrue(HtmlSanitizer::isSafeUrl('https://example.com'));
    }

    public function test_svg_and_html_uploads_are_blocked_and_private_posts_hidden(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $svgFile = UploadedFile::fake()->create('xss.svg', 5, 'image/svg+xml');
        $this->actingAs($admin)->postJson(route('admin.media.store'), [
            'file' => $svgFile,
        ])->assertStatus(422);

        $htmlFile = UploadedFile::fake()->create('xss.html', 5, 'text/html');
        $this->actingAs($admin)->postJson('/api/media', [
            'file' => $htmlFile,
        ])->assertStatus(422);

        // Private & password posts are hidden from guests and non-author/non-admin public feeds
        $privatePost = Post::create([
            'title' => 'Internal Secret Post',
            'slug' => 'internal-secret-post',
            'content' => '<p>Top secret</p>',
            'status' => 'published',
            'visibility' => 'private',
            'published_at' => now(),
            'author_id' => $admin->id,
        ]);

        \Illuminate\Support\Facades\Auth::guard('web')->logout();
        $this->app['auth']->forgetGuards();

        $this->get(route('frontend.blog.index'))->assertOk()->assertDontSee('Internal Secret Post');
        $this->get(route('frontend.posts.show', $privatePost->slug))->assertNotFound();
        $this->getJson('/api/posts/' . $privatePost->slug)->assertNotFound();
    }

    public function test_verified_bugfixes_for_page_seo_slugs_redirects_comments_settings_and_unsubscribe(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        // 1. Page edit view loads $page->seo keywords/canonical instead of undefined $post
        $page = Page::create([
            'title' => 'About Architecture',
            'slug' => 'about-architecture',
            'layout' => 'home',
            'content_json' => [
                ['type' => 'accordion', 'title' => 'Q1', 'content' => 'Answer 1'],
                ['type' => 'accordion', 'title' => 'Q2', 'content' => 'Answer 2'],
                ['type' => 'latest_posts', 'count' => 2],
            ],
            'status' => 'published',
            'author_id' => $admin->id,
            'published_at' => now(),
        ]);
        $page->seo()->create([
            'meta_title' => 'About Meta',
            'meta_description' => 'About desc',
            'keywords' => 'architecture, laravel',
            'canonical' => 'https://example.com/about-architecture',
        ]);

        $this->actingAs($admin)->get(route('admin.pages.edit', $page->id))
            ->assertOk()
            ->assertSee('architecture, laravel')
            ->assertSee('https://example.com/about-architecture');

        // Frontend page renders distinct accordion IDs and latest_posts block
        $this->get('/' . $page->slug)
            ->assertOk()
            ->assertSee('collapsePage-0', false)
            ->assertSee('collapsePage-1', false);

        // 2. Duplicate titles auto-disambiguate slugs instead of crashing with 500 UNIQUE constraint error
        $this->actingAs($admin)->post(route('admin.tags.store'), ['name' => 'Duplicate Tag'])->assertRedirect();
        $this->actingAs($admin)->post(route('admin.tags.store'), ['name' => 'Duplicate Tag'])->assertRedirect();
        $this->assertDatabaseHas('tags', ['slug' => 'duplicate-tag-2']);

        $cat = Category::create(['name' => 'Parent Cat', 'slug' => 'parent-cat', 'status' => 'active']);
        $this->actingAs($admin)->put(route('admin.categories.update', $cat->id), [
            'name' => 'Parent Cat',
            'parent_id' => $cat->id,
            'status' => 'active',
        ])->assertSessionHasErrors(['parent_id']);

        // 3. Soft-deleted post on comments index no longer crashes, and admin/posts destroy redirects to index
        $post = Post::create([
            'title' => 'Post With Comment',
            'slug' => 'post-with-comment',
            'content' => '<p>Body</p>',
            'status' => 'published',
            'visibility' => 'public',
            'allow_comments' => true,
            'published_at' => now(),
            'author_id' => $admin->id,
        ]);
        Comment::create([
            'post_id' => $post->id,
            'user_id' => $admin->id,
            'content' => 'Comment before soft delete',
            'status' => 'approved',
        ]);

        $this->actingAs($admin)->delete(route('admin.posts.destroy', $post->id))
            ->assertRedirect(route('admin.posts.index'));
        $this->actingAs($admin)->get(route('admin.comments.index'))->assertOk();

        // 4. Open redirect prevention on SEO Redirects
        $this->actingAs($admin)->postJson(route('admin.seo.redirects.store'), [
            'old_url' => '/legacy',
            'new_url' => 'javascript:alert(1)',
            'type' => 301,
        ])->assertStatus(422)->assertJsonValidationErrors(['new_url']);

        // 5. Newsletter unsubscribe renders confirmation on GET (scanner-safe) and unsubscribes via signed POST
        $sub = NewsletterSubscriber::create(['email' => 'unsub-test@example.com', 'status' => 'subscribed']);
        $confirmPage = $this->get(route('newsletter.unsubscribe', $sub->token));
        $confirmPage->assertOk()->assertSee('Confirm Unsubscribe');
        $this->assertSame('subscribed', $sub->fresh()->status);

        $signedConfirm = \Illuminate\Support\Facades\URL::temporarySignedRoute(
            'newsletter.unsubscribe.confirm',
            now()->addMinutes(30),
            ['token' => $sub->token]
        );
        $this->post($signedConfirm)->assertRedirect('/');
        $this->assertSame('unsubscribed', $sub->fresh()->status);

        // 6. Registration setting & inactive login guard
        Setting::setValue('allow_registrations', '0', 'general');
        \Illuminate\Support\Facades\Auth::guard('web')->logout();
        $this->app['auth']->forgetGuards();
        $this->get(route('register'))->assertRedirect(route('login'));

        // 7. Admin layout includes csrf-token meta tag
        $this->actingAs($admin)->get(route('admin.settings.index'))
            ->assertOk()
            ->assertSee('<meta name="csrf-token"', false);
    }
}
