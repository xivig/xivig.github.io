# XIVIG REST API Admin Starter

A real full-stack starter pairing an XIVIG-styled Vite 8 + Bootstrap 5.3 frontend with a zero-dependency Node 22 REST backend (`server.mjs`).

## What It Demonstrates
- **Live API Client (`src/assets/js/api.js`)**: `AbortController` 15s timeout, idempotent `GET` retry/backoff on transient `502`/`503`/`504`, `401` session-expiry event dispatch, CSRF & Bearer header handling, and structured error mapping.
- **Resilient Widget States**: Loading skeleton, simulated 503 failure + one-click Retry recovery, server-side pagination, live search, order creation, and row deletion.
- **Disk Persistence (`.data/orders.json`)**: `POST`/`PUT`/`DELETE` mutations persist atomically to disk across `server.mjs` restarts (override location via `XIVIG_ORDERS_DB`).
- **Signed Session Auth & Server RBAC (`src/login.html` & `server.mjs`)**: `POST /api/auth/login` issues HMAC-SHA256 Bearer tokens + `HttpOnly` cookies; `viewer` role receives `403 Forbidden` on `POST`/`PUT`/`DELETE`, and setting `XIVIG_API_REQUIRE_AUTH=1` enforces `401 Unauthorized` for unauthenticated requests.

## Run Locally

Terminal 1 (REST API on port 4000):
```bash
npm install
npm run api
```

Terminal 2 (Vite dev server on port 3000 with `/api` proxy):
```bash
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```
