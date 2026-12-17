<?php

namespace Tests\Feature;

use App\Models\SponsoredCampaign;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Modules\Blog\Models\Post;
use Tests\TestCase;

class MonetizationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_monetization_index_shows_empty_state_and_sidebar_link(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $response = $this->actingAs($admin)->get(route('admin.monetization.index'));

        $response->assertOk();
        $response->assertSee('Sponsored Content');
        $response->assertSee('Manage premium ad placements and performance tracking.');
        $response->assertSee('No active campaigns found.');
        $response->assertSee('Start First Campaign');
        $response->assertSee(route('admin.monetization.index'), false);
    }

    public function test_admin_can_create_edit_toggle_and_delete_sponsored_campaign(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Admin');

        $createPage = $this->actingAs($admin)->get(route('admin.monetization.create'));
        $createPage->assertOk();
        $createPage->assertSee('Campaign Essentials');
        $createPage->assertSee('Visual Asset');
        $createPage->assertSee('Scheduling &amp; Status', false);
        $createPage->assertSee('Custom Content / Script');

        $storeRes = $this->actingAs($admin)->post(route('admin.monetization.store'), [
            'title' => 'Summer Architectural Sale 2026',
            'ad_type' => 'horizontal_banner',
            'placement_target' => 'Blog Archive Top',
            'target_url' => 'https://example.com/summer-sale',
            'image_url' => '/storage/uploads/summer-banner.webp',
            'custom_content' => '<p>Save 30% on architectural blueprints.</p>',
            'is_active' => '1',
        ]);

        $storeRes->assertRedirect(route('admin.monetization.index'));
        $campaign = SponsoredCampaign::firstOrFail();
        $this->assertSame('Summer Architectural Sale 2026', $campaign->title);
        $this->assertSame('horizontal_banner', $campaign->ad_type);
        $this->assertTrue($campaign->is_active);

        // Update campaign
        $updateRes = $this->actingAs($admin)->put(route('admin.monetization.update', $campaign), [
            'title' => 'Autumn Architectural Sale 2026',
            'ad_type' => 'sidebar_widget',
            'placement_target' => 'Blog Sidebar',
            'target_url' => 'https://example.com/autumn-sale',
            'is_active' => '1',
        ]);
        $updateRes->assertRedirect(route('admin.monetization.index'));
        $this->assertSame('Autumn Architectural Sale 2026', $campaign->fresh()->title);
        $this->assertSame('sidebar_widget', $campaign->fresh()->ad_type);

        // Toggle pause & active
        $this->actingAs($admin)->postJson(route('admin.monetization.toggle', $campaign))
            ->assertOk()
            ->assertJson(['status' => 'ok', 'is_active' => false, 'status_label' => 'Paused']);

        $this->assertFalse($campaign->fresh()->is_active);

        // Soft delete, restore, and permanently delete campaign
        $this->actingAs($admin)->delete(route('admin.monetization.destroy', $campaign))
            ->assertRedirect(route('admin.monetization.index'));
        $this->assertSoftDeleted('sponsored_campaigns', ['id' => $campaign->id]);

        $this->actingAs($admin)->post(route('admin.monetization.restore', $campaign->id))
            ->assertRedirect(route('admin.monetization.index', ['view' => 'trash']));
        $this->assertDatabaseHas('sponsored_campaigns', ['id' => $campaign->id, 'deleted_at' => null]);

        $this->actingAs($admin)->delete(route('admin.monetization.destroy', $campaign));
        $this->actingAs($admin)->delete(route('admin.monetization.force_delete', $campaign->id))
            ->assertRedirect(route('admin.monetization.index', ['view' => 'trash']));
        $this->assertDatabaseMissing('sponsored_campaigns', ['id' => $campaign->id]);
    }

    public function test_live_campaigns_render_on_public_pages_and_track_impressions_and_clicks(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $banner = SponsoredCampaign::create([
            'title' => 'Horizon Design System Pro',
            'ad_type' => 'horizontal_banner',
            'placement_target' => 'Blog Archive',
            'target_url' => 'https://example.com/horizon',
            'custom_content' => 'Upgrade your UI kit today.<script>alert(1)</script>',
            'is_active' => true,
            'created_by' => $admin->id,
        ]);

        $sidebarAd = SponsoredCampaign::create([
            'title' => 'Cloud Hosting for Laravel',
            'ad_type' => 'sidebar_widget',
            'placement_target' => 'Article Sidebar',
            'target_url' => 'https://example.com/hosting',
            'custom_content' => 'Deploy Laravel in seconds.',
            'is_active' => true,
            'created_by' => $admin->id,
        ]);

        $post = Post::create([
            'title' => 'Modern Blog Monetization Guide',
            'slug' => 'modern-blog-monetization-guide',
            'content' => '<p>Article body</p>',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now(),
            'author_id' => $admin->id,
        ]);

        Auth::logout();
        $this->app['auth']->forgetGuards();

        $blogPage = $this->get(route('frontend.blog.index'));
        $blogPage->assertOk();
        $blogPage->assertSee('Horizon Design System Pro');
        $blogPage->assertDontSee('<script>alert(1)</script>', false);

        $postPage = $this->get(route('frontend.posts.show', $post->slug));
        $postPage->assertOk();
        $postPage->assertSee('Cloud Hosting for Laravel');

        // Track impression
        $this->postJson(route('sponsor.impression', $banner))->assertOk()->assertJson([
            'status' => 'ok',
            'impressions' => 1,
        ]);

        // Track click & redirect
        $clickRes = $this->get(route('sponsor.click', $banner));
        $clickRes->assertRedirect('https://example.com/horizon');

        $banner->refresh();
        $this->assertSame(1, $banner->impressions);
        $this->assertSame(1, $banner->clicks);
        $this->assertSame(100.0, $banner->ctr);
    }

    public function test_unauthorized_user_cannot_manage_campaigns(): void
    {
        $author = User::factory()->create();
        $author->assignRole('Author');

        $this->actingAs($author)->post(route('admin.monetization.store'), [
            'title' => 'Unauthorized Ad',
            'ad_type' => 'horizontal_banner',
        ])->assertForbidden();
    }
}
