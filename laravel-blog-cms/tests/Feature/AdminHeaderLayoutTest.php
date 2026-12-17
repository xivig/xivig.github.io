<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminHeaderLayoutTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_admin_header_has_centered_view_live_site_icon_only_user_button_no_clock_or_live_cms_and_hover_menus(): void
    {
        $admin = User::factory()->create(['name' => 'System Administrator']);
        $admin->assignRole('Super Admin');

        $page = $this->actingAs($admin)->get(route('admin.settings.index'));
        $page->assertOk()
            ->assertDontSee('id="adminLiveClock"', false)
            ->assertDontSee('LIVE CMS')
            ->assertDontSee('header__user-name', false)
            ->assertDontSee('<kbd class="ms-auto header__kbd">?</kbd>', false)
            ->assertSee('header__user-btn--icon-only', false)
            ->assertSee('header__center', false)
            ->assertSee('View Live Site')
            ->assertSee('header__hover-dropdown', false);

        $profilePage = $this->actingAs($admin)->get(route('admin.profile.index'));
        $profilePage->assertOk()
            ->assertSee('cms-profile-identity-card', false)
            ->assertSee('cms-profile-cover', false)
            ->assertSee('cms-profile-avatar-wrap', false)
            ->assertSee('cms-profile-camera-btn', false)
            ->assertSee('cms-profile-workspace-card', false)
            ->assertSee('cms-profile-input', false);
    }
}
