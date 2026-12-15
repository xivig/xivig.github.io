import { escapeHtml } from './security.js';
import { getAppStorageKey } from './navigation-state.js';
import { announce } from './accessibility.js';

const EXT_STORAGE_KEY = 'xivig_extensions_state_v1';
const EXT_POLICY_KEY = 'xivig_extensions_policy_v1';

export const EXTENSION_PERMISSIONS = Object.freeze({
    'hooks:status': 'Read-only health diagnostic queries',
    'ui:shortcuts': 'Keyboard shortcut registration',
    'a11y:announce': 'Screen-reader live announcements & focus announcements',
    'sw:cache': 'PWA Service Worker cache lifecycle inspection',
    'i18n:direction': 'Language and LTR/RTL layout mirroring',
});

export const HOOK_PERMISSION_MAP = Object.freeze({
    onStatusCheck: 'hooks:status',
    onKeyDown: 'ui:shortcuts',
    onRouteChange: 'a11y:announce',
    onModalChange: 'a11y:announce',
    onCacheUpdate: 'sw:cache',
    onLocaleChange: 'i18n:direction',
});

function sanitizePermissions(rawPermissions = []) {
    if (!Array.isArray(rawPermissions)) {
        throw new Error('Extension permissions must be provided as an array of permission scopes.');
    }
    const normalized = [];
    for (const scope of rawPermissions) {
        if (typeof scope !== 'string' || !Object.prototype.hasOwnProperty.call(EXTENSION_PERMISSIONS, scope)) {
            throw new Error(`Invalid or unknown extension permission scope: "${String(scope)}".`);
        }
        if (!normalized.includes(scope)) {
            normalized.push(scope);
        }
    }
    return Object.freeze(normalized);
}

class ExtensionRegistry {
    constructor() {
        this.registry = new Map();
        this.state = this._loadJson(EXT_STORAGE_KEY);
        this.revokedPermissions = this._loadJson(EXT_POLICY_KEY);
    }

    _loadJson(key) {
        if (typeof localStorage === 'undefined') return {};
        try {
            const raw = localStorage.getItem(getAppStorageKey(key));
            const parsed = raw ? JSON.parse(raw) : {};
            return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
        } catch {
            return {};
        }
    }

    _saveState() {
        if (typeof localStorage === 'undefined') return;
        try {
            localStorage.setItem(getAppStorageKey(EXT_STORAGE_KEY), JSON.stringify(this.state));
        } catch {
            // Ignore quota errors in sandboxed frames
        }
    }

    _savePolicy() {
        if (typeof localStorage === 'undefined') return;
        try {
            localStorage.setItem(getAppStorageKey(EXT_POLICY_KEY), JSON.stringify(this.revokedPermissions));
        } catch {
            // Ignore quota errors
        }
    }

    _createIsolatedContext(entry, payload = {}) {
        const safePayload =
            payload && typeof payload === 'object' && !Array.isArray(payload)
                ? Object.freeze({ ...payload })
                : Object.freeze({});
        return Object.freeze({
            id: entry.id,
            version: entry.version,
            permissions: entry.permissions,
            hasPermission: (scope) => this.hasPermission(entry.id, scope),
            payload: safePayload,
        });
    }

    register(ext) {
        if (!ext || !ext.id || typeof ext.id !== 'string' || !/^[a-z0-9-]+$/i.test(ext.id.trim())) {
            throw new Error('Extension must define a valid alphanumeric/hyphen string id.');
        }
        const id = ext.id.trim();
        const permissions = sanitizePermissions(ext.permissions || ['hooks:status']);
        const frozenHooks = Object.freeze({
            ...(ext.hooks && typeof ext.hooks === 'object' ? ext.hooks : {}),
        });

        const entry = Object.freeze({
            id,
            name: String(ext.name || id),
            version: String(ext.version || '1.0.0'),
            category: String(ext.category || 'Workspace'),
            description: String(ext.description || ''),
            defaultEnabled: ext.defaultEnabled !== false,
            permissions,
            hooks: frozenHooks,
        });
        if (typeof this.state[entry.id] !== 'boolean') {
            this.state[entry.id] = entry.defaultEnabled;
        }
        this.registry.set(entry.id, entry);
        return entry;
    }

    unregister(id) {
        return this.registry.delete(id);
    }

    hasPermission(id, scope) {
        const entry = this.registry.get(id);
        if (!entry) return false;
        if (!entry.permissions.includes(scope)) return false;
        const revoked = Array.isArray(this.revokedPermissions[id]) ? this.revokedPermissions[id] : [];
        return !revoked.includes(scope);
    }

