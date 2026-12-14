/**
 * XIVIG Design System — Rounded Custom Select Enhancer
 * Progressively enhances native <select> elements (whose OS-rendered option menus
 * ignore CSS border-radius) into accessible, theme-aware Bootstrap dropdowns with
 * rounded triggers and rounded floating menus across all sections.
 */

import { Dropdown } from 'bootstrap';

const VALUE_DESCRIPTOR = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
const INDEX_DESCRIPTOR = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');

const COPIED_CLASSES = [
    'form-select-sm',
    'form-select-lg',
    'rounded-pill',
    'rounded-4',
    'rounded-3',
    'text-start',
    'border-0',
    'bg-light',
    'bg-white',
    'shadow-none',
    'is-valid',
    'is-invalid',
    'fw-medium',
    'fw-semibold',
    'fw-bold',
    'fs-12',
    'fs-13',
    'fs-14'
];

const SELECT_INSTANCES = new WeakMap();

/**
 * Determine whether a <select> should be enhanced.
 * Excludes multi-selects, listbox sizes, Select2 containers, SweetAlert2, and opt-outs.
 */
function shouldEnhanceSelect(select) {
    if (!(select instanceof HTMLSelectElement)) return false;
    if (select.dataset.xvSelectEnhanced === 'true') return false;
    if (select.multiple) return false;
    if (Number(select.getAttribute('size') || 0) > 1) return false;
    if (select.hasAttribute('data-native-select')) return false;
    if (select.classList.contains('select2-hidden-accessible')) return false;
    if (select.classList.contains('swal2-select')) return false;
    if (select.closest('.select2-container, .swal2-container, .ql-toolbar, .flatpickr-calendar, .pcr-app, .air-datepicker')) return false;
    if (Array.from(select.classList).some((cls) => cls.startsWith('ql-'))) return false;

    const next = select.nextElementSibling;
    if (next && next.classList.contains('select2-container')) return false;

    return true;
}

/**
 * Build rounded menu items safely from a <select>'s <option> and <optgroup> children.
 */
function populateMenuOptions(select, menu, onSelect) {
    menu.replaceChildren();
    const currentValue = VALUE_DESCRIPTOR.get.call(select);

    const appendOptionItem = (option, container) => {
        const li = document.createElement('li');
        li.setAttribute('role', 'none');

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dropdown-item xv-select__option';
        btn.setAttribute('role', 'option');
        btn.dataset.value = option.value;
        btn.textContent = option.textContent ? option.textContent.trim() : '';

        const isSelected = option.selected || (currentValue !== '' && option.value === currentValue);
        if (isSelected) {
            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
        } else {
            btn.setAttribute('aria-selected', 'false');
        }

        if (option.disabled) {
            btn.disabled = true;
            btn.classList.add('disabled');
        }

        btn.addEventListener('click', () => onSelect(option.value));
        li.appendChild(btn);
        container.appendChild(li);
    };

    Array.from(select.children).forEach((child) => {
        if (child.tagName === 'OPTGROUP') {
            const headerLi = document.createElement('li');
            headerLi.setAttribute('role', 'none');
            const header = document.createElement('h6');
            header.className = 'dropdown-header text-uppercase fs-11 fw-bold';
            header.textContent = child.getAttribute('label') || '';
            headerLi.appendChild(header);
            menu.appendChild(headerLi);

            Array.from(child.querySelectorAll('option')).forEach((opt) => {
                appendOptionItem(opt, menu);
            });
        } else if (child.tagName === 'OPTION') {
            appendOptionItem(child, menu);
        }
    });
}

/**
 * Enhance a single native <select> element.
 */
