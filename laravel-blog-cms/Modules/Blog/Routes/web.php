<?php

use Illuminate\Support\Facades\Route;
use Modules\Blog\Controllers\PostController;
use Modules\Blog\Controllers\CategoryController;
use Modules\Blog\Controllers\TagController;

Route::middleware(['web', 'auth'])->prefix('admin')->group(function () {
    Route::get('posts/calendar', [PostController::class, 'calendar'])->name('admin.posts.calendar');
    Route::post('posts/autosave', [PostController::class, 'autosave'])->name('admin.posts.autosave');
    Route::post('posts/bulk', [PostController::class, 'bulk'])->name('admin.posts.bulk');
    Route::post('posts/{id}/copy', [PostController::class, 'copy'])->name('admin.posts.copy');
    Route::post('posts/{id}/translate', [PostController::class, 'createTranslation'])->name('admin.posts.translate');
    Route::post('posts/{id}/approve', [PostController::class, 'approve'])->name('admin.posts.approve');
    Route::post('posts/{id}/request-changes', [PostController::class, 'requestChanges'])->name('admin.posts.request_changes');
    Route::get('posts/{post}/revisions/{revision}', [PostController::class, 'compareRevision'])->name('admin.posts.revisions.show');
    Route::post('posts/{post}/revisions/{revision}/rollback', [PostController::class, 'rollbackRevision'])->name('admin.posts.revisions.rollback');

    // Posts CRUD
    Route::resource('posts', PostController::class)->names([
        'index' => 'admin.posts.index',
        'create' => 'admin.posts.create',
        'store' => 'admin.posts.store',
        'show' => 'admin.posts.show',
        'edit' => 'admin.posts.edit',
        'update' => 'admin.posts.update',
        'destroy' => 'admin.posts.destroy',
    ]);
    
    // Categories CRUD & Trash
    Route::post('categories/{id}/restore', [CategoryController::class, 'restore'])->name('admin.categories.restore');
    Route::delete('categories/{id}/force-delete', [CategoryController::class, 'forceDelete'])->name('admin.categories.force_delete');
    Route::resource('categories', CategoryController::class)->names([
        'index' => 'admin.categories.index',
        'store' => 'admin.categories.store',
        'update' => 'admin.categories.update',
        'destroy' => 'admin.categories.destroy',
    ])->only(['index', 'store', 'update', 'destroy']);
    
    // Tags CRUD & Trash
    Route::post('tags/{id}/restore', [TagController::class, 'restore'])->name('admin.tags.restore');
    Route::delete('tags/{id}/force-delete', [TagController::class, 'forceDelete'])->name('admin.tags.force_delete');
    Route::resource('tags', TagController::class)->names([
        'index' => 'admin.tags.index',
        'store' => 'admin.tags.store',
        'update' => 'admin.tags.update',
        'destroy' => 'admin.tags.destroy',
    ])->only(['index', 'store', 'update', 'destroy']);
});
