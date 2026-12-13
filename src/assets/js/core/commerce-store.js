/**
 * XIVIG Commerce Core Engine v1
 * Centralized persistent store (Demo LocalStorage + optional live API adapter),
 * simulated server-side pagination/sorting/filtering, RBAC-aware audit logging,
 * inventory stock movements, coupon validation, RMA returns, shipping tracking,
 * and schema-validated CSV/JSON import & export.
 */

import { apiClient } from './api-client.js';
import { sanitizeHexColor, sanitizeUrl } from './security.js';
import { getAppStorageKey } from './navigation-state.js';

export const COMMERCE_STORAGE_KEY = 'xivig_commerce_store_v1';
export const COMMERCE_SYNC_CHANNEL = 'xivig-commerce-sync-v1';

const SAFE_CSV_PREFIX_RE = /^[=+\-@]/;
const CYBERPULSE_GALLERY = [
    './images/cyberpulse-headset.svg',
    './images/cyberpulse-headset-silver.svg',
    './images/cyberpulse-headset-details.svg',
];
const LEGACY_CYBERPULSE_GALLERY = [
    './images/product-01.jpg',
    './images/product-04.jpg',
    './images/product-02.jpg',
];

export function escapeCsvCell(value) {
    const str = String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
    const neutralized = SAFE_CSV_PREFIX_RE.test(str) ? `'${str}` : str;
    return `"${neutralized.replace(/"/g, '""')}"`;
}

export function getCommerceApiConfig() {
    const cfg = (typeof window !== 'undefined' && window.XIVIG_COMMERCE_API) || {};
    return {
        mode: cfg.mode === 'live' ? 'live' : 'demo',
        baseUrl: typeof cfg.baseUrl === 'string' ? cfg.baseUrl : '/api/commerce',
    };
}

