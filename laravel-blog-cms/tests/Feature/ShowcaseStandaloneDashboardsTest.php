<?php

namespace Tests\Feature;

use App\Http\Controllers\ShowcaseController;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ShowcaseStandaloneDashboardsTest extends TestCase
{
    use RefreshDatabase;

    public function test_header_has_showcase_menu_and_showcase_page_lists_all_seven_dashboards(): void
    {
        $home = $this->get('/');
        $home->assertOk()
            ->assertSee('Showcase')
            ->assertSee('showcaseNavDropdown', false)
            ->assertSee('academyNavDropdown', false)
            ->assertSee('resourcesNavDropdown', false)
            ->assertSee('supportNavDropdown', false)
            ->assertSee('XIVIG Showcase')
            ->assertSee('Standalone Dashboards Hub')
            ->assertSee('Documentation Series')
            ->assertSee('Developer Docs')
            ->assertSee('Visual Galleries')
            ->assertSee('About XIVIG')
            ->assertSee('Contact Us')
            ->assertSee(route('frontend.showcase'), false);

        $homeJs = file_get_contents(public_path('assets/home.js'));
        $this->assertNotFalse($homeJs);
        $this->assertStringContainsString('document.querySelectorAll(`.home-academy-toggle`).forEach', $homeJs);
        $this->assertStringContainsString('u.origin===window.location.origin&&t===a', $homeJs);
        $this->assertStringNotContainsString("split(`/`).pop()||`index.html`", $homeJs);

        $showcase = $this->get(route('frontend.showcase'));
        $showcase->assertOk()
            ->assertSee('XIVIG Standalone Dashboards')
            ->assertSee('568')
            ->assertSee('launcherSearch')
            ->assertSee('General Dashboard')
            ->assertSee('E-Commerce Dashboard')
            ->assertSee('Blog CMS Dashboard')
            ->assertSee('Course LMS Dashboard')
            ->assertSee('Projects Dashboard')
            ->assertSee('Pipeline &amp; Deployments', false)
            ->assertSee('Analytics Dashboard');

        foreach (ShowcaseController::modules() as $mod) {
            $showcase->assertSee($mod['launchUrl'], false);
        }

        $this->get('/sitemap.xml')
            ->assertOk()
            ->assertSee('/showcase');
    }

    public function test_standalone_dashboard_routes_and_assets_serve_cleanly_and_block_traversal(): void
    {
        $this->get('/standalone-dashboards')
            ->assertRedirect(route('frontend.showcase'));

        $this->get('/standalone-dashboards/index.html')
            ->assertRedirect(route('frontend.showcase'));

        foreach (ShowcaseController::modules() as $mod) {
            $folder = $mod['folder'];

            $this->get('/standalone-dashboards/' . $folder . '/index.html')
                ->assertOk()
                ->assertHeader('X-Content-Type-Options', 'nosniff');

            foreach ($mod['quickLinks'] ?? [] as $ql) {
                $this->get('/standalone-dashboards/' . $folder . '/' . ltrim($ql['path'], '/'))
                    ->assertOk();
            }

            $jsResponse = $this->get('/standalone-dashboards/' . $folder . '/assets/main.js');
            $jsResponse->assertOk();
            $this->assertStringContainsString('javascript', strtolower((string) $jsResponse->headers->get('Content-Type')));
        }

        // Security checks: traversal and hidden dotfiles must return 404.
        $this->get('/standalone-dashboards/.nojekyll')->assertNotFound();
        $this->get('/standalone-dashboards/01-general-dashboard/../manifest.json')->assertNotFound();
        $this->get('/standalone-dashboards/../../.env')->assertNotFound();
    }
}
