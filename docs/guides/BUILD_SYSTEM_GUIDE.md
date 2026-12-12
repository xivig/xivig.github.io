# Build System & Workflow Guide

This guide explains how to use the development, build, and documentation tools provided in the Xivig Admin Template. The repository uses a modern, zero-Gulp pipeline combining **Vite 8** for development/bundling (`root: src/`) and native **Node.js ESM + Sharp** modules (`src/tasks/build/`) for image optimization, HTML flattening, `file://` offline execution support, Laravel generation, and quality validation.

---

## 1. Development Workflow

### `npm run dev`
This is your primary command for daily development.
- **What it does:**
  1. Cleans old build output.
  2. Starts the **Vite** development server with Hot Module Replacement (HMR).
  3. Serves the app at `http://localhost:3000` (or the next available port).
- **Key Features:**
  - **Dynamic Flat URL Router (`devPageRouterPlugin`):** You can access any page using its flat URL (e.g. `http://localhost:3000/calendar.html` or `http://localhost:3000/checkout.html`), exactly as it will appear in production on GitHub Pages. The dev plugin automatically resolves flat routes to their nested source files in `app/pages/**`.
  - **HMR (Hot Module Replacement):** SCSS and JS edits reflect instantly without a full page reload.
  - **Handlebars Rendering:** Compiles layouts (`admin-layout`, `home-layout`, `auth-layout`) and partials (`header`, `sidebar`, `footer`, `mobile-nav`) on the fly with custom helpers.

---

## 2. Build & Optimization Workflows

### `npm run build`
Orchestrated by `src/tasks/build/index.js`, this generates a clean, compiled Admin App distribution flattened directly into `dist/` and syncs the GitHub Pages documentation portal in `docs/`:
- **The Step-by-Step Process:**
  1. **Clean:** Deletes prior `dist/` and staging artifacts (never wiping `docs/`).
  2. **Vite Build:** Compiles Handlebars templates, bundles ES modules, compiles SCSS (`admin-bundle.scss`, `auth-bundle.scss`, `home-bundle.scss`), and generates manual vendor chunks.
  3. **Image & WebP Optimization:** Copies `src/assets/images/` and generates WebP versions using Sharp.
  4. **Flat HTML Migration:** Flattens HTML views from `dist/pages/**` alongside `dist/index.html` to `dist/*.html`.
  5. **Legacy Vendor Distribution (Opt-in):** Set `XIVIG_INCLUDE_LEGACY_PLUGINS=1` if legacy static plugin copies under `dist/plugins/` are required; by default Vite bundles dependencies directly.
  6. **Link Normalization (`replace-links.js`) & Shims:** Normalizes flat relative links, injects `window.XIVIG_ROOT = "./"`, and writes backward-compatibility redirects.
  7. **Documentation Sync:** Refreshes `docs/guides-data.js`, `docs/guides-index.json`, `docs/.nojekyll`, and mirrors `docs/` into `dist/documentation/`.
  8. **Quality Gate (`check-links.js`):** Validates every local link, asset, `img[alt]`, and `target="_blank"` across both `dist/` and `docs/`.

### `npm run production`
Runs `npm run build` followed by `npm run preview`.

---

## 3. Preview & Documentation

### `npm run preview`
Starts a local server serving the flattened `dist/` Admin App.

### `npm run docs:preview`
Serves the `docs/` GitHub Pages documentation portal locally.

---

## 4. Summary Table

