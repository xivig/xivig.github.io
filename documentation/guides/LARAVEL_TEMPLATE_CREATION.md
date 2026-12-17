# Laravel Template Creation Process

This document outlines how `src/tasks/laravel/generate.js` (`npm run laravel:generate`) transforms the compiled `dist/` frontend into `laravel-generated/`.

---

## 1. Architectural Mapping

The generator converts compiled HTML pages, partials, layouts, and assets into Laravel Blade templates, routes, and controllers:

| Frontend Source / Output | Generated Laravel Location |
| :--- | :--- |
| `src/partials/{admin,auth,home}-layout.html` | `laravel-generated/resources/views/layouts/{admin,auth,home}.blade.php` |
| `src/partials/{head,header,sidebar,footer}.html` | `laravel-generated/resources/views/partials/*.blade.php` |
| `src/pages/**` → `dist/*.html` | `laravel-generated/resources/views/pages/**` |
| `dist/assets/`, `dist/images/`, `dist/data/` | `laravel-generated/public/{assets,images,data}/` |
| Page & REST API controllers | `laravel-generated/app/Http/Controllers/{XivigPageController,Api/XivigApiController}.php` |
| Web & API routes | `laravel-generated/routes/{web,api}.php` |

### 1.1 Directory Tree Mapping

```text
Frontend Source (Vite 8 + Node ESM)      Generated Laravel Output (laravel-generated/)
├── src/                                 ├── app/Http/Controllers/
│   ├── pages/                           │   ├── XivigPageController.php
│   ├── partials/                        │   └── Api/XivigApiController.php
│   ├── assets/                          ├── config/xivig_views.php
│   └── tasks/laravel/generate.js        ├── routes/{web,api}.php
├── dist/ (compiled static output)       ├── resources/views/
│   └── *.html + assets/                 │   ├── layouts/{admin,auth,home}.blade.php
└── package.json                         │   ├── partials/*.blade.php
                                         │   └── pages/**/*.blade.php
                                         └── public/{assets,images,data}/
```

### 1.2 Asset Organization

- **Static / Compiled Assets (`public/`)**: Generated views reference compiled Vite 8 assets cleanly via `{{ asset('assets/main.css') }}`, `{{ asset('assets/main.js') }}`, and `{{ asset('images/logo.png') }}`.
- **Laravel Vite Integration (Optional)**: If compiling SCSS/JS inside an existing Laravel repository with `laravel-vite-plugin`, copy `src/assets/scss/` and `src/assets/js/` into `resources/` and use `@vite(['resources/scss/main.scss', 'resources/js/app.js'])`.

---

## 2. Layout Inheritance Model

We use Blade's `@extends`, `@section`, and `@yield` to manage complex layouts.

### 2.1 The Base Layout (`templates/admin/layout.blade.php`)
The admin layout defines the global shell, including the sidebar, header, and footer. It provides several hooks for child pages:
- `@yield('title')`: The page title (also used in breadcrumbs).
- `@yield('extra_css')`: Page-specific styles.
- `@yield('content')`: The main page content.
- `@yield('extra_js')`: Page-specific scripts.

### 2.2 Standardized Page Header
Every page using the `admin` layout automatically generates a shadow-sm page header with breadcrumbs.
- The `parentTitle` section is optional and can be provided for multi-level navigation.

---

## 3. Conversion Workflow

### 3.1 Step 1: Partial Conversion
All `.html` partials were renamed to `.blade.php`.
- Handlebars `{{> partial-name }}` tags were replaced with `@include('partials.partial-name')`.
- Handlebars variables `{{title}}` were replaced with `@yield('title')` or Blade variables `{{ $title }}`.

### 3.2 Step 2: Page Implementation
Each page in `resources/views/pages/` follows this structure:

```php
@extends('templates.admin.layout')

@section('title', 'Dashboard Overview')
@section('parentTitle', 'Dashboard')

@section('content')
    <!-- Page-specific HTML content here -->
@endsection

@section('extra_js')
    <script>
        // Page-specific initialization logic
    </script>
@endsection
```

### 3.3 Step 3: Asset Path Localization
Static paths in compiled `dist/` HTML are automatically converted to Laravel's `asset()` helper so they resolve cleanly from any route:
- **Example:** `<img src="./images/logo.png">` becomes `<img src="{{ asset('images/logo.png') }}">`.

