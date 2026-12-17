<?php

use Illuminate\Support\Facades\Route;
use Modules\Newsletter\Controllers\NewsletterController;

Route::middleware('web')->group(function () {
    Route::post('newsletter/subscribe', [NewsletterController::class, 'subscribe'])
        ->middleware('throttle:20,1')
        ->name('newsletter.subscribe');
    Route::get('newsletter/confirm/{token}', [NewsletterController::class, 'confirmSubscription'])
        ->middleware(['signed', 'throttle:20,1'])
        ->name('newsletter.confirm');
    Route::get('newsletter/unsubscribe/{token}', [NewsletterController::class, 'unsubscribe'])->name('newsletter.unsubscribe');
    Route::post('newsletter/unsubscribe/{token}', [NewsletterController::class, 'confirmUnsubscribe'])
        ->middleware(['signed', 'throttle:20,1'])
        ->name('newsletter.unsubscribe.confirm');

    Route::middleware('auth')->prefix('admin/newsletter')->group(function () {
        Route::get('/', [NewsletterController::class, 'index'])->name('admin.newsletter.index');
        Route::post('/double-opt-in/toggle', [NewsletterController::class, 'toggleDoubleOptIn'])->name('admin.newsletter.double_opt_in.toggle');
        Route::post('/campaigns', [NewsletterController::class, 'storeCampaign'])->name('admin.newsletter.campaigns.store');
        Route::post('/campaigns/{id}/send', [NewsletterController::class, 'sendCampaign'])->name('admin.newsletter.campaigns.send');
        Route::delete('/{id}', [NewsletterController::class, 'destroy'])->name('admin.newsletter.destroy');
    });
});
