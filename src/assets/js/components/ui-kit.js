/**
 * XIVIG Unified Design System — Reusable Component Primitives & Registry (Components 1–25)
 * Standardized JS APIs + Accessibility Contracts + Programmatic Renderers.
 */
import { escapeHtml } from '../core/security.js';
import { announce } from '../core/accessibility.js';
import { resolveCmsAsset } from '../core/cms-assets.js';
import { XIVIG_COMPONENT_SPECS } from './design-system-specs.js';

export { XIVIG_COMPONENT_SPECS };

function getToastStack() {
    let stack = document.getElementById('xvToastStack');
    if (!stack) {
        stack = document.createElement('div');
        stack.id = 'xvToastStack';
        stack.className = 'xv-toast-stack';
        stack.setAttribute('aria-live', 'polite');
        document.body.appendChild(stack);
    }
    return stack;
}

export function showToast(message, { variant = 'info', title = '', duration = 3800 } = {}) {
    const stack = getToastStack();
    const icons = {
        success: 'bi-check-circle-fill text-success',
        warning: 'bi-exclamation-triangle-fill text-warning',
        danger: 'bi-x-octagon-fill text-danger',
        info: 'bi-info-circle-fill text-primary',
    };
    const safeVariant = ['success', 'warning', 'danger', 'info'].includes(variant) ? variant : 'info';
    const el = document.createElement('div');
    el.className = `xv-toast xv-toast--${safeVariant}`;
    el.setAttribute('role', safeVariant === 'danger' ? 'alert' : 'status');
    el.innerHTML = `
        <i class="bi ${icons[safeVariant]} fs-5 mt-0.5" aria-hidden="true"></i>
        <div class="flex-grow-1 min-w-0">
            ${title ? `<div class="fw-bold small text-main">${escapeHtml(title)}</div>` : ''}
            <div class="extra-small text-muted">${escapeHtml(message)}</div>
        </div>
        <button type="button" class="btn-close btn-close-sm ms-2" aria-label="Dismiss notification"></button>
    `;
    const dismiss = () => {
        el.remove();
    };
    el.querySelector('.btn-close')?.addEventListener('click', dismiss);
    stack.appendChild(el);
    announce(title ? `${title}: ${message}` : message, safeVariant === 'danger' ? 'assertive' : 'polite');
    if (duration > 0) {
        setTimeout(dismiss, duration);
    }
    return { element: el, dismiss };
}

export function renderAvatarHtml({ name = 'XIVIG User', src = '', size = 'md', status = '' } = {}) {
    const initials = String(name)
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('') || 'XU';
    const validSize = ['xs', 'sm', 'md', 'lg', 'xl'].includes(size) ? size : 'md';
    const statusHtml = ['online', 'away', 'busy', 'offline'].includes(status)
        ? `<span class="xv-avatar__status xv-avatar__status--${status}" title="${escapeHtml(status)}" aria-label="${escapeHtml(status)} status"></span>`
        : '';
    const inner = src
        ? `<img src="${escapeHtml(resolveCmsAsset(src, 'avatar-01.jpg'))}" alt="${escapeHtml(name)}">`
        : `<span aria-hidden="true">${escapeHtml(initials)}</span>`;
    return `<span class="xv-avatar xv-avatar--${validSize}" role="img" aria-label="${escapeHtml(name)}">${inner}${statusHtml}</span>`;
}

export function renderSkeletonHtml({ type = 'card', rows = 3 } = {}) {
    if (type === 'circle') {
        return `<div class="d-flex align-items-center gap-3" aria-busy="true" aria-label="Loading content"><div class="xv-skeleton xv-skeleton--circle"></div><div class="flex-grow-1 d-flex flex-column gap-2"><div class="xv-skeleton xv-skeleton--title"></div><div class="xv-skeleton xv-skeleton--text"></div></div></div>`;
    }
    if (type === 'text') {
        return `<div class="d-flex flex-column gap-2" aria-busy="true" aria-label="Loading text">${Array.from({ length: Math.max(1, rows) }).map((_, i) => `<div class="xv-skeleton xv-skeleton--text" style="width: ${i === rows - 1 ? '70%' : '100%'};"></div>`).join('')}</div>`;
    }
    return `<div class="xv-skeleton xv-skeleton--card" aria-busy="true" aria-label="Loading module"></div>`;
}