function createDefaultState() {
    const now = Date.now();
    return {
        schemaVersion: 1,
        storeSettings: {
            storeName: 'Xivig Studio Flagship',
            legalEntity: 'Xivig Systems Inc.',
            supportEmail: 'support@xivig.com',
            domain: 'shop.xivig.com',
            currency: 'USD',
            currencySymbol: '$',
            taxRate: 10,
            taxInclusive: false,
            freeShippingThreshold: 150,
            defaultWarehouse: 'NYC-Hub-01',
            paymentGateways: [
                { id: 'stripe', name: 'Stripe Payments', enabled: true, mode: 'Demo Sandbox' },
                { id: 'paypal', name: 'PayPal Commerce', enabled: true, mode: 'Express' },
                { id: 'wire', name: 'Enterprise Invoice / ACH', enabled: true, mode: 'Net-30' },
            ],
            shippingMethods: [
                { id: 'standard', name: 'Standard Express Courier', carrier: 'FedEx Ground', eta: '2-3 business days', rate: 15, enabled: true },
                { id: 'priority', name: 'Priority Next-Day Air', carrier: 'UPS Air', eta: '1 business day', rate: 25, enabled: true },
                { id: 'pickup', name: 'Local Warehouse Pickup', carrier: 'Self Pickup', eta: 'Same day', rate: 0, enabled: true },
            ],
        },
        products: [
            {
                id: 'prod-1',
                name: 'Air Jordan Elite High',
                sku: 'AJ-8829-21',
                category: 'Footwear',
                brand: 'Xivig Athletics',
                slug: 'air-jordan-elite-high',
                description: 'Limited-edition court high-tops engineered with carbon-plate stability and breathable full-grain leather.',
                price: 185.0,
                compareAtPrice: 220.0,
                costPrice: 92.0,
                stock: 125,
                lowStockThreshold: 15,
                status: 'active',
                gallery: ['./images/product-02.jpg', './images/product-03.jpg', './images/product-01.jpg'],
                attributes: { Weight: '410g', Material: 'Full-grain leather / Carbon', Warranty: '1 Year Manufacturing' },
                seo: { title: 'Air Jordan Elite High | Xivig Store', description: 'Flagship basketball silhouette with carbon stability.', canonical: '/products/air-jordan-elite-high' },
                variants: [
                    { id: 'var-1a', name: 'US 9 / Obsidian', sku: 'AJ-8829-09', price: 185.0, stock: 45 },
                    { id: 'var-1b', name: 'US 10 / Obsidian', sku: 'AJ-8829-10', price: 185.0, stock: 50 },
                    { id: 'var-1c', name: 'US 11 / Crimson', sku: 'AJ-8829-11', price: 195.0, stock: 30 },
                ],
                updatedAt: now - 86400000 * 1,
            },
            {
                id: 'prod-2',
                name: 'CyberPulse Pro ANC Headset',
                sku: 'CP-7740-02',
                category: 'Electronics',
                brand: 'Xivig Audio',
                slug: 'cyberpulse-pro-anc-headset',
                description: 'Studio-grade hybrid active noise cancellation with 48-hour battery, lossless USB-C DAC, and spatial telemetry.',
                price: 249.99,
                compareAtPrice: 299.0,
                costPrice: 118.0,
                stock: 64,
                lowStockThreshold: 15,
                status: 'active',
                gallery: CYBERPULSE_GALLERY,
                attributes: { Weight: '285g', Connectivity: 'BT 5.4 + USB-C Audio', Battery: '48 Hours (ANC On)' },
                seo: { title: 'CyberPulse Pro ANC Headset | Studio Audio', description: 'Lossless wireless ANC headphones for studios and focus work.', canonical: '/products/cyberpulse-pro-anc-headset' },
                variants: [
                    { id: 'var-2a', name: 'Matte Carbon', sku: 'CP-7740-MC', price: 249.99, stock: 40 },
                    { id: 'var-2b', name: 'Porcelain Silver', sku: 'CP-7740-PS', price: 259.99, stock: 24 },
                ],
                updatedAt: now - 86400000 * 2,
            },
            {
                id: 'prod-3',
                name: 'Chronos Titanium Smartwatch',
                sku: 'CT-9912-88',
                category: 'Wearables',
                brand: 'Xivig Horology',
                slug: 'chronos-titanium-smartwatch',
                description: 'Grade-5 brushed titanium smartwatch with sapphire crystal, dual-band GPS, and 14-day endurance.',
                price: 399.0,
                compareAtPrice: 449.0,
                costPrice: 205.0,
                stock: 8,
                lowStockThreshold: 12,
                status: 'low_stock',
                gallery: ['./images/product-03.jpg', './images/product-01.jpg'],
                attributes: { Case: '45mm Grade-5 Titanium', WaterRating: '10 ATM / 100m', Crystal: 'Sapphire' },
                seo: { title: 'Chronos Titanium Smartwatch', description: 'Grade-5 titanium wearable engineered for endurance.', canonical: '/products/chronos-titanium-smartwatch' },
                variants: [
                    { id: 'var-3a', name: '45mm Brushed Titanium', sku: 'CT-9912-TI', price: 399.0, stock: 5 },
                    { id: 'var-3b', name: '45mm DLC Stealth', sku: 'CT-9912-DL', price: 429.0, stock: 3 },
                ],
                updatedAt: now - 86400000 * 3,
            },
            {
                id: 'prod-4',
                name: 'Nimbus Ergonomic Split Keyboard',
                sku: 'NK-4410-12',
                category: 'Peripherals',
                brand: 'Xivig Hardware',
                slug: 'nimbus-ergonomic-split-keyboard',
                description: 'CNC aluminum wireless mechanical split keyboard with hot-swap tactile switches and QMK/VIA firmware.',
                price: 215.0,
                compareAtPrice: 245.0,
                costPrice: 98.0,
                stock: 42,
                lowStockThreshold: 10,
                status: 'active',
                gallery: ['./images/product-04.jpg', './images/product-02.jpg'],
                attributes: { Layout: '75% Split Ortholinear', Body: '6063 CNC Aluminum', Switches: 'Tactile Silent' },
                seo: { title: 'Nimbus Ergonomic Split Keyboard', description: 'CNC aluminum wireless mechanical keyboard.', canonical: '/products/nimbus-ergonomic-split-keyboard' },
                variants: [
                    { id: 'var-4a', name: 'Linear Silver', sku: 'NK-4410-LS', price: 215.0, stock: 22 },
                    { id: 'var-4b', name: 'Tactile Brown', sku: 'NK-4410-TB', price: 215.0, stock: 20 },
                ],
                updatedAt: now - 86400000 * 4,
            },
            {
                id: 'prod-5',
                name: 'Apex Carbon Desk Mat XL',
                sku: 'DM-1102-09',
                category: 'Accessories',
                brand: 'Xivig Studio',
                slug: 'apex-carbon-desk-mat-xl',
                description: 'Micro-woven water-repellent workspace desk mat with stitched anti-fray edges.',
                price: 49.0,
                compareAtPrice: 59.0,
                costPrice: 16.0,
                stock: 210,
                lowStockThreshold: 25,
                status: 'active',
                gallery: ['./images/product-05.jpg'],
                attributes: { Dimensions: '900 x 400 x 4mm', Surface: 'Cordura Micro-Weave', Base: 'Natural Rubber' },
                seo: { title: 'Apex Carbon Desk Mat XL', description: 'Water-repellent Cordura studio desk mat.', canonical: '/products/apex-carbon-desk-mat-xl' },
                variants: [
                    { id: 'var-5a', name: '900x400 Obsidian', sku: 'DM-1102-OB', price: 49.0, stock: 140 },
                    { id: 'var-5b', name: '900x400 Stone', sku: 'DM-1102-ST', price: 49.0, stock: 70 },
                ],
                updatedAt: now - 86400000 * 5,
            },
            {
                id: 'prod-6',
                name: 'XIVIG OS Architect Hoodie',
                sku: 'XV-2027-HD',
                category: 'Apparel',
                brand: 'Xivig Merch',
                slug: 'xivig-os-architect-hoodie',
                description: '480gsm organic brushed French terry heavyweight studio hoodie with minimal tonal embroidery.',
                price: 95.0,
                compareAtPrice: 110.0,
                costPrice: 38.0,
                stock: 3,
                lowStockThreshold: 12,
                status: 'restocking',
                gallery: ['./images/product-01.jpg'],
                attributes: { Weight: '480 GSM Organic Cotton', Fit: 'Relaxed Boxy', Care: 'Cold Wash' },
                seo: { title: 'XIVIG OS Architect Hoodie', description: 'Heavyweight 480gsm organic cotton hoodie.', canonical: '/products/xivig-os-architect-hoodie' },
                variants: [
                    { id: 'var-6a', name: 'Medium / Noir', sku: 'XV-2027-M', price: 95.0, stock: 1 },
                    { id: 'var-6b', name: 'Large / Noir', sku: 'XV-2027-L', price: 95.0, stock: 2 },
                ],
                updatedAt: now - 86400000 * 6,
            },
            {
                id: 'prod-7',
                name: 'Solstice GaN 140W Dock',
                sku: 'SG-5501-14',
                category: 'Electronics',
                brand: 'Xivig Hardware',
                slug: 'solstice-gan-140w-dock',
                description: 'Compact Thunderbolt 4 desktop hub with 140W GaN USB-C PD delivery and dual 6K display output.',
                price: 169.0,
                compareAtPrice: 199.0,
                costPrice: 74.0,
                stock: 0,
                lowStockThreshold: 10,
                status: 'out_of_stock',
                gallery: ['./images/product-04.jpg'],
                attributes: { Ports: '4x TB4, 1x 2.5GbE, SD 4.0', Power: '140W USB-PD 3.1', Finish: 'Anodized Alloy' },
                seo: { title: 'Solstice GaN 140W Dock', description: 'Thunderbolt 4 desktop power and display dock.', canonical: '/products/solstice-gan-140w-dock' },
                variants: [
                    { id: 'var-7a', name: 'Space Gray (US)', sku: 'SG-5501-US', price: 169.0, stock: 0 },
                ],
                updatedAt: now - 86400000 * 7,
            },
        ],
        customers: [
            {
                id: 'cust-1',
                name: 'Emma Wilson',
                email: 'emma.w@example.com',
                phone: '+1 (555) 234-8901',
                segment: 'VIP',
                status: 'active',
                address: '742 Evergreen Terrace, Springfield, OR 97477, US',
                totalOrders: 14,
                totalSpent: 3420.5,
                lastOrderAt: now - 86400000 * 1,
                activity: [
                    { at: now - 86400000 * 1, action: 'Placed order #ORD-9042 ($472.99)' },
                    { at: now - 86400000 * 12, action: 'Applied loyalty coupon VIP20' },
                ],
            },
            {
                id: 'cust-2',
                name: 'James Peterson',
                email: 'j.peterson@company.com',
                phone: '+1 (555) 890-4412',
                segment: 'Enterprise',
                status: 'active',
                address: '410 Market St Suite 800, San Francisco, CA 94105, US',
                totalOrders: 9,
                totalSpent: 2180.0,
                lastOrderAt: now - 86400000 * 2,
                activity: [
                    { at: now - 86400000 * 2, action: 'Order #ORD-9041 moved to Processing' },
                ],
            },
            {
                id: 'cust-3',
                name: 'Sarah Lin',
                email: 'sarah.lin@studio.net',
                phone: '+1 (555) 310-7789',
                segment: 'Returning',
                status: 'active',
                address: '88 King St W, Toronto, ON M5H 3C2, CA',
                totalOrders: 5,
                totalSpent: 895.0,
                lastOrderAt: now - 86400000 * 4,
                activity: [
                    { at: now - 86400000 * 4, action: 'Delivered #ORD-9039 cleanly' },
                ],
            },
            {
                id: 'cust-4',
                name: 'Marcus Vance',
                email: 'm.vance@enterprise.io',
                phone: '+44 20 7946 0821',
                segment: 'New',
                status: 'active',
                address: '22 Bishopsgate, London EC2N 4BQ, UK',
                totalOrders: 2,
                totalSpent: 484.0,
                lastOrderAt: now - 86400000 * 6,
                activity: [
                    { at: now - 86400000 * 6, action: 'Submitted RMA request #RMA-301' },
                ],
            },
        ],
        orders: [
            {
                id: 'ord-9042',
                orderNumber: '#ORD-9042',
                customerId: 'cust-1',
                customerName: 'Emma Wilson',
                customerEmail: 'emma.w@example.com',
                customerPhone: '+1 (555) 234-8901',
                shippingAddress: '742 Evergreen Terrace, Springfield, OR 97477, US',
                shippingMethodId: 'standard',
                shippingCost: 15.0,
                status: 'delivered',
                paymentStatus: 'paid',
                trackingNumber: 'FDX-994012881',
                carrier: 'FedEx Ground',
                items: [
                    { productId: 'prod-2', sku: 'CP-7740-02', name: 'CyberPulse Pro ANC Headset', variant: 'Matte Carbon', qty: 1, price: 249.99 },
                    { productId: 'prod-1', sku: 'AJ-8829-21', name: 'Air Jordan Elite High', variant: 'US 10 / Obsidian', qty: 1, price: 185.0 },
                ],
                couponCode: 'VIP20',
                discountAmount: 87.0,
                taxRate: 10,
                taxAmount: 34.8,
                subtotal: 434.99,
                total: 397.79,
                notes: 'Priority signature requested',
                createdAt: now - 86400000 * 3,
                updatedAt: now - 86400000 * 1,
            },
            {
                id: 'ord-9041',
                orderNumber: '#ORD-9041',
                customerId: 'cust-2',
                customerName: 'James Peterson',
                customerEmail: 'j.peterson@company.com',
                customerPhone: '+1 (555) 890-4412',
                shippingAddress: '410 Market St Suite 800, San Francisco, CA 94105, US',
                shippingMethodId: 'priority',
                shippingCost: 25.0,
                status: 'processing',
                paymentStatus: 'paid',
                trackingNumber: 'UPS-772104559',
                carrier: 'UPS Air',
                items: [
                    { productId: 'prod-3', sku: 'CT-9912-88', name: 'Chronos Titanium Smartwatch', variant: '45mm Brushed Titanium', qty: 1, price: 399.0 },
                ],
                couponCode: '',
                discountAmount: 0,
                taxRate: 10,
                taxAmount: 39.9,
                subtotal: 399.0,
                total: 463.9,
                notes: 'Include calibrated band sizing tool',
                createdAt: now - 86400000 * 2,
                updatedAt: now - 86400000 * 2,
            },
            {
                id: 'ord-9040',
                orderNumber: '#ORD-9040',
                customerId: 'cust-3',
                customerName: 'Sarah Lin',
                customerEmail: 'sarah.lin@studio.net',
                customerPhone: '+1 (555) 310-7789',
                shippingAddress: '88 King St W, Toronto, ON M5H 3C2, CA',
                shippingMethodId: 'standard',
                shippingCost: 15.0,
                status: 'shipped',
                paymentStatus: 'paid',
                trackingNumber: 'FDX-884120934',
                carrier: 'FedEx Ground',
                items: [
                    { productId: 'prod-4', sku: 'NK-4410-12', name: 'Nimbus Ergonomic Split Keyboard', variant: 'Tactile Brown', qty: 1, price: 215.0 },
                    { productId: 'prod-5', sku: 'DM-1102-09', name: 'Apex Carbon Desk Mat XL', variant: '900x400 Obsidian', qty: 1, price: 49.0 },
                ],
                couponCode: 'SAVE25',
                discountAmount: 25.0,
                taxRate: 10,
                taxAmount: 23.9,
                subtotal: 264.0,
                total: 277.9,
                notes: '',
                createdAt: now - 86400000 * 4,
                updatedAt: now - 86400000 * 3,
            },
            {
                id: 'ord-9039',
                orderNumber: '#ORD-9039',
                customerId: 'cust-4',
                customerName: 'Marcus Vance',
                customerEmail: 'm.vance@enterprise.io',
                customerPhone: '+44 20 7946 0821',
                shippingAddress: '22 Bishopsgate, London EC2N 4BQ, UK',
                shippingMethodId: 'priority',
                shippingCost: 25.0,
                status: 'pending',
                paymentStatus: 'awaiting_capture',
                trackingNumber: 'LBL-330192841',
                carrier: 'UPS Air',
                items: [
                    { productId: 'prod-6', sku: 'XV-2027-HD', name: 'XIVIG OS Architect Hoodie', variant: 'Large / Noir', qty: 2, price: 95.0 },
                ],
                couponCode: '',
                discountAmount: 0,
                taxRate: 10,
                taxAmount: 19.0,
                subtotal: 190.0,
                total: 234.0,
                notes: 'Awaiting customs clearance confirmation',
                createdAt: now - 86400000 * 5,
                updatedAt: now - 86400000 * 5,
            },
        ],
        coupons: [
            { id: 'cpn-1', code: 'VIP20', type: 'percentage', value: 20, minOrderAmount: 100, maxDiscount: 250, startsAt: '2026-01-01', expiresAt: '2027-12-31', usageCount: 48, usageLimit: 500, active: true },
            { id: 'cpn-2', code: 'SAVE25', type: 'fixed', value: 25, minOrderAmount: 120, maxDiscount: null, startsAt: '2026-01-01', expiresAt: '2027-12-31', usageCount: 19, usageLimit: 200, active: true },
            { id: 'cpn-3', code: 'EXPIRED10', type: 'percentage', value: 10, minOrderAmount: 0, maxDiscount: null, startsAt: '2025-01-01', expiresAt: '2025-12-31', usageCount: 140, usageLimit: 140, active: false },
        ],
        shipments: [
            { id: 'shp-1', orderNumber: '#ORD-9042', carrier: 'FedEx Ground', method: 'Standard Express Courier', trackingNumber: 'FDX-994012881', destination: 'Springfield, OR, US', status: 'delivered', eta: 'Delivered', cost: 15.0, updatedAt: now - 86400000 * 1 },
            { id: 'shp-2', orderNumber: '#ORD-9041', carrier: 'UPS Air', method: 'Priority Next-Day Air', trackingNumber: 'UPS-772104559', destination: 'San Francisco, CA, US', status: 'out_for_delivery', eta: 'Today 5:00 PM', cost: 25.0, updatedAt: now - 86400000 * 1 },
            { id: 'shp-3', orderNumber: '#ORD-9040', carrier: 'FedEx Ground', method: 'Standard Express Courier', trackingNumber: 'FDX-884120934', destination: 'Toronto, ON, CA', status: 'in_transit', eta: 'Tomorrow', cost: 15.0, updatedAt: now - 86400000 * 2 },
            { id: 'shp-4', orderNumber: '#ORD-9039', carrier: 'UPS Air', method: 'Priority Next-Day Air', trackingNumber: 'LBL-330192841', destination: 'London, UK', status: 'label_created', eta: 'Pending Dispatch', cost: 25.0, updatedAt: now - 86400000 * 3 },
        ],
        returns: [
            { id: 'rma-1', rmaNumber: '#RMA-301', orderNumber: '#ORD-9039', customerName: 'Marcus Vance', productName: 'XIVIG OS Architect Hoodie', sku: 'XV-2027-HD', reason: 'Size exchange needed (Large -> XL)', resolution: 'replacement', amount: 95.0, status: 'requested', requestedAt: now - 86400000 * 1 },
            { id: 'rma-2', rmaNumber: '#RMA-298', orderNumber: '#ORD-9042', customerName: 'Emma Wilson', productName: 'Air Jordan Elite High', sku: 'AJ-8829-21', reason: 'Outer box damaged in transit', resolution: 'store_credit', amount: 25.0, status: 'approved', requestedAt: now - 86400000 * 2 },
        ],
        stockMovements: [
            { id: 'stk-1', productId: 'prod-3', sku: 'CT-9912-88', productName: 'Chronos Titanium Smartwatch', delta: -1, previousStock: 9, newStock: 8, reason: 'Order #ORD-9041 reservation', warehouse: 'NYC-Hub-01', actor: 'System', at: now - 86400000 * 2 },
            { id: 'stk-2', productId: 'prod-6', sku: 'XV-2027-HD', productName: 'XIVIG OS Architect Hoodie', delta: -2, previousStock: 5, newStock: 3, reason: 'Order #ORD-9039 allocation', warehouse: 'NYC-Hub-01', actor: 'System', at: now - 86400000 * 5 },
        ],
        auditLog: [
            { id: 'aud-1', timestamp: now - 86400000 * 1, actor: 'Alex Carter (Demo Admin)', entityType: 'Order', entityId: '#ORD-9042', action: 'STATUS_DELIVERED', summary: 'Marked #ORD-9042 as delivered via FedEx Ground', before: 'shipped', after: 'delivered' },
            { id: 'aud-2', timestamp: now - 86400000 * 2, actor: 'Alex Carter (Demo Admin)', entityType: 'Inventory', entityId: 'CT-9912-88', action: 'LOW_STOCK_ALERT', summary: 'Chronos Titanium Smartwatch fell below threshold (8 < 12)', before: '9', after: '8' },
        ],
        cart: {
            items: [
                { id: 'prod-2', name: 'CyberPulse Pro ANC Headset', category: 'Electronics', sku: 'CP-7740-02', price: 249.99, quantity: 1, icon: 'bi-headphones', image: './images/product-01.jpg' },
                { id: 'prod-4', name: 'Nimbus Ergonomic Split Keyboard', category: 'Peripherals', sku: 'NK-4410-12', price: 215.0, quantity: 2, icon: 'bi-keyboard', image: './images/product-04.jpg' },
            ],
            couponCode: '',
        },
    };
}

