/**
 * XIVIG Vanilla JS DataTables Enhancement Engine
 * Zero jQuery dependencies: search filter, column sorting, pagination, bulk selection & accessible captions.
 */
import { buildPaginationWindow } from './ui-kit.js';

export const initDataTables = () => {
    const enhanceTable = (table, { searchPlaceholder = 'Search records...', pageLength = 5, hasCheckboxCol = false } = {}) => {
        if (!table || table.dataset.xvTableEnhanced === '1') return;
        table.dataset.xvTableEnhanced = '1';

        const tbody = table.querySelector('tbody');
        if (!tbody) return;

        const allRows = Array.from(tbody.querySelectorAll('tr'));
        let filteredRows = [...allRows];
        let currentPage = 1;
        let currentPageSize = pageLength;
        let sortCol = -1;
        let sortDir = 1;

        const wrap = table.closest('.table-responsive') || table.parentElement;
        if (!wrap) return;

        // Controls Header (Length + Search)
        const topControls = document.createElement('div');
        topControls.className = 'd-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 xv-datatable-controls';
        topControls.innerHTML = `
            <div class="d-flex align-items-center gap-2">
                <label class="extra-small text-muted mb-0" for="${table.id}-len">Rows</label>
                <select id="${table.id}-len" class="form-select form-select-sm" data-native-select style="width: auto;" aria-label="Rows per page">
                    <option value="5" ${pageLength === 5 ? 'selected' : ''}>5</option>
                    <option value="10" ${pageLength === 10 ? 'selected' : ''}>10</option>
                    <option value="25" ${pageLength === 25 ? 'selected' : ''}>25</option>
                </select>
            </div>
            <div class="input-group input-group-sm" style="max-width: 240px;">
                <span class="input-group-text"><i class="bi bi-search" aria-hidden="true"></i></span>
                <label class="visually-hidden" for="${table.id}-search">${searchPlaceholder}</label>
                <input id="${table.id}-search" type="search" class="form-control" placeholder="${searchPlaceholder}">
            </div>
        `;

        // Controls Footer (Summary + Pagination)
        const footerControls = document.createElement('div');
        footerControls.className = 'd-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 xv-datatable-footer';

        wrap.parentElement.insertBefore(topControls, wrap);
        wrap.parentElement.insertBefore(footerControls, wrap.nextSibling);

        const searchInput = topControls.querySelector(`#${table.id}-search`);
        const lenSelect = topControls.querySelector(`#${table.id}-len`);

        const render = () => {
            const total = filteredRows.length;
            const totalPages = Math.max(1, Math.ceil(total / currentPageSize));
            if (currentPage > totalPages) currentPage = totalPages;

            const startIdx = (currentPage - 1) * currentPageSize;
            const endIdx = Math.min(total, startIdx + currentPageSize);

            allRows.forEach((row) => { row.style.display = 'none'; });
            filteredRows.slice(startIdx, endIdx).forEach((row) => {
                row.style.display = '';
                tbody.appendChild(row);
            });

            footerControls.innerHTML = '';
            const info = document.createElement('div');
            info.className = 'extra-small text-muted';
            info.textContent = total === 0
                ? 'Showing 0 of 0 entries'
                : `Showing ${startIdx + 1} to ${endIdx} of ${total} entries`;

            const nav = document.createElement('nav');
            nav.setAttribute('aria-label', `${table.id} pagination`);
            const ul = document.createElement('ul');
            ul.className = 'pagination pagination-sm mb-0';

            const makeBtn = (label, page, disabled, active, isIcon = false, ariaTxt = '') => {
                const li = document.createElement('li');
                li.className = `page-item${disabled ? ' disabled' : ''}${active ? ' active' : ''}`;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'page-link';
                if (isIcon) {
                    btn.innerHTML = label;
                } else {
                    btn.textContent = label;
                }
                if (ariaTxt) btn.setAttribute('aria-label', ariaTxt);
                else btn.setAttribute('aria-label', `Page ${label}`);
                if (active) btn.setAttribute('aria-current', 'page');
                btn.disabled = disabled;
                btn.addEventListener('click', () => {
                    currentPage = page;
                    render();
                });
                li.appendChild(btn);
                return li;
            };

            ul.appendChild(makeBtn('<i class="bi bi-chevron-left" aria-hidden="true"></i><span class="d-none d-sm-inline">Prev</span>', Math.max(1, currentPage - 1), currentPage <= 1, false, true, 'Previous page'));
            for (const entry of buildPaginationWindow(currentPage, totalPages)) {
                if (typeof entry !== 'number') {
                    const li = document.createElement('li');
                    li.className = 'page-item page-item--ellipsis';
                    li.setAttribute('aria-hidden', 'true');
                    li.innerHTML = '<span class="page-link">&hellip;</span>';
                    ul.appendChild(li);
                } else {
                    ul.appendChild(makeBtn(String(entry), entry, false, entry === currentPage));
                }
            }
            ul.appendChild(makeBtn('<span class="d-none d-sm-inline">Next</span><i class="bi bi-chevron-right" aria-hidden="true"></i>', Math.min(totalPages, currentPage + 1), currentPage >= totalPages, false, true, 'Next page'));
            nav.appendChild(ul);
            footerControls.appendChild(info);
            footerControls.appendChild(nav);
        };

        // Clickable column sorting
        table.querySelectorAll('thead th').forEach((th, idx) => {
            if (hasCheckboxCol && idx === 0) return;
            th.style.cursor = 'pointer';
            th.setAttribute('aria-sort', 'none');
            th.addEventListener('click', () => {
                sortDir = sortCol === idx ? -sortDir : 1;
                sortCol = idx;
                table.querySelectorAll('thead th').forEach((h) => h.setAttribute('aria-sort', 'none'));
                th.setAttribute('aria-sort', sortDir === 1 ? 'ascending' : 'descending');
                filteredRows.sort((a, b) => {
                    const av = a.children[idx]?.textContent?.trim() || '';
                    const bv = b.children[idx]?.textContent?.trim() || '';
                    const an = Number(av.replace(/[^0-9.-]/g, ''));
                    const bn = Number(bv.replace(/[^0-9.-]/g, ''));
                    if (av && bv && !Number.isNaN(an) && !Number.isNaN(bn) && /^\$?[-0-9,]+(\.\d+)?%?$/.test(av)) {
                        return (an - bn) * sortDir;
                    }
                    return av.localeCompare(bv, undefined, { numeric: true }) * sortDir;
                });
                currentPage = 1;
                render();
            });
        });

        searchInput?.addEventListener('input', () => {
            const q = searchInput.value.trim().toLowerCase();
            filteredRows = q
                ? allRows.filter((r) => r.textContent.toLowerCase().includes(q))
                : [...allRows];
            currentPage = 1;
            render();
        });

        lenSelect?.addEventListener('change', () => {
            currentPageSize = Number(lenSelect.value) || pageLength;
            currentPage = 1;
            render();
        });

        render();
    };

    enhanceTable(document.querySelector('#example'), { searchPlaceholder: 'Search records...', pageLength: 5 });
    enhanceTable(document.querySelector('#directory-table'), { searchPlaceholder: 'Find in directory...', pageLength: 5 });
    enhanceTable(document.querySelector('#batch-table'), { searchPlaceholder: 'Filter projects...', pageLength: 5, hasCheckboxCol: true });
    enhanceTable(document.querySelector('#reporting-table'), { searchPlaceholder: 'Filter analytics...', pageLength: 5 });
    enhanceTable(document.querySelector('#responsive-table'), { searchPlaceholder: 'Search inventory...', pageLength: 5 });
    enhanceTable(document.querySelector('#filter-table'), { searchPlaceholder: 'Filter records...', pageLength: 5 });

    // Batch Selection Toolbar (#batch-table)
    const selectAll = document.getElementById('selectAll');
    const bulkBtn = document.getElementById('bulk-delete-btn');
    const batchTable = document.getElementById('batch-table');
    if (batchTable) {
        const updateBulkStatus = () => {
            const checked = batchTable.querySelectorAll('.row-checkbox:checked').length;
            if (bulkBtn) {
                bulkBtn.classList.toggle('d-none', checked === 0);
                const countSpan = bulkBtn.querySelector('span');
                if (countSpan) countSpan.textContent = `Delete Selected (${checked})`;
            }
        };

        selectAll?.addEventListener('change', () => {
            batchTable.querySelectorAll('.row-checkbox').forEach((cb) => {
                cb.checked = selectAll.checked;
            });
            updateBulkStatus();
        });

        batchTable.addEventListener('change', (e) => {
            if (e.target && e.target.classList.contains('row-checkbox')) {
                const all = batchTable.querySelectorAll('.row-checkbox');
                const checked = batchTable.querySelectorAll('.row-checkbox:checked');
                if (selectAll) {
                    selectAll.checked = all.length > 0 && all.length === checked.length;
                }
                updateBulkStatus();
            }
        });
    }
};
