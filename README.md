# 🚀 XIVIG Admin Panel - Enterprise Quality Edition (`v1.2.0`)

[![Release](https://img.shields.io/badge/release-v1.2.0-4059E8?style=flat)](https://github.com/xivig/xivig.github.io/releases)
[![Vite](https://img.shields.io/badge/bundler-Vite%208-646CFF?style=flat&logo=vite)](https://vitejs.dev/)
[![Node](https://img.shields.io/badge/pipeline-Node%20%2B%20Sharp-339933?style=flat&logo=nodedotjs)](https://nodejs.org/)
[![Bootstrap](https://img.shields.io/badge/ui%20kit-Bootstrap%205.3-7952B3?style=flat&logo=bootstrap)](https://getbootstrap.com/)
[![Handlebars](https://img.shields.io/badge/template-Handlebars-f0772b?style=flat&logo=handlebars.js)](https://handlebarsjs.com/)
[![Sass](https://img.shields.io/badge/styles-Sass%207--1-CC6699?style=flat&logo=sass)](https://sass-lang.com/)

**XIVIG** is a modular enterprise admin UI platform for developers building real-world web applications—built on a **Bootstrap 5.3** foundation with **Vite 8 + Node + Sharp**, pluggable REST/Laravel adapters, and a **single `src/` source tree**.

- **`src/`** holds all application views (`pages/`, `index.html`), assets (`assets/{images,js,scss}`), static JSON/data (`public/`), and build/verification tasks (`tasks/`).
- **`dist/`** is the compiled, standalone Admin App static distribution generated cleanly by `npm run build` (`dist/*.html`, `dist/documentation/`, `dist/standalone-dashboards/`, HTTP & `file://` compatible). `.github/workflows/deploy.yml` builds `src/` → `dist/` and deploys it automatically to the `gh-pages` branch (`https://xivig.github.io/`), and `dist/` also serves as the source for `laravel-generated/`.
- **`docs/`** holds the canonical documentation portal and Markdown guides (`docs/index.html` + `docs/guides/*.md`), mirrored cleanly into `dist/documentation/` (`https://xivig.github.io/documentation/`) by `.github/workflows/deploy.yml`.

> **Frontend UI Template Notice:** Static pages use simulated demo data and demo authentication flows. Connect `window.XIVIG_API_BASE_URL`, `window.XIVIG_AUTH_CONFIG`, and `window.XIVIG_UPLOAD_URL` (or deploy with `npm run laravel:generate` into `laravel-generated/`) for production authentication, authorization, and persistence.

---

## ✨ What's New in v1.2.0 — Laravel 13 Blog CMS, Single-Shell Layout & Interactive Cards

- **Full-Stack Laravel 13 Blog CMS (`laravel-blog-cms/`)**: Modular publishing frontend (`/`) and Admin Dashboard (`/admin`) with Blog/PageBuilder/Media/Menu/Newsletter/Monetization/SEO/RBAC modules styled with native XIVIG tokens.
- **Single-Shell Bento Layout & 3-Tier Solid Footer**: Unified `#mainNav`, `<main>`, and `<footer class="landing-footer">` inside `.landing-content__shell` with solid-token bento tiers, centered animated mobile drawer (`.xv-hamburger`), and dark-mode WCAG AA contrast overrides.
- **Interactive Contributors & Elite Section Cards**: Upgraded *Meet the XIVIG Contributors*, platform pillars, testimonials, and leadership rosters with live author filtering, reading-time telemetry badges, and PWA cache parity (`xivig-shell-v1.2.0`).

### Previous in `v1.1.4` — Brand & Landing Polish, Compact Rhythm & Theme Parity

- **Glassmorphic Hero Metrics Dock (`.hero-metrics`)**: Replaced raw text trust indicators with a frosted 3-column bento dock featuring semantic icon chips, tabular numerals, hairline dividers, Porcelain/Obsidian theme parity, and mobile row stacking across `home/`, `xivig.html`, `blog.html`, and `academy.html`.
- **Tighter Vertical Pacing & Full-Width Compact CTA**: Eliminated stacked `.hero-section` padding, tightened `.py-100` and `.landing-footer` vertical rhythm, and converted `#contact-cta` into a full-width horizontal compact banner (`.cta-banner-compact`).
- **Brand-Token Footer Submit Button & PWA Cache (`xivig-shell-v1.1.4`)**: Replaced the hardcoded gradient on `.landing-footer__submit-btn` with solid `var(--xv-brand)` / `var(--xv-brand-rgb)` tokens and bumped release/SW cache parity to `v1.1.4`.

### Previous in `v1.1.3` — Functional Audit, Starters & Ecosystem Hardening

- **Playwright Functional Audit Suite (`src/tasks/e2e/functional-audit.spec.js`)**: End-to-end verification across CRUD reload persistence, form validation, Demo vs Live REST authentication, RBAC route guards, mobile `390x844` drawer/dropdown flows, keyboard accessibility (`Ctrl+K`, `Escape`, focus restore), and `file://` execution.
- **UI & Security Fixes**: Fixed File Manager SweetAlert2 lazy-load prompts (`NotificationService.prompt`), blocked restricted routes from Sidebar `PINNED`/`RECENT` quick links, fixed Porcelain mobile sidebar top opacity & `.sidebar__close`, and resolved the `home/docs.html` filter hydration race.
- **Starter Ecosystem, REST/Laravel Adapters & Guided Docs**: Shipped 3 runnable Vite starters (`minimal-admin`, `rest-api-admin`, `brand-landing`), `npm run starter:create`, `createResourceAdapter`, Laravel API stubs, guided learning tracks, `EXTENSION_SDK.md`, `STARTER_PROJECTS.md`, `REAL_EXAMPLES.md`, and `MIGRATION_GUIDE.md`.
- **Clean-Checkout CI & PWA Cache (`xivig-shell-v1.1.3`)**: Hardened clean-checkout unit tests and bumped release/SW cache parity to `v1.1.3`.

### Previous in `v1.1.2` — Brand Site, Dashboards & Rounded UI

- **Dedicated Multi-Page Brand Website (`src/home/` → `home/`)**: Launched an 8-page brand site (`Features`, `About`, `Pricing`, `Contact`, `Docs`, `Learning Paths`, `Instructors`) with shared glass-navbar grammar, zero-FOUC navigation, bold brand wordmark, and centered fit-to-max-text button clusters (`.xv-btn-fit-row` / `.xv-btn-fit-stack`).
- **Course Admin, Instructor CRUD & Editorial Suites**: Delivered complete Course Admin backend + Instructor CRUD, Academy public catalog/learning paths/instructors pages, and expanded multi-article Blog/Journal + learner dashboard sidebars.
- **Full Projects Management Dashboard (`project-*.html`)**: End-to-end interactive CRUD, milestones, timeline, and live chart/budget reports across all 6 project views.
- **Repo-Wide Rounded Hover & Selected Design Grammar**: Standardized rounded pill and card hover/active/selected states across Mail (`mail-nav__link` pills + `.mail-table` rounded rows), Sidebar, Store Settings, Chat, Notifications, File Manager, List Groups, Dropdowns, Tabs, Search Results, and Tables.
- **Upgraded Release Cache & Verification (`xivig-shell-v1.1.2`)**: Rebuilt and verified full CI quality gates, reproducibility hashes, license/security scans, and Playwright E2E across all 145+ source views.

<!-- PAGE_INVENTORY:START -->
- **Automated Quality, A11y & Inventory Matrix**: Verified `145/145` compiled HTML views across `19` domains (`page-inventory.json`), Playwright E2E/responsive/WCAG/visual-regression/standalone gates (`npm run test:e2e`), unit & license checks (`npm test`, `npm run audit:license`), and GitHub Actions CI/CD (`.github/workflows/deploy.yml`, `.github/workflows/security.yml`).
<!-- PAGE_INVENTORY:END -->

<details>
<summary>Previous Releases: v1.1.1, v1.1.0, v1.0.2 & v1.0.1 Summary</summary>

- **v1.1.1 (Continuous Release Hardening)**: Unified `npm run ci` gate, Extension permission scopes (`ExtensionRegistry`), PWA stale-cache recovery (`xivig-shell-v1.1.1`), real Laravel Blade check, and full E2E feed/builder verification.

- **v1.1.0 (Production Quality & Enterprise Hardening)**: Full-binary reproducibility (`4,342` artifacts + `exports/reproducibility-manifest.json`), `audit:dist` bundle security scanner, `THIRD_PARTY_NOTICES.md`, CodeQL + SPDX SBOM provenance, and unified footer/error branding.

- **v1.0.2 (Unified Design System, Playground & Builders)**: Standardized Indigo/Slate tokens across `25` reusable components, interactive `component-playground.html`, visual `form-builder.html` & `report-builder.html`, PWA, `en`/`es`/`fr`/`ar` localization, and redesigned `standalone-dashboards/index.html`.
- **v1.0.1 (DOM-First Zero-JSON Navigation)**: Removed `sidebar-config.json` in favor of `parseSidebarDom`, added Read Mail (`read.html`), and linked all `7` standalone dashboards directly.
- **Zero-Preloader & Blazing First Paint**: Removed preloader overlays completely, enabled synchronous zero-splash head hydration (`xv-no-transitions`), split offline `*.classic.js` bundles, slimmed `auth.scss` / `home.scss`, and pruned unused dependencies.
- **Unified Mail Suite Grammar (`inbox.html`, `compose.html`, `read.html`)**: Standardized shared `mail-sidebar` navigation, card headers/footers, live store counts, and Porcelain/Obsidian dark tokens across all three mail views.
- **Upgraded Elite Documentation & Hardening**: Rebuilt `documentation.html` and eliminated dynamic XSS & dependency vulnerabilities.

</details>

---

## 📚 Live Portals & Documentation

| Surface | Live GitHub Pages URL | Source / Output |
| :--- | :--- | :--- |
| **Admin App Showcase (`index.html`)** | [https://xivig.github.io/](https://xivig.github.io/) | `src/` → `dist/` |
| **Multi-Page Brand Website (`home/`)** | [https://xivig.github.io/home/](https://xivig.github.io/home/) | `src/home/` → `dist/home/` & `home/` |
| **XIVIG Academy (`academy.html`)** | [https://xivig.github.io/academy.html](https://xivig.github.io/academy.html) | `src/pages/learning/academy.html` → `dist/academy.html` |
| **XIVIG Journal (`blog.html`)** | [https://xivig.github.io/blog.html](https://xivig.github.io/blog.html) | `src/pages/content/blog.html` → `dist/blog.html` |
| **Documentation Portal** | [https://xivig.github.io/documentation/](https://xivig.github.io/documentation/) | `docs/` → `dist/documentation/` |
| **Laravel Blog CMS (`laravel-blog-cms/`)** | `http://127.0.0.1:8000/` & `/admin` | Full Laravel 13 Blog CMS (front + back) |
| **Component Playground** | [https://xivig.github.io/component-playground.html](https://xivig.github.io/component-playground.html) | `src/pages/ui-elements/component-playground.html` |
| **Standalone Dashboards Hub (7 Apps)** | [https://xivig.github.io/standalone-dashboards/](https://xivig.github.io/standalone-dashboards/) | `standalone-dashboards/` → `dist/standalone-dashboards/` |

All Markdown guides live directly under `docs/guides/` (`docs/index.html` renders both `docs/guides/*.md` and root `README.md`). Running `npm run build` refreshes `docs/` indexes (`guides-data.js`, `guides-index.json`, `sitemap.xml`), builds the Admin App into `dist/`, mirrors `docs/` into `dist/documentation/`, and mirrors all 7 standalone apps into `dist/standalone-dashboards/`. Preview locally with:

```bash
npm run build
npm run docs:preview
```

---

### 🌱 Starter Projects, Real Examples & Migration Guides

Start lean with `starters/` instead of copying 145+ demo pages, or read [Starter Projects](./docs/guides/STARTER_PROJECTS.md), [Real Examples](./docs/guides/REAL_EXAMPLES.md), and [Migration Guides](./docs/guides/MIGRATION_GUIDE.md):

- `minimal-admin` — Minimal Vite 8 + Bootstrap 5.3 + Porcelain/Obsidian admin shell
- `rest-api-admin` — Full-stack starter with Node 22 REST server (`server.mjs`), Vite `/api` proxy, live auth, and retry CRUD table
- `brand-landing` — Multi-page Vite 8 + Handlebars brand & docs starter

```bash
npm run starter:create -- --list
npm run starter:create -- --template=rest-api-admin --dir=../my-api-admin
```

---

## ✨ Key Features

-   **Clean `src/` + `docs/` Root Architecture**: All application source code, assets, and build/test tasks live cleanly inside `src/`, rendered documentation + GitHub Pages live in `docs/`, compiled Admin App assets live in `dist/`, and Laravel scaffolds generate into `laravel-generated/`.
-   **Modern Zero-Gulp Pipeline**: Pure Vite 8 bundling + native Node/Sharp task modules organized cleanly under `src/tasks/`.
-   **Elite Aesthetics**: Porcelain Light & Obsidian Dark visual systems unified through **XIVIG Studio** (`admin-settings.html` + offcanvas configurator) with versioned schema preferences.
-   **Elite Analytics v1 & v2**: Separated Executive Overview (`index.html`) and Advanced Analytics (`dashboard-v2.html`) backed by external JSON feeds, widget rearrangement, date filtering, and exports.
-   **Modular SCSS (7-1 Pattern)**: Token-driven styling using Dart Sass `@use` / `@forward`.
-   **Flattened & Double-Click Ready `dist/`**: All compiled Admin App HTML pages live flat under `dist/` (`dist/*.html`) and render both over HTTP(S) and locally via double-click (`file://`).
-   **Automated Laravel Scaffold (`laravel-generated/`)**: Generate complete Laravel Blade layouts, partials, categorized views, `XivigPageController`, `routes/web.php`, config maps, and public assets directly from `dist/`.
-   **Accessibility & Quality Gate**: Automated unit tests (`npm test`), broken link/asset gate (`npm run lint:links`), and headless Edge responsive + `file://` verification (`npm run test:browser`).

---

## 📂 Project Structure

```text
xivig.github.io/
├── src/                        # Single source directory containing all authored files
│   ├── index.html              # Dashboard v1 entry view
│   ├── home/                   # 8-page brand website templates (index, features, about, pricing, contact, docs, learning-paths, instructors)
│   ├── assets/
│   │   ├── images/             # Source images and UI graphics
│   │   ├── js/                 # Entry scripts (`main.js`, `auth.js`, `home.js`) & modules (`apps/`, `components/`, `core/`, `pages/`)
│   │   └── scss/               # Modular 7-1 Sass architecture
│   ├── pages/                  # Source HTML views grouped by domain
│   ├── partials/               # Handlebars layouts, header, sidebar, footer
│   ├── public/                 # Static runtime JSON feeds (`data/`) & images (`images/`)
│   └── tasks/                  # Organized Vite/Node automation modules
│       ├── build/              # index.js (-> dist/, docs/ & home/), optimize-images.js, replace-links.js
│       ├── home/               # generate.js (dist/home/ -> standalone home/)
│       ├── laravel/            # generate.js (dist/ -> laravel-generated/), export-assets.js
│       ├── standalone/         # generate.js (dist/ -> standalone-dashboards/)
│       ├── starter/            # create.js (scaffolds starters/)
│       ├── e2e/                # Playwright E2E suites (ci-quality-gates, functional-audit, production-readiness)
│       ├── verify/             # check-links.js, browser-verify.js, check-reproducible.js, check-release-artifact.js, page-inventory.js
│       └── tests/              # Automated Node test suites (16 *.test.js suites)
├── dist/                       # Compiled Admin App distribution (HTTP & file://, input to laravel-generated/)
├── docs/                       # Canonical Documentation Portal (README + 24 Markdown guides rendered)
│   ├── index.html              # Interactive documentation portal & live Markdown reader
│   ├── guides/                 # Rendered README.md & all architecture guides
│   └── .nojekyll / sitemap.xml / robots.txt / guides-data.js / guides-index.json
├── laravel-blog-cms/           # Full-stack Laravel 13 Blog CMS implementing XIVIG front (/) & admin (/admin)
├── laravel-generated/          # Complete Laravel Blade/Controller/Routes scaffold (generated from `dist/`)
├── home/                       # Standalone portable 8-page Brand Website exported from src/home/
├── starters/                   # 3 runnable Vite 8 starter projects (minimal-admin, rest-api-admin, brand-landing)
├── CHANGELOG.md                # Keep a Changelog version history (v1.0.0–v1.2.0)
├── package.json
├── playwright.config.mjs       # Playwright CI & E2E browser configuration
└── vite.config.js              # Configured with root: src/ -> outDir: dist/
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: v22.0.0 or higher (enforced via `engines`, `.nvmrc`, `.node-version`; Node 22 LTS used in CI)
- **npm**: v10.0.0 or higher

### 2. Installation
```bash
git clone https://github.com/xivig/xivig.github.io.git
cd xivig.github.io
npm install
```

### 3. Development
Start Vite 8 HMR dev server serving from `src/` with automatic flat URL resolution:
```bash
npm run dev
```
Navigate to `http://localhost:3000`. Any flat route (e.g. `http://localhost:3000/calendar.html`) resolves seamlessly.

### 4. Production Build (`dist/` & `docs/`)
Compile optimized ES2022 chunks, classic `file://` IIFE fallback bundles, WebP images, flat HTML views, static JSON bundles, and sitemap into `dist/`, while updating `docs/` indexes (`guides-data.js`, `guides-index.json`) and mirroring documentation into `dist/documentation/`:
```bash
npm run build
```
Any built `dist/*.html` page or `docs/index.html` file can be previewed via `npm run preview` / `npm run docs:preview` or opened by double-clicking directly in your browser.

---

## 🐘 Laravel Generator (`laravel-generated/` from `dist/`)

Generate the compiled `dist/` distribution first and then generate the complete, ready-to-integrate Laravel scaffold from `dist/` into `laravel-generated/`:

```bash
npm run build            # Generates dist/ & docs/
npm run laravel:generate # Generates laravel-generated/ from dist/
# or run both in one step:
npm run build:all
```

Generated output includes:
- `laravel-generated/resources/views/layouts/` (`admin.blade.php`, `auth.blade.php`, `home.blade.php`)
- `laravel-generated/resources/views/partials/` (`header`, `sidebar`, `right-sidebar`, `footer`)
- `laravel-generated/resources/views/pages/` (categorized `.blade.php` views generated from `dist/`, with Blade-safe syntax and `asset()` / `url()` helpers)
- `laravel-generated/app/Http/Controllers/XivigPageController.php` & `config/xivig_views.php`
- `laravel-generated/routes/web.php` (named routes `xivig.*`, 301 legacy redirect, `.html` compatibility bridge, and 404 fallback)
- `laravel-generated/public/` (`assets/`, `images/`, and Laravel-routed JSON data feeds under `data/`)

*(Note: `laravel-generated/` is generated on demand and ignored in `.gitignore` so the committed repository keeps strictly `src/` and `docs/` at top level.)*

---

## 🧩 7 Standalone Dashboard Packages (`standalone-dashboards/` from `dist/`)

Generate 7 independent, self-contained dashboard applications (with scoped sidebars, isolated storage namespaces, `file://` fallback bundles, `.nojekyll`, `package.json`, and zero broken links) directly from `dist/`:

```bash
npm run build
npm run standalone:generate # or: npm run dashboards:generate
```

Generated standalone inventory:

<!-- STANDALONE_INVENTORY:START -->
Auto-generated from `standalone-dashboards/manifest.json` (**7 modules · 568 compiled views**):

| # | Application | Directory | Brand Title | Views | Scope Summary |
| :-: | :--- | :--- | :--- | :-: | :--- |
| 01 | **General Dashboard** | `standalone-dashboards/01-general-dashboard/` | `XIVIG General` | `68` | Executive overview, calendar, Kanban, tasks, inbox, chat, and file manager. |
| 02 | **E-Commerce Dashboard** | `standalone-dashboards/02-ecommerce-dashboard/` | `XIVIG Commerce` | `80` | Store analytics, catalog CRUD, order fulfillment, cart, checkout, customer directory, and invoices. |
| 03 | **Blog CMS Dashboard** | `standalone-dashboards/03-blog-dashboard/` | `XIVIG Blog CMS` | `89` | Editorial CMS, rich-text studio, Quill editor, media vault, authors directory, newsletter, and analytics. |
| 04 | **Course LMS Dashboard** | `standalone-dashboards/04-course-dashboard/` | `XIVIG Academy` | `86` | Learning management hub, course player, curriculum studio, cohorts calendar, assignments, and billing. |
| 05 | **Projects Dashboard** | `standalone-dashboards/05-projects-dashboard/` | `XIVIG Projects` | `84` | Project milestones, Kanban boards, sprint tasks, file deliverables, team chat, and client billing. |
| 06 | **Pipeline & Deployments** | `standalone-dashboards/06-pipeline-dashboard/` | `XIVIG Pipeline` | `86` | CI/CD deployment runs, live build logs, release history, rollbacks, artifacts, and system telemetry. |
| 07 | **Analytics Dashboard** | `standalone-dashboards/07-analytics-dashboard/` | `XIVIG Analytics` | `75` | Segmentation analytics, product funnel telemetry, system metrics, 5 visualization engines, and exported reports. |

- `standalone-dashboards/index.html` — Elite Suite Launcher for all 7 modules (568 total compiled views, mirrored to `dist/standalone-dashboards/`).
<!-- STANDALONE_INVENTORY:END -->

---

## 📚 Technical Documentation

### Design System & Component Reference
- **[Unified Design System Guide](./docs/guides/DESIGN_SYSTEM.md)**: Visual tokens, 25 documented components, Playground, Form/Report Builders, PWA, i18n, and Extension Registry.
- **[API Reference](./docs/guides/API_REFERENCE.md)**: Runtime globals, `apiClient`, `auth-demo`, `security.js`, `i18n.js`, `XivigExtensions`, and Studio Schema v3.
- **[Component API Reference](./docs/guides/COMPONENT_API.md)**: `window.XivigUI` (`toast`, `initMultiSelect`, `mountPagination`, `renderAvatarHtml`, skeletons, empty/error helpers) & 25-component contracts.
- **[Browser Compatibility Matrix](./docs/guides/BROWSER_COMPATIBILITY.md)**: Desktop/mobile engines, breakpoint matrix (`320px`–`1920px`), `file://` dual-mode support, and WCAG/Web Vitals targets.
- **[Accessibility Verification Guide](./docs/guides/ACCESSIBILITY_VERIFICATION.md)**: WCAG 2.2 AA pure-keyboard matrix, focus trapping, ARIA live announcements, and screen-reader audit checklist.
- **[Changelog (Keep a Changelog)](./CHANGELOG.md)**: Root chronological change log (`[1.2.0]` down to `[1.0.0]`).
- **[Release History & Version Notes](./docs/guides/RELEASES.md)**: Structured release matrix (`v1.2.0` through `v1.0.0`) synced with the interactive documentation portal selector.
- **[v1.2.0 Production Readiness Milestone](./docs/guides/MILESTONE_V1_2_0.md)**: 7-gate stabilization policy (clean-install, CRUD persistence, REST + Laravel PHP validation, security/RBAC, 10-viewport WCAG/responsive checks, starter builds, and release artifact verification).
- **[Troubleshooting FAQ](./docs/guides/TROUBLESHOOTING.md)**: Node 22 requirements, `build` vs `build:vite`, Vite dev router status codes, offline `file://`, and GitHub Pages checks.

### Build & Automation
- **[Build System Guide](./docs/guides/BUILD_SYSTEM_GUIDE.md)**: Vite 8 bundling, image optimization, and `dist/` + `docs/` export.
- **[Utility Scripts](./docs/guides/UTILITY_SCRIPTS.md)**: Reference for scripts under `src/tasks/`.
- **[Root Directory Map](./docs/guides/ROOT_DIRECTORY.md)**: Project folder layout and conventions.

### Frontend Architecture & Laravel
- **[Template Creation Guide](./docs/guides/TEMPLATE_CREATION.md)**
- **[HTML Structure Guide](./docs/guides/HTML_STRUCTURE.md)**
- **[SCSS Architecture](./docs/guides/SCSS_ARCHITECTURE.md)**
- **[JS Architecture](./docs/guides/JS_ARCHITECTURE.md)**
- **[Laravel Implementation Guide](./docs/guides/LARAVEL_IMPLEMENTATION.md)**
- **[Laravel Template Process](./docs/guides/LARAVEL_TEMPLATE_CREATION.md)**

### Agent & Migration Notes
- **[Workspace Reference](./docs/guides/GEMINI.md)**
- **[Zero-Gulp Migration History](./docs/guides/GULP_WORKFLOW_GUIDE.md)**

---

## 📦 Build & Quality Commands

| Command | Action |
| :--- | :--- |
| `npm run dev` | Starts Vite 8 dev server (`root: src/`) with HMR and flat route resolution |
| `npm run build` | Supported production build: compiles ES2022 + classic `file://` bundles, WebP images, flat HTML into `dist/` & `docs/` |
| `npm run build:vite` | Diagnostic raw Vite bundle compile check only (unflattened output; use `npm run build` for production deployment) |
| `npm run ci` | Full verification suite: `build` + `audit:dist` + `test` + `verify:laravel` + `lint:links` + `audit:security` + `audit:license` + `verify:reproducible` + `verify:release-artifact` + `test:e2e` + `test:browser` |
| `npm run build:all` | Builds `dist/` + `docs/` and then generates `laravel-generated/` from `dist/` |
| `npm run build:analyze` | Same as `npm run build` plus raw/gzip bundle telemetry table |
| `npm run laravel:generate` | Generates full Laravel Blade/Controller/Routes scaffold into `laravel-generated/` from `dist/` |
| `npm run standalone:generate` | Generates 7 self-contained standalone dashboard packages inside `standalone-dashboards/` from `dist/` |
| `npm run build:laravel` | Exports categorized assets into `laravel-generated/public/` |
| `npm run images` | Runs standalone Sharp image synchronization & WebP conversion into `dist/assets/` |
| `npm test` | Runs automated unit, security, architecture, and Laravel generator tests |
| `npm run test:e2e` | Runs Playwright E2E acceptance, theme persistence, accessibility & visual checks |
| `npm run test:browser` | Runs headless Edge HTTP & `file://` verification + full source page inventory sweep |
| `npm run inventory` | Audits & exports `page-inventory.json` mapping all `src/` pages to `dist/` |
| `npm run audit:dist` | Scans compiled `dist/` & `docs/` bundles for secrets, `javascript:` URIs & unallowlisted scripts |
| `npm run audit:license` | Validates `GPL-3.0-only` parity, SPDX dependency tree, asset packs & `THIRD_PARTY_NOTICES.md` |
| `npm run verify:reproducible` | Runs two consecutive clean builds under `SOURCE_DATE_EPOCH` & compares SHA-256 across all binaries |
| `npm run verify:clean` | Audits `package.json`/`package-lock.json` parity, Node/npm engines, and executes a clean scratch build |
| `npm run verify:laravel` | Runs `php -l` syntax, `config/xivig_views.php` execution, Blade balance, and `public/` asset checks on `laravel-generated/` |
| `npm run verify:starters` | Independently scaffolds, `npm install`s, and `npm run build`s all 3 templates under `starters/` |
| `npm run verify:release-artifact` | Validates `dist/` manifest/inventory parity, SHA-256 digests, and archive integrity |
| `npm run verify:production-readiness` | Executes all 7 Production Readiness release gates end-to-end |
| `npm run audit:security` | Checks dependency tree against `npm audit --audit-level=high` |
| `npm run lint:links` | Validates internal links, assets, `img[alt]`, and `target="_blank"` security across `dist/` & `docs/` |
| `npm run preview` | Locally previews the compiled `dist/` Admin App build |

---

## 📄 License

Distributed under the GNU General Public License v3.0 (`GPL-3.0-only`). See [LICENSE](./LICENSE) and [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for full attribution (`npm run audit:license`; `@fancyapps/ui`, `apexcharts`, and `highcharts` retain their respective upstream commercial/non-commercial license terms).

---
*Built with ❤️ by [XIVIG](https://github.com/xivig)*
