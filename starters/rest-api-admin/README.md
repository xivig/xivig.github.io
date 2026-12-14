# XIVIG REST API Admin Starter

A real full-stack starter pairing an XIVIG-styled Vite 8 + Bootstrap 5.3 frontend with a zero-dependency Node 22 REST backend (`server.mjs`).

## What It Demonstrates
- **Live API Client (`src/assets/js/api.js`)**: `AbortController` 15s timeout, CSRF header extraction, JSON serialization, and structured error handling.
- **Resilient Widget States**: Loading skeleton, simulated 503 failure + one-click Retry recovery, live search, order creation, and row deletion.
- **Live Auth Flow (`src/login.html`)**: Submits credentials to `POST /api/auth/login` with accessible validation (`role="alert"`).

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
