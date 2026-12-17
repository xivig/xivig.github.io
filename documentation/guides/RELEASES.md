# XIVIG Release History & Versioned Notes

Canonical changelog and build matrix across XIVIG releases. Select any release in the header switcher on `docs/index.html` (or append `?version=v1.1.0`) to inspect release-specific build pipelines, CI gates, and API notes.

---

## v1.2.0 — Laravel 13 Blog CMS, Single-Shell Layout & Interactive Cards (Current)

- **Full-Stack Laravel 13 Blog CMS (`laravel-blog-cms/`)**: Modular publishing frontend (`/`) and Admin Dashboard (`/admin`) with Blog, Categories, Tags, Comment moderation, Media/Galleries, Menu Builder, PageBuilder, Newsletter, Monetization, SEO (`sitemap.xml`, RSS, `robots.txt`), RBAC permissions, 2FA/Passkeys, Sanctum API, and standalone dashboard showcase routes.
- **Unified Single-Shell Bento Layout & 3-Tier Solid Footer**: Placed `#mainNav.glass-nav--merged`, `.landing-body__inner`, and `.landing-footer` inside `.landing-content__shell`, paired with a 3-tier solid-token bento footer (zero gradients, zero right arrows), animated centered `.xv-hamburger` mobile drawer, and adaptive dark-mode contrast overrides.
- **Interactive Contributors & Elite Section Cards (`.elite-section-card`)**: Upgraded *Meet the XIVIG Contributors* (live author archive filter + reading time pills), Home platform pillars, Testimonials, and About leadership cards with `v1.2.0` / `xivig-shell-v1.2.0` release parity.

---

## v1.1.4 — Brand & Landing Polish, Compact Rhythm & Theme Parity

- **Glassmorphic Hero Metrics Dock (`.hero-metrics`)**: Upgraded hero trust/metric strips across `home/index.html`, `home/learning-paths.html`, `home/instructors.html`, `xivig.html`, `blog.html`, and `academy.html` with frosted glass containers, semantic icon chips, tabular numerals, hairline dividers, Porcelain/Obsidian theme parity, and mobile stacked rows.
- **Compact Vertical Rhythm & Full-Width CTA Banner**: Removed stacked padding in `.hero-section`, tightened `.py-100` and `.landing-footer` vertical spacing, and converted `#contact-cta` into a full-width compact horizontal banner (`.cta-banner-compact`).
- **Solid Brand-Token Footer CTA & Release Cache Parity**: Replaced the hardcoded gradient on `.landing-footer__submit-btn` with solid `var(--xv-brand)` / `var(--xv-brand-rgb)` tokens and upgraded PWA shell cache to `xivig-shell-v1.1.4`.

---

## v1.1.3 — Functional Audit, Starters & Ecosystem Hardening

- **7-Area Playwright Functional Audit (`src/tasks/e2e/functional-audit.spec.js`)**: Verifies CRUD persistence across reload, live validation, Demo vs Live REST auth with `starters/rest-api-admin/server.mjs`, RBAC route guards, mobile `390x844` drawer/dropdown geometry, keyboard accessibility, and offline `file://` IIFE execution.
- **Interaction & UI Fixes**: Fixed File Manager SweetAlert2 lazy-load prompts (`NotificationService.prompt`), filtered restricted RBAC routes out of Sidebar `PINNED`/`RECENT` quick links, layered an opaque base under the Porcelain mobile sidebar, and eliminated the `home/docs.html` filter hydration race.
- **Starter Ecosystem & Backend Adapters**: Added 3 standalone Vite starters (`minimal-admin`, `rest-api-admin`, `brand-landing`), `npm run starter:create`, `createResourceAdapter`, Laravel API stub generation, `EXTENSION_SDK.md`, `STARTER_PROJECTS.md`, `REAL_EXAMPLES.md`, and `MIGRATION_GUIDE.md`.
- **Clean-Checkout CI & Cache Bump**: Removed `.gitignore`d `laravel-generated/` pre-check coupling in unit tests, upgraded PWA cache to `xivig-shell-v1.1.3`, and aligned `GPL-3.0-only` attribution.

---

## v1.1.2 — Brand Website, Full Dashboards & Rounded UI Design System

- **Multi-Page Brand Website (`src/home/` → `home/`)**: Dedicated 8-page brand site (`index.html`, `features.html`, `about.html`, `pricing.html`, `contact.html`, `docs.html`, `learning-paths.html`, `instructors.html`) with shared header/footer grammar, non-blocking smooth navigation, zero-FOUC dropdowns, and centered equal-width button groups (`.xv-btn-fit-row` / `.xv-btn-fit-stack`).
- **Course Admin & Public Academy/Journal Suite**: Full Instructor CRUD, unified learner & journal sidebars, course studio draft preservation, and rich multi-article Blog/Journal + Academy experiences.
- **Full Projects Dashboard (`project-*.html`)**: End-to-end CRUD and live interactive views across `project-list.html`, `project-details.html`, `project-add.html`, `project-edit.html`, `project-timeline.html`, and `project-reports.html`.
- **Repo-Wide Rounded Hover & Selection Geometry**: Converted Mail folder links, inbox rows, Admin sidebar links, Store Settings pills, Chat threads, Notifications, File Manager navs, Help menus, Dropdown items, List Groups, Tabs, and data tables from sharp rectangular states to unified pill/rounded card highlights in Light and Dark themes.
- **Release Infrastructure & Cache Bump**: Upgraded PWA shell cache (`xivig-shell-v1.1.2`) and verified full `npm run ci` + `verify:reproducible` gates.

