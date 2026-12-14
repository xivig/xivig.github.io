/**
 * XIVIG Pluggable Data Adapter
 * Provides a uniform CRUD resource contract across:
 *   - 'local' mode (default): deterministic localStorage + seed data for offline/demo use
 *   - 'rest' mode: live HTTP REST endpoints via apiClient (with CSRF & timeout handling)
 */

import { apiClient } from './api-client.js';
import { getAppStorageKey } from './navigation-state.js';

export function getDataAdapterConfig() {
    const raw = (typeof window !== 'undefined' && window.XIVIG_DATA_CONFIG) || {};
    const baseUrl = raw.baseUrl ?? ((typeof window !== 'undefined' && window.XIVIG_API_BASE_URL) || '');
    const mode = raw.mode === 'rest' ? 'rest' : 'local';
    const endpoints = (raw.endpoints && typeof raw.endpoints === 'object') ? raw.endpoints : {};
    return { mode, baseUrl, endpoints };
}

export function isRestAdapterMode(resourceName = '') {
    const cfg = getDataAdapterConfig();
    if (cfg.mode !== 'rest') return false;
    if (resourceName && Object.prototype.hasOwnProperty.call(cfg.endpoints, resourceName)) {
        return Boolean(cfg.endpoints[resourceName]);
    }
    return true;
}

function readLocalCollection(storageKey, seed = []) {
    try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch {
        // Fall through to seed
    }
    return Array.isArray(seed) ? seed.map((item) => ({ ...item })) : [];
}

function writeLocalCollection(storageKey, items) {
    try {
        localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
        // Ignore storage quota errors
    }
    return items;
}

function resolveEndpoint(resource, overrideEndpoint = '') {
    const cfg = getDataAdapterConfig();
    const mapped = cfg.endpoints[resource] || overrideEndpoint || `/api/${resource}`;
    if (/^https?:\/\//i.test(mapped) || !cfg.baseUrl) return mapped;
    return `${String(cfg.baseUrl).replace(/\/+$/, '')}/${String(mapped).replace(/^\/+/, '')}`;
}

export function createResourceAdapter({
    resource,
    storageKey = '',
    endpoint = '',
    seed = [],
    idField = 'id',
    normalize = (item) => item,
} = {}) {
    if (!resource || typeof resource !== 'string') {
        throw new Error('createResourceAdapter requires a non-empty resource name.');
    }

    const scopedKey = getAppStorageKey(storageKey || `xivig_resource_${resource}_v1`);

    const buildQuery = (params = {}) => {
        const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
        if (!entries.length) return '';
        const qs = new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString();
        return qs ? `?${qs}` : '';
    };

    const extractPayload = (res) => (res && typeof res === 'object' && 'data' in res ? res.data : res);

    return {
        resource,
        getMode() {
            return isRestAdapterMode(resource) ? 'rest' : 'local';
        },
        async list(params = {}, requestOptions = {}) {
            const paged = await this.listPaginated(params, requestOptions);
            return paged.items;
        },
        async listPaginated(params = {}, requestOptions = {}) {
            const requestedPage = Math.max(1, Number(params.page) || 1);
            const requestedPageSize = Number(params.pageSize) > 0 ? Number(params.pageSize) : 0;

            if (isRestAdapterMode(resource)) {
                const url = `${resolveEndpoint(resource, endpoint)}${buildQuery(params)}`;
                const body = extractPayload(await apiClient.get(url, requestOptions));
                const rawList = Array.isArray(body) ? body : (Array.isArray(body?.items) ? body.items : []);
                const items = rawList.map(normalize);
                const total = Number.isFinite(Number(body?.total))
                    ? Number(body.total)
                    : (Number.isFinite(Number(body?.meta?.total)) ? Number(body.meta.total) : items.length);
                const page = Number.isFinite(Number(body?.page))
                    ? Number(body.page)
                    : (Number.isFinite(Number(body?.meta?.page)) ? Number(body.meta.page) : requestedPage);
                const pageSize = Number.isFinite(Number(body?.pageSize))
                    ? Number(body.pageSize)
                    : (Number.isFinite(Number(body?.meta?.pageSize)) ? Number(body.meta.pageSize) : (requestedPageSize || items.length || 10));
                const totalPages = Number.isFinite(Number(body?.totalPages))
                    ? Number(body.totalPages)
                    : Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
                return { items, total, page, pageSize, totalPages };
            }

            let items = readLocalCollection(scopedKey, seed).map(normalize);
            const q = String(params.q || '').trim().toLowerCase();
            if (q) {
                items = items.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
            }
            const total = items.length;
            if (requestedPageSize > 0) {
                const totalPages = Math.max(1, Math.ceil(total / requestedPageSize));
                const safePage = Math.min(requestedPage, totalPages);
                const start = (safePage - 1) * requestedPageSize;
                return {
                    items: items.slice(start, start + requestedPageSize),
                    total,
                    page: safePage,
                    pageSize: requestedPageSize,
                    totalPages,
                };
            }
            return { items, total, page: 1, pageSize: Math.max(1, total), totalPages: 1 };
        },
        async get(id, requestOptions = {}) {
            if (isRestAdapterMode(resource)) {
                const url = `${resolveEndpoint(resource, endpoint)}/${encodeURIComponent(id)}`;
                return normalize(extractPayload(await apiClient.get(url, requestOptions)));
            }
            const items = readLocalCollection(scopedKey, seed);
            const found = items.find((item) => String(item[idField]) === String(id));
            if (!found) throw new Error(`${resource} item "${id}" not found.`);
            return normalize(found);
        },
        async create(payload = {}, requestOptions = {}) {
            if (isRestAdapterMode(resource)) {
                const url = resolveEndpoint(resource, endpoint);
                return normalize(extractPayload(await apiClient.post(url, payload, requestOptions)));
            }
            const items = readLocalCollection(scopedKey, seed);
            const generatedId = payload[idField] || `${resource.slice(0, 3).toUpperCase()}-${Date.now().toString(36)}`;
            const created = normalize({ ...payload, [idField]: generatedId });
            items.unshift(created);
            writeLocalCollection(scopedKey, items);
            return created;
        },
        async update(id, patch = {}, requestOptions = {}) {
            if (isRestAdapterMode(resource)) {
                const url = `${resolveEndpoint(resource, endpoint)}/${encodeURIComponent(id)}`;
                return normalize(extractPayload(await apiClient.put(url, patch, requestOptions)));
            }
            const items = readLocalCollection(scopedKey, seed);
            const idx = items.findIndex((item) => String(item[idField]) === String(id));
            if (idx === -1) throw new Error(`${resource} item "${id}" not found.`);
            items[idx] = normalize({ ...items[idx], ...patch, [idField]: items[idx][idField] });
            writeLocalCollection(scopedKey, items);
            return items[idx];
        },
        async remove(id, requestOptions = {}) {
            if (isRestAdapterMode(resource)) {
                const url = `${resolveEndpoint(resource, endpoint)}/${encodeURIComponent(id)}`;
                return extractPayload(await apiClient.delete(url, requestOptions));
            }
            const items = readLocalCollection(scopedKey, seed);
            const next = items.filter((item) => String(item[idField]) !== String(id));
            if (next.length === items.length) throw new Error(`${resource} item "${id}" not found.`);
            writeLocalCollection(scopedKey, next);
            return { deleted: id };
        },
    };
}

if (typeof window !== 'undefined') {
    window.XivigDataAdapter = {
        getConfig: getDataAdapterConfig,
        isRestMode: isRestAdapterMode,
        createResource: createResourceAdapter,
    };
}