| Command | Tool | Purpose | Output Folder |
| :--- | :--- | :--- | :--- |
| `npm run dev` | Vite 8 | Rapid development with HMR & flat URL routing | In-memory |
| `npm run build` | Node + Vite 8 + Sharp | **Supported production build**: WebP, flattening, docs refresh & quality gate | `dist/` & `docs/` |
| `npm run build:vite` | Vite 8 (Diagnostic) | Diagnostic raw Vite compile check only (unflattened; not for deployment) | Staging/diagnostic |
| `npm run ci` | Node + Playwright + Edge | Full verification suite (`build`, unit tests, link audit, security audit, E2E, browser check) | N/A |
| `npm run build:all` | Node + Vite 8 + Laravel | Compiles `dist/` and generates Laravel scaffold | `dist/` & `laravel-generated/` |
| `npm run laravel:generate` | Node CLI | Generates Laravel Blade, Controller & Routes from `dist/` | `laravel-generated/` |
| `npm test` | Node Test Runner | Architecture, security, accessibility & Laravel tests | N/A |
| `npm run audit:license` | Node Validator | `GPL-3.0-only` root & dependency SPDX compliance audit | N/A |
| `npm run audit:security` | npm CLI | Dependency vulnerability audit (`--audit-level=high`) | N/A |
| `npm run verify:reproducible` | Node + SHA-256 | Verifies two consecutive builds under `SOURCE_DATE_EPOCH` match byte-for-byte | `dist/` & `docs/` |
| `npm run lint:links` | Node Validator | Link, asset, `img[alt]` & `target=_blank` verification | N/A |
| `npm run production` | Node + Vite | Full build + Local Preview | `dist/` & `docs/` |
| `npm run preview` | Vite | Preview compiled Admin App | `dist/` |
| `npm run docs:preview` | Node Static Server | Serve GitHub Pages documentation portal | `docs/` |
| `npm run build:laravel` | Node | Export categorized Laravel assets | `laravel-generated/public/` |

---

## 5. Deployment to GitHub Pages (`docs/`)

The `docs/` folder is configured solely as the canonical **GitHub Pages Documentation Portal** (`docs/index.html`, `docs/guides/*.md`, `docs/.nojekyll`, `docs/sitemap.xml`, `docs/robots.txt`), while `dist/` compiles the standalone flat Admin App (with a documentation mirror at `dist/documentation/`).

### How it works:
1. **Documentation Portal (`docs/`):** Renders `README.md` and all architecture guides in `docs/guides/` directly in `docs/index.html`, working over both HTTP(S) and double-clicked `file://`.
2. **Compiled Admin App (`dist/`):** Flattens all HTML views to `dist/*.html` for HTTP and `file://` preview, and serves as the direct input to `npm run laravel:generate`.
3. **`.nojekyll` Included:** `.nojekyll` inside `docs/` prevents GitHub Pages Jekyll from ignoring files or assets.

### Steps to Deploy via Automated CI (`src/` → `dist/` → `gh-pages`):
1. Ensure `.github/workflows/deploy.yml` is on `main` (it runs `npm ci`, `npm run build`, `npm test`, `npm run lint:links`, and deploys `./dist` via `peaceiris/actions-gh-pages@v4`).
2. On GitHub, go to **Settings → Pages**.
3. Set **Source** to **Deploy from a branch**, **Branch** to `gh-pages`, and **Folder** to `/ (root)`.
4. Save and push to `main` (or trigger via **Actions → Run workflow**). Your compiled Admin App will be live at `https://xivig.github.io/` and documentation at `https://xivig.github.io/documentation/`.

---

## 6. Troubleshooting & Best Practices

- **Adding a New Page:** Place your Handlebars HTML file in `src/pages/<category>/<page-name>.html`. The dev server will immediately serve it at `http://localhost:3000/<page-name>.html`, and `npm run build` will flatten it to `dist/<page-name>.html`.
- **Linking Between Pages:** Always link using flat page names (e.g. `href="calendar.html"` or `href="profile.html"`). Do not use nested folder paths like `pages/apps/calendar.html`.
- **Referencing Assets:** In templates, reference images via `/assets/images/xyz.png` or `./assets/xyz.png`. The build pipeline normalizes all asset references to `./assets/...`.
- **Windows File Locks:** If any EBUSY or EPERM errors occur during file modifications on Windows, the build scripts feature automatic exponential backoff retries.
