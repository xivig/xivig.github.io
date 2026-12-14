# Contributing to XIVIG

Thank you for helping make **XIVIG** a cleaner, faster, more reliable modular enterprise admin UI platform.

---

## 1. Repository Rules (Important)

- **Author inside `src/`, `starters/`, and `docs/guides/` only.**
  - Do **not** hand-edit generated files in `dist/`, `home/`, `standalone-dashboards/`, or `laravel-generated/`. They are deterministically rebuilt by `npm run build` and `npm run laravel:generate`.
- **Keep page basenames unique** across `src/pages/` (compiled views flatten into `dist/*.html`).
- **Maintain WCAG 2.2 AA & Security standards:**
  - Never use `eval()`, `javascript:` URIs, or unescaped HTML interpolation (always use `escapeHtml` and `sanitizeUrl` from `src/assets/js/core/security.js`).
  - Preserve focus rings, keyboard navigation, and `img[alt]` attributes.
  - Keep third-party dependencies compatible with `GPL-3.0-only` (verified via `npm run audit:license`).

---

## 2. Local Development Setup

Requires **Node.js >= 22.0.0** and **npm >= 10.0.0**.

```bash
git clone https://github.com/xivig/xivig.github.io.git
cd xivig.github.io
npm install
npm run dev
```

---

## 3. Verification Checklist Before Opening a PR

Run these checks locally before submitting:

```bash
npm run build
npm test
npm run lint:links
npm run audit:dist
npm run audit:license
```

For UI, layout, or responsive changes, also run:

```bash
npm run test:e2e
```

---

## 4. What We Prioritize

1. **Stability & Quality:** Fixing layout, accessibility, or build edge cases on existing views.
2. **Backend & Ecosystem Integrations:** Strengthening `data-adapter.js`, Laravel Blade/API generators, and starter templates.
3. **Scoped Extensions & Theme Packages:** Following [EXTENSION_SDK.md](./docs/guides/EXTENSION_SDK.md) with least-privilege permissions.
4. **Documentation & Examples:** Concise guides, runnable examples, and migration notes.
