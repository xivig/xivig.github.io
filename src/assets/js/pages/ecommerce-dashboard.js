import { escapeHtml } from '../core/security.js';
import { loadCommerceState } from '../core/commerce-store.js';
import { resolveCmsAsset } from '../core/cms-assets.js';
import { formatCurrency, renderStatusBadge } from './commerce-ui.js';

export function initEcommerceDashboardPage() {
    const root = document.getElementById('ecommerceDashboardRoot');
    if (!root) return;

    const state = loadCommerceState();
    const orders = Array.isArray(state.orders) ? state.orders : [];
    const products = Array.isArray(state.products) ? state.products : [];
    const completedOrders = orders.filter((order) => !['cancelled', 'refunded'].includes(String(order.status).toLowerCase()));
    const grossSales = completedOrders.reduce((sum, order) => sum + (Number(order.total) || 0), 0);
    const lowStockCount = products.filter((product) => Number(product.stock) <= Number(product.lowStockThreshold || 0)).length;

    root.querySelector('#ecomKpiSales').textContent = formatCurrency(grossSales, state.storeSettings);
    root.querySelector('#ecomKpiOrders').textContent = String(orders.length);
    root.querySelector('#ecomKpiAverage').textContent = formatCurrency(completedOrders.length ? grossSales / completedOrders.length : 0, state.storeSettings);
    root.querySelector('#ecomKpiLowStock').textContent = String(lowStockCount);

    const orderRows = root.querySelector('#ecomRecentOrders');
    const recentOrders = [...orders].sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0)).slice(0, 5);
    orderRows.innerHTML = recentOrders.length ? recentOrders.map((order) => `
        <tr>
            <td><a class="fw-bold text-decoration-none" href="ecommerce-order-details.html?id=${encodeURIComponent(order.id)}">${escapeHtml(order.orderNumber || order.id)}</a></td>
            <td>${escapeHtml(order.customerName || 'Customer')}</td>
            <td>${renderStatusBadge(String(order.status || 'pending').toLowerCase())}</td>
            <td class="text-end fw-bold">${formatCurrency(order.total, state.storeSettings)}</td>
        </tr>
    `).join('') : '<tr><td colspan="4" class="text-center text-muted py-4">No orders yet</td></tr>';

    const soldCounts = new Map();
    orders.forEach((order) => (order.items || []).forEach((item) => {
        const id = item.productId || item.id;
        if (id) soldCounts.set(id, (soldCounts.get(id) || 0) + (Number(item.qty ?? item.quantity) || 0));
    }));
    const topProducts = [...products]
        .sort((a, b) => (soldCounts.get(b.id) || 0) - (soldCounts.get(a.id) || 0))
        .slice(0, 5);
    root.querySelector('#ecomTopProducts').innerHTML = topProducts.length ? topProducts.map((product) => `
        <a class="ecom-product-row border-bottom" href="ecommerce-product-detail.html?id=${encodeURIComponent(product.id)}">
            <img src="${escapeHtml(resolveCmsAsset(product.gallery?.[0], 'product-01.jpg'))}" alt="" loading="lazy" width="42" height="42">
            <span class="flex-grow-1 min-w-0"><span class="d-block fw-semibold text-truncate">${escapeHtml(product.name)}</span><span class="extra-small text-muted">${escapeHtml(product.sku || 'No SKU')}</span></span>
            <span class="text-end"><span class="d-block fw-bold">${formatCurrency(product.price, state.storeSettings)}</span><span class="extra-small text-muted">${soldCounts.get(product.id) || 0} sold</span></span>
        </a>
    `).join('') : '<div class="text-muted small p-4">No products in the catalog</div>';

    const analyticsOrders = orders.filter((order) => !['cancelled', 'refunded'].includes(String(order.status || '').toLowerCase()));
    const productById = new Map(products.map((product) => [product.id, product]));
    const productSales = new Map();
    analyticsOrders.forEach((order) => (order.items || []).forEach((item) => {
        const productId = item.productId || item.id;
        if (!productId) return;
        const product = productById.get(productId);
        const quantity = Math.max(0, Number(item.qty ?? item.quantity) || 0);
        const unitPrice = Math.max(0, Number(item.price) || 0);
        const current = productSales.get(productId) || { units: 0, revenue: 0, orders: new Set() };
        current.units += quantity;
        current.revenue += unitPrice * quantity;
        current.orders.add(order.id);
        productSales.set(productId, current);
    }));

    const analyticsRevenue = analyticsOrders.reduce((sum, order) => sum + (Number(order.total) || 0), 0);
    const analyticsUnits = [...productSales.values()].reduce((sum, sales) => sum + sales.units, 0);
    const analyticsProfit = [...productSales.entries()].reduce((sum, [productId, sales]) => {
        const product = productById.get(productId);
        return sum + sales.revenue - ((Number(product?.costPrice) || 0) * sales.units);
    }, 0);
    const setAnalyticsText = (id, value) => {
        const element = root.querySelector(`#${id}`);
        if (element) element.textContent = value;
    };
    setAnalyticsText('analyticsTotalRevenue', formatCurrency(analyticsRevenue, state.storeSettings));
    setAnalyticsText('analyticsUnitsSold', analyticsUnits.toLocaleString());
    setAnalyticsText('analyticsGrossProfit', formatCurrency(analyticsProfit, state.storeSettings));
    setAnalyticsText('analyticsReturnRequests', String(Array.isArray(state.returns) ? state.returns.length : 0));

    const categoryRevenue = new Map();
    productSales.forEach((sales, productId) => {
        const category = productById.get(productId)?.category || 'Other';
        categoryRevenue.set(category, (categoryRevenue.get(category) || 0) + sales.revenue);
    });
    const categoryBreakdown = root.querySelector('#analyticsCategoryBreakdown');
    if (categoryBreakdown) {
        const categories = [...categoryRevenue.entries()].sort((a, b) => b[1] - a[1]);
        const total = categories.reduce((sum, [, revenue]) => sum + revenue, 0);
        categoryBreakdown.innerHTML = categories.length ? categories.map(([category, revenue], index) => {
            const colors = ['#4059E8', '#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6'];
            const color = colors[index % colors.length];
            const share = total ? (revenue / total) * 100 : 0;
            return `
                <div class="d-flex justify-content-between align-items-center py-1.5 ${index < categories.length - 1 ? 'border-bottom' : ''}">
                    <div class="d-flex align-items-center gap-2"><span class="rounded-circle" style="width:10px;height:10px;background:${color};"></span><span class="fs-13 fw-semibold text-dark">${escapeHtml(category)}</span></div>
                    <span class="fs-13 fw-bold text-dark">${formatCurrency(revenue, state.storeSettings)} (${share.toFixed(1)}%)</span>
                </div>`;
        }).join('') : '<p class="small text-muted mb-0">No product sales are recorded for this period.</p>';
    }

    const bestSellersBody = root.querySelector('#productAnalyticsBestSellers');
    if (bestSellersBody) {
        const bestSellers = [...products]
            .sort((a, b) => (productSales.get(b.id)?.revenue || 0) - (productSales.get(a.id)?.revenue || 0))
            .slice(0, 5);
        const merchandiseRevenue = [...productSales.values()].reduce((sum, sales) => sum + sales.revenue, 0);
        bestSellersBody.innerHTML = bestSellers.length ? bestSellers.map((product) => {
            const sales = productSales.get(product.id) || { units: 0, revenue: 0 };
            const revenueShare = merchandiseRevenue ? (sales.revenue / merchandiseRevenue) * 100 : 0;
            const lowStock = Number(product.stock) <= Number(product.lowStockThreshold || 0);
            const stockClass = Number(product.stock) <= 0 ? 'bg-danger-subtle text-danger' : lowStock ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success';
            const image = resolveCmsAsset(product.gallery?.[0], 'product-01.jpg');
            return `
                <tr>
                    <td class="ps-4"><div class="d-flex align-items-center"><img src="${escapeHtml(image)}" alt="" loading="lazy" width="40" height="40" class="analytics-product-thumb rounded-3 me-3 border"><div><a href="ecommerce-product-detail.html?id=${encodeURIComponent(product.id)}" class="fw-bold text-main text-decoration-none">${escapeHtml(product.name)}</a><p class="text-muted extra-small mb-0">${escapeHtml(product.category || 'Uncategorized')} · ${escapeHtml(product.brand || 'Xivig')}</p></div></div></td>
                    <td><span class="badge bg-body-secondary text-main font-monospace">${escapeHtml(product.sku || '—')}</span></td>
                    <td><span class="fw-semibold text-main">${formatCurrency(product.price, state.storeSettings)}</span></td>
                    <td class="text-center"><span class="fw-bold text-main">${sales.units.toLocaleString()}</span></td>
                    <td><span class="fw-bold text-primary">${formatCurrency(sales.revenue, state.storeSettings)}</span></td>
                    <td class="text-center"><span class="badge bg-primary-subtle text-primary fw-bold px-2 py-1 rounded-pill">${revenueShare.toFixed(1)}%</span></td>
                    <td class="text-end pe-4"><span class="badge ${stockClass} rounded-pill px-3 py-1 extra-small fw-bold">${Number(product.stock) || 0} in stock</span></td>
                </tr>`;
        }).join('') : '<tr><td colspan="7" class="text-center text-muted py-4">No products in the catalog.</td></tr>';
    }
}
