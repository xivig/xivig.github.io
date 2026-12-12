import {
    DashboardDataProvider,
    DashboardShell,
    computeDateFilterContext,
    setWidgetAccessibleTable,
    setWidgetState,
} from '../core/dashboard-engine.js';

let ChartCtor = null;
let ApexCtor = null;
let libsPromise = null;
const loadChartLibs = () => {
    if (!libsPromise) {
        libsPromise = Promise.all([
            import('chart.js/auto').then((m) => { ChartCtor = m.default; }),
            import('apexcharts').then((m) => { ApexCtor = m.default; }),
        ]);
    }
    return libsPromise;
};

const chartInstances = new Map();
const apexInstances = new Map();
let latestData = null;
let latestFilterCtx = null;
let v2Mounted = false;

function mountChartJs(canvasId, config) {
    const el = document.getElementById(canvasId);
    if (!el || !ChartCtor) return null;
    if (chartInstances.has(canvasId)) {
        chartInstances.get(canvasId).destroy();
    }
    const opts = { ...config.options, animation: false };
    const inst = new ChartCtor(el, { ...config, options: opts });
    chartInstances.set(canvasId, inst);
    return inst;
}

function mountApex(containerId, config) {
    const el = document.getElementById(containerId);
    if (!el || !ApexCtor) return null;
    if (apexInstances.has(containerId)) {
        apexInstances.get(containerId).destroy();
    }
    const chartCfg = { ...config.chart, animations: { enabled: false } };
    const inst = new ApexCtor(el, { ...config, chart: chartCfg });
    apexInstances.set(containerId, inst);
    inst.render();
    return inst;
}

/**
 * Dashboard v2 Module — Advanced Analytics
 * Renders Customer Segmentation, Traffic Sources, Acquisition Trend,
 * Regional Distribution, Programming Languages, Device Analytics, and Model Comparisons.
 */