function getStorage(customStorage) {
    if (customStorage) return customStorage;
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    return null;
}

function emitCommerceUpdate(reason = 'update') {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('xivig:commerce-change', { detail: { reason } }));
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            const ch = new BroadcastChannel(getAppStorageKey(COMMERCE_SYNC_CHANNEL));
            ch.postMessage({ reason, at: Date.now() });
            ch.close();
        }
    } catch {
        // Ignore broadcast limitations
    }
}

export function loadCommerceState(storage) {
    const store = getStorage(storage);
    const key = getAppStorageKey(COMMERCE_STORAGE_KEY);
    try {
        const raw = store?.getItem(key);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object' && Array.isArray(parsed.products) && Array.isArray(parsed.orders)) {
                const headset = parsed.products.find((product) => product.id === 'prod-2');
                if (headset && Array.isArray(headset.gallery)
                    && JSON.stringify(headset.gallery) === JSON.stringify(LEGACY_CYBERPULSE_GALLERY)) {
                    headset.gallery = [...CYBERPULSE_GALLERY];
                    saveCommerceState(parsed, storage, 'migration');
                }
                return parsed;
            }
        }
    } catch {
        // Recover cleanly to defaults on corrupted storage
    }
    const defaults = createDefaultState();
    saveCommerceState(defaults, storage, 'init');
    return defaults;
}

