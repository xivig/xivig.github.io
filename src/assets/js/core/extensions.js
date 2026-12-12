import { escapeHtml } from './security.js';
import { getAppStorageKey } from './navigation-state.js';
import { announce } from './accessibility.js';

const EXT_STORAGE_KEY = 'xivig_extensions_state_v1';

class ExtensionRegistry {
    constructor() {
        this.registry = new Map();
        this.state = this._loadState();
    }

    _loadState() {
        if (typeof localStorage === 'undefined') return {};
        try {
            const raw = localStorage.getItem(getAppStorageKey(EXT_STORAGE_KEY));
            const parsed = raw ? JSON.parse(raw) : {};
            return parsed && typeof parsed === 'object' ? parsed : {};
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

    register(ext) {
        if (!ext || !ext.id || typeof ext.id !== 'string') {
            throw new Error('Extension must define a valid string id.');
        }
        const entry = {
            id: ext.id.trim(),
            name: String(ext.name || ext.id),
            version: String(ext.version || '1.0.0'),
            category: String(ext.category || 'Workspace'),
            description: String(ext.description || ''),
            defaultEnabled: ext.defaultEnabled !== false,
            hooks: ext.hooks && typeof ext.hooks === 'object' ? ext.hooks : {},
        };
        if (typeof this.state[entry.id] !== 'boolean') {
            this.state[entry.id] = entry.defaultEnabled;
        }
        this.registry.set(entry.id, entry);
        return entry;
    }

    unregister(id) {
        return this.registry.delete(id);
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
        if (enabled && typeof entry.hooks.onEnable === 'function') {
            try { entry.hooks.onEnable({ id, registry: this }); } catch {}
        } else if (!enabled && typeof entry.hooks.onDisable === 'function') {
            try { entry.hooks.onDisable({ id, registry: this }); } catch {}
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
            enabled: this.isEnabled(entry.id),
        }));
    }

    runHook(hookName, payload = {}) {
        const results = [];
        for (const entry of this.registry.values()) {
            if (!this.isEnabled(entry.id)) continue;
            const fn = entry.hooks?.[hookName];
            if (typeof fn === 'function') {
                results.push({ id: entry.id, result: fn(payload) });
            }
        }
        return results;
    }
}

export const XivigExtensions = new ExtensionRegistry();

// Built-in optional workspace extensions
XivigExtensions.register({
    id: 'command-shortcuts',
    name: 'Keyboard Navigation Chords',
    version: '1.2.0',
    category: 'Productivity',
    description: 'Adds Alt+Shift+P (Component Playground) and Alt+Shift+R (Report Builder) quick route chords alongside Ctrl+K.',
    defaultEnabled: true,
    hooks: {
        onStatusCheck: () => 'Chords active (Ctrl+K, Alt+Shift+P, Alt+Shift+R)',
    },
});

XivigExtensions.register({
    id: 'a11y-focus-guard',
    name: 'WCAG 2.2 AA Live Announcer',
    version: '2.0.0',
    category: 'Accessibility',
    description: 'Broadcasts SPA state transitions, modal focus restorations, and pagination updates to screen readers.',
    defaultEnabled: true,
    hooks: {
        onStatusCheck: () => 'Polite ARIA live region armed',
    },
});

XivigExtensions.register({
    id: 'pwa-offline-sync',
    name: 'Offline Shell Cache Worker',
    version: '1.0.0',
    category: 'Performance',
    description: 'Caches core shell stylesheets and manifest routes via Service Worker when served over HTTPS/localhost.',
    defaultEnabled: true,
    hooks: {
        onStatusCheck: () => (typeof navigator !== 'undefined' && 'serviceWorker' in navigator ? 'Service Worker supported' : 'Not supported'),
    },
});

XivigExtensions.register({
    id: 'rtl-auto-locale',
    name: 'Locale-Aware RTL Mirroring',
    version: '1.1.0',
    category: 'Localization',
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
            const summary = output.map((r) => `${r.id}: ${r.result}`).join(' | ');
            const statusEl = document.getElementById('extensionHookStatus');
            if (statusEl) statusEl.textContent = summary || 'No active extension hooks.';
            announce('Extension hooks verified');
        });
    }

    if (!window.__xivigChordsBound) {
        window.__xivigChordsBound = true;
        document.addEventListener('keydown', (e) => {
            if (!XivigExtensions.isEnabled('command-shortcuts')) return;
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
