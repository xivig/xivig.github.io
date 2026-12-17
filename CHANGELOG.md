# Changelog

All notable changes to **XIVIG Admin Panel** (`xivig-admin-panel`) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html). See also [docs/guides/RELEASES.md](./docs/guides/RELEASES.md) for the interactive documentation portal release matrix.

## [1.2.0] - 2026-12-17

### Added
- **Full-Stack Laravel 13 Blog CMS (`laravel-blog-cms/`)**: Integrated modular front (`/`) and back (`/admin`) Laravel Blog CMS combining XIVIG design tokens with Blog, Category/Tag, Comment moderation, Media & Gallery management, Menu Builder, PageBuilder, Newsletter, Monetization, SEO (dynamic `sitemap.xml`, RSS, `robots.txt`, redirects), RBAC permission matrix, 2FA/Passkeys, Sanctum API, and standalone dashboard showcase routes.
- **Unified Single-Shell Page Container (`.landing-content__shell`)**: Unified header navigation (`#mainNav.glass-nav--merged`), body content (`.landing-body__inner`), and footer (`.landing-footer`) inside a single rounded white card container (with dark Obsidian parity) across `home/`, showcase/blog/academy pages, and Laravel frontend Blade views.
- **Solid 3-Tier Bento Footer**: Replaced the legacy footer with a 3-tier solid-palette bento footer (newsletter signup + mini CSS tokens window + CTA/navigation grid + utility/social bottom bar) without gradients or right arrows.
- **Interactive Contributor & Elite Section Cards (`.elite-section-card` / `.elite-author-card`)**: Upgraded *Meet the XIVIG Contributors*, hero overview pillars, testimonials, and leadership cards with interactive filtering, live reading-time/article counters, keyboard accessibility, active status pills, and smooth hover transitions.

### Changed
- **Centered Animated Hamburger & Mobile Navigation Drawer**: Added animated `.xv-hamburger-btn` / `.xv-hamburger` toggle and centered collapsed mobile drawer navigation links, Academy dropdowns, and bottom theme/CTA actions across `src/partials/home-header.html` and `laravel-blog-cms/resources/views/layouts/frontend.blade.php`.
- **Dark Mode Home Contrast Overrides**: Added `[data-bs-theme="dark"] body.home-layout` adaptive `color-mix()` contrast and subtle-pill fixes across `.text-primary`, `.text-gradient`, `.btn-outline-primary`, `.bg-*.bg-opacity-10`, `.floating-badge`, `.academy-course-card__meta`, and `.journal-meta`.
- **Release & PWA Cache Parity**: Bumped package version, service worker shell cache (`xivig-shell-v1.2.0`), standalone suite fallbacks, documentation version switcher, and `THIRD_PARTY_NOTICES.md` to `v1.2.0`.

## [1.1.4] - 2026-12-15

### Added
- **Glassmorphic Hero Metrics Dock (`.hero-metrics`)**: Replaced raw text trust indicators with a frosted 3-column bento dock featuring semantic icon chips, tabular numerals, hairline dividers, Porcelain/Obsidian theme parity, and mobile row stacking across `home/index.html`, `home/learning-paths.html`, `home/instructors.html`, `xivig.html`, `blog.html`, and `academy.html`.
- **Full-Width Compact CTA Banner (`.cta-banner-compact`)**: Redesigned `#contact-cta` on `home/index.html`, `xivig.html`, and `home/about.html` into a full-width horizontal banner inside `.container`.
- **Root `CHANGELOG.md`**: Added standardized Keep a Changelog release history synced with `docs/guides/RELEASES.md`.

### Changed
- **Tighter Vertical Rhythm**: Removed stacked inner hero padding (`py-4 py-lg-5`, `min-vh-75 py-5`, `pb-5`) and tightened `.hero-section`, `.py-100`, and `.landing-footer` vertical spacing across the brand site, showcase, blog, and academy pages.
- **Brand-Token Footer Submit CTA**: Replaced the hardcoded gradient on `.landing-footer__submit-btn` (`Join Digest ->`) with solid `var(--xv-brand)` and `var(--xv-brand-rgb)` tokens so custom accent themes render cleanly.
- **Release & PWA Cache Parity**: Bumped package version, service worker shell cache (`xivig-shell-v1.1.4`), standalone suite fallbacks, documentation version switcher, and `THIRD_PARTY_NOTICES.md` to `v1.1.4`.

## [1.1.3] - 2026-12-15

