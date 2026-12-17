# XIVIG Troubleshooting FAQ

Actionable diagnostics and fixes for common setup, Vite dev routing, build pipeline, security, offline `file://`, and GitHub Pages issues.

---

## 1. Environment & Dependency Issues

### Q: `npm install` or CI warns about Node.js version mismatch
- **Cause:** `package.json` enforces `"node": ">=22.0.0"` and `"npm": ">=10.0.0"`, aligned with `.nvmrc`, `.node-version`, and `.github/workflows/deploy.yml` (Node 22 LTS).
- **Fix:** Switch to Node 22+ (`nvm use 22` or install Node 22 LTS), remove `node_modules`, and run `npm ci`.

### Q: `sharp` fails to load native binaries during `npm run build`
- **Fix:** Reinstall with platform binaries cleanly:
```bash
npm rebuild sharp
# or clean reinstall
rm -rf node_modules && npm ci
```

---

## 2. Build & Pipeline Differences

### Q: Why does `npm run build:vite` produce nested `dist/pages/...` instead of flat `dist/*.html`?
- **Cause:** `npm run build:vite` (`vite build`) is strictly a **diagnostic raw bundle compile check**. The supported production pipeline is `npm run build` (`src/tasks/build/index.js`), which compiles ES2022 + classic IIFE bundles, generates WebP/AVIF assets via Sharp, flattens HTML views into `dist/*.html`, syncs `docs/`, and runs `lint:links`.
- **Fix:** Always run `npm run build` for distribution, GitHub Pages, `standalone:generate`, or `laravel:generate`.

### Q: Build fails with `Duplicate HTML basename detected`
- **Cause:** `src/tasks/lib/page-router.js` (`scanSourcePages`) fails fast if two HTML pages under `src/pages/**` share the same filename because `dist/` flattens all views to `dist/<name>.html`.
- **Fix:** Rename one of the conflicting `.html` files so every view across `src/index.html` and `src/pages/` has a unique basename.

---

## 3. Vite Dev Server & Routing Behavior

### Q: Unknown `.html` URLs return `404` or `%2e%2e` paths return `403`
- **Cause:** `src/tasks/lib/page-router.js` enforces production parity in `npm run dev`:
  - Malformed URL percent-encoding (e.g. `/%E0%A4%A`) returns `400 Bad Request`.
  - Path traversal (`..`, `%2e%2e`, backslashes, null bytes) escapes return `403 Forbidden`.
  - Missing `.html` pages render `/pages/error/404.html` with HTTP status `404` rather than silently serving `index.html`.
  - Legacy `summernote-editor.html` issues a `302` redirect to `/pages/forms/quill-editor.html` preserving query strings.

### Q: `npm run dev` says port 3000 is already in use
- **Cause:** `vite.config.js` sets `server.strictPort: true` and `port: 3000`.
- **Fix:** Stop the conflicting local process on port `3000` (e.g., an earlier dev/preview server), then re-run `npm run dev`.

---

## 4. Offline `file://` Execution & Visuals

### Q: Opening HTML files directly from `src/` fails in the browser
- **Fix:** Raw files inside `src/` contain uncompiled Handlebars `{{> partial}}` syntax and `.scss` imports. Build first (`npm run build`) and open files inside **`dist/`** (for example `dist/index.html` or `dist/documentation/index.html`).

### Q: `dist/documentation/index.html` opens blank or shows no guides offline
- **Fix:** Ensure both `./guides-data.js` and `./app.js` exist next to `index.html` by running `npm run build`. `docs/index.html` loads guide Markdown from `window.XIVIG_GUIDES_DATA` without requiring network `fetch()` calls.

---

## 5. GitHub Pages & Testing

### Q: Live `https://<user>.github.io/` returns 404 or outdated files after pushing to `main`
1. Open repository **Settings → Pages** and confirm **Source = Deploy from a branch**, **Branch = `gh-pages`**, **Folder = `/ (root)`**.
2. Inspect `.github/workflows/deploy.yml` in the **Actions** tab (`Build, Verify & Deploy to gh-pages`) and confirm both it and `pages-build-deployment` completed with green status.

### Q: `npm run test:e2e` fails with missing Chromium executable
- **Fix:** Install Playwright browsers once:
```bash
npx playwright install --with-deps chromium
npm run test:e2e
```

### Q: How do I verify reproducible production builds cleanly?
- **Fix:** Run the automated reproducibility check (exports a fixed `SOURCE_DATE_EPOCH` across two consecutive clean builds and compares SHA-256 digests across `dist/`, `docs/`, and `standalone-dashboards/`):
```bash
npm run verify:reproducible
```
