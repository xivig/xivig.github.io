<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('workspaces')) {
            Schema::create('workspaces', function (Blueprint $table) {
                $table->id();
                $table->string('name', 120);
                $table->string('slug', 120)->unique();
                $table->string('domain', 180)->nullable();
                $table->boolean('is_default')->default(false);
                $table->boolean('is_active')->default(true);
                $table->json('settings')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('content_workflows')) {
            Schema::create('content_workflows', function (Blueprint $table) {
                $table->id();
                $table->foreignId('workspace_id')->nullable()->constrained('workspaces')->nullOnDelete();
                $table->string('name', 120);
                $table->string('slug', 120)->unique();
                $table->json('stages');
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('content_approvals')) {
            Schema::create('content_approvals', function (Blueprint $table) {
                $table->id();
                $table->foreignId('post_id')->constrained('posts')->cascadeOnDelete();
                $table->foreignId('workflow_id')->nullable()->constrained('content_workflows')->nullOnDelete();
                $table->foreignId('reviewer_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('stage', 40)->default('review');
                $table->string('decision', 30)->index(); // approved, changes_requested, pending
                $table->text('notes')->nullable();
                $table->timestamp('decided_at')->nullable();
                $table->timestamps();
                $table->index(['post_id', 'decision', 'created_at']);
            });
        }

        if (!Schema::hasTable('media_variants')) {
            Schema::create('media_variants', function (Blueprint $table) {
                $table->id();
                $table->foreignId('media_id')->constrained('media')->cascadeOnDelete();
                $table->string('variant_name', 40);
                $table->string('disk', 40)->default('public');
                $table->string('path', 255);
                $table->string('mime_type', 100)->default('image/webp');
                $table->unsignedInteger('width')->nullable();
                $table->unsignedInteger('height')->nullable();
                $table->unsignedBigInteger('size_bytes')->default(0);
                $table->timestamps();
                $table->unique(['media_id', 'variant_name']);
            });
        }

        if (!Schema::hasTable('media_usages')) {
            Schema::create('media_usages', function (Blueprint $table) {
                $table->id();
                $table->foreignId('media_id')->constrained('media')->cascadeOnDelete();
                $table->string('usable_type', 120);
                $table->unsignedBigInteger('usable_id');
                $table->string('field_name', 60)->default('content');
                $table->timestamps();
                $table->unique(['media_id', 'usable_type', 'usable_id', 'field_name'], 'media_usages_unique_ref');
                $table->index(['usable_type', 'usable_id']);
            });
        }

        if (!Schema::hasTable('api_clients')) {
            Schema::create('api_clients', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('name', 120);
                $table->string('client_key', 80)->unique();
                $table->json('scopes')->nullable();
                $table->unsignedInteger('rate_limit_per_min')->default(120);
                $table->boolean('is_active')->default(true);
                $table->timestamp('last_used_at')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('webhooks')) {
            Schema::create('webhooks', function (Blueprint $table) {
                $table->id();
                $table->foreignId('workspace_id')->nullable()->constrained('workspaces')->nullOnDelete();
                $table->string('name', 120);
                $table->string('url', 500);
                $table->string('secret', 128);
                $table->json('events');
                $table->boolean('is_active')->default(true)->index();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('webhook_deliveries')) {
            Schema::create('webhook_deliveries', function (Blueprint $table) {
                $table->id();
                $table->foreignId('webhook_id')->constrained('webhooks')->cascadeOnDelete();
                $table->string('event_name', 80)->index();
                $table->json('payload');
                $table->unsignedSmallInteger('response_status')->nullable();
                $table->text('response_body')->nullable();
                $table->unsignedSmallInteger('attempt')->default(1);
                $table->string('status', 24)->default('pending')->index(); // pending, delivered, failed
                $table->timestamp('delivered_at')->nullable();
                $table->timestamp('next_retry_at')->nullable();
                $table->timestamps();
                $table->index(['status', 'next_retry_at']);
            });
        }

        if (!Schema::hasTable('scheduled_tasks')) {
            Schema::create('scheduled_tasks', function (Blueprint $table) {
                $table->id();
                $table->string('name', 120);
                $table->string('command', 160)->unique();
                $table->string('cron_expression', 60)->default('* * * * *');
                $table->string('status', 24)->default('idle');
                $table->timestamp('last_run_at')->nullable();
                $table->unsignedInteger('duration_ms')->nullable();
                $table->text('last_output')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('content_translations')) {
            Schema::create('content_translations', function (Blueprint $table) {
                $table->id();
                $table->string('translation_group', 64)->index();
                $table->foreignId('source_post_id')->nullable()->constrained('posts')->nullOnDelete();
                $table->foreignId('translated_post_id')->constrained('posts')->cascadeOnDelete();
                $table->string('locale', 10);
                $table->string('status', 24)->default('draft');
                $table->timestamps();
                $table->unique(['translation_group', 'locale']);
            });
        }

        if (!Schema::hasTable('plugin_registry')) {
            Schema::create('plugin_registry', function (Blueprint $table) {
                $table->id();
                $table->string('slug', 120)->unique();
                $table->string('name', 120);
                $table->string('version', 32)->default('1.0.0');
                $table->string('author', 120)->nullable();
                $table->boolean('is_enabled')->default(true)->index();
                $table->json('manifest')->nullable();
                $table->timestamps();
            });
        }

        // Composite indexes for high-frequency query paths
        $addIndexSafe = function (string $tableName, array $columns, string $indexName) {
            if (!Schema::hasTable($tableName)) {
                return;
            }
            foreach ($columns as $col) {
                if (!Schema::hasColumn($tableName, $col)) {
                    return;
                }
            }
            try {
                Schema::table($tableName, function (Blueprint $table) use ($columns, $indexName) {
                    $table->index($columns, $indexName);
                });
            } catch (\Throwable) {
                // Index already exists on live DB
            }
        };

        $addIndexSafe('posts', ['status', 'visibility', 'published_at'], 'idx_posts_pub_feed');
        $addIndexSafe('posts', ['locale', 'status', 'published_at'], 'idx_posts_locale_pub');
        $addIndexSafe('comments', ['post_id', 'status', 'created_at'], 'idx_comments_post_status');
        $addIndexSafe('post_engagements', ['post_id', 'last_engaged_at'], 'idx_engagements_post_recent');
        $addIndexSafe('security_events', ['user_id', 'event_type', 'created_at'], 'idx_security_events_actor');
    }

    public function down(): void
    {
        foreach ([
            ['posts', 'idx_posts_pub_feed'],
            ['posts', 'idx_posts_locale_pub'],
            ['comments', 'idx_comments_post_status'],
            ['post_engagements', 'idx_engagements_post_recent'],
            ['security_events', 'idx_security_events_actor'],
        ] as [$tableName, $indexName]) {
            if (Schema::hasTable($tableName)) {
                try {
                    Schema::table($tableName, fn (Blueprint $table) => $table->dropIndex($indexName));
                } catch (\Throwable) {
                }
            }
        }

        foreach ([
            'plugin_registry',
            'content_translations',
            'scheduled_tasks',
            'webhook_deliveries',
            'webhooks',
            'api_clients',
            'media_usages',
            'media_variants',
            'content_approvals',
            'content_workflows',
            'workspaces',
        ] as $tbl) {
            Schema::dropIfExists($tbl);
        }
    }
};
