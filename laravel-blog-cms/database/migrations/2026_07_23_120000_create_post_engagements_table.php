<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('post_engagements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('post_id')->constrained('posts')->cascadeOnDelete();
            $table->string('visitor_hash', 64);
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedInteger('read_seconds')->default(0);
            $table->unsignedTinyInteger('max_scroll_depth')->default(0);
            $table->timestamp('last_engaged_at')->nullable();
            $table->timestamps();

            $table->unique(['post_id', 'visitor_hash']);
            $table->index(['post_id', 'last_engaged_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('post_engagements');
    }
};
