<?php

namespace Tests\Feature;

use App\Models\Setting;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Modules\Menu\Models\Menu;
use Modules\PageBuilder\Models\Page;
use Tests\TestCase;

class NavigationAndFooterStudioTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_menus_page_displays_header_navigation_footer_links_dynamic_pages_and_footer_customization(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $page = Page::create([
            'title' => 'Privacy Policy',
            'slug' => 'privacy',
            'layout' => 'home',
            'content_json' => [['type' => 'paragraph', 'text' => 'Privacy details']],
            'status' => 'published',
            'author_id' => $admin->id,
            'published_at' => now(),
        ]);

        $response = $this->actingAs($admin)->get(route('admin.menus.index'));

        $response->assertOk();
        $response->assertSee('Header Navigation');
        $response->assertSee('Footer Links');
        $response->assertSee('Dynamic Pages');
        $response->assertSee('Footer Customization');
        $response->assertSee('Privacy Policy');
        $response->assertSee('/privacy');
        $response->assertSee('HOME');
        $response->assertSee(route('admin.pages.edit', $page->id), false);

        $this->assertDatabaseHas('menus', ['slug' => 'header-navigation']);
        $this->assertDatabaseHas('menus', ['slug' => 'footer-links']);
    }

    public function test_header_navigation_and_footer_links_persist_hierarchically_and_render_on_frontend(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Admin');

        $headerMenu = Menu::firstOrCreate(['slug' => 'header-navigation'], ['name' => 'Header Navigation']);
        $footerMenu = Menu::firstOrCreate(['slug' => 'footer-links'], ['name' => 'Footer Links']);

        $headerResponse = $this->actingAs($admin)->postJson(route('admin.menus.items.save', $headerMenu->id), [
            'items' => [
                [
                    'title' => 'Home',
                    'url' => '/',
                    'children' => [
                        ['title' => 'Sub Docs', 'url' => '/docs'],
                    ],
                ],
                [
                    'title' => 'Blog',
                    'url' => '/blog',
                    'children' => [],
                ],
            ],
        ]);

        $headerResponse->assertOk()->assertJson(['success' => true]);
        $this->assertDatabaseHas('menu_items', [
            'menu_id' => $headerMenu->id,
            'title' => 'Home',
            'url' => '/',
            'sort_order' => 0,
        ]);
        $this->assertDatabaseHas('menu_items', [
            'menu_id' => $headerMenu->id,
            'title' => 'Sub Docs',
            'url' => '/docs',
        ]);

        $footerResponse = $this->actingAs($admin)->postJson(route('admin.menus.items.save', $footerMenu->id), [
            'items' => [
                ['title' => 'Privacy Policy', 'url' => '/privacy'],
                ['title' => 'Terms of Service', 'url' => '/terms'],
            ],
        ]);

        $footerResponse->assertOk()->assertJson(['success' => true]);

        // Re-visiting /admin/menus after nested items exist must render cleanly without error
        $revisit = $this->actingAs($admin)->get(route('admin.menus.index'));
        $revisit->assertOk();
        $revisit->assertSee('Sub Docs');
        $revisit->assertSee('Privacy Policy');

        // Verify public frontend renders footer links and header dropdown sub-item
        Auth::logout();
        $this->app['auth']->forgetGuards();

        $home = $this->get('/');
        $home->assertOk();
        $home->assertSee('footer-social-pill');
        $home->assertSee('bi-github');
        $home->assertSee('bi-twitter-x');
        $home->assertSee('bi-linkedin');
        $home->assertSee('bi-discord');
        $home->assertSee('Sub Docs');
        $home->assertSee('Privacy Policy');
        $home->assertSee('Terms of Service');
    }

    public function test_footer_customization_saves_sanitized_copyright_and_social_links(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $response = $this->actingAs($admin)->post(route('admin.menus.footer_customization'), [
            'footer_copyright_html' => 'Copyrights &copy; 2026 Xivig Architect OS. <script>alert(1)</script>All rights reserved.',
            'social_facebook_url' => 'https://facebook.com/xivig',
            'social_twitter_url' => 'https://twitter.com/xivig',
            'social_instagram_url' => 'https://instagram.com/xivig',
            'social_linkedin_url' => 'https://linkedin.com/company/xivig',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $savedCopyright = Setting::getValue('footer_copyright_html');
        $this->assertStringContainsString('Copyrights &copy; 2026 Xivig Architect OS.', $savedCopyright);
        $this->assertStringNotContainsString('<script>', $savedCopyright);

        $this->assertSame('https://facebook.com/xivig', Setting::getValue('social_facebook_url'));
        $this->assertSame('https://twitter.com/xivig', Setting::getValue('social_twitter_url'));

        Auth::logout();
        $this->app['auth']->forgetGuards();

        $home = $this->get('/');
        $home->assertOk();
        $home->assertSee('Copyrights &copy; 2026 Xivig Architect OS.', false);
        $home->assertSee('https://facebook.com/xivig', false);
        $home->assertSee('https://linkedin.com/company/xivig', false);
    }

    public function test_unauthorized_user_cannot_modify_menus_or_footer_customization(): void
    {
        $author = User::factory()->create();
        $author->assignRole('Author');

        $headerMenu = Menu::firstOrCreate(['slug' => 'header-navigation'], ['name' => 'Header Navigation']);

        $this->actingAs($author)->postJson(route('admin.menus.items.save', $headerMenu->id), [
            'items' => [['title' => 'Hack', 'url' => '/hack']],
        ])->assertForbidden();

        $this->actingAs($author)->postJson(route('admin.menus.footer_customization'), [
            'footer_copyright_html' => 'Tampered',
        ])->assertForbidden();
    }

    public function test_invalid_social_url_fails_validation(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Admin');

        $this->actingAs($admin)->postJson(route('admin.menus.footer_customization'), [
            'social_facebook_url' => 'not-a-valid-url',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['social_facebook_url']);

        $this->actingAs($admin)->postJson(route('admin.menus.footer_customization'), [
            'social_links' => [
                ['platform' => 'youtube', 'label' => 'YouTube', 'icon' => 'bi-youtube', 'url' => 'invalid-url', 'enabled' => true],
            ],
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['social_links.0.url']);
    }

    public function test_dynamic_footer_sharing_icons_add_reorder_toggle_and_clear(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $payload = [
            'footer_copyright_html' => 'Copyrights &copy; 2027 Dynamic Footer',
            'social_links' => [
                ['platform' => 'youtube', 'label' => 'YouTube', 'icon' => 'bi-youtube', 'url' => 'https://youtube.com/@xivig', 'enabled' => true],
                ['platform' => 'rss', 'label' => 'RSS Feed', 'icon' => 'bi-rss-fill', 'url' => 'https://example.com/feed.xml', 'enabled' => true],
                ['platform' => 'discord', 'label' => 'Discord', 'icon' => 'bi-discord', 'url' => 'https://discord.gg/hidden', 'enabled' => false],
            ],
        ];

        $this->actingAs($admin)->postJson(route('admin.menus.footer_customization'), $payload)
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('social_links.0.icon', 'bi-youtube')
            ->assertJsonPath('social_links.1.icon', 'bi-rss-fill');

        Auth::logout();
        $this->app['auth']->forgetGuards();

        $home = $this->get('/');
        $home->assertOk()
            ->assertSee('https://youtube.com/@xivig', false)
            ->assertSee('bi-youtube')
            ->assertSee('https://example.com/feed.xml', false)
            ->assertSee('bi-rss-fill')
            ->assertDontSee('https://discord.gg/hidden', false)
            ->assertDontSee('https://github.com"', false);

        // Removing all sharing icons leaves no fallback hardcoded icons on the public footer
        $this->actingAs($admin)->postJson(route('admin.menus.footer_customization'), [
            'footer_copyright_html' => 'Copyrights &copy; 2027 Minimal Footer',
            'social_links' => [],
        ])->assertOk();

        Auth::logout();
        $this->app['auth']->forgetGuards();

        $this->get('/')
            ->assertOk()
            ->assertDontSee('footer-social-pill');
    }
}
