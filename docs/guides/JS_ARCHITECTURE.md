# JavaScript Architecture & Modularization Guide

This project uses a modular, function-based JavaScript architecture designed for high performance and maintainability. It follows a clear separation of concerns, grouping logic by its role in the application.

## 📂 Directory Structure

All JavaScript logic is located in `src/assets/js/`.

### 1. `core/`
The "engine" of the application. These scripts handle global UI behavior, security, and bootstrapping.
- `security.js`: Input/URL/CSS/image/config sanitization (`escapeHtml`, `sanitizeUrl`, `validateImageFile`, `validateSidebarConfig`).
- `api-client.js`: Centralized fetch wrapper (`window.xivigApi`) with CSRF detection, timeout, and prototype fallback.
- `auth-demo.js`: Separates Demo Mode authentication flows from live backend auth (`window.XIVIG_AUTH_CONFIG`).
- `global-search.js`: `⌘K` / `Ctrl+K` keyboard-accessible command and page search palette.
- `jquery-setup.js`: Handles lazy global jQuery exposure only for DataTables/VectorMap modules.
- `sidebar.js`: Dynamic sanitized DOM-first rendering, responsive drawer toggling, ARIA states, and accordion menu logic (`navigation-state.js`).
- `ui-controller.js`: Manages Bootstrap tooltips and popovers.
- `settings.js`: Persistent theme, accent color, typography scale, and sidebar preferences.

### 2. `components/`
Reusable UI building blocks and specialized plugin integrations.
- `data-table.js`: Elite DataTables initialization and configuration.
- `sweet-alert.js`: Specialized notification service.
- `lightbox.js`: Image and gallery interaction.
- `video-player.js`: Plyr integration and overrides.

### 3. `apps/`
Complex, feature-rich modules that function as stand-alone applications within the dashboard.
- `chat-search.js`: Real-time filtering for the chat system.
- `kanban.js`: Drag-and-drop task management.
- `mail-logic.js`: Inbox selection and orchestration.
- `task-manager.js`: Functional task tracking.

### 4. `forms/`
Advanced form handling and specialized inputs.
- `form-wizard.js`: Multi-step process orchestration.
- `form-pickers.js`: Date, color, and time picker initialization.
- `form-adv.js`: Select2, Masks, and specialized input logic.

### 5. `pages/`
One-off logic tied strictly to specific views.
- `dashboard.js`: The primary analytical dashboard initialization.
- `account-onboarding.js`: Multi-step user registration flow.
- `landing.js`: Logic for the external-facing landing page.

### 6. `charts/`
Abstraction layers for third-party charting libraries.
- `apexchart-manager.js`
- `echart.js`
- `highchart-manager.js`
- `chart-manager.js` (Chart.js)

---

## 🏗 Coding Standards

### File Naming
We strictly use **kebab-case** for all filenames (e.g., `account-settings.js`). This ensures cross-platform reliability and prevents case-sensitivity bugs.

### The Initialization Pattern
Most modules export a named constant function (usually prefixed with `init`) to prevent polluting the global namespace:

```javascript
// src/assets/js/components/my-component.js
export const initMyComponent = () => {
    const el = document.getElementById('my-element');
    if (!el) return; // Safety check: prevent errors on pages without this element
    
    // logic here...
};
```

---

## 🚀 The Entry Points (`src/assets/js/main.js` & `src/assets/js/auth.js`)

`main.js` (admin shell) and `auth.js` (auth layout) are the primary orchestrators:
1.  **Importing Styles & Core Vendors**: Loading Bootstrap, Popper, and the layout SCSS bundle.
2.  **Initializing Shell Services**: `initXivig`, `UiController`, `initSidebar`, `initSettings`, `initGlobalSearch`, `apiClient`.
3.  **Conditional Lazy Mounting**: Dynamically importing page/feature modules via `import()` only when their DOM targets exist.

## 🛠 Global Exposures
While we use ES Modules, a small set of globals are explicitly exposed in `main.js` (and lazily in `jquery-setup.js` for DataTables/jVectorMap):
- `window.bootstrap` / `window.Popper`
- `window.xivigApi`
- `window.NotificationService`
- `window.jQuery` / `window.$` (loaded lazily only on DataTables or Vector Map pages)
