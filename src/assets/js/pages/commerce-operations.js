import * as bootstrap from 'bootstrap';
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import {
    loadCommerceState,
    saveCommerceState,
    fetchPaginatedCollection,
    adjustProductStock,
    appendAuditEntry,
    escapeCsvCell,
} from '../core/commerce-store.js';
import {
    formatCurrency,
    renderStatusBadge,
    renderServerPaginationFooter,
    downloadBlob,
} from './commerce-ui.js';

/**
 * Commerce Operations Center
 * Powers Customers, Inventory & Low-Stock Alerts, Coupons, Shipping, Returns (RMA), and Audit History.
 */
export function initCommerceOperationsPage() {
    const root = document.getElementById('commerceOperationsRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const validTabs = new Set(['customers', 'inventory', 'coupons', 'shipping', 'returns', 'audit']);
    let activeTab = validTabs.has(params.get('tab')) ? params.get('tab') : 'customers';

    const thead = document.getElementById('opsTableHead');
    const tbody = document.getElementById('opsTableBody');
    const paginationEl = document.getElementById('opsPaginationFooter');
    const searchInput = document.getElementById('opsSearchInput');
    const statusFilter = document.getElementById('opsStatusFilter');
    const pageSizeSelect = document.getElementById('opsPageSize');
    const errorBanner = document.getElementById('opsErrorBanner');
    const errorMsg = document.getElementById('opsErrorMessage');
    const createBtn = document.getElementById('opsPrimaryCreateBtn');
    const createLabel = document.getElementById('opsPrimaryCreateLabel');
    const bulkBar = document.getElementById('opsBulkBar');
    const bulkCount = document.getElementById('opsSelectedCount');
    const bulkActionsWrap = document.getElementById('opsBulkActions');

    const modalEl = document.getElementById('opsActionModal');
    const bsModal = modalEl ? bootstrap.Modal.getOrCreateInstance(modalEl) : null;
    const modalTitle = document.getElementById('opsActionModalTitle');
    const modalBody = document.getElementById('opsModalBody');
    const modalForm = document.getElementById('opsModalForm');

    let query = { page: 1, pageSize: 5, search: '', status: 'all', sortBy: '', sortDir: 'desc', simulateError: false };
    const selectedIds = new Set();
    let activeModalHandler = null;

    const TAB_CONFIG = {
        customers: {
            collection: 'customers',
            createLabel: 'Add Customer',
            filters: [['all', 'All Segments'], ['active', 'Active'], ['inactive', 'Inactive']],
            headers: [
                { key: 'name', label: 'Customer Profile' },
                { key: 'segment', label: 'Segment' },
                { key: 'totalOrders', label: 'Orders' },
                { key: 'totalSpent', label: 'Lifetime Spend' },
                { key: 'lastOrderAt', label: 'Last Activity' },
            ],
        },
        inventory: {
            collection: 'products',
            createLabel: 'Adjust Stock',
            filters: [['all', 'All Stock Levels'], ['low_stock', 'Low Stock Alerts'], ['out_of_stock', 'Out of Stock'], ['active', 'Healthy']],
            headers: [
                { key: 'sku', label: 'SKU' },
                { key: 'name', label: 'Product' },
                { key: 'stock', label: 'Available Stock' },
                { key: 'lowStockThreshold', label: 'Alert Threshold' },
                { key: 'status', label: 'Stock Health' },
            ],
        },
        coupons: {
            collection: 'coupons',
            createLabel: 'Create Coupon',
            filters: [['all', 'All Coupons']],
            headers: [
                { key: 'code', label: 'Code' },
                { key: 'type', label: 'Rule Type' },
                { key: 'value', label: 'Discount' },
                { key: 'expiresAt', label: 'Validity Window' },
                { key: 'usageCount', label: 'Redemptions' },
            ],
        },
        shipping: {
            collection: 'shipments',
            createLabel: 'Update Tracking',
            filters: [['all', 'All Shipments'], ['label_created', 'Label Created'], ['in_transit', 'In Transit'], ['out_for_delivery', 'Out for Delivery'], ['delivered', 'Delivered']],
            headers: [
                { key: 'trackingNumber', label: 'Tracking #' },
                { key: 'orderNumber', label: 'Order' },
                { key: 'carrier', label: 'Carrier & Method' },
                { key: 'destination', label: 'Destination' },
                { key: 'status', label: 'Delivery Status' },
            ],
        },
        returns: {
            collection: 'returns',
            createLabel: 'Log RMA Request',
            filters: [['all', 'All Returns'], ['requested', 'Requested'], ['approved', 'Approved'], ['refunded', 'Refunded'], ['rejected', 'Rejected']],
            headers: [
                { key: 'rmaNumber', label: 'RMA #' },
                { key: 'customerName', label: 'Customer & Order' },
                { key: 'productName', label: 'Item & Reason' },
                { key: 'resolution', label: 'Resolution' },
                { key: 'status', label: 'RMA Status' },
            ],
        },
        audit: {
            collection: 'auditLog',
            createLabel: 'Clear Audit Filter',
            filters: [['all', 'All Entities']],
            headers: [
                { key: 'timestamp', label: 'Timestamp' },
                { key: 'entityType', label: 'Entity' },
                { key: 'action', label: 'Action' },
                { key: 'summary', label: 'Details' },
                { key: 'actor', label: 'Actor' },
            ],
        },
    };

    const syncKpis = () => {
        const state = loadCommerceState();
        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
        setTxt('opsKpiCustomers', state.customers.length);
        setTxt('opsKpiLowStock', state.products.filter((p) => p.stock <= (p.lowStockThreshold || 12)).length);
        setTxt('opsKpiCoupons', state.coupons.filter((c) => c.active).length);
        setTxt('opsKpiShipments', state.shipments.filter((s) => s.status !== 'delivered').length);
        setTxt('opsKpiReturns', state.returns.filter((r) => r.status === 'requested' || r.status === 'approved').length);
        setTxt('opsKpiAudit', state.auditLog.length);
    };

    const syncTabsUi = () => {
        document.querySelectorAll('#opsTabButtons .nav-link').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.opsTab === activeTab);
        });
        const cfg = TAB_CONFIG[activeTab];
        if (createLabel) createLabel.textContent = cfg.createLabel;
        if (createBtn) createBtn.classList.toggle('d-none', activeTab === 'audit');
        if (statusFilter) {
            statusFilter.innerHTML = cfg.filters.map(([val, lbl]) => `<option value="${escapeHtml(val)}">${escapeHtml(lbl)}</option>`).join('');
            statusFilter.value = 'all';
        }
    };

    const syncBulkBar = () => {
        if (bulkBar) bulkBar.classList.toggle('d-none', selectedIds.size === 0 || activeTab === 'audit');
        if (bulkCount) bulkCount.textContent = `${selectedIds.size} selected`;
        if (!bulkActionsWrap) return;

        if (activeTab === 'inventory') {
            bulkActionsWrap.innerHTML = '<button type="button" class="btn btn-sm btn-primary rounded-pill px-3 extra-small fw-bold" id="opsBulkRestockBtn">+20 Units Restock</button>';
            document.getElementById('opsBulkRestockBtn')?.addEventListener('click', () => {
                selectedIds.forEach((id) => adjustProductStock(id, 20, 'Bulk Operations Restock (+20)'));
                NotificationService.success('Restocked', `Adjusted stock (+20) across ${selectedIds.size} SKUs.`);
                renderTable();
            });
        } else if (activeTab === 'shipping') {
            bulkActionsWrap.innerHTML = '<button type="button" class="btn btn-sm btn-success rounded-pill px-3 extra-small fw-bold" id="opsBulkDeliverBtn">Mark Delivered</button>';
            document.getElementById('opsBulkDeliverBtn')?.addEventListener('click', () => {
                const state = loadCommerceState();
                state.shipments.forEach((s) => {
                    if (selectedIds.has(s.id)) {
                        s.status = 'delivered';
                        s.eta = 'Delivered';
                    }
                });
                appendAuditEntry(state, { entityType: 'Shipping', entityId: 'BULK', action: 'SHIPMENTS_DELIVERED', summary: `Marked ${selectedIds.size} shipment(s) delivered` });
                saveCommerceState(state, undefined, 'shipping');
                renderTable();
            });
        } else {
            bulkActionsWrap.innerHTML = '';
        }
    };

    const renderTable = async () => {
        syncKpis();
        errorBanner?.classList.add('d-none');
        const cfg = TAB_CONFIG[activeTab];

        if (thead) {
            thead.innerHTML = `
                <tr>
                    <th class="ps-4" style="width: 40px;"><input type="checkbox" class="form-check-input" id="opsSelectAll" aria-label="Select all rows"></th>
                    ${cfg.headers.map((h) => `<th data-sort="${escapeHtml(h.key)}" style="cursor:pointer;">${escapeHtml(h.label)} <i class="bi bi-arrow-down-up extra-small opacity-50" aria-hidden="true"></i></th>`).join('')}
                    <th class="text-end pe-4">Actions</th>
                </tr>
            `;
            thead.querySelectorAll('th[data-sort]').forEach((th) => {
                th.addEventListener('click', () => {
                    const col = th.dataset.sort;
                    query.sortDir = query.sortBy === col && query.sortDir === 'asc' ? 'desc' : 'asc';
                    query.sortBy = col;
                    renderTable();
                });
            });
            document.getElementById('opsSelectAll')?.addEventListener('change', (e) => {
                tbody.querySelectorAll('.ops-row-check').forEach((chk) => {
                    chk.checked = e.target.checked;
                    if (chk.checked) selectedIds.add(chk.dataset.id);
                    else selectedIds.delete(chk.dataset.id);
                });
                syncBulkBar();
            });
        }

        try {
            const res = await fetchPaginatedCollection(cfg.collection, query);
            query.simulateError = false;
            const state = loadCommerceState();
            tbody.innerHTML = '';

            if (res.items.length === 0) {
                tbody.innerHTML = `
                    <tr><td colspan="7" class="text-center py-5">
                        <i class="bi bi-inbox fs-1 text-muted opacity-50 d-block mb-2" aria-hidden="true"></i>
                        <h6 class="fw-bold text-main mb-1">No records found in ${escapeHtml(activeTab)}</h6>
                        <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 mt-2" id="opsResetFilterBtn">Clear Filters</button>
                    </td></tr>
                `;
                document.getElementById('opsResetFilterBtn')?.addEventListener('click', () => {
                    query = { ...query, page: 1, search: '', status: 'all' };
                    if (searchInput) searchInput.value = '';
                    if (statusFilter) statusFilter.value = 'all';
                    renderTable();
                });
            } else {
                res.items.forEach((row) => {
                    const tr = document.createElement('tr');
                    const rowId = escapeHtml(row.id || '');

                    if (activeTab === 'customers') {
                        tr.innerHTML = `
                            <td class="ps-4"><input type="checkbox" class="form-check-input ops-row-check" data-id="${rowId}"></td>
                            <td><div class="fw-bold text-main small">${escapeHtml(row.name)}</div><div class="extra-small text-muted">${escapeHtml(row.email)}</div></td>
                            <td><span class="badge bg-primary-subtle text-primary rounded-pill extra-small fw-bold">${escapeHtml(row.segment)}</span></td>
                            <td class="fw-semibold">${row.totalOrders}</td>
                            <td class="fw-bold text-main">${formatCurrency(row.totalSpent, state.storeSettings)}</td>
                            <td class="extra-small text-muted">${row.lastOrderAt ? new Date(row.lastOrderAt).toLocaleDateString() : '-'}</td>
                            <td class="text-end pe-4"><button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 extra-small fw-bold view-cust-btn" data-id="${rowId}">History</button></td>
                        `;
                    } else if (activeTab === 'inventory') {
                        tr.innerHTML = `
                            <td class="ps-4"><input type="checkbox" class="form-check-input ops-row-check" data-id="${rowId}"></td>
                            <td class="font-monospace small text-muted">${escapeHtml(row.sku)}</td>
                            <td class="fw-bold text-main small">${escapeHtml(row.name)}</td>
                            <td class="fw-black ${row.stock <= (row.lowStockThreshold || 12) ? 'text-danger' : 'text-success'}">${row.stock} pcs</td>
                            <td class="small text-muted">${row.lowStockThreshold || 12} pcs</td>
                            <td>${renderStatusBadge(row.status)}</td>
                            <td class="text-end pe-4">
                                <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-2.5 extra-small fw-bold adjust-stock-btn" data-id="${rowId}">Adjust Stock</button>
                            </td>
                        `;
                    } else if (activeTab === 'coupons') {
                        const isExpired = row.expiresAt && new Date().toISOString().slice(0, 10) > row.expiresAt;
                        tr.innerHTML = `
                            <td class="ps-4"><input type="checkbox" class="form-check-input ops-row-check" data-id="${rowId}"></td>
                            <td class="font-monospace fw-bold text-primary">${escapeHtml(row.code)}</td>
                            <td><span class="badge bg-secondary-subtle text-main rounded-pill extra-small">${escapeHtml(row.type)}</span></td>
                            <td class="fw-bold text-main">${row.type === 'percentage' ? `${row.value}% OFF` : formatCurrency(row.value, state.storeSettings)}</td>
                            <td class="extra-small ${isExpired ? 'text-danger fw-bold' : 'text-muted'}">${escapeHtml(row.expiresAt)} ${isExpired ? '(Expired)' : ''}</td>
                            <td class="small">${row.usageCount || 0} / ${row.usageLimit || '∞'}</td>
                            <td class="text-end pe-4">
                                <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 extra-small fw-bold toggle-coupon-btn" data-id="${rowId}">${row.active ? 'Disable' : 'Enable'}</button>
                                <button type="button" class="btn btn-sm btn-outline-danger rounded-circle ms-1 del-coupon-btn" data-id="${rowId}" aria-label="Delete coupon"><i class="bi bi-trash"></i></button>
                            </td>
                        `;
                    } else if (activeTab === 'shipping') {
                        tr.innerHTML = `
                            <td class="ps-4"><input type="checkbox" class="form-check-input ops-row-check" data-id="${rowId}"></td>
                            <td class="font-monospace fw-bold text-primary small">${escapeHtml(row.trackingNumber)}</td>
                            <td class="fw-semibold small">${escapeHtml(row.orderNumber)}</td>
                            <td><div class="small fw-semibold text-main">${escapeHtml(row.carrier)}</div><div class="extra-small text-muted">${escapeHtml(row.method)}</div></td>
                            <td class="small text-muted">${escapeHtml(row.destination)}</td>
                            <td>${renderStatusBadge(row.status)}</td>
                            <td class="text-end pe-4">
                                <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-2.5 extra-small fw-bold update-ship-btn" data-id="${rowId}">Update Status</button>
                            </td>
                        `;
                    } else if (activeTab === 'returns') {
                        tr.innerHTML = `
                            <td class="ps-4"><input type="checkbox" class="form-check-input ops-row-check" data-id="${rowId}"></td>
                            <td class="font-monospace fw-bold text-primary">${escapeHtml(row.rmaNumber)}</td>
                            <td><div class="fw-bold text-main small">${escapeHtml(row.customerName)}</div><div class="extra-small text-muted">${escapeHtml(row.orderNumber)}</div></td>
                            <td><div class="small text-main">${escapeHtml(row.productName)}</div><div class="extra-small text-muted">${escapeHtml(row.reason)}</div></td>
                            <td><span class="badge bg-info-subtle text-info rounded-pill extra-small text-capitalize">${escapeHtml(row.resolution.replace('_', ' '))}</span></td>
                            <td>${renderStatusBadge(row.status)}</td>
                            <td class="text-end pe-4">
                                <button type="button" class="btn btn-sm btn-outline-success rounded-pill px-2.5 extra-small fw-bold rma-action-btn" data-id="${rowId}">Process</button>
                            </td>
                        `;
                    } else {
                        tr.innerHTML = `
                            <td class="ps-4"><i class="bi bi-dot text-primary fs-4" aria-hidden="true"></i></td>
                            <td class="extra-small text-muted font-monospace">${new Date(row.timestamp).toLocaleString()}</td>
                            <td><span class="badge bg-secondary-subtle text-main rounded-pill extra-small">${escapeHtml(row.entityType)}</span></td>
                            <td class="font-monospace extra-small fw-bold text-primary">${escapeHtml(row.action)}</td>
                            <td class="small text-main">${escapeHtml(row.summary)}</td>
                            <td class="extra-small text-muted">${escapeHtml(row.actor)}</td>
                        `;
                    }
                    tbody.appendChild(tr);
                });
            }

            renderServerPaginationFooter(paginationEl, res, (nextPage) => {
                query.page = nextPage;
                renderTable();
            });
            syncBulkBar();
        } catch (err) {
            query.simulateError = false;
            errorBanner?.classList.remove('d-none');
            if (errorMsg) errorMsg.textContent = err.message || 'Operations query failed.';
        }
    };

    document.getElementById('opsTabButtons')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-ops-tab]');
        if (!btn) return;
        activeTab = btn.dataset.opsTab;
        selectedIds.clear();
        query = { page: 1, pageSize: Number(pageSizeSelect?.value || 5), search: '', status: 'all', sortBy: '', sortDir: 'desc', simulateError: false };
        if (searchInput) searchInput.value = '';
        syncTabsUi();
        renderTable();
    });

    searchInput?.addEventListener('input', () => { query.search = searchInput.value; query.page = 1; renderTable(); });
    statusFilter?.addEventListener('change', () => { query.status = statusFilter.value; query.page = 1; renderTable(); });
    pageSizeSelect?.addEventListener('change', () => { query.pageSize = parseInt(pageSizeSelect.value, 10) || 5; query.page = 1; renderTable(); });
    document.getElementById('opsSimulateErrorBtn')?.addEventListener('click', () => { query.simulateError = true; renderTable(); });
    document.getElementById('opsRetryBtn')?.addEventListener('click', () => { query.simulateError = false; renderTable(); });

    tbody.addEventListener('change', (e) => {
        const chk = e.target.closest('.ops-row-check');
        if (!chk) return;
        if (chk.checked) selectedIds.add(chk.dataset.id);
        else selectedIds.delete(chk.dataset.id);
        syncBulkBar();
    });

    tbody.addEventListener('click', async (e) => {
        const state = loadCommerceState();

        const custBtn = e.target.closest('.view-cust-btn');
        if (custBtn) {
            const cust = state.customers.find((c) => c.id === custBtn.dataset.id);
            if (!cust) return;
            const custOrders = state.orders.filter((o) => o.customerEmail.toLowerCase() === cust.email.toLowerCase());
            modalTitle.textContent = `Customer Profile — ${cust.name}`;
            modalBody.innerHTML = `
                <div class="mb-3 small"><strong>Email:</strong> ${escapeHtml(cust.email)}<br><strong>Address:</strong> ${escapeHtml(cust.address)}</div>
                <h6 class="extra-small fw-bold text-uppercase text-muted">Order History (${custOrders.length})</h6>
                <ul class="list-group list-group-flush mb-3">${custOrders.map((o) => `<li class="list-group-item bg-transparent px-0 d-flex justify-content-between small"><span>${escapeHtml(o.orderNumber)}</span><strong>${formatCurrency(o.total, state.storeSettings)}</strong></li>`).join('') || '<li class="list-group-item bg-transparent px-0 small text-muted">No orders yet</li>'}</ul>
                <h6 class="extra-small fw-bold text-uppercase text-muted">Activity Log</h6>
                <div class="extra-small text-muted">${(cust.activity || []).map((a) => `<div>&bull; ${escapeHtml(a.action)}</div>`).join('')}</div>
            `;
            document.getElementById('opsModalSubmitBtn').classList.add('d-none');
            activeModalHandler = null;
            bsModal?.show();
            return;
        }

        const stockBtn = e.target.closest('.adjust-stock-btn');
        if (stockBtn) {
            const prod = state.products.find((p) => p.id === stockBtn.dataset.id);
            if (!prod) return;
            document.getElementById('opsModalSubmitBtn').classList.remove('d-none');
            modalTitle.textContent = `Adjust Stock — ${prod.sku}`;
            modalBody.innerHTML = `
                <p class="small text-muted mb-3">Current stock for <strong>${escapeHtml(prod.name)}</strong>: ${prod.stock} units</p>
                <div class="mb-3"><label class="form-label small fw-bold" for="modalStockDelta">Quantity Delta (+/-)</label><input type="number" class="form-control" id="modalStockDelta" value="15" required></div>
                <div class="mb-0"><label class="form-label small fw-bold" for="modalStockReason">Adjustment Reason</label><input type="text" class="form-control" id="modalStockReason" value="Warehouse restock receipt" required></div>
            `;
            activeModalHandler = () => {
                adjustProductStock(prod.id, document.getElementById('modalStockDelta').value, document.getElementById('modalStockReason').value, state.storeSettings.defaultWarehouse);
                NotificationService.success('Stock Adjusted', `Inventory updated for ${prod.sku}.`);
                renderTable();
            };
            bsModal?.show();
            return;
        }

        const toggleCoupon = e.target.closest('.toggle-coupon-btn');
        if (toggleCoupon) {
            const c = state.coupons.find((x) => x.id === toggleCoupon.dataset.id);
            if (c) {
                c.active = !c.active;
                appendAuditEntry(state, { entityType: 'Coupon', entityId: c.code, action: c.active ? 'COUPON_ENABLED' : 'COUPON_DISABLED', summary: `${c.code} set to ${c.active ? 'active' : 'inactive'}` });
                saveCommerceState(state, undefined, 'coupons');
                renderTable();
            }
            return;
        }

        const delCoupon = e.target.closest('.del-coupon-btn');
        if (delCoupon) {
            const res = await NotificationService.confirm('Delete Coupon?', 'Remove this promo rule permanently?');
            if (res.isConfirmed) {
                state.coupons = state.coupons.filter((x) => x.id !== delCoupon.dataset.id);
                saveCommerceState(state, undefined, 'coupons');
                renderTable();
            }
            return;
        }

        const shipBtn = e.target.closest('.update-ship-btn');
        if (shipBtn) {
            const s = state.shipments.find((x) => x.id === shipBtn.dataset.id);
            if (!s) return;
            document.getElementById('opsModalSubmitBtn').classList.remove('d-none');
            modalTitle.textContent = `Update Shipment — ${s.trackingNumber}`;
            modalBody.innerHTML = `
                <div class="mb-3"><label class="form-label small fw-bold" for="modalShipStatus">Delivery Status</label>
                    <select class="form-select" id="modalShipStatus">
                        <option value="label_created" ${s.status === 'label_created' ? 'selected' : ''}>Label Created</option>
                        <option value="in_transit" ${s.status === 'in_transit' ? 'selected' : ''}>In Transit</option>
                        <option value="out_for_delivery" ${s.status === 'out_for_delivery' ? 'selected' : ''}>Out for Delivery</option>
                        <option value="delivered" ${s.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                        <option value="exception" ${s.status === 'exception' ? 'selected' : ''}>Delivery Exception</option>
                    </select>
                </div>
                <div class="mb-0"><label class="form-label small fw-bold" for="modalShipEta">Estimated Delivery</label><input type="text" class="form-control" id="modalShipEta" value="${escapeHtml(s.eta)}"></div>
            `;
            activeModalHandler = () => {
                s.status = document.getElementById('modalShipStatus').value;
                s.eta = document.getElementById('modalShipEta').value;
                s.updatedAt = Date.now();
                appendAuditEntry(state, { entityType: 'Shipping', entityId: s.trackingNumber, action: `SHIPMENT_${s.status.toUpperCase()}`, summary: `${s.orderNumber} shipment updated to ${s.status}` });
                saveCommerceState(state, undefined, 'shipping');
                renderTable();
            };
            bsModal?.show();
            return;
        }

        const rmaBtn = e.target.closest('.rma-action-btn');
        if (rmaBtn) {
            const r = state.returns.find((x) => x.id === rmaBtn.dataset.id);
            if (!r) return;
            document.getElementById('opsModalSubmitBtn').classList.remove('d-none');
            modalTitle.textContent = `Process Return — ${r.rmaNumber}`;
            modalBody.innerHTML = `
                <div class="mb-3"><label class="form-label small fw-bold" for="modalRmaStatus">RMA Status</label>
                    <select class="form-select" id="modalRmaStatus">
                        <option value="requested" ${r.status === 'requested' ? 'selected' : ''}>Requested</option>
                        <option value="approved" ${r.status === 'approved' ? 'selected' : ''}>Approved</option>
                        <option value="received" ${r.status === 'received' ? 'selected' : ''}>Received at Hub</option>
                        <option value="refunded" ${r.status === 'refunded' ? 'selected' : ''}>Refund Issued</option>
                        <option value="rejected" ${r.status === 'rejected' ? 'selected' : ''}>Rejected</option>
                    </select>
                </div>
                <div class="mb-0"><label class="form-label small fw-bold" for="modalRmaResolution">Resolution Type</label>
                    <select class="form-select" id="modalRmaResolution">
                        <option value="refund" ${r.resolution === 'refund' ? 'selected' : ''}>Full Refund</option>
                        <option value="replacement" ${r.resolution === 'replacement' ? 'selected' : ''}>Replacement Dispatch</option>
                        <option value="store_credit" ${r.resolution === 'store_credit' ? 'selected' : ''}>Store Credit</option>
                    </select>
                </div>
            `;
            activeModalHandler = () => {
                r.status = document.getElementById('modalRmaStatus').value;
                r.resolution = document.getElementById('modalRmaResolution').value;
                appendAuditEntry(state, { entityType: 'Return', entityId: r.rmaNumber, action: `RMA_${r.status.toUpperCase()}`, summary: `${r.rmaNumber} marked ${r.status} (${r.resolution})` });
                saveCommerceState(state, undefined, 'returns');
                NotificationService.success('Return Updated', `${r.rmaNumber} updated to ${r.status}.`);
                renderTable();
            };
            bsModal?.show();
        }
    });

    createBtn?.addEventListener('click', () => {
        const state = loadCommerceState();
        document.getElementById('opsModalSubmitBtn').classList.remove('d-none');

        if (activeTab === 'coupons') {
            modalTitle.textContent = 'Create Promo Coupon';
            modalBody.innerHTML = `
                <div class="mb-3"><label class="form-label small fw-bold" for="cpnCode">Coupon Code <span class="text-danger">*</span></label><input type="text" class="form-control text-uppercase font-monospace" id="cpnCode" placeholder="SPRING25" required></div>
                <div class="row g-3 mb-3">
                    <div class="col-6"><label class="form-label small fw-bold" for="cpnType">Discount Type</label><select class="form-select" id="cpnType"><option value="percentage">Percentage (%)</option><option value="fixed">Fixed Amount ($)</option></select></div>
                    <div class="col-6"><label class="form-label small fw-bold" for="cpnVal">Value <span class="text-danger">*</span></label><input type="number" step="0.01" min="1" class="form-control" id="cpnVal" value="15" required></div>
                </div>
                <div class="row g-3">
                    <div class="col-6"><label class="form-label small fw-bold" for="cpnMin">Min Order ($)</label><input type="number" min="0" class="form-control" id="cpnMin" value="50"></div>
                    <div class="col-6"><label class="form-label small fw-bold" for="cpnExp">Expiry Date</label><input type="date" class="form-control" id="cpnExp" value="2027-12-31" required></div>
                </div>
            `;
            activeModalHandler = () => {
                const code = document.getElementById('cpnCode').value.trim().toUpperCase();
                state.coupons.unshift({
                    id: `cpn-${Date.now()}`,
                    code,
                    type: document.getElementById('cpnType').value,
                    value: Number(document.getElementById('cpnVal').value) || 10,
                    minOrderAmount: Number(document.getElementById('cpnMin').value) || 0,
                    startsAt: new Date().toISOString().slice(0, 10),
                    expiresAt: document.getElementById('cpnExp').value,
                    usageCount: 0,
                    usageLimit: 500,
                    active: true,
                });
                appendAuditEntry(state, { entityType: 'Coupon', entityId: code, action: 'COUPON_CREATED', summary: `Created coupon ${code}` });
                saveCommerceState(state, undefined, 'coupons');
                renderTable();
            };
            bsModal?.show();
        } else if (activeTab === 'customers') {
            modalTitle.textContent = 'Add Customer Profile';
            modalBody.innerHTML = `
                <div class="mb-3"><label class="form-label small fw-bold" for="newCustName">Full Name</label><input type="text" class="form-control" id="newCustName" required></div>
                <div class="mb-3"><label class="form-label small fw-bold" for="newCustEmail">Email</label><input type="email" class="form-control" id="newCustEmail" required></div>
                <div class="mb-0"><label class="form-label small fw-bold" for="newCustSegment">Segment</label><select class="form-select" id="newCustSegment"><option value="New">New</option><option value="Returning">Returning</option><option value="VIP">VIP</option><option value="Enterprise">Enterprise</option></select></div>
            `;
            activeModalHandler = () => {
                const name = document.getElementById('newCustName').value.trim();
                state.customers.unshift({
                    id: `cust-${Date.now()}`,
                    name,
                    email: document.getElementById('newCustEmail').value.trim(),
                    phone: '',
                    segment: document.getElementById('newCustSegment').value,
                    status: 'active',
                    address: 'Customer Address Pending',
                    totalOrders: 0,
                    totalSpent: 0,
                    lastOrderAt: Date.now(),
                    activity: [{ at: Date.now(), action: 'Customer profile created in Operations Hub' }],
                });
                saveCommerceState(state, undefined, 'customers');
                renderTable();
            };
            bsModal?.show();
        } else if (activeTab === 'returns') {
            modalTitle.textContent = 'Log Return / RMA Request';
            modalBody.innerHTML = `
                <div class="mb-3"><label class="form-label small fw-bold" for="rmaOrder">Order #</label><input type="text" class="form-control font-monospace" id="rmaOrder" value="#ORD-9042" required></div>
                <div class="mb-3"><label class="form-label small fw-bold" for="rmaCust">Customer Name</label><input type="text" class="form-control" id="rmaCust" value="Emma Wilson" required></div>
                <div class="mb-3"><label class="form-label small fw-bold" for="rmaProd">Product</label><input type="text" class="form-control" id="rmaProd" value="CyberPulse Pro ANC Headset" required></div>
                <div class="mb-3"><label class="form-label small fw-bold" for="rmaReason">Reason</label><input type="text" class="form-control" id="rmaReason" value="Customer preference return" required></div>
                <div class="mb-0"><label class="form-label small fw-bold" for="rmaResolution">Resolution</label><select class="form-select" id="rmaResolution"><option value="refund">Refund</option><option value="replacement">Replacement</option><option value="store_credit">Store Credit</option></select></div>
            `;
            activeModalHandler = () => {
                const rmaNumber = `#RMA-${302 + state.returns.length}`;
                state.returns.unshift({
                    id: `rma-${Date.now()}`,
                    rmaNumber,
                    orderNumber: document.getElementById('rmaOrder').value.trim(),
                    customerName: document.getElementById('rmaCust').value.trim(),
                    productName: document.getElementById('rmaProd').value.trim(),
                    sku: 'SKU-RMA',
                    reason: document.getElementById('rmaReason').value.trim(),
                    resolution: document.getElementById('rmaResolution').value,
                    amount: 99,
                    status: 'requested',
                    requestedAt: Date.now(),
                });
                appendAuditEntry(state, { entityType: 'Return', entityId: rmaNumber, action: 'RMA_LOGGED', summary: `Logged ${rmaNumber}` });
                saveCommerceState(state, undefined, 'returns');
                renderTable();
            };
            bsModal?.show();
        } else if (activeTab === 'inventory' && state.products[0]) {
            const p = state.products[0];
            modalTitle.textContent = `Adjust Stock — ${p.sku}`;
            modalBody.innerHTML = `
                <p class="small text-muted">Adjust stock for <strong>${escapeHtml(p.name)}</strong> (current: ${p.stock})</p>
                <div class="mb-3"><label class="form-label small fw-bold" for="quickDelta">Delta (+/-)</label><input type="number" class="form-control" id="quickDelta" value="25" required></div>
                <div class="mb-0"><label class="form-label small fw-bold" for="quickReason">Reason</label><input type="text" class="form-control" id="quickReason" value="Scheduled replenishment" required></div>
            `;
            activeModalHandler = () => {
                adjustProductStock(p.id, document.getElementById('quickDelta').value, document.getElementById('quickReason').value);
                renderTable();
            };
            bsModal?.show();
        }
    });

    modalForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!modalForm.checkValidity()) {
            modalForm.reportValidity();
            return;
        }
        if (typeof activeModalHandler === 'function') {
            activeModalHandler();
        }
        bsModal?.hide();
    });

    document.getElementById('opsExportCsvBtn')?.addEventListener('click', () => {
        const state = loadCommerceState();
        const cfg = TAB_CONFIG[activeTab];
        const rows = state[cfg.collection] || [];
        const keys = cfg.headers.map((h) => h.key);
        const headerLine = keys.map(escapeCsvCell).join(',');
        const lines = rows.map((r) => keys.map((k) => escapeCsvCell(r[k])).join(','));
        downloadBlob([headerLine, ...lines].join('\n'), `commerce-${activeTab}-${new Date().toISOString().slice(0, 10)}.csv`);
    });

    syncTabsUi();
    renderTable();
}
