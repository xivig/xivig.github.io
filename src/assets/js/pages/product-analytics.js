/**
 * Product analytics section embedded in the Ecommerce Dashboard.
 * Chart values are derived from the active demo commerce store.
 */
import ApexCharts from 'apexcharts';
import NotificationService from '../components/sweet-alert.js';
import { escapeCsvCell, loadCommerceState } from '../core/commerce-store.js';
import { formatCurrency } from './commerce-ui.js';

const PERIODS = {
    '7d': { kind: 'day', count: 7 },
    '30d': { kind: 'week', count: 4 },
    '90d': { kind: 'month', count: 3 },
    '1y': { kind: 'quarter', count: 4 },
};
const COLORS = ['#4059E8', '#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6', '#EF5A6F', '#64748B'];
const EXCLUDED_STATUSES = new Set(['cancelled', 'refunded']);

function getThemeColors() {
    const dark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
    return {
        dark,
        muted: dark ? '#94A3B8' : '#64748B',
        text: dark ? '#F3F4F6' : '#0F172A',
        grid: dark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
        surface: dark ? '#14161D' : '#FFFFFF',
    };
}

function getOrderTimestamp(order) {
    const value = Number(order.createdAt);
    if (Number.isFinite(value) && value > 0) return value;
    const parsed = Date.parse(order.createdAt);
    return Number.isFinite(parsed) ? parsed : 0;
}

function makeBuckets(period) {
    const { kind, count } = PERIODS[period] || PERIODS['7d'];
    const now = new Date();
    const buckets = [];
    let cursor;

    if (kind === 'day') {
        cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate() - count + 1);
        for (let index = 0; index < count; index += 1) {
            const start = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + index);
            const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
            buckets.push({ start: start.getTime(), end: end.getTime(), label: start.toLocaleDateString(undefined, { weekday: 'short' }), revenue: 0, units: 0 });
        }
        return buckets;
    }

    if (kind === 'week') {
        cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 27);
        for (let index = 0; index < count; index += 1) {
            const start = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + index * 7);
            const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
            buckets.push({ start: start.getTime(), end: end.getTime(), label: `Week ${index + 1}`, revenue: 0, units: 0 });
        }
        return buckets;
    }

    if (kind === 'month') {
        cursor = new Date(now.getFullYear(), now.getMonth() - count + 1, 1);
        for (let index = 0; index < count; index += 1) {
            const start = new Date(cursor.getFullYear(), cursor.getMonth() + index, 1);
            const end = new Date(cursor.getFullYear(), cursor.getMonth() + index + 1, 1);
            buckets.push({ start: start.getTime(), end: end.getTime(), label: start.toLocaleDateString(undefined, { month: 'short' }), revenue: 0, units: 0 });
        }
        return buckets;
    }

    cursor = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    for (let index = 0; index < count; index += 1) {
        const start = new Date(cursor.getFullYear(), cursor.getMonth() + index * 3, 1);
        const end = new Date(cursor.getFullYear(), cursor.getMonth() + (index + 1) * 3, 1);
        const quarter = Math.floor(start.getMonth() / 3) + 1;
        buckets.push({ start: start.getTime(), end: end.getTime(), label: `Q${quarter} ${start.getFullYear()}`, revenue: 0, units: 0 });
    }
    return buckets;
}

