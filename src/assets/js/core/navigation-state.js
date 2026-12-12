/**
 * XIVIG Navigation State, RBAC Permissions & Route Intelligence
 * Handles Demo Role access control, Favorites, Recently Visited pages,
 * collapsible group persistence, recursive breadcrumb resolution, and 404 route suggestions.
 */

import { sanitizeCssClass, sanitizeUrl } from './security.js';

export const NAV_STORAGE_KEYS = Object.freeze({
    ROLE: 'xivig_demo_role_v1',
    PERMISSION_POLICY: 'xivig_nav_permission_policy_v1',
    RECENT: 'xivig_recent_pages_v1',
    FAVORITES: 'xivig_favorite_pages_v1',
    GROUPS: 'xivig_sidebar_groups_v1',
    SIDEBAR_COLLAPSED: 'xivig_sidebar_collapsed_v1',
    UNSAVED_GUARD: 'xivig_unsaved_guard_v1',
});

export const NAV_SYNC_CHANNEL = 'xivig-navigation-state-v1';

export function getAppStorageKey(baseKey) {
    if (typeof window !== 'undefined' && window.XIVIG_APP_ID) {
        const cleanScope = String(window.XIVIG_APP_ID).replace(/[^a-zA-Z0-9_-]/g, '');
        if (cleanScope) return `${baseKey}__${cleanScope}`;
    }
    return baseKey;
}
export const DEMO_ROLES = Object.freeze(['admin', 'editor', 'viewer', 'guest']);
export const PERMISSION_POLICIES = Object.freeze(['hide', 'lock']);

const IGNORED_RECENT_PATHS = new Set(['404.html', 'error-404.html', '503.html', 'login.html', 'register.html']);

function getStorage(customStorage) {
    if (customStorage) return customStorage;
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    return null;
}

function broadcastNavChange(reason = 'update') {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('xivig:nav-state-change', { detail: { reason } }));
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            const ch = new BroadcastChannel(getAppStorageKey(NAV_SYNC_CHANNEL));
            ch.postMessage({ reason, at: Date.now() });
            ch.close();
        }
    } catch {
        // Ignore broadcast errors in restricted contexts
    }
}

