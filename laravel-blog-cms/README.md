# XIVIG — Modular Enterprise Admin UI & Laravel Blog CMS

Full-stack **Laravel 13** Blog CMS implementing the **XIVIG v1.2.0** frontend showcase (`http://127.0.0.1:8000/`) and modular Admin Dashboard (`http://127.0.0.1:8000/admin`).

---

## Surfaces

| Surface | URL | Description |
| :--- | :--- | :--- |
| **Frontend & Journal** | `http://127.0.0.1:8000/` | XIVIG hero showcase, `.hero-metrics`, Academy tracks, live published posts with category filtering, newsletter subscription, and CAPTCHA-protected contact modal |
| **Blog Archive & Reader** | `http://127.0.0.1:8000/blog` | Searchable archive, password-protected posts, likes/shares, engagement tracking, and threaded comments |
| **Standalone Showcase** | `http://127.0.0.1:8000/showcase` | 7 standalone dashboard suites served from `dist/standalone-dashboards/` |
| **Admin Dashboard** | `http://127.0.0.1:8000/admin` | Reorderable widget grid, ApexCharts readership analytics, system health, moderation queue, and editorial shortcuts |
| **CMS Modules** | `/admin/{posts,categories,tags,pages,comments,media,galleries,menus,widgets,newsletter,monetization,seo,users,mail,chat,backups,audit-logs,settings}` | Modular publishing, Spatie RBAC permission matrix, 2FA/Passkeys, Sanctum API, webhooks, and backup verification |

---

## Quick Start (Local SQLite)

```bash
cd laravel-blog-cms
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
npm install
npm run build
php artisan serve --host=127.0.0.1 --port=8000
```

Open:
- **Frontend**: `http://127.0.0.1:8000/`
- **Admin Login**: `http://127.0.0.1:8000/login` -> **Admin Dashboard**: `http://127.0.0.1:8000/admin`

### Default Seeded Accounts (`DatabaseSeeder`)
- **Super Admin**: `admin@cms.com` / `admin123`
- **Editor**: `editor@cms.com` / `editor123`
- **Author**: `author@cms.com` / `author123`

> Change all default credentials and `APP_KEY` before deploying to production. See [DEPLOYMENT.md](./DEPLOYMENT.md) for production hardening, cron scheduling, and queue workers.

---

## Testing

```bash
php artisan test
```
