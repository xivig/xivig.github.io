# XIVIG WCAG 2.2 AA Keyboard & Screen-Reader Verification Guide

This checklist documents both **automated** (`npm run test:e2e`, `npm run test:browser`) and **manual** keyboard and assistive-technology verification steps required before releasing XIVIG updates.

---

## 1. Automated Baseline Gates

Run the complete CI gate locally or via GitHub Actions:

```bash
npm run ci
```

This verifies across Light & Dark themes (`320px`–`1440px` viewports):
- Valid `<html lang>`, `<title>`, single `<main>` landmark, and zero missing `<img alt>` attributes across all compiled routes in the current page inventory.
- Label association on every visible `<button>`, `<a>`, `<input>`, `<select>`, and `<textarea>`.
- Minimum `>= 4.5:1` computed text contrast in both **Porcelain Light** and **Obsidian Dark**.
- Reduced-motion preference parity (`prefers-reduced-motion: reduce` collapses CSS transitions to `<= 2ms`).
- Companion accessible data tables (`<table class="..."><caption class="visually-hidden">`) and `role="region"` / `aria-label` attributes on rendered charts.

---

## 2. Manual Pure-Keyboard Verification Matrix

Verify every interactive workflow using **only the keyboard** (no mouse/pointer input):

| Flow | Keys to Test | Expected Behavior |
| :--- | :--- | :--- |
| **Skip Navigation** | `Tab` on initial load -> `Enter` | Focus lands on `.skip-link` (`Skip to content`) and jumps directly to `#main-content` (`tabindex="-1"`). |
| **Command Palette** | `Ctrl+K` (or `⌘K`), `ArrowDown`/`ArrowUp`, `Enter`, `Escape` | Opens modal/palette, moves highlight across filtered routes, navigates on `Enter`, restores prior focus on `Escape`. |
| **Sidebar Navigation** | `Tab`, `ArrowDown`, `ArrowUp`, `Home`, `End`, `Enter` | Expands submenu accordions (`aria-expanded`), steps cleanly through visible links (`setupKeyboardNavigation()`), and keeps `:focus-visible` outlines unobstructed. |
| **Header Search & Theme Toggle** | `Tab`, `Enter` / `Space` | Opens search results dropdown with keyboard item selection; theme toggle updates `data-bs-theme` and announces change cleanly. |
| **Modals & Xivig Studio Drawer** | `Enter`/`Space` on trigger, `Tab` inside dialog, `Escape` | Focus moves automatically inside the open dialog (`aria-modal="true"`), stays contained while open, and returns cleanly to the exact triggering button on `Escape` (`setupModalFocusManagement()`). |
| **Custom `[role="button"]` Controls** | `Tab`, `Enter`, `Space` | Triggers click action without page scroll (`e.preventDefault()` on Space). |
| **Form Builder & Form Validation** | `Tab`, submit empty required form | Native/custom feedback displays visually AND associates `aria-invalid="true"` + `aria-describedby` to `.invalid-feedback`, plus assertive screen-reader announcement. |
| **Component Playground & Report Builder** | `Tab`, `ArrowLeft`/`ArrowRight` on tabs, `Enter` | Switches all `25` component previews, property controls, code tabs (`HTML`/`CSS`/`JS`), framework tabs, and dataset/chart controls without focus loss. |
| **RTL Layout (`ar`)** | Switch Xivig Studio Language -> `العربية (AR • RTL)`, `Tab` | `html[dir="rtl"]` and `html[lang="ar"]` activate automatically; logical margin/padding mirrors cleanly without horizontal overflow (`scrollWidth <= innerWidth`). |

---

## 3. Screen-Reader Announcement Audit (NVDA / VoiceOver / JAWS)

When testing with **NVDA** (Windows + Edge/Chrome), **VoiceOver** (macOS + Safari), or **JAWS**:

1. **Polite Live Region (`#xv-a11y-announcer`, `aria-live="polite"`)**:
   - Confirm switching themes in Xivig Studio, changing locale (`i18n.setLocale`), updating Report Builder filters, copying code snippets, or toggling Extensions in `admin-settings.html` announces a concise status confirmation without interrupting active speech.
2. **Assertive Validation Alerts (`#xv-a11y-assertive`, `role="alert" aria-live="assertive"`)**:
   - Submit an incomplete form on `form-validation.html`, `form-builder.html`, or `login.html` (`demo` mode) and confirm the screen reader announces `"Form contains validation errors. Please review highlighted fields."` immediately and reads the associated error message when focusing each invalid field (`aria-describedby`).
3. **Charts & Data Tables**:
   - Navigate with Rotor / Elements List (`H` for headings, `T` for tables, `D` for landmarks) on `index.html`, `dashboard-v2.html`, and `apexcharts.html`: verify each chart exposes a descriptive `role="region"` label AND a structured accessible data table fallback (`<caption class="visually-hidden">`).
4. **Pagination & Breadcrumbs**:
   - Verify active pagination links expose `aria-current="page"` inside `<nav aria-label="Pagination">` and active breadcrumbs expose `aria-current="page"`.
