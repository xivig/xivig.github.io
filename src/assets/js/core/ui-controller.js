const CLIPPING_ANCESTOR_SELECTOR = [
    '.table-responsive',
    '.overflow-hidden',
    '.card',
    '.card-box',
    '.xivig-card',
    '.xv-card',
    '.glass-card',
    '.glass-box',
    '.kanban-card',
    '.task-row-card',
    '.da-card',
    '.page-header',
    '.dashboard-pod',
    '.dashboard-widget-card',
    '.stat-card',
    '.modal-body',
    '.file-manager__wrapper',
    '.filter-bar',
].join(', ');

const DROPDOWN_HOST_SELECTOR = [
    '.card',
    '.card-box',
    '.xivig-card',
    '.xv-card',
    '.glass-card',
    '.glass-box',
    '.kanban-card',
    '.task-row-card',
    '.da-card',
    '.page-header',
    '.dashboard-pod',
    '.dashboard-widget-card',
    '.stat-card',
    '.file-manager__wrapper',
    '.overflow-hidden',
].join(', ');

let dropdownDelegatesBound = false;
const ACTIVE_HOSTS = new WeakMap();

function buildFixedPopperConfig(defaultConfig = {}) {
    const existingModifiers = Array.isArray(defaultConfig.modifiers)
        ? defaultConfig.modifiers.filter((m) => m?.name !== 'preventOverflow')
        : [];
    return {
        ...defaultConfig,
        strategy: 'fixed',
        modifiers: [
            ...existingModifiers,
            {
                name: 'preventOverflow',
                options: {
                    boundary: typeof document !== 'undefined' ? document.documentElement : 'clippingParents',
                    padding: 8,
                },
            },
        ],
    };
}

function getBootstrap() {
    if (typeof window !== 'undefined' && window.bootstrap) return window.bootstrap;
    if (typeof globalThis !== 'undefined' && globalThis.bootstrap) return globalThis.bootstrap;
    return null;
}

function ensureUnclippedDropdown(trigger) {
    const bs = getBootstrap();
    if (!trigger || !bs?.Dropdown) return;
    if (trigger.classList.contains('xv-select__toggle')) return;
    if (trigger.getAttribute('data-bs-display') === 'static') return;
    if (!trigger.closest(CLIPPING_ANCESTOR_SELECTOR)) return;

    const existing = bs.Dropdown.getInstance(trigger);
    if (existing) {
        if (existing._config && existing._config.popperConfig !== buildFixedPopperConfig) {
            existing._config.popperConfig = buildFixedPopperConfig;
        }
        return;
    }

    bs.Dropdown.getOrCreateInstance(trigger, {
        popperConfig: buildFixedPopperConfig,
    });
}

function setHostDropdownState(trigger, isOpen) {
    if (!trigger) return;
    if (isOpen) {
        const hosts = [];
        let cur = trigger.parentElement;
        while (cur && cur !== document.body) {
            if (cur.matches?.(DROPDOWN_HOST_SELECTOR)) {
                cur.classList.add('xv-dropdown-open');
                hosts.push(cur);
            }
            cur = cur.parentElement;
        }
        ACTIVE_HOSTS.set(trigger, hosts);
        // Commit host transform/backdrop-filter reset before Popper computes fixed rect
        if (hosts.length > 0) {
            void trigger.offsetWidth;
        }
    } else {
        const hosts = ACTIVE_HOSTS.get(trigger);
        if (hosts) {
            hosts.forEach((host) => host.classList.remove('xv-dropdown-open'));
            ACTIVE_HOSTS.delete(trigger);
        }
        let cur = trigger.parentElement;
        while (cur && cur !== document.body) {
            if (cur.matches?.(DROPDOWN_HOST_SELECTOR)) {
                cur.classList.remove('xv-dropdown-open');
            }
            cur = cur.parentElement;
        }
    }
}

export default class UiController {
    static init(container = document) {
        this.initTooltips(container);
        this.initPopovers(container);
        this.initDropdowns(container);
    }

    static initTooltips(container) {
        const bs = getBootstrap();
        if (!bs?.Tooltip) return [];
        const triggers = container.querySelectorAll('[data-bs-toggle="tooltip"]');
        return [...triggers].map((el) => new bs.Tooltip(el));
    }

    static initPopovers(container) {
        const bs = getBootstrap();
        if (!bs?.Popover) return [];
        const triggers = container.querySelectorAll('[data-bs-toggle="popover"]');
        return [...triggers].map(
            (el) =>
                new bs.Popover(el, {
                    container: 'body',
                    trigger: 'click',
                })
        );
    }

    static initDropdowns(container = document) {
        if (typeof document === 'undefined') return;
        container.querySelectorAll('[data-bs-toggle="dropdown"]').forEach((el) => {
            ensureUnclippedDropdown(el);
        });

        if (dropdownDelegatesBound) return;
        dropdownDelegatesBound = true;

        // Capture-phase initialization so dynamically injected table/card dropdowns receive fixed Popper strategy before Bootstrap opens them
        document.addEventListener(
            'click',
            (e) => {
                const trigger = e.target?.closest?.('[data-bs-toggle="dropdown"]');
                if (trigger) ensureUnclippedDropdown(trigger);
            },
            true
        );

        document.addEventListener(
            'keydown',
            (e) => {
                if (!['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
                const trigger = e.target?.closest?.('[data-bs-toggle="dropdown"]');
                if (trigger) ensureUnclippedDropdown(trigger);
            },
            true
        );

        document.addEventListener('show.bs.dropdown', (e) => {
            const trigger = e.target;
            ensureUnclippedDropdown(trigger);
            setHostDropdownState(trigger, true);
        });

        document.addEventListener('shown.bs.dropdown', (e) => {
            const trigger = e.target;
            const instance = getBootstrap()?.Dropdown?.getInstance(trigger);
            if (!instance) return;
            instance.update();
            if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
                window.requestAnimationFrame(() => {
                    if (trigger.getAttribute('aria-expanded') === 'true') {
                        instance.update();
                    }
                });
            }
        });

        document.addEventListener('hidden.bs.dropdown', (e) => {
            setHostDropdownState(e.target, false);
        });
    }
}