---

## 4. Laravel-Specific Enhancements

### 4.1 Form Security (CSRF)
Every form in the template (Login, Contact, Settings) was updated to include the `@csrf` directive.

### 4.2 Dynamic Authentication UI
The sidebar was updated with a functional logout form:
```php
<form method="POST" action="{{ route('logout') }}">
    @csrf
    <a href="{{ route('logout') }}" onclick="event.preventDefault(); this.closest('form').submit();">
        Logout
    </a>
</form>
```

### 4.3 Breadcrumb Logic
The breadcrumb system in the `admin` layout is dynamic. It checks for the existence of a `parentTitle` section to decide whether to show a middle link:
```php
@hasSection('parentTitle')
    <li class="breadcrumb-item"><a href="#">@yield('parentTitle')</a></li>
@endif
<li class="breadcrumb-item active">@yield('title')</li>
```

---

## 5. Maintenance Guide

### 5.1 Adding a New Page
1.  Create a new file in `resources/views/pages/`.
2.  Extend the appropriate layout (`admin`, `home`, or `auth`).
3.  Define the `title` and `content` sections.
4.  Add a route in `routes/web.php`.

### 5.2 Modifying the Sidebar
The sidebar is located in `resources/views/partials/sidebar.blade.php`. It uses standard Bootstrap 5 classes and can be extended with Laravel-specific logic (e.g., `@if(auth()->user()->can(...))`).

### 5.3 Updating Assets
If you modify the SCSS or JS in `resources/`, ensure you run:
```bash
npm run dev # for development
npm run build # for production
```
The layouts use `@vite(['resources/scss/main.scss', 'resources/js/app.js'])` to automatically include the correct compiled files.

---

## 6. Optimized Assets & Standalone Views

The build process generates fully optimized and minified versions of the CSS and JS files, located in the `dist/assets` and `docs/assets` folders.

### 6.1 Optimized Asset Manifest

| Asset Name | Type | Size | Description |
| :--- | :--- | :--- | :--- |
| `main.js` | JS | ~90 KB | Main application logic, fully minified. |
| `vendor-core.js` | JS | ~489 KB | All third-party dependencies (Bootstrap, etc.). |
| `vendor-core.css` | CSS | ~141 KB | Combined and minified vendor styles. |

### 6.2 Recommended Directory Structure for Standalone Laravel
For standalone Laravel templates (not using Vite HMR), place the minified files in the `public` folder using the following structure to keep layouts separated:

```text
public/
├── assets/
│   ├── admin/
│   │   ├── js/main.js
│   │   ├── css/vendor-core.css
│   │   └── images/
│   ├── home/
│   │   ├── js/home.js
│   │   └── images/
│   └── auth/
│       ├── js/auth.js
│       └── images/
```

### 6.3 Final Standalone Blade Views
The template conversion has generated standardized layouts and over 50+ application pages in `resources/views/`:

1.  **Layouts (`resources/views/templates/`)**:
    -   Admin: `admin/layout.blade.php`
    -   Home: `home/layout.blade.php`
    -   Auth: `auth/layout.blade.php`
2.  **Pages (`resources/views/pages/`)**:
    -   Includes `profile.blade.php`, `dashboard-v2.blade.php`, `login.blade.php`, and more.
    -   Each page automatically extends its corresponding standalone layout.

> **Note:** Regenerate the entire scaffold from `dist/` at any time with `npm run laravel:generate` (`src/tasks/laravel/generate.js`).

---

## 7. Automation & Routing Details

The Node generator (`npm run laravel:generate`) emits categorized assets, `routes/web.php`, `routes/api.php`, `app/Http/Controllers/XivigPageController.php`, and `app/Http/Controllers/Api/XivigApiController.php` directly inside `laravel-generated/`.

### 7.1 Asset Export (`npm run build:laravel`)
`src/tasks/laravel/export-assets.js` mirrors categorized JS/CSS/image assets into `laravel-generated/public/` cleanly without Python or Gulp scripts.

### 7.2 Generated Routes (`routes/web.php` & `routes/api.php`)
- **Explicit Page Routes (`routes/web.php`):** Named routes (`xivig.*`) for every compiled view plus 404 fallback.
- **API Stubs (`routes/api.php`):** `/api/health`, `/api/auth/login`, and resource endpoints compatible with `XivigDataAdapter`.
