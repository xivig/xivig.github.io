/**
 * XIVIG Analytics Overview Module
 * Handles chart rendering, period filtering, and live Light/Dark theme re-theming.
 */

import ApexCharts from 'apexcharts';

export const initAnalyticsOverview = () => {
    const growthChartEl = document.querySelector('#growthChart');
    const userDistChartEl = document.querySelector('#userDistChart');
    const velocityBarChartEl = document.querySelector('#velocityBarChart');

    let activePeriod = '30d';
    let growthChart = null;
    let distChart = null;
    let barChart = null;

    const getPalette = () => {
        const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
        const brand = getComputedStyle(document.documentElement).getPropertyValue('--xv-brand').trim() || '#4059E8';
        return {
            isDark,
            brand,
            textColor: isDark ? '#9398A6' : '#64748B',
            valueColor: isDark ? '#F3F4F6' : '#111827',
            surfaceBg: isDark ? '#14161D' : '#FFFFFF',
            gridColor: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.07)',
        };
    };

    const datasets = {
        '7d': {
            categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            data: [42, 68, 55, 84, 91, 128, 142],
            secondary: [28, 44, 38, 59, 62, 85, 96],
        },
        '30d': {
            categories: ['W1', 'W2', 'W3', 'W4'],
            data: [310, 485, 620, 890],
            secondary: [220, 340, 430, 580],
        },
        '90d': {
            categories: ['Month 1', 'Month 2', 'Month 3'],
            data: [1420, 2180, 3450],
            secondary: [980, 1540, 2280],
        },
    };

    const renderAll = () => {
        const { isDark, brand, textColor, valueColor, surfaceBg, gridColor } = getPalette();

        if (growthChartEl) {
            growthChart?.destroy();
            const currentDs = datasets[activePeriod] || datasets['30d'];
            growthChart = new ApexCharts(growthChartEl, {
                series: [
                    { name: 'Active Velocity', data: currentDs.data },
                    { name: 'Target Baseline', data: currentDs.secondary },
                ],
                chart: {
                    height: 340,
                    type: 'area',
                    toolbar: { show: false },
                    background: 'transparent',
                    fontFamily: 'inherit',
                    animations: { enabled: true, easing: 'easeinout', speed: 500 },
                },
                colors: [brand, '#10B981'],
                fill: {
                    type: 'gradient',
                    gradient: {
                        shadeIntensity: 1,
                        opacityFrom: isDark ? 0.28 : 0.35,
                        opacityTo: 0.04,
                        stops: [0, 90, 100],
                    },
                },
                dataLabels: { enabled: false },
                stroke: { curve: 'smooth', width: [3, 2], dashArray: [0, 4] },
                grid: {
                    borderColor: gridColor,
                    strokeDashArray: 4,
                    padding: { left: 10, right: 10 },
                },
                xaxis: {
                    categories: currentDs.categories,
                    labels: { style: { colors: textColor, fontSize: '12px' } },
                    axisBorder: { show: false },
                    axisTicks: { show: false },
                },
                yaxis: {
                    labels: {
                        style: { colors: textColor, fontSize: '12px' },
                        formatter: (val) => (val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val),
                    },
                },
                tooltip: {
                    theme: isDark ? 'dark' : 'light',
                    y: { formatter: (val) => `${val} points` },
                },
                legend: {
                    position: 'top',
                    horizontalAlign: 'right',
                    labels: { colors: textColor },
                },
            });
            growthChart.render();
        }

        if (userDistChartEl) {
            distChart?.destroy();
            distChart = new ApexCharts(userDistChartEl, {
                series: [58, 27, 15],
                chart: {
                    height: 270,
                    type: 'donut',
                    background: 'transparent',
                    fontFamily: 'inherit',
                },
                labels: ['Enterprise Architects', 'Full-Stack Developers', 'Systems Admins'],
                colors: [brand, '#20C5D7', '#8B5CF6'],
                legend: {
                    position: 'bottom',
                    fontSize: '12px',
                    labels: { colors: textColor },
                    markers: { radius: 12 },
                },
                stroke: {
                    width: 2,
                    colors: [surfaceBg],
                },
                plotOptions: {
                    pie: {
                        donut: {
                            size: '72%',
                            labels: {
                                show: true,
                                total: {
                                    show: true,
                                    label: 'Total Users',
                                    fontSize: '13px',
                                    color: textColor,
                                    formatter: () => '142k',
                                },
                                value: {
                                    fontSize: '24px',
                                    fontWeight: 800,
                                    color: valueColor,
                                },
                            },
                        },
                    },
                },
                dataLabels: { enabled: false },
                tooltip: {
                    theme: isDark ? 'dark' : 'light',
                    y: { formatter: (val) => `${val}% of network` },
                },
            });
            distChart.render();
        }

        if (velocityBarChartEl) {
            barChart?.destroy();
            barChart = new ApexCharts(velocityBarChartEl, {
                series: [{ name: 'Deployments', data: [92, 78, 64, 49, 38] }],
                chart: { type: 'bar', height: 220, toolbar: { show: false }, background: 'transparent', fontFamily: 'inherit' },
                plotOptions: { bar: { horizontal: true, borderRadius: 6, barHeight: '55%' } },
                colors: [brand],
                dataLabels: { enabled: false },
                xaxis: {
                    categories: ['Cloud Run', 'Edge CDN', 'Kubernetes', 'Storage S3', 'Postgres'],
                    labels: { style: { colors: textColor } },
                },
                yaxis: { labels: { style: { colors: textColor } } },
                grid: { borderColor: gridColor },
                tooltip: { theme: isDark ? 'dark' : 'light' },
            });
            barChart.render();
        }
    };

    renderAll();

    // Period filter switcher
    document.querySelectorAll('.growth-period-select').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            activePeriod = btn.dataset.period || '30d';
            document.querySelectorAll('.growth-period-select').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            const dropdownBtn = document.getElementById('growthPeriodDropdown');
            if (dropdownBtn) dropdownBtn.textContent = btn.textContent.trim();

            if (datasets[activePeriod] && growthChart) {
                growthChart.updateOptions({
                    xaxis: { categories: datasets[activePeriod].categories },
                });
                growthChart.updateSeries([
                    { name: 'Active Velocity', data: datasets[activePeriod].data },
                    { name: 'Target Baseline', data: datasets[activePeriod].secondary },
                ]);
            }
        });
    });

    // Live Light/Dark theme re-render
    window.addEventListener('xivig:theme-change', () => {
        if (document.querySelector('#growthChart') || document.querySelector('#userDistChart')) {
            renderAll();
        }
    });
};
