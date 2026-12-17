<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add editorial workflow, media enrichment, and referrer analytics columns.
     */
    public function up(): void
    {
        if (Schema::hasTable('posts')) {
            Schema::table('posts', function (Blueprint $table) {
                if (!Schema::hasColumn('posts', 'assigned_to')) {
                    $table->foreignId('assigned_to')->nullable()->after('author_id')->constrained('users')->nullOnDelete();
                }
                if (!Schema::hasColumn('posts', 'approved_by')) {
                    $table->foreignId('approved_by')->nullable()->after('assigned_to')->constrained('users')->nullOnDelete();
                }
                if (!Schema::hasColumn('posts', 'approved_at')) {
                    $table->timestamp('approved_at')->nullable()->after('approved_by');
                }
                if (!Schema::hasColumn('posts', 'expires_at')) {
                    $table->timestamp('expires_at')->nullable()->after('published_at');
                }
                if (!Schema::hasColumn('posts', 'review_notes')) {
                    $table->text('review_notes')->nullable()->after('approved_at');
                }
            });
        }

        if (Schema::hasTable('media')) {
            Schema::table('media', function (Blueprint $table) {
                if (!Schema::hasColumn('media', 'file_hash')) {
                    $table->string('file_hash', 64)->nullable()->index()->after('size');
                }
                if (!Schema::hasColumn('media', 'variants')) {
                    $table->json('variants')->nullable()->after('height');
                }
                if (!Schema::hasColumn('media', 'focal_point')) {
                    $table->string('focal_point', 24)->default('50,50')->after('variants');
                }
            });
        }

        if (Schema::hasTable('post_engagements')) {
            Schema::table('post_engagements', function (Blueprint $table) {
                if (!Schema::hasColumn('post_engagements', 'referrer_host')) {
                    $table->string('referrer_host', 180)->nullable()->index()->after('visitor_hash');
                }
                if (!Schema::hasColumn('post_engagements', 'utm_source')) {
                    $table->string('utm_source', 100)->nullable()->after('referrer_host');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('posts')) {
            Schema::table('posts', function (Blueprint $table) {
                foreach (['assigned_to', 'approved_by'] as $fk) {
                    if (Schema::hasColumn('posts', $fk)) {
                        $table->dropConstrainedForeignId($fk);
                    }
                }
                foreach (['approved_at', 'expires_at', 'review_notes'] as $col) {
                    if (Schema::hasColumn('posts', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('media')) {
            Schema::table('media', function (Blueprint $table) {
                foreach (['file_hash', 'variants', 'focal_point'] as $col) {
                    if (Schema::hasColumn('media', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('post_engagements')) {
            Schema::table('post_engagements', function (Blueprint $table) {
                foreach (['referrer_host', 'utm_source'] as $col) {
                    if (Schema::hasColumn('post_engagements', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
