# Production Deployment & Operations Guide

## 1. Recommended Stack Matrix
| Component | Development | Production (Dedicated/VPS) | Production (cPanel/Shared) |
|---|---|---|---|
| Database | SQLite | MySQL 8.0+ / MariaDB 10.6+ | MySQL / MariaDB |
| Cache | Database | Redis (`CACHE_STORE=redis`) | Database (`CACHE_STORE=database`) |
| Sessions | Database | Redis (`SESSION_SECURE_COOKIE=true`) | Database |
| Queue | Database | Redis / Supervisor workers | Database cron queue worker |
| Storage | Local | S3-compatible + local public | Local public + off-site sync |
| Debug | `true` | `false` (`APP_ENV=production`) | `false` (`APP_ENV=production`) |

---

## 2. Pre-Deployment Checklist
1. Copy `.env.production.example` to `.env` and set strong `APP_KEY`, `DB_*`, `MAIL_*`, and `APP_URL`.
2. Ensure `APP_ENV=production` and `APP_DEBUG=false`.
3. Verify directory permissions on `storage/` and `bootstrap/cache/`.
4. Remove temporary/dev artifacts (`npm run build`, `composer install --no-dev --optimize-autoloader`).
5. Run migrations cleanly:
   ```bash
   php artisan migrate --force
   php artisan storage:link
   php artisan config:cache
   php artisan route:cache
   php artisan view:cache
   ```

---

## 3. Migration & Rollback Strategy
1. Always capture a verified backup snapshot before migrating:
   ```bash
   php artisan app:backup-database
   ```
2. Run pending migrations safely:
   ```bash
   php artisan down --retry=60
   php artisan migrate --force
   php artisan up
   ```
3. **Rollback**: If a release introduces a schema issue, roll back the batch or restore the pre-deployment snapshot:
   ```bash
   php artisan down
   php artisan migrate:rollback --step=1 --force
   # Or restore via Admin -> Backups console (or MySQL source import)
   php artisan up
   ```

---

## 4. Scheduler, Queue & Health Monitoring
- **Cron Scheduler** (required every minute for scheduled publishing, backups, retention pruning & heartbeat):
  ```cron
  * * * * * cd /path/to/app && php artisan schedule:run >> /dev/null 2>&1
  ```
- **Queue Worker** (Supervisor config recommended):
  ```bash
  php artisan queue:work --sleep=3 --tries=3 --max-time=3600
  ```
- **Deployment Health Check**:
  Probe `GET /health` after deployment. Expect HTTP `200` with `"status": "ok"`, database latency, cache round-trip, writable storage, queue depth, and scheduler heartbeat.

---

## 5. Automated Backups, Verification & Retention
- Nightly database backup with SHA-256 verification and off-site sync (`app:backup-database`) runs daily at `02:30`.
- Retention cleanup (`app:cleanup-retention`) runs daily at `03:15` to prune stale webhook deliveries, resolved security events, expired Sanctum tokens, old audit logs, and aged soft-deleted records.
- Manually trigger full-text search index rebuild after bulk imports:
  ```bash
  php artisan scout:import "Modules\Blog\Models\Post"
  ```

---

## 6. Zero-Downtime Release Steps
1. Build release directory (`/var/www/releases/<timestamp>`) with `composer install --no-dev` and `npm ci && npm run build`.
2. Symlink shared `.env` and `storage/`.
3. Execute `php artisan app:backup-database` and `php artisan migrate --force`.
4. Atomically switch the `current` symlink to the new release.
5. Reload PHP-FPM (`systemctl reload php8.3-fpm`) and restart queue workers (`php artisan queue:restart`).
6. Smoke-check `GET /health`.
