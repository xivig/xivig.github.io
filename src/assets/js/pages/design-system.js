/**
 * XIVIG Unified Design System Explorer Controller
 * Interactive playground & 25-component specification matrix.
 */
import ApexCharts from 'apexcharts';
import { escapeHtml } from '../core/security.js';
import {
    XivigUI,
    XIVIG_COMPONENT_SPECS,
    showToast,
    initMultiSelect,
    mountPagination,
    renderAvatarHtml,
    renderSkeletonHtml,
    renderEmptyStateHtml,
    renderErrorStateHtml,
} from '../components/ui-kit.js';

export function initDesignSystemPage() {
    const root = document.getElementById('designSystemRoot');
    if (!root) return;

    // 1. Live MultiSelect (#3)
    const msTarget = document.getElementById('dsMultiSelectDemo');
    const msOutput = document.getElementById('dsMultiSelectValue');
    if (msTarget) {
        initMultiSelect(msTarget, {
            options: [
                { value: 'design', label: 'Design Tokens' },
                { value: 'a11y', label: 'WCAG 2.2 AA' },
                { value: 'dark', label: 'Obsidian Dark' },
                { value: 'charts', label: 'ApexCharts' },
                { value: 'rbac', label: 'RBAC Guards' },
            ],
            selected: ['design', 'a11y'],
            placeholder: 'Select capabilities...',
            onChange: (vals) => {
                if (msOutput) msOutput.textContent = vals.length ? vals.join(', ') : 'none';
            },
        });
    }

    // 2. Live Avatar Group (#11)
    const avatarSlot = document.getElementById('dsAvatarGroupDemo');
    if (avatarSlot) {
        avatarSlot.innerHTML = [
            renderAvatarHtml({ name: 'Marcus Architect', src: 'images/avatar-01.jpg', size: 'md', status: 'online' }),
            renderAvatarHtml({ name: 'Sarah Chen', src: 'images/avatar-02.jpg', size: 'md', status: 'away' }),
            renderAvatarHtml({ name: 'Julian Vance', src: 'images/avatar-03.jpg', size: 'md', status: 'busy' }),
            renderAvatarHtml({ name: 'Elena Vance', size: 'md', status: 'online' }),
        ].join('');
    }

    // 3. Toast Triggers (#8)
    root.querySelectorAll('[data-ds-toast]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const variant = btn.getAttribute('data-ds-toast') || 'info';
            const titles = {
                success: 'Component Synced',
                info: 'Design Token Audit',
                warning: 'Contrast Warning Sample',
                danger: 'Validation Blocked',
            };
            showToast(`Triggered "${variant}" accessible toast from XivigUI.toast().`, {
                variant,
                title: titles[variant] || 'Notification',
            });
        });
    });

    // 4. Button Loading Toggle (#1)
    const loadingBtn = document.getElementById('dsLoadingBtn');
    loadingBtn?.addEventListener('click', () => {
        if (loadingBtn.classList.contains('is-loading')) return;
        const orig = loadingBtn.innerHTML;
        loadingBtn.classList.add('is-loading');
        loadingBtn.setAttribute('aria-busy', 'true');
        loadingBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1.5" aria-hidden="true"></span>Saving...';
        setTimeout(() => {
            loadingBtn.classList.remove('is-loading');
            loadingBtn.removeAttribute('aria-busy');
            loadingBtn.innerHTML = orig;
            showToast('Button loading state completed cleanly.', { variant: 'success', title: 'Action Complete' });
        }, 1100);
    });

    // 5. Chart Wrapper (#22) with State Switcher (Data / Loading / Empty / Error)
    const chartCanvas = document.getElementById('dsChartWrapperBody');
    let dsChart = null;
    const renderChartState = (mode = 'data') => {
        if (!chartCanvas) return;
        if (dsChart) {
            dsChart.destroy();
            dsChart = null;
        }
        if (mode === 'loading') {
            chartCanvas.innerHTML = renderSkeletonHtml({ type: 'circle' }) + '<div class="mt-3">' + renderSkeletonHtml({ type: 'text', rows: 4 }) + '</div>';
            return;
        }
        if (mode === 'empty') {
            chartCanvas.innerHTML = renderEmptyStateHtml({
                icon: 'bi-bar-chart',
                title: 'No telemetry points in selected range',
                description: 'Reset date filter or switch back to Loaded Data to render ApexCharts series.',
                actionLabel: 'Load Sample Series',
                actionId: 'dsChartRestoreEmptyBtn',
            });
            document.getElementById('dsChartRestoreEmptyBtn')?.addEventListener('click', () => renderChartState('data'));
            return;
        }
        if (mode === 'error') {
            chartCanvas.innerHTML = renderErrorStateHtml({
                code: 'ERR_TELEMETRY_TIMEOUT',
                title: 'Chart data feed failed to respond',
                description: 'Click Retry below to test recovery back to the active ApexCharts series.',
                retryLabel: 'Retry Query',
                retryId: 'dsChartRetryBtn',
            });
            document.getElementById('dsChartRetryBtn')?.addEventListener('click', () => renderChartState('data'));
            return;
        }

        const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
        chartCanvas.innerHTML = '<div id="dsApexChartTarget" style="min-height: 220px;"></div>';
        const target = document.getElementById('dsApexChartTarget');
        if (target) {
            dsChart = new ApexCharts(target, {
                series: [{ name: 'Component Reuse %', data: [62, 71, 78, 84, 91, 96] }],
                chart: { type: 'area', height: 220, toolbar: { show: false }, background: 'transparent', fontFamily: 'Inter, sans-serif' },
                colors: ['#4059E8'],
                stroke: { curve: 'smooth', width: 2.5 },
                fill: { type: 'gradient', gradient: { opacityFrom: 0.32, opacityTo: 0.04 } },
                dataLabels: { enabled: false },
                xaxis: { categories: ['Spr 1', 'Spr 2', 'Spr 3', 'Spr 4', 'Spr 5', 'v1.1'], labels: { style: { colors: isDark ? '#94A3B8' : '#64748B' } } },
                yaxis: { labels: { style: { colors: isDark ? '#94A3B8' : '#64748B' } } },
                grid: { borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E6EBF3', strokeDashArray: 4 },
                tooltip: { theme: isDark ? 'dark' : 'light' },
            });
            dsChart.render();
        }
    };

    root.querySelectorAll('[data-ds-chart-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const mode = btn.getAttribute('data-ds-chart-mode') || 'data';
            root.querySelectorAll('[data-ds-chart-mode]').forEach((b) => {
                b.classList.toggle('btn-primary', b === btn);
                b.classList.toggle('btn-outline-secondary', b !== btn);
            });
            renderChartState(mode);
        });
    });
    renderChartState('data');
    window.addEventListener('themeChanged', () => renderChartState('data'));

    // 6. Error-State Retry Demo (#25)
    document.getElementById('dsDemoRetryBtn')?.addEventListener('click', () => {
        showToast('Error boundary retry handler executed cleanly.', { variant: 'info', title: 'Retry Triggered' });
    });

    // 7. Full 25-Component Specification Matrix Filter
    const matrixRoot = document.getElementById('dsComponentMatrix');
    const searchInput = document.getElementById('dsSpecSearchInput');
    let activeCategory = 'all';

    const renderMatrix = () => {
        if (!matrixRoot) return;
        const q = (searchInput?.value || '').trim().toLowerCase();
        const items = XIVIG_COMPONENT_SPECS.filter((c) => {
            if (activeCategory !== 'all' && c.category !== activeCategory) return false;
            if (q && !`${c.id} ${c.name} ${c.category} ${c.variants} ${c.states} ${c.accessibility}`.toLowerCase().includes(q)) return false;
            return true;
        });

        if (items.length === 0) {
            matrixRoot.innerHTML = renderEmptyStateHtml({
                icon: 'bi-search',
                title: 'No matching component specification',
                description: 'Clear your keyword or category filter to browse all 25 reusable components.',
                actionLabel: 'Reset Filter',
                actionId: 'dsResetSpecFilterBtn',
            });
            document.getElementById('dsResetSpecFilterBtn')?.addEventListener('click', () => {
                activeCategory = 'all';
                if (searchInput) searchInput.value = '';
                root.querySelectorAll('[data-ds-spec-cat]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-ds-spec-cat') === 'all'));
                renderMatrix();
            });
            return;
        }

        matrixRoot.innerHTML = `
            <div class="row g-3">
                ${items.map((c) => `
                    <div class="col-md-6">
                        <div class="xv-card h-100 d-flex flex-column p-4">
                            <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                                <div>
                                    <span class="badge bg-primary-subtle text-primary rounded-pill extra-small me-1">#${c.id}</span>
                                    <span class="badge bg-secondary-subtle text-main rounded-pill extra-small">${escapeHtml(c.category)}</span>
                                </div>
                                <a href="${escapeHtml(c.page)}" class="btn btn-ghost btn-sm px-2 py-0.5 extra-small fw-semibold">
                                    Live Demo <i class="bi bi-arrow-up-right ms-0.5"></i>
                                </a>
                            </div>
                            <h4 class="h6 fw-bold text-main mb-2">${escapeHtml(c.name)}</h4>
                            <div class="extra-small mb-1.5"><strong class="text-main">Variants:</strong> <span class="text-muted">${escapeHtml(c.variants)}</span></div>
                            <div class="extra-small mb-1.5"><strong class="text-main">States:</strong> <span class="text-muted">${escapeHtml(c.states)}</span></div>
                            <div class="extra-small mb-3"><strong class="text-main">Accessibility:</strong> <span class="text-muted">${escapeHtml(c.accessibility)}</span></div>
                            <pre class="p-2.5 rounded-3 border font-monospace extra-small text-main mb-0 mt-auto overflow-auto" style="background: var(--bg-subtle); white-space: pre-wrap;">${escapeHtml(c.example)}</pre>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    };

    root.querySelectorAll('[data-ds-spec-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
            activeCategory = btn.getAttribute('data-ds-spec-cat') || 'all';
            root.querySelectorAll('[data-ds-spec-cat]').forEach((b) => {
                b.classList.toggle('btn-primary', b === btn);
                b.classList.toggle('btn-outline-secondary', b !== btn);
            });
            renderMatrix();
        });
    });
    searchInput?.addEventListener('input', renderMatrix);
    renderMatrix();

    // 6. Live Interactive Pagination (#17)
    const pagerHost = document.getElementById('dsPaginationDemo');
    let demoPage = 6;
    let demoVariant = 'standard';
    const renderPager = () => {
        if (!pagerHost) return;
        const startIdx = (demoPage - 1) * 10 + 1;
        const endIdx = Math.min(176, demoPage * 10);
        mountPagination(
            pagerHost,
            {
                page: demoPage,
                totalPages: 18,
                total: 176,
                startIndex: startIdx,
                endIndex: endIdx,
                ariaLabel: 'Design System demo pagination',
                compact: false,
                variant: demoVariant,
                showSummary: true,
                summaryNoun: 'component benchmarks',
            },
            (next) => {
                demoPage = next;
                renderPager();
            }
        );
    };
    root.querySelectorAll('[data-ds-page-variant]').forEach((btn) => {
        btn.addEventListener('click', () => {
            demoVariant = btn.getAttribute('data-ds-page-variant') || 'standard';
            root.querySelectorAll('[data-ds-page-variant]').forEach((b) => {
                const active = b === btn;
                b.classList.toggle('active', active);
                b.classList.toggle('btn-primary', active);
                b.classList.toggle('btn-outline-primary', !active);
            });
            renderPager();
        });
    });
    renderPager();

    // Ensure global reference exists cleanly
    void XivigUI;
}
