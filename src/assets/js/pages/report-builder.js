import ApexCharts from 'apexcharts';
import { escapeHtml } from '../core/security.js';
import { announce } from '../core/accessibility.js';
import { showToast } from '../components/ui-kit.js';

const REPORT_DATASETS = {
    revenue: {
        label: 'Gross Revenue ($)',
        unitPrefix: '$',
        unitSuffix: '',
        scale: { '30d': 1, '90d': 2.75, ytd: 8.4 },
        dimensions: {
            region: [
                { key: 'North America', val: 148200, delta: '+14.2%' },
                { key: 'Europe (EMEA)', val: 112400, delta: '+9.8%' },
                { key: 'Asia Pacific', val: 86500, delta: '+18.5%' },
                { key: 'Latin America', val: 42100, delta: '+6.1%' },
            ],
            quarter: [
                { key: 'Q1 FY26', val: 84000, delta: '+5.4%' },
                { key: 'Q2 FY26', val: 96500, delta: '+14.8%' },
                { key: 'Q3 FY26', val: 108200, delta: '+12.1%' },
                { key: 'Q4 FY26', val: 129800, delta: '+19.9%' },
            ],
            channel: [
                { key: 'Direct Enterprise', val: 182000, delta: '+16.3%' },
                { key: 'Partner Resellers', val: 98400, delta: '+8.2%' },
                { key: 'Self-Serve Web', val: 76900, delta: '+21.0%' },
                { key: 'API Marketplace', val: 51200, delta: '+11.7%' },
            ],
        },
    },
    orders: {
        label: 'Completed Orders (#)',
        unitPrefix: '',
        unitSuffix: '',
        scale: { '30d': 1, '90d': 2.9, ytd: 9.2 },
        dimensions: {
            region: [
                { key: 'North America', val: 1840, delta: '+11.4%' },
                { key: 'Europe (EMEA)', val: 1420, delta: '+7.6%' },
                { key: 'Asia Pacific', val: 1190, delta: '+15.9%' },
                { key: 'Latin America', val: 580, delta: '+4.8%' },
            ],
            quarter: [
                { key: 'Q1 FY26', val: 1120, delta: '+3.9%' },
                { key: 'Q2 FY26', val: 1290, delta: '+15.1%' },
                { key: 'Q3 FY26', val: 1410, delta: '+9.3%' },
                { key: 'Q4 FY26', val: 1680, delta: '+19.1%' },
            ],
            channel: [
                { key: 'Direct Enterprise', val: 940, delta: '+10.2%' },
                { key: 'Partner Resellers', val: 1320, delta: '+6.4%' },
                { key: 'Self-Serve Web', val: 2150, delta: '+22.8%' },
                { key: 'API Marketplace', val: 620, delta: '+8.9%' },
            ],
        },
    },
    latency: {
        label: 'API P95 Latency (ms)',
        unitPrefix: '',
        unitSuffix: ' ms',
        scale: { '30d': 1, '90d': 1.04, ytd: 0.98 },
        dimensions: {
            region: [
                { key: 'North America', val: 42, delta: '-8.2%' },
                { key: 'Europe (EMEA)', val: 56, delta: '-5.4%' },
                { key: 'Asia Pacific', val: 68, delta: '-11.1%' },
                { key: 'Latin America', val: 79, delta: '-3.0%' },
            ],
            quarter: [
                { key: 'Q1 FY26', val: 74, delta: '-2.1%' },
                { key: 'Q2 FY26', val: 66, delta: '-10.8%' },
                { key: 'Q3 FY26', val: 58, delta: '-12.1%' },
                { key: 'Q4 FY26', val: 49, delta: '-15.5%' },
            ],
            channel: [
                { key: 'Direct Enterprise', val: 38, delta: '-14.0%' },
                { key: 'Partner Resellers', val: 52, delta: '-7.2%' },
                { key: 'Self-Serve Web', val: 61, delta: '-9.4%' },
                { key: 'API Marketplace', val: 45, delta: '-11.5%' },
            ],
        },
    },
    conversion: {
        label: 'Conversion Rate (%)',
        unitPrefix: '',
        unitSuffix: '%',
        scale: { '30d': 1, '90d': 1.02, ytd: 1.05 },
        dimensions: {
            region: [
                { key: 'North America', val: 4.8, delta: '+0.6%' },
                { key: 'Europe (EMEA)', val: 4.2, delta: '+0.4%' },
                { key: 'Asia Pacific', val: 3.9, delta: '+0.8%' },
                { key: 'Latin America', val: 3.1, delta: '+0.3%' },
            ],
            quarter: [
                { key: 'Q1 FY26', val: 3.4, delta: '+0.2%' },
                { key: 'Q2 FY26', val: 3.8, delta: '+0.4%' },
                { key: 'Q3 FY26', val: 4.1, delta: '+0.3%' },
                { key: 'Q4 FY26', val: 4.7, delta: '+0.6%' },
            ],
            channel: [
                { key: 'Direct Enterprise', val: 6.4, delta: '+0.9%' },
                { key: 'Partner Resellers', val: 4.5, delta: '+0.5%' },
                { key: 'Self-Serve Web', val: 3.6, delta: '+0.7%' },
                { key: 'API Marketplace', val: 5.1, delta: '+0.8%' },
            ],
        },
    },
};

