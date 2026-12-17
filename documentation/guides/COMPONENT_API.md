# XIVIG Component API Documentation

XIVIG standardizes **25 reusable design-system components** (`src/assets/js/components/design-system-specs.js`) plus programmatic UI primitives exported on **`window.XivigUI`** (`src/assets/js/components/ui-kit.js`).

---

## 1. Programmatic Primitives (`window.XivigUI`)

All programmatic renderers sanitize dynamic content with `escapeHtml` and emit ARIA semantics compliant with WCAG 2.2 AA.

### Toast Notification (`showToast` / `XivigUI.toast`)

```javascript
const toast = window.XivigUI.toast('Build configuration saved.', {
  title: 'Workspace Synced',
  variant: 'success', // 'info' | 'success' | 'warning' | 'danger'
  duration: 3800,     // ms (0 keeps open until dismissed)
});

// Programmatic dismissal
toast.dismiss();
```

- Renders into shared `#xvToastStack` (`aria-live="polite"`), uses `role="alert"` for `danger` and `role="status"` otherwise, and triggers `announce()`.

### Chip Multi-Select (`initMultiSelect`)

```javascript
const rolePicker = window.XivigUI.initMultiSelect(document.getElementById('roleMultiSelect'), {
  options: [
    { value: 'admin', label: 'Administrator' },
    { value: 'editor', label: 'Content Editor' },
    { value: 'viewer', label: 'Read-Only Viewer' },
  ],
  selected: ['admin'],
  placeholder: 'Assign roles...',
  onChange: (values) => console.info('Selected roles:', values),
});

const currentValues = rolePicker.getValue();
rolePicker.destroy(); // Removes document click listener cleanly
```

- Exposes `role="combobox"`, `aria-expanded`, `role="listbox"`, `aria-multiselectable="true"`, `Enter`/`Space` toggle, and `Escape` dismissal.

### Elite Pagination (`mountPagination`, `renderPaginationHtml`, `buildPaginationWindow`)

```javascript
window.XivigUI.mountPagination(
  document.getElementById('ordersPagination'),
  {
    page: 2,
    totalPages: 12,
    total: 118,
    startIndex: 11,
    endIndex: 20,
    variant: 'pill',         // 'standard' | 'pill' | 'soft' | 'grouped'
    compact: true,
    showSummary: true,
    summaryNoun: 'orders',
    ariaLabel: 'Orders pagination',
  },
  (nextPage) => loadOrdersPage(nextPage),
);
```

- Automatically inserts `.page-item--ellipsis` windows when `totalPages > 7`, sets `aria-current="page"` on the active button, and sets `disabled` + `aria-disabled="true"` on boundary buttons.

### Avatar, Skeleton, Empty & Error Renderers

```javascript
// Avatar with image fallback & status indicator ('xs' | 'sm' | 'md' | 'lg' | 'xl')
const avatarHtml = window.XivigUI.renderAvatarHtml({
  name: 'Sarah Chen',
  src: 'avatar-02.jpg',
  size: 'md',
  status: 'online', // 'online' | 'away' | 'busy' | 'offline'
});

// Loading skeleton ('card' | 'circle' | 'text')
const loadingHtml = window.XivigUI.renderSkeletonHtml({ type: 'text', rows: 4 });

// Empty state & Error boundary helpers
const emptyHtml = window.XivigUI.renderEmptyStateHtml({
  title: 'No matching records',
  description: 'Clear active search filters or add a new item.',
  actionLabel: 'Reset Filters',
  actionId: 'resetFiltersBtn',
});

const errorHtml = window.XivigUI.renderErrorStateHtml({
  code: 'ERR_503',
  title: 'Service unavailable',
  retryLabel: 'Retry Sync',
  retryId: 'retrySyncBtn',
});
```

---

## 2. Reusable Component Catalog (25 Components)

Interactive previews and copyable code examples for all 25 primitives are available live on **`component-playground.html`** and **`design-system.html`**.