function enhanceSelect(select) {
    if (!shouldEnhanceSelect(select)) return null;
    if (!select.parentNode) return null;

    select.dataset.xvSelectEnhanced = 'true';

    const wrapper = document.createElement('div');
    wrapper.className = 'dropdown xv-select';

    const hasExplicitWidth = Boolean(select.style.width || select.style.maxWidth);
    const isAutoWidth =
        hasExplicitWidth ||
        select.classList.contains('w-auto') ||
        select.classList.contains('d-inline-block') ||
        Boolean(select.closest('.dataTables_length'));

    if (select.closest('.input-group')) {
        wrapper.classList.add('xv-select--in-group');
    } else if (isAutoWidth) {
        wrapper.classList.add('xv-select--auto');
    } else {
        wrapper.classList.add('w-100');
    }

    if (select.style.width) {
        wrapper.style.width = select.style.width;
    }
    if (select.style.maxWidth) {
        wrapper.style.maxWidth = select.style.maxWidth;
    }
    if (select.style.minWidth) {
        wrapper.style.minWidth = select.style.minWidth;
    }

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'form-select xv-select__toggle';
    COPIED_CLASSES.forEach((cls) => {
        if (select.classList.contains(cls)) {
            toggle.classList.add(cls);
        }
    });

    if (select.id) {
        toggle.id = `${select.id}__toggle`;
    }

    const explicitAriaLabel = select.getAttribute('aria-label');
    if (explicitAriaLabel) {
        toggle.setAttribute('aria-label', explicitAriaLabel);
    }

    toggle.setAttribute('aria-haspopup', 'listbox');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('data-bs-toggle', 'dropdown');

    const labelSpan = document.createElement('span');
    labelSpan.className = 'xv-select__label';
    toggle.appendChild(labelSpan);

    const menu = document.createElement('ul');
    menu.className = 'dropdown-menu xv-select__menu shadow';
    menu.setAttribute('role', 'listbox');
    if (select.classList.contains('rounded-pill') || select.classList.contains('rounded-4')) {
        menu.classList.add('xv-select__menu--soft');
    }

    wrapper.appendChild(toggle);
    wrapper.appendChild(menu);

    // Preserve native <select> in DOM before wrapper so forms, IDs, and change handlers keep working
    select.classList.add('xv-select-native', 'd-none');
    select.setAttribute('aria-hidden', 'true');
    select.tabIndex = -1;
    select.parentNode.insertBefore(wrapper, select.nextSibling);

    const dropdown = new Dropdown(toggle, {
        popperConfig(defaultConfig) {
            const existingModifiers = Array.isArray(defaultConfig?.modifiers)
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
                            padding: 8
                        }
                    }
                ]
            };
        }
    });

    const syncUI = () => {
        const selectedOption =
            select.selectedOptions && select.selectedOptions.length > 0
                ? select.selectedOptions[0]
                : select.options[select.selectedIndex] || select.options[0];
        const currentValue = VALUE_DESCRIPTOR.get.call(select);

        labelSpan.textContent = selectedOption
            ? (selectedOption.textContent || '').trim()
            : '';

        toggle.disabled = Boolean(select.disabled);
        wrapper.classList.toggle('xv-select--disabled', Boolean(select.disabled));

        menu.querySelectorAll('.xv-select__option').forEach((btn) => {
            const match = btn.dataset.value === currentValue;
            btn.classList.toggle('active', match);
            btn.setAttribute('aria-selected', match ? 'true' : 'false');
        });
    };

    const handleOptionSelect = (newValue) => {
        const prevValue = VALUE_DESCRIPTOR.get.call(select);
        VALUE_DESCRIPTOR.set.call(select, newValue);
        syncUI();
        dropdown.hide();
        toggle.focus();
        if (prevValue !== newValue) {
            select.dispatchEvent(new Event('change', { bubbles: true }));
        }
    };

    const rebuildOptions = () => {
        populateMenuOptions(select, menu, handleOptionSelect);
        syncUI();
    };

    rebuildOptions();

    // Intercept programmatic select.value / select.selectedIndex updates
    if (VALUE_DESCRIPTOR) {
        Object.defineProperty(select, 'value', {
            configurable: true,
            enumerable: true,
            get() {
                return VALUE_DESCRIPTOR.get.call(this);
            },
            set(nextValue) {
                VALUE_DESCRIPTOR.set.call(this, nextValue);
                syncUI();
            }
        });
    }

    if (INDEX_DESCRIPTOR) {
        Object.defineProperty(select, 'selectedIndex', {
            configurable: true,
            enumerable: true,
            get() {
                return INDEX_DESCRIPTOR.get.call(this);
            },
            set(nextIndex) {
                INDEX_DESCRIPTOR.set.call(this, nextIndex);
                syncUI();
            }
        });
    }

    // Match menu width to trigger button on open and highlight selected option
    const hostCardSelector = [
        '.card-box',
        '.card',
        '.xivig-card',
        '.xv-card',
        '.stat-card',
        '.glass-card',
        '.glass-box',
        '.kanban-card',
        '.task-row-card',
        '.da-card',
        '.page-header',
        '.dashboard-pod',
        '.dashboard-widget-card',
        '.file-manager__wrapper',
        '.overflow-hidden'
    ].join(', ');
    let activeHosts = [];

    toggle.addEventListener('show.bs.dropdown', () => {
        activeHosts = [];
        let cur = toggle.parentElement;
        while (cur && cur !== document.body) {
            if (cur.matches?.(hostCardSelector)) {
                cur.classList.add('xv-select-host-active', 'xv-dropdown-open');
                activeHosts.push(cur);
            }
            cur = cur.parentElement;
        }
        if (activeHosts.length > 0) {
            void toggle.offsetWidth;
        }
        const rect = toggle.getBoundingClientRect();
        if (rect.width > 0) {
            menu.style.minWidth = `${Math.round(rect.width)}px`;
        }
    });

    toggle.addEventListener('shown.bs.dropdown', () => {
        dropdown.update();
        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(() => {
                if (toggle.getAttribute('aria-expanded') === 'true') {
                    dropdown.update();
                }
            });
        }
        const activeBtn = menu.querySelector('.xv-select__option.active:not(:disabled)') ||
            menu.querySelector('.xv-select__option:not(:disabled)');
        if (activeBtn) {
            activeBtn.scrollIntoView({ block: 'nearest' });
        }
    });

    toggle.addEventListener('hidden.bs.dropdown', () => {
        activeHosts.forEach((host) => {
            host.classList.remove('xv-select-host-active', 'xv-dropdown-open');
        });
        activeHosts = [];
    });

    // Keyboard navigation on trigger button when closed
    toggle.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            dropdown.show();
            const options = [...menu.querySelectorAll('.xv-select__option:not(:disabled)')];
            if (options.length > 0) {
                const target = event.key === 'ArrowDown' ? options[0] : options[options.length - 1];
                target.focus();
            }
        }
    });

    // Keyboard navigation inside listbox menu
    menu.addEventListener('keydown', (event) => {
        const options = [...menu.querySelectorAll('.xv-select__option:not(:disabled)')];
        if (!options.length) return;
        const idx = options.indexOf(document.activeElement);

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            options[(idx + 1 + options.length) % options.length].focus();
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            options[(idx - 1 + options.length) % options.length].focus();
        } else if (event.key === 'Home') {
            event.preventDefault();
            options[0].focus();
        } else if (event.key === 'End') {
            event.preventDefault();
            options[options.length - 1].focus();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            dropdown.hide();
            toggle.focus();
        }
    });

    // Sync when native change or form reset happens externally
    select.addEventListener('change', syncUI);
    const parentForm = select.closest('form');
    if (parentForm) {
        parentForm.addEventListener('reset', () => {
            queueMicrotask(syncUI);
        });
    }

    // Wire associated <label for="selectId"> clicks + accessible name
    if (select.id) {
        const assocLabel = document.querySelector(`label[for="${CSS.escape(select.id)}"]`);
        if (assocLabel) {
            if (!explicitAriaLabel) {
                if (!assocLabel.id) {
                    assocLabel.id = `${select.id}__label`;
                }
                toggle.setAttribute('aria-labelledby', assocLabel.id);
            }
            if (assocLabel.dataset.xvLabelBound !== 'true') {
                assocLabel.dataset.xvLabelBound = 'true';
                assocLabel.addEventListener('click', (event) => {
                    event.preventDefault();
                    toggle.focus();
                    dropdown.toggle();
                });
            }
        }
    }

    // Watch dynamic option insertions/removals, disabled state updates, or late Select2 takeover
    const optionObserver = new MutationObserver((mutations) => {
        if (
            select.classList.contains('select2-hidden-accessible') ||
            select.classList.contains('swal2-select')
        ) {
            optionObserver.disconnect();
            dropdown.dispose();
            wrapper.remove();
            delete select.dataset.xvSelectEnhanced;
            SELECT_INSTANCES.delete(select);
            return;
        }
        const optionChanged = mutations.some((m) => m.type === 'childList');
        if (optionChanged) {
            rebuildOptions();
        } else {
            syncUI();
        }
    });
    optionObserver.observe(select, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['disabled', 'class']
    });

    const api = { wrapper, toggle, menu, dropdown, sync: syncUI, rebuild: rebuildOptions };
    SELECT_INSTANCES.set(select, api);
    return api;
}

/**
 * Initialize rounded select dropdowns across the given root and watch for dynamically inserted selects.
 */
export function initRoundedSelects(root = document) {
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    scope.querySelectorAll('select').forEach((select) => {
        enhanceSelect(select);
    });

    if (document.body && document.body.dataset.xvSelectObserver !== 'true') {
        document.body.dataset.xvSelectObserver = 'true';
        const bodyObserver = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (!(node instanceof Element)) return;
                    if (node.tagName === 'SELECT') {
                        enhanceSelect(node);
                    } else if (node.querySelector) {
                        node.querySelectorAll('select').forEach((sel) => enhanceSelect(sel));
                    }
                });
            });
        });
        bodyObserver.observe(document.body, { childList: true, subtree: true });
    }
}

export default initRoundedSelects;