export function saveCommerceState(state, storage, reason = 'update') {
    const store = getStorage(storage);
    try {
        store?.setItem(getAppStorageKey(COMMERCE_STORAGE_KEY), JSON.stringify(state));
        if (state?.cart?.items && store) {
            store.setItem('cart', JSON.stringify(state.cart.items));
        }
    } catch {
        // Ignore quota errors
    }
    emitCommerceUpdate(reason);
    return state;
}

export function resetCommerceState(storage) {
    const defaults = createDefaultState();
    return saveCommerceState(defaults, storage, 'reset');
}

export function appendAuditEntry(state, { entityType, entityId, action, summary, before = null, after = null, actor = 'Alex Carter (Demo Admin)' }) {
    if (!Array.isArray(state.auditLog)) state.auditLog = [];
    state.auditLog.unshift({
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        actor: String(actor).slice(0, 64),
        entityType: String(entityType || 'System').slice(0, 32),
        entityId: String(entityId || '').slice(0, 48),
        action: String(action || 'UPDATED').slice(0, 40),
        summary: String(summary || '').slice(0, 200),
        before: before !== null ? String(before).slice(0, 120) : null,
        after: after !== null ? String(after).slice(0, 120) : null,
    });
    if (state.auditLog.length > 250) {
        state.auditLog = state.auditLog.slice(0, 250);
    }
}

