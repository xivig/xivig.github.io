<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (!Schema::hasColumn('users', 'mfa_enabled')) {
                    $table->boolean('mfa_enabled')->default(false)->after('status');
                }
                if (!Schema::hasColumn('users', 'mfa_secret')) {
                    $table->text('mfa_secret')->nullable()->after('mfa_enabled');
                }
                if (!Schema::hasColumn('users', 'mfa_recovery_codes')) {
                    $table->text('mfa_recovery_codes')->nullable()->after('mfa_secret');
                }
                if (!Schema::hasColumn('users', 'mfa_confirmed_at')) {
                    $table->timestamp('mfa_confirmed_at')->nullable()->after('mfa_recovery_codes');
                }
                if (!Schema::hasColumn('users', 'preferred_locale')) {
                    $table->string('preferred_locale', 10)->default('en')->after('mfa_confirmed_at');
                }
            });
        }

        if (!Schema::hasTable('user_passkeys')) {
            Schema::create('user_passkeys', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('name', 120);
                $table->string('credential_id', 255)->unique();
                $table->text('public_key')->nullable();
                $table->string('aaguid', 64)->nullable();
                $table->unsignedBigInteger('sign_count')->default(0);
                $table->json('transports')->nullable();
                $table->timestamp('last_used_at')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('security_events')) {
            Schema::create('security_events', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('event_type', 64)->index();
                $table->string('severity', 20)->default('warning')->index();
                $table->string('ip_address', 45)->nullable()->index();
                $table->text('user_agent')->nullable();
                $table->string('summary', 255);
                $table->json('metadata')->nullable();
                $table->timestamp('resolved_at')->nullable();
                $table->timestamps();
            });
        }

        if (Schema::hasTable('comments')) {
            Schema::table('comments', function (Blueprint $table) {
                if (!Schema::hasColumn('comments', 'spam_score')) {
                    $table->unsignedSmallInteger('spam_score')->default(0)->after('status');
                }
                if (!Schema::hasColumn('comments', 'spam_reasons')) {
                    $table->json('spam_reasons')->nullable()->after('spam_score');
                }
            });
        }

        if (Schema::hasTable('newsletter_subscribers')) {
            Schema::table('newsletter_subscribers', function (Blueprint $table) {
                if (!Schema::hasColumn('newsletter_subscribers', 'verification_token')) {
                    $table->string('verification_token', 64)->nullable()->after('token');
                }
                if (!Schema::hasColumn('newsletter_subscribers', 'confirmed_at')) {
                    $table->timestamp('confirmed_at')->nullable()->after('verification_token');
                }
                if (!Schema::hasColumn('newsletter_subscribers', 'unsubscribed_at')) {
                    $table->timestamp('unsubscribed_at')->nullable()->after('confirmed_at');
                }
                if (!Schema::hasColumn('newsletter_subscribers', 'locale')) {
                    $table->string('locale', 10)->default('en')->after('unsubscribed_at');
                }
            });
        }

        if (!Schema::hasTable('newsletter_campaigns')) {
            Schema::create('newsletter_campaigns', function (Blueprint $table) {
                $table->id();
                $table->string('subject', 200);
                $table->string('preview_text', 255)->nullable();
                $table->longText('body_html');
                $table->string('status', 24)->default('draft')->index();
                $table->unsignedInteger('recipient_count')->default(0);
                $table->foreignId('sent_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('sent_at')->nullable();
                $table->timestamps();
            });
        }

        if (Schema::hasTable('posts')) {
            Schema::table('posts', function (Blueprint $table) {
                if (!Schema::hasColumn('posts', 'locale')) {
                    $table->string('locale', 10)->default('en')->index()->after('visibility');
                }
                if (!Schema::hasColumn('posts', 'translation_group')) {
                    $table->string('translation_group', 64)->nullable()->index()->after('locale');
                }
            });
        }

        if (!Schema::hasTable('setting_histories')) {
            Schema::create('setting_histories', function (Blueprint $table) {
                $table->id();
                $table->string('setting_key', 120)->index();
                $table->string('setting_group', 64)->nullable();
                $table->longText('old_value')->nullable();
                $table->longText('new_value')->nullable();
                $table->boolean('is_sensitive')->default(false);
                $table->foreignId('changed_by')->nullable()->constrained('users')->nullOnDelete();
                $table->string('ip_address', 45)->nullable();
                $table->timestamp('created_at')->nullable();
            });
        }

        if (!Schema::hasTable('backup_verifications')) {
            Schema::create('backup_verifications', function (Blueprint $table) {
                $table->id();
                $table->string('filename', 255)->unique();
                $table->string('disk', 40)->default('local');
                $table->string('checksum_sha256', 64);
                $table->unsignedBigInteger('size_bytes')->default(0);
                $table->timestamp('offsite_synced_at')->nullable();
                $table->string('offsite_disk', 40)->nullable();
                $table->timestamp('verified_at')->nullable();
                $table->string('status', 24)->default('valid');
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('backup_verifications');
        Schema::dropIfExists('setting_histories');
        Schema::dropIfExists('newsletter_campaigns');
        Schema::dropIfExists('security_events');
        Schema::dropIfExists('user_passkeys');

        if (Schema::hasTable('posts')) {
            Schema::table('posts', function (Blueprint $table) {
                foreach (['translation_group', 'locale'] as $col) {
                    if (Schema::hasColumn('posts', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('newsletter_subscribers')) {
            Schema::table('newsletter_subscribers', function (Blueprint $table) {
                foreach (['locale', 'unsubscribed_at', 'confirmed_at', 'verification_token'] as $col) {
                    if (Schema::hasColumn('newsletter_subscribers', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('comments')) {
            Schema::table('comments', function (Blueprint $table) {
                foreach (['spam_reasons', 'spam_score'] as $col) {
                    if (Schema::hasColumn('comments', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                foreach (['preferred_locale', 'mfa_confirmed_at', 'mfa_recovery_codes', 'mfa_secret', 'mfa_enabled'] as $col) {
                    if (Schema::hasColumn('users', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
