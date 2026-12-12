import NotificationService from '../components/sweet-alert.js';
import { NAV_STORAGE_KEYS, getAppStorageKey } from './navigation-state.js';

/**
 * XIVIG Unsaved Changes Guard
 * Protects workspace settings and editors against accidental navigation or tab close
 * while forms have unsubmitted edits.
 */
class UnsavedChangesController {
    constructor() {
        this.dirtySources = new Set();
        this.bypassNextUnload = false;
        this.initialized = false;
    }

    isEnabled() {
        try {
            return localStorage.getItem(getAppStorageKey(NAV_STORAGE_KEYS.UNSAVED_GUARD)) !== '0';
        } catch {
            return true;
        }
    }

    setEnabled(enabled) {
        try {
            localStorage.setItem(getAppStorageKey(NAV_STORAGE_KEYS.UNSAVED_GUARD), enabled ? '1' : '0');
            if (!enabled) this.clearAll();
        } catch {
            // Ignore storage restriction
        }
    }

    hasUnsavedChanges() {
        return this.isEnabled() && this.dirtySources.size > 0;
    }

    markDirty(sourceId = 'form') {
        if (!this.isEnabled()) return;
        this.dirtySources.add(String(sourceId));
        this.syncIndicators();
    }

    clearDirty(sourceId = 'form') {
        this.dirtySources.delete(String(sourceId));
        this.syncIndicators();
    }

    clearAll() {
        this.dirtySources.clear();
        this.syncIndicators();
    }

    syncIndicators() {
        const isDirty = this.hasUnsavedChanges();
        document.body?.classList.toggle('xivig-has-unsaved-changes', isDirty);
        document.querySelectorAll('[data-unsaved-indicator]').forEach((el) => {
            el.hidden = !isDirty;
            el.classList.toggle('d-none', !isDirty);
            el.classList.toggle('d-inline-flex', isDirty);
        });
    }

    async confirmNavigation(targetLabel = 'another page') {
        if (!this.hasUnsavedChanges()) return true;

        if (NotificationService && typeof NotificationService.confirm === 'function') {
            const res = await NotificationService.confirm(
                'Unsaved Changes',
                `You have unsaved changes on this page. Leave for ${targetLabel} without saving?`,
                'Discard & Leave',
                'Stay on Page'
            );
            if (res?.isConfirmed) {
                this.bypassNextUnload = true;
                this.clearAll();
                return true;
            }
            return false;
        }

        const ok = window.confirm('You have unsaved changes. Leave this page without saving?');
        if (ok) {
            this.bypassNextUnload = true;
            this.clearAll();
        }
        return ok;
    }

    attachForm(form, sourceId) {
        if (!form || form._xivigUnsavedBound) return;
        form._xivigUnsavedBound = true;
        const id = sourceId || form.id || `form-${Math.random().toString(36).slice(2, 8)}`;

        const onDirty = (e) => {
            const target = e.target;
            if (!target || target.dataset?.ignoreUnsaved === 'true' || target.type === 'search') return;
            this.markDirty(id);
        };

        form.addEventListener('input', onDirty);
        form.addEventListener('change', onDirty);
        form.addEventListener('submit', () => {
            this.clearDirty(id);
        });
        form.addEventListener('reset', () => {
            this.clearDirty(id);
        });
    }

    init() {
        if (this.initialized) return;
        this.initialized = true;

        // Auto-attach explicit guarded forms + key settings forms
        const selectors = [
            'form[data-unsaved-guard]',
            'form.js-unsaved-guard',
            '#branding-form',
            '#accountSettingsForm',
            '#storeSettingsForm',
            '#profileSettingsForm',
        ];
        document.querySelectorAll(selectors.join(', ')).forEach((form) => {
            this.attachForm(form);
        });

        // Warn on browser reload / tab close when dirty
        window.addEventListener('beforeunload', (e) => {
            if (this.bypassNextUnload) {
                this.bypassNextUnload = false;
                return;
            }
            if (this.hasUnsavedChanges()) {
                e.preventDefault();
                e.returnValue = '';
            }
        });

        // Intercept internal anchor navigations cleanly
        document.addEventListener('click', async (e) => {
            if (!this.hasUnsavedChanges()) return;
            if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

            const link = e.target.closest('a[href]');
            if (!link) return;
            const href = link.getAttribute('href');
            if (
                !href ||
                href === '#' ||
                href.startsWith('#') ||
                href.startsWith('javascript:') ||
                link.getAttribute('target') === '_blank' ||
                link.hasAttribute('download') ||
                link.dataset.bypassUnsaved === 'true'
            ) {
                return;
            }

            e.preventDefault();
            const label = link.textContent.trim().slice(0, 40) || 'the selected page';
            const proceed = await this.confirmNavigation(label);
            if (proceed) {
                window.location.href = href;
            }
        });
    }
}

export const unsavedChanges = new UnsavedChangesController();

export function initUnsavedChangesGuard() {
    unsavedChanges.init();
    if (typeof window !== 'undefined') {
        window.xivigUnsavedChanges = unsavedChanges;
    }
    return unsavedChanges;
}
