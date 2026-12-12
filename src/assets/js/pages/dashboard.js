import {
    DashboardDataProvider,
    DashboardShell,
    computeDateFilterContext,
    setWidgetAccessibleTable,
    setWidgetState,
} from '../core/dashboard-engine.js';
import { escapeHtml, sanitizeCssClass } from '../core/security.js';

let apexPromise = null;
const loadApexCharts = () => {
    if (!apexPromise) {
        apexPromise = import('apexcharts').then((m) => m.default);
    }
    return apexPromise;
};

let revenueChartInstance = null;
let velocityChartInstance = null;
let healthChartInstance = null;
let latestData = null;
let latestFilterCtx = null;
let v1Mounted = false;

function formatNumber(n, prefix = '') {
    return `${prefix}${Math.round(n).toLocaleString('en-US')}`;
}

export const initDashboard = async () => {
    const grid = document.getElementById('dashboardV1Grid');
    if (!grid || v1Mounted) return;
    v1Mounted = true;

    const statusBadgeClass = (status) => {
        if (status === 'Paid') return 'bg-success-subtle text-success';
        if (status === 'Pending') return 'bg-warning-subtle text-warning';
        return 'bg-danger-subtle text-danger';
    };

    const renderTransactions = (transactions = []) => {
        const tbody = document.getElementById('recentTransactionsBody');
        const filterVal = document.getElementById('txnStatusFilter')?.value || 'all';
        if (!tbody) return;

        const rows = filterVal === 'all' ? transactions : transactions.filter((t) => t.status === filterVal);
        if (rows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">No transactions match the selected filter.</td></tr>';
            return;
        }

        tbody.innerHTML = rows
            .map(
                (t) => `
            <tr>
                <td><code>${escapeHtml(t.id)}</code></td>
                <td class="fw-semibold text-main">${escapeHtml(t.customer)}</td>
                <td class="text-muted">${escapeHtml(t.item)}</td>
                <td class="text-muted">${escapeHtml(t.date)}</td>
                <td class="text-end fw-bold text-main">$${Number(t.amount || 0).toLocaleString('en-US')}</td>
                <td><span class="badge rounded-pill ${statusBadgeClass(t.status)}">${escapeHtml(t.status)}</span></td>
            </tr>`
            )
            .join('');
    };

    const renderWidgetsText = (data, filterCtx) => {
        const scale = filterCtx.scaleFactor;
        const kpis = data.kpis || {};
        const setKpi = (idPrefix, item, scaleMetric = true) => {
            const valEl = document.getElementById(`${idPrefix}Value`);
            const trendEl = document.getElementById(`${idPrefix}Trend`);
            const ctxEl = document.getElementById(`${idPrefix}Context`);
            if (!item) return;
            const val = scaleMetric ? item.baseValue * scale : item.baseValue;
            if (valEl) valEl.textContent = formatNumber(val, item.prefix || '');
            if (trendEl) trendEl.textContent = item.trend || '';
            if (ctxEl) ctxEl.textContent = `${item.context || ''} (${filterCtx.label})`;
        };

        setKpi('kpiRevenue', kpis.revenue, true);
        setKpi('kpiUsers', kpis.users, true);
        setKpi('kpiOrders', kpis.orders, true);
        setKpi('kpiProjects', kpis.projects, false);

        const pStats = data.projectStats || {};
        const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = String(val); };
        setText('projCompletedVal', Math.round((pStats.completed || 0) * scale));
        setText('projProgressVal', pStats.inProgress ?? 0);
        setText('projPlannedVal', pStats.planned ?? 0);
        setText('projRiskVal', pStats.atRisk ?? 0);

        const health = data.systemHealth || {};
        setText('healthCpuVal', `${health.cpuLoad ?? 0}%`);
        setText('healthMemVal', `${health.memoryUsage ?? 0}%`);
        setText('healthLatVal', `${health.latencyMs ?? 0}ms`);

        const timelineList = document.getElementById('activityTimelineList');
        if (timelineList) {
            timelineList.innerHTML = (data.activityTimeline || [])
                .map(
                    (act) => `
                <li class="d-flex align-items-start gap-3">
                    <div class="rounded-circle bg-${escapeHtml(act.badge || 'primary')}-subtle text-${escapeHtml(act.badge || 'primary')} d-flex align-items-center justify-content-center flex-shrink-0" style="width: 34px; height: 34px;">
                        <i class="bi ${sanitizeCssClass(act.icon, 'bi-circle')}" aria-hidden="true"></i>
                    </div>
                    <div class="flex-grow-1">
                        <div class="d-flex justify-content-between align-items-center gap-2">
                            <span class="fw-semibold text-main small">${escapeHtml(act.title)}</span>
                            <span class="extra-small text-muted flex-shrink-0">${escapeHtml(act.time)}</span>
                        </div>
                        <p class="extra-small text-muted mb-0">${escapeHtml(act.detail)}</p>
                    </div>
                </li>`
                )
                .join('');
        }

        renderTransactions(data.recentTransactions || []);

        const alertsList = document.getElementById('dashboardAlertsList');
        if (alertsList) {
            alertsList.innerHTML = (data.notifications || [])
                .map(
                    (n) => `
                <div class="p-2.5 rounded-3 border d-flex align-items-start justify-content-between gap-2 dashboard-alert-item">
                    <div class="d-flex align-items-start gap-2">
                        <span class="badge bg-${escapeHtml(n.severity || 'info')}-subtle text-${escapeHtml(n.severity || 'info')} rounded-pill mt-0.5">${escapeHtml(n.severity)}</span>
                        <div>
                            <div class="fw-semibold text-main small">${escapeHtml(n.title)}</div>
                            <div class="extra-small text-muted">${escapeHtml(n.detail)} &bull; ${escapeHtml(n.time)}</div>
                        </div>
                    </div>
                    <button type="button" class="btn btn-sm btn-link text-muted p-0 dismiss-alert-btn" aria-label="Dismiss alert" title="Dismiss">
                        <i class="bi bi-x-lg" aria-hidden="true"></i>
                    </button>
                </div>`
                )
                .join('');

            alertsList.querySelectorAll('.dismiss-alert-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    btn.closest('.dashboard-alert-item')?.remove();
                });
            });
        }
    };

    const renderChartsAndWidgets = async (data, filterCtx, skipText = false) => {
        if (!skipText) {
            renderWidgetsText(data, filterCtx);
        }
        const ApexCharts = await loadApexCharts();
        const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
        const scale = filterCtx.scaleFactor;
        const sliceCount = filterCtx.sliceCount;

        // 2. Revenue & Orders Area Chart
        const revWidget = grid.querySelector('[data-widget-id="revenue-orders"]');
        const activitiesEl = document.getElementById('activities-chart');
        const seriesSrc = data.revenueOrdersSeries || {};
        const labels = (seriesSrc.labels || []).slice(-sliceCount);
        const revData = (seriesSrc.revenueK || []).slice(-sliceCount).map((v) => Math.round(v * (0.75 + scale * 0.25)));
        const ordData = (seriesSrc.ordersCount || []).slice(-sliceCount).map((v) => Math.round(v * (0.75 + scale * 0.25)));

        if (activitiesEl && labels.length) {
            if (revenueChartInstance) revenueChartInstance.destroy();
            revenueChartInstance = new ApexCharts(activitiesEl, {
                series: [
                    { name: 'Revenue ($k)', data: revData },
                    { name: 'Orders', data: ordData },
                ],
                chart: { height: 310, type: 'area', toolbar: { show: false }, zoom: { enabled: false }, animations: { enabled: false } },
                colors: ['#4059E8', '#20C5D7'],
                fill: {
                    type: 'gradient',
                    gradient: { shadeIntensity: 1, opacityFrom: 0.25, opacityTo: 0.03, stops: [0, 95, 100] },
                },
                stroke: { curve: 'smooth', width: 2.5 },
                xaxis: {
                    categories: labels,
                    labels: { style: { colors: isDark ? '#9398A6' : '#667085', fontSize: '12px' } },
                },
                yaxis: {
                    labels: { style: { colors: isDark ? '#9398A6' : '#667085', fontSize: '12px' } },
                },
                legend: { position: 'top', horizontalAlign: 'right', labels: { colors: isDark ? '#9398A6' : '#667085' } },
                grid: { borderColor: isDark ? '#252834' : '#E5EAF2', strokeDashArray: 4 },
                tooltip: { shared: true, intersect: false, theme: isDark ? 'dark' : 'light' },
            });
            revenueChartInstance.render();

            setWidgetAccessibleTable(
                revWidget,
                'Revenue and Orders by Period',
                ['Period', 'Revenue ($k)', 'Orders'],
                labels.map((lbl, idx) => [lbl, revData[idx], ordData[idx]])
            );
        }

        // 3. Project Statistics & Velocity Sparkline
        const projWidget = grid.querySelector('[data-widget-id="project-stats"]');
        const pStats = data.projectStats || {};
        const deployEl = document.getElementById('deployment-chart');
        const sparkData = (pStats.velocitySparkline || []).slice(-sliceCount);
        if (deployEl && sparkData.length) {
            if (velocityChartInstance) velocityChartInstance.destroy();
            velocityChartInstance = new ApexCharts(deployEl, {
                series: [{ name: 'Velocity', data: sparkData }],
                chart: { type: 'bar', width: 140, height: 56, sparkline: { enabled: true }, animations: { enabled: false } },
                plotOptions: { bar: { columnWidth: '68%', borderRadius: 3 } },
                colors: ['#4059E8'],
                tooltip: { enabled: true, theme: isDark ? 'dark' : 'light' },
            });
            velocityChartInstance.render();
        }
        setWidgetAccessibleTable(projWidget, 'Project Statistics Breakdown', ['Status', 'Count'], [
            ['Completed', Math.round((pStats.completed || 0) * scale)],
            ['In Progress', pStats.inProgress ?? 0],
            ['Planned', pStats.planned ?? 0],
            ['At Risk', pStats.atRisk ?? 0],
        ]);

        // 4. System Health Radial Chart
        const healthWidget = grid.querySelector('[data-widget-id="system-health"]');
        const health = data.systemHealth || {};
        const healthEl = document.getElementById('health-chart');

        if (healthEl) {
            if (healthChartInstance) healthChartInstance.destroy();
            healthChartInstance = new ApexCharts(healthEl, {
                series: [health.cpuLoad ?? 0, health.memoryUsage ?? 0, health.errorRate ?? 0, health.availability ?? 0],
                chart: { type: 'radialBar', height: 270, toolbar: { show: false }, animations: { enabled: false } },
                plotOptions: {
                    radialBar: {
                        hollow: { size: '42%' },
                        track: { margin: 7, background: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9' },
                        dataLabels: {
                            name: { fontSize: '12px', color: isDark ? '#9398A6' : '#667085' },
                            value: { fontSize: '20px', fontWeight: 700, color: isDark ? '#F3F4F6' : '#111827', formatter: (v) => `${v}%` },
                            total: {
                                show: true,
                                label: 'Sample Health',
                                fontSize: '11px',
                                color: '#087B55',
                                formatter: () => `${health.availability ?? 99}%`,
                            },
                        },
                    },
                },
                colors: ['#4059E8', '#20C5D7', '#EF4444', '#12B981'],
                labels: ['CPU Load', 'Memory', 'Error Rate', 'Availability'],
                stroke: { lineCap: 'round' },
            });
            healthChartInstance.render();
        }
        setWidgetAccessibleTable(healthWidget, 'System Health Metrics', ['Metric', 'Value'], [
            ['CPU Load', `${health.cpuLoad ?? 0}%`],
            ['Memory Usage', `${health.memoryUsage ?? 0}%`],
            ['Error Rate', `${health.errorRate ?? 0}%`],
            ['Availability (Sample)', `${health.availability ?? 0}%`],
            ['Latency', `${health.latencyMs ?? 0}ms`],
        ]);
    };

    document.getElementById('txnStatusFilter')?.addEventListener('change', () => {
        if (latestData) renderTransactions(latestData.recentTransactions || []);
    });

    window.addEventListener('xivig:theme-change', () => {
        if (latestData && latestFilterCtx) {
            renderChartsAndWidgets(latestData, latestFilterCtx);
        }
    });

    const shell = new DashboardShell({
        dashboardId: 'dashboard-v1',
        title: 'Dashboard v1 - Executive Overview',
        gridSelector: '#dashboardV1Grid',
        onLoad: async (filter) => {
            const widgets = Array.from(grid.querySelectorAll('[data-widget-id]'));
            const filterCtx = computeDateFilterContext(filter);
            latestFilterCtx = filterCtx;

            try {
                // Start ApexCharts chunk fetch in parallel with JSON data fetch
                loadApexCharts();
                const data = await DashboardDataProvider.load('dashboard-v1', filter);
                if (data?.empty) {
                    latestData = null;
                    widgets.forEach((w) =>
                        setWidgetState(w, 'empty', {
                            message: 'No executive overview records found for this filter.',
                            onReset: () => {
                                const stateSelect = document.getElementById('dashboardStatePreview');
                                if (stateSelect) stateSelect.value = 'normal';
                                shell.filter.simulateState = 'normal';
                                shell.refresh();
                            },
                        })
                    );
                    return;
                }

                latestData = data;
                widgets.forEach((w) => setWidgetState(w, 'ready'));
                renderWidgetsText(data, filterCtx);
                await renderChartsAndWidgets(data, filterCtx, true);
            } catch (err) {
                widgets.forEach((w) =>
                    setWidgetState(w, 'error', {
                        message: err?.message || 'Failed to load dashboard data.',
                        onRetry: () => {
                            const stateSelect = document.getElementById('dashboardStatePreview');
                            if (stateSelect) stateSelect.value = 'normal';
                            shell.filter.simulateState = 'normal';
                            shell.refresh();
                        },
                    })
                );
            }
        },
        getExportSections: () => {
            if (!latestData || !latestFilterCtx) {
                return [{ title: 'Executive Overview', columns: ['Status'], rows: [['No data loaded']] }];
            }
            const scale = latestFilterCtx.scaleFactor;
            const sliceCount = latestFilterCtx.sliceCount;
            const k = latestData.kpis || {};
            const series = latestData.revenueOrdersSeries || {};
            const labels = (series.labels || []).slice(-sliceCount);
            const revData = (series.revenueK || []).slice(-sliceCount).map((v) => Math.round(v * (0.75 + scale * 0.25)));
            const ordData = (series.ordersCount || []).slice(-sliceCount).map((v) => Math.round(v * (0.75 + scale * 0.25)));

            return [
                {
                    title: 'Executive KPIs',
                    columns: ['Metric', 'Value', 'Trend'],
                    rows: [
                        ['Total Revenue', formatNumber((k.revenue?.baseValue || 0) * scale, '$'), k.revenue?.trend || ''],
                        ['Active Users', formatNumber((k.users?.baseValue || 0) * scale), k.users?.trend || ''],
                        ['Total Orders', formatNumber((k.orders?.baseValue || 0) * scale), k.orders?.trend || ''],
                        ['Active Projects', String(k.projects?.baseValue || 0), k.projects?.trend || ''],
                    ],
                },
                {
                    title: 'Revenue and Orders',
                    columns: ['Period', 'Revenue ($k)', 'Orders'],
                    rows: labels.map((l, i) => [l, revData[i], ordData[i]]),
                },
                {
                    title: 'Recent Transactions',
                    columns: ['ID', 'Customer', 'Item', 'Date', 'Amount', 'Status'],
                    rows: (latestData.recentTransactions || []).map((t) => [t.id, t.customer, t.item, t.date, t.amount, t.status]),
                },
            ];
        },
    });

    await shell.mount();
};