| # | Component | Variants | States | Accessibility Contract | Showcase Page |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | **Button system** | Primary, Secondary, Outline, Ghost, Danger | Default, Hover, Focus-Visible, Disabled, Loading | Native `<button>`, visible focus ring, `aria-disabled` | `ui-buttons.html` |
| 2 | **Input system** | Text, Input Group, Search, Textarea, Check/Switch | Default, Focus, `.is-invalid`, `.is-valid`, Disabled | Explicit `<label for>`, `aria-describedby` errors | `form-basic.html` |
| 3 | **Select and multiselect** | `.xv-select`, Chip `.xv-multiselect` | Closed, Open, Selected, Filtered, Disabled | `role="combobox"`, `role="listbox"`, `Escape` close | `advanced-components.html` |
| 4 | **Date and time pickers** | Single Date, Range, Inline Calendar, Time | Idle, Focused, Selected Range, Disabled Dates | Keyboard grid arrows, ISO-8601 format | `form-pickers.html` |
| 5 | **Dropdown** | Action, Table Ellipsis, Context, Split | Collapsed, Expanded, Hover, Destructive Hover | `aria-expanded` sync, `Escape` focus restore | `ui-buttons.html` |
| 6 | **Modal** | `sm`, `md`, `lg`, `xl`, Scrollable | Closed, Opening, Active Trap, Dismissed | `role="dialog"`, `aria-modal="true"`, focus trap | `ui-modals.html` |
| 7 | **Offcanvas** | Start, End, Top, Bottom | Hidden, Sliding, Backdrop Locked | Focus moved on open and restored on close | `ui-offcanvas.html` |
| 8 | **Toast notification** | Info, Success, Warning, Danger (`.xv-toast--*`) | Entering, Active Stack, Auto-Dismiss, Manual Close | `aria-live="polite"` / `role="alert"` on errors | `ui-notification.html` |
| 9 | **Alert** | Primary, Success, Warning, Danger, Dismissible | Static, Dismissed | `role="alert"` or `role="note"`, labelled close | `ui-badges-alerts.html` |
| 10 | **Badge** | Soft Semantic Pill, Neutral Pill, Status Dot | Static, Count Overflow, Pulsing Beacon | >= 4.5:1 text contrast in Light & Dark modes | `ui-badges-alerts.html` |
| 11 | **Avatar** | `xs`–`xl`, Initials, Status Dot, Stack | Image Loaded, Initials Fallback, Status | Descriptive `img[alt]`, `role="img"` initials | `user-list.html` |
| 12 | **Tooltip** | Top, Right, Bottom, Left | Hidden, Hover/Focus Visible | Keyboard focus trigger; concise hint only | `ui-tooltip-popover.html` |
| 13 | **Popover** | Click Trigger, Hover Trigger, Rich Body | Closed, Open, Dismissed | `aria-describedby` binding, keyboard dismiss | `ui-tooltip-popover.html` |
| 14 | **Accordion** | Single-Expand, Multi-Expand Flush | Collapsed, Expanded, Disabled Header | Heading button with `aria-expanded` & `aria-controls` | `faq.html` |
| 15 | **Tabs** | Pill Tabs, Underline Tabs, Vertical Rail | Default, Active, Hover, Disabled | `role="tablist"`, `role="tab"`, `aria-selected` | `ui-tabs.html` |
| 16 | **Breadcrumb** | Auto-Hierarchy Trail, Truncated Deep Trail | Linked Ancestors, Current Active Leaf | `<nav aria-label="Breadcrumb">`, `aria-current="page"` | `index.html` |
| 17 | **Pagination** | Standard, Pill, Soft, Grouped | Active Page, Hover, Disabled Boundary | `<nav aria-label>`, `aria-current="page"` | `ecommerce-products.html` |
| 18 | **Data table** | Server-Paginated, Responsive, Inline Editable | Default, Hover, Sorted, Empty, Selected | `<th scope="col">`, scroll container, action labels | `datatable.html` |
| 19 | **File upload** | Dropzone (`.xv-upload-zone`), Multi-File Queue | Idle, Dragover, Uploaded, Rejected | `tabindex="0"`, `Enter`/`Space` file picker | `image-dropzone.html` |
| 20 | **Image cropper** | 16:9 / 1:1 / 4:3 Ratios, Rotate & Zoom | Ready, Cropping, Exported Canvas | Explicit `aria-label` controls | `image-cropper.html` |
| 21 | **Rich-text editor** | Quill Snow, Minimal Inline, Markdown Preview | Editing, Focused, Read-Only, Word Count | `role="textbox"`, `aria-multiline="true"` | `quill-editor.html` |
| 22 | **Chart wrapper** | ApexCharts, Chart.js, ECharts, Highcharts | Loaded, Skeleton, Empty, Error | Card heading, legend summary, theme-reactive contrast | `ecommerce-dashboard.html#product-analytics` |
| 23 | **Loading skeleton** | Text Lines, Avatar Row, Card Block | Shimmer Animated, Reduced-Motion Static | `aria-busy="true"`, stops on `prefers-reduced-motion` | `design-system.html` |
| 24 | **Empty-state** | Search Zero-Match, Empty Folder, Setup | Static Hint, Action CTA | `role="status"`, actionable recovery trigger | `design-system.html` |
| 25 | **Error-state** | Network Failure, Permission Denied, Build | Alert Boundary, Retry Button | `role="alert"`, error code badge, retry action | `design-system.html` |
