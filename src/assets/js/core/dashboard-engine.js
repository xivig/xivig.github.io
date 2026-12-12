import Sortable from 'sortablejs';
import { apiClient } from './api-client.js';
import { escapeHtml } from './security.js';
import { loadStaticJson } from './static-data.js';
import { getAppStorageKey } from './navigation-state.js';

const STORAGE_PREFIX = 'xivig_dashboard_layout_v1_';

/**
 * Pure-JS PDF 1.4 Generator for structured tabular dashboard reports.
 * Produces a valid downloadable .pdf binary without external dependencies.
 */
function buildPdfBlob(title, subtitle, sections) {
    const cleanText = (str) =>
        String(str ?? '')
            .replace(/[^\x20-\x7E]/g, ' ')
            .replace(/\\/g, '\\\\')
            .replace(/\(/g, '\\(')
            .replace(/\)/g, '\\)');

    const lines = [title, subtitle, `Generated: ${new Date().toISOString()}`, ''];
    for (const sec of sections) {
        lines.push(`=== ${sec.title} ===`);
        if (sec.columns && sec.columns.length) {
            lines.push(sec.columns.join(' | '));
            lines.push('-'.repeat(Math.min(78, sec.columns.join(' | ').length + 4)));
        }
        for (const row of sec.rows || []) {
            lines.push(row.map((c) => String(c ?? '')).join(' | ').slice(0, 92));
        }
        lines.push('');
    }

    const linesPerPage = 46;
    const pages = [];
    for (let i = 0; i < lines.length; i += linesPerPage) {
        pages.push(lines.slice(i, i + linesPerPage));
    }
    if (pages.length === 0) pages.push(['Empty Report']);

    const objects = [];
    const addObject = (body) => {
        objects.push(body);
        return objects.length;
    };

    const fontObjId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const pagesObjId = addObject(''); // Placeholder updated below
    const pageIds = [];

    for (const pageLines of pages) {
        const streamCmds = ['BT', '/F1 10 Tf', '50 760 Td', '14 TL'];
        pageLines.forEach((line, idx) => {
            if (idx === 0) {
                streamCmds.push(`(${cleanText(line)}) Tj`);
            } else {
                streamCmds.push(`T* (${cleanText(line)}) Tj`);
            }
        });
        streamCmds.push('ET');
        const stream = streamCmds.join('\n');
        const contentId = addObject(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
        const pageId = addObject(
            `<< /Type /Page /Parent ${pagesObjId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontObjId} 0 R >> >> /Contents ${contentId} 0 R >>`
        );
        pageIds.push(pageId);
    }

    objects[pagesObjId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
    const catalogId = addObject(`<< /Type /Catalog /Pages ${pagesObjId} 0 R >>`);

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((obj, idx) => {
        offsets.push(pdf.length);
        pdf += `${idx + 1} 0 obj\n${obj}\nendobj\n`;
    });

    const xrefPos = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
        pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

    return new Blob([pdf], { type: 'application/pdf' });
}

function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Exports dashboard metrics and chart datasets to CSV, Excel (.xls SpreadsheetML), and PDF.
 */
export const DashboardExporter = {
    toCsv(filename, sections) {
        const lines = [];
        for (const sec of sections) {
            lines.push(`"${String(sec.title).replace(/"/g, '""')}"`);
            if (sec.columns?.length) {
                lines.push(sec.columns.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','));
            }
            for (const row of sec.rows || []) {
                lines.push(row.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','));
            }
            lines.push('');
        }
        const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        triggerDownload(blob, `${filename}.csv`);
    },

    toExcel(filename, sections) {
        const xmlEscape = (v) =>
            String(v ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');

        const worksheets = sections
            .map((sec, idx) => {
                const safeName = xmlEscape(sec.title).replace(/[\\/?*[\]:]/g, '').slice(0, 28) || `Sheet${idx + 1}`;
                const headerRow = sec.columns?.length
                    ? `<Row>${sec.columns.map((c) => `<Cell><Data ss:Type="String">${xmlEscape(c)}</Data></Cell>`).join('')}</Row>`
                    : '';
                const dataRows = (sec.rows || [])
                    .map(
                        (row) =>
                            `<Row>${row
                                .map((cell) => {
                                    const isNum = typeof cell === 'number' && Number.isFinite(cell);
                                    return `<Cell><Data ss:Type="${isNum ? 'Number' : 'String'}">${xmlEscape(cell)}</Data></Cell>`;
                                })
                                .join('')}</Row>`
                    )
                    .join('');
                return `<Worksheet ss:Name="${safeName}"><Table>${headerRow}${dataRows}</Table></Worksheet>`;
            })
            .join('');

        const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 ${worksheets}
</Workbook>`;

        const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
        triggerDownload(blob, `${filename}.xls`);
    },

    toPdf(filename, title, subtitle, sections) {
        const blob = buildPdfBlob(title, subtitle, sections);
        triggerDownload(blob, `${filename}.pdf`);
    },
};

/**
 * Computes scaling factor and slice count from selected date range or custom dates.
 */
export function computeDateFilterContext(filter) {
    const range = filter?.range || '30d';
    let days = 30;
    let label = 'Last 30 Days';

    if (range === '7d') {
        days = 7;
        label = 'Last 7 Days';
    } else if (range === '90d') {
        days = 90;
        label = 'Last 90 Days';
    } else if (range === 'ytd') {
        days = 365;
        label = 'Year to Date';
    } else if (range === 'custom' && filter.startDate && filter.endDate) {
        const start = new Date(filter.startDate);
        const end = new Date(filter.endDate);
        const diffDays = Math.max(1, Math.round((end - start) / 86400000) + 1);
        days = Math.min(365, diffDays);
        label = `${filter.startDate} to ${filter.endDate}`;
    }

    const scaleFactor = Math.max(0.22, Math.min(1.6, days / 90));
    const sliceCount = days <= 10 ? 4 : days <= 35 ? 7 : days <= 100 ? 10 : 12;
    return { range, days, label, scaleFactor, sliceCount };
}

/**
 * Dashboard Data Provider
 * Loads from:
 * 1) Configured live API endpoint (window.XIVIG_DASHBOARD_CONFIG.endpoints[id])
 * 2) Injected runtime data (window.XIVIG_DASHBOARD_DATA[id])
 * 3) External JSON feed (/data/${id}.json)
 */
export const DashboardDataProvider = {
    async load(dashboardId, filter = {}) {
        const simState = filter.simulateState || 'normal';
        if (simState === 'error') {
            throw new Error('Simulated data source failure: unable to reach telemetry feed.');
        }
        if (simState === 'empty') {
            return { empty: true, meta: { dashboardId, dataSource: 'empty-preview' } };
        }

        const liveEndpoint = window.XIVIG_DASHBOARD_CONFIG?.endpoints?.[dashboardId];
        if (liveEndpoint) {
            const params = new URLSearchParams({
                range: filter.range || '30d',
                ...(filter.startDate ? { startDate: filter.startDate } : {}),
                ...(filter.endDate ? { endDate: filter.endDate } : {}),
            });
            const res = await apiClient.get(`${liveEndpoint}?${params.toString()}`);
            return res.data;
        }

        if (window.XIVIG_DASHBOARD_DATA?.[dashboardId]) {
            return structuredClone(window.XIVIG_DASHBOARD_DATA[dashboardId]);
        }

        const root = window.XIVIG_ROOT || './';
        const candidates = [
            `${root}data/${dashboardId}.json`,
            `./data/${dashboardId}.json`,
            `/data/${dashboardId}.json`,
        ];

        const rawData = await loadStaticJson(`${dashboardId}.json`, candidates);
        if (!rawData) {
            throw new Error(`Dashboard data feed "${dashboardId}.json" could not be loaded.`);
        }

        return rawData;
    },
};

/**
 * Renders or toggles the accessible data table alternative inside a widget card.
 */
export function setWidgetAccessibleTable(widgetEl, caption, columns, rows) {
    if (!widgetEl) return;
    const tableWrap = widgetEl.querySelector('.widget-data-table');
    if (!tableWrap) return;

    const thead = `<thead><tr>${columns.map((c) => `<th scope="col">${escapeHtml(c)}</th>`).join('')}</tr></thead>`;
    const tbody = `<tbody>${rows
        .map((r) => `<tr>${r.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
        .join('')}</tbody>`;

    tableWrap.innerHTML = `
        <div class="table-responsive border rounded-3 mt-3">
            <table class="table table-sm table-hover align-middle mb-0 extra-small">
                <caption class="visually-hidden">${escapeHtml(caption)}</caption>
                ${thead}
                ${tbody}
            </table>
        </div>
    `;
}

/**
 * Manages widget loading, empty, ready, and error visual states cleanly.
 */
export function setWidgetState(widgetEl, state, options = {}) {
    if (!widgetEl) return;
    const body = widgetEl.querySelector('.widget-body-content');
    const stateLayer = widgetEl.querySelector('.widget-state-layer');
    if (!stateLayer) return;

    if (state === 'ready') {
        stateLayer.classList.add('d-none');
        stateLayer.innerHTML = '';
        body?.classList.remove('d-none');
        return;
    }

    body?.classList.add('d-none');
    stateLayer.classList.remove('d-none');

    if (state === 'loading') {
        stateLayer.innerHTML = `
            <div class="py-5 text-center" role="status" aria-live="polite">
                <div class="spinner-border spinner-border-sm text-primary mb-2" aria-hidden="true"></div>
                <div class="placeholder-glow px-4">
                    <span class="placeholder col-8 rounded mb-2"></span>
                    <span class="placeholder col-6 rounded mb-2"></span>
                    <span class="placeholder col-10 rounded"></span>
                </div>
                <p class="text-muted extra-small mt-2 mb-0">Loading widget data...</p>
            </div>
        `;
    } else if (state === 'empty') {
        stateLayer.innerHTML = `
            <div class="py-5 text-center px-3" role="status">
                <i class="bi bi-inbox fs-2 text-muted opacity-50 d-block mb-2" aria-hidden="true"></i>
                <h6 class="fw-bold text-main small mb-1">No Data for Selected Range</h6>
                <p class="text-muted extra-small mb-3">${escapeHtml(options.message || 'Try adjusting the date range or resetting filters.')}</p>
                <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 widget-reset-filter-btn">Reset Filters</button>
            </div>
        `;
        stateLayer.querySelector('.widget-reset-filter-btn')?.addEventListener('click', () => options.onReset?.());
    } else if (state === 'error') {
        stateLayer.innerHTML = `
            <div class="py-5 text-center px-3" role="alert">
                <i class="bi bi-exclamation-triangle-fill fs-2 text-danger opacity-75 d-block mb-2" aria-hidden="true"></i>
                <h6 class="fw-bold text-main small mb-1">Unable to Load Widget</h6>
                <p class="text-muted extra-small mb-3">${escapeHtml(options.message || 'An error occurred while retrieving widget data.')}</p>
                <button type="button" class="btn btn-sm btn-primary rounded-pill px-3 widget-retry-btn">Retry</button>
            </div>
        `;
        stateLayer.querySelector('.widget-retry-btn')?.addEventListener('click', () => options.onRetry?.());
    }
}

/**
 * Common Dashboard Shell Controller
 * Coordinates date filters, custom dates, widget drag/drop ordering,
 * layout presets, visibility toggles, refresh/last-updated, and exports.
 */
export class DashboardShell {
    constructor({ dashboardId, title, gridSelector, onLoad, getExportSections }) {
        this.dashboardId = dashboardId;
        this.title = title;
        this.grid = document.querySelector(gridSelector);
        this.onLoad = onLoad;
        this.getExportSections = getExportSections;
        this.storageKey = getAppStorageKey(`${STORAGE_PREFIX}${dashboardId}`);
        this.filter = {
            range: '30d',
            startDate: '',
            endDate: '',
            simulateState: 'normal',
        };
        this.sortable = null;
    }

    getSavedLayout() {
        try {
            return JSON.parse(localStorage.getItem(this.storageKey)) || {};
        } catch {
            return {};
        }
    }

    saveLayout(partial) {
        const next = { ...this.getSavedLayout(), ...partial };
        localStorage.setItem(this.storageKey, JSON.stringify(next));
    }

    applyLayoutPreferences() {
        if (!this.grid) return;
        const saved = this.getSavedLayout();
        const layoutMode = saved.layoutMode || 'standard';

        this.grid.dataset.layoutMode = layoutMode;
        const layoutSelect = document.getElementById('dashboardLayoutMode');
        if (layoutSelect) layoutSelect.value = layoutMode;

        // Reorder cards based on saved widget IDs
        if (Array.isArray(saved.order) && saved.order.length > 0) {
            const byId = new Map();
            this.grid.querySelectorAll('[data-widget-id]').forEach((el) => {
                byId.set(el.dataset.widgetId, el);
            });
            saved.order.forEach((id) => {
                const el = byId.get(id);
                if (el) this.grid.appendChild(el);
            });
        }

        // Apply column width rules for layoutMode & visibility
        const hidden = new Set(Array.isArray(saved.hidden) ? saved.hidden : []);
        this.grid.querySelectorAll('[data-widget-id]').forEach((el) => {
            const id = el.dataset.widgetId;
            const isHidden = hidden.has(id);
            el.classList.toggle('d-none', isHidden);

            if (!el.dataset.defaultCols) {
                el.dataset.defaultCols = el.className;
            }
            if (layoutMode === 'focus') {
                el.className = `col-12 dashboard-widget-col${isHidden ? ' d-none' : ''}`;
            } else if (layoutMode === 'compact') {
                el.className = `col-lg-4 col-md-6 dashboard-widget-col${isHidden ? ' d-none' : ''}`;
            } else {
                el.className = el.dataset.defaultCols;
                el.classList.toggle('d-none', isHidden);
            }
        });
    }

    initSortable() {
        if (!this.grid || this.sortable) return;
        this.sortable = new Sortable(this.grid, {
            handle: '.widget-drag-handle',
            animation: 180,
            ghostClass: 'dashboard-widget-ghost',
            onEnd: () => {
                const order = Array.from(this.grid.querySelectorAll('[data-widget-id]')).map(
                    (el) => el.dataset.widgetId
                );
                this.saveLayout({ order });
                window.dispatchEvent(new Event('resize'));
            },
        });
    }

    initWidgetControls() {
        if (!this.grid) return;

        // Accessible data-table toggle buttons (swaps visual view cleanly without stretching sibling cards)
        this.grid.querySelectorAll('.widget-table-toggle').forEach((btn) => {
            btn.addEventListener('click', () => {
                const widget = btn.closest('[data-widget-id]');
                const bodyContent = widget?.querySelector('.widget-body-content');
                const tableWrap = widget?.querySelector('.widget-data-table');
                if (!tableWrap || !bodyContent) return;

                const willShow = tableWrap.classList.contains('d-none');
                Array.from(bodyContent.children).forEach((child) => {
                    if (child !== tableWrap) {
                        child.classList.toggle('d-none', willShow);
                    }
                });
                tableWrap.classList.toggle('d-none', !willShow);
                btn.setAttribute('aria-expanded', String(willShow));
                btn.classList.toggle('active', willShow);
                if (!willShow) {
                    window.dispatchEvent(new Event('resize'));
                }
            });
        });

        // Keyboard card reordering (move up/down)
        this.grid.querySelectorAll('.widget-move-up, .widget-move-down').forEach((btn) => {
            btn.addEventListener('click', () => {
                const col = btn.closest('[data-widget-id]');
                if (!col || !this.grid) return;
                if (btn.classList.contains('widget-move-up') && col.previousElementSibling) {
                    this.grid.insertBefore(col, col.previousElementSibling);
                } else if (btn.classList.contains('widget-move-down') && col.nextElementSibling) {
                    this.grid.insertBefore(col.nextElementSibling, col);
                }
                const order = Array.from(this.grid.querySelectorAll('[data-widget-id]')).map(
                    (el) => el.dataset.widgetId
                );
                this.saveLayout({ order });
                btn.focus();
                window.dispatchEvent(new Event('resize'));
            });
        });
    }

    initVisibilityMenu() {
        const menu = document.getElementById('widgetVisibilityMenu');
        if (!menu || !this.grid) return;

        const saved = this.getSavedLayout();
        const hidden = new Set(Array.isArray(saved.hidden) ? saved.hidden : []);
        menu.innerHTML = '';

        this.grid.querySelectorAll('[data-widget-id]').forEach((el) => {
            const id = el.dataset.widgetId;
            const title = el.dataset.widgetTitle || id;
            const item = document.createElement('label');
            item.className = 'dropdown-item d-flex align-items-center gap-2 cursor-pointer small';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'form-check-input mt-0';
            checkbox.checked = !hidden.has(id);
            checkbox.addEventListener('change', () => {
                const currentSaved = this.getSavedLayout();
                const nextHidden = new Set(Array.isArray(currentSaved.hidden) ? currentSaved.hidden : []);
                if (checkbox.checked) nextHidden.delete(id);
                else nextHidden.add(id);
                this.saveLayout({ hidden: Array.from(nextHidden) });
                this.applyLayoutPreferences();
                window.dispatchEvent(new Event('resize'));
            });

            const span = document.createElement('span');
            span.textContent = title;
            item.appendChild(checkbox);
            item.appendChild(span);
            menu.appendChild(item);
        });
    }

    updateTimestamp() {
        const el = document.getElementById('dashboardLastUpdated');
        if (el) {
            const now = new Date();
            el.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            el.setAttribute('datetime', now.toISOString());
        }
    }

    async refresh() {
        const refreshBtn = document.getElementById('dashboardRefreshBtn');
        const icon = refreshBtn?.querySelector('i');
        if (refreshBtn) refreshBtn.disabled = true;
        icon?.classList.add('spin-icon');

        const widgets = this.grid ? Array.from(this.grid.querySelectorAll('[data-widget-id]')) : [];
        widgets.forEach((w) => setWidgetState(w, 'loading'));

        try {
            await this.onLoad(this.filter);
            this.updateTimestamp();
        } finally {
            if (refreshBtn) refreshBtn.disabled = false;
            icon?.classList.remove('spin-icon');
        }
    }

    initToolbar() {
        const rangeSelect = document.getElementById('dashboardDateRange');
        const customWrap = document.getElementById('customDateRangeWrap');
        const startInput = document.getElementById('dashboardDateStart');
        const endInput = document.getElementById('dashboardDateEnd');
        const applyCustomBtn = document.getElementById('applyCustomDateBtn');
        const refreshBtn = document.getElementById('dashboardRefreshBtn');
        const layoutSelect = document.getElementById('dashboardLayoutMode');
        const resetLayoutBtn = document.getElementById('resetDashboardLayoutBtn');
        const statePreviewSelect = document.getElementById('dashboardStatePreview');

        // Default custom date inputs
        const today = new Date();
        const prior = new Date(today.getTime() - 30 * 86400000);
        if (startInput && !startInput.value) startInput.value = prior.toISOString().split('T')[0];
        if (endInput && !endInput.value) endInput.value = today.toISOString().split('T')[0];

        rangeSelect?.addEventListener('change', () => {
            this.filter.range = rangeSelect.value;
            const isCustom = rangeSelect.value === 'custom';
            customWrap?.classList.toggle('d-none', !isCustom);
            if (!isCustom) {
                this.refresh();
            }
        });

        applyCustomBtn?.addEventListener('click', () => {
            const start = startInput?.value;
            const end = endInput?.value;
            if (!start || !end || new Date(start) > new Date(end)) {
                if (window.NotificationService) {
                    window.NotificationService.error('Invalid Date Range', 'Start date must be before or equal to end date.');
                }
                return;
            }
            this.filter.range = 'custom';
            this.filter.startDate = start;
            this.filter.endDate = end;
            this.refresh();
        });

        refreshBtn?.addEventListener('click', () => this.refresh());

        layoutSelect?.addEventListener('change', () => {
            this.saveLayout({ layoutMode: layoutSelect.value });
            this.applyLayoutPreferences();
            window.dispatchEvent(new Event('resize'));
        });

        resetLayoutBtn?.addEventListener('click', () => {
            localStorage.removeItem(this.storageKey);
            window.location.reload();
        });

        statePreviewSelect?.addEventListener('change', () => {
            this.filter.simulateState = statePreviewSelect.value;
            this.refresh();
        });

        // Export handlers
        document.getElementById('exportDashboardCsv')?.addEventListener('click', () => {
            const sections = this.getExportSections();
            DashboardExporter.toCsv(`${this.dashboardId}-report`, sections);
        });
        document.getElementById('exportDashboardExcel')?.addEventListener('click', () => {
            const sections = this.getExportSections();
            DashboardExporter.toExcel(`${this.dashboardId}-report`, sections);
        });
        document.getElementById('exportDashboardPdf')?.addEventListener('click', () => {
            const sections = this.getExportSections();
            const ctx = computeDateFilterContext(this.filter);
            DashboardExporter.toPdf(
                `${this.dashboardId}-report`,
                this.title,
                `Date Range: ${ctx.label}`,
                sections
            );
        });
    }

    async mount() {
        this.applyLayoutPreferences();
        this.initSortable();
        this.initWidgetControls();
        this.initVisibilityMenu();
        this.initToolbar();
        await this.refresh();
    }
}