    revokePermission(id, scope) {
        if (!this.registry.has(id)) return false;
        const current = Array.isArray(this.revokedPermissions[id]) ? this.revokedPermissions[id] : [];
        if (!current.includes(scope)) {
            this.revokedPermissions[id] = [...current, scope];
            this._savePolicy();
        }
        return true;
    }

    grantPermission(id, scope) {
        const entry = this.registry.get(id);
        if (!entry || !entry.permissions.includes(scope)) return false;
        const current = Array.isArray(this.revokedPermissions[id]) ? this.revokedPermissions[id] : [];
        this.revokedPermissions[id] = current.filter((p) => p !== scope);
        this._savePolicy();
        return true;
    }

    isEnabled(id) {
        const entry = this.registry.get(id);
        if (!entry) return false;
        return typeof this.state[id] === 'boolean' ? this.state[id] : entry.defaultEnabled;
    }

    setEnabled(id, enabled) {
        const entry = this.registry.get(id);
        if (!entry) return false;
        this.state[id] = Boolean(enabled);
        this._saveState();
        const lifecycleCtx = this._createIsolatedContext(entry, { enabled: this.state[id] });
        if (enabled && typeof entry.hooks.onEnable === 'function') {
            try { entry.hooks.onEnable(lifecycleCtx); } catch {}
        } else if (!enabled && typeof entry.hooks.onDisable === 'function') {
            try { entry.hooks.onDisable(lifecycleCtx); } catch {}
        }
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('xivig:extension-toggled', { detail: { id, enabled: this.state[id] } }));
        }
        return true;
    }

    enable(id) {
        return this.setEnabled(id, true);
    }

    disable(id) {
        return this.setEnabled(id, false);
    }

    list() {
        return Array.from(this.registry.values()).map((entry) => ({
            ...entry,
            permissions: [...entry.permissions],
            grantedPermissions: entry.permissions.filter((scope) => this.hasPermission(entry.id, scope)),
            enabled: this.isEnabled(entry.id),
        }));
    }

    runHook(hookName, payload = {}) {
        const requiredPermission = HOOK_PERMISSION_MAP[hookName];
        const results = [];
        for (const entry of this.registry.values()) {
            if (!this.isEnabled(entry.id)) continue;
            const fn = entry.hooks?.[hookName];
            if (typeof fn !== 'function') continue;

            if (!requiredPermission || !this.hasPermission(entry.id, requiredPermission)) {
                results.push({
                    id: entry.id,
                    status: 'blocked',
                    reason: requiredPermission
                        ? `Missing permission "${requiredPermission}" for hook "${hookName}".`
                        : `Hook "${hookName}" is not mapped to an authorized capability.`,
                });
                continue;
            }

            try {
                const ctx = this._createIsolatedContext(entry, payload);
                const rawResult = fn(ctx);
                const safeResult =
                    rawResult && typeof rawResult === 'object'
                        ? JSON.parse(JSON.stringify(rawResult))
                        : rawResult;
                results.push({ id: entry.id, status: 'ok', result: safeResult });
            } catch (err) {
                results.push({
                    id: entry.id,
                    status: 'error',
                    error: String(err?.message || 'Isolated extension hook failure'),
                });
            }
        }
        return results;
    }
}

export const XivigExtensions = new ExtensionRegistry();

// Built-in optional workspace extensions with strict least-privilege permission scopes
XivigExtensions.register({
    id: 'command-shortcuts',
    name: 'Keyboard Navigation Chords',
    version: '1.2.1',
    category: 'Productivity',
    permissions: ['hooks:status', 'ui:shortcuts'],
    description: 'Adds Alt+Shift+P (Component Playground) and Alt+Shift+R (Report Builder) quick route chords alongside Ctrl+K.',
    defaultEnabled: true,
    hooks: {
        onStatusCheck: () => 'Chords active (Ctrl+K, Alt+Shift+P, Alt+Shift+R)',
    },
});

XivigExtensions.register({
    id: 'a11y-focus-guard',
    name: 'WCAG 2.2 AA Live Announcer',
    version: '2.0.1',
    category: 'Accessibility',
    permissions: ['hooks:status', 'a11y:announce'],
    description: 'Broadcasts SPA state transitions, modal focus restorations, and pagination updates to screen readers.',
    defaultEnabled: true,
    hooks: {
        onStatusCheck: () => 'Polite ARIA live region armed',
    },
});

