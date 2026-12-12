/**
 * System Metrics Module - Performance Telemetry
 * Handles hardware radial gauges and simulated stream charts with live Light/Dark re-theming.
 */

import ApexCharts from 'apexcharts';

export const initSystemMetrics = () => {
    const cpuEl = document.querySelector('#cpuChart');
    const ramEl = document.querySelector('#ramChart');
    const netEl = document.querySelector('#netChart');
    const diskEl = document.querySelector('#diskChart');
    const realtimeEl = document.querySelector('#realtimeChart');
    const toggleBtn = document.getElementById('toggleTelemetryStreamBtn');

    if (!cpuEl && !ramEl && !netEl && !diskEl && !realtimeEl) return;

    let lastDate = Date.now() - 30000;
    const data = [];
    for (let i = 0; i < 30; i++) {
        data.push({
            x: lastDate + i * 1000,
            y: Math.floor(Math.random() * 30) + 20,
        });
    }
    lastDate = data[data.length - 1].x;

    let gauges = [];
    let realtimeChart = null;
    let isPaused = false;
    let streamTimer = null;

    const getPalette = () => {
        const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
        const brand = getComputedStyle(document.documentElement).getPropertyValue('--xv-brand').trim() || '#4059E8';
        return {
            isDark,
            brand,
            textColor: isDark ? '#9398A6' : '#64748B',
            valueColor: isDark ? '#F3F4F6' : '#111827',
            trackColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.06)',
            gridColor: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.07)',
        };
    };

    const createRadial = (el, val, color, palette) => {
        if (!el) return null;
        el.innerHTML = '';
        const chart = new ApexCharts(el, {
            series: [val],
            chart: { height: 160, type: 'radialBar', sparkline: { enabled: true }, background: 'transparent' },
            colors: [color],
            plotOptions: {
                radialBar: {
                    hollow: { size: '62%' },
                    track: { background: palette.trackColor },
                    dataLabels: {
                        name: { show: false },
                        value: {
                            offsetY: 6,
                            fontSize: '18px',
                            fontWeight: '800',
                            color: palette.valueColor,
                            formatter: (v) => `${v}%`,
                        },
                    },
                },
            },
        });
        chart.render();
        return chart;
    };

    const renderCharts = () => {
        const palette = getPalette();

        gauges.forEach((g) => g?.destroy());
        gauges = [
            createRadial(cpuEl, 24.5, palette.brand, palette),
            createRadial(ramEl, 38, '#F59E0B', palette),
            createRadial(netEl, 12, '#10B981', palette),
            createRadial(diskEl, 46, '#3B82F6', palette),
        ];

        if (realtimeEl) {
            realtimeChart?.destroy();
            realtimeEl.innerHTML = '';
            realtimeChart = new ApexCharts(realtimeEl, {
                series: [{ name: 'Network Throughput (MB/s)', data }],
                chart: {
                    id: 'realtime',
                    height: 340,
                    type: 'area',
                    toolbar: { show: false },
                    animations: {
                        enabled: true,
                        easing: 'linear',
                        dynamicAnimation: { speed: 1000 },
                    },
                    background: 'transparent',
                    fontFamily: 'inherit',
                },
                colors: [palette.brand],
                fill: {
                    type: 'gradient',
                    gradient: {
                        shadeIntensity: 1,
                        opacityFrom: palette.isDark ? 0.28 : 0.35,
                        opacityTo: 0.04,
                        stops: [0, 95, 100],
                    },
                },
                stroke: { curve: 'smooth', width: 2.5 },
                dataLabels: { enabled: false },
                xaxis: {
                    type: 'datetime',
                    range: 25000,
                    labels: {
                        style: { colors: palette.textColor },
                        format: 'HH:mm:ss',
                    },
                    axisBorder: { show: false },
                    axisTicks: { show: false },
                },
                yaxis: {
                    max: 100,
                    min: 0,
                    labels: { style: { colors: palette.textColor } },
                },
                grid: {
                    borderColor: palette.gridColor,
                    strokeDashArray: 4,
                },
                tooltip: {
                    theme: palette.isDark ? 'dark' : 'light',
                },
                legend: { show: false },
            });
            realtimeChart.render();
        }
    };

    renderCharts();

    if (realtimeEl) {
        if (streamTimer) window.clearInterval(streamTimer);
        streamTimer = window.setInterval(() => {
            if (!document.querySelector('#realtimeChart')) {
                window.clearInterval(streamTimer);
                return;
            }
            if (isPaused || !realtimeChart) return;
            lastDate += 1000;
            const newY = Math.floor(Math.random() * 35) + 20;
            data.push({ x: lastDate, y: newY });
            if (data.length > 60) data.shift();
            realtimeChart.updateSeries([{ data }]);
        }, 1000);
    }

    toggleBtn?.addEventListener('click', () => {
        isPaused = !isPaused;
        toggleBtn.setAttribute('aria-pressed', String(isPaused));
        toggleBtn.innerHTML = isPaused
            ? '<i class="bi bi-play-fill me-1" aria-hidden="true"></i> Resume Stream'
            : '<i class="bi bi-pause-fill me-1" aria-hidden="true"></i> Pause Stream';
    });

    window.addEventListener('xivig:theme-change', () => {
        if (document.querySelector('#cpuChart') || document.querySelector('#realtimeChart')) {
            renderCharts();
        }
    });
};
