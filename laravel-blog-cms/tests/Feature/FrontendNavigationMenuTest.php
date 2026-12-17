<?php

namespace Tests\Feature;

use App\Models\Gallery;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Blog\Models\Post;
use Modules\Menu\Models\Menu;
use Modules\Menu\Models\MenuItem;
use Modules\PageBuilder\Models\Page;
use Tests\TestCase;

class FrontendNavigationMenuTest extends TestCase
{
    use RefreshDatabase;

    public function test_header_navigation_renders_consistently_across_all_frontend_pages(): void
    {
        $author = User::factory()->create();

        $aboutPage = Page::create([
            'title' => 'About Us',
            'slug' => 'about-us',
            'content_json' => ['html' => '<p>About our editorial platform.</p>'],
            'layout' => 'default',
            'status' => 'published',
            'published_at' => now()->subMinute(),
            'author_id' => $author->id,
        ]);

        $post = Post::create([
            'title' => 'Navigation Consistency Post',
            'slug' => 'navigation-consistency-post',
            'content' => '<p>Article body.</p>',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now()->subMinute(),
            'author_id' => $author->id,
        ]);

        $gallery = Gallery::create([
            'title' => 'Brand Album',
            'slug' => 'brand-album',
            'category' => 'Design',
            'status' => 'published',
            'created_by' => $author->id,
        ]);

        $menu = Menu::create([
            'name' => 'Header Navigation',
            'slug' => 'header-navigation',
        ]);

        MenuItem::create([
            'menu_id' => $menu->id,
            'title' => 'Home',
            'url' => '/',
            'sort_order' => 0,
        ]);

        MenuItem::create([
            'menu_id' => $menu->id,
            'title' => 'About',
            'page_id' => $aboutPage->id,
            'sort_order' => 1,
        ]);

        $resources = MenuItem::create([
            'menu_id' => $menu->id,
            'title' => 'Resources',
            'url' => '#overview',
            'sort_order' => 2,
        ]);

        MenuItem::create([
            'menu_id' => $menu->id,
            'parent_id' => $resources->id,
            'title' => 'Latest Article',
            'post_id' => $post->id,
            'sort_order' => 0,
        ]);

        $routes = [
            '/',
            route('frontend.blog.index'),
            route('frontend.posts.show', $post->slug),
            route('frontend.galleries.index'),
            route('frontend.galleries.show', $gallery->slug),
            '/about-us',
        ];

        foreach ($routes as $uri) {
            $response = $this->get($uri);
            $response->assertStatus(200);
            $response->assertSee('sticky-top');
            $response->assertSee('About');
            $response->assertSee('Resources');
            $response->assertSee('Latest Article');
            $response->assertSee(url('/#overview'), false);
            $response->assertSee('Galleries');
        }
    }
}
