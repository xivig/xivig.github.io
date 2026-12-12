import * as bootstrap from 'bootstrap';
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml, sanitizeUrl } from '../core/security.js';
import { resolveCmsAsset } from '../core/cms-assets.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import { mountPagination } from '../components/ui-kit.js';
import {
    loadCommerceState,
    saveCommerceState,
    fetchPaginatedCollection,
    upsertProduct,
    deleteProductsByIds,
    adjustProductStock,
    createOrUpdateOrder,
    transitionOrderStatus,
    deleteOrdersByIds,
    validateCouponCode,
    calculateTotals,
    validateImportedCommerceBundle,
    appendAuditEntry,
    escapeCsvCell,
} from '../core/commerce-store.js';

export function formatCurrency(amount, settings) {
    const sym = settings?.currencySymbol || '$';
    const num = Number(amount) || 0;
    return `${sym}${num.toFixed(2)}`;
}

export function renderStatusBadge(status) {
    const map = {
        active: ['success', 'bi-check-circle-fill', 'Active'],
        low_stock: ['warning', 'bi-exclamation-triangle-fill', 'Low Stock'],
        restocking: ['danger', 'bi-slash-circle-fill', 'Restocking'],
        out_of_stock: ['danger', 'bi-x-circle-fill', 'Out of Stock'],
        draft: ['secondary', 'bi-pencil-square', 'Draft'],
        delivered: ['success', 'bi-check2-circle', 'Delivered'],
        completed: ['success', 'bi-check2-circle', 'Delivered'],
        shipped: ['info', 'bi-truck', 'Shipped'],
        out_for_delivery: ['info', 'bi-truck', 'Out for Delivery'],
        in_transit: ['primary', 'bi-arrow-left-right', 'In Transit'],
        label_created: ['secondary', 'bi-upc-scan', 'Label Created'],
        processing: ['primary', 'bi-arrow-repeat', 'Processing'],
        pending: ['warning', 'bi-clock-history', 'Pending'],
        cancelled: ['danger', 'bi-x-octagon', 'Cancelled'],
        refunded: ['secondary', 'bi-arrow-counterclockwise', 'Refunded'],
        requested: ['warning', 'bi-inbox', 'Requested'],
        approved: ['info', 'bi-check-circle', 'Approved'],
        received: ['primary', 'bi-box-seam', 'Received'],
        rejected: ['danger', 'bi-x-circle', 'Rejected'],
    };
    const [variant, icon, label] = map[String(status || '').toLowerCase()] || ['secondary', 'bi-circle', String(status || 'Unknown')];
    return `<span class="badge bg-${variant}-subtle text-${variant} border border-${variant} border-opacity-25 rounded-pill px-2.5 py-1 extra-small fw-bold"><i class="bi ${icon} me-1" aria-hidden="true"></i>${escapeHtml(label)}</span>`;
}

export function renderServerPaginationFooter(containerEl, result, onPageChange) {
    if (!containerEl) return;
    const { page, totalPages, total, startIndex, endIndex } = result;
    mountPagination(
        containerEl,
        {
            page,
            totalPages,
            total,
            startIndex,
            endIndex,
            ariaLabel: 'Paginated navigation',
            compact: true,
            variant: 'standard',
            showSummary: true,
            summaryNoun: 'server-paginated records',
        },
        onPageChange
    );
}

