/**
 * XIVIG Product Analytics Charts & Interactive Controls
 * Handles both ESM (HTTP) and classic IIFE (file://) mounting plus Dark/Light theme updates.
 */
import ApexCharts from 'apexcharts';
import NotificationService from '../components/sweet-alert.js';

const PERIOD_SERIES = {
    '7d': {
        categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        revenue: [12400, 15800, 14200, 19400, 22100, 18900, 25800],
        units: [320, 410, 390, 520, 580, 490, 680],
    },
    '30d': {
        categories: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'],
        revenue: [48200, 61900, 58400, 74300],
        units: [1240, 1620, 1510, 1940],
    },
    '90d': {
        categories: ['Jul', 'Aug', 'Sep'],
        revenue: [184200, 212400, 248900],
        units: [4620, 5310, 6180],
    },
    '1y': {
        categories: ['Q1', 'Q2', 'Q3', 'Q4'],
        revenue: [512000, 618000, 694000, 824000],
        units: [12400, 15200, 17400, 20900],
    },
};

const CATEGORY_MIX = {
    all: [48.6, 29.7, 21.7],
    audio: [72.4, 16.2, 11.4],
    wearables: [24.5, 58.0, 17.5],
    computing: [21.0, 19.5, 59.5],
};

function getThemeColors() {
    const dark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
    return {
        dark,
        muted: dark ? '#94A3B8' : '#64748B',
        text: dark ? '#F3F4F6' : '#0F172A',
        grid: dark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
    };
}

