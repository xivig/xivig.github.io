/**
 * XIVIG WCAG 2.2 AA Accessibility Runtime
 * - Screen-reader live region announcer (`polite` & `assertive`)
 * - Form validation error & aria-describedby / aria-invalid association
 * - Modal & Offcanvas focus trap / trigger restoration
 * - Keyboard navigation for custom [role="button"] controls & sidebar arrows
 * - Accessible chart landmark & description enrichment
 */

let a11yInitialized = false;
let errCounter = 0;

export function isReducedMotionPreferred() {
    return typeof window !== 'undefined'
        && typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function ensureAnnouncerNodes() {
    let polite = document.getElementById('xv-a11y-announcer');
    if (!polite) {
        polite = document.createElement('div');
        polite.id = 'xv-a11y-announcer';
        polite.className = 'visually-hidden';
        polite.setAttribute('aria-live', 'polite');
        polite.setAttribute('aria-atomic', 'true');
        document.body.appendChild(polite);
    }

    let assertive = document.getElementById('xv-a11y-assertive');
    if (!assertive) {
        assertive = document.createElement('div');
        assertive.id = 'xv-a11y-assertive';
        assertive.className = 'visually-hidden';
        assertive.setAttribute('role', 'alert');
        assertive.setAttribute('aria-live', 'assertive');
        assertive.setAttribute('aria-atomic', 'true');
        document.body.appendChild(assertive);
    }

    return { polite, assertive };
}

/**
 * Announces status updates or validation errors to assistive technology.
 */
export function announce(message, priority = 'polite') {
    if (!message || typeof document === 'undefined' || !document.body) return;
    const text = String(message).trim();
    if (!text) return;

    const { polite, assertive } = ensureAnnouncerNodes();
    const target = priority === 'assertive' ? assertive : polite;
    target.textContent = '';
    const schedule = typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame
        : (fn) => setTimeout(fn, 16);
    schedule(() => {
        target.textContent = text;
    });
}

/**
 * Associates invalid controls with their visible feedback element via aria-describedby & aria-invalid.
 */
export function syncFormErrors(root = document) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    const controls = root.querySelectorAll('.form-control, .form-select, .form-check-input, textarea');
    controls.forEach((ctrl) => {
        const hasInvalidClass = ctrl.classList.contains('is-invalid');
        const feedback =
            ctrl.parentElement?.querySelector('.invalid-feedback') ||
            ctrl.closest('.input-group')?.parentElement?.querySelector('.invalid-feedback');

        if (hasInvalidClass) {
            ctrl.setAttribute('aria-invalid', 'true');
            if (feedback) {
                if (!feedback.id) {
                    errCounter += 1;
                    feedback.id = `xv-field-error-${errCounter}`;
                }
                const prev = (ctrl.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
                if (!prev.includes(feedback.id)) {
                    ctrl.setAttribute('aria-describedby', [...prev, feedback.id].join(' '));
                }
            }
        } else if (ctrl.getAttribute('aria-invalid') === 'true') {
            ctrl.removeAttribute('aria-invalid');
        }
    });
}

function inferChartLabel(el) {
    const explicit = el.getAttribute('aria-label') || el.getAttribute('data-chart-label');
    if (explicit) return explicit.trim();

    const card = el.closest('.card, .xv-chart-wrapper, .dashboard-widget');
    const heading = card?.querySelector('.card-title, .card-header h2, .card-header h3, .card-header h4, .card-header h5, h2, h3, h4, h5, h6');
    const titleText = heading?.textContent?.trim();
    if (titleText) return `${titleText} interactive chart`;

    const rawId = (el.id || 'data visualization')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[-_]+/g, ' ')
        .trim();
    return `${rawId} chart`;
}

/**
 * Ensures chart containers expose descriptive ARIA roles, labels, and summaries for screen readers.
 */
export function enhanceAccessibleCharts(root = document) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    const selectors = [
        '.apexcharts-canvas',
        'canvas.chartjs',
        '.highcharts-container',
        '.echart',
        '.apex-chart',
        '.chart-box',
        '#activities-chart',
        '#deployment-chart',
        '#health-chart',
        '#productSalesTrendChart',
        '#categoryDonutChart',
    ].join(', ');

    root.querySelectorAll(selectors).forEach((el) => {
        const label = inferChartLabel(el);
        if (el.tagName === 'CANVAS') {
            if (!el.hasAttribute('role')) el.setAttribute('role', 'img');
            if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', label);
            if (!el.textContent.trim()) {
                el.textContent = label;
            }
        } else {
            if (!el.hasAttribute('role')) el.setAttribute('role', 'region');
            if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', label);
        }
    });
}

