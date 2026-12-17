<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mail_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('sender_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('sender_name');
            $table->string('sender_email');
            $table->string('recipient_email')->nullable();
            $table->string('subject');
            $table->longText('body')->nullable();
            $table->string('folder', 30)->default('inbox');
            $table->string('label', 60)->nullable();
            $table->boolean('is_unread')->default(true);
            $table->boolean('is_starred')->default(false);
            $table->json('attachments_json')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            $table->index(['owner_id', 'folder']);
            $table->index(['owner_id', 'is_starred']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mail_messages');
    }
};
