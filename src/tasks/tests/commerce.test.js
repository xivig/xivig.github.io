import test from 'node:test';
import assert from 'node:assert/strict';
import {
    loadCommerceState,
    queryPaginatedRecords,
    validateCouponCode,
    calculateTotals,
    upsertProduct,
    adjustProductStock,
    createOrUpdateOrder,
    transitionOrderStatus,
    escapeCsvCell,
    validateImportedCommerceBundle,
} from '../../assets/js/core/commerce-store.js';

function createMemoryStorage() {
    const map = new Map();
    return {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: (k) => map.delete(k),
    };
}

test('Commerce Store: server-side pagination, search filtering, and sorting work deterministically', () => {
    const storage = createMemoryStorage();
    const state = loadCommerceState(storage);
    assert.ok(state.products.length >= 7);

    const page1 = queryPaginatedRecords(state.products, { page: 1, pageSize: 3, sortBy: 'price', sortDir: 'desc' });
    assert.equal(page1.items.length, 3);
    assert.equal(page1.totalPages, Math.ceil(state.products.length / 3));
    assert.ok(page1.items[0].price >= page1.items[1].price);

    const lowOnly = queryPaginatedRecords(state.products, { status: 'low_stock', pageSize: 10 });
    assert.ok(lowOnly.items.length >= 1);
    assert.equal(lowOnly.items[0].status, 'low_stock');
});

test('Commerce Coupons & Totals: percentage, fixed, minimum subtotal, and expiry rules', () => {
    const storage = createMemoryStorage();
    const state = loadCommerceState(storage);
    const refDate = new Date('2026-06-15T12:00:00Z');

    const vip = validateCouponCode('VIP20', 200, state.coupons, refDate);
    assert.equal(vip.valid, true);
    assert.equal(vip.discount, 40);

    const fixed = validateCouponCode('SAVE25', 200, state.coupons, refDate);
    assert.equal(fixed.valid, true);
    assert.equal(fixed.discount, 25);

    const expired = validateCouponCode('EXPIRED10', 200, state.coupons, refDate);
    assert.equal(expired.valid, false);
    assert.match(expired.error, /expired/i);

    const totals = calculateTotals({
        items: [{ price: 100, qty: 2 }],
        couponCode: 'VIP20',
        coupons: state.coupons,
        taxRate: 10,
        shippingCost: 15,
        freeShippingThreshold: 150,
    });
    assert.equal(totals.subtotal, 200);
    assert.equal(totals.discountAmount, 40);
    assert.equal(totals.taxAmount, 16);
    assert.equal(totals.shippingCost, 0); // Free over $150 subtotal
    assert.equal(totals.total, 176);
});

test('Commerce Lifecycle: product CRUD, duplicate SKU block, stock adjust, order placement, cancel & audit', () => {
    const storage = createMemoryStorage();

    const created = upsertProduct({
        name: 'Test Mechanical Keyboard',
        sku: 'KB-TEST-01',
        category: 'Peripherals',
        price: 150,
        stock: 20,
        lowStockThreshold: 5,
    }, storage);
    assert.equal(created.status, 'active');

    assert.throws(() => {
        upsertProduct({ name: 'Duplicate SKU', sku: 'KB-TEST-01', price: 99, stock: 5 }, storage);
    }, /already assigned/i);

    adjustProductStock(created.id, -16, 'Damage inspection', 'NYC-Hub-01', storage);
    let state = loadCommerceState(storage);
    let item = state.products.find((p) => p.id === created.id);
    assert.equal(item.stock, 4);
    assert.equal(item.status, 'low_stock');

    const order = createOrUpdateOrder({
        customerName: 'Ada Lovelace',
        customerEmail: 'ada@analytical.org',
        shippingAddress: '10 Downing St',
        items: [{ productId: created.id, sku: created.sku, name: created.name, qty: 2, price: 150 }],
    }, storage);
    state = loadCommerceState(storage);
    assert.equal(state.products.find((p) => p.id === created.id).stock, 2);

    transitionOrderStatus([order.id], 'cancelled', storage);
    state = loadCommerceState(storage);
    assert.equal(state.products.find((p) => p.id === created.id).stock, 4);
    assert.ok(state.auditLog.some((a) => a.entityId === order.orderNumber && a.action === 'STATUS_CANCELLED'));
});

test('Commerce Security: CSV formula neutralization and JSON bundle validation', () => {
    assert.equal(escapeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
    assert.throws(() => validateImportedCommerceBundle({ products: [{ name: 'Bad' }] }), /Invalid product/i);
    const ok = validateImportedCommerceBundle({ products: [{ name: 'Good', sku: 'G-1', price: 10 }] });
    assert.equal(ok.valid, true);
});
