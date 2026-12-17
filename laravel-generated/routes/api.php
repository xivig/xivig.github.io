<?php

use App\Http\Controllers\Api\XivigApiController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| XIVIG Generated API Routes (Compatible with window.XIVIG_DATA_CONFIG)
|--------------------------------------------------------------------------
| Pair with XivigDataAdapter (mode: 'rest') and XIVIG_AUTH_CONFIG.
*/

Route::get('/health', [XivigApiController::class, 'health'])->name('xivig.api.health');
Route::post('/auth/login', [XivigApiController::class, 'login'])->name('xivig.api.login');

Route::prefix('{resource}')
    ->where('resource', 'orders|products|courses|posts|projects|users')
    ->group(function () {
        Route::get('/', [XivigApiController::class, 'index'])->name('xivig.api.index');
        Route::post('/', [XivigApiController::class, 'store'])->name('xivig.api.store');
        Route::put('/{id}', [XivigApiController::class, 'update'])->name('xivig.api.update');
        Route::delete('/{id}', [XivigApiController::class, 'destroy'])->name('xivig.api.destroy');
    });
