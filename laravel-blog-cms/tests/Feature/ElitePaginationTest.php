<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Blog\Models\Post;
use Tests\TestCase;

class ElitePaginationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_admin_posts_and_public_blog_use_elite_bootstrap_pagination_without_broken_tailwind_svgs(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        for ($i = 1; $i <= 18; $i++) {
            Post::create([
                'title' => "Pagination Article {$i}",
                'slug' => "pagination-article-{$i}",
                'content' => "<p>Content {$i}</p>",
                'status' => 'published',
                'visibility' => 'public',
                'published_at' => now()->subMinutes($i),
                'author_id' => $admin->id,
            ]);
        }

        // 1. Admin posts page renders elite pagination (15 per page -> 2 pages) with preserved status query
        $adminPage = $this->actingAs($admin)->get('/admin/posts?status=published');
        $adminPage->assertOk()
            ->assertSee('xv-pagination', false)
            ->assertSee('bi-chevron-left', false)
            ->assertSee('bi-chevron-right', false)
            ->assertSee('Page 1 of 2')
            ->assertSee('status=published', false)
            ->assertDontSee('w-5 h-5', false);

        // 2. Public /blog archive renders horizontal bullet-free elite pagination (6 per page -> 3 pages)
        $blogPage = $this->get(route('frontend.blog.index'));
        $blogPage->assertOk()
            ->assertSee('xv-pagination', false)
            ->assertSee('list-style: none;', false)
            ->assertSee('flex-direction: row;', false)
            ->assertSee('text-decoration: none !important;', false)
            ->assertSee('Page 1 of 3')
            ->assertSee('#journal-archive', false)
            ->assertSee('?v=', false)
            ->assertDontSee('w-5 h-5', false);

        // 3. Navigating to page 2 and page 3 works cleanly with 6 items per page
        $pageTwo = $this->get('/blog?page=2');
        $pageTwo->assertOk()
            ->assertSee('Page 2 of 3');

        $pageThree = $this->get('/blog?page=3');
        $pageThree->assertOk()
            ->assertSee('Page 3 of 3');

        // 4. Frontend smooth-scroll helper must preserve query-string navigations (?page=2#journal-archive)
        $homeJs = file_get_contents(public_path('assets/home.js'));
        $this->assertNotFalse($homeJs);
        $this->assertStringContainsString('r.pathname===window.location.pathname&&r.search===window.location.search&&r.hash', $homeJs);

        // 5. Admin Settings defaults posts_per_page to 6
        $settingsPage = $this->actingAs($admin)->get(route('admin.settings.index'));
        $settingsPage->assertOk()
            ->assertSee('value="6"', false);
    }

    public function test_settings_accent_color_picker_uses_circular_swatch_class(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $page = $this->actingAs($admin)->get(route('admin.settings.index'));
        $page->assertOk()
            ->assertSee('xv-color-circle', false);
    }
}
