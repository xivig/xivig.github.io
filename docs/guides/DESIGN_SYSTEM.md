# XIVIG Unified Design System & Component Architecture

The XIVIG visual language establishes one cohesive token and component system across all views, themes (Porcelain Light & Obsidian Dark), and standalone dashboards.

## Visual Language Foundations

| Design Area | Standard |
| :--- | :--- |
| **Typography** | `Inter` variable sans (`--xv-font-sans`) + `JetBrains Mono` (`--xv-font-mono`) |
| **Primary color** | Indigo scale `--xv-indigo-50`..`--xv-indigo-900` anchored at `#4059E8` |
| **Neutral colors** | Slate scale `--xv-slate-50`..`--xv-slate-950` (`#F6F8FC` light / `#0A0B0F` dark) |
| **Spacing** | **4px** base geometric scale (`--xv-space-1: 4px` to `--xv-space-12: 48px`) |
| **Radius** | Standardized **`6px`**, **`10px`**, and **`14px`** (`--xv-radius-sm/md/lg`) + `--xv-radius-pill` |
| **Shadows** | Four elevation levels (`--xv-shadow-xs`, `--xv-shadow-sm`, `--xv-shadow-md`, `--xv-shadow-lg`) |
| **Borders** | Low-contrast hairline borders (`--xv-border-subtle`, `--xv-border`, `--xv-border-strong`) |
| **Icons** | Bootstrap Icons sized consistently via `.xv-icon--xs/sm/md/lg/xl` |
| **Buttons** | Primary, Secondary, Outline, Ghost (`.btn-ghost`), Danger + loading/disabled states |
| **Cards** | Standard (`.xv-card`), Elevated (`.xv-card--elevated`), Interactive (`.xv-card--interactive`) |
| **Inputs** | Standardized focus ring, error (`.is-invalid`), valid (`.is-valid`), and disabled states |
| **Tables** | Uppercase `12px` headers, density-aware cell rhythm, and standardized pagination |
| **Modals** | Standardized `14px` modal radius, `sm`/`md`/`lg`/`xl` widths, and focus/Escape handling |

## 25 Documented Reusable Components

Explore live demos, variants, states, accessibility contracts, and HTML/JS snippets in `design-system.html` (`src/pages/ui-elements/design-system.html`), powered by `src/assets/js/components/ui-kit.js`, `src/assets/scss/components/_design-system.scss`, and Handlebars partials (`xv-empty-state.html`, `xv-error-state.html`, `xv-skeleton.html`):

1. Button system (`Primary`, `Secondary`, `Outline`, `Ghost`, `Danger`)
2. Input system (`Focus`, `Error`, `Valid`, `Disabled`)
3. Select and multiselect (`.xv-select`, `.xv-multiselect`)
4. Date and time pickers
5. Dropdown
6. Modal
7. Offcanvas
8. Toast notification (`XivigUI.toast`)
9. Alert
10. Badge
11. Avatar (`XivigUI.renderAvatarHtml`, status dots, initials fallback, group stack)
12. Tooltip
13. Popover
14. Accordion
15. Tabs
16. Breadcrumb
17. Pagination
18. Data table
19. File upload (`.xv-upload-zone`)
20. Image cropper
21. Rich-text editor
22. Chart wrapper (`.xv-chart-wrapper` with Data/Loading/Empty/Error states)
23. Loading skeleton (`{{> xv-skeleton}}`, `.xv-skeleton--*`)
24. Empty-state component (`{{> xv-empty-state}}`, `XivigUI.renderEmptyStateHtml`)
25. Error-state component (`{{> xv-error-state}}`, `XivigUI.renderErrorStateHtml`)

## Competitive Feature Modules (Section 7)

- **XIVIG Component Playground** (`component-playground.html`): Interactive developer workbench covering all 25 reusable components with live Variant/Size/State/Radius/Label controls, Light/Dark surface preview, WCAG notes, and copyable HTML/JS snippets.
- **Configurable Form Builder** (`form-builder.html`): Visual form composer with field palette, reordering, constraint inspector, live accessible validation, and HTML/JSON export.
- **Custom Report Builder** (`report-builder.html`): Interactive BI query builder combining metric, dimension, date preset, ApexCharts visualization, CSV export, and JSON config copy.
- **PWA Support** (`manifest.webmanifest`, `sw.js`): Installable standalone manifest and offline shell caching registered conditionally over HTTP/HTTPS.
- **Multi-Language Localization & Extension Architecture** (`i18n.js`, `extensions.js`): `en`/`es`/`fr`/`ar` runtime with automatic RTL mirroring and persisted plugin lifecycle hooks managed in Studio & `admin-settings.html`.