export function normalizeRoutePath(rawPath) {
    if (typeof rawPath !== 'string') return 'index.html';
    const clean = rawPath.split('#')[0].split('?')[0].trim();
    if (!clean || clean === '/' || clean === './') return 'index.html';
    const rel = clean.replace(/^\.\//, '');
    if (rel.startsWith('standalone-dashboards/')) return rel;
    const file = clean.split('/').pop();
    if (clean.endsWith('documentation/index.html')) return 'documentation/index.html';
    return file || 'index.html';
}

export function getDemoRole(storage) {
    const store = getStorage(storage);
    const val = String(store?.getItem(getAppStorageKey(NAV_STORAGE_KEYS.ROLE)) || 'admin').toLowerCase();
    return DEMO_ROLES.includes(val) ? val : 'admin';
}

export function setDemoRole(role, storage) {
    const store = getStorage(storage);
    const normalized = String(role || 'admin').toLowerCase();
    const safeRole = DEMO_ROLES.includes(normalized) ? normalized : 'admin';
    store?.setItem(getAppStorageKey(NAV_STORAGE_KEYS.ROLE), safeRole);
    broadcastNavChange('role');
    return safeRole;
}

export function getPermissionPolicy(storage) {
    const store = getStorage(storage);
    const val = String(store?.getItem(getAppStorageKey(NAV_STORAGE_KEYS.PERMISSION_POLICY)) || 'hide').toLowerCase();
    return PERMISSION_POLICIES.includes(val) ? val : 'hide';
}

export function setPermissionPolicy(policy, storage) {
    const store = getStorage(storage);
    const normalized = String(policy || 'hide').toLowerCase();
    const safePolicy = PERMISSION_POLICIES.includes(normalized) ? normalized : 'hide';
    store?.setItem(getAppStorageKey(NAV_STORAGE_KEYS.PERMISSION_POLICY), safePolicy);
    broadcastNavChange('policy');
    return safePolicy;
}

export function canAccessNavItem(item, role = 'admin') {
    if (!item || typeof item !== 'object') return false;
    if (!Array.isArray(item.roles) || item.roles.length === 0) return true;
    const normalizedRole = String(role || 'admin').toLowerCase();
    return item.roles.map((r) => String(r).toLowerCase()).includes(normalizedRole);
}

/**
 * Recursively applies RBAC role visibility rules across arbitrary submenu depths.
 */
export function filterSidebarTreeByRole(items, role = 'admin', policy = 'hide') {
    if (!Array.isArray(items)) return [];
    const safePolicy = PERMISSION_POLICIES.includes(policy) ? policy : 'hide';

    const walk = (nodes) => {
        const result = [];
        for (const node of nodes) {
            if (!node || typeof node !== 'object') continue;
            const allowedSelf = canAccessNavItem(node, role);
            const hasChildren = Array.isArray(node.submenu) && node.submenu.length > 0;
            const filteredChildren = hasChildren ? walk(node.submenu) : null;

            if (!allowedSelf) {
                if (safePolicy === 'lock') {
                    result.push({
                        ...node,
                        _restricted: true,
                        submenu: filteredChildren,
                    });
                }
                continue;
            }

            if (hasChildren && filteredChildren.length === 0 && safePolicy === 'hide') {
                // Prune parent dropdown if all children are hidden for this role
                continue;
            }

            result.push({
                ...node,
                _restricted: false,
                submenu: hasChildren ? filteredChildren : null,
                hasSubmenu: hasChildren ? filteredChildren.length > 0 : Boolean(node.hasSubmenu),
            });
        }
        return result;
    };

    return walk(items);
}

/**
 * Finds whether a route is explicitly restricted for the given role anywhere in the tree.
 */
export function findRouteRestriction(items, targetPath, role = 'admin') {
    const target = normalizeRoutePath(targetPath);
    let matchedItem = null;

    const search = (nodes, inheritedRoles = null) => {
        if (!Array.isArray(nodes)) return;
        for (const node of nodes) {
            const effectiveRoles = Array.isArray(node.roles) && node.roles.length > 0 ? node.roles : inheritedRoles;
            if (node.path && node.path !== '#' && normalizeRoutePath(node.path) === target) {
                matchedItem = { ...node, effectiveRoles };
                return;
            }
            if (Array.isArray(node.submenu)) {
                search(node.submenu, effectiveRoles);
                if (matchedItem) return;
            }
        }
    };

    search(items);
    if (!matchedItem) return { restricted: false, item: null };

    const allowed = !matchedItem.effectiveRoles || matchedItem.effectiveRoles.includes(String(role).toLowerCase());
    return { restricted: !allowed, item: matchedItem };
}

function readPageList(key, storage) {
    const store = getStorage(storage);
    try {
        const raw = store?.getItem(key);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed
            .filter((entry) => entry && typeof entry === 'object' && typeof entry.path === 'string' && typeof entry.title === 'string')
            .map((entry) => ({
                path: sanitizeUrl(entry.path, { fallback: '', allowExternal: false, allowHash: false }),
                title: String(entry.title).trim().slice(0, 64),
                parentTitle: String(entry.parentTitle || '').trim().slice(0, 64),
                icon: sanitizeCssClass(entry.icon || 'bi bi-file-earmark', 'bi bi-file-earmark'),
                visitedAt: typeof entry.visitedAt === 'number' ? entry.visitedAt : 0,
            }))
            .filter((entry) => Boolean(entry.path) && Boolean(entry.title));
    } catch {
        return [];
    }
}

export function getRecentPages(storage) {
    return readPageList(getAppStorageKey(NAV_STORAGE_KEYS.RECENT), storage);
}

export function recordRecentVisit(page, storage, maxItems = 8) {
    const store = getStorage(storage);
    if (!page || !page.path || !page.title) return [];
    const safePath = sanitizeUrl(page.path, { fallback: '', allowExternal: false, allowHash: false });
    if (!safePath) return [];
    const normalized = normalizeRoutePath(safePath);
    if (IGNORED_RECENT_PATHS.has(normalized)) return getRecentPages(storage);

    const existing = getRecentPages(storage).filter((item) => normalizeRoutePath(item.path) !== normalized);
    const updated = [
        {
            path: normalized,
            title: String(page.title).trim().slice(0, 64),
            parentTitle: String(page.parentTitle || '').trim().slice(0, 64),
            icon: sanitizeCssClass(page.icon || 'bi bi-clock-history', 'bi bi-clock-history'),
            visitedAt: Date.now(),
        },
        ...existing,
    ].slice(0, maxItems);

    store?.setItem(getAppStorageKey(NAV_STORAGE_KEYS.RECENT), JSON.stringify(updated));
    broadcastNavChange('recent');
    return updated;
}

export function clearRecentPages(storage) {
    const store = getStorage(storage);
    store?.removeItem(getAppStorageKey(NAV_STORAGE_KEYS.RECENT));
    broadcastNavChange('recent');
}

export function getFavoritePages(storage) {
    return readPageList(getAppStorageKey(NAV_STORAGE_KEYS.FAVORITES), storage);
}

export function isFavoritePage(path, storage) {
    const normalized = normalizeRoutePath(path);
    return getFavoritePages(storage).some((item) => normalizeRoutePath(item.path) === normalized);
}

export function toggleFavoritePage(page, storage, maxItems = 12) {
    const store = getStorage(storage);
    if (!page || !page.path) return { added: false, favorites: getFavoritePages(storage) };
    const normalized = normalizeRoutePath(page.path);
    const existing = getFavoritePages(storage);
    const alreadyExists = existing.some((item) => normalizeRoutePath(item.path) === normalized);

    let updated;
    if (alreadyExists) {
        updated = existing.filter((item) => normalizeRoutePath(item.path) !== normalized);
    } else {
        updated = [
            {
                path: normalized,
                title: String(page.title || normalized).trim().slice(0, 64),
                parentTitle: String(page.parentTitle || '').trim().slice(0, 64),
                icon: sanitizeCssClass(page.icon || 'bi bi-star-fill', 'bi bi-star-fill'),
                visitedAt: Date.now(),
            },
            ...existing,
        ].slice(0, maxItems);
    }

    store?.setItem(getAppStorageKey(NAV_STORAGE_KEYS.FAVORITES), JSON.stringify(updated));
    broadcastNavChange('favorites');
    return { added: !alreadyExists, favorites: updated };
}

export function getSidebarGroupStates(storage) {
    const store = getStorage(storage);
    try {
        const raw = store?.getItem(getAppStorageKey(NAV_STORAGE_KEYS.GROUPS));
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
        return {};
    }
}

export function setSidebarGroupState(groupKey, isOpen, storage) {
    const store = getStorage(storage);
    if (!groupKey) return {};
    const states = getSidebarGroupStates(storage);
    states[String(groupKey)] = Boolean(isOpen);
    store?.setItem(getAppStorageKey(NAV_STORAGE_KEYS.GROUPS), JSON.stringify(states));
    return states;
}

export function getSidebarCollapsedPref(storage) {
    const store = getStorage(storage);
    return store?.getItem(getAppStorageKey(NAV_STORAGE_KEYS.SIDEBAR_COLLAPSED)) === '1';
}

export function setSidebarCollapsedPref(collapsed, storage) {
    const store = getStorage(storage);
    store?.setItem(getAppStorageKey(NAV_STORAGE_KEYS.SIDEBAR_COLLAPSED), collapsed ? '1' : '0');
    broadcastNavChange('sidebar-collapse');
}

/**
 * Recursively finds the full ancestor trail for a route path across arbitrary depth.
 */
export function findRouteTrail(items, targetPath) {
    const target = normalizeRoutePath(targetPath);

    const dfs = (nodes, trail) => {
        if (!Array.isArray(nodes)) return null;
        for (const node of nodes) {
            const currentTrail = [...trail, node];
            if (node.path && node.path !== '#' && normalizeRoutePath(node.path) === target) {
                return currentTrail;
            }
            if (Array.isArray(node.submenu) && node.submenu.length > 0) {
                const found = dfs(node.submenu, currentTrail);
                if (found) return found;
            }
        }
        return null;
    };

    return dfs(items, []) || [];
}

/**
 * Flattens sidebar navigation tree of any practical depth into searchable leaf/group descriptors.
 */
export function flattenNavItems(items, ancestors = []) {
    const results = [];
    if (!Array.isArray(items)) return results;

    for (const node of items) {
        if (!node || typeof node !== 'object') continue;
        const label = String(node.label || '').trim();
        const trail = [...ancestors, label].filter(Boolean);
        const hasChildren = Array.isArray(node.submenu) && node.submenu.length > 0;

        if (!hasChildren && node.path && node.path !== '#' && !String(node.path).startsWith('javascript:')) {
            results.push({
                label,
                path: sanitizeUrl(node.path, { fallback: '#', allowExternal: true, allowHash: true }),
                icon: sanitizeCssClass(node.icon || 'bi bi-file-earmark', 'bi bi-file-earmark'),
                group: ancestors[0] || 'Workspace',
                breadcrumb: trail.join(' › '),
                level: ancestors.length + 1,
                roles: node.roles || null,
                restricted: Boolean(node._restricted),
            });
        }

        if (hasChildren) {
            results.push(...flattenNavItems(node.submenu, trail));
        }
    }
    return results;
}

function editDistance(a, b) {
    const m = a.length;
    const n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i += 1) dp[i][0] = i;
    for (let j = 0; j <= n; j += 1) dp[0][j] = j;
    for (let i = 1; i <= m; i += 1) {
        for (let j = 1; j <= n; j += 1) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
        }
    }
    return dp[m][n];
}