export function downloadBlob(content, filename, mimeType = 'text/csv') {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

export function openAuditModal(entityType = null, entityId = null) {
    let modalEl = document.getElementById('commerceAuditModal');
    if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.className = 'modal fade';
        modalEl.id = 'commerceAuditModal';
        modalEl.tabIndex = -1;
        modalEl.innerHTML = `
            <div class="modal-dialog modal-dialog-centered modal-lg">
                <div class="modal-content card-box p-0 border rounded-4 shadow-lg overflow-hidden">
                    <div class="modal-header border-bottom px-4 py-3">
                        <h5 class="modal-title fw-bold mb-0 text-main"><i class="bi bi-journal-text text-primary me-2" aria-hidden="true"></i>Commerce Audit History</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body p-0 custom-scroll" style="max-height: 430px; overflow-y: auto;" id="commerceAuditModalBody"></div>
                </div>
            </div>
        `;
        document.body.appendChild(modalEl);
    }

    const state = loadCommerceState();
    const entries = (state.auditLog || []).filter((e) => {
        if (entityType && e.entityType !== entityType) return false;
        if (entityId && e.entityId !== entityId) return false;
        return true;
    });

    const body = document.getElementById('commerceAuditModalBody');
    if (body) {
        body.innerHTML = entries.length === 0
            ? '<div class="p-5 text-center text-muted small">No audit entries recorded for this selection yet.</div>'
            : `<ul class="list-group list-group-flush">${entries.slice(0, 60).map((e) => `
                <li class="list-group-item bg-transparent px-4 py-3 border-bottom">
                    <div class="d-flex justify-content-between align-items-center mb-1">
                        <span class="badge bg-primary-subtle text-primary rounded-pill extra-small fw-bold">${escapeHtml(e.entityType)} &bull; ${escapeHtml(e.action)}</span>
                        <small class="text-muted extra-small font-monospace">${new Date(e.timestamp).toLocaleString()}</small>
                    </div>
                    <div class="small fw-semibold text-main">${escapeHtml(e.summary)}</div>
                    <div class="extra-small text-muted mt-1">Actor: ${escapeHtml(e.actor)} ${e.entityId ? `| Ref: <span class="font-monospace">${escapeHtml(e.entityId)}</span>` : ''}</div>
                </li>
            `).join('')}</ul>`;
    }

    bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

// ---------------------------------------------------------------------------
// 1. PRODUCTS CATALOG LIST (ecommerce-products.html)
// ---------------------------------------------------------------------------
export function initProductsPage() {
    const table = document.getElementById('productsTable');
    if (!table) return;

    const tbody = table.querySelector('tbody');
    const paginationEl = document.getElementById('productsPaginationFooter');
    const searchInput = document.getElementById('productSearchInput');
    const categorySelect = document.getElementById('productCategoryFilter');
    const statusSelect = document.getElementById('productStatusFilter');
    const pageSizeSelect = document.getElementById('productPageSize');
    const selectAllChk = document.getElementById('selectAllProducts');
    const bulkBar = document.getElementById('productsBulkBar');
    const bulkCount = document.getElementById('productsSelectedCount');
    const errorBanner = document.getElementById('productsErrorBanner');
    const errorMsgEl = document.getElementById('productsErrorMessage');

    let query = { page: 1, pageSize: 5, search: '', category: 'all', status: 'all', sortBy: 'updatedAt', sortDir: 'desc', simulateError: false };
    const selectedIds = new Set();

    const updateKpis = () => {
        const state = loadCommerceState();
        const totalUnits = state.products.reduce((s, p) => s + (Number(p.stock) || 0), 0);
        const lowCount = state.products.filter((p) => (p.stock || 0) <= (p.lowStockThreshold || 12)).length;
        const catalogValue = state.products.reduce((s, p) => s + (p.price || 0) * (p.stock || 0), 0);
        const revEl = document.getElementById('kpiCatalogValue');
        const skuEl = document.getElementById('kpiTotalSkus');
        const unitEl = document.getElementById('kpiInventoryUnits');
        const lowEl = document.getElementById('kpiLowStockCount');
        const badgeEl = document.getElementById('productsCountBadge');
        if (revEl) revEl.textContent = formatCurrency(catalogValue, state.storeSettings);
        if (skuEl) skuEl.textContent = String(state.products.length);
        if (unitEl) unitEl.textContent = totalUnits.toLocaleString();
        if (lowEl) lowEl.textContent = `${lowCount} Items`;
        if (badgeEl) badgeEl.textContent = `${state.products.length} Active SKUs`;
    };

    const syncBulkBar = () => {
        if (bulkBar) bulkBar.classList.toggle('d-none', selectedIds.size === 0);
        if (bulkCount) bulkCount.textContent = `${selectedIds.size} selected`;
    };

    const loadProducts = async () => {
        errorBanner?.classList.add('d-none');
        updateKpis();
        try {
            const res = await fetchPaginatedCollection('products', query);
            query.simulateError = false;
            const state = loadCommerceState();
            tbody.innerHTML = '';

            if (res.items.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="7" class="text-center py-5">
                            <i class="bi bi-inbox fs-1 text-muted opacity-50 d-block mb-2" aria-hidden="true"></i>
                            <h6 class="fw-bold text-main mb-1">No matching products found</h6>
                            <p class="small text-muted mb-3">Try clearing search/category filters or add a new SKU to the catalog.</p>
                            <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3" id="resetProductFiltersBtn">Clear Filters</button>
                        </td>
                    </tr>
                `;
                document.getElementById('resetProductFiltersBtn')?.addEventListener('click', () => {
                    query = { ...query, page: 1, search: '', category: 'all', status: 'all' };
                    if (searchInput) searchInput.value = '';
                    if (categorySelect) categorySelect.value = 'all';
                    if (statusSelect) statusSelect.value = 'all';
                    loadProducts();
                });
            } else {
                res.items.forEach((p) => {
                    const threshold = p.lowStockThreshold || 12;
                    const pct = Math.min(100, Math.max(4, Math.round(((p.stock || 0) / Math.max(threshold * 6, 100)) * 100)));
                    const barColor = p.stock === 0 ? 'bg-danger' : p.stock <= threshold ? 'bg-warning' : 'bg-success';
                    const safeThumb = resolveCmsAsset(p.gallery?.[0], 'product-01.jpg');

                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td class="ps-4"><input type="checkbox" class="form-check-input product-row-check" data-id="${escapeHtml(p.id)}" ${selectedIds.has(p.id) ? 'checked' : ''} aria-label="Select ${escapeHtml(p.name)}"></td>
                        <td>
                            <div class="d-flex align-items-center">
                                <div class="p-1 border rounded-3 bg-body-tertiary me-3 flex-shrink-0">
                                    <img src="${escapeHtml(safeThumb)}" class="rounded-2" width="44" height="44" style="object-fit: cover;" alt="${escapeHtml(p.name)}">
                                </div>
                                <div>
                                    <a href="ecommerce-product-detail.html?id=${encodeURIComponent(p.id)}" class="fw-bold text-main text-decoration-none d-block">${escapeHtml(p.name)}</a>
                                    <span class="text-muted extra-small font-monospace">SKU: ${escapeHtml(p.sku)} &bull; ${(p.variants || []).length} variants</span>
                                </div>
                            </div>
                        </td>
                        <td><span class="badge rounded-pill bg-secondary-subtle text-main border px-3 py-1 extra-small fw-semibold">${escapeHtml(p.category)}</span></td>
                        <td>
                            <div class="d-flex align-items-center gap-2">
                                <div class="progress flex-grow-1" style="height: 5px; width: 76px;">
                                    <div class="progress-bar ${barColor}" style="width: ${pct}%"></div>
                                </div>
                                <span class="small fw-bold text-main">${p.stock} pcs</span>
                            </div>
                        </td>
                        <td class="fw-bold text-main">${formatCurrency(p.price, state.storeSettings)}</td>
                        <td>${renderStatusBadge(p.status)}</td>
                        <td class="text-end pe-4">
                            <div class="dropdown">
                                <button class="table-action-btn" type="button" data-bs-toggle="dropdown" data-bs-popper-config='{"strategy":"fixed"}' aria-expanded="false" aria-label="Actions for ${escapeHtml(p.name)}">
                                    <i class="bi bi-three-dots-vertical"></i>
                                </button>
                                <ul class="dropdown-menu dropdown-menu-end shadow-lg border-0 rounded-3">
                                    <li><a class="dropdown-item" href="ecommerce-product-detail.html?id=${encodeURIComponent(p.id)}"><i class="bi bi-eye me-2 text-info"></i> View Details</a></li>
                                    <li><a class="dropdown-item" href="ecommerce-edit-product.html?id=${encodeURIComponent(p.id)}"><i class="bi bi-pencil-square me-2 text-primary"></i> Edit Product</a></li>
                                    <li><button type="button" class="dropdown-item restock-prod-btn" data-id="${escapeHtml(p.id)}"><i class="bi bi-box-arrow-in-down me-2 text-success"></i> Quick Restock (+10)</button></li>
                                    <li><hr class="dropdown-divider my-1"></li>
                                    <li><button type="button" class="dropdown-item text-danger delete-prod-btn" data-id="${escapeHtml(p.id)}" data-name="${escapeHtml(p.name)}"><i class="bi bi-trash3 me-2"></i> Delete SKU</button></li>
                                </ul>
                            </div>
                        </td>
                    `;
                    tbody.appendChild(tr);
                });
            }

            renderServerPaginationFooter(paginationEl, res, (nextPage) => {
                query.page = nextPage;
                loadProducts();
            });
            syncBulkBar();
        } catch (err) {
            query.simulateError = false;
            if (errorBanner) errorBanner.classList.remove('d-none');
            if (errorMsgEl) errorMsgEl.textContent = err.message || 'Failed to load paginated catalog.';
        }
    };

    searchInput?.addEventListener('input', () => {
        query.search = searchInput.value;
        query.page = 1;
        loadProducts();
    });
    categorySelect?.addEventListener('change', () => {
        query.category = categorySelect.value;
        query.page = 1;
        loadProducts();
    });
    statusSelect?.addEventListener('change', () => {
        query.status = statusSelect.value;
        query.page = 1;
        loadProducts();
    });
    pageSizeSelect?.addEventListener('change', () => {
        query.pageSize = parseInt(pageSizeSelect.value, 10) || 5;
        query.page = 1;
        loadProducts();
    });

    table.querySelectorAll('th[data-sort]').forEach((th) => {
        th.style.cursor = 'pointer';
        th.addEventListener('click', () => {
            const col = th.dataset.sort;
            if (query.sortBy === col) {
                query.sortDir = query.sortDir === 'asc' ? 'desc' : 'asc';
            } else {
                query.sortBy = col;
                query.sortDir = 'asc';
            }
            loadProducts();
        });
    });

    selectAllChk?.addEventListener('change', () => {
        tbody.querySelectorAll('.product-row-check').forEach((chk) => {
            chk.checked = selectAllChk.checked;
            if (chk.checked) selectedIds.add(chk.dataset.id);
            else selectedIds.delete(chk.dataset.id);
        });
        syncBulkBar();
    });

    tbody.addEventListener('change', (e) => {
        const chk = e.target.closest('.product-row-check');
        if (!chk) return;
        if (chk.checked) selectedIds.add(chk.dataset.id);
        else selectedIds.delete(chk.dataset.id);
        syncBulkBar();
    });

    tbody.addEventListener('click', async (e) => {
        const delBtn = e.target.closest('.delete-prod-btn');
        if (delBtn) {
            const res = await NotificationService.confirm('Delete Product?', `Remove "${delBtn.dataset.name}" permanently from catalog?`);
            if (res.isConfirmed) {
                deleteProductsByIds([delBtn.dataset.id]);
                selectedIds.delete(delBtn.dataset.id);
                NotificationService.success('Deleted', 'Product removed cleanly.');
                loadProducts();
            }
            return;
        }
        const restockBtn = e.target.closest('.restock-prod-btn');
        if (restockBtn) {
            adjustProductStock(restockBtn.dataset.id, 10, 'Quick Catalog Restock (+10)');
            NotificationService.success('Stock Updated', 'Added 10 units and recorded stock movement.');
            loadProducts();
        }
    });

    document.getElementById('bulkRestockProductsBtn')?.addEventListener('click', () => {
        selectedIds.forEach((id) => adjustProductStock(id, 10, 'Bulk Restock Action'));
        NotificationService.success('Bulk Restock', `Restocked ${selectedIds.size} product(s) by +10 units.`);
        loadProducts();
    });

    document.getElementById('bulkDeleteProductsBtn')?.addEventListener('click', async () => {
        const res = await NotificationService.confirm('Delete Selected?', `Remove ${selectedIds.size} selected catalog SKU(s)?`);
        if (res.isConfirmed) {
            deleteProductsByIds(Array.from(selectedIds));
            selectedIds.clear();
            NotificationService.success('Bulk Deleted', 'Selected items removed from catalog.');
            loadProducts();
        }
    });

    document.getElementById('exportProductsBtn')?.addEventListener('click', () => {
        const state = loadCommerceState();
        const header = ['SKU', 'Name', 'Category', 'Price', 'Stock', 'Status'].map(escapeCsvCell).join(',');
        const lines = state.products.map((p) => [p.sku, p.name, p.category, p.price, p.stock, p.status].map(escapeCsvCell).join(','));
        downloadBlob([header, ...lines].join('\n'), `products-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
    });

    document.getElementById('exportProductsJsonBtn')?.addEventListener('click', () => {
        const state = loadCommerceState();
        downloadBlob(JSON.stringify({ products: state.products }, null, 2), 'commerce-products.json', 'application/json');
    });

    const importInput = document.getElementById('importProductsInput');
    document.getElementById('importProductsTrigger')?.addEventListener('click', () => importInput?.click());
    importInput?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (re) => {
            try {
                const validated = validateImportedCommerceBundle(String(re.target?.result || ''));
                const incoming = validated.data.products || [];
                if (incoming.length === 0) throw new Error('JSON file contains no products array.');
                incoming.forEach((p) => upsertProduct(p));
                NotificationService.success('Import Complete', `Validated and imported ${incoming.length} SKU(s).`);
                loadProducts();
            } catch (err) {
                NotificationService.error('Import Rejected', err.message || 'Malformed commerce JSON.');
            } finally {
                e.target.value = '';
            }
        };
        reader.readAsText(file);
    });

    document.getElementById('simulateProductsErrorBtn')?.addEventListener('click', () => {
        query.simulateError = true;
        loadProducts();
    });
    document.getElementById('retryProductsBtn')?.addEventListener('click', () => {
        query.simulateError = false;
        loadProducts();
    });
    document.getElementById('viewProductsAuditBtn')?.addEventListener('click', () => openAuditModal());

    loadProducts();
    initRoundedSelects(document);
}

// ---------------------------------------------------------------------------
// 2. PRODUCT ADD / EDIT FORM (ecommerce-add-product & ecommerce-edit-product)
// ---------------------------------------------------------------------------
export function initProductFormPage() {
    const form = document.getElementById('addProductForm') || document.getElementById('editProductForm');
    if (!form) return;

    const isEdit = form.id === 'editProductForm';
    const params = new URLSearchParams(window.location.search);
    const editId = params.get('id');
    const state = loadCommerceState();
    const existing = isEdit ? (state.products.find((p) => p.id === editId) || state.products[0]) : null;

    const variantsContainer = document.getElementById('productVariantsList');
    const addVariantBtn = document.getElementById('addVariantRowBtn');

    const renderVariantRow = (v = { name: '', sku: '', price: '', stock: '10' }) => {
        if (!variantsContainer) return;
        const row = document.createElement('div');
        row.className = 'row g-2 align-items-center mb-2 variant-row';
        row.innerHTML = `
            <div class="col-md-4"><input type="text" class="form-control form-control-sm var-name" placeholder="Variant (e.g. US 10 / Black)" value="${escapeHtml(v.name || '')}"></div>
            <div class="col-md-3"><input type="text" class="form-control form-control-sm var-sku font-monospace" placeholder="Variant SKU" value="${escapeHtml(v.sku || '')}"></div>
            <div class="col-md-2"><input type="number" step="0.01" class="form-control form-control-sm var-price" placeholder="Price" value="${escapeHtml(String(v.price ?? ''))}"></div>
            <div class="col-md-2"><input type="number" class="form-control form-control-sm var-stock" placeholder="Stock" value="${escapeHtml(String(v.stock ?? 0))}"></div>
            <div class="col-md-1 text-end"><button type="button" class="btn btn-sm btn-outline-danger rounded-circle remove-variant-btn" aria-label="Remove variant"><i class="bi bi-x-lg"></i></button></div>
        `;
        variantsContainer.appendChild(row);
    };

    if (existing) {
        const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
        setVal('prodNameInput', existing.name);
        setVal('prodBrandInput', existing.brand);
        setVal('prodSlugInput', existing.slug);
        setVal('prodDescInput', existing.description);
        setVal('prodPriceInput', existing.price);
        setVal('prodComparePriceInput', existing.compareAtPrice ?? '');
        setVal('prodCostPriceInput', existing.costPrice ?? '');
        setVal('prodSkuInput', existing.sku);
        setVal('prodStockInput', existing.stock);
        setVal('prodThresholdInput', existing.lowStockThreshold);
        setVal('prodCategoryInput', existing.category);
        setVal('prodStatusInput', existing.status);
        setVal('prodSeoTitleInput', existing.seo?.title || existing.name);
        setVal('prodSeoDescInput', existing.seo?.description || existing.description?.slice(0, 150));
        if (variantsContainer) {
            variantsContainer.innerHTML = '';
            (existing.variants || []).forEach((v) => renderVariantRow(v));
        }
    } else if (variantsContainer && variantsContainer.children.length === 0) {
        renderVariantRow({ name: 'Standard Edition', sku: 'SKU-VAR-01', price: '189.00', stock: '25' });
    }

    addVariantBtn?.addEventListener('click', () => renderVariantRow());
    variantsContainer?.addEventListener('click', (e) => {
        if (e.target.closest('.remove-variant-btn')) {
            e.target.closest('.variant-row')?.remove();
        }
    });

    const syncSeoPreview = () => {
        const title = document.getElementById('prodSeoTitleInput')?.value || document.getElementById('prodNameInput')?.value || 'Product Title';
        const slug = document.getElementById('prodSlugInput')?.value || 'product-slug';
        const desc = document.getElementById('prodSeoDescInput')?.value || document.getElementById('prodDescInput')?.value || '';
        const tEl = document.getElementById('seoPreviewTitle');
        const uEl = document.getElementById('seoPreviewUrl');
        const dEl = document.getElementById('seoPreviewDesc');
        if (tEl) tEl.textContent = title;
        if (uEl) uEl.textContent = `https://shop.xivig.com/products/${slug}`;
        if (dEl) dEl.textContent = desc.slice(0, 160);
    };

    ['prodNameInput', 'prodSlugInput', 'prodDescInput', 'prodSeoTitleInput', 'prodSeoDescInput'].forEach((id) => {
        document.getElementById(id)?.addEventListener('input', syncSeoPreview);
    });
    syncSeoPreview();

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }
        try {
            const variants = Array.from(document.querySelectorAll('#productVariantsList .variant-row')).map((r, i) => ({
                id: `var-${Date.now()}-${i}`,
                name: r.querySelector('.var-name')?.value.trim() || `Option ${i + 1}`,
                sku: r.querySelector('.var-sku')?.value.trim() || '',
                price: Number(r.querySelector('.var-price')?.value) || Number(document.getElementById('prodPriceInput')?.value) || 0,
                stock: Math.max(0, parseInt(r.querySelector('.var-stock')?.value || '0', 10) || 0),
            }));

            const saved = upsertProduct({
                id: existing?.id,
                name: document.getElementById('prodNameInput')?.value,
                brand: document.getElementById('prodBrandInput')?.value,
                slug: document.getElementById('prodSlugInput')?.value,
                description: document.getElementById('prodDescInput')?.value,
                price: document.getElementById('prodPriceInput')?.value,
                compareAtPrice: document.getElementById('prodComparePriceInput')?.value,
                costPrice: document.getElementById('prodCostPriceInput')?.value,
                sku: document.getElementById('prodSkuInput')?.value,
                stock: document.getElementById('prodStockInput')?.value,
                lowStockThreshold: document.getElementById('prodThresholdInput')?.value,
                category: document.getElementById('prodCategoryInput')?.value,
                status: document.getElementById('prodStatusInput')?.value,
                gallery: existing?.gallery || ['images/product-01.jpg', 'images/product-02.jpg'],
                attributes: existing?.attributes || { Category: document.getElementById('prodCategoryInput')?.value || 'General' },
                seo: {
                    title: document.getElementById('prodSeoTitleInput')?.value || document.getElementById('prodNameInput')?.value,
                    description: document.getElementById('prodSeoDescInput')?.value || '',
                    canonical: `/products/${document.getElementById('prodSlugInput')?.value || ''}`,
                },
                variants,
            });
            window.xivigUnsavedChanges?.clearDirty(form.id);
            NotificationService.success('Product Saved', `"${saved.name}" (${saved.sku}) saved to catalog.`);
        } catch (err) {
            NotificationService.error('Validation Error', err.message);
        }
    });
}

