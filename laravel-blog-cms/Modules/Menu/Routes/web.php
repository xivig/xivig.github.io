<?php

use Illuminate\Support\Facades\Route;
use Modules\Menu\Controllers\MenuController;

Route::middleware(['web', 'auth'])->prefix('admin/menus')->group(function () {
    Route::get('/', [MenuController::class, 'index'])->name('admin.menus.index');
    Route::post('/', [MenuController::class, 'store'])->name('admin.menus.store');
    Route::post('/footer-customization', [MenuController::class, 'saveFooterCustomization'])->name('admin.menus.footer_customization');
    Route::post('/{id}/items', [MenuController::class, 'saveItems'])->name('admin.menus.items.save');
    Route::delete('/{id}', [MenuController::class, 'destroy'])->name('admin.menus.destroy');
});
