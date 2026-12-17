<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FeaturesAndLearningPathsTest extends TestCase
{
    use RefreshDatabase;

    public function test_home_page_displays_detailed_features_and_all_four_learning_paths(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
        $response->assertSee('Ready-to-Deploy Platform Capabilities');
        $response->assertSee('Editorial Command Center');
        $response->assertSee('Post Insights &amp; Reader Telemetry', false);
        $response->assertSee('Design Tokens &amp; Accessible UI Architecture', false);
        $response->assertSee('Zero-Dependency ES2022 Engineering');
        $response->assertSee('Deterministic Vite 8 &amp; Edge CI/CD Pipelines', false);
        $response->assertSee('Hardened Extensions &amp; Enterprise Laravel Delivery', false);
        $response->assertSee(route('frontend.features'), false);
        $response->assertSee(route('frontend.learning_paths'), false);
        $response->assertSee('https://xivig.github.io/', false);
        $response->assertSee('https://xivig.github.io/home/features.html', false);
        $response->assertSee('https://xivig.github.io/design-system.html', false);
        $response->assertSee('https://xivig.github.io/admin-settings.html', false);
        $response->assertSee('https://xivig.github.io/blog-dashboard.html', false);
        $response->assertSee('https://xivig.github.io/blog-analytics.html', false);
        $response->assertSee('https://xivig.github.io/blog-media.html', false);
        $response->assertSee('https://xivig.github.io/chat.html', false);
        $response->assertSee('https://xivig.github.io/blog-campaigns.html', false);
        $response->assertSee('https://xivig.github.io/user-roles.html', false);
        $response->assertSee('https://github.com/xivig/xivig.github.io', false);
        $response->assertSee('hero-metrics');
        $response->assertSee('cta-banner-compact');
    }

    public function test_features_page_renders_all_showcase_modules(): void
    {
        $response = $this->get(route('frontend.features'));

        $response->assertStatus(200);
        $response->assertSee('The Flagship Application Showcase');
        $response->assertSee('Editorial Command Center');
        $response->assertSee('Journal, Galleries &amp; Media Studio', false);
        $response->assertSee('SEO Engine &amp; Monetization', false);
        $response->assertSee('RBAC, OTP Reset &amp; Hardening', false);
        $response->assertSee('https://xivig.github.io/blog-dashboard.html', false);
        $response->assertSee('https://xivig.github.io/blog-analytics.html', false);
        $response->assertSee('https://xivig.github.io/overview.html', false);
        $response->assertSee('xv-btn-fit-row', false);
        $response->assertSee('xv-btn-fit-stack mx-auto', false);
        $response->assertSee('Unified Tokens. Zero Guesswork.');
    }

    public function test_learning_paths_page_renders_milestones_and_supports_track_query_filtering(): void
    {
        $all = $this->get(route('frontend.learning_paths'));

        $all->assertStatus(200);
        $all->assertSee('Choose Your Learning Path');
        $all->assertSee('TRACK 01');
        $all->assertSee('TRACK 04');
        $all->assertSee('Path Milestones');

        $filtered = $this->get(route('frontend.learning_paths', ['track' => 'Cloud & DevOps']));
        $filtered->assertStatus(200);
        $filtered->assertSee('Deterministic Vite 8 &amp; Edge CI/CD Pipelines', false);
    }

    public function test_instructors_page_and_academy_dropdown_render_faculty_directory(): void
    {
        $home = $this->get('/');
        $home->assertStatus(200);
        $home->assertSee('Meet instructors');
        $home->assertSee(route('frontend.instructors'), false);
        $home->assertDontSee('Read the blog');

        $instructors = $this->get(route('frontend.instructors'));
        $instructors->assertStatus(200);
        $instructors->assertSee('Meet the XIVIG Instructors');
        $instructors->assertSee('Prof. Devonne Wallbridge');
        $instructors->assertSee('Dr. Julian Mercer');
        $instructors->assertSee('Aria Montgomery');
        $instructors->assertSee('Marcus Vance');
        $instructors->assertSee('Elena Rostova');
        $instructors->assertSee('Daniel Okafor');
        $instructors->assertSee('hero-metrics');
        $instructors->assertSee('cta-banner-compact');
    }

    public function test_galleries_uses_compact_section_margin_and_sitemap_includes_instructors(): void
    {
        $this->get(route('frontend.galleries.index'))
            ->assertStatus(200)
            ->assertSee('<section class="py-100">', false);

        $this->get('/sitemap.xml')
            ->assertStatus(200)
            ->assertSee('/features')
            ->assertSee('/learning-paths')
            ->assertSee('/instructors')
            ->assertSee('/docs');
    }

    public function test_home_header_links_docs_and_docs_page_renders_dist_home_sections(): void
    {
        $home = $this->get('/');
        $home->assertStatus(200)
            ->assertSee(route('frontend.docs'), false);

        $docs = $this->get(route('frontend.docs'));
        $docs->assertStatus(200)
            ->assertSee('Build with')
            ->assertSee('XIVIG Architecture.')
            ->assertSee('id="homeDocFilter"', false)
            ->assertSee('id="homeDocNav"', false)
            ->assertSee('Installation &amp; Local Development', false)
            ->assertSee('Starter Projects &amp; Real Integration Examples', false);
    }

    public function test_homepage_journal_section_limits_to_six_published_posts(): void
    {
        $author = \App\Models\User::factory()->create();

        for ($i = 1; $i <= 10; $i++) {
            \Modules\Blog\Models\Post::create([
                'title' => "Home Article {$i}",
                'slug' => "home-article-{$i}",
                'excerpt' => "Excerpt {$i}",
                'content' => "<p>Body {$i}</p>",
                'status' => 'published',
                'visibility' => 'public',
                'published_at' => now()->subMinutes($i),
                'author_id' => $author->id,
            ]);
        }

        $home = $this->get('/');
        $home->assertStatus(200);
        $html = $home->getContent();
        $this->assertSame(6, substr_count($html, 'class="col-md-6 col-xl-4 journal-post-col"'));
    }
}
