# XIVIG Migration Guides

Step-by-step upgrade and migration checklists for teams adopting XIVIG `v1.1.2` or moving from legacy stacks to production backends.

---

## 1. Upgrading XIVIG `v1.0.x` → `v1.1.2`

### Breaking & Structural Changes

| Area | `v1.0.x` | `v1.1.2` | Required Action |
| :--- | :--- | :--- | :--- |
| **Source Root** | Legacy `app/` + `tasks/` | Single `src/` root (`src/pages/`, `src/tasks/`) | Move custom HTML/SCSS/JS files into `src/` and update relative imports. |
| **Sidebar Config** | JSON-driven `sidebar-config.json` | DOM-first `parseSidebarDom` in `src/partials/sidebar.html` | Remove `sidebar-config.json` references; author nav items directly in `src/partials/sidebar.html`. |
| **Theme Studio Schema** | `xivig_studio_config_v2` | Schema `v3` (`xivig_studio_config_v3`) | `settings.js` auto-migrates `v2` payloads on load; update any custom scripts reading `localStorage` directly to use `v3` or `settings.js` helpers. |
| **Extensions** | Unscoped hook registration | Scoped `EXTENSION_PERMISSIONS` (`ExtensionRegistry`) | Add `permissions: [...]` (e.g. `['hooks:status', 'a11y:announce']`) to every `XivigExtensions.register(...)` call. |
| **PWA Cache Key** | `xivig-shell-v1.0.x` | `xivig-shell-v1.1.2` (`src/public/sw.js`) | Keep `sw.js` version aligned with `package.json` so `SKIP_WAITING` and stale cache cleanup run cleanly. |
| **Brand Website** | Single landing page (`xivig.html`) | Dedicated 8-page `src/home/` → `home/` + `dist/home/` | Edit shared brand header/footer in `src/partials/home-header.html` and `home-footer.html`. |

### Upgrade Verification Checklist
1. Run `npm install` on **Node 22 LTS+** and `npm run build`.
2. Run `npm test` (validates Studio v2→v3 migration, `ExtensionRegistry` scopes, router parity, and license compliance).
3. Run `npm run lint:links` and `npm run audit:dist`.

---

## 2. Migrating from Legacy Gulp / Bootstrap 4 / jQuery Templates

If you are migrating an existing Bootstrap 4 + Gulp + jQuery admin panel into XIVIG:

### Build & Templating Mapping
- **Gulp (`gulpfile.js`, `browser-sync`)** → Replace with `vite.config.js` (`npm run dev`) and Node ESM task scripts in `src/tasks/` (`npm run build`).
- **Bootstrap 4 `data-toggle` / `data-target`** → Update attributes to Bootstrap 5.3 `data-bs-toggle` / `data-bs-target` / `data-bs-dismiss`.
- **Utility class changes**: `ml-*` / `mr-*` → `ms-*` / `me-*`; `pl-*` / `pr-*` → `ps-*` / `pe-*`; `float-left` / `float-right` → `float-start` / `float-end`; `badge-success` → `bg-success-subtle text-success`.
- **Sass `@import`** → Migrate authored partials in `src/assets/scss/` to Dart Sass `@use` / `@forward`.

### jQuery → Vanilla ES2022 Mapping

| jQuery Pattern | XIVIG Vanilla ES2022 Equivalent |
| :--- | :--- |
| `$('#el').html(userText)` | `el.textContent = userText` or `escapeHtml(userText)` (`src/assets/js/core/security.js`) |
| `$.ajax({ url, method: 'POST', data })` | `await apiClient.post(url, data)` (`src/assets/js/core/api-client.js`) |
| `$('#myModal').modal('show')` | `bootstrap.Modal.getOrCreateInstance(el).show()` |
| `$(document).ready(fn)` | ES module top-level or `DOMContentLoaded` guard in `src/assets/js/main.js` |
| `$.fn.select2(...)` | `XivigUI.initMultiSelect(el, opts)` (`ui-kit.js`) or `rounded-select.js` |

---

## 3. Migrating from Demo Mode to Production Backends

Static HTML views in `dist/` ship with local demo stores (`localStorage` and `src/public/data/*.json`) so every page works out of the box—including offline `file://`. Before production launch:

### Option A: Connect a REST / Node / Go / Python API
1. Set `window.XIVIG_API_BASE_URL` and `window.XIVIG_AUTH_CONFIG` (`mode: 'live'`) before `main.js` loads.
2. Replace static JSON calls (`loadStaticJson`) in your target page controller with `apiClient.get/post/put/delete`.
3. Render `XivigUI.renderSkeletonHtml()` while loading and `XivigUI.renderErrorStateHtml()` with a retry handler on failure.
4. Reference [`starters/rest-api-admin/`](../../starters/rest-api-admin/README.md) for a working Node 22 REST server + Vite proxy setup.

### Option B: Export to a Laravel Application
1. Run `npm run build && npm run laravel:generate`.
2. Copy the generated Blade layouts (`layouts/admin.blade.php`, `layouts/auth.blade.php`, `layouts/home.blade.php`), categorized views, `XivigPageController`, `routes/web.php`, and compiled assets from `laravel-generated/` into your Laravel repository.
3. Replace demo routes with authenticated middleware (`auth`, `verified`, policy checks), FormRequests, and Eloquent models.
4. See [`LARAVEL_IMPLEMENTATION.md`](./LARAVEL_IMPLEMENTATION.md) for the complete Laravel integration steps.