/**
 * Suggests closest matching routes for 404 recovery based on missing URL or query text.
 */
export function suggestClosestRoutes(items, query, limit = 5) {
    const leaves = flattenNavItems(items).filter((item) => !item.restricted && item.path !== '404.html');
    const cleanQuery = String(query || '')
        .toLowerCase()
        .replace(/\.html$/i, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();

    if (!cleanQuery) return leaves.slice(0, limit);

    const tokens = cleanQuery.split(/\s+/).filter(Boolean);
    const scored = leaves.map((item) => {
        const hayLabel = item.label.toLowerCase();
        const hayPath = normalizeRoutePath(item.path).replace(/\.html$/i, '').toLowerCase();
        let score = 0;

        if (hayPath === cleanQuery || hayLabel === cleanQuery) score += 100;
        if (hayPath.includes(cleanQuery.replace(/\s+/g, '-'))) score += 45;
        if (hayLabel.includes(cleanQuery)) score += 40;

        for (const token of tokens) {
            if (hayPath.includes(token)) score += 20;
            if (hayLabel.includes(token)) score += 18;
            if (item.breadcrumb.toLowerCase().includes(token)) score += 8;
        }

        const distPath = editDistance(cleanQuery.replace(/\s+/g, '-'), hayPath);
        const distLabel = editDistance(cleanQuery, hayLabel);
        const bestDist = Math.min(distPath, distLabel);
        score += Math.max(0, 22 - bestDist * 3);

        return { item, score };
    });

    return scored
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map((entry) => entry.item);
}

/**
 * Extracts a normalized sidebar tree directly from the rendered `#accordion-menu` DOM.
 */
export function parseSidebarDom(menuEl) {
    if (!menuEl) return [];

    const parseList = (ulEl, depth = 0) => {
        const items = [];
        if (!ulEl) return items;

        const children = Array.from(ulEl.children).filter((el) => el.tagName === 'LI');
        children.forEach((li, idx) => {
            const link = Array.from(li.children).find((el) => el.tagName === 'A');
            if (!link || link.classList.contains('sidebar__link--logout')) return;

            const submenuWrapper = Array.from(li.children).find((el) => el.classList?.contains('sidebar__submenu-wrapper'));
            const subUl = submenuWrapper
                ? Array.from(submenuWrapper.children).find((el) => el.tagName === 'UL')
                : Array.from(li.children).find((el) => el.tagName === 'UL' && el.classList?.contains('sidebar__submenu'));

            const submenu = subUl ? parseList(subUl, depth + 1) : null;
            const hasSubmenu = Boolean(
                li.classList.contains('sidebar__item--has-dropdown') ||
                li.classList.contains('sidebar__sub-item--has-dropdown') ||
                (submenu && submenu.length > 0)
            );

            const textSpan = link.querySelector('.sidebar__text');
            let label = '';
            if (textSpan) {
                label = textSpan.textContent.trim();
            } else {
                const clone = link.cloneNode(true);
                clone.querySelectorAll('.badge, .sidebar__icon, i').forEach((n) => n.remove());
                label = clone.textContent.replace(/\s+/g, ' ').trim();
            }
            if (!label) return;

            const iconSpan = link.querySelector('.sidebar__icon');
            const icon = iconSpan
                ? Array.from(iconSpan.classList).filter((c) => c !== 'sidebar__icon').join(' ')
                : (depth === 0 ? 'bi bi-grid' : '');

            const badgeEl = link.querySelector('.badge');
            const badge = badgeEl ? badgeEl.textContent.trim() : '';

            const rawHref = (link.getAttribute('href') || '#').trim();
            const path = hasSubmenu || rawHref.startsWith('javascript:') ? '#' : rawHref;

            const rawRoles = li.getAttribute('data-roles') || link.getAttribute('data-roles') || '';
            const roles = rawRoles
                ? rawRoles.split(',').map((r) => r.trim().toLowerCase()).filter(Boolean)
                : undefined;

            const node = {
                ...(depth === 0 ? { id: idx + 1 } : {}),
                label,
                ...(icon ? { icon } : {}),
                path,
                hasSubmenu,
                submenu: hasSubmenu ? (submenu || []) : null,
            };
            if (badge) node.badge = badge;
            if (roles && roles.length > 0) node.roles = roles;
            items.push(node);
        });

        return items;
    };

    return parseList(menuEl, 0);
}
