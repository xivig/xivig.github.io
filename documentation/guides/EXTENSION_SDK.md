# Extension & Theme Package SDK

XIVIG separates **core platform code** (`src/assets/`) from **scoped extensions** and **portable theme packages** so teams can customize behavior and branding without forking core bundles.

---

## 1. Scoped Extension Model (`ExtensionRegistry`)

`src/assets/js/core/extensions.js` enforces an explicit least-privilege permission model. Every extension must declare the scopes it requires from `EXTENSION_PERMISSIONS`:

| Permission Scope | Capability Granted | Allowed Hooks |
| :--- | :--- | :--- |
| `hooks:status` | Read-only health diagnostics | `onStatusCheck` |
| `ui:shortcuts` | Keyboard shortcut binding | `onKeyDown` |
| `a11y:announce` | Screen-reader live region & route notices | `onRouteChange`, `onModalChange` |
| `sw:cache` | PWA Service Worker cache lifecycle inspection | `onCacheUpdate` |
| `i18n:direction` | Locale & LTR/RTL direction events | `onLocaleChange` |

### Registering an Extension

```javascript
import { XivigExtensions } from './core/extensions.js';

XivigExtensions.register({
  id: 'acme-quick-jump',
  name: 'Acme Quick Jump',
  version: '1.0.0',
  permissions: ['ui:shortcuts', 'a11y:announce'],
  hooks: {
    onKeyDown(ctx, event) {
      if (event.altKey && event.key.toLowerCase() === 'g') {
        ctx.announce('Navigating to Orders');
        window.location.href = 'ecommerce-orders.html';
      }
    },
  },
});
```

- Unknown permission scopes throw immediately (`Invalid or unknown extension permission scope`).
- Each extension runs inside an isolated hook context with error containment and policy revocation (`ExtensionRegistry` state is persisted under `xivig_extensions_state_v1` and `xivig_extensions_policy_v1`).

---

## 2. Building Portable Theme Packages

Instead of editing core Sass files, package brand themes as two small layers:

### Step A — CSS Token Override File (`my-brand-theme.css`)
Override XIVIG's semantic custom properties from `src/assets/scss/base/_tokens.scss`:

```css
:root {
  --xv-brand: #0f766e;
  --xv-brand-hover: #0d5e57;
  --xv-canvas: #f5faf9;
  --xv-surface: #ffffff;
  --xv-sidebar: #0d2424;
  --bs-primary: #0f766e;
}

[data-bs-theme="dark"] {
  --xv-canvas: #071313;
  --xv-surface: #0d1d1d;
  --xv-border: #1b3434;
}
```

### Step B — Studio v3 Preset JSON (`xivig_studio_config_v3`)
Export or apply matching runtime settings validated by `src/assets/js/core/studio-schema.js`:

```json
{
  "schemaVersion": 3,
  "settings": {
    "atmosphere": "light",
    "accentColor": "#0F766E",
    "radius": "balanced",
    "surface": "subtle",
    "density": "comfortable",
    "fontFamily": "inter",
    "direction": "ltr"
  }
}
```

Import the JSON preset directly inside **XIVIG Studio** (`#rightSidebar` → Import Preset) or `admin-settings.html` to apply it across all views with instant `localStorage` synchronization.
