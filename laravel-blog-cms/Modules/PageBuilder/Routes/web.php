<?php

use Illuminate\Support\Facades\Route;
use Modules\PageBuilder\Controllers\PageController;

Route::middleware(['web', 'auth'])->prefix('admin')->group(function () {
    Route::post('pages/import', [PageController::class, 'import'])->name('admin.pages.import');
    Route::get('pages/{id}/export', [PageController::class, 'export'])->name('admin.pages.export');
    Route::post('pages/{id}/restore', [PageController::class, 'restore'])->name('admin.pages.restore');
    Route::delete('pages/{id}/force-delete', [PageController::class, 'forceDelete'])->name('admin.pages.force_delete');
    Route::resource('pages', PageController::class)->names([
        'index' => 'admin.pages.index',
        'create' => 'admin.pages.create',
        'store' => 'admin.pages.store',
        'edit' => 'admin.pages.edit',
        'update' => 'admin.pages.update',
        'destroy' => 'admin.pages.destroy',
    ]);
});