/**
 * Simulated Server-Side Pagination, Sorting & Filtering Engine.
 * Mirrors standard backend contract (?page=&pageSize=&sortBy=&sortDir=&search=&status=&category=).
 */
export function queryPaginatedRecords(records, params = {}) {
    const {
        page = 1,
        pageSize = 5,
        search = '',
        status = 'all',
        category = 'all',
        segment = 'all',
        sortBy = '',
        sortDir = 'desc',
    } = params;

    const list = Array.isArray(records) ? records : [];
    const q = String(search || '').trim().toLowerCase();

    const filtered = list.filter((row) => {
        if (!row || typeof row !== 'object') return false;
        if (status && status !== 'all' && String(row.status || '').toLowerCase() !== String(status).toLowerCase()) {
            return false;
        }
        if (category && category !== 'all' && String(row.category || '').toLowerCase() !== String(category).toLowerCase()) {
            return false;
        }
        if (segment && segment !== 'all' && String(row.segment || '').toLowerCase() !== String(segment).toLowerCase()) {
            return false;
        }
        if (q) {
            const hay = JSON.stringify(row).toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    if (sortBy) {
        const factor = String(sortDir).toLowerCase() === 'asc' ? 1 : -1;
        filtered.sort((a, b) => {
            const av = a[sortBy];
            const bv = b[sortBy];
            if (typeof av === 'number' && typeof bv === 'number') {
                return (av - bv) * factor;
            }
            return String(av ?? '').localeCompare(String(bv ?? '')) * factor;
        });
    }

    const safePageSize = Math.max(1, Math.min(100, Number(pageSize) || 5));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / safePageSize));
    const safePage = Math.max(1, Math.min(totalPages, Number(page) || 1));
    const startIdx = (safePage - 1) * safePageSize;
    const items = filtered.slice(startIdx, startIdx + safePageSize);

    return {
        items,
        total,
        page: safePage,
        pageSize: safePageSize,
        totalPages,
        startIndex: total === 0 ? 0 : startIdx + 1,
        endIndex: Math.min(total, startIdx + safePageSize),
    };
}

/**
 * Async wrapper emulating remote server-side paginated endpoint or optional live API.
 */
export async function fetchPaginatedCollection(collectionName, params = {}, storage) {
    if (params.simulateError) {
        throw new Error(`Simulated 503 Gateway Timeout while fetching paginated "${collectionName}". Retry when ready.`);
    }
    const apiCfg = getCommerceApiConfig();
    if (apiCfg.mode === 'live') {
        const qs = new URLSearchParams({
            page: String(params.page || 1),
            pageSize: String(params.pageSize || 5),
            search: String(params.search || ''),
            status: String(params.status || 'all'),
            category: String(params.category || 'all'),
            sortBy: String(params.sortBy || ''),
            sortDir: String(params.sortDir || 'desc'),
        }).toString();
        const res = await apiClient.get(`${apiCfg.baseUrl}/${collectionName}?${qs}`);
        return res.data;
    }

    const state = loadCommerceState(storage);
    return queryPaginatedRecords(state[collectionName] || [], params);
}

export function validateCouponCode(code, subtotal, coupons, referenceDate = new Date()) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) {
        return { valid: false, error: 'Enter a coupon code.', discount: 0, coupon: null };
    }
    const list = Array.isArray(coupons) ? coupons : [];
    const coupon = list.find((c) => String(c.code || '').toUpperCase() === clean);
    if (!coupon) {
        return { valid: false, error: `Coupon "${clean}" was not found.`, discount: 0, coupon: null };
    }
    if (!coupon.active) {
        return { valid: false, error: `Coupon "${clean}" is inactive.`, discount: 0, coupon };
    }
    const refIso = referenceDate.toISOString().slice(0, 10);
    if (coupon.startsAt && refIso < coupon.startsAt) {
        return { valid: false, error: `Coupon "${clean}" starts on ${coupon.startsAt}.`, discount: 0, coupon };
    }
    if (coupon.expiresAt && refIso > coupon.expiresAt) {
        return { valid: false, error: `Coupon "${clean}" expired on ${coupon.expiresAt}.`, discount: 0, coupon };
    }
    if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
        return { valid: false, error: `Coupon "${clean}" has reached its redemption limit.`, discount: 0, coupon };
    }
    const safeSub = Math.max(0, Number(subtotal) || 0);
    if (coupon.minOrderAmount && safeSub < Number(coupon.minOrderAmount)) {
        return {
            valid: false,
            error: `Requires minimum subtotal of $${Number(coupon.minOrderAmount).toFixed(2)}.`,
            discount: 0,
            coupon,
        };
    }

    let discount = 0;
    if (coupon.type === 'percentage') {
        discount = safeSub * (Number(coupon.value) / 100);
        if (coupon.maxDiscount && discount > Number(coupon.maxDiscount)) {
            discount = Number(coupon.maxDiscount);
        }
    } else {
        discount = Math.min(safeSub, Number(coupon.value) || 0);
    }

    discount = Math.round(discount * 100) / 100;
    return { valid: true, error: null, discount, coupon };
}

