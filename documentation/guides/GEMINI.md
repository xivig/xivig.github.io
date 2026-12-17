# Xivig Admin Template - AI Assistant Guide

This document provides project-specific context and instructions for AI assistants working on the Xivig Admin Panel repository.

## 🛠 Tech Stack Core
- **Frontend**: Bootstrap 5.3, SCSS (7-1 Pattern), ES6 Modules (`Vite 8`).
- **Templating**: Handlebars (for frontend source in `src/pages` & `src/partials`) -> Generated Laravel Blade (`laravel-generated/resources/views/`).
- **Build & Test System**: `src/tasks/build/index.js` (Vite 8 compile + classic `file://` bundles + Sharp WebP optimization + HTML flattening + link normalization + `docs/` refresh), `src/tasks/laravel/generate.js` (`dist/` -> `laravel-generated/` generator), and Node test runner (`npm test`, `npm run lint:links`).

## 📂 Key Architectures

### 1. The Initialization Pattern (JS)
JavaScript modules are conditionally mounted in `src/assets/js/main.js` (or `src/assets/js/auth.js` for auth layouts) based on DOM targets. Core utilities live in `src/assets/js/core/` (`security.js`, `api-client.js`, `auth-demo.js`, `global-search.js`, `sidebar.js`, `settings.js`).
```javascript
export const initFeature = () => {
    const el = document.getElementById('target-id');
    if (!el) return;
    // logic...
};
```

### 2. Layout Inheritance (Blade)
The consolidated Laravel Blade views extend the `templates.*` standard (not legacy `layouts.*`):
- `@extends('templates.admin.layout')` (plus `templates.auth.layout` and `templates.home.layout`).
- **Hooks**: `@yield('title')`, `@yield('parentTitle')`, `@yield('extra_css')`, `@yield('extra_js')`.

### 3. Security & Demo Separation
- Never interpolate untrusted or imported strings into `innerHTML`; use `textContent` or `app/src/scripts/core/security.js` (`escapeHtml`, `sanitizeUrl`, `sanitizeCssClass`, `sanitizeHexColor`, `validateImageFile`, `validateSidebarConfig`).
- Static pages operate in Demo Mode; configure `window.XIVIG_API_BASE_URL`, `window.XIVIG_AUTH_CONFIG`, and `window.XIVIG_UPLOAD_URL` for live backend integration.

## 🤖 Automation & Quality Scripts (`src/tasks/`)
- `src/tasks/build/index.js`: Full production build (`npm run build`).
- `src/tasks/build/optimize-images.js`: Standalone & pipeline Sharp WebP image optimizer (`npm run images`).
- `src/tasks/laravel/generate.js`: Generates `laravel-generated/` scaffold from `docs/` (`npm run laravel:generate`).
- `src/tasks/laravel/export-assets.js`: Laravel categorized asset export (`npm run build:laravel`).
- `src/tasks/verify/check-links.js`: Broken link, asset, alt, and `target=_blank` gate (`npm run lint:links`).
- `src/tasks/verify/browser-verify.js`: Headless Edge HTTP & `file://` verifier (`npm run test:browser`).
- `src/tasks/tests/*.test.js`: Automated verification suite (`npm test`).

## 📝 Conventions
- **Naming**: `kebab-case` for all files and directories.
- **Assets**: Use root-relative paths in source (`/app/src/images/...`) and `{{ asset('assets/admin/images/...') }}` in Blade.
- **Deployment**: The `docs/` folder is the GitHub Pages target and is synchronized automatically by `npm run build`.