export function initProductAnalyticsPage() {
    const trendEl = document.getElementById('productSalesTrendChart');
    const donutEl = document.getElementById('categoryDonutChart');
    if (!trendEl && !donutEl) return;

    let activePeriod = '7d';
    let activeCategory = 'all';
    let activeMetric = 'both';
    let trendChart = null;
    let donutChart = null;

    const triggerExport = () => {
        const data = 'Date,Revenue,Units,Conversion\n2026-10-01,14200,410,4.1%\n2026-10-08,18500,520,4.3%\n2026-10-15,22100,640,4.6%\n2026-10-22,26800,780,4.9%';
        const blob = new Blob([data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `product-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        NotificationService.toast('Product analytics CSV exported.', 'success');
    };

    document.getElementById('pagePrimaryActionBtn')?.addEventListener('click', triggerExport);
    document.getElementById('exportAnalyticsBtn')?.addEventListener('click', triggerExport);

    const buildSeries = () => {
        const base = PERIOD_SERIES[activePeriod] || PERIOD_SERIES['7d'];
        const scale = activeCategory === 'all' ? 1 : activeCategory === 'audio' ? 0.52 : activeCategory === 'wearables' ? 0.31 : 0.24;
        const rev = base.revenue.map((v) => Math.round(v * scale));
        const units = base.units.map((v) => Math.round(v * scale));
        if (activeMetric === 'revenue') {
            return { categories: base.categories, series: [{ name: 'Revenue ($)', data: rev }] };
        }
        if (activeMetric === 'units') {
            return { categories: base.categories, series: [{ name: 'Units Sold', data: units }] };
        }
        return {
            categories: base.categories,
            series: [
                { name: 'Revenue ($)', data: rev },
                { name: 'Units Sold', data: units },
            ],
        };
    };

    const renderCharts = () => {
        const theme = getThemeColors();
        const { categories, series } = buildSeries();

        if (trendEl) {
            const singleUnits = activeMetric === 'units';
            const yAxis = activeMetric === 'both'
                ? [
                    {
                        labels: {
                            formatter: (val) => `$${(Number(val) / 1000).toFixed(1)}k`,
                            style: { colors: theme.muted, fontSize: '12px' },
                        },
                    },
                    {
                        opposite: true,
                        labels: {
                            formatter: (val) => `${Math.round(Number(val))} pcs`,
                            style: { colors: theme.muted, fontSize: '12px' },
                        },
                    },
                ]
                : [
                    {
                        labels: {
                            formatter: (val) => (singleUnits ? `${Math.round(Number(val))} pcs` : `$${(Number(val) / 1000).toFixed(1)}k`),
                            style: { colors: theme.muted, fontSize: '12px' },
                        },
                    },
                ];

            const trendOptions = {
                series,
                chart: {
                    type: 'area',
                    height: 320,
                    toolbar: { show: false },
                    fontFamily: 'Inter, sans-serif',
                    background: 'transparent',
                },
                colors: singleUnits ? ['#0EA5E9'] : ['#4059E8', '#0EA5E9'],
                fill: {
                    type: 'gradient',
                    gradient: {
                        shadeIntensity: 1,
                        opacityFrom: theme.dark ? 0.42 : 0.32,
                        opacityTo: 0.04,
                        stops: [0, 95, 100],
                    },
                },
                stroke: {
                    curve: 'smooth',
                    width: activeMetric === 'both' ? [2.5, 2] : [2.5],
                },
                dataLabels: { enabled: false },
                xaxis: {
                    categories,
                    labels: { style: { colors: theme.muted, fontSize: '12px' } },
                    axisBorder: { show: false },
                    axisTicks: { show: false },
                },
                yaxis: yAxis,
                grid: {
                    borderColor: theme.grid,
                    strokeDashArray: 4,
                },
                legend: {
                    position: 'top',
                    horizontalAlign: 'right',
                    labels: { colors: theme.text },
                },
                tooltip: { theme: theme.dark ? 'dark' : 'light' },
            };

            if (trendChart) trendChart.destroy();
            trendChart = new ApexCharts(trendEl, trendOptions);
            trendChart.render();
        }

        if (donutEl) {
            const mix = CATEGORY_MIX[activeCategory] || CATEGORY_MIX.all;
            const donutOptions = {
                series: mix,
                labels: ['Audio', 'Wearables', 'Laptops'],
                chart: {
                    type: 'donut',
                    height: 230,
                    fontFamily: 'Inter, sans-serif',
                    background: 'transparent',
                },
                colors: ['#4059E8', '#0EA5E9', '#10B981'],
                stroke: { width: 2, colors: [theme.dark ? '#14161D' : '#FFFFFF'] },
                dataLabels: { enabled: false },
                legend: { show: false },
                tooltip: { theme: theme.dark ? 'dark' : 'light' },
                plotOptions: {
                    pie: {
                        donut: {
                            size: '72%',
                            labels: {
                                show: true,
                                name: { color: theme.muted },
                                value: { color: theme.text, fontWeight: 700 },
                                total: {
                                    show: true,
                                    label: 'Total Revenue',
                                    color: theme.muted,
                                    formatter: () => '$128.4K',
                                },
                            },
                        },
                    },
                },
            };

            if (donutChart) donutChart.destroy();
            donutChart = new ApexCharts(donutEl, donutOptions);
            donutChart.render();
        }
    };

    document.querySelectorAll('[data-period]').forEach((btn) => {
        btn.addEventListener('click', () => {
            activePeriod = btn.getAttribute('data-period') || '7d';
            document.querySelectorAll('[data-period]').forEach((b) => b.classList.toggle('active', b === btn));
            renderCharts();
        });
    });

    document.getElementById('analyticsCategoryFilter')?.addEventListener('change', (e) => {
        activeCategory = e.target.value || 'all';
        renderCharts();
    });

    document.querySelectorAll('[data-analytics-metric]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const selected = btn.getAttribute('data-analytics-metric');
            activeMetric = activeMetric === selected ? 'both' : selected;
            document.querySelectorAll('[data-analytics-metric]').forEach((b) => {
                const isOn = activeMetric === 'both' || b.getAttribute('data-analytics-metric') === activeMetric;
                b.classList.toggle('bg-primary-subtle', isOn);
                b.classList.toggle('text-primary', isOn);
                b.classList.toggle('bg-body-secondary', !isOn);
                b.classList.toggle('text-main', !isOn);
            });
            renderCharts();
        });
    });

    document.getElementById('refreshAnalyticsBtn')?.addEventListener('click', () => {
        renderCharts();
        NotificationService.toast('Analytics refreshed.', 'success');
    });

    window.addEventListener('themeChanged', renderCharts);
    renderCharts();
}