export function calculateTotals({ items = [], couponCode = '', coupons = [], taxRate = 10, shippingCost = 0, freeShippingThreshold = 0 }) {
    const subtotal = Math.round(items.reduce((sum, it) => sum + (Number(it.price) || 0) * Math.max(1, Number(it.qty ?? it.quantity) || 1), 0) * 100) / 100;
    let discountAmount = 0;
    let couponResult = null;
    if (couponCode) {
        couponResult = validateCouponCode(couponCode, subtotal, coupons);
        if (couponResult.valid) {
            discountAmount = couponResult.discount;
        }
    }
    const taxableBase = Math.max(0, subtotal - discountAmount);
    const taxAmount = Math.round(taxableBase * ((Number(taxRate) || 0) / 100) * 100) / 100;
    const effectiveShipping = freeShippingThreshold > 0 && subtotal >= freeShippingThreshold ? 0 : Math.max(0, Number(shippingCost) || 0);
    const total = Math.round((taxableBase + taxAmount + effectiveShipping) * 100) / 100;

    return { subtotal, discountAmount, taxAmount, shippingCost: effectiveShipping, total, couponResult };
}

export function deriveStockStatus(stock, threshold = 12) {
    const qty = Math.max(0, Number(stock) || 0);
    if (qty === 0) return 'out_of_stock';
    if (qty <= threshold) return 'low_stock';
    return 'active';
}