export function renderEmptyStateHtml({
    icon = 'bi-inbox',
    title = 'No items found',
    description = 'Try adjusting your filters or create a new entry to populate this view.',
    actionLabel = '',
    actionId = '',
} = {}) {
    return `
        <div class="xv-empty-state" role="status">
            <div class="xv-empty-state__icon bg-primary-subtle text-primary mx-auto"><i class="bi ${escapeHtml(icon)}" aria-hidden="true"></i></div>
            <h4 class="h6 fw-bold text-main mb-1">${escapeHtml(title)}</h4>
            <p class="text-muted small mx-auto mb-3" style="max-width: 420px;">${escapeHtml(description)}</p>
            ${actionLabel ? `<button type="button" class="btn btn-primary btn-sm rounded-pill px-4" ${actionId ? `id="${escapeHtml(actionId)}"` : ''}>${escapeHtml(actionLabel)}</button>` : ''}
        </div>
    `;
}

export function renderErrorStateHtml({
    code = 'ERR_SYNC',
    title = 'Unable to load workspace data',
    description = 'Check your connection or retry the request. Sample error state boundary ready.',
    retryLabel = 'Retry Request',
    retryId = '',
} = {}) {
    return `
        <div class="xv-error-state" role="alert">
            <div class="xv-error-state__icon bg-danger-subtle text-danger mx-auto"><i class="bi bi-exclamation-octagon" aria-hidden="true"></i></div>
            <div class="mb-1"><span class="badge bg-danger-subtle text-danger font-monospace extra-small">${escapeHtml(code)}</span></div>
            <h4 class="h6 fw-bold text-main mb-1">${escapeHtml(title)}</h4>
            <p class="text-muted small mx-auto mb-3" style="max-width: 440px;">${escapeHtml(description)}</p>
            ${retryLabel ? `<button type="button" class="btn btn-danger btn-sm rounded-pill px-4" ${retryId ? `id="${escapeHtml(retryId)}"` : ''}><i class="bi bi-arrow-clockwise me-1"></i>${escapeHtml(retryLabel)}</button>` : ''}
        </div>
    `;
}

export function initMultiSelect(container, { options = [], selected = [], placeholder = 'Select options...', onChange = null } = {}) {
    if (!container) return null;
    const selectedSet = new Set(selected);
    let open = false;

    const render = () => {
        const selectedItems = options.filter((o) => selectedSet.has(o.value));
        container.innerHTML = `
            <div class="xv-multiselect">
                <div class="xv-multiselect__control" tabindex="0" role="combobox" aria-haspopup="listbox" aria-expanded="${open}" aria-label="${escapeHtml(placeholder)}">
                    ${selectedItems.length
                        ? selectedItems.map((it) => `
                            <span class="xv-multiselect__chip">
                                <span>${escapeHtml(it.label)}</span>
                                <button type="button" class="xv-multiselect__chip-remove" data-ms-remove="${escapeHtml(it.value)}" aria-label="Remove ${escapeHtml(it.label)}">&times;</button>
                            </span>
                        `).join('')
                        : `<span class="xv-multiselect__placeholder">${escapeHtml(placeholder)}</span>`}
                    <i class="bi bi-chevron-down xv-multiselect__caret extra-small" aria-hidden="true"></i>
                </div>
                <div class="xv-multiselect__menu ${open ? 'is-open' : ''}" role="listbox" aria-multiselectable="true">
                    ${options.map((opt) => {
                        const isSel = selectedSet.has(opt.value);
                        return `
                            <button type="button" class="xv-multiselect__option ${isSel ? 'is-selected' : ''}" role="option" aria-selected="${isSel}" data-ms-opt="${escapeHtml(opt.value)}">
                                <span>${escapeHtml(opt.label)}</span>
                                ${isSel ? '<i class="bi bi-check2" aria-hidden="true"></i>' : ''}
                            </button>
                        `;
                    }).join('')}
                </div>
            </div>
        `;

        const ctrl = container.querySelector('.xv-multiselect__control');
        ctrl?.addEventListener('click', (e) => {
            if (e.target.closest('[data-ms-remove]')) return;
            open = !open;
            render();
        });
        ctrl?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                open = !open;
                render();
            } else if (e.key === 'Escape' && open) {
                open = false;
                render();
            }
        });

        container.querySelectorAll('[data-ms-remove]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                selectedSet.delete(btn.getAttribute('data-ms-remove'));
                if (typeof onChange === 'function') onChange(Array.from(selectedSet));
                render();
            });
        });

        container.querySelectorAll('[data-ms-opt]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const val = btn.getAttribute('data-ms-opt');
                if (selectedSet.has(val)) selectedSet.delete(val);
                else selectedSet.add(val);
                if (typeof onChange === 'function') onChange(Array.from(selectedSet));
                render();
            });
        });
    };

    const outsideClick = (e) => {
        if (open && !container.contains(e.target)) {
            open = false;
            render();
        }
    };
    document.addEventListener('click', outsideClick);
    render();
    return {
        getValue: () => Array.from(selectedSet),
        destroy: () => document.removeEventListener('click', outsideClick),
    };
}

