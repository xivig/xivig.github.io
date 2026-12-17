# XIVIG Generated Laravel Scaffold

Generated directly from compiled `dist/` (144 Blade views, layouts, partials, routes, controller, and public assets).

## Installation into a Laravel 11/12 Project

1. Copy the generated directories into your Laravel project root:
   - `app/Http/Controllers/XivigPageController.php` -> `app/Http/Controllers/`
   - `app/Http/Controllers/Api/XivigApiController.php` -> `app/Http/Controllers/Api/`
   - `config/xivig_views.php` -> `config/`
   - `resources/views/*` -> `resources/views/`
   - `public/*` -> `public/`
   - Merge `routes/web.php` and `routes/api.php` into your application routes.

2. Ensure your Laravel `.env` `APP_URL` matches your local dev server (`php artisan serve`).

3. Regenerate after building `dist/` via:
   ```bash
   npm run build:all
   ```