### Added
- **7-Area Playwright Functional Audit (`src/tasks/e2e/functional-audit.spec.js`)**: End-to-end verification across CRUD reload persistence, live validation, Demo vs Live REST auth with `starters/rest-api-admin/server.mjs`, RBAC route guards, mobile `390x844` drawer/dropdown geometry, keyboard accessibility (`Ctrl+K`, `Escape`, focus restore), and `file://` execution.
- **Starter Projects & Adapters**: Shipped 3 standalone Vite starters (`minimal-admin`, `rest-api-admin`, `brand-landing`), `npm run starter:create`, `createResourceAdapter`, Laravel API stub generation, guided doc tracks, `EXTENSION_SDK.md`, `STARTER_PROJECTS.md`, `REAL_EXAMPLES.md`, and `MIGRATION_GUIDE.md`.

### Fixed
- **UI & Security Hardening**: Fixed File Manager SweetAlert2 lazy-load prompts (`NotificationService.prompt`), filtered restricted RBAC routes out of Sidebar `PINNED`/`RECENT` quick links, layered an opaque base under the Porcelain mobile sidebar, and eliminated the `home/docs.html` filter hydration race.
- **Clean-Checkout CI & PWA Cache**: Removed `.gitignore`d `laravel-generated/` pre-check coupling in unit tests, upgraded PWA cache to `xivig-shell-v1.1.3`, and aligned `GPL-3.0-only` attribution.

## [1.1.2] - 2026-12-14

### Added
- **Multi-Page Brand Website (`src/home/` -> `home/`)**: Launched dedicated 8-page brand site (`index.html`, `features.html`, `about.html`, `pricing.html`, `contact.html`, `docs.html`, `learning-paths.html`, `instructors.html`) with shared navbar/footer grammar, zero-FOUC navigation, and `.xv-btn-fit-row` / `.xv-btn-fit-stack` button groups.
- **Course Admin, Academy/Journal & Projects Suites**: Full Instructor CRUD, unified learner & journal sidebars, course studio draft preservation, expanded Blog/Journal & Academy portals, and 6 interactive Project Management views (`project-*.html`).

### Changed
- **Repo-Wide Rounded UI Design System**: Standardized pill and rounded card hover/selected states across Mail, Sidebar, Store Settings, Chat, Notifications, File Manager, List Groups, Dropdowns, Tabs, and Data Tables, and bumped PWA shell cache to `xivig-shell-v1.1.2`.

## [1.1.1] - 2026-12-12

### Added
- **CI/CD Parity & Full Coverage**: Unified `.github/workflows/deploy.yml` around `npm run ci` and `npm run verify:reproducible`, added external feed error/recovery Playwright tests, Theme Studio v3 migration/security validation, 25-component Playground coverage, Form & Report Builder E2E checks, and live Laravel Blade verification.
- **Extension Scopes & PWA Cache Recovery**: Enforced declarative `ExtensionRegistry` capability scopes and upgraded `src/public/sw.js` (`xivig-shell-v1.1.1`) with `SKIP_WAITING`, `PURGE_STALE_CACHES`, and `window.XivigPWA`.

## [1.1.0] - 2026-12-12

### Added
- **Full-Binary Reproducibility & Security Hardening**: Added SHA-256 deterministic build verification (`verify:reproducible`), compiled bundle security scanner (`audit:dist`), `THIRD_PARTY_NOTICES.md`, CodeQL SAST, Dependency Review, SPDX SBOM provenance, and unified footer/error branding.

## [1.0.2] - 2026-12-12

### Added
- **Unified Design System, Playground & Builders**: Standardized Indigo & Slate tokens (`4px` spacing, `6px`/`10px`/`14px` radii, Porcelain Light & Obsidian Dark), 25 reusable components, interactive **Component Playground**, **Form Builder**, **Report Builder**, PWA shell, `en`/`es`/`fr`/`ar` localization, and `standalone-dashboards/` launcher.

## [1.0.1] - 2026-12-12

### Changed
- **DOM-First Navigation & Zero-Preloader First Paint**: Replaced `sidebar-config.json` with `parseSidebarDom`, removed preloader overlays, added split offline `*.classic.js` bundles, and unified Mail Suite templates.

## [1.0.0] - 2026-12-09

### Added
- **Initial Release**: Bootstrap 5.3 + Vite 8 + Dart Sass 7-1 + Handlebars enterprise admin template baseline.

[1.2.0]: https://github.com/xivig/xivig.github.io/compare/v1.1.4...v1.2.0
[1.1.4]: https://github.com/xivig/xivig.github.io/compare/v1.1.3...v1.1.4
[1.1.3]: https://github.com/xivig/xivig.github.io/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/xivig/xivig.github.io/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/xivig/xivig.github.io/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/xivig/xivig.github.io/compare/v1.0.2...v1.1.0
[1.0.2]: https://github.com/xivig/xivig.github.io/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/xivig/xivig.github.io/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/xivig/xivig.github.io/releases/tag/v1.0.0