// ---------------------------------------------------------------------------
// 3. PRODUCT DETAIL PAGE (ecommerce-product-detail.html)
// ---------------------------------------------------------------------------
export function initProductDetailPage() {
    const root = document.getElementById('productDetailRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const idParam = params.get('id');
    const state = loadCommerceState();
    const product = state.products.find((p) => p.id === idParam || p.sku === idParam) || state.products[1] || state.products[0];
    if (!product) return;

    const mainImg = document.getElementById('mainProductImage');
    const thumbsEl = document.getElementById('productThumbnails');
    const titleEl = document.getElementById('detailProductTitle');
    const skuEl = document.getElementById('detailSkuLabel');
    const catEl = document.getElementById('detailCategoryBadge');
    const priceEl = document.getElementById('detailPrice');
    const compareEl = document.getElementById('detailComparePrice');
    const descEl = document.getElementById('detailDescription');
    const stockBadge = document.getElementById('detailStockBadge');
    const variantsWrap = document.getElementById('detailVariantsPicker');
    const attrsBody = document.getElementById('detailAttributesBody');
    const seoCard = document.getElementById('detailSeoSummary');
    const editLink = document.getElementById('detailEditProductLink');
    const kpiMarginEl = document.getElementById('detailKpiMargin');
    const kpiStockEl = document.getElementById('detailKpiStock');
    const discountBadgeEl = document.getElementById('detailDiscountBadge');
    const marginNoteEl = document.getElementById('detailMarginNote');
    const econEl = document.getElementById('detailEconomicsSummary');
    const quickSwitchEl = document.getElementById('detailQuickProductSwitch');
    const copySkuBtn = document.getElementById('detailCopySkuBtn');

    if (quickSwitchEl) {
        quickSwitchEl.innerHTML = state.products
            .map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === product.id ? 'selected' : ''}>${escapeHtml(p.name)} (${escapeHtml(p.sku)})</option>`)
            .join('');
        quickSwitchEl.addEventListener('change', () => {
            window.location.href = `ecommerce-product-detail.html?id=${encodeURIComponent(quickSwitchEl.value)}`;
        });
    }

    let selectedVariant = product.variants?.[0] || null;
    let qty = 1;

    if (titleEl) titleEl.textContent = product.name;
    if (catEl) catEl.textContent = `${product.category} • ${product.brand}`;
    if (descEl) descEl.textContent = product.description;
    if (editLink) editLink.href = `ecommerce-edit-product.html?id=${encodeURIComponent(product.id)}`;

    const syncSelectedVariantUi = () => {
        const activePrice = Number(selectedVariant?.price ?? product.price) || 0;
        const activeSku = selectedVariant?.sku || product.sku;
        const activeStock = Number(selectedVariant?.stock ?? product.stock) || 0;
        const comparePrice = Number(product.compareAtPrice) || 0;
        const costPrice = Number(product.costPrice) || activePrice * 0.58;
        const marginPct = activePrice > 0 ? Math.max(0, Math.round(((activePrice - costPrice) / activePrice) * 100)) : 0;

        if (skuEl) skuEl.textContent = `SKU: ${activeSku}`;
        if (priceEl) priceEl.textContent = formatCurrency(activePrice, state.storeSettings);
        if (compareEl) {
            compareEl.textContent = comparePrice > activePrice ? formatCurrency(comparePrice, state.storeSettings) : '';
            compareEl.classList.toggle('d-none', !(comparePrice > activePrice));
        }
        if (discountBadgeEl) {
            if (comparePrice > activePrice) {
                const savePct = Math.round(((comparePrice - activePrice) / comparePrice) * 100);
                discountBadgeEl.textContent = `Save ${savePct}%`;
                discountBadgeEl.classList.remove('d-none');
            } else {
                discountBadgeEl.classList.add('d-none');
            }
        }
        if (kpiMarginEl) kpiMarginEl.textContent = `+${marginPct}% Margin`;
        if (kpiStockEl) kpiStockEl.textContent = `${activeStock} Units`;
        if (marginNoteEl) {
            marginNoteEl.textContent = `Est. Cost ${formatCurrency(costPrice, state.storeSettings)} • Gross Profit ${formatCurrency(Math.max(0, activePrice - costPrice), state.storeSettings)}`;
        }
        if (econEl) {
            econEl.innerHTML = `
                <div class="col-6"><div class="p-2.5 rounded-3 border bg-body-tertiary"><div class="extra-small text-muted">List Price</div><div class="fw-bold text-main mt-1">${formatCurrency(activePrice, state.storeSettings)}</div></div></div>
                <div class="col-6"><div class="p-2.5 rounded-3 border bg-body-tertiary"><div class="extra-small text-muted">Unit Cost</div><div class="fw-bold text-main mt-1">${formatCurrency(costPrice, state.storeSettings)}</div></div></div>
                <div class="col-6"><div class="p-2.5 rounded-3 border bg-body-tertiary"><div class="extra-small text-muted">Gross Profit</div><div class="fw-bold text-success mt-1">${formatCurrency(Math.max(0, activePrice - costPrice), state.storeSettings)}</div></div></div>
                <div class="col-6"><div class="p-2.5 rounded-3 border bg-body-tertiary"><div class="extra-small text-muted">Low Stock Alert</div><div class="fw-bold text-main mt-1">${escapeHtml(String(product.lowStockThreshold || 12))} Units</div></div></div>
            `;
        }
        if (stockBadge) {
            stockBadge.className = activeStock > 0
                ? 'badge bg-success-subtle text-success position-absolute top-0 end-0 m-3 px-3 py-1.5 rounded-pill fw-bold border shadow-xs'
                : 'badge bg-danger-subtle text-danger position-absolute top-0 end-0 m-3 px-3 py-1.5 rounded-pill fw-bold border shadow-xs';
            stockBadge.innerHTML = activeStock > 0
                ? `<i class="bi bi-check-circle-fill me-1" aria-hidden="true"></i> ${activeStock} IN STOCK`
                : '<i class="bi bi-x-circle-fill me-1" aria-hidden="true"></i> OUT OF STOCK';
        }
    };

    copySkuBtn?.addEventListener('click', () => {
        const activeSku = selectedVariant?.sku || product.sku;
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(activeSku).catch(() => {});
        }
        NotificationService.success('SKU Copied', `Copied "${activeSku}" to clipboard.`);
    });

    if (thumbsEl && Array.isArray(product.gallery)) {
        const resolvedGallery = product.gallery.map((src) => resolveCmsAsset(src, 'product-01.jpg'));
        thumbsEl.innerHTML = resolvedGallery.map((src, i) => `
            <div class="col-3">
                <button type="button" class="btn p-1 w-100 rounded-3 border ${i === 0 ? 'border-primary border-2 is-active-thumb' : ''} detail-thumb-btn" data-img="${escapeHtml(src)}" aria-label="${escapeHtml(product.name)} thumbnail ${i + 1}">
                    <img src="${escapeHtml(src)}" class="img-fluid rounded-2 d-block" alt="${escapeHtml(product.name)} view ${i + 1}" style="height: 62px; width: 100%; object-fit: cover;">
                </button>
            </div>
        `).join('');
        if (mainImg && resolvedGallery[0]) mainImg.src = resolvedGallery[0];
        thumbsEl.addEventListener('click', (e) => {
            const btn = e.target.closest('.detail-thumb-btn');
            if (!btn) return;
            thumbsEl.querySelectorAll('.detail-thumb-btn').forEach((b) => b.classList.remove('border-primary', 'border-2', 'is-active-thumb'));
            btn.classList.add('border-primary', 'border-2', 'is-active-thumb');
            if (mainImg) mainImg.src = btn.dataset.img;
        });
    }

    if (variantsWrap && Array.isArray(product.variants)) {
        variantsWrap.innerHTML = product.variants.map((v, i) => `
            <button type="button" class="btn btn-sm ${i === 0 ? 'btn-primary' : 'btn-outline-secondary'} rounded-pill px-3 fw-semibold detail-var-btn" data-var-id="${escapeHtml(v.id)}">
                ${escapeHtml(v.name)}
            </button>
        `).join('');
        variantsWrap.addEventListener('click', (e) => {
            const btn = e.target.closest('.detail-var-btn');
            if (!btn) return;
            selectedVariant = product.variants.find((v) => v.id === btn.dataset.varId) || selectedVariant;
            variantsWrap.querySelectorAll('.detail-var-btn').forEach((b) => {
                b.classList.toggle('btn-primary', b === btn);
                b.classList.toggle('btn-outline-secondary', b !== btn);
            });
            syncSelectedVariantUi();
        });
    }

    if (attrsBody && product.attributes) {
        attrsBody.innerHTML = Object.entries(product.attributes).map(([k, v]) => `
            <tr class="border-bottom"><td class="text-muted ps-0 py-2.5">${escapeHtml(k)}</td><td class="fw-bold text-end py-2.5">${escapeHtml(v)}</td></tr>
        `).join('');
    }

    if (seoCard && product.seo) {
        seoCard.innerHTML = `
            <div class="text-primary fw-bold small">${escapeHtml(product.seo.title || product.name)}</div>
            <div class="text-success extra-small font-monospace">https://${escapeHtml(state.storeSettings.domain)}${escapeHtml(product.seo.canonical || `/products/${product.slug}`)}</div>
            <p class="text-muted extra-small mb-0 mt-1">${escapeHtml(product.seo.description || product.description)}</p>
        `;
    }

    const qtyInput = document.getElementById('inputQuantity');
    document.getElementById('btnQtyMinus')?.addEventListener('click', () => {
        if (qty > 1) {
            qty -= 1;
            if (qtyInput) qtyInput.value = String(qty);
        }
    });
    document.getElementById('btnQtyPlus')?.addEventListener('click', () => {
        qty += 1;
        if (qtyInput) qtyInput.value = String(qty);
    });

    document.getElementById('btnAddToCart')?.addEventListener('click', () => {
        const latest = loadCommerceState();
        const existingItem = latest.cart.items.find((i) => i.id === product.id && i.sku === (selectedVariant?.sku || product.sku));
        if (existingItem) {
            existingItem.quantity += qty;
        } else {
            latest.cart.items.push({
                id: product.id,
                name: selectedVariant ? `${product.name} (${selectedVariant.name})` : product.name,
                category: product.category,
                sku: selectedVariant?.sku || product.sku,
                price: selectedVariant?.price ?? product.price,
                quantity: qty,
                icon: 'bi-box-seam',
                image: product.gallery?.[0] || './images/product-01.jpg',
            });
        }
        saveCommerceState(latest, undefined, 'cart');
        NotificationService.success('Added to Basket', `${qty} x "${product.name}" added to your shopping cart.`);
    });

    syncSelectedVariantUi();
    initRoundedSelects(document);
}

// ---------------------------------------------------------------------------
// 4. ORDERS MANAGEMENT (ecommerce-orders.html)
// ---------------------------------------------------------------------------
export function initOrdersPage() {
    const table = document.getElementById('ordersTable');
    if (!table) return;

    const tbody = table.querySelector('tbody');
    const paginationEl = document.getElementById('ordersPaginationFooter');
    const searchInput = document.getElementById('orderSearchInput');
    const selectAllChk = document.getElementById('selectAllOrders');
    const bulkBar = document.getElementById('ordersBulkBar');
    const bulkCount = document.getElementById('ordersSelectedCount');
    const errorBanner = document.getElementById('ordersErrorBanner');
    const pageSizeSelect = document.getElementById('orderPageSize');

    let query = { page: 1, pageSize: 5, search: '', status: 'all', sortBy: 'createdAt', sortDir: 'desc', simulateError: false };
    const selectedIds = new Set();

    const updateKpis = () => {
        const state = loadCommerceState();
        const orders = state.orders;
        const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = String(val); };
        setTxt('kpiTotalOrders', orders.length);
        setTxt('kpiPendingOrders', orders.filter((o) => o.status === 'pending').length);
        setTxt('kpiProcessingOrders', orders.filter((o) => o.status === 'processing' || o.status === 'shipped').length);
        setTxt('kpiDeliveredOrders', orders.filter((o) => o.status === 'delivered').length);
    };

    const syncBulkBar = () => {
        if (bulkBar) bulkBar.classList.toggle('d-none', selectedIds.size === 0);
        if (bulkCount) bulkCount.textContent = `${selectedIds.size} selected`;
    };

    const loadOrders = async () => {
        errorBanner?.classList.add('d-none');
        updateKpis();
        try {
            const res = await fetchPaginatedCollection('orders', query);
            query.simulateError = false;
            const state = loadCommerceState();
            tbody.innerHTML = '';

            if (res.items.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="7" class="text-center py-5">
                            <i class="bi bi-cart-x fs-1 text-muted opacity-50 d-block mb-2" aria-hidden="true"></i>
                            <h6 class="fw-bold text-main mb-1">No orders match current filters</h6>
                            <p class="small text-muted mb-3">Reset status/search filters or create a new order.</p>
                            <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3" id="resetOrderFiltersBtn">Reset Filters</button>
                        </td>
                    </tr>
                `;
                document.getElementById('resetOrderFiltersBtn')?.addEventListener('click', () => {
                    query = { ...query, page: 1, search: '', status: 'all' };
                    if (searchInput) searchInput.value = '';
                    document.querySelectorAll('#orderFilters .nav-link').forEach((n) => n.classList.toggle('active', n.dataset.filter === 'all'));
                    loadOrders();
                });
            } else {
                res.items.forEach((o) => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td class="ps-4"><input type="checkbox" class="form-check-input order-select" data-id="${escapeHtml(o.id)}" ${selectedIds.has(o.id) ? 'checked' : ''} aria-label="Select ${escapeHtml(o.orderNumber)}"></td>
                        <td><a href="ecommerce-order-details.html?id=${encodeURIComponent(o.id)}" class="fw-bold text-primary text-decoration-none font-monospace">${escapeHtml(o.orderNumber)}</a></td>
                        <td>
                            <div class="fw-semibold text-main small">${escapeHtml(o.customerName)}</div>
                            <div class="extra-small text-muted">${escapeHtml(o.customerEmail)}</div>
                        </td>
                        <td class="extra-small text-muted">${new Date(o.createdAt).toLocaleDateString()}</td>
                        <td class="fw-bold text-main">${formatCurrency(o.total, state.storeSettings)}</td>
                        <td>${renderStatusBadge(o.status)}</td>
                        <td class="text-end pe-4">
                            <div class="dropdown">
                                <button class="table-action-btn" type="button" data-bs-toggle="dropdown" data-bs-popper-config='{"strategy":"fixed"}' aria-label="Actions for ${escapeHtml(o.orderNumber)}">
                                    <i class="bi bi-three-dots-vertical"></i>
                                </button>
                                <ul class="dropdown-menu dropdown-menu-end shadow-lg border-0 rounded-3">
                                    <li><a class="dropdown-item" href="ecommerce-order-details.html?id=${encodeURIComponent(o.id)}"><i class="bi bi-eye me-2 text-info"></i> View Details</a></li>
                                    <li><a class="dropdown-item" href="edit-order.html?id=${encodeURIComponent(o.id)}"><i class="bi bi-pencil-square me-2 text-primary"></i> Edit Order</a></li>
                                    <li><button type="button" class="dropdown-item advance-order-btn" data-id="${escapeHtml(o.id)}" data-next="shipped"><i class="bi bi-truck me-2 text-primary"></i> Mark Shipped</button></li>
                                    <li><button type="button" class="dropdown-item advance-order-btn" data-id="${escapeHtml(o.id)}" data-next="delivered"><i class="bi bi-check2-circle me-2 text-success"></i> Mark Delivered</button></li>
                                    ${o.status !== 'cancelled' ? `<li><button type="button" class="dropdown-item text-warning cancel-order-btn" data-id="${escapeHtml(o.id)}" data-num="${escapeHtml(o.orderNumber)}"><i class="bi bi-x-octagon me-2"></i> Cancel &amp; Restore Stock</button></li>` : ''}
                                    <li><hr class="dropdown-divider my-1"></li>
                                    <li><button type="button" class="dropdown-item text-danger delete-order-btn" data-id="${escapeHtml(o.id)}" data-num="${escapeHtml(o.orderNumber)}"><i class="bi bi-trash3 me-2"></i> Delete Order</button></li>
                                </ul>
                            </div>
                        </td>
                    `;
                    tbody.appendChild(tr);
                });
            }

            renderServerPaginationFooter(paginationEl, res, (nextPage) => {
                query.page = nextPage;
                loadOrders();
            });
            syncBulkBar();
        } catch (err) {
            query.simulateError = false;
            errorBanner?.classList.remove('d-none');
            const msgEl = document.getElementById('ordersErrorMessage');
            if (msgEl) msgEl.textContent = err.message || 'Failed to load orders.';
        }
    };

    document.querySelectorAll('#orderFilters .nav-link').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('#orderFilters .nav-link').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            query.status = btn.dataset.filter || 'all';
            query.page = 1;
            loadOrders();
        });
    });

    searchInput?.addEventListener('input', () => {
        query.search = searchInput.value;
        query.page = 1;
        loadOrders();
    });
    pageSizeSelect?.addEventListener('change', () => {
        query.pageSize = parseInt(pageSizeSelect.value, 10) || 5;
        query.page = 1;
        loadOrders();
    });

    table.querySelectorAll('th[data-sort]').forEach((th) => {
        th.style.cursor = 'pointer';
        th.addEventListener('click', () => {
            const col = th.dataset.sort;
            query.sortDir = query.sortBy === col && query.sortDir === 'asc' ? 'desc' : 'asc';
            query.sortBy = col;
            loadOrders();
        });
    });

    selectAllChk?.addEventListener('change', () => {
        tbody.querySelectorAll('.order-select').forEach((chk) => {
            chk.checked = selectAllChk.checked;
            if (chk.checked) selectedIds.add(chk.dataset.id);
            else selectedIds.delete(chk.dataset.id);
        });
        syncBulkBar();
    });

    tbody.addEventListener('change', (e) => {
        const chk = e.target.closest('.order-select');
        if (!chk) return;
        if (chk.checked) selectedIds.add(chk.dataset.id);
        else selectedIds.delete(chk.dataset.id);
        syncBulkBar();
    });

    tbody.addEventListener('click', async (e) => {
        const adv = e.target.closest('.advance-order-btn');
        if (adv) {
            transitionOrderStatus([adv.dataset.id], adv.dataset.next);
            NotificationService.success('Order Updated', `Status changed to ${adv.dataset.next}.`);
            loadOrders();
            return;
        }
        const cancelBtn = e.target.closest('.cancel-order-btn');
        if (cancelBtn) {
            const res = await NotificationService.confirm('Cancel Order?', `Cancel ${cancelBtn.dataset.num} and restore reserved inventory stock?`, 'Cancel Order', 'Keep');
            if (res.isConfirmed) {
                transitionOrderStatus([cancelBtn.dataset.id], 'cancelled');
                NotificationService.info('Order Cancelled', `${cancelBtn.dataset.num} cancelled and stock restored.`);
                loadOrders();
            }
            return;
        }
        const delBtn = e.target.closest('.delete-order-btn');
        if (delBtn) {
            const res = await NotificationService.confirm('Delete Order?', `Permanently delete ${delBtn.dataset.num}?`);
            if (res.isConfirmed) {
                deleteOrdersByIds([delBtn.dataset.id]);
                selectedIds.delete(delBtn.dataset.id);
                loadOrders();
            }
        }
    });

    document.getElementById('bulkOrderStatusBtn')?.addEventListener('click', () => {
        const targetStatus = document.getElementById('bulkOrderStatusSelect')?.value || 'processing';
        transitionOrderStatus(Array.from(selectedIds), targetStatus);
        NotificationService.success('Bulk Updated', `Moved ${selectedIds.size} order(s) to ${targetStatus}.`);
        loadOrders();
    });

    document.getElementById('bulkDeleteOrdersBtn')?.addEventListener('click', async () => {
        const res = await NotificationService.confirm('Delete Selected Orders?', `Delete ${selectedIds.size} order(s)?`);
        if (res.isConfirmed) {
            deleteOrdersByIds(Array.from(selectedIds));
            selectedIds.clear();
            loadOrders();
        }
    });

    document.getElementById('exportOrdersBtn')?.addEventListener('click', () => {
        const state = loadCommerceState();
        const header = ['Order #', 'Customer', 'Email', 'Total', 'Status', 'Tracking'].map(escapeCsvCell).join(',');
        const lines = state.orders.map((o) => [o.orderNumber, o.customerName, o.customerEmail, o.total, o.status, o.trackingNumber].map(escapeCsvCell).join(','));
        downloadBlob([header, ...lines].join('\n'), `orders-${new Date().toISOString().slice(0, 10)}.csv`);
    });

    document.getElementById('simulateOrdersErrorBtn')?.addEventListener('click', () => {
        query.simulateError = true;
        loadOrders();
    });
    document.getElementById('retryOrdersBtn')?.addEventListener('click', () => {
        query.simulateError = false;
        loadOrders();
    });
    document.getElementById('viewOrdersAuditBtn')?.addEventListener('click', () => openAuditModal('Order'));

    loadOrders();
}

// ---------------------------------------------------------------------------
// 5. CREATE / EDIT ORDER (create-order.html, edit-order.html)
// ---------------------------------------------------------------------------
export function initOrderFormPage() {
    const form = document.getElementById('orderEditorForm');
    if (!form) return;

    const params = new URLSearchParams(window.location.search);
    const editId = params.get('id');
    const state = loadCommerceState();
    const existing = editId ? (state.orders.find((o) => o.id === editId || o.orderNumber === editId) || state.orders[0]) : null;

    const customerSelect = document.getElementById('orderCustomerSelect');
    const methodSelect = document.getElementById('orderShippingMethod');
    const productSelect = document.getElementById('orderProductPicker');
    const linesBody = document.getElementById('orderLinesBody');
    const couponInput = document.getElementById('orderCouponInput');

    if (customerSelect) {
        customerSelect.innerHTML = `<option value="">Select customer...</option>` + state.customers.map((c) => `
            <option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${escapeHtml(c.email)})</option>
        `).join('');
    }
    if (methodSelect) {
        methodSelect.innerHTML = state.storeSettings.shippingMethods.map((m) => `
            <option value="${escapeHtml(m.id)}" data-rate="${m.rate}">${escapeHtml(m.name)} (${formatCurrency(m.rate, state.storeSettings)} • ${escapeHtml(m.eta)})</option>
        `).join('');
    }
    if (productSelect) {
        productSelect.innerHTML = state.products.map((p) => `
            <option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} — ${formatCurrency(p.price, state.storeSettings)} (${p.stock} avail)</option>
        `).join('');
    }

    let lineItems = existing ? existing.items.map((it) => ({ ...it })) : [{
        productId: state.products[0]?.id,
        sku: state.products[0]?.sku,
        name: state.products[0]?.name,
        qty: 1,
        price: state.products[0]?.price || 100,
    }];

    if (existing) {
        const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
        setVal('orderCustName', existing.customerName);
        setVal('orderCustEmail', existing.customerEmail);
        setVal('orderCustPhone', existing.customerPhone);
        setVal('orderShipAddress', existing.shippingAddress);
        setVal('orderStatusSelect', existing.status);
        setVal('orderNotesInput', existing.notes);
        if (methodSelect) methodSelect.value = existing.shippingMethodId;
        if (couponInput) couponInput.value = existing.couponCode || '';
    } else if (state.customers[0]) {
        const c = state.customers[0];
        if (customerSelect) customerSelect.value = c.id;
        document.getElementById('orderCustName').value = c.name;
        document.getElementById('orderCustEmail').value = c.email;
        document.getElementById('orderCustPhone').value = c.phone;
        document.getElementById('orderShipAddress').value = c.address;
    }

    customerSelect?.addEventListener('change', () => {
        const c = state.customers.find((x) => x.id === customerSelect.value);
        if (!c) return;
        document.getElementById('orderCustName').value = c.name;
        document.getElementById('orderCustEmail').value = c.email;
        document.getElementById('orderCustPhone').value = c.phone;
        document.getElementById('orderShipAddress').value = c.address;
    });

    const renderLines = () => {
        if (!linesBody) return;
        linesBody.innerHTML = lineItems.map((it, idx) => `
            <tr class="border-bottom">
                <td><div class="fw-semibold text-main small">${escapeHtml(it.name)}</div><div class="extra-small text-muted font-monospace">${escapeHtml(it.sku)}</div></td>
                <td style="width: 90px;"><input type="number" min="1" class="form-control form-control-sm order-line-qty" data-idx="${idx}" value="${it.qty}"></td>
                <td class="fw-bold text-main text-end">${formatCurrency(it.price * it.qty, state.storeSettings)}</td>
                <td class="text-end" style="width: 44px;"><button type="button" class="btn btn-sm btn-link text-danger p-0 remove-order-line" data-idx="${idx}" aria-label="Remove item"><i class="bi bi-trash"></i></button></td>
            </tr>
        `).join('');

        const shipRate = Number(methodSelect?.selectedOptions?.[0]?.dataset?.rate || 0);
        const totals = calculateTotals({
            items: lineItems,
            couponCode: couponInput?.value || '',
            coupons: state.coupons,
            taxRate: state.storeSettings.taxRate,
            shippingCost: shipRate,
            freeShippingThreshold: state.storeSettings.freeShippingThreshold,
        });

        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        setTxt('orderCalcSubtotal', formatCurrency(totals.subtotal, state.storeSettings));
        setTxt('orderCalcDiscount', `-${formatCurrency(totals.discountAmount, state.storeSettings)}`);
        setTxt('orderCalcTax', formatCurrency(totals.taxAmount, state.storeSettings));
        setTxt('orderCalcShipping', totals.shippingCost === 0 ? 'Free' : formatCurrency(totals.shippingCost, state.storeSettings));
        setTxt('orderCalcTotal', formatCurrency(totals.total, state.storeSettings));
        const fb = document.getElementById('orderCouponFeedback');
        if (fb) {
            if (!couponInput?.value.trim()) fb.textContent = '';
            else if (totals.couponResult?.valid) {
                fb.textContent = `Applied ${totals.couponResult.coupon.code} (-${formatCurrency(totals.discountAmount, state.storeSettings)})`;
                fb.className = 'extra-small text-success mt-1';
            } else {
                fb.textContent = totals.couponResult?.error || 'Invalid coupon';
                fb.className = 'extra-small text-danger mt-1';
            }
        }
    };

    document.getElementById('addOrderLineBtn')?.addEventListener('click', () => {
        const p = state.products.find((x) => x.id === productSelect?.value);
        if (!p) return;
        const found = lineItems.find((l) => l.productId === p.id);
        if (found) found.qty += 1;
        else lineItems.push({ productId: p.id, sku: p.sku, name: p.name, qty: 1, price: p.price });
        renderLines();
    });

    linesBody?.addEventListener('input', (e) => {
        const inp = e.target.closest('.order-line-qty');
        if (!inp) return;
        const idx = parseInt(inp.dataset.idx, 10);
        lineItems[idx].qty = Math.max(1, parseInt(inp.value, 10) || 1);
        renderLines();
    });
    linesBody?.addEventListener('click', (e) => {
        const rem = e.target.closest('.remove-order-line');
        if (!rem) return;
        lineItems.splice(parseInt(rem.dataset.idx, 10), 1);
        renderLines();
    });

    methodSelect?.addEventListener('change', renderLines);
    couponInput?.addEventListener('input', renderLines);

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }
        try {
            const saved = createOrUpdateOrder({
                id: existing?.id,
                customerId: customerSelect?.value || existing?.customerId,
                customerName: document.getElementById('orderCustName')?.value,
                customerEmail: document.getElementById('orderCustEmail')?.value,
                customerPhone: document.getElementById('orderCustPhone')?.value,
                shippingAddress: document.getElementById('orderShipAddress')?.value,
                shippingMethodId: methodSelect?.value,
                status: document.getElementById('orderStatusSelect')?.value || 'pending',
                couponCode: couponInput?.value || '',
                notes: document.getElementById('orderNotesInput')?.value || '',
                items: lineItems,
            });
            window.xivigUnsavedChanges?.clearDirty(form.id);
            NotificationService.success('Order Saved', `${saved.orderNumber} (${formatCurrency(saved.total, state.storeSettings)}) persisted.`);
        } catch (err) {
            NotificationService.error('Order Validation Error', err.message);
        }
    });

    renderLines();
}

// ---------------------------------------------------------------------------
// 6. ORDER DETAILS (ecommerce-order-details.html)
// ---------------------------------------------------------------------------
export function initOrderDetailPage() {
    const root = document.getElementById('orderDetailContainer');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const idParam = params.get('id');

    const renderOrder = () => {
        const state = loadCommerceState();
        const order = state.orders.find((o) => o.id === idParam || o.orderNumber === idParam) || state.orders[0];
        if (!order) return;

        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        setTxt('detailOrderNum', order.orderNumber);
        setTxt('detailOrderMeta', `Placed ${new Date(order.createdAt).toLocaleString()} • Payment: ${order.paymentStatus}`);
        setTxt('detailCustomerName', order.customerName);
        setTxt('detailCustomerEmail', order.customerEmail);
        setTxt('detailShipAddress', order.shippingAddress);
        setTxt('detailTrackingNumber', `${order.carrier} • ${order.trackingNumber}`);
        setTxt('detailSubtotal', formatCurrency(order.subtotal, state.storeSettings));
        setTxt('detailDiscount', `-${formatCurrency(order.discountAmount || 0, state.storeSettings)}`);
        setTxt('detailTax', formatCurrency(order.taxAmount, state.storeSettings));
        setTxt('detailShippingCost', formatCurrency(order.shippingCost, state.storeSettings));
        setTxt('detailGrandTotal', formatCurrency(order.total, state.storeSettings));

        const statusHost = document.getElementById('detailOrderStatusBadge');
        if (statusHost) statusHost.innerHTML = renderStatusBadge(order.status);

        const editBtn = document.getElementById('detailEditOrderLink');
        if (editBtn) editBtn.href = `edit-order.html?id=${encodeURIComponent(order.id)}`;

        const itemsTbody = document.getElementById('detailOrderItemsBody');
        if (itemsTbody) {
            itemsTbody.innerHTML = order.items.map((it) => `
                <tr class="border-bottom">
                    <td class="ps-0"><div class="fw-bold text-main small">${escapeHtml(it.name)}</div><div class="extra-small text-muted font-monospace">${escapeHtml(it.sku)}</div></td>
                    <td>${it.qty}</td>
                    <td>${formatCurrency(it.price, state.storeSettings)}</td>
                    <td class="fw-bold text-end pe-0">${formatCurrency(it.price * it.qty, state.storeSettings)}</td>
                </tr>
            `).join('');
        }

        const auditList = document.getElementById('detailOrderAuditList');
        if (auditList) {
            const entries = (state.auditLog || []).filter((e) => e.entityId === order.orderNumber);
            auditList.innerHTML = entries.length === 0
                ? '<div class="text-muted extra-small">No order audit events recorded yet.</div>'
                : entries.map((e) => `<div class="border-start border-2 border-primary ps-3 mb-2.5"><div class="small fw-semibold text-main">${escapeHtml(e.summary)}</div><div class="extra-small text-muted">${new Date(e.timestamp).toLocaleString()}</div></div>`).join('');
        }
    };

    document.getElementById('orderActionShipBtn')?.addEventListener('click', () => {
        const state = loadCommerceState();
        const order = state.orders.find((o) => o.id === idParam || o.orderNumber === idParam) || state.orders[0];
        if (!order) return;
        transitionOrderStatus([order.id], 'shipped');
        renderOrder();
    });
    document.getElementById('orderActionDeliverBtn')?.addEventListener('click', () => {
        const state = loadCommerceState();
        const order = state.orders.find((o) => o.id === idParam || o.orderNumber === idParam) || state.orders[0];
        if (!order) return;
        transitionOrderStatus([order.id], 'delivered');
        renderOrder();
    });
    document.getElementById('orderActionCancelBtn')?.addEventListener('click', async () => {
        const state = loadCommerceState();
        const order = state.orders.find((o) => o.id === idParam || o.orderNumber === idParam) || state.orders[0];
        if (!order) return;
        const res = await NotificationService.confirm('Cancel Order?', `Cancel ${order.orderNumber} and restore inventory?`);
        if (res.isConfirmed) {
            transitionOrderStatus([order.id], 'cancelled');
            renderOrder();
        }
    });

    renderOrder();
}

// ---------------------------------------------------------------------------
// 7. SHOPPING CART & CHECKOUT (ecommerce-cart.html, checkout.html)
// ---------------------------------------------------------------------------
export function initCartAndCheckoutPage() {
    const cartContainer = document.getElementById('cart-items-container');
    const checkoutForm = document.getElementById('checkoutOrderForm');

    if (cartContainer) {
        const renderCart = () => {
            const state = loadCommerceState();
            const items = state.cart?.items || [];
            const totals = calculateTotals({
                items,
                couponCode: state.cart.couponCode || '',
                coupons: state.coupons,
                taxRate: state.storeSettings.taxRate,
                shippingCost: state.storeSettings.shippingMethods[0]?.rate || 0,
                freeShippingThreshold: state.storeSettings.freeShippingThreshold,
            });

            const countEl = document.getElementById('cart-item-count');
            const qtySum = items.reduce((s, it) => s + (Number(it.quantity) || 1), 0);
            if (countEl) countEl.textContent = `${qtySum} ${qtySum === 1 ? 'item' : 'items'}`;

            if (items.length === 0) {
                cartContainer.innerHTML = `
                    <div class="text-center py-5">
                        <i class="bi bi-cart-x fs-1 text-muted opacity-50 d-block mb-3" aria-hidden="true"></i>
                        <h5 class="fw-bold text-main">Your cart is empty</h5>
                        <p class="text-muted small mb-4">Explore the catalog or add variants from product details.</p>
                        <a href="ecommerce-products.html" class="btn btn-primary rounded-pill px-4 fw-semibold">Browse Catalog</a>
                    </div>
                `;
            } else {
                cartContainer.innerHTML = items.map((item) => `
                    <div class="d-flex align-items-center justify-content-between p-4 border-bottom gap-3 flex-wrap">
                        <div class="d-flex align-items-center gap-3">
                            <div class="bg-body-tertiary p-2 rounded-3 border d-flex align-items-center justify-content-center" style="width: 60px; height: 60px;">
                                <i class="bi ${escapeHtml(item.icon || 'bi-box-seam')} text-primary fs-3" aria-hidden="true"></i>
                            </div>
                            <div>
                                <h6 class="fw-bold text-main mb-0">${escapeHtml(item.name)}</h6>
                                <p class="text-muted extra-small mb-1">${escapeHtml(item.category)} &bull; <span class="font-monospace">${escapeHtml(item.sku)}</span></p>
                                <span class="fw-bold text-primary small">${formatCurrency(item.price, state.storeSettings)}</span>
                            </div>
                        </div>
                        <div class="d-flex align-items-center gap-3 ms-auto">
                            <div class="input-group input-group-sm" style="width: 110px;">
                                <button class="btn btn-outline-secondary qty-minus" data-id="${escapeHtml(item.id)}" type="button">-</button>
                                <input type="text" class="form-control text-center fw-bold" value="${item.quantity}" readonly aria-label="Quantity">
                                <button class="btn btn-outline-secondary qty-plus" data-id="${escapeHtml(item.id)}" type="button">+</button>
                            </div>
                            <div class="text-end fw-bold text-main" style="min-width: 82px;">${formatCurrency(item.price * item.quantity, state.storeSettings)}</div>
                            <button type="button" class="btn btn-link text-danger p-1 remove-item" data-id="${escapeHtml(item.id)}" aria-label="Remove ${escapeHtml(item.name)}"><i class="bi bi-trash fs-5"></i></button>
                        </div>
                    </div>
                `).join('');
            }

            const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
            setTxt('summary-subtotal', formatCurrency(totals.subtotal, state.storeSettings));
            setTxt('summary-tax', formatCurrency(totals.taxAmount, state.storeSettings));
            setTxt('summary-shipping', totals.shippingCost === 0 ? 'Free' : formatCurrency(totals.shippingCost, state.storeSettings));
            setTxt('summary-total', formatCurrency(totals.total, state.storeSettings));

            const dRow = document.getElementById('summary-discount-row');
            const dVal = document.getElementById('summary-discount');
            if (dRow && dVal) {
                dRow.classList.toggle('d-none', totals.discountAmount <= 0);
                dVal.textContent = `-${formatCurrency(totals.discountAmount, state.storeSettings)}`;
            }
        };

        cartContainer.addEventListener('click', (e) => {
            const state = loadCommerceState();
            const plus = e.target.closest('.qty-plus');
            const minus = e.target.closest('.qty-minus');
            const rem = e.target.closest('.remove-item');
            if (plus) {
                const it = state.cart.items.find((x) => String(x.id) === plus.dataset.id);
                if (it) { it.quantity += 1; saveCommerceState(state, undefined, 'cart'); renderCart(); }
            } else if (minus) {
                const it = state.cart.items.find((x) => String(x.id) === minus.dataset.id);
                if (it && it.quantity > 1) { it.quantity -= 1; saveCommerceState(state, undefined, 'cart'); renderCart(); }
            } else if (rem) {
                state.cart.items = state.cart.items.filter((x) => String(x.id) !== rem.dataset.id);
                saveCommerceState(state, undefined, 'cart');
                renderCart();
            }
        });

        document.getElementById('empty-cart-btn')?.addEventListener('click', async () => {
            const res = await NotificationService.confirm('Empty Cart?', 'Remove all line items from your shopping basket?');
            if (res.isConfirmed) {
                const state = loadCommerceState();
                state.cart.items = [];
                state.cart.couponCode = '';
                saveCommerceState(state, undefined, 'cart');
                renderCart();
            }
        });

        document.getElementById('applyPromoBtn')?.addEventListener('click', () => {
            const state = loadCommerceState();
            const code = document.getElementById('promoCodeInput')?.value || '';
            const fb = document.getElementById('promoFeedback');
            const totals = calculateTotals({ items: state.cart.items, coupons: state.coupons });
            const validation = validateCouponCode(code, totals.subtotal, state.coupons);
            if (validation.valid) {
                state.cart.couponCode = validation.coupon.code;
                saveCommerceState(state, undefined, 'cart');
                if (fb) {
                    fb.textContent = `Applied ${validation.coupon.code} (-${formatCurrency(validation.discount, state.storeSettings)})`;
                    fb.className = 'extra-small text-success mt-1';
                }
                renderCart();
            } else if (fb) {
                fb.textContent = validation.error;
                fb.className = 'extra-small text-danger mt-1';
            }
        });

        renderCart();
    }

    if (checkoutForm) {
        checkoutForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!checkoutForm.checkValidity()) {
                checkoutForm.reportValidity();
                return;
            }
            const state = loadCommerceState();
            const items = (state.cart?.items || []).map((it) => ({
                productId: it.id,
                sku: it.sku,
                name: it.name,
                qty: it.quantity,
                price: it.price,
            }));
            if (items.length === 0) {
                NotificationService.error('Empty Cart', 'Add at least one item before placing an order.');
                return;
            }
            const first = document.getElementById('checkoutFirstName')?.value || 'Emma';
            const last = document.getElementById('checkoutLastName')?.value || 'Wilson';
            const created = createOrUpdateOrder({
                customerName: `${first} ${last}`.trim(),
                customerEmail: document.getElementById('checkoutEmail')?.value,
                customerPhone: document.getElementById('checkoutPhone')?.value,
                shippingAddress: `${document.getElementById('checkoutStreet')?.value}, ${document.getElementById('checkoutCity')?.value} ${document.getElementById('checkoutZip')?.value}`,
                couponCode: state.cart.couponCode || '',
                items,
            });
            const fresh = loadCommerceState();
            fresh.cart.items = [];
            fresh.cart.couponCode = '';
            saveCommerceState(fresh, undefined, 'cart');
            NotificationService.success('Order Placed', `Created ${created.orderNumber}! Redirecting to details...`);
            setTimeout(() => {
                window.location.href = `ecommerce-order-details.html?id=${encodeURIComponent(created.id)}`;
            }, 650);
        });
    }
}
