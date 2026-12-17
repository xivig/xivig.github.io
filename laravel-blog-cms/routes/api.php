<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ApiController;

// Versioned Public & Authenticated API (v1)
Route::prefix('v1')->middleware('throttle:api-v1')->group(function () {
    Route::get('/openapi.json', [ApiController::class, 'openApiSpec'])->name('api.v1.openapi');
    Route::get('/posts', [ApiController::class, 'getPosts'])->name('api.v1.posts');
    Route::get('/search', [ApiController::class, 'searchPosts'])->name('api.v1.search');
    Route::get('/posts/{slug}', [ApiController::class, 'getPost'])->name('api.v1.post');
    Route::get('/categories', [ApiController::class, 'getCategories'])->name('api.v1.categories');
    Route::get('/posts/{postId}/comments', [ApiController::class, 'getComments'])->name('api.v1.comments');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/user', [ApiController::class, 'getProfile'])->name('api.v1.user');
        Route::post('/media', [ApiController::class, 'uploadMedia'])->name('api.v1.media');
    });
});

// Legacy unversioned API aliases (backward compatible)
Route::middleware('throttle:api')->group(function () {
    Route::get('/posts', [ApiController::class, 'getPosts']);
    Route::get('/posts/{slug}', [ApiController::class, 'getPost']);
    Route::get('/categories', [ApiController::class, 'getCategories']);
    Route::get('/posts/{postId}/comments', [ApiController::class, 'getComments']);

    // Authenticated API endpoints (Sanctum protected)
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/user', [ApiController::class, 'getProfile']);
        Route::post('/media', [ApiController::class, 'uploadMedia']);
    });
});
