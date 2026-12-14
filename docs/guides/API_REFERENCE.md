# XIVIG JavaScript & Runtime API Reference

This reference documents every supported runtime global, ES module service, security helper, and extension API exposed inside `src/assets/js/`.

---

## 1. Runtime Configuration Globals

Define these globals before `main.js` loads to connect an external API backend, live authentication server, or custom asset root without modifying core application bundles.

| Global | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `window.XIVIG_ROOT` | `string` | `'./'` | Relative asset/data root injected automatically across compiled `dist/*.html` views (`src/assets/js/core/static-data.js`). |
| `window.XIVIG_API_BASE_URL` | `string` | `''` | Prefix prepended to relative endpoints passed to `apiClient` (`src/assets/js/core/api-client.js`). |
| `window.XIVIG_DATA_CONFIG` | `object` | `{ mode: 'local', endpoints: {} }` | Switches `data-adapter.js` resources (`orders`, `courses`, `posts`, `projects`) between local demo storage and live REST endpoints (`mode: 'rest'`). |
| `window.XIVIG_PROTOTYPE_MODE` | `boolean` | `true` | Enables safe demo mock handling when `apiClient.request()` targets placeholder routes (`#`, `/`). |
| `window.XIVIG_AUTH_CONFIG` | `object` | `{ mode: 'demo', endpoints: {} }` | Switches `auth-demo.js` from static demo flows to live POST requests (`mode: 'live'`). |
| `window.XIVIG_UPLOAD_URL` | `string` | `'#'` | Upload target consumed by Dropzone workflows (`src/assets/js/forms/form-plugins.js`). |
| `window.XIVIG_STATIC_DATA` | `object` | `{}` | Preloaded JSON payloads embedded by `static-data.js` / `static-*.js` for offline `file://` opens. |

---

## 2. API Client (`src/assets/js/core/api-client.js`)

Exports singleton `apiClient` backed by `AbortController` timeouts (`15000ms`), JSON/text content negotiation, and automatic Laravel CSRF header extraction (`meta[name="csrf-token"]` -> `X-CSRF-TOKEN` + `X-Requested-With: XMLHttpRequest`).

```javascript
import { apiClient } from './core/api-client.js';

// GET request (prepends window.XIVIG_API_BASE_URL for relative endpoints)
const orders = await apiClient.get('/api/orders?page=1');

// POST JSON payload (automatically serializes objects; FormData preserves multipart boundary)
const created = await apiClient.post('/api/products', { sku: 'XVG-404', price: 149 });

// PUT & DELETE helpers
await apiClient.put('/api/products/42', { stock: 25 });
await apiClient.delete('/api/products/42');
```

| Method | Signature | Behavior |
| :--- | :--- | :--- |
| `request` | `request(endpoint, options)` | Refreshes CSRF headers, handles mock `#`/`/` routes cleanly, enforces `15000ms` timeout, throws Error with `.status` & `.data` on HTTP >= 400. |
| `get` | `get(endpoint, options)` | Performs `GET` request. |
| `post` | `post(endpoint, body, options)` | Serializes non-`FormData` / non-string `body` as JSON and sends `POST`. |
| `put` | `put(endpoint, body, options)` | Serializes non-`FormData` / non-string `body` as JSON and sends `PUT`. |
| `delete` | `delete(endpoint, options)` | Sends `DELETE`. |
| `initCsrf` | `initCsrf()` | Reads `meta[name="csrf-token"]` into default headers. |

---

## 2b. Pluggable Data Adapter (`src/assets/js/core/data-adapter.js`)

Provides a unified async CRUD contract (`list`, `get`, `create`, `update`, `remove`) that runs against `localStorage` in `mode: 'local'` and against live REST endpoints (via `apiClient`) in `mode: 'rest'`:

```javascript
import { createResourceAdapter } from './core/data-adapter.js';

window.XIVIG_DATA_CONFIG = {
  mode: 'rest',
  baseUrl: 'https://api.example.com',
  endpoints: { orders: '/api/orders' },
};

const ordersAdapter = createResourceAdapter({
  resource: 'orders',
  storageKey: 'xivig_orders_v1',
});

const items = await ordersAdapter.list({ q: 'northwind' });
```

---

## 3. Authentication Mode Controller (`src/assets/js/core/auth-demo.js`)

