<?php

use Illuminate\Support\Facades\Route;
use Modules\SEO\Controllers\SitemapController;
use Modules\SEO\Controllers\RedirectController;

Route::middleware('web')->group(function () {
    // Sitemaps, RSS & Robots.txt
    Route::get('sitemap.xml', [SitemapController::class, 'index'])->name('sitemap.index');
    Route::get('feed', [SitemapController::class, 'rss'])->name('rss.feed');
    Route::get('robots.txt', [SitemapController::class, 'robots'])->name('robots.txt');

    // Redirect Manager
    Route::middleware('auth')->prefix('admin/seo')->group(function () {
        Route::get('redirects', [RedirectController::class, 'index'])->name('admin.seo.redirects.index');
        Route::post('redirects', [RedirectController::class, 'store'])->name('admin.seo.redirects.store');
        Route::put('redirects/{id}', [RedirectController::class, 'update'])->name('admin.seo.redirects.update');
        Route::delete('redirects/{id}', [RedirectController::class, 'destroy'])->name('admin.seo.redirects.destroy');
    });
});