function setupModalFocusManagement() {
    const triggerStack = [];

    document.addEventListener('show.bs.modal', (e) => {
        const active = document.activeElement;
        if (active && active !== document.body) {
            triggerStack.push({ target: e.target, trigger: active });
        }
        e.target?.setAttribute?.('aria-modal', 'true');
    });

    document.addEventListener('shown.bs.modal', (e) => {
        const modal = e.target;
        if (!modal) return;
        const focusTarget = modal.querySelector('[autofocus], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), .btn-primary, .btn-close');
        if (focusTarget && typeof focusTarget.focus === 'function') {
            focusTarget.focus({ preventScroll: true });
        }
        const heading = modal.querySelector('.modal-title');
        if (heading?.textContent?.trim()) {
            announce(`Dialog opened: ${heading.textContent.trim()}`);
        }
    });

    document.addEventListener('hidden.bs.modal', (e) => {
        for (let i = triggerStack.length - 1; i >= 0; i -= 1) {
            if (triggerStack[i].target === e.target) {
                const { trigger } = triggerStack.splice(i, 1)[0];
                if (trigger && document.contains(trigger) && typeof trigger.focus === 'function') {
                    trigger.focus({ preventScroll: true });
                }
                break;
            }
        }
    });
}

function setupKeyboardNavigation() {
    // Custom clickable [role="button"] elements (Enter & Space activation)
    document.addEventListener('keydown', (e) => {
        const target = e.target;
        if (!target || target.tagName === 'BUTTON' || target.tagName === 'A' || target.tagName === 'INPUT') return;

        if (target.getAttribute('role') === 'button' && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            target.click();
        }
    });

    // Arrow key navigation inside sidebar accordion menu
    const menu = document.getElementById('accordion-menu');
    menu?.addEventListener('keydown', (e) => {
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
        const currentLink = e.target.closest('a.sidebar__link, a.sidebar__sub-link');
        if (!currentLink) return;

        const visibleLinks = Array.from(menu.querySelectorAll('a.sidebar__link, a.sidebar__sub-link'))
            .filter((el) => el.offsetParent !== null && !el.closest('.sidebar__submenu-wrapper:not(.sidebar__item.show > .sidebar__submenu-wrapper)'));
        if (!visibleLinks.length) return;

        const idx = visibleLinks.indexOf(currentLink);
        if (idx === -1) return;

        e.preventDefault();
        let nextIdx = idx;
        if (e.key === 'ArrowDown') nextIdx = (idx + 1) % visibleLinks.length;
        else if (e.key === 'ArrowUp') nextIdx = (idx - 1 + visibleLinks.length) % visibleLinks.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = visibleLinks.length - 1;

        visibleLinks[nextIdx]?.focus();
    });
}

export function initAccessibility() {
    if (a11yInitialized || typeof document === 'undefined') return;
    a11yInitialized = true;

    ensureAnnouncerNodes();
    syncFormErrors(document);
    enhanceAccessibleCharts(document);
    setupModalFocusManagement();
    setupKeyboardNavigation();

    // Keep dynamic forms and charts accessible as sections render
    document.addEventListener('input', (e) => {
        const ctrl = e.target;
        if (ctrl?.matches?.('.form-control, .form-select, .form-check-input, textarea')) {
            syncFormErrors(ctrl.form || ctrl.parentElement || document);
        }
    });

    document.addEventListener('change', (e) => {
        const ctrl = e.target;
        if (ctrl?.matches?.('.form-control, .form-select, .form-check-input, textarea')) {
            syncFormErrors(ctrl.form || ctrl.parentElement || document);
        }
    });

    document.addEventListener('submit', (e) => {
        const form = e.target;
        if (!form) return;
        setTimeout(() => {
            syncFormErrors(form);
            const firstInvalid = form.querySelector('.is-invalid, :invalid');
            if (firstInvalid) {
                announce('Form contains validation errors. Please review highlighted fields.', 'assertive');
            }
        }, 0);
    }, true);

    const observer = new MutationObserver(() => {
        enhanceAccessibleCharts(document);
    });
    if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
    }

    window.XivigA11y = {
        announce,
        syncFormErrors,
        enhanceAccessibleCharts,
        isReducedMotionPreferred,
    };
}