```javascript
window.XIVIG_AUTH_CONFIG = {
  mode: 'live',
  endpoints: {
    login: '/api/auth/login',
    register: '/api/auth/register',
    forgotPassword: '/api/auth/forgot-password',
    resetPassword: '/api/auth/reset-password',
    verifyOtp: '/api/auth/2fa',
    lockscreen: '/api/auth/unlock',
  },
};
```

- When `mode !== 'live'` or the matching endpoint key is omitted, forms render an accessible status notice (`role="status"`, `aria-live="polite"`) confirming static Demo Mode without transmitting credentials.
- When `mode === 'live'`, `getAuthConfig()` routes form payloads via `apiClient.post()` and sanitizes any redirect response with `sanitizeUrl(..., { allowExternal: false, allowHash: false })`.

---

## 4. Security & Sanitization (`src/assets/js/core/security.js`)

| Helper | Signature | Purpose |
| :--- | :--- | :--- |
| `escapeHtml` | `escapeHtml(str)` | Escapes `&`, `<`, `>`, `"`, and `'` prior to HTML template interpolation. |
| `sanitizeUrl` | `sanitizeUrl(rawUrl, options)` | Blocks `javascript:`, `vbscript:`, protocol-relative `//`, ASCII control chars, `..` traversal, and non-image `data:` URIs. Options: `{ fallback, allowExternal, allowDataImage, allowHash }`. |
| `sanitizeCssClass` | `sanitizeCssClass(rawClass, fallback)` | Restricts class names to `[a-zA-Z0-9\s_-]` (max 80 chars) to prevent attribute breakouts. |

---

## 5. Accessibility Runtime (`window.XivigA11y` / `src/assets/js/core/accessibility.js`)

| Method | Signature | Behavior |
| :--- | :--- | :--- |
| `announce` | `announce(message, priority = 'polite')` | Broadcasts status or urgent validation updates to the `#xv-a11y-announcer` live region. |
| `syncFormErrors` | `syncFormErrors(root = document)` | Binds `.invalid-feedback` descriptions via `aria-describedby` and sets `aria-invalid`. |
| `enhanceAccessibleCharts` | `enhanceAccessibleCharts(root = document)` | Attaches accessible ARIA summaries onto chart containers as DOM updates occur. |
| `isReducedMotionPreferred` | `isReducedMotionPreferred()` | Evaluates `(prefers-reduced-motion: reduce)` safely across HTTP and `file://`. |

---

## 6. Localization & RTL (`src/assets/js/core/i18n.js`)

Supported built-in locales in `XIVIG_LOCALES`: `en` (`ltr`), `es` (`ltr`), `fr` (`ltr`), and `ar` (`rtl`).

```javascript
import { setLocale, getLocale, t, applyTranslations, XIVIG_LOCALES } from './core/i18n.js';

setLocale('ar', { syncDirection: true });
const current = getLocale(); // 'ar'
const label = t('playground.copyCode', 'Copy Snippet');
applyTranslations(document);
```

---

## 7. Extension Registry (`src/assets/js/core/extensions.js`)

Manages workspace add-ons via `XivigExtensions` (`ExtensionRegistry`), persisting enabled states per-app in `localStorage` and emitting `window` event `xivig:extension-toggled`.

```javascript
import { XivigExtensions } from './core/extensions.js';

XivigExtensions.register({
  id: 'audit-webhook',
  name: 'Audit Webhook Forwarder',
  version: '1.0.0',
  category: 'Telemetry',
  defaultEnabled: true,
  hooks: {
    onEnable: () => console.info('Enabled'),
    onStatusCheck: (ctx) => ({ ok: true, ts: ctx.ts }),
  },
});

const results = XivigExtensions.runHook('onStatusCheck', { ts: Date.now() });
```

---

## 8. Studio Schema v3 (`src/assets/js/core/studio-schema.js`)

Manages versioned visual configuration (`STUDIO_SCHEMA_VERSION = 3`, key `xivig_studio_config_v3`, cross-tab BroadcastChannel `xivig-studio-preferences-v3`, max import payload `16384` bytes):

- `normalizeStudioSettings(raw, fallback)` — Clamps every color, radius, font, density, and sidebar mode against strict `ENUMS`.
- `createStudioEnvelope(settings)` — Wraps validated settings in a `schemaVersion: 3` JSON export envelope.
- `resetStudioSection(currentSettings, sectionName)` — Resets only keys mapped in `SECTION_RESET_KEYS[sectionName]`.
- `validateImportedStudioConfig(input)` — Rejects malformed JSON or oversized (`> 16 KB`) files before applying Studio settings.