export function upsertProduct(payload, storage) {
    const state = loadCommerceState(storage);
    const sku = String(payload.sku || '').trim().toUpperCase();
    const name = String(payload.name || '').trim();
    if (!name || !sku) throw new Error('Product name and SKU are required.');
    const price = Number(payload.price);
    if (!Number.isFinite(price) || price < 0) throw new Error('Price must be zero or positive.');
    const stock = Math.max(0, parseInt(payload.stock ?? 0, 10) || 0);
    const threshold = Math.max(1, parseInt(payload.lowStockThreshold ?? 12, 10) || 12);

    const existingIdx = payload.id ? state.products.findIndex((p) => p.id === payload.id) : -1;
    const duplicateSku = state.products.find((p, i) => i !== existingIdx && p.sku.toUpperCase() === sku);
    if (duplicateSku) throw new Error(`SKU "${sku}" is already assigned to "${duplicateSku.name}".`);

    const record = {
        id: existingIdx >= 0 ? state.products[existingIdx].id : `prod-${Date.now()}`,
        name: name.slice(0, 120),
        sku: sku.slice(0, 40),
        category: String(payload.category || 'General').trim().slice(0, 48),
        brand: String(payload.brand || 'Xivig Studio').trim().slice(0, 64),
        slug: String(payload.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-')).slice(0, 80),
        description: String(payload.description || '').slice(0, 2000),
        price: Math.round(price * 100) / 100,
        compareAtPrice: Number(payload.compareAtPrice) > 0 ? Math.round(Number(payload.compareAtPrice) * 100) / 100 : null,
        costPrice: Number(payload.costPrice) >= 0 ? Math.round(Number(payload.costPrice) * 100) / 100 : 0,
        stock,
        lowStockThreshold: threshold,
        status: payload.status && ['draft', 'restocking'].includes(payload.status) ? payload.status : deriveStockStatus(stock, threshold),
        gallery: Array.isArray(payload.gallery) && payload.gallery.length > 0
            ? payload.gallery.map((g) => sanitizeUrl(g, { fallback: './images/product-01.jpg', allowExternal: false, allowDataImage: true, allowHash: false }))
            : ['./images/product-01.jpg'],
        attributes: payload.attributes && typeof payload.attributes === 'object' ? payload.attributes : {},
        seo: payload.seo && typeof payload.seo === 'object' ? payload.seo : { title: name, description: '', canonical: '' },
        variants: Array.isArray(payload.variants) ? payload.variants : [],
        updatedAt: Date.now(),
    };

    if (existingIdx >= 0) {
        const before = state.products[existingIdx];
        state.products[existingIdx] = record;
        appendAuditEntry(state, {
            entityType: 'Product',
            entityId: record.sku,
            action: 'PRODUCT_UPDATED',
            summary: `Updated "${record.name}" ($${record.price.toFixed(2)}, ${record.stock} units)`,
            before: `${before.name} ($${before.price})`,
            after: `${record.name} ($${record.price})`,
        });
    } else {
        state.products.unshift(record);
        appendAuditEntry(state, {
            entityType: 'Product',
            entityId: record.sku,
            action: 'PRODUCT_CREATED',
            summary: `Created catalog product "${record.name}" (${record.sku})`,
            after: `$${record.price.toFixed(2)} / ${record.stock} units`,
        });
    }

    saveCommerceState(state, storage, 'products');
    return record;
}

export function deleteProductsByIds(ids, storage) {
    const idSet = new Set(Array.isArray(ids) ? ids : [ids]);
    const state = loadCommerceState(storage);
    const removed = state.products.filter((p) => idSet.has(p.id));
    if (removed.length === 0) return 0;
    state.products = state.products.filter((p) => !idSet.has(p.id));
    appendAuditEntry(state, {
        entityType: 'Product',
        entityId: removed.map((r) => r.sku).join(', '),
        action: 'PRODUCT_DELETED',
        summary: `Removed ${removed.length} product(s): ${removed.map((r) => r.name).join(', ')}`,
    });
    saveCommerceState(state, storage, 'products');
    return removed.length;
}

export function adjustProductStock(productId, delta, reason = 'Manual inventory count', warehouse = 'NYC-Hub-01', storage) {
    const state = loadCommerceState(storage);
    const prod = state.products.find((p) => p.id === productId || p.sku === productId);
    if (!prod) throw new Error('Product not found for stock adjustment.');

    const previousStock = Number(prod.stock) || 0;
    const change = parseInt(delta, 10);
    if (!Number.isFinite(change) || change === 0) throw new Error('Adjustment quantity must be a non-zero integer.');
    const newStock = Math.max(0, previousStock + change);
    prod.stock = newStock;
    prod.status = deriveStockStatus(newStock, prod.lowStockThreshold || 12);
    prod.updatedAt = Date.now();

    state.stockMovements.unshift({
        id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        productId: prod.id,
        sku: prod.sku,
        productName: prod.name,
        delta: newStock - previousStock,
        previousStock,
        newStock,
        reason: String(reason || 'Manual adjustment').slice(0, 140),
        warehouse: String(warehouse || state.storeSettings.defaultWarehouse).slice(0, 48),
        actor: 'Alex Carter (Demo Admin)',
        at: Date.now(),
    });

    appendAuditEntry(state, {
        entityType: 'Inventory',
        entityId: prod.sku,
        action: 'STOCK_ADJUSTED',
        summary: `${prod.name}: ${previousStock} -> ${newStock} (${reason})`,
        before: String(previousStock),
        after: String(newStock),
    });

    saveCommerceState(state, storage, 'inventory');
    return prod;
}

export function createOrUpdateOrder(payload, storage) {
    const state = loadCommerceState(storage);
    const items = Array.isArray(payload.items) ? payload.items.filter((it) => it && Number(it.qty) > 0) : [];
    if (items.length === 0) throw new Error('At least one valid line item is required.');
    if (!payload.customerName || !payload.customerEmail) throw new Error('Customer name and email are required.');

    const shipMethod = state.storeSettings.shippingMethods.find((m) => m.id === payload.shippingMethodId)
        || state.storeSettings.shippingMethods[0];
    const shippingCost = Number(payload.shippingCost ?? shipMethod?.rate ?? 0);

    const calc = calculateTotals({
        items,
        couponCode: payload.couponCode || '',
        coupons: state.coupons,
        taxRate: state.storeSettings.taxRate,
        shippingCost,
        freeShippingThreshold: state.storeSettings.freeShippingThreshold,
    });

    const now = Date.now();
    const existingIdx = payload.id ? state.orders.findIndex((o) => o.id === payload.id || o.orderNumber === payload.id) : -1;

    if (existingIdx >= 0) {
        const before = state.orders[existingIdx];
        const updated = {
            ...before,
            customerName: String(payload.customerName).trim(),
            customerEmail: String(payload.customerEmail).trim(),
            customerPhone: String(payload.customerPhone || ''),
            shippingAddress: String(payload.shippingAddress || before.shippingAddress),
            shippingMethodId: payload.shippingMethodId || before.shippingMethodId,
            carrier: shipMethod?.carrier || before.carrier,
            items,
            couponCode: calc.couponResult?.valid ? calc.couponResult.coupon.code : '',
            discountAmount: calc.discountAmount,
            taxRate: state.storeSettings.taxRate,
            taxAmount: calc.taxAmount,
            shippingCost: calc.shippingCost,
            subtotal: calc.subtotal,
            total: calc.total,
            status: payload.status || before.status,
            notes: String(payload.notes || ''),
            updatedAt: now,
        };
        state.orders[existingIdx] = updated;
        appendAuditEntry(state, {
            entityType: 'Order',
            entityId: updated.orderNumber,
            action: 'ORDER_EDITED',
            summary: `Updated ${updated.orderNumber} total to $${updated.total.toFixed(2)}`,
            before: `${before.status} ($${before.total.toFixed(2)})`,
            after: `${updated.status} ($${updated.total.toFixed(2)})`,
        });
        saveCommerceState(state, storage, 'orders');
        return updated;
    }

    const orderSeq = 9043 + state.orders.length;
    const orderNumber = `#ORD-${orderSeq}`;
    const trackingNumber = `FDX-${String(Math.floor(100000000 + Math.random() * 899999999))}`;

    const newOrder = {
        id: `ord-${orderSeq}`,
        orderNumber,
        customerId: payload.customerId || '',
        customerName: String(payload.customerName).trim(),
        customerEmail: String(payload.customerEmail).trim(),
        customerPhone: String(payload.customerPhone || ''),
        shippingAddress: String(payload.shippingAddress || 'Standard Delivery Address'),
        shippingMethodId: shipMethod?.id || 'standard',
        shippingCost: calc.shippingCost,
        status: payload.status || 'pending',
        paymentStatus: payload.paymentStatus || 'paid',
        trackingNumber,
        carrier: shipMethod?.carrier || 'FedEx Ground',
        items,
        couponCode: calc.couponResult?.valid ? calc.couponResult.coupon.code : '',
        discountAmount: calc.discountAmount,
        taxRate: state.storeSettings.taxRate,
        taxAmount: calc.taxAmount,
        subtotal: calc.subtotal,
        total: calc.total,
        notes: String(payload.notes || ''),
        createdAt: now,
        updatedAt: now,
    };

    state.orders.unshift(newOrder);

    // Deduct stock if matched to catalog product
    for (const line of items) {
        const prod = state.products.find((p) => p.id === line.productId || p.sku === line.sku);
        if (prod) {
            const prev = prod.stock;
            prod.stock = Math.max(0, prev - Number(line.qty));
            prod.status = deriveStockStatus(prod.stock, prod.lowStockThreshold || 12);
            state.stockMovements.unshift({
                id: `stk-${now}-${Math.random().toString(36).slice(2, 5)}`,
                productId: prod.id,
                sku: prod.sku,
                productName: prod.name,
                delta: prod.stock - prev,
                previousStock: prev,
                newStock: prod.stock,
                reason: `Order ${orderNumber} placed`,
                warehouse: state.storeSettings.defaultWarehouse,
                actor: 'Checkout Engine',
                at: now,
            });
        }
    }

    // Increment coupon usage
    if (newOrder.couponCode) {
        const cpn = state.coupons.find((c) => c.code === newOrder.couponCode);
        if (cpn) cpn.usageCount = (cpn.usageCount || 0) + 1;
    }

    // Add shipment entry
    state.shipments.unshift({
        id: `shp-${now}`,
        orderNumber,
        carrier: newOrder.carrier,
        method: shipMethod?.name || 'Standard Courier',
        trackingNumber,
        destination: newOrder.shippingAddress.slice(0, 60),
        status: 'label_created',
        eta: shipMethod?.eta || '2-3 business days',
        cost: newOrder.shippingCost,
        updatedAt: now,
    });

    // Update or create customer profile
    let cust = state.customers.find((c) => c.email.toLowerCase() === newOrder.customerEmail.toLowerCase());
    if (cust) {
        cust.totalOrders += 1;
        cust.totalSpent = Math.round((cust.totalSpent + newOrder.total) * 100) / 100;
        cust.lastOrderAt = now;
        cust.activity.unshift({ at: now, action: `Placed ${orderNumber} ($${newOrder.total.toFixed(2)})` });
    } else {
        cust = {
            id: `cust-${now}`,
            name: newOrder.customerName,
            email: newOrder.customerEmail,
            phone: newOrder.customerPhone,
            segment: 'New',
            status: 'active',
            address: newOrder.shippingAddress,
            totalOrders: 1,
            totalSpent: newOrder.total,
            lastOrderAt: now,
            activity: [{ at: now, action: `Registered & placed ${orderNumber}` }],
        };
        state.customers.unshift(cust);
    }

    appendAuditEntry(state, {
        entityType: 'Order',
        entityId: orderNumber,
        action: 'ORDER_CREATED',
        summary: `Created ${orderNumber} for ${newOrder.customerName} ($${newOrder.total.toFixed(2)})`,
        after: newOrder.status,
    });

    saveCommerceState(state, storage, 'orders');
    return newOrder;
}

export function transitionOrderStatus(orderIds, nextStatus, storage) {
    const ids = new Set(Array.isArray(orderIds) ? orderIds : [orderIds]);
    const state = loadCommerceState(storage);
    let updatedCount = 0;

    state.orders.forEach((order) => {
        if (!ids.has(order.id) && !ids.has(order.orderNumber)) return;
        const prevStatus = order.status;
        if (prevStatus === nextStatus) return;

        order.status = nextStatus;
        order.updatedAt = Date.now();

        if (nextStatus === 'cancelled' && prevStatus !== 'cancelled') {
            order.paymentStatus = 'refunded';
            // Restore stock upon cancellation
            order.items.forEach((line) => {
                const prod = state.products.find((p) => p.id === line.productId || p.sku === line.sku);
                if (prod) {
                    const prev = prod.stock;
                    prod.stock = prev + Number(line.qty || 1);
                    prod.status = deriveStockStatus(prod.stock, prod.lowStockThreshold || 12);
                    state.stockMovements.unshift({
                        id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                        productId: prod.id,
                        sku: prod.sku,
                        productName: prod.name,
                        delta: prod.stock - prev,
                        previousStock: prev,
                        newStock: prod.stock,
                        reason: `Order ${order.orderNumber} cancelled (stock restored)`,
                        warehouse: state.storeSettings.defaultWarehouse,
                        actor: 'Alex Carter (Demo Admin)',
                        at: Date.now(),
                    });
                }
            });
        }

        // Sync shipment status cleanly
        const shp = state.shipments.find((s) => s.orderNumber === order.orderNumber);
        if (shp) {
            if (nextStatus === 'shipped') shp.status = 'in_transit';
            if (nextStatus === 'delivered') {
                shp.status = 'delivered';
                shp.eta = 'Delivered';
            }
        }

        appendAuditEntry(state, {
            entityType: 'Order',
            entityId: order.orderNumber,
            action: `STATUS_${nextStatus.toUpperCase()}`,
            summary: `${order.orderNumber} changed from ${prevStatus} to ${nextStatus}`,
            before: prevStatus,
            after: nextStatus,
        });
        updatedCount += 1;
    });

    saveCommerceState(state, storage, 'orders');
    return updatedCount;
}

export function deleteOrdersByIds(ids, storage) {
    const idSet = new Set(Array.isArray(ids) ? ids : [ids]);
    const state = loadCommerceState(storage);
    const removed = state.orders.filter((o) => idSet.has(o.id) || idSet.has(o.orderNumber));
    if (removed.length === 0) return 0;
    state.orders = state.orders.filter((o) => !idSet.has(o.id) && !idSet.has(o.orderNumber));
    appendAuditEntry(state, {
        entityType: 'Order',
        entityId: removed.map((r) => r.orderNumber).join(', '),
        action: 'ORDER_DELETED',
        summary: `Deleted ${removed.length} order(s)`,
    });
    saveCommerceState(state, storage, 'orders');
    return removed.length;
}

export function validateImportedCommerceBundle(rawJson) {
    const data = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error('Commerce bundle must be a JSON object.');
    }
    if (Array.isArray(data.products)) {
        data.products.forEach((p, idx) => {
            if (!p || typeof p.name !== 'string' || !p.sku || typeof p.price !== 'number') {
                throw new Error(`Invalid product entry at index ${idx}.`);
            }
        });
    }
    return {
        valid: true,
        counts: {
            products: Array.isArray(data.products) ? data.products.length : 0,
            orders: Array.isArray(data.orders) ? data.orders.length : 0,
            coupons: Array.isArray(data.coupons) ? data.coupons.length : 0,
        },
        data,
    };
}