XivigExtensions.register({
    id: 'pwa-offline-sync',
    name: 'Offline Shell Cache Worker',
    version: '1.1.4',
    category: 'Performance',
    permissions: ['hooks:status', 'sw:cache'],
    description: 'Caches core shell stylesheets and manifest routes via Service Worker when served over HTTPS/localhost.',
    defaultEnabled: true,
    hooks: {
        onStatusCheck: () => (typeof navigator !== 'undefined' && 'serviceWorker' in navigator ? 'Service Worker supported' : 'Not supported'),
    },
});

XivigExtensions.register({
    id: 'rtl-auto-locale',
    name: 'Locale-Aware RTL Mirroring',
    version: '1.1.4',
    category: 'Localization',
    permissions: ['hooks:status', 'i18n:direction'],
    description: 'Automatically switches layout direction to RTL when selecting Arabic (ar) in Studio or Admin Settings.',
    defaultEnabled: true,
    hooks: {
        onStatusCheck: () => `Current locale: ${typeof document !== 'undefined' ? document.documentElement.lang : 'en'}`,
    },
});

export function renderExtensionManager(container) {
    if (!container) return;
    const list = XivigExtensions.list();
    container.innerHTML = list
        .map(
            (ext) => `
            <div class="d-flex align-items-start justify-content-between gap-3 py-3 border-bottom">
                <div class="min-width-0">
                    <div class="d-flex align-items-center gap-2 flex-wrap mb-1">
                        <strong class="small text-main">${escapeHtml(ext.name)}</strong>
                        <span class="badge bg-primary-subtle text-primary rounded-pill extra-small fw-semibold">${escapeHtml(ext.category)}</span>
                        <span class="badge bg-light text-muted border rounded-pill extra-small font-monospace">v${escapeHtml(ext.version)}</span>
                        ${ext.grantedPermissions
                            .map(
                                (perm) =>
                                    `<span class="badge bg-success-subtle text-success rounded-pill extra-small font-monospace" title="${escapeHtml(EXTENSION_PERMISSIONS[perm] || perm)}">${escapeHtml(perm)}</span>`
                            )
                            .join('')}
                    </div>
                    <p class="extra-small text-muted mb-0">${escapeHtml(ext.description)}</p>
                </div>
                <div class="form-check form-switch flex-shrink-0 pt-1">
                    <input class="form-check-input js-xivig-ext-toggle" type="checkbox" role="switch" id="ext-toggle-${escapeHtml(ext.id)}" data-ext-id="${escapeHtml(ext.id)}" ${ext.enabled ? 'checked' : ''} aria-label="Toggle ${escapeHtml(ext.name)}">
                </div>
            </div>`
        )
        .join('');

    container.querySelectorAll('.js-xivig-ext-toggle').forEach((input) => {
        input.addEventListener('change', (e) => {
            const id = e.target.getAttribute('data-ext-id');
            XivigExtensions.setEnabled(id, e.target.checked);
            announce(`${id} ${e.target.checked ? 'enabled' : 'disabled'}`);
        });
    });
}

export function initExtensions() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('adminExtensionsList');
    if (host) renderExtensionManager(host);

    const runCheckBtn = document.getElementById('runExtensionHooksBtn');
    if (runCheckBtn && !runCheckBtn.dataset.bound) {
        runCheckBtn.dataset.bound = '1';
        runCheckBtn.addEventListener('click', () => {
            const output = XivigExtensions.runHook('onStatusCheck');
            const summary = output
                .map((r) => (r.status === 'ok' ? `${r.id}: ${r.result}` : `${r.id}: [${r.status}] ${r.reason || r.error}`))
                .join(' | ');
            const statusEl = document.getElementById('extensionHookStatus');
            if (statusEl) statusEl.textContent = summary || 'No active extension hooks.';
            announce('Extension hooks verified');
        });
    }

    if (!window.__xivigChordsBound) {
        window.__xivigChordsBound = true;
        document.addEventListener('keydown', (e) => {
            if (!XivigExtensions.isEnabled('command-shortcuts') || !XivigExtensions.hasPermission('command-shortcuts', 'ui:shortcuts')) {
                return;
            }
            if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey) {
                const key = e.key.toLowerCase();
                const root = window.XIVIG_ROOT || './';
                if (key === 'p') {
                    e.preventDefault();
                    window.location.href = `${root}component-playground.html`;
                } else if (key === 'r') {
                    e.preventDefault();
                    window.location.href = `${root}report-builder.html`;
                }
            }
        });
    }
}

if (typeof window !== 'undefined') {
    window.XivigExtensions = XivigExtensions;
}

export default XivigExtensions;
