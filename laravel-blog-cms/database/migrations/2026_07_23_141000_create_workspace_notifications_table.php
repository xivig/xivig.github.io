<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workspace_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->text('message');
            $table->string('category', 60)->default('System');
            $table->string('severity', 30)->default('primary');
            $table->string('icon', 80)->default('bi-bell');
            $table->string('action_url', 500)->nullable();
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'read_at']);
        });

        Schema::create('notification_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->boolean('toasts')->default(true);
            $table->boolean('security')->default(true);
            $table->boolean('deployments')->default(true);
            $table->boolean('billing')->default(false);
            $table->string('quiet_hours', 80)->default('22:00 – 07:00 UTC');
            $table->unsignedSmallInteger('retention_days')->default(90);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_preferences');
        Schema::dropIfExists('workspace_notifications');
    }
};
