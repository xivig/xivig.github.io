<?php

use Illuminate\Support\Facades\Route;
use Modules\Media\Controllers\MediaController;

Route::middleware(['web', 'auth'])->prefix('admin/media')->group(function () {
    Route::get('/', [MediaController::class, 'index'])->name('admin.media.index');
    Route::get('/cropper', [MediaController::class, 'cropper'])->name('admin.media.cropper');
    Route::get('/gallery', [MediaController::class, 'gallery'])->name('admin.media.gallery');
    Route::get('/orphaned', [MediaController::class, 'orphaned'])->name('admin.media.orphaned');
    Route::get('/{uuid}/download', [MediaController::class, 'download'])->name('admin.media.download');
    Route::post('/', [MediaController::class, 'store'])->name('admin.media.store');
    Route::post('/{id}/metadata', [MediaController::class, 'updateMetadata'])->name('admin.media.metadata');
    Route::post('/{id}/crop', [MediaController::class, 'crop'])->name('admin.media.crop');
    Route::post('/{id}/restore', [MediaController::class, 'restore'])->name('admin.media.restore');
    Route::delete('/{id}/force-delete', [MediaController::class, 'forceDelete'])->name('admin.media.force_delete');
    Route::post('/folder', [MediaController::class, 'createFolder'])->name('admin.media.folder.create');
    Route::delete('/{id}', [MediaController::class, 'destroy'])->name('admin.media.destroy');
    Route::delete('/folder/{id}', [MediaController::class, 'destroyFolder'])->name('admin.media.folder.destroy');
});