---

## v1.1.1 — Continuous Release Hardening

- **CI/CD Workflow Parity (`.github/workflows/deploy.yml`)**: Unified deployment verification around `npm run ci` and `npm run verify:reproducible`, gating production GitHub Pages rollout cleanly behind every unit, link, security, license, E2E, browser matrix, and reproducibility check.
- **Dashboard Feed & Loading State Verification**: Playwright acceptance tests intercept external feeds (`dashboard-v1.json`, `dashboard-v2.json`), verifying explicit skeleton loading transitions, HTTP 500 error recovery (`Retry`), and empty-state reset flows.
- **Theme Studio v3 Migration & Import Security**: Verified automatic `xivig_studio_config_v2` / flat-key migrations alongside strict rejection of prototype-polluting, oversized (`>16KB`), malformed JSON, invalid hex/enum, and HTML/CSS injection payloads.
- **Full 25-Component Playground Coverage**: Verified interactive property editing, state switching, code export tabs (`HTML`/`CSS`/`JS`), framework examples, live CSS tokens, responsive widths, and keyboard testers across all `25` reusable components.
- **Form & Report Builder End-to-End Verification**: Automated form construction (`textarea`/`checkbox`), WCAG validation binding (`aria-invalid` + `.invalid-feedback`), multi-chart ApexCharts rendering (`bar`/`line`/`area`/`donut`), and live CSV download + JSON query export verification.
- **Extension Permission Boundaries & Isolation (`src/assets/js/core/extensions.js`)**: Enforced declarative capability scopes (`hooks:status`, `ui:shortcuts`, `a11y:announce`, `sw:cache`, `i18n:direction`), read-only frozen hook execution contexts, runtime permission revocation/granting, and error-contained `runHook()` execution.
- **PWA Stale-Cache Recovery (`src/public/sw.js`)**: Versioned shell cache (`xivig-shell-v1.1.1`), automatic scoped pruning of stale caches (`xivig-shell-*`), `SKIP_WAITING` / `PURGE_STALE_CACHES` message protocol, `window.XivigPWA` runtime API, and offline navigation fallback.
- **Localization & RTL Geometry (`src/assets/js/core/i18n.js`)**: Verified 100% key parity across `en`, `es`, `fr`, and Arabic (`ar` RTL) dictionaries plus zero horizontal overflow across RTL layouts.
- **Real Laravel Installation Verification**: Validated `laravel-generated/` output (`php -l`, `artisan route:list`, `artisan view:cache`, HTTP smoke tests) inside a live Laravel skeleton with Composer & PHP 8.3+.
- **Documentation Versioning & Accessibility Manual**: Release-specific version matrix + snapshots in `docs/index.html` and formal keyboard & screen-reader verification checklist in [`ACCESSIBILITY_VERIFICATION.md`](./ACCESSIBILITY_VERIFICATION.md).

---

## v1.1.0 — Production Quality & Enterprise Hardening

- **Full-Binary Reproducibility (`verify:reproducible`)**: Extended SHA-256 verification to all `4,342` binary & text artifacts across `dist/`, `docs/`, and `standalone-dashboards/`, emitting `exports/reproducibility-manifest.json`.
- **Compiled Bundle Security Scan (`audit:dist`)**: Scanned compiled artifacts for `javascript:` URI leaks, unpkg CDNs, and secret patterns.
- **Third-Party Attribution (`THIRD_PARTY_NOTICES.md`)**: Automated license verification (`GPL-3.0-only` parity, `132` npm dependencies, `5` bundled asset/icon packs, commercial notices for Highcharts/ApexCharts/Fancyapps).
- **Security & Provenance Workflows**: Added CodeQL SAST analysis, PR Dependency Review, SPDX SBOM attestation, GitHub secret scanning, and Dependabot alerts.
- **Footer & Error Page Branding Alignment**: Unified live footer copyright (`© 2026 XIVIG. Enterprise Admin Dashboard & UI Framework`) and `| XIVIG` page titles.

---

## v1.0.2 — Unified Design System, Playground & Builders

- Standardized Indigo & Slate tokens (`4px` spacing, `6px`/`10px`/`14px` radii, Porcelain Light & Obsidian Dark).
- Introduced `25` reusable components, interactive **Component Playground**, **Form Builder**, **Report Builder**, PWA manifest/SW shell, `en`/`es`/`fr`/`ar` localization, and `standalone-dashboards/` launcher (`559` compiled views across `7` isolated apps).
- Resolved `GPL-3.0-only` license metadata and removed legacy Gulp references.

---

## v1.0.1 — DOM-First Navigation & Zero-Preloader First Paint

- Removed `sidebar-config.json` in favor of synchronous DOM parsing (`parseSidebarDom`).
- Removed blocking preloader overlays completely and introduced split `*.classic.js` bundles for zero-server `file://` execution.
- Unified Mail suite (`inbox.html`, `compose.html`, `read.html`), added Read Mail sidebar entry, and linked all `7` standalone dashboards directly.

---

## v1.0.0 — Initial Baseline Release

- Initial Bootstrap 5, Sass 7-1, and Handlebars admin template release prior to the Vite 8 Zero-Gulp architecture and Unified Design System.
