<?php

namespace Tests\Feature;

use App\Models\Setting;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Spatie\Activitylog\Models\Activity;
use Tests\TestCase;

class SiteMaintenanceAndIntegrationsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_settings_page_displays_site_maintenance_and_external_integrations(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $response = $this->actingAs($admin)->get(route('admin.settings.index'));

        $response->assertOk();
        $response->assertSee('Site Maintenance');
        $response->assertSee('Control public access during architectural refinement.');
        $response->assertSee('External Integrations');
        $response->assertSee('Google Analytics G-ID');
        $response->assertSee('OpenAI API Key (AI Content)');
        $response->assertSee('Mailchimp API Key');
        $response->assertSee('Mailchimp List ID');
        $response->assertSee('Sync Integrations');
    }

    public function test_admin_can_toggle_site_maintenance_and_standard_users_receive_503(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Admin');

        $standardUser = User::factory()->create();
        $standardUser->assignRole('Author');

        // Enable maintenance mode
        $enableResponse = $this->actingAs($admin)->postJson(route('admin.settings.maintenance'), [
            'enabled' => true,
        ]);

        $enableResponse->assertOk()->assertJson([
            'status' => 'ok',
            'enabled' => true,
        ]);

        $this->assertTrue(Setting::isMaintenanceMode());
        $this->assertDatabaseHas('activity_log', [
            'log_name' => 'settings',
            'event' => 'maintenance_enabled',
            'causer_id' => $admin->id,
        ]);

        // Guest receives 503 on landing page and blog
        Auth::logout();
        $this->app['auth']->forgetGuards();
        $this->get('/')->assertStatus(503)->assertSee('Scheduled Maintenance');
        $this->get('/blog')->assertStatus(503);

        // Standard user receives 503 on landing page
        $this->actingAs($standardUser)->get('/')->assertStatus(503);

        // Login route remains accessible for unauthenticated admins
        Auth::logout();
        $this->app['auth']->forgetGuards();
        $this->get(route('login'))->assertOk();

        // Admin bypasses maintenance mode on public site and admin panel
        $this->actingAs($admin)->get('/')->assertOk();
        $this->actingAs($admin)->get(route('admin.settings.index'))
            ->assertOk()
            ->assertSee('Warning: Public Redirection Active');

        // Disable maintenance mode
        $disableResponse = $this->actingAs($admin)->postJson(route('admin.settings.maintenance'), [
            'enabled' => false,
        ]);

        $disableResponse->assertOk()->assertJson([
            'status' => 'ok',
            'enabled' => false,
        ]);

        $this->assertFalse(Setting::isMaintenanceMode());
        Auth::logout();
        $this->app['auth']->forgetGuards();
        $this->get('/')->assertOk();
    }

    public function test_unauthorized_user_cannot_toggle_maintenance_or_sync_integrations(): void
    {
        $author = User::factory()->create();
        $author->assignRole('Author');

        $this->actingAs($author)->postJson(route('admin.settings.maintenance'), [
            'enabled' => true,
        ])->assertForbidden();

        $this->actingAs($author)->postJson(route('admin.settings.integrations'), [
            'google_analytics_id' => 'G-TEST123456',
        ])->assertForbidden();

        $this->assertFalse(Setting::isMaintenanceMode());
        $this->assertNull(Setting::getValue('google_analytics_id'));
    }

    public function test_external_integrations_encrypt_secrets_redact_logs_and_inject_ga_tag(): void
    {
        $superAdmin = User::factory()->create();
        $superAdmin->assignRole('Super Admin');

        $openAiSecret = 'sk-test-secret-openai-9999';
        $mailchimpSecret = 'mc-test-secret-key-us21';

        $response = $this->actingAs($superAdmin)->post(route('admin.settings.integrations'), [
            'google_analytics_id' => 'G-ABC1234567',
            'openai_api_key' => $openAiSecret,
            'mailchimp_api_key' => $mailchimpSecret,
            'mailchimp_list_id' => 'list_98765',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        // Non-secret identifiers stored cleanly
        $this->assertSame('G-ABC1234567', Setting::getValue('google_analytics_id'));
        $this->assertSame('list_98765', Setting::getValue('mailchimp_list_id'));

        // Secrets encrypted at rest and decrypted via helper
        $this->assertNotSame($openAiSecret, Setting::getValue('openai_api_key'));
        $this->assertNotSame($mailchimpSecret, Setting::getValue('mailchimp_api_key'));
        $this->assertSame($openAiSecret, Setting::getSecret('openai_api_key'));
        $this->assertSame($mailchimpSecret, Setting::getSecret('mailchimp_api_key'));

        // Secrets redacted in activity_log
        $secretLog = Activity::where('log_name', 'settings')
            ->where('description', 'like', '%openai_api_key%')
            ->latest()
            ->first();
        $this->assertNotNull($secretLog);
        $this->assertSame('[REDACTED]', $secretLog->properties['attributes']['value'] ?? null);

        // Settings page never exposes plaintext secrets in HTML
        $settingsPage = $this->actingAs($superAdmin)->get(route('admin.settings.index'));
        $settingsPage->assertOk();
        $settingsPage->assertDontSee($openAiSecret);
        $settingsPage->assertDontSee($mailchimpSecret);
        $settingsPage->assertSee('G-ABC1234567');
        $settingsPage->assertSee('list_98765');

        // Submitting sentinel mask preserves existing secrets
        $mask = '••••••••••••••••••••••••';
        $this->actingAs($superAdmin)->post(route('admin.settings.integrations'), [
            'google_analytics_id' => 'G-ABC1234567',
            'openai_api_key' => $mask,
            'mailchimp_api_key' => $mask,
            'mailchimp_list_id' => 'list_98765',
        ])->assertRedirect();

        $this->assertSame($openAiSecret, Setting::getSecret('openai_api_key'));
        $this->assertSame($mailchimpSecret, Setting::getSecret('mailchimp_api_key'));

        // Public frontend includes Google Analytics gtag snippet
        $home = $this->get('/');
        $home->assertOk();
        $home->assertSee('https://www.googletagmanager.com/gtag/js?id=G-ABC1234567', false);
        $home->assertSee('G-ABC1234567');

        // Clearing a secret field removes it
        $this->actingAs($superAdmin)->post(route('admin.settings.integrations'), [
            'google_analytics_id' => '',
            'openai_api_key' => '',
            'mailchimp_api_key' => '',
            'mailchimp_list_id' => '',
        ])->assertRedirect();

        $this->assertNull(Setting::getSecret('openai_api_key'));
        $this->assertNull(Setting::getSecret('mailchimp_api_key'));
        $this->assertNull(Setting::getValue('google_analytics_id'));
    }

    public function test_invalid_google_analytics_id_is_rejected(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Admin');

        $response = $this->actingAs($admin)->postJson(route('admin.settings.integrations'), [
            'google_analytics_id' => 'invalid-ga-id',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['google_analytics_id']);
    }

    public function test_brand_identity_and_shell_localization_settings_persist_and_render(): void
    {
        \Illuminate\Support\Facades\Storage::fake('public');

        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $logo = \Illuminate\Http\UploadedFile::fake()->image('brand-mark.png', 120, 120);

        $brandRes = $this->actingAs($admin)->postJson(route('admin.settings.branding'), [
            'brand_name' => 'XIVIG ARCHITECTURE',
            'accent_color' => '#10b981',
            'brand_logo' => $logo,
        ]);

        $brandRes->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('branding.brand_name', 'XIVIG ARCHITECTURE')
            ->assertJsonPath('branding.accent_color', '#10B981')
            ->assertJsonPath('branding.has_custom_logo', true);

        $this->assertSame('XIVIG ARCHITECTURE', Setting::getValue('brand_name'));
        $this->assertSame('#10B981', Setting::getValue('accent_color'));
        $savedLogoPath = Setting::getValue('brand_logo');
        $this->assertStringStartsWith('/storage/branding/', (string) $savedLogoPath);

        // Save Shell Behavior, Locale (Arabic RTL), and Extensions state
        $shellRes = $this->actingAs($admin)->postJson(route('admin.settings.shell'), [
            'shell_demo_role' => 'editor',
            'shell_permission_policy' => 'lock',
            'unsaved_guard_enabled' => false,
            'app_locale' => 'ar',
            'extension_states' => [
                'command-shortcuts' => true,
                'rtl-auto-locale' => true,
            ],
        ]);

        $shellRes->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('shell.demo_role', 'editor')
            ->assertJsonPath('shell.permission_policy', 'lock')
            ->assertJsonPath('shell.unsaved_guard', false)
            ->assertJsonPath('shell.locale', 'ar');

        // Revisit /admin/settings and confirm persisted branding + RTL/locale + shell controls render cleanly
        $page = $this->actingAs($admin)->get(route('admin.settings.index'));
        $page->assertOk()
            ->assertSee('Brand Identity &amp; Accent', false)
            ->assertSee('Shell Behavior &amp; Permission Subsystem', false)
            ->assertSee('Extensions &amp; Localization Runtime', false)
            ->assertSee('XIVIG ARCHITECTURE')
            ->assertSee('#10B981')
            ->assertSee('<html lang="ar" dir="rtl">', false)
            ->assertSee('id="adminExtensionsList"', false);

        // Non-admin user cannot mutate branding or shell preferences
        $author = User::factory()->create();
        $author->assignRole('Author');
        $this->actingAs($author)->postJson(route('admin.settings.branding'), [
            'brand_name' => 'Hacked',
            'accent_color' => '#000000',
        ])->assertForbidden();
        $this->actingAs($author)->postJson(route('admin.settings.shell'), [
            'shell_demo_role' => 'guest',
        ])->assertForbidden();
    }

    public function test_seo_settings_save_verification_tags_and_robots_txt_live(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $this->actingAs($admin)->get(route('admin.seo.index'))
            ->assertOk()
            ->assertSee('Default Meta Tags')
            ->assertSee('Site Verification')
            ->assertSee('Robots.txt Content');

        $saveRes = $this->actingAs($admin)->postJson(route('admin.seo.settings.save'), [
            'seo_meta_title' => 'XivigApp - Architect OS',
            'seo_meta_description' => 'The most advanced Laravel Admin Dashboard.',
            'seo_meta_keywords' => 'laravel, admin, dashboard, xivig',
            'google_site_verification' => 'google-token-xyz123',
            'bing_site_verification' => 'bing-token-abc987',
            'seo_robots_txt' => "User-agent: *\nDisallow: /admin\nAllow: /",
        ]);

        $saveRes->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('seo.seo_meta_title', 'XivigApp - Architect OS');

        // Frontend renders saved title, description, keywords, and search engine verification tags
        $home = $this->get('/');
        $home->assertOk()
            ->assertSee('<title>XivigApp - Architect OS</title>', false)
            ->assertSee('The most advanced Laravel Admin Dashboard.')
            ->assertSee('laravel, admin, dashboard, xivig')
            ->assertSee('name="google-site-verification" content="google-token-xyz123"', false)
            ->assertSee('name="msvalidate.01" content="bing-token-abc987"', false);

        // /robots.txt endpoint serves the configured directives
        $robots = $this->get(route('robots.txt'));
        $robots->assertOk()
            ->assertSee('Disallow: /admin');

        // Non-admin Author cannot update global SEO settings
        $author = User::factory()->create();
        $author->assignRole('Author');
        $this->actingAs($author)->postJson(route('admin.seo.settings.save'), [
            'seo_meta_title' => 'Hacked Title',
        ])->assertForbidden();
    }
}