export function buildPaginationWindow(currentPage, totalPages) {
    const total = Math.max(1, Number(totalPages) || 1);
    const page = Math.min(total, Math.max(1, Number(currentPage) || 1));
    if (total <= 7) {
        return Array.from({ length: total }, (_, idx) => idx + 1);
    }
    const items = [1];
    const start = Math.max(2, page - 1);
    const end = Math.min(total - 1, page + 1);
    if (start > 2) items.push('ellipsis-left');
    for (let p = start; p <= end; p += 1) items.push(p);
    if (end < total - 1) items.push('ellipsis-right');
    items.push(total);
    return items;
}

export function renderPaginationHtml({
    page = 1,
    totalPages = 1,
    total = 0,
    startIndex = 0,
    endIndex = 0,
    ariaLabel = 'Paginated navigation',
    compact = true,
    variant = 'standard',
    showSummary = true,
    summaryNoun = 'records',
} = {}) {
    const safeTotalPages = Math.max(1, Number(totalPages) || 1);
    const safePage = Math.min(safeTotalPages, Math.max(1, Number(page) || 1));
    const variantClass = variant === 'pill'
        ? ' xv-pagination--pill'
        : variant === 'soft'
            ? ' xv-pagination--soft'
            : variant === 'grouped'
                ? ' xv-pagination--grouped'
                : '';
    const sizeClass = compact ? ' pagination-sm' : '';
    const windowItems = buildPaginationWindow(safePage, safeTotalPages);

    const itemsHtml = windowItems
        .map((entry) => {
            if (typeof entry !== 'number') {
                return '<li class="page-item page-item--ellipsis" aria-hidden="true"><span class="page-link">&hellip;</span></li>';
            }
            const active = entry === safePage;
            return `
                <li class="page-item${active ? ' active' : ''}">
                    <button type="button" class="page-link" data-page="${entry}" aria-label="Page ${entry}"${active ? ' aria-current="page"' : ''}>${entry}</button>
                </li>
            `;
        })
        .join('');

    const navHtml = `
        <nav aria-label="${escapeHtml(ariaLabel)}">
            <ul class="pagination${sizeClass}${variantClass} mb-0">
                <li class="page-item${safePage <= 1 ? ' disabled' : ''}">
                    <button type="button" class="page-link" data-page="${safePage - 1}" aria-label="Previous page"${safePage <= 1 ? ' disabled aria-disabled="true"' : ''}>
                        <i class="bi bi-chevron-left" aria-hidden="true"></i>
                        <span class="d-none d-sm-inline">Prev</span>
                    </button>
                </li>
                ${itemsHtml}
                <li class="page-item${safePage >= safeTotalPages ? ' disabled' : ''}">
                    <button type="button" class="page-link" data-page="${safePage + 1}" aria-label="Next page"${safePage >= safeTotalPages ? ' disabled aria-disabled="true"' : ''}>
                        <span class="d-none d-sm-inline">Next</span>
                        <i class="bi bi-chevron-right" aria-hidden="true"></i>
                    </button>
                </li>
            </ul>
        </nav>
    `;

    if (!showSummary) return navHtml;

    return `
        <div class="xv-pagination-bar w-100">
            <span class="extra-small text-muted">Showing <strong>${startIndex}-${endIndex}</strong> of <strong>${total}</strong> ${escapeHtml(summaryNoun)}</span>
            ${navHtml}
        </div>
    `;
}

export function mountPagination(containerEl, options, onPageChange) {
    if (!containerEl) return;
    const safeTotalPages = Math.max(1, Number(options?.totalPages) || 1);
    const currentPage = Math.min(safeTotalPages, Math.max(1, Number(options?.page) || 1));
    containerEl.innerHTML = renderPaginationHtml(options);
    containerEl.querySelectorAll('button[data-page]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const nextPage = parseInt(btn.getAttribute('data-page') || '', 10);
            if (nextPage >= 1 && nextPage <= safeTotalPages && nextPage !== currentPage && typeof onPageChange === 'function') {
                onPageChange(nextPage);
            }
        });
    });
}

export const XivigUI = {
    toast: showToast,
    renderAvatarHtml,
    renderSkeletonHtml,
    renderEmptyStateHtml,
    renderErrorStateHtml,
    initMultiSelect,
    buildPaginationWindow,
    renderPaginationHtml,
    mountPagination,
    specs: XIVIG_COMPONENT_SPECS,
};

if (typeof window !== 'undefined') {
    window.XivigUI = XivigUI;
}
