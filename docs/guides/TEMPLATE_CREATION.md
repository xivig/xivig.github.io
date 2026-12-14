# Template Creation & Development Guide

This guide details the architecture and workflow for developing inside the **Xivig Admin Template** (`src/`). It is intended for developers extending the template, creating new pages or components, or customizing the Vite 8 + Node build pipeline.

---

## 1. Core Philosophy

The Xivig template is built on three pillars:
1. **Modularity:** UI markup, Sass 7-1 styles, and ES2022 modules are broken into small, reusable units.
2. **Explicit Execution:** Page JavaScript initializes via dynamic `import()` only when its root DOM element exists.
3. **Zero-Gulp Pipeline:** **Vite 8** handles HMR and ES2022/IIFE bundling while native **Node.js ESM + Sharp** tasks in `src/tasks/` handle image optimization, flattening, link auditing, and static exports.

---

## 2. Directory Structure

| Path | Description |
| :--- | :--- |
| `src/pages/` | **HTML Source**: Categorized `.html` views (basenames must be unique across domains). |
| `src/home/` | **Brand Website**: Source pages for the 8-page brand site (`dist/home/` and `home/`). |
| `src/partials/` | **Handlebars Partials**: Shared layouts (`admin-layout.html`, `auth-layout.html`, `home-layout.html`) and shell partials. |
| `src/assets/scss/` | **Styles**: Modular Sass 7-1 architecture (`@use` / `@forward`). |
| `src/assets/js/` | **Logic**: Entry bundles (`main.js`, `auth.js`, `home.js`) + `core/`, `components/`, `pages/`. |
| `src/assets/images/` | **Media**: Source images converted to WebP/AVIF during build. |
| `src/public/` | **Static**: Files copied directly to build root (`data/*.json`, `sw.js`, `manifest.webmanifest`). |

---

## 3. The Templating System (Handlebars)

`vite-plugin-handlebars` compiles layouts and partials during both `npm run dev` and `npm run build`.

### 3.1 Layouts
Layouts live in `src/partials/` and inject page markup via `{{> @partial-block }}`.

```html
{{#> admin-layout title="My New Page" parentTitle="Operations" description="Custom workspace page." }}
  <section class="card-box p-4">
    <h1 class="h4 fw-bold mb-2">Content goes here</h1>
    <div id="myFeatureRoot" aria-live="polite"></div>
  </section>
{{/admin-layout}}
```

---

## 4. Styling Architecture (SCSS)

Styles follow the **7-1 Pattern**, managed in `src/assets/scss/main.scss` (Admin) and `src/assets/scss/home-bundle.scss` (Brand/Academy).

1. `base/` — Tokens (`_tokens.scss`), variables, mixins, reset, typography, and modular UI primitives.
2. `components/` — Cards, charts, Kanban, modals, forms, tables.
3. `layout/` — Sidebar, header, footer, responsive drawers.
4. `pages/` — View-specific styles (`_landing.scss`, `_public-academy.scss`, etc.).
5. `utilities/` — Contrast/theme fixes and helpers.
6. `vendors/` — Selective Bootstrap 5.3 imports (`_bootstrap-admin.scss`, `_bootstrap-home.scss`).

**To add a new style:**
1. Create a partial in the appropriate folder (e.g. `src/assets/scss/components/_card-custom.scss`).
2. Forward it in that folder's `_index.scss`.
3. Confirm the folder is `@use`-ed in `src/assets/scss/main.scss`.

---

## 5. Interactive Architecture (JavaScript)

Every page module exports an `init*` function guarded by its target root element, and `src/assets/js/main.js` loads it dynamically:

```javascript
// src/assets/js/pages/my-feature.js
export function initMyFeature() {
  const container = document.getElementById('myFeatureRoot');
  if (!container) return;
  // Feature logic...
}
```

In `src/assets/js/main.js`:

```javascript
if (document.getElementById('myFeatureRoot')) {
  import('./pages/my-feature.js').then((m) => m.initMyFeature());
}
```

---

## 6. The Build Pipeline (`src/tasks/build/index.js`)

1. **Clean**: Removes stale `.build-stage`, `dist`, and `exports`.
2. **Vite 8 Build**: Compiles ES2022 bundles and split classic IIFE fallbacks for offline `file://`.
3. **Sharp Optimization**: Generates WebP & AVIF assets cleanly.
4. **Flatten & Normalize**: Flattens `src/pages/*/*.html` into `dist/*.html` and rewrites links/cache tags.
5. **Exports & Indexing**: Generates `docs/` indexes, `standalone-dashboards/`, and `home/`.
6. **Quality Gate**: Validates zero broken links, broken assets, or missing `img[alt]` attributes.

---

## 7. Best Practices

- **Naming**: Use `kebab-case` for all files and unique basenames across `src/pages/`.
- **Navigation**: Author sidebar items directly in `src/partials/sidebar.html` using flat `href="page-name.html"` destinations.
- **Security**: Sanitize dynamic strings with `escapeHtml()` and URLs with `sanitizeUrl()` (`src/assets/js/core/security.js`).
- **Verification**: Run `npm run build && npm test && npm run lint:links` before committing.