export function initReportBuilder() {
    const root = document.getElementById('reportBuilderRoot');
    if (!root) return;

    const titleInput = document.getElementById('rbTitleInput');
    const datasetSelect = document.getElementById('rbDatasetSelect');
    const dimensionSelect = document.getElementById('rbDimensionSelect');
    const vizSelect = document.getElementById('rbVizSelect');
    const rangeSelect = document.getElementById('rbRangeSelect');
    const showTableSwitch = document.getElementById('rbShowTableSwitch');

    const renderedTitle = document.getElementById('rbRenderedTitle');
    const renderedMeta = document.getElementById('rbRenderedMeta');
    const totalSummary = document.getElementById('rbTotalSummary');
    const chartTarget = document.getElementById('rbChartTarget');
    const tableSection = document.getElementById('rbTableSection');
    const tableBody = document.getElementById('rbTableBody');
    const rowCountLabel = document.getElementById('rbRowCountLabel');

    let chartInstance = null;
    let currentRows = [];
    let currentQuery = {};

    const renderReport = () => {
        const datasetKey = datasetSelect?.value || 'revenue';
        const dimKey = dimensionSelect?.value || 'region';
        const vizType = vizSelect?.value || 'bar';
        const rangeKey = rangeSelect?.value || '30d';
        const showTable = showTableSwitch ? showTableSwitch.checked : true;

        const ds = REPORT_DATASETS[datasetKey] || REPORT_DATASETS.revenue;
        const mult = ds.scale[rangeKey] ?? 1;
        const rawRows = ds.dimensions[dimKey] || ds.dimensions.region;

        currentRows = rawRows.map((row) => ({
            key: row.key,
            value: Number((row.val * mult).toFixed(datasetKey === 'conversion' ? 1 : 0)),
            delta: row.delta,
        }));

        const total = currentRows.reduce((acc, r) => acc + r.value, 0);
        const avg = currentRows.length ? Number((total / currentRows.length).toFixed(1)) : 0;
        const summaryNum = datasetKey === 'latency' || datasetKey === 'conversion' ? avg : total;

        currentQuery = {
            title: titleInput?.value || 'Custom Report',
            metric: datasetKey,
            dimension: dimKey,
            visualization: vizType,
            range: rangeKey,
            rows: currentRows,
        };

        if (renderedTitle) renderedTitle.textContent = currentQuery.title;
        if (renderedMeta) {
            renderedMeta.textContent = `Metric: ${ds.label} • Grouped by ${dimKey} • Range: ${rangeKey.toUpperCase()}`;
        }
        if (totalSummary) {
            const labelPrefix = datasetKey === 'latency' || datasetKey === 'conversion' ? 'Average' : 'Total';
            totalSummary.textContent = `${labelPrefix}: ${ds.unitPrefix}${summaryNum.toLocaleString()}${ds.unitSuffix}`;
        }

        if (tableSection) tableSection.classList.toggle('d-none', !showTable);
        if (rowCountLabel) rowCountLabel.textContent = `${currentRows.length} rows`;

        if (tableBody) {
            tableBody.innerHTML = currentRows
                .map((row) => {
                    const share = total > 0 ? ((row.value / total) * 100).toFixed(1) : '0.0';
                    const isPositive = row.delta.startsWith('+');
                    const badgeCls = datasetKey === 'latency'
                        ? 'bg-success-subtle text-success'
                        : (isPositive ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning');
                    return `
                    <tr>
                        <td class="ps-4 fw-semibold text-main">${escapeHtml(row.key)}</td>
                        <td class="font-monospace small">${escapeHtml(ds.unitPrefix)}${row.value.toLocaleString()}${escapeHtml(ds.unitSuffix)}</td>
                        <td class="small text-muted">${share}%</td>
                        <td class="pe-4"><span class="badge ${badgeCls} rounded-pill">${escapeHtml(row.delta)}</span></td>
                    </tr>`;
                })
                .join('');
        }

        if (chartTarget) {
            if (chartInstance) {
                try { chartInstance.destroy(); } catch {}
                chartInstance = null;
            }
            const accent = getComputedStyle(document.documentElement).getPropertyValue('--bs-primary').trim() || '#4059E8';
            const options = {
                chart: { type: vizType, height: 290, toolbar: { show: false }, background: 'transparent', fontFamily: 'Inter, sans-serif' },
                series: [{ name: ds.label, data: currentRows.map((r) => r.value) }],
                xaxis: { categories: currentRows.map((r) => r.key) },
                colors: [accent],
                dataLabels: { enabled: false },
                stroke: { curve: 'smooth', width: vizType === 'bar' ? 0 : 3 },
                plotOptions: { bar: { borderRadius: 6, columnWidth: '48%' } },
                grid: { borderColor: 'rgba(148, 163, 184, 0.16)' },
            };
            chartInstance = new ApexCharts(chartTarget, options);
            chartInstance.render();
        }
    };

    [titleInput, datasetSelect, dimensionSelect, vizSelect, rangeSelect, showTableSwitch].forEach((el) => {
        el?.addEventListener('input', renderReport);
        el?.addEventListener('change', () => {
            renderReport();
            announce('Report updated');
        });
    });

    document.getElementById('rbExportCsvBtn')?.addEventListener('click', () => {
        const csvLines = ['Segment,Value,Delta', ...currentRows.map((r) => `"${r.key}",${r.value},"${r.delta}"`)];
        const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'xivig-custom-report.csv';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        showToast('Custom report exported as CSV.', { variant: 'success' });
    });

    document.getElementById('rbCopyConfigBtn')?.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(JSON.stringify(currentQuery, null, 2));
            showToast('Report JSON query copied to clipboard.', { variant: 'success' });
        } catch {
            showToast('Clipboard blocked.', { variant: 'warning' });
        }
    });

    renderReport();
}

export default initReportBuilder;
