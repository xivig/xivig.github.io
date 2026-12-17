# Real-World Integration Examples

Copy-ready recipes grounded in XIVIG's actual modules (`src/assets/js/core/`, `src/assets/js/components/ui-kit.js`, `src/partials/`, and `src/tasks/lib/page-router.js`).

---

## 1. Connect a Live REST Table with Skeleton, Retry & Toast

Pair `apiClient` (`src/assets/js/core/api-client.js`), `escapeHtml` (`src/assets/js/core/security.js`), and `XivigUI` (`src/assets/js/components/ui-kit.js`) to replace static demo arrays with a real backend feed:

```javascript
import { apiClient } from '../core/api-client.js';
import { escapeHtml } from '../core/security.js';
import { XivigUI } from '../components/ui-kit.js';

export async function mountOrdersWidget(containerEl) {
  if (!containerEl) return;

  // 1. Show accessible loading skeleton
  containerEl.innerHTML = XivigUI.renderSkeletonHtml({ type: 'table', rows: 4 });

  try {
    // Prepends window.XIVIG_API_BASE_URL automatically for relative paths
    const { items = [] } = await apiClient.get('/api/orders?page=1');

    if (items.length === 0) {
      containerEl.innerHTML = XivigUI.renderEmptyStateHtml({
        icon: 'bi-bag',
        title: 'No orders yet',
        description: 'Orders will appear here as soon as customers check out.',
      });
      return;
    }

    containerEl.innerHTML = `
      <div class="table-responsive">
        <table class="table align-middle mb-0">
          <thead><tr><th>Order</th><th>Customer</th><th>Total</th></tr></thead>
          <tbody>
            ${items.map((row) => `
              <tr>
                <td class="font-monospace small">${escapeHtml(row.id)}</td>
                <td>${escapeHtml(row.customer)}</td>
                <td>$${Number(row.total).toLocaleString()}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (error) {
    containerEl.innerHTML = XivigUI.renderErrorStateHtml({
      code: `HTTP_${error.status || 'NET'}`,
      title: 'Unable to load orders',
      description: error.message || 'Check your network connection and try again.',
      retryId: 'retryOrdersWidget',
    });
    document.getElementById('retryOrdersWidget')?.addEventListener('click', () => {
      mountOrdersWidget(containerEl);
    });
    XivigUI.toast(error.message || 'Failed to sync orders', {
      title: 'Orders API',
      variant: 'danger',
    });
  }
}
```

> See a complete runnable version with a live Node HTTP API in [`starters/rest-api-admin/`](../../starters/rest-api-admin/README.md).

---

## 2. Switch Auth Views from Demo Mode to Production Endpoints

Define `window.XIVIG_API_BASE_URL` and `window.XIVIG_AUTH_CONFIG` in `<head>` (before `main.js` / `auth.js` loads) to connect `auth-demo.js` (`src/assets/js/core/auth-demo.js`) to your live auth server:

```html
<meta name="csrf-token" content="YOUR_SERVER_CSRF_TOKEN">
<script>
  window.XIVIG_API_BASE_URL = 'https://api.example.com';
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
</script>
```

When `mode: 'live'` is active, `auth-demo.js` submits JSON via `apiClient.post()` (including `X-CSRF-TOKEN`) and validates any redirect URL returned by the server using `sanitizeUrl(..., { allowExternal: false, allowHash: false })`.

---

## 3. Add a New Admin Page in 3 Steps

1. **Create the Handlebars view** at `src/pages/operations/audit-logs.html` (basenames must be unique across `src/pages/` because `npm run build` flattens pages into `dist/*.html`):

```html
{{#> admin-layout title="Audit Logs" parentTitle="Operations" description="Live security and deployment audit trail." }}
<section class="card-box p-4">
  <div class="d-flex justify-content-between align-items-center mb-3">
    <h1 class="h5 fw-bold mb-0">Audit Logs</h1>
    <button type="button" id="auditExportBtn" class="btn btn-sm btn-primary rounded-pill px-3">Export CSV</button>
  </div>
  <div id="auditLogsRoot" aria-live="polite"></div>
</section>
{{/admin-layout}}
```

2. **Add a flat navigation link** in `src/partials/sidebar.html`:

```html
<li class="sidebar__item">
  <a href="audit-logs.html" class="sidebar__link" data-page="audit-logs.html">
    <i class="bi bi-shield-check" aria-hidden="true"></i>
    <span>Audit Logs</span>
  </a>
</li>
```

3. **Register a lazy page module** in `src/assets/js/main.js` guarded by its root container:

```javascript
if (document.getElementById('auditLogsRoot')) {
  import('./pages/audit-logs.js').then((m) => m.initAuditLogs());
}
```

4. **Verify**: Run `npm run build && npm test && npm run lint:links`.

---

## 4. Build a Theme-Synced Tree-Shaken ECharts Widget

XIVIG tree-shakes `echarts/core` and delays initialization until the chart enters the viewport (`src/assets/js/charts/lazy-chart.js`):

```javascript
import * as echarts from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { observeLazyChart } from '../charts/lazy-chart.js';

echarts.use([LineChart, GridComponent, TooltipComponent, CanvasRenderer]);

export function mountLatencyChart(el) {
  if (!el) return;
  observeLazyChart(el, () => {
    const chart = echarts.init(el);
    const applyTheme = () => {
      const dark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
      chart.setOption({
        backgroundColor: 'transparent',
        tooltip: { trigger: 'axis' },
        xAxis: { type: 'category', data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
        yAxis: {
          type: 'value',
          axisLabel: { color: dark ? '#94a3b8' : '#64748b' },
        },
        series: [{ type: 'line', smooth: true, data: [38, 42, 35, 48, 39], itemStyle: { color: '#4059e8' } }],
      });
    };
    applyTheme();
    new MutationObserver(applyTheme).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-bs-theme'],
    });
    return chart;
  });
}
```

---

## 5. Register a Least-Privilege Extension (`ExtensionRegistry`)

Extensions in `src/assets/js/core/extensions.js` declare explicit permission scopes from `EXTENSION_PERMISSIONS` (`hooks:status`, `ui:shortcuts`, `a11y:announce`, `sw:cache`, `i18n:direction`):

```javascript
import { XivigExtensions } from '../core/extensions.js';

XivigExtensions.register({
  id: 'ops-status-shortcut',
  name: 'Operations Shortcut',
  version: '1.0.0',
  permissions: ['ui:shortcuts', 'a11y:announce'],
  hooks: {
    onKeyDown(ctx, event) {
      if (event.altKey && event.key.toLowerCase() === 'k') {
        ctx.announce('Opening quick search');
        document.getElementById('globalSearchInput')?.focus();
      }
    },
  },
});
```
