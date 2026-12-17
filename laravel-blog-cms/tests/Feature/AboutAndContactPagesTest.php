<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\PageBuilder\Models\Page;
use Tests\TestCase;

class AboutAndContactPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_about_and_about_us_render_dist_showcase_layout(): void
    {
        $author = User::factory()->create();

        Page::create([
            'title' => 'About Us',
            'slug' => 'about-us',
            'content_json' => [
                ['type' => 'heading', 'level' => 'h1', 'text' => 'About Our Publishing Engine'],
            ],
            'layout' => 'default',
            'status' => 'published',
            'published_at' => now()->subMinute(),
            'author_id' => $author->id,
        ]);

        foreach (['/about-us', '/about'] as $uri) {
            $response = $this->get($uri);
            $response->assertStatus(200);
            $response->assertSee('Engineered for Velocity.');
            $response->assertSee('Engineering Principles');
            $response->assertSee('Architectural Leadership');
            $response->assertSee('avatar-07.jpg');
            $response->assertSee(url('/contact-us'), false);
        }
    }

    public function test_contact_and_contact_us_render_dist_layout_with_live_inquiry_form(): void
    {
        foreach (['/contact-us', '/contact'] as $uri) {
            $response = $this->get($uri);
            $response->assertStatus(200);
            $response->assertSee('Start a Conversation with');
            $response->assertSee('Send an Inquiry');
            $response->assertSee('Inquiry Topic');
            $response->assertSee('Team Size');
            $response->assertSee('Engineering &amp; Editorial Desk', false);
            $response->assertSee('contact-topic-pill');
            $response->assertSee(route('contact.store'), false);
            $response->assertSee('id="pageContactCaptcha"', false);
        }
    }
}
