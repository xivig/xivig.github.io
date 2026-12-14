import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { generateLaravelFromDist } from '../laravel/generate.js';
import { verifyLaravelIntegration } from '../verify/verify-laravel.js';

test('Laravel Generator: exports layouts, partials, Blade views, controller, routes & assets from dist/', async () => {
    const manifest = await generateLaravelFromDist({
        sourceDir: 'dist',
        outputDir: 'laravel-generated',
    });

    assert.equal(manifest.sourceDistDir, 'dist');

    assert.ok(manifest.viewsCount >= 105, `Expected >= 105 generated Blade views, found ${manifest.viewsCount}`);

    const requiredFiles = [
        'laravel-generated/routes/web.php',
        'laravel-generated/routes/api.php',
        'laravel-generated/config/xivig_views.php',
        'laravel-generated/app/Http/Controllers/XivigPageController.php',
        'laravel-generated/app/Http/Controllers/Api/XivigApiController.php',
        'laravel-generated/resources/views/layouts/admin.blade.php',
        'laravel-generated/resources/views/layouts/auth.blade.php',
        'laravel-generated/resources/views/layouts/home.blade.php',
        'laravel-generated/resources/views/partials/header.blade.php',
        'laravel-generated/resources/views/partials/sidebar.blade.php',
        'laravel-generated/resources/views/partials/right-sidebar.blade.php',
        'laravel-generated/resources/views/partials/footer.blade.php',
        'laravel-generated/resources/views/pages/index.blade.php',
        'laravel-generated/resources/views/pages/apps/calendar.blade.php',
        'laravel-generated/resources/views/pages/auth/login.blade.php',
        'laravel-generated/resources/views/pages/errors/404.blade.php',
        'laravel-generated/public/assets/main.css',
        'laravel-generated/README.md',
    ];

    for (const rel of requiredFiles) {
        assert.ok(fs.existsSync(path.resolve(rel)), `Missing generated Laravel artifact: ${rel}`);
    }

    const routesPhp = fs.readFileSync(path.resolve('laravel-generated/routes/web.php'), 'utf8');
    assert.ok(routesPhp.includes("Route::get('/', [XivigPageController::class, 'show'])"), 'Missing home root route');
    assert.ok(routesPhp.includes("Route::get('/calendar'"), 'Missing /calendar route');
    assert.ok(routesPhp.includes("Route::redirect('/summernote-editor', '/quill-editor', 301)"), 'Missing summernote redirect');
    assert.ok(routesPhp.includes('Route::fallback('), 'Missing 404 fallback route');

    const adminLayout = fs.readFileSync(path.resolve('laravel-generated/resources/views/layouts/admin.blade.php'), 'utf8');
    assert.ok(adminLayout.includes("{{ asset('assets/main.js') }}"));

    const indexBlade = fs.readFileSync(path.resolve('laravel-generated/resources/views/pages/index.blade.php'), 'utf8');
    assert.ok(indexBlade.startsWith("@extends('layouts.admin')"));
    assert.ok(indexBlade.includes("{{ url('/dashboard-v2') }}"));
    assert.ok(!indexBlade.includes('window.XIVIG_ROOT = "./"'), 'Static XIVIG_ROOT marker should be stripped from page views');

    assert.equal(
        fs.existsSync(path.resolve('laravel-generated/public/data/sidebar-config.json')),
        false,
        'Generated Laravel public/data should not require sidebar-config.json'
    );
    const sidebarBlade = fs.readFileSync(path.resolve('laravel-generated/resources/views/partials/sidebar.blade.php'), 'utf8');
    assert.ok(sidebarBlade.includes("{{ url('/') }}"), 'Generated sidebar.blade.php should link root via url("/")');
    assert.ok(sidebarBlade.includes("{{ url('/calendar') }}"), 'Generated sidebar.blade.php should link routes via url()');

    const apiRoutesPhp = fs.readFileSync(path.resolve('laravel-generated/routes/api.php'), 'utf8');
    assert.ok(apiRoutesPhp.includes('XivigApiController'), 'Generated routes/api.php should reference XivigApiController');

    const audit = await verifyLaravelIntegration({ sourceDir: 'dist', outputDir: 'laravel-generated', requirePhp: false });
    assert.ok(audit.bladeFilesChecked >= 105, `Expected >= 105 validated Blade files, got ${audit.bladeFilesChecked}`);
    assert.ok(audit.uniqueAssetsVerified >= 2, 'Expected Laravel public assets to be verified on disk');
});
