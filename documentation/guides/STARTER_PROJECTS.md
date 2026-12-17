# XIVIG Starter Projects

Rather than cloning 145+ demo pages when starting a focused product, use one of XIVIG's **3 lean, runnable starter templates** inside `starters/` or scaffold a clean copy in one command with `npm run starter:create`.

---

## 1. Available Starters

| Template ID | Directory | Stack | Best For |
| :--- | :--- | :--- | :--- |
| `minimal-admin` | `starters/minimal-admin/` | Vite 8, Bootstrap 5.3.8, Dart Sass | New internal dashboards needing Porcelain/Obsidian theming, collapsible sidebar, and zero demo bloat. |
| `rest-api-admin` | `starters/rest-api-admin/` | Vite 8, Bootstrap 5.3.8, Node 22 REST server (`server.mjs`) | Teams wiring real backend endpoints (`GET/POST/DELETE`, live login, `/api` proxy, loading skeletons, retry banners). |
| `brand-landing` | `starters/brand-landing/` | Vite 8, `vite-plugin-handlebars`, Bootstrap 5.3.8 | Marketing sites & product documentation hubs using sticky glass nav, hover-intent dropdown, and topic filtering. |

---

## 2. Scaffold a Starter Project

List available starters:

```bash
npm run starter:create -- --list
```

Create a new project outside this repository:

```bash
npm run starter:create -- --template=minimal-admin --dir=../my-admin-app
cd ../my-admin-app
npm install
npm run dev
```

Or scaffold the full-stack REST API starter:

```bash
npm run starter:create -- --template=rest-api-admin --dir=../my-api-admin
cd ../my-api-admin
npm install
# Terminal 1: start Node REST backend on port 4000
npm run api
# Terminal 2: start Vite 8 with /api proxy on port 3000
npm run dev
```

> **CLI Options:** Pass `--force` to scaffold into an existing non-empty folder. The scaffolder automatically skips any `node_modules/` or `dist/` directories and sets `package.json` `"name"` to match your target directory.

---

## 3. What Each Starter Includes

### `minimal-admin`
- `src/index.html`: Synchronous `<head>` theme hydration (`data-bs-theme`), skip link, collapsible sidebar, sticky header, KPI cards, and deployment status table.
- `src/assets/scss/main.scss`: Clean CSS custom properties (`--xv-brand`, `--xv-canvas`, `--xv-surface`, `--xv-sidebar`) layered on Bootstrap 5.3.
- `src/assets/js/main.js`: Theme toggle persistence (`xivig-global-theme`), mobile drawer toggle, and metric refresh handler.

### `rest-api-admin`
- `server.mjs`: Zero-dependency Node 22 HTTP API exposing `/api/health`, `/api/auth/login`, `/api/orders` (`GET`, `POST`, `DELETE`), and `?fail=1` error simulation.
- `vite.config.js`: Proxies `/api/*` requests from Vite (`:3000`) to `http://127.0.0.1:4000`.
- `src/assets/js/api.js`: Lightweight `apiClient` with `AbortController` 15s timeout, `X-CSRF-TOKEN` header injection, JSON serialization, and `escapeHtml`.
- `src/login.html` + `src/index.html`: Live login form and CRUD table with skeleton placeholders and retry recovery.

### `brand-landing`
- `src/partials/header.html` & `footer.html`: Shared Handlebars partials compiled via `vite-plugin-handlebars`.
- `src/assets/js/home.js`: Hover-intent desktop dropdown (`matchMedia('(min-width: 992px) and (hover: hover)')`), theme toggle, and live topic search filter on `src/docs.html`.
