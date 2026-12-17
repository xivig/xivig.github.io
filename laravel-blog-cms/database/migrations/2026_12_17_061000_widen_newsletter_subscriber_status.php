<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('newsletter_subscribers')) {
            Schema::table('newsletter_subscribers', function (Blueprint $table) {
                $table->string('status', 24)->default('subscribed')->change();
            });
        }
    }

    public function down(): void
    {
        // Keep string status column safe on rollback.
    }
};
