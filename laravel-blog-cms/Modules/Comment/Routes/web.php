<?php

use Illuminate\Support\Facades\Route;
use Modules\Comment\Controllers\CommentController;

Route::middleware('web')->group(function () {
    // Authenticated comment posting and reactions
    Route::middleware(['auth', 'throttle:30,1'])->group(function () {
        Route::post('comments', [CommentController::class, 'store'])->name('comments.store');
    });
    Route::post('comments/{id}/react', [CommentController::class, 'react'])
        ->middleware('throttle:60,1')
        ->name('comments.react');

    // Admin panel moderation
    Route::middleware('auth')->prefix('admin/comments')->group(function () {
        Route::post('/bulk', [CommentController::class, 'bulk'])->name('admin.comments.bulk');
        Route::get('/', [CommentController::class, 'index'])->name('admin.comments.index');
        Route::post('/{id}/approve', [CommentController::class, 'approve'])->name('admin.comments.approve');
        Route::post('/{id}/spam', [CommentController::class, 'markSpam'])->name('admin.comments.spam');
        Route::delete('/{id}', [CommentController::class, 'destroy'])->name('admin.comments.destroy');
    });
});
