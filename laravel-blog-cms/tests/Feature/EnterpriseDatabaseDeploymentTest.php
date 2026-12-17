<?php

namespace Tests\Feature;

use App\Models\PluginRegistry;
use App\Models\SecurityEvent;
use App\Models\User;
use App\Models\Webhook;
use App\Models\WebhookDelivery;
use App\Models\Workspace;
use App\Support\WebhookDispatcher;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Modules\Blog\Models\Post;
use Modules\SEO\Models\SEO;
use Tests\TestCase;

class EnterpriseDatabaseDeploymentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_enterprise_schema_tables_exist_and_transactions_rollback_cleanly(): void
    {
        foreach ([
            'workspaces',
            'content_workflows',
            'content_approvals',
            'media_variants',
            'media_usages',
            'api_clients',
            'webhooks',
            'webhook_deliveries',
            'scheduled_tasks',
            'security_events',
            'content_translations',
            'plugin_registry',
        ] as $table) {
            $this->assertTrue(Schema::hasTable($table), "Missing expected enterprise table: {$table}");
        }

        $ws = Workspace::create(['name' => 'Main Engineering', 'slug' => 'main-engineering', 'is_default' => true]);
        $plugin = PluginRegistry::create(['slug' => 'seo-booster', 'name' => 'SEO Booster', 'version' => '1.2.0']);
        $this->assertDatabaseHas('workspaces', ['id' => $ws->id, 'slug' => 'main-engineering']);
        $this->assertDatabaseHas('plugin_registry', ['id' => $plugin->id, 'slug' => 'seo-booster']);

        // Simulate transactional failure midway: no orphan post or SEO row remains.
        $admin = User::factory()->create();
        try {
            DB::transaction(function () use ($admin) {
                $post = Post::create([
                    'title' => 'Rollback Test Post',
                    'slug' => 'rollback-test-post',
                    'content' => '<p>Body</p>',
                    'status' => 'draft',
                    'author_id' => $admin->id,
                ]);
                SEO::create([
                    'model_type' => Post::class,
                    'model_id' => $post->id,
                    'meta_title' => 'Orphan SEO',
                ]);
                throw new \RuntimeException('Simulated failure');
            });
        } catch (\RuntimeException) {
        }

        $this->assertDatabaseMissing('posts', ['slug' => 'rollback-test-post']);
        $this->assertDatabaseMissing('seo', ['meta_title' => 'Orphan SEO']);
    }

    public function test_outbound_webhooks_hmac_signature_delivery_and_retry(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        Http::fake([
            'https://hooks.example.com/first' => Http::response('OK', 200),
            'https://hooks.example.com/retry' => Http::sequence()
                ->push('Server Error', 500)
                ->push('Recovered', 200),
        ]);

        // Create webhook via controller
        $this->actingAs($admin)->post(route('admin.webhooks.store'), [
            'name' => 'Deploy Notifier',
            'url' => 'https://hooks.example.com/first',
            'events' => ['post.published'],
        ])->assertRedirect();

        $hook = Webhook::where('name', 'Deploy Notifier')->firstOrFail();

        $sentCount = WebhookDispatcher::dispatch('post.published', ['id' => 99, 'title' => 'Launch Day']);
        $this->assertSame(1, $sentCount);

        Http::assertSent(function ($request) use ($hook) {
            $sig = $request->header('X-XIVIG-Signature')[0] ?? '';
            $expected = 'sha256=' . hash_hmac('sha256', $request->body(), $hook->secret);
            return $request->url() === 'https://hooks.example.com/first' && hash_equals($expected, $sig);
        });

        $delivery = WebhookDelivery::where('webhook_id', $hook->id)->firstOrFail();
        $this->assertSame('delivered', $delivery->status);
        $this->assertSame(200, $delivery->response_status);

        // Retry flow after failure
        $retryHook = Webhook::create([
            'name' => 'Retry Hook',
            'url' => 'https://hooks.example.com/retry',
            'secret' => 'retry-secret',
            'events' => ['*'],
            'is_active' => true,
        ]);
        WebhookDispatcher::dispatch('backup.completed', ['file' => 'snap.sqlite']);
        $failedDelivery = WebhookDelivery::where('webhook_id', $retryHook->id)->firstOrFail();
        $this->assertSame('failed', $failedDelivery->status);

        $this->actingAs($admin)->post(route('admin.webhooks.retry', $failedDelivery->id))
            ->assertRedirect();
        $failedDelivery->refresh();
        $this->assertSame('delivered', $failedDelivery->status);
        $this->assertSame(2, (int) $failedDelivery->attempt);
    }

    public function test_retention_cleanup_command_prunes_aged_records_and_keeps_fresh_ones(): void
    {
        $admin = User::factory()->create();
        $hook = Webhook::create([
            'name' => 'Archive Hook',
            'url' => 'https://hooks.example.com/ok',
            'secret' => 'sec',
            'events' => ['*'],
            'is_active' => true,
        ]);

        // Aged failed delivery (> 30 days)
        DB::table('webhook_deliveries')->insert([
            'webhook_id' => $hook->id,
            'event_name' => 'old.event',
            'payload' => json_encode(['a' => 1]),
            'status' => 'delivered',
            'created_at' => now()->subDays(45),
            'updated_at' => now()->subDays(45),
        ]);

        // Fresh delivery (< 30 days)
        DB::table('webhook_deliveries')->insert([
            'webhook_id' => $hook->id,
            'event_name' => 'recent.event',
            'payload' => json_encode(['b' => 2]),
            'status' => 'delivered',
            'created_at' => now()->subDays(2),
            'updated_at' => now()->subDays(2),
        ]);

        // Resolved old security alert (> 90 days)
        SecurityEvent::create([
            'user_id' => $admin->id,
            'event_type' => 'new_ip_login',
            'severity' => 'warning',
            'summary' => 'Old alert',
            'resolved_at' => now()->subDays(120),
        ]);

        Artisan::call('app:cleanup-retention');

        $this->assertDatabaseMissing('webhook_deliveries', ['event_name' => 'old.event']);
        $this->assertDatabaseHas('webhook_deliveries', ['event_name' => 'recent.event']);
        $this->assertDatabaseMissing('security_events', ['summary' => 'Old alert']);
    }

    public function test_health_endpoint_system_portability_and_security_qa_boundaries(): void
    {
        Storage::fake('public');

        // 1. Deployment /health JSON check
        $this->getJson(route('health.check'))
            ->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('checks.database.ok', true)
            ->assertJsonPath('checks.cache.ok', true)
            ->assertJsonPath('checks.storage.ok', true);

        // 2. Non-privileged user cannot access webhooks, backups, or system health (IDOR/RBAC barrier)
        $subscriber = User::factory()->create();
        $subscriber->assignRole('Subscriber');

        $this->actingAs($subscriber)->get(route('admin.webhooks.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.system.index'))->assertForbidden();
        $this->actingAs($subscriber)->get(route('admin.backups.index'))->assertForbidden();

        // 3. Super Admin accesses system telemetry & backup console cleanly (portable DB queries)
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $this->actingAs($admin)->get(route('admin.system.index'))->assertOk();
        $this->actingAs($admin)->get(route('admin.backups.index'))->assertOk();

        // 4. Dangerous script file upload rejected cleanly even by Super Admin
        $badUpload = UploadedFile::fake()->create('shell.php', 10, 'application/x-php');
        $this->actingAs($admin)->postJson(route('admin.media.store'), ['file' => $badUpload])
            ->assertStatus(422);
    }
}
