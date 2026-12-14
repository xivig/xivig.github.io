# Laravel Implementation Guide: Xivig Admin Template

This guide explains how to export **XIVIG** into a complete Laravel Blade scaffold via `npm run laravel:generate` and integrate it into an application repository.

---

## 1. Automated Scaffold Generation (`laravel-generated/`)

XIVIG includes a built-in generator (`src/tasks/laravel/generate.js`) that transforms compiled `dist/` HTML views and assets into a structured Laravel package inside `laravel-generated/`:

```bash
npm run build
npm run laravel:generate
# Or run both together:
npm run build:all
```

Generated structure inside `laravel-generated/`:
- `resources/views/layouts/{admin,auth,home}.blade.php` — Master Blade layouts with `@yield('content')` and `@csrf` meta tag
- `resources/views/partials/` — Extracted sidebar, header, and footer Blade partials
- `resources/views/pages/**` — 111 categorized `.blade.php` views
- `app/Http/Controllers/XivigPageController.php` — Route controller mapping views cleanly
- `routes/web.php` — Pre-wired named routes
- `public/` — Categorized compiled JS, CSS, images, and static data assets

---

## 2. Integrating into a Fresh or Existing Laravel App

### 2.1 Create a Laravel Project (Optional)
```bash
composer create-project laravel/laravel my-xivig-admin
cd my-xivig-admin
```

### 2.2 Copy Generated Views, Routes & Public Assets
1. Copy `laravel-generated/resources/views/*` into your Laravel app's `resources/views/`.
2. Copy `laravel-generated/app/Http/Controllers/XivigPageController.php` into `app/Http/Controllers/`.
3. Merge `laravel-generated/routes/web.php` into your `routes/web.php` behind authentication middleware where appropriate.
4. Copy `laravel-generated/public/*` into your Laravel app's `public/` directory (or wire your Vite 8 pipeline with `laravel-vite-plugin` if compiling SCSS/JS inside Laravel).

---

## 3. Blade Usage Example

In `resources/views/pages/dashboard.blade.php`:

```php
@extends('layouts.admin')

@section('title', 'Dashboard | XIVIG')

@section('content')
    <div class="container-fluid">
        <div class="card-box p-4">
            <h1 class="h4 fw-bold mb-2">Welcome, {{ auth()->user()->name ?? 'Architect' }}</h1>
            <p class="text-muted mb-0">Backed by Laravel routes and CSRF-protected API requests.</p>
        </div>
    </div>
@endsection
```

---

## 4. Wiring Live Endpoints & Auth

1. Keep `<meta name="csrf-token" content="{{ csrf_token() }}">` in `layouts/admin.blade.php` and `layouts/auth.blade.php`. XIVIG's `apiClient` (`src/assets/js/core/api-client.js`) reads this meta tag automatically and sends `X-CSRF-TOKEN` + `X-Requested-With: XMLHttpRequest` on every request.
2. Configure `window.XIVIG_AUTH_CONFIG` before `main.js` / `auth.js` loads to submit auth forms via JSON `POST` or use standard Laravel Blade forms with `@csrf`.
3. Protect non-public routes in `routes/web.php`:

```php
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', [XivigPageController::class, 'index'])->name('dashboard');
});
```

---

## 5. Production Checklist
- [ ] Run `npm run build:all` so `dist/` and `laravel-generated/` stay synchronized.
- [ ] Ensure every mutating form includes `@csrf` or uses `apiClient` with `<meta name="csrf-token">`.
- [ ] Replace demo `localStorage` stores with Eloquent models, FormRequest validation, and Laravel Policies.
- [ ] Run `npm test` (which includes `laravel-generator.test.js`) before shipping.