export const initDashboardV2 = async () => {
    const grid = document.getElementById('dashboardV2Grid');
    if (!grid || v2Mounted) return;
    v2Mounted = true;

    const renderAnalytics = (data, filterCtx) => {
        const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
        const textColor = isDark ? '#9398A6' : '#475569';
        const gridColor = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.08)';
        const scale = filterCtx.scaleFactor;
        const sliceCount = filterCtx.sliceCount;

        // 1. Top Radial Gauges
        (data.summaryGauges || []).forEach((g) => {
            const labelEl = document.getElementById(`${g.id}Label`);
            const metaEl = document.getElementById(`${g.id}Meta`);
            if (labelEl) labelEl.textContent = g.label;
            if (metaEl) metaEl.textContent = g.meta;

            mountApex(g.id, {
                series: [Math.min(100, Math.round(g.value * (0.85 + scale * 0.15)))],
                colors: [g.color || '#4059E8'],
                chart: { height: 210, type: 'radialBar', sparkline: { enabled: true } },
                plotOptions: {
                    radialBar: {
                        startAngle: -135,
                        endAngle: 135,
                        hollow: { size: '70%' },
                        track: { background: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0', strokeWidth: '97%', margin: 5 },
                        dataLabels: {
                            name: { show: false },
                            value: {
                                offsetY: 10,
                                fontSize: '26px',
                                fontWeight: '800',
                                fontFamily: 'Inter, sans-serif',
                                color: isDark ? '#F3F4F6' : '#111827',
                                formatter: (val) => `${val}%`,
                            },
                        },
                    },
                },
                stroke: { lineCap: 'round' },
                labels: [g.label],
            });
        });

        // 2. Customer Segmentation (Bubble Chart)
        const segments = (data.customerSegmentation || []).map((s) => ({
            ...s,
            scaledAov: Math.round(s.avgOrderValue * (0.8 + scale * 0.2)),
        }));
        mountChartJs('scatterChart', {
            type: 'bubble',
            data: {
                datasets: segments.map((s, idx) => ({
                    label: s.segment,
                    data: [{ x: s.frequency, y: s.scaledAov, r: s.size }],
                    backgroundColor: ['rgba(64,89,232,0.65)', 'rgba(18,185,129,0.65)', 'rgba(32,197,215,0.65)', 'rgba(245,165,36,0.65)'][idx % 4],
                })),
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: textColor } },
                    tooltip: {
                        enabled: true,
                        callbacks: {
                            label: (ctx) => `${ctx.dataset.label}: Freq ${ctx.raw.x}/yr, AOV $${ctx.raw.y}`,
                        },
                    },
                },
                scales: {
                    x: { title: { display: true, text: 'Purchase Frequency', color: textColor }, ticks: { color: textColor }, grid: { color: gridColor } },
                    y: { title: { display: true, text: 'Avg Order Value ($)', color: textColor }, ticks: { color: textColor }, grid: { color: gridColor } },
                },
            },
        });
        setWidgetAccessibleTable(
            grid.querySelector('[data-widget-id="customer-segmentation"]'),
            'Customer Segmentation Metrics',
            ['Segment', 'Frequency', 'Avg Order Value ($)', 'Weight'],
            segments.map((s) => [s.segment, s.frequency, s.scaledAov, s.size])
        );

        // 3. Traffic Sources (Doughnut)
        const ts = data.trafficSources || {};
        mountChartJs('doughnutChart', {
            type: 'doughnut',
            data: {
                labels: ts.labels || [],
                datasets: [{
                    data: ts.values || [],
                    backgroundColor: ['#4059E8', '#12B981', '#20C5D7', '#8B5CF6', '#F5A524'],
                }],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom', labels: { color: textColor } },
                    tooltip: { enabled: true, callbacks: { label: (ctx) => `${ctx.label}: ${ctx.raw}%` } },
                },
            },
        });
        setWidgetAccessibleTable(
            grid.querySelector('[data-widget-id="traffic-sources"]'),
            'Traffic Sources Breakdown',
            ['Channel', 'Share (%)'],
            (ts.labels || []).map((lbl, i) => [lbl, `${ts.values?.[i] ?? 0}%`])
        );

        // 4. Acquisition & Page Views Line Chart
        const trendLabels = (ts.trendLabels || []).slice(-sliceCount);
        const pageViews = (ts.pageViews || []).slice(-sliceCount).map((v) => Math.round(v * (0.75 + scale * 0.25)));
        const visitors = (ts.uniqueVisitors || []).slice(-sliceCount).map((v) => Math.round(v * (0.75 + scale * 0.25)));
        mountChartJs('lineAnalytics', {
            type: 'line',
            data: {
                labels: trendLabels,
                datasets: [
                    { label: 'Page Views', data: pageViews, borderColor: '#4059E8', backgroundColor: 'rgba(64,89,232,0.1)', tension: 0.35, fill: true },
                    { label: 'Unique Visitors', data: visitors, borderColor: '#12B981', backgroundColor: 'rgba(18,185,129,0.1)', tension: 0.35, fill: false },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { labels: { color: textColor } }, tooltip: { mode: 'index', intersect: false } },
                scales: {
                    x: { ticks: { color: textColor }, grid: { color: gridColor } },
                    y: { ticks: { color: textColor }, grid: { color: gridColor } },
                },
            },
        });
        setWidgetAccessibleTable(
            grid.querySelector('[data-widget-id="acquisition-trend"]'),
            'Acquisition and Page Views Trend',
            ['Period', 'Page Views', 'Unique Visitors'],
            trendLabels.map((l, i) => [l, pageViews[i], visitors[i]])
        );

        // 5. Regional Distribution (Vertical Bar)
        const reg = data.regionalDistribution || {};
        const regUsers = (reg.usersK || []).map((v) => Math.round(v * (0.75 + scale * 0.25)));
        mountChartJs('userBar', {
            type: 'bar',
            data: {
                labels: reg.countries || [],
                datasets: [{
                    label: 'Users (K)',
                    data: regUsers,
                    backgroundColor: ['#4059E8', '#12B981', '#20C5D7', '#8B5CF6', '#F5A524', '#3B82F6', '#EF5A6F', '#64748B'],
                    borderRadius: 6,
                }],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { labels: { color: textColor } }, tooltip: { enabled: true } },
                scales: {
                    x: { ticks: { color: textColor }, grid: { display: false } },
                    y: { ticks: { color: textColor }, grid: { color: gridColor } },
                },
            },
        });
        setWidgetAccessibleTable(
            grid.querySelector('[data-widget-id="regional-distribution"]'),
            'Regional User Distribution',
            ['Country / Region', 'Users (K)'],
            (reg.countries || []).map((c, i) => [c, regUsers[i]])
        );

        // 6. Programming Language Statistics (Horizontal Bar)
        const langs = data.programmingLanguages || {};
        mountChartJs('langBar', {
            type: 'bar',
            data: {
                labels: langs.labels || [],
                datasets: [{
                    label: 'Adoption (%)',
                    data: langs.adoptionPct || [],
                    backgroundColor: ['#4059E8', '#12B981', '#F5A524', '#20C5D7', '#EF5A6F', '#8B5CF6', '#3B82F6', '#64748B'],
                    borderRadius: 6,
                }],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
                plugins: { legend: { labels: { color: textColor } }, tooltip: { enabled: true } },
                scales: {
                    x: { max: 100, ticks: { color: textColor }, grid: { color: gridColor } },
                    y: { ticks: { color: textColor }, grid: { display: false } },
                },
            },
        });
        setWidgetAccessibleTable(
            grid.querySelector('[data-widget-id="programming-languages"]'),
            'Programming Language Adoption Statistics',
            ['Language', 'Adoption (%)'],
            (langs.labels || []).map((l, i) => [l, `${langs.adoptionPct?.[i] ?? 0}%`])
        );

        // 7. Device Analytics (Pie)
        const dev = data.deviceAnalytics || {};
        mountChartJs('pieChart', {
            type: 'pie',
            data: {
                labels: dev.labels || [],
                datasets: [{
                    data: dev.shares || [],
                    backgroundColor: ['#4059E8', '#12B981', '#8B5CF6', '#F5A524'],
                }],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom', labels: { color: textColor } },
                    tooltip: { enabled: true, callbacks: { label: (ctx) => `${ctx.label}: ${ctx.raw}%` } },
                },
            },
        });
        setWidgetAccessibleTable(
            grid.querySelector('[data-widget-id="device-analytics"]'),
            'Device Share Analytics',
            ['Device Category', 'Share (%)'],
            (dev.labels || []).map((d, i) => [d, `${dev.shares?.[i] ?? 0}%`])
        );

        // 8. Model Comparisons (Radar)
        const mc = data.modelComparisons || {};
        mountChartJs('radarChart', {
            type: 'radar',
            data: {
                labels: mc.axes || [],
                datasets: (mc.models || []).map((m) => ({
                    label: m.name,
                    data: m.scores,
                    borderColor: m.color,
                    backgroundColor: `${m.color}33`,
                })),
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'top', labels: { color: textColor } }, tooltip: { enabled: true } },
                scales: {
                    r: {
                        suggestedMin: 0,
                        suggestedMax: 100,
                        pointLabels: { color: textColor },
                        grid: { color: gridColor },
                        angleLines: { color: gridColor },
                    },
                },
            },
        });
        setWidgetAccessibleTable(
            grid.querySelector('[data-widget-id="model-comparisons"]'),
            'Model Evaluation Comparison',
            ['Dimension', ...(mc.models || []).map((m) => m.name)],
            (mc.axes || []).map((axis, idx) => [axis, ...(mc.models || []).map((m) => m.scores?.[idx] ?? 0)])
        );
    };

    const shell = new DashboardShell({
        dashboardId: 'dashboard-v2',
        title: 'Dashboard v2 - Advanced Analytics',
        gridSelector: '#dashboardV2Grid',
        onLoad: async (filter) => {
            const widgets = Array.from(grid.querySelectorAll('[data-widget-id]'));
            const filterCtx = computeDateFilterContext(filter);
            latestFilterCtx = filterCtx;

            try {
                // Load Chart.js & ApexCharts chunks in parallel with dashboard-v2.json
                const libsReady = loadChartLibs();
                const data = await DashboardDataProvider.load('dashboard-v2', filter);
                if (data?.empty) {
                    latestData = null;
                    widgets.forEach((w) =>
                        setWidgetState(w, 'empty', {
                            message: 'No advanced analytics records match the active range.',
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
                (data.summaryGauges || []).forEach((g) => {
                    const labelEl = document.getElementById(`${g.id}Label`);
                    const metaEl = document.getElementById(`${g.id}Meta`);
                    if (labelEl) labelEl.textContent = g.label;
                    if (metaEl) metaEl.textContent = g.meta;
                });
                widgets.forEach((w) => setWidgetState(w, 'ready'));
                await libsReady;
                renderAnalytics(data, filterCtx);
            } catch (err) {
                widgets.forEach((w) =>
                    setWidgetState(w, 'error', {
                        message: err?.message || 'Failed to load analytics feed.',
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
                return [{ title: 'Advanced Analytics', columns: ['Status'], rows: [['No data loaded']] }];
            }
            const ts = latestData.trafficSources || {};
            const reg = latestData.regionalDistribution || {};
            const langs = latestData.programmingLanguages || {};
            const dev = latestData.deviceAnalytics || {};
            const mc = latestData.modelComparisons || {};

            return [
                {
                    title: 'Customer Segmentation',
                    columns: ['Segment', 'Frequency', 'Avg Order Value ($)'],
                    rows: (latestData.customerSegmentation || []).map((s) => [s.segment, s.frequency, s.avgOrderValue]),
                },
                {
                    title: 'Traffic Sources',
                    columns: ['Channel', 'Share (%)'],
                    rows: (ts.labels || []).map((l, i) => [l, ts.values?.[i] ?? 0]),
                },
                {
                    title: 'Regional Distribution',
                    columns: ['Country', 'Users (K)'],
                    rows: (reg.countries || []).map((c, i) => [c, reg.usersK?.[i] ?? 0]),
                },
                {
                    title: 'Programming Languages',
                    columns: ['Language', 'Adoption (%)'],
                    rows: (langs.labels || []).map((l, i) => [l, langs.adoptionPct?.[i] ?? 0]),
                },
                {
                    title: 'Device Analytics',
                    columns: ['Device', 'Share (%)'],
                    rows: (dev.labels || []).map((d, i) => [d, dev.shares?.[i] ?? 0]),
                },
                {
                    title: 'Model Comparisons',
                    columns: ['Dimension', ...(mc.models || []).map((m) => m.name)],
                    rows: (mc.axes || []).map((a, idx) => [a, ...(mc.models || []).map((m) => m.scores?.[idx] ?? 0)]),
                },
            ];
        },
    });

    window.addEventListener('xivig:theme-change', () => {
        if (latestData && latestFilterCtx) {
            renderAnalytics(latestData, latestFilterCtx);
        }
    });

    await shell.mount();
};