export function initProductAnalyticsPage() {
    const root = document.querySelector('.ecommerce-dashboard-analytics');
    const trendEl = root?.querySelector('#productSalesTrendChart');
    const donutEl = root?.querySelector('#categoryDonutChart');
    if (!root || (!trendEl && !donutEl)) return;

    let state = loadCommerceState();
    let activePeriod = '7d';
    let activeCategory = 'all';
    let activeMetric = 'both';
    let trendChart = null;
    let donutChart = null;

    const getProducts = () => Array.isArray(state.products) ? state.products : [];
    const getOrders = () => (Array.isArray(state.orders) ? state.orders : [])
        .filter((order) => !EXCLUDED_STATUSES.has(String(order.status || '').toLowerCase()));
    const getProductById = () => new Map(getProducts().map((product) => [product.id, product]));
    const getCategoryRevenue = () => {
        const productsById = getProductById();
        const revenue = new Map();
        getOrders().forEach((order) => (order.items || []).forEach((item) => {
            const product = productsById.get(item.productId || item.id);
            const category = product?.category || 'Other';
            const amount = Math.max(0, Number(item.price) || 0) * Math.max(0, Number(item.qty ?? item.quantity) || 0);
            revenue.set(category, (revenue.get(category) || 0) + amount);
        }));
        return [...revenue.entries()].sort((a, b) => b[1] - a[1]);
    };

    const categoryFilter = root.querySelector('#analyticsCategoryFilter');
    if (categoryFilter) {
        const categories = [...new Set(getProducts().map((product) => product.category).filter(Boolean))].sort((a, b) => a.localeCompare(b));
        categoryFilter.replaceChildren(new Option('All product categories', 'all'));
        categories.forEach((category) => categoryFilter.add(new Option(category, category)));
    }

    const buildSeries = () => {
        const productsById = getProductById();
        const buckets = makeBuckets(activePeriod);
        const start = buckets[0]?.start || 0;
        const end = buckets[buckets.length - 1]?.end || Date.now();
        getOrders().forEach((order) => {
            const timestamp = getOrderTimestamp(order);
            if (timestamp < start || timestamp >= end) return;
            (order.items || []).forEach((item) => {
                const product = productsById.get(item.productId || item.id);
                const category = product?.category || 'Other';
                if (activeCategory !== 'all' && activeCategory !== category) return;
                const bucket = buckets.find((entry) => timestamp >= entry.start && timestamp < entry.end);
                if (!bucket) return;
                const quantity = Math.max(0, Number(item.qty ?? item.quantity) || 0);
                bucket.revenue += Math.max(0, Number(item.price) || 0) * quantity;
                bucket.units += quantity;
            });
        });
        return buckets;
    };

    const triggerExport = () => {
        const rows = [
            ['Period', 'Product revenue', 'Units sold'],
            ...buildSeries().map((bucket) => [bucket.label, bucket.revenue.toFixed(2), String(bucket.units)]),
        ];
        const data = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
        const blob = new Blob([data], { type: 'text/csv;charset=utf-8' });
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

    const renderCharts = () => {
        const theme = getThemeColors();
        const buckets = buildSeries();
        const categories = getCategoryRevenue();
        const revenueSeries = buckets.map((bucket) => Math.round(bucket.revenue * 100) / 100);
        const unitsSeries = buckets.map((bucket) => bucket.units);
        const series = activeMetric === 'revenue'
            ? [{ name: 'Product revenue', data: revenueSeries }]
            : activeMetric === 'units'
                ? [{ name: 'Units sold', data: unitsSeries }]
                : [{ name: 'Product revenue', data: revenueSeries }, { name: 'Units sold', data: unitsSeries }];
        const colors = activeMetric === 'units' ? ['#0EA5E9'] : ['#4059E8', '#0EA5E9'];

        if (trendEl) {
            const yaxis = activeMetric === 'both'
                ? [
                    { labels: { formatter: (value) => formatCurrency(Number(value) || 0, state.storeSettings), style: { colors: theme.muted, fontSize: '12px' } } },
                    { opposite: true, labels: { formatter: (value) => `${Math.round(Number(value) || 0)} units`, style: { colors: theme.muted, fontSize: '12px' } } },
                ]
                : [{ labels: { formatter: (value) => activeMetric === 'units' ? `${Math.round(Number(value) || 0)} units` : formatCurrency(Number(value) || 0, state.storeSettings), style: { colors: theme.muted, fontSize: '12px' } } }];
            const trendOptions = {
                series,
                chart: { type: 'area', height: 320, toolbar: { show: false }, fontFamily: 'Inter, sans-serif', background: 'transparent' },
                colors,
                fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: theme.dark ? 0.42 : 0.32, opacityTo: 0.04, stops: [0, 95, 100] } },
                stroke: { curve: 'smooth', width: activeMetric === 'both' ? [2.5, 2] : [2.5] },
                dataLabels: { enabled: false },
                xaxis: { categories: buckets.map((bucket) => bucket.label), labels: { style: { colors: theme.muted, fontSize: '12px' } }, axisBorder: { show: false }, axisTicks: { show: false } },
                yaxis,
                grid: { borderColor: theme.grid, strokeDashArray: 4 },
                legend: { position: 'top', horizontalAlign: 'right', labels: { colors: theme.text } },
                tooltip: { theme: theme.dark ? 'dark' : 'light' },
                noData: { text: 'No order data for this period', style: { color: theme.muted, fontSize: '13px' } },
            };
            trendChart?.destroy();
            trendChart = new ApexCharts(trendEl, trendOptions);
            trendChart.render();
        }

        if (donutEl) {
            const donutValues = categories.map(([, amount]) => Number(amount.toFixed(2)));
            const donutLabels = categories.map(([name]) => name);
            const totalRevenue = donutValues.reduce((sum, amount) => sum + amount, 0);
            const donutOptions = {
                series: donutValues.length ? donutValues : [1],
                labels: donutLabels.length ? donutLabels : ['No product sales'],
                chart: { type: 'donut', height: 230, fontFamily: 'Inter, sans-serif', background: 'transparent' },
                colors: donutValues.length ? donutValues.map((_, index) => COLORS[index % COLORS.length]) : [theme.grid],
                stroke: { width: 2, colors: [theme.surface] },
                dataLabels: { enabled: false },
                legend: { show: false },
                tooltip: { theme: theme.dark ? 'dark' : 'light', y: { formatter: (value) => formatCurrency(Number(value) || 0, state.storeSettings) } },
                plotOptions: { pie: { donut: { size: '72%', labels: { show: true, name: { color: theme.muted }, value: { color: theme.text, formatter: (value) => formatCurrency(Number(value) || 0, state.storeSettings) }, total: { show: true, label: 'Product sales', color: theme.muted, formatter: () => formatCurrency(totalRevenue, state.storeSettings) } } } } },
            };
            donutChart?.destroy();
            donutChart = new ApexCharts(donutEl, donutOptions);
            donutChart.render();
        }
    };

    root.querySelectorAll('[data-period]').forEach((button) => {
        button.addEventListener('click', () => {
            activePeriod = button.getAttribute('data-period') || '7d';
            root.querySelectorAll('[data-period]').forEach((item) => item.classList.toggle('active', item === button));
            renderCharts();
        });
    });

    categoryFilter?.addEventListener('change', (event) => {
        activeCategory = event.target.value || 'all';
        renderCharts();
    });

    root.querySelectorAll('[data-analytics-metric]').forEach((button) => {
        button.addEventListener('click', () => {
            const selected = button.getAttribute('data-analytics-metric');
            activeMetric = activeMetric === selected ? 'both' : selected;
            root.querySelectorAll('[data-analytics-metric]').forEach((item) => {
                const isOn = activeMetric === 'both' || item.getAttribute('data-analytics-metric') === activeMetric;
                item.classList.toggle('bg-primary-subtle', isOn);
                item.classList.toggle('text-primary', isOn);
                item.classList.toggle('bg-body-secondary', !isOn);
                item.classList.toggle('text-main', !isOn);
            });
            renderCharts();
        });
    });

    root.querySelector('#refreshAnalyticsBtn')?.addEventListener('click', () => {
        state = loadCommerceState();
        renderCharts();
        NotificationService.toast('Analytics refreshed.', 'success');
    });
    root.querySelector('#exportAnalyticsBtn')?.addEventListener('click', triggerExport);
    window.addEventListener('themeChanged', renderCharts);
    window.addEventListener('xivig:commerce-change', () => {
        state = loadCommerceState();
        renderCharts();
    });
    renderCharts();
}
