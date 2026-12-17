<?php

namespace Tests\Feature;

use App\Models\BackupVerification;
use App\Models\SecurityEvent;
use App\Models\Setting;
use App\Models\SettingHistory;
use App\Models\SponsoredCampaign;
use App\Models\User;
use App\Support\AdPlacementManager;
use App\Support\TotpService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Mews\Captcha\Facades\Captcha;
use Modules\Blog\Models\Category;
use Modules\Blog\Models\Post;
use Modules\Comment\Models\Comment;
use Modules\Newsletter\Models\NewsletterCampaign;
use Modules\Newsletter\Models\NewsletterSubscriber;
use Tests\TestCase;

class RoadmapTenModulesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_users_mfa_passkey_and_individual_session_revocation(): void
    {
        $user = User::factory()->create([
            'password' => bcrypt('SecretPass!2027'),
            'status' => 'active',
        ]);
        $user->assignRole('Super Admin');

        // 1. Setup & confirm TOTP MFA
        $setupRes = $this->actingAs($user)->postJson(route('admin.profile.mfa.setup'));
        $setupRes->assertOk()->assertJson(['success' => true]);
        $secret = $setupRes->json('secret');
        $this->assertNotEmpty($secret);

        $code = TotpService::currentCode($secret);
        $this->actingAs($user)->post(route('admin.profile.mfa.confirm'), ['code' => $code])
            ->assertRedirect(route('admin.profile.index', ['tab' => 'security']));

        $user->refresh();
        $this->assertTrue($user->mfa_enabled);
        $this->assertCount(8, $user->mfa_recovery_codes);

        // 2. Register a WebAuthn passkey challenge + credential
        $challengeRes = $this->actingAs($user)->postJson(route('admin.profile.passkeys.challenge'));
        $challengeRes->assertOk();
        $rawChallenge = base64_decode($challengeRes->json('challenge'));
        $clientData = base64_encode(json_encode([
            'type' => 'webauthn.create',
            'challenge' => rtrim(strtr(base64_encode($rawChallenge), '+/', '-_'), '='),
        ]));

        $this->actingAs($user)->postJson(route('admin.profile.passkeys.store'), [
            'name' => 'Hardware YubiKey',
            'credential_id' => 'cred-yubi-12345',
            'client_data_json' => $clientData,
        ])->assertOk()->assertJson(['success' => true]);

        // 3. Individual session termination removes target session
        DB::table('sessions')->insert([
            'id' => 'other-device-session-1',
            'user_id' => $user->id,
            'ip_address' => '203.0.113.55',
            'user_agent' => 'TestBrowser',
            'payload' => base64_encode('test'),
            'last_activity' => now()->timestamp,
        ]);
        $this->actingAs($user)->delete(route('admin.profile.sessions.revoke_one', 'other-device-session-1'))
            ->assertRedirect(route('admin.profile.index', ['tab' => 'security']));
        $this->assertDatabaseMissing('sessions', ['id' => 'other-device-session-1']);

        // 4. Signing in requires MFA verification step before granting auth
        auth()->logout();
        Captcha::shouldReceive('check')->once()->andReturn(true);

        $loginRes = $this->post(route('login'), [
            'email' => $user->email,
            'password' => 'SecretPass!2027',
            'captcha' => 'valid-code',
        ]);
        $loginRes->assertRedirect(route('mfa.challenge'));
        $this->assertGuest();

        $this->post(route('mfa.verify'), ['code' => '000000'])
            ->assertSessionHasErrors('code');
        $this->assertGuest();

        $validMfa = TotpService::currentCode($secret);
        $this->post(route('mfa.verify'), ['code' => $validMfa])
            ->assertRedirect('/admin');
        $this->assertAuthenticatedAs($user);

        // 5. Passkey passwordless login flow
        auth()->logout();
        $opts = $this->getJson(route('passkey.options'))->assertOk();
        $authChallenge = base64_decode($opts->json('challenge'));
        $authClientData = base64_encode(json_encode([
            'type' => 'webauthn.get',
            'challenge' => rtrim(strtr(base64_encode($authChallenge), '+/', '-_'), '='),
        ]));
        $this->postJson(route('passkey.login'), [
            'credential_id' => 'cred-yubi-12345',
            'client_data_json' => $authClientData,
        ])->assertOk()->assertJson(['success' => true]);
        $this->assertAuthenticatedAs($user);
    }

    public function test_security_login_anomaly_detection_and_resolution(): void
    {
        $admin = User::factory()->create([
            'password' => bcrypt('SecretPass!2027'),
            'status' => 'active',
        ]);
        $admin->assignRole('Super Admin');

        // Baseline login from first IP
        Captcha::shouldReceive('check')->twice()->andReturn(true);
        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.10'])
            ->post(route('login'), [
                'email' => $admin->email,
                'password' => 'SecretPass!2027',
                'captcha' => 'ok',
            ])->assertRedirect('/admin');

        auth()->logout();

        // Login from unrecognized IP triggers new_ip_login anomaly alert
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.99'])
            ->post(route('login'), [
                'email' => $admin->email,
                'password' => 'SecretPass!2027',
                'captcha' => 'ok',
            ])->assertRedirect('/admin');

        $anomaly = SecurityEvent::where('user_id', $admin->id)->where('event_type', 'new_ip_login')->first();
        $this->assertNotNull($anomaly);
        $this->assertSame('warning', $anomaly->severity);

        $this->actingAs($admin)->get(route('admin.audit_logs.index'))
            ->assertOk()
            ->assertSee('Security Anomaly');

        $this->actingAs($admin)->post(route('admin.audit_logs.security.resolve', $anomaly->id))
            ->assertRedirect();
        $this->assertNotNull($anomaly->fresh()->resolved_at);
    }

    public function test_comment_spam_detection_and_moderation_queue(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $member = User::factory()->create();
        $post = Post::create([
            'title' => 'Discussion Thread',
            'slug' => 'discussion-thread',
            'content' => '<p>Body</p>',
            'status' => 'published',
            'visibility' => 'public',
            'allow_comments' => true,
            'author_id' => $admin->id,
        ]);

        // Obvious spam payload gets automatically quarantined
        $this->actingAs($member)->post(route('comments.store'), [
            'post_id' => $post->id,
            'content' => 'Visit https://spam1.example https://spam2.example https://spam3.example FREE MONEY buy followers now!',
        ])->assertRedirect();

        $spamComment = Comment::where('post_id', $post->id)->firstOrFail();
        $this->assertSame('spam', $spamComment->status);
        $this->assertGreaterThanOrEqual(60, $spamComment->spam_score);

        // Admin queue displays spam score & filter tabs
        $this->actingAs($admin)->get(route('admin.comments.index', ['status' => 'spam']))
            ->assertOk()
            ->assertSee('Spam Score:');
    }

    public function test_newsletter_double_opt_in_and_campaign_builder(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        // Enable Double Opt-In
        Setting::setValue('newsletter_double_opt_in', '1', 'newsletter');

        $subRes = $this->postJson(route('newsletter.subscribe'), [
            'email' => 'double-opt@example.com',
        ]);
        $subRes->assertOk()->assertJson(['status' => 'pending_verification']);

        $subscriber = NewsletterSubscriber::where('email', 'double-opt@example.com')->firstOrFail();
        $this->assertSame('pending', $subscriber->status);
        $this->assertNotEmpty($subscriber->verification_token);

        // Unsigned confirmation request is blocked
        $this->get(route('newsletter.confirm', ['token' => $subscriber->verification_token]))
            ->assertForbidden();

        // Signed verification confirms subscriber cleanly
        $signedUrl = URL::temporarySignedRoute('newsletter.confirm', now()->addHour(), ['token' => $subscriber->verification_token]);
        $this->get($signedUrl)->assertRedirect('/');

        $subscriber->refresh();
        $this->assertSame('subscribed', $subscriber->status);
        $this->assertNotNull($subscriber->confirmed_at);

        // Admin creates and dispatches a newsletter campaign
        $this->actingAs($admin)->post(route('admin.newsletter.campaigns.store'), [
            'subject' => 'Release v2 Digest',
            'preview_text' => 'What shipped this week',
            'body_html' => '<p>Hello engineering subscribers!</p>',
        ])->assertRedirect();

        $campaign = NewsletterCampaign::where('subject', 'Release v2 Digest')->firstOrFail();
        $this->assertSame('draft', $campaign->status);

        $this->actingAs($admin)->post(route('admin.newsletter.campaigns.send', $campaign->id))
            ->assertRedirect();

        $campaign->refresh();
        $this->assertSame('sent', $campaign->status);
        $this->assertSame(1, (int) $campaign->recipient_count);
    }

    public function test_full_text_search_facets_and_localization_workflow(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $cat = Category::create(['name' => 'Engineering', 'slug' => 'engineering', 'status' => 'active']);
        $post = Post::create([
            'title' => 'Laravel Scout Architecture Deep Dive',
            'slug' => 'laravel-scout-architecture',
            'excerpt' => 'Full text guide',
            'content' => '<p>Building fast search indexes in Laravel.</p>',
            'status' => 'published',
            'visibility' => 'public',
            'locale' => 'en',
            'published_at' => now()->subMinute(),
            'author_id' => $admin->id,
        ]);
        $post->categories()->attach($cat->id);

        // Create Spanish translation linked via translation_group
        $this->actingAs($admin)->post(route('admin.posts.translate', $post->id), [
            'locale' => 'es',
        ])->assertRedirect();

        $post->refresh();
        $translated = Post::where('translation_group', $post->translation_group)->where('locale', 'es')->first();
        $this->assertNotNull($translated);
        $this->assertSame('draft', $translated->status);

        $translated->update([
            'status' => 'published',
            'published_at' => now()->subMinute(),
        ]);

        // Public post includes hreflang link for published Spanish translation
        $this->get(route('frontend.posts.show', $post->slug))
            ->assertOk()
            ->assertSee('hreflang="es"', false);

        // Search page filters by keyword + locale + category
        $this->get(route('frontend.search.index', ['q' => 'Architecture', 'locale' => 'en', 'category' => 'engineering']))
            ->assertOk()
            ->assertSee('Laravel Scout Architecture Deep Dive');
    }

    public function test_monetization_placements_report_backups_api_v1_and_settings_history(): void
    {
        Storage::fake('offsite_backups');

        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        // 1. Monetization placement resolution & CSV report
        SponsoredCampaign::create([
            'title' => 'Sidebar Cloud Sponsor',
            'ad_type' => 'banner',
            'placement_target' => 'sidebar_card',
            'target_url' => 'https://example.com/sponsor',
            'is_active' => true,
            'impressions' => 500,
            'clicks' => 25,
        ]);

        $resolved = AdPlacementManager::resolve('sidebar_card');
        $this->assertNotNull($resolved);
        $this->assertSame('Sidebar Cloud Sponsor', $resolved->title);

        $this->actingAs($admin)->getJson(route('admin.monetization.report'))
            ->assertOk()
            ->assertJsonPath('placements.0.slot', 'sidebar_card');

        $csvReport = $this->actingAs($admin)->get(route('admin.monetization.report', ['export' => 'csv']));
        $csvReport->assertOk();
        $this->assertStringContainsString('Sidebar Cloud Sponsor', $csvReport->streamedContent());

        // 2. Automated backup command + integrity verify
        Artisan::call('app:backup-database');
        $ver = BackupVerification::latest()->first();
        $this->assertNotNull($ver);
        $this->assertSame('valid', $ver->status);
        $this->assertNotNull($ver->offsite_synced_at);

        $this->actingAs($admin)->postJson(route('admin.backups.verify', $ver->filename))
            ->assertOk()
            ->assertJson(['status' => 'valid']);
        @unlink(storage_path('app/backups/' . $ver->filename));
        @unlink(storage_path('app/backups/' . $ver->filename . '.sha256'));

        // 3. API v1 endpoints + OpenAPI JSON + Admin Docs
        $this->getJson('/api/v1/posts')
            ->assertOk()
            ->assertHeader('X-RateLimit-Limit');
        $this->getJson('/api/v1/openapi.json')
            ->assertOk()
            ->assertJsonPath('openapi', '3.0.3');
        $this->actingAs($admin)->get(route('admin.api.docs'))
            ->assertOk()
            ->assertSee('REST API v1 Reference');

        // 4. Settings change history + revert
        Setting::setValue('site_name', 'Initial Brand', 'general');
        Setting::setValue('site_name', 'Rebranded CMS', 'general');

        $hist = SettingHistory::where('setting_key', 'site_name')->latest('id')->first();
        $this->assertNotNull($hist);
        $this->assertSame('Initial Brand', $hist->old_value);
        $this->assertSame('Rebranded CMS', $hist->new_value);

        $this->actingAs($admin)->post(route('admin.settings.history.revert', $hist->id))
            ->assertRedirect();
        $this->assertSame('Initial Brand', Setting::getValue('site_name'));
    }
}
