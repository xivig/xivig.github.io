import NotificationService from '../components/sweet-alert.js';
import {
    loadCommerceState,
    saveCommerceState,
    resetCommerceState,
    appendAuditEntry,
} from '../core/commerce-store.js';

/**
 * Store Settings Controller
 * Syncs store identity, currency, tax rate, shipping thresholds, gateways, and audit logs.
 */
export const initStoreSettings = () => {
    const form = document.getElementById('storeSettingsForm');
    if (!form) return;

    const populateForm = () => {
        const state = loadCommerceState();
        const cfg = state.storeSettings;
        const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
        setVal('storeNameInput', cfg.storeName);
        setVal('storeLegalInput', cfg.legalEntity);
        setVal('storeEmailInput', cfg.supportEmail);
        setVal('storeDomainInput', cfg.domain);
        setVal('storeCurrencySelect', cfg.currency);
        setVal('storeTaxRateInput', cfg.taxRate);
        setVal('storeFreeShippingInput', cfg.freeShippingThreshold);
        setVal('storeWarehouseInput', cfg.defaultWarehouse);
    };

    populateForm();

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }
        const state = loadCommerceState();
        const curSel = document.getElementById('storeCurrencySelect');
        const currency = curSel?.value || 'USD';
        const symbol = curSel?.selectedOptions?.[0]?.dataset?.symbol || '$';

        state.storeSettings = {
            ...state.storeSettings,
            storeName: document.getElementById('storeNameInput')?.value.trim() || state.storeSettings.storeName,
            legalEntity: document.getElementById('storeLegalInput')?.value.trim() || state.storeSettings.legalEntity,
            supportEmail: document.getElementById('storeEmailInput')?.value.trim() || state.storeSettings.supportEmail,
            domain: document.getElementById('storeDomainInput')?.value.trim() || state.storeSettings.domain,
            currency,
            currencySymbol: symbol,
            taxRate: Math.max(0, Math.min(50, Number(document.getElementById('storeTaxRateInput')?.value) || 0)),
            freeShippingThreshold: Math.max(0, Number(document.getElementById('storeFreeShippingInput')?.value) || 0),
            defaultWarehouse: document.getElementById('storeWarehouseInput')?.value.trim() || 'NYC-Hub-01',
        };

        appendAuditEntry(state, {
            entityType: 'StoreSettings',
            entityId: 'STORE-CONFIG',
            action: 'SETTINGS_UPDATED',
            summary: `Updated store configuration (${currency}, tax ${state.storeSettings.taxRate}%, warehouse ${state.storeSettings.defaultWarehouse})`,
        });
        saveCommerceState(state, undefined, 'store-settings');
        window.xivigUnsavedChanges?.clearDirty('storeSettingsForm');
        NotificationService.success('Store Settings Saved', 'Currency, tax, and fulfillment rules updated across Commerce.');
    });

    document.getElementById('exportStoreSettingsBtn')?.addEventListener('click', () => {
        const state = loadCommerceState();
        const blob = new Blob([JSON.stringify(state.storeSettings, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'xivig_store_settings.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    });

    document.getElementById('resetStoreSettingsBtn')?.addEventListener('click', async () => {
        const res = await NotificationService.confirm('Reset Store Demo Data?', 'Restore all Commerce products, orders, coupons, returns, and store settings to defaults?');
        if (res.isConfirmed) {
            resetCommerceState();
            populateForm();
            window.xivigUnsavedChanges?.clearDirty('storeSettingsForm');
            NotificationService.success('Reset Complete', 'Storefront data restored to factory defaults.');
        }
    });

    document.getElementById('pagePrimaryActionBtn')?.addEventListener('click', () => {
        form.requestSubmit();
    });
};
