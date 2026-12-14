import NotificationService from '../components/sweet-alert.js';
import { loadStaticJson } from './static-data.js';
import { resolveCmsAsset } from './cms-assets.js';
import {
    escapeHtml,
    sanitizeUrl,
    sanitizeCssClass,
    sanitizeHexColor,
    validateSidebarConfig,
} from './security.js';
import {
    NAV_STORAGE_KEYS,
    NAV_SYNC_CHANNEL,
    getAppStorageKey,
    getDemoRole,
    setDemoRole,
    getPermissionPolicy,
    filterSidebarTreeByRole,
    findRouteRestriction,
    getRecentPages,
    recordRecentVisit,
    getFavoritePages,
    isFavoritePage,
    toggleFavoritePage,
    getSidebarGroupStates,
    setSidebarGroupState,
    getSidebarCollapsedPref,
    setSidebarCollapsedPref,
    findRouteTrail,
    normalizeRoutePath,
    parseSidebarDom,
} from './navigation-state.js';

const SIDEBAR_STORAGE_KEY = 'xivig_sidebar_config_v2';
const SIDEBAR_CUSTOMIZED_KEY = 'xivig_sidebar_customized_v1';
const LEGACY_SIDEBAR_STORAGE_KEY = 'xivig_sidebar_config';

function slugifyKey(str) {
    return String(str || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'group';
}

/**
 * Xivig Architect Sidebar & Navigation Shell Module
 * Handles recursive multi-level hierarchy, RBAC role filtering, favorites & recents,
 * breadcrumb synthesis, collapsible group persistence, mobile drawer focus trap, and swipe close.
 */
export async function initSidebar() {
    const body = document.body;
    const sidebar = document.querySelector('.sidebar');
    const toggleBtn = document.querySelector('.menu-icon');
    const closeBtn = document.getElementById('sidebar-close');
    const menu = document.getElementById('accordion-menu');
    const quickLinksContainer = document.getElementById('sidebar-quick-links');
    const collapseAllBtn = document.getElementById('sidebarCollapseAllBtn');
    const roleBadgeEl = document.getElementById('sidebarRoleBadge');

    let rawConfigCache = [];
    let filteredConfigCache = [];
    let defaultDomConfig = null;
    let hasMenuBeenMutated = false;

    // Restore persisted desktop collapse state unless Studio explicitly enforces compact/icon-only
    const studioLayout = document.documentElement.getAttribute('data-sidebar-layout');
    if (window.innerWidth >= 1200 && studioLayout !== 'icon-only' && getSidebarCollapsedPref()) {
        body.classList.add('sidebar--collapsed');
    }
    document.documentElement.classList.remove('sidebar--collapsed');

    // Ensure a single shared overlay exists for <1200px drawer mode
    let overlay = document.querySelector('.sidebar-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'sidebar-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        document.body.appendChild(overlay);
    }

    const getStoredConfig = () => {
        const scopedKey = getAppStorageKey(SIDEBAR_STORAGE_KEY);
        const customizedKey = getAppStorageKey(SIDEBAR_CUSTOMIZED_KEY);
        if (localStorage.getItem(customizedKey) !== '1') {
            return null;
        }
        const allowLegacy = scopedKey === SIDEBAR_STORAGE_KEY;
        const raw = localStorage.getItem(scopedKey) || (allowLegacy ? localStorage.getItem(LEGACY_SIDEBAR_STORAGE_KEY) : null);
        if (!raw) return null;
        try {
            const parsed = JSON.parse(raw);
            const validation = validateSidebarConfig(parsed);
            if (validation.valid) {
                if (allowLegacy && !localStorage.getItem(scopedKey)) {
                    localStorage.setItem(scopedKey, JSON.stringify(validation.items));
                }
                return validation.items;
            }
        } catch {
            // Fall through to fresh config fetch
        }
        return null;
    };

    const getCurrentPageInfo = () => {
        const currentPage = normalizeRoutePath(window.location.pathname);
        const titleEl = document.getElementById('pageHeaderTitle');
        const title = titleEl?.textContent?.trim() || document.title.split('|')[0].trim() || currentPage;
        const trail = findRouteTrail(rawConfigCache, currentPage);
        const parentTitle = trail.length > 1 ? trail[trail.length - 2]?.label || '' : '';
        const icon = trail.length > 0 ? (trail[0]?.icon || 'bi bi-file-earmark') : 'bi bi-file-earmark';
        return { path: currentPage, title, parentTitle, icon, trail };
    };

    const syncFavoriteButton = () => {
        const favBtn = document.getElementById('pageFavoriteBtn');
        if (!favBtn) return;
        const { path } = getCurrentPageInfo();
        const pinned = isFavoritePage(path);
        favBtn.setAttribute('aria-pressed', String(pinned));
        favBtn.classList.toggle('is-favorite', pinned);
        favBtn.classList.toggle('btn-warning', pinned);
        favBtn.classList.toggle('text-white', pinned);
        favBtn.classList.toggle('btn-outline-secondary', !pinned);
        const iconEl = favBtn.querySelector('i');
        if (iconEl) {
            iconEl.className = pinned ? 'bi bi-star-fill' : 'bi bi-star';
        }
    };

    const renderQuickLinks = () => {
        if (!quickLinksContainer) return;
        const currentRole = getDemoRole();
        const isAllowedQuickLink = (item) => !findRouteRestriction(rawConfigCache, item?.path, currentRole).restricted;
        const favorites = getFavoritePages().filter(isAllowedQuickLink);
        const recents = getRecentPages().filter(isAllowedQuickLink).slice(0, 4);
        const currentPage = normalizeRoutePath(window.location.pathname);

        if (favorites.length === 0 && recents.length === 0) {
            quickLinksContainer.innerHTML = '';
            quickLinksContainer.classList.add('d-none');
            return;
        }

        quickLinksContainer.classList.remove('d-none');
        const sections = [];

        if (favorites.length > 0) {
            sections.push(`
                <div class="sidebar__quick-section mb-2">
                    <div class="sidebar__quick-title">PINNED</div>
                    <ul class="sidebar__quick-list">
                        ${favorites.map((item) => `
                            <li class="sidebar__quick-item ${normalizeRoutePath(item.path) === currentPage ? 'active' : ''}">
                                <a href="${escapeHtml(sanitizeUrl(item.path, { fallback: 'index.html', allowExternal: false, allowHash: false }))}" class="sidebar__quick-link">
                                    <i class="bi bi-star-fill text-warning extra-small flex-shrink-0" aria-hidden="true"></i>
                                    <span class="sidebar__text text-truncate">${escapeHtml(item.title)}</span>
                                </a>
                            </li>
                        `).join('')}
                    </ul>
                </div>
            `);
        }

        if (recents.length > 0) {
            sections.push(`
                <div class="sidebar__quick-section mb-2">
                    <div class="sidebar__quick-title">RECENT</div>
                    <ul class="sidebar__quick-list">
                        ${recents.map((item) => `
                            <li class="sidebar__quick-item ${normalizeRoutePath(item.path) === currentPage ? 'active' : ''}">
                                <a href="${escapeHtml(sanitizeUrl(item.path, { fallback: 'index.html', allowExternal: false, allowHash: false }))}" class="sidebar__quick-link">
                                    <i class="bi bi-clock-history opacity-75 extra-small flex-shrink-0" aria-hidden="true"></i>
                                    <span class="sidebar__text text-truncate">${escapeHtml(item.title)}</span>
                                </a>
                            </li>
                        `).join('')}
                    </ul>
                </div>
            `);
        }

        quickLinksContainer.innerHTML = sections.join('');
    };

    const syncBreadcrumbs = () => {
        const breadcrumbOl = document.getElementById('pageBreadcrumbList');
        if (!breadcrumbOl || rawConfigCache.length === 0) return;

        const { title, trail } = getCurrentPageInfo();
        if (!trail || trail.length === 0) return;

        breadcrumbOl.innerHTML = '';

        const homeLi = document.createElement('li');
        homeLi.className = 'breadcrumb-item';
        const homeA = document.createElement('a');
        homeA.href = 'index.html';
        homeA.textContent = 'Home';
        homeLi.appendChild(homeA);
        breadcrumbOl.appendChild(homeLi);

        trail.forEach((node, idx) => {
            const isLast = idx === trail.length - 1;
            const li = document.createElement('li');
            li.className = isLast ? 'breadcrumb-item active' : 'breadcrumb-item';
            if (isLast) {
                li.setAttribute('aria-current', 'page');
                li.textContent = title || node.label;
            } else {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'btn btn-link p-0 border-0 text-decoration-none breadcrumb-group-btn';
                btn.textContent = node.label;
                btn.title = `Locate ${node.label} in sidebar`;
                btn.addEventListener('click', () => {
                    const groupSlug = trail
                        .slice(0, idx + 1)
                        .map((t) => slugifyKey(t.label))
                        .join('/');
                    const targetGroup = menu?.querySelector(`[data-group-key="${CSS.escape(groupSlug)}"]`);
                    if (targetGroup) {
                        if (window.innerWidth < 1200 && !sidebar?.classList.contains('open')) {
                            toggleSidebar();
                        }
                        targetGroup.classList.add('show');
                        targetGroup.querySelector(':scope > a[aria-expanded]')?.setAttribute('aria-expanded', 'true');
                        setSidebarGroupState(groupSlug, true);
                        targetGroup.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        targetGroup.querySelector(':scope > a')?.focus();
                    }
                });
                li.appendChild(btn);
            }
            breadcrumbOl.appendChild(li);
        });
    };

    const renderAccessRestrictionBanner = () => {
        const existingBanner = document.getElementById('routeAccessAlert');
        existingBanner?.remove();

        const currentRole = getDemoRole();
        const currentPage = normalizeRoutePath(window.location.pathname);
        const restriction = findRouteRestriction(rawConfigCache, currentPage, currentRole);

        if (!restriction.restricted) {
            document.body.classList.remove('xivig-route-restricted');
            return;
        }

        const container = document.querySelector('#main-content .main__container');
        if (!container) return;

        document.body.classList.add('xivig-route-restricted');
        const banner = document.createElement('div');
        banner.id = 'routeAccessAlert';
        banner.className = 'alert border rounded-4 p-4 mb-4 shadow-sm d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3';
        banner.setAttribute('role', 'alert');
        banner.style.background = 'var(--card-bg, #ffffff)';
        banner.style.borderColor = 'rgba(var(--bs-danger-rgb, 220, 53, 69), 0.35)';

        const allowedRoles = (restriction.item?.roles || ['admin']).map((r) => escapeHtml(r.toUpperCase())).join(', ');
        banner.innerHTML = `
            <div class="d-flex align-items-start gap-3">
                <div class="rounded-circle bg-danger-subtle text-danger d-flex align-items-center justify-content-center flex-shrink-0" style="width: 42px; height: 42px;">
                    <i class="bi bi-shield-lock-fill fs-5" aria-hidden="true"></i>
                </div>
                <div>
                    <div class="d-flex align-items-center gap-2 mb-1">
                        <span class="badge bg-danger-subtle text-danger rounded-pill extra-small fw-bold">RBAC DEMO GUARD (403)</span>
                        <span class="extra-small text-muted">Active Role: <strong>${escapeHtml(currentRole.toUpperCase())}</strong></span>
                    </div>
                    <h6 class="fw-bold text-main mb-1">Navigation permission required for "${escapeHtml(restriction.item?.label || currentPage)}"</h6>
                    <p class="small text-muted mb-0">Required demo role(s): <strong>${allowedRoles}</strong>. Switch your demo role or return to an authorized route.</p>
                </div>
            </div>
            <div class="d-flex gap-2 flex-shrink-0">
                <button type="button" class="btn btn-sm btn-primary rounded-pill px-3 fw-semibold" id="switchToAdminRoleBtn">
                    <i class="bi bi-person-check me-1" aria-hidden="true"></i> Switch to Admin
                </button>
                <a href="index.html" class="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-semibold">
                    Dashboard
                </a>
            </div>
        `;

        const pageHeader = container.querySelector('.page-header');
        if (pageHeader) {
            pageHeader.insertAdjacentElement('afterend', banner);
        } else {
            container.prepend(banner);
        }

        banner.querySelector('#switchToAdminRoleBtn')?.addEventListener('click', () => {
            setDemoRole('admin');
            window.dispatchEvent(new Event('sidebarUpdated'));
        });
    };

    const syncRoleUi = () => {
        const currentRole = getDemoRole();
        document.documentElement.setAttribute('data-demo-role', currentRole);

        if (roleBadgeEl) {
            if (currentRole !== 'admin') {
                roleBadgeEl.textContent = currentRole.toUpperCase();
                roleBadgeEl.className = 'badge bg-warning-subtle text-warning rounded-pill extra-small fw-bold';
            } else {
                roleBadgeEl.classList.add('d-none');
            }
        }

        document.querySelectorAll('.demo-role-btn[data-demo-role]').forEach((btn) => {
            const active = btn.getAttribute('data-demo-role') === currentRole;
            btn.classList.toggle('btn-primary', active);
            btn.classList.toggle('text-white', active);
            btn.classList.toggle('btn-outline-primary', !active);
            btn.setAttribute('aria-pressed', String(active));
        });
    };

    const createMenuItem = (item, depth = 0, parentGroupKey = '') => {
        const hasSubmenu = Boolean(item.hasSubmenu) || (Array.isArray(item.submenu) && item.submenu.length > 0);
        const isTopLevel = depth === 0;
        const li = document.createElement('li');
        li.className = isTopLevel
            ? `sidebar__item ${hasSubmenu ? 'sidebar__item--has-dropdown' : ''} ${item._restricted ? 'is-restricted' : ''}`
            : `sidebar__sub-item ${hasSubmenu ? 'sidebar__sub-item--has-dropdown' : ''} ${item._restricted ? 'is-restricted' : ''}`;

        if (!isTopLevel) {
            li.style.setProperty('--xv-nav-depth', String(depth));
        }

        const itemSlug = slugifyKey(item.label);
        const groupKey = parentGroupKey ? `${parentGroupKey}/${itemSlug}` : itemSlug;
        if (hasSubmenu) {
            li.dataset.groupKey = groupKey;
        }

        const link = document.createElement('a');
        link.className = isTopLevel ? 'sidebar__link' : 'sidebar__sub-link';
        const safePath = sanitizeUrl(item.path, { fallback: '#', allowExternal: true, allowHash: true });
        link.href = hasSubmenu || item._restricted ? '#' : safePath;

        if (hasSubmenu) {
            link.setAttribute('role', 'button');
            link.setAttribute('aria-expanded', 'false');
        }
        if (item._restricted) {
            link.setAttribute('aria-disabled', 'true');
            link.title = `Requires role: ${(item.roles || ['admin']).join(', ')}`;
        }

        if (item.icon && isTopLevel) {
            const iconSpan = document.createElement('span');
            iconSpan.className = `sidebar__icon ${sanitizeCssClass(item.icon, 'bi bi-grid')}`;
            iconSpan.setAttribute('aria-hidden', 'true');
            link.appendChild(iconSpan);
        }

        const textSpan = document.createElement('span');
        textSpan.className = 'sidebar__text';
        textSpan.textContent = item.label || '';
        link.appendChild(textSpan);

        if (item._restricted) {
            const lockIcon = document.createElement('i');
            lockIcon.className = 'bi bi-lock-fill ms-auto extra-small text-warning opacity-75';
            lockIcon.setAttribute('aria-hidden', 'true');
            link.appendChild(lockIcon);
        } else if (item.badge) {
            const badgeEl = document.createElement('span');
            badgeEl.className = 'badge bg-primary-subtle text-primary rounded-pill ms-auto extra-small fw-semibold';
            badgeEl.textContent = item.badge;
            link.appendChild(badgeEl);
        }

        li.appendChild(link);

        if (hasSubmenu && Array.isArray(item.submenu) && item.submenu.length > 0) {
            const wrapper = document.createElement('div');
            wrapper.className = 'sidebar__submenu-wrapper';

            const ul = document.createElement('ul');
            ul.className = 'sidebar__submenu';

            item.submenu.forEach((sub) => {
                ul.appendChild(createMenuItem(sub, depth + 1, groupKey));
            });

            wrapper.appendChild(ul);
            li.appendChild(wrapper);
        }

        return li;
    };

    const restoreSavedGroupStates = () => {
        if (!menu) return;
        const states = getSidebarGroupStates();
        menu.querySelectorAll('[data-group-key]').forEach((groupEl) => {
            const key = groupEl.dataset.groupKey;
            if (Object.prototype.hasOwnProperty.call(states, key)) {
                const open = Boolean(states[key]);
                groupEl.classList.toggle('show', open);
                groupEl.querySelector(':scope > a[aria-expanded]')?.setAttribute('aria-expanded', String(open));
            }
        });
    };

    const highlightActiveLink = () => {
        if (!menu) return;
        const currentPage = normalizeRoutePath(window.location.pathname);
        const allLinks = menu.querySelectorAll('.sidebar__link, .sidebar__sub-link');

        // Clear prior active markers so role/branding re-renders never leave stale collisions
        menu.querySelectorAll('.active, .is-ancestor-active').forEach((el) => {
            el.classList.remove('active', 'is-ancestor-active');
        });
        menu.querySelectorAll('[aria-current="page"]').forEach((el) => {
            el.removeAttribute('aria-current');
        });

        allLinks.forEach((link) => {
            const href = link.getAttribute('href');
            if (!href || href === '#' || href.startsWith('javascript:')) return;

            const linkPage = normalizeRoutePath(href);
            const isMatch = currentPage === linkPage;

            if (isMatch) {
                link.setAttribute('aria-current', 'page');
                if (link.classList.contains('sidebar__sub-link')) {
                    link.classList.add('active');
                    link.parentElement?.classList.add('active');
                    let parentItem = link.closest('.sidebar__sub-item--has-dropdown, .sidebar__item--has-dropdown');
                    while (parentItem) {
                        parentItem.classList.add('show', 'active', 'is-ancestor-active');
                        const parentTrigger = parentItem.querySelector(':scope > a[aria-expanded]');
                        if (parentTrigger) parentTrigger.setAttribute('aria-expanded', 'true');
                        parentItem = parentItem.parentElement?.closest('.sidebar__sub-item--has-dropdown, .sidebar__item--has-dropdown');
                    }
                } else {
                    link.classList.add('active');
                    link.parentElement?.classList.add('active');
                }
            }
        });
    };

    const syncDropdownIcons = () => {
        const selectedId = localStorage.getItem(getAppStorageKey('xivig-menu-icon')) || 'menu-icon-1';
        const sidebarItems = document.querySelectorAll('.sidebar__item--has-dropdown, .sidebar__sub-item--has-dropdown');
        sidebarItems.forEach((item) => {
            item.classList.remove('icon-style-1', 'icon-style-2', 'icon-style-3');
            if (selectedId === 'menu-icon-1') item.classList.add('icon-style-1');
            if (selectedId === 'menu-icon-2') item.classList.add('icon-style-2');
            if (selectedId === 'menu-icon-3') item.classList.add('icon-style-3');
        });
    };

    const hydrateExistingMenu = (ulEl, depth = 0, parentGroupKey = '') => {
        if (!ulEl) return;
        Array.from(ulEl.children).forEach((li) => {
            if (li.tagName !== 'LI') return;
            const link = Array.from(li.children).find((el) => el.tagName === 'A');
            if (!link || link.classList.contains('sidebar__link--logout')) return;

            if (depth > 0) {
                li.style.setProperty('--xv-nav-depth', String(depth));
            }

            const wrapper = Array.from(li.children).find((el) => el.classList?.contains('sidebar__submenu-wrapper'));
            const subUl = wrapper
                ? Array.from(wrapper.children).find((el) => el.tagName === 'UL')
                : Array.from(li.children).find((el) => el.tagName === 'UL' && el.classList?.contains('sidebar__submenu'));
            const hasSubmenu = Boolean(
                li.classList.contains('sidebar__item--has-dropdown') ||
                li.classList.contains('sidebar__sub-item--has-dropdown') ||
                subUl
            );

            const labelText = link.querySelector('.sidebar__text')?.textContent?.trim() || link.textContent.trim();
            const itemSlug = slugifyKey(labelText);
            const groupKey = parentGroupKey ? `${parentGroupKey}/${itemSlug}` : itemSlug;

            if (hasSubmenu) {
                li.dataset.groupKey = groupKey;
                link.setAttribute('role', 'button');
                if (!link.hasAttribute('aria-expanded')) {
                    link.setAttribute('aria-expanded', 'false');
                }
                if (subUl) {
                    hydrateExistingMenu(subUl, depth + 1, groupKey);
                }
            }
        });
    };

    // 0. DYNAMIC SIDEBAR RENDERING (DOM-first, zero JSON config required)
    const renderSidebar = async (forceRebuild = false) => {
        if (!menu) return;

        if (!defaultDomConfig) {
            const parsed = parseSidebarDom(menu);
            const validation = validateSidebarConfig(parsed);
            defaultDomConfig = validation.valid ? validation.items : parsed;
        }

        const storedConfig = getStoredConfig();
        const config = storedConfig || defaultDomConfig;
        if (!config || config.length === 0) {
            highlightActiveLink();
            syncDropdownIcons();
            return;
        }
        rawConfigCache = config;

        const currentRole = getDemoRole();
        const policy = getPermissionPolicy();
        filteredConfigCache = filterSidebarTreeByRole(rawConfigCache, currentRole, policy);

        if (!forceRebuild && !hasMenuBeenMutated && !storedConfig && currentRole === 'admin') {
            hydrateExistingMenu(menu, 0, '');
        } else {
            hasMenuBeenMutated = true;
            menu.innerHTML = '';
            filteredConfigCache.forEach((item) => {
                menu.appendChild(createMenuItem(item, 0, ''));
            });

            // Add Logout at the very end
            const logoutLi = document.createElement('li');
            logoutLi.className = 'sidebar__item mt-auto';

            const logoutLink = document.createElement('a');
            logoutLink.href = 'login.html';
            logoutLink.className = 'sidebar__link sidebar__link--logout text-danger';

            const logoutIcon = document.createElement('span');
            logoutIcon.className = 'sidebar__icon bi bi-box-arrow-right';
            logoutIcon.setAttribute('aria-hidden', 'true');

            const logoutText = document.createElement('span');
            logoutText.className = 'sidebar__text';
            logoutText.textContent = 'Logout';

            logoutLink.appendChild(logoutIcon);
            logoutLink.appendChild(logoutText);
            logoutLi.appendChild(logoutLink);
            menu.appendChild(logoutLi);
        }

        restoreSavedGroupStates();
        highlightActiveLink();
        syncDropdownIcons();
        syncRoleUi();
        syncBreadcrumbs();
        renderAccessRestrictionBanner();

        const currentInfo = getCurrentPageInfo();
        recordRecentVisit(currentInfo);
        renderQuickLinks();
        syncFavoriteButton();
    };

    // Load built routes manifest during idle time for 404 fallback interception on invalid custom links
    let knownRouteSet = null;
    const prefetchRoutesManifest = () => {
        try {
            const root = window.XIVIG_ROOT || './';
            loadStaticJson('routes-manifest.json', [
                `${root}data/routes-manifest.json`,
                './data/routes-manifest.json',
            ])
                .then((list) => {
                    if (Array.isArray(list)) {
                        knownRouteSet = new Set(list.map((p) => normalizeRoutePath(p)));
                    }
                })
                .catch(() => {});
        } catch {
            // Ignore non-HTTP environments
        }
    };
    if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(prefetchRoutesManifest, { timeout: 1000 });
    } else {
        setTimeout(prefetchRoutesManifest, 250);
    }

    document.addEventListener('click', (e) => {
        if (!knownRouteSet || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const link = e.target.closest('a[href]');
        if (!link) return;
        const href = link.getAttribute('href') || '';
        if (
            !href ||
            href === '#' ||
            href.startsWith('#') ||
            href.startsWith('http://') ||
            href.startsWith('https://') ||
            href.startsWith('mailto:') ||
            href.startsWith('javascript:') ||
            link.hasAttribute('download')
        ) {
            return;
        }
        const targetRoute = normalizeRoutePath(href);
        if (
            targetRoute.endsWith('.html') &&
            !targetRoute.startsWith('standalone-dashboards/') &&
            !knownRouteSet.has(targetRoute)
        ) {
            e.preventDefault();
            window.location.href = `404.html?from=${encodeURIComponent(href)}`;
        }
    });

    // 0.1 BRANDING SYNC (Sanitized)
    const applyBranding = () => {
        try {
            const rawBranding = localStorage.getItem(getAppStorageKey('xivig_branding'));
            if (rawBranding) {
                const branding = JSON.parse(rawBranding);
                const sidebarTitle = document.querySelector('.sidebar__title');
                if (sidebarTitle && typeof branding.title === 'string' && branding.title.trim()) {
                    sidebarTitle.textContent = branding.title.trim().slice(0, 40);
                }
                if (branding.accent) {
                    const safeAccent = sanitizeHexColor(branding.accent, '#4059E8');
                    document.documentElement.style.setProperty('--xv-brand', safeAccent);
                    document.documentElement.style.setProperty('--elite-primary', safeAccent);
                }
            }
        } catch {
            // Ignore corrupted branding entry
        }

        const logo = localStorage.getItem(getAppStorageKey('xivig_logo'));
        if (logo) {
            const safeLogo = resolveCmsAsset(logo, 'logo.png');
            const sidebarLogo = document.querySelector('.sidebar__logo');
            if (sidebarLogo) sidebarLogo.src = safeLogo;
        }
    };

    await renderSidebar();
    applyBranding();

    // Favorite page toggle button in Page Header
    document.getElementById('pageFavoriteBtn')?.addEventListener('click', () => {
        const info = getCurrentPageInfo();
        const result = toggleFavoritePage(info);
        syncFavoriteButton();
        renderQuickLinks();
        NotificationService?.success?.(
            result.added ? 'Pinned to Favorites' : 'Removed Favorite',
            result.added ? `"${info.title}" pinned to sidebar quick links.` : `"${info.title}" removed from favorites.`
        );
    });

    // Header Demo Role Switcher
    document.getElementById('headerRoleSwitcher')?.addEventListener('click', (e) => {
        const btn = e.target.closest('.demo-role-btn[data-demo-role]');
        if (!btn) return;
        const role = btn.getAttribute('data-demo-role');
        setDemoRole(role);
        renderSidebar(true);
    });

    // Expand / Collapse All Groups
    collapseAllBtn?.addEventListener('click', () => {
        if (!menu) return;
        const groups = Array.from(menu.querySelectorAll('[data-group-key]'));
        const anyOpen = groups.some((g) => g.classList.contains('show'));
        const nextOpen = !anyOpen;
        groups.forEach((groupEl) => {
            groupEl.classList.toggle('show', nextOpen);
            groupEl.querySelector(':scope > a[aria-expanded]')?.setAttribute('aria-expanded', String(nextOpen));
            setSidebarGroupState(groupEl.dataset.groupKey, nextOpen);
        });
        const iconEl = collapseAllBtn.querySelector('i');
        if (iconEl) {
            iconEl.className = nextOpen ? 'bi bi-arrows-collapse' : 'bi bi-arrows-expand';
        }
    });

    window.xivigToggleCurrentFavorite = () => {
        document.getElementById('pageFavoriteBtn')?.click();
    };

    // 0.2 LIVE UPDATE & CROSS-TAB LISTENERS
    window.addEventListener('sidebarUpdated', () => renderSidebar(true));
    window.addEventListener('brandingUpdated', applyBranding);
    window.addEventListener('xivig:nav-state-change', (e) => {
        const reason = e.detail?.reason;
        if (reason === 'role' || reason === 'policy') {
            renderSidebar(true);
        } else if (reason === 'favorites' || reason === 'recent') {
            renderQuickLinks();
            syncFavoriteButton();
        }
    });

    window.addEventListener('storage', (e) => {
        if (
            e.key === getAppStorageKey(SIDEBAR_STORAGE_KEY)
            || e.key === getAppStorageKey(NAV_STORAGE_KEYS.ROLE)
            || e.key === getAppStorageKey(NAV_STORAGE_KEYS.PERMISSION_POLICY)
        ) {
            renderSidebar(true);
        } else if (e.key === getAppStorageKey(NAV_STORAGE_KEYS.FAVORITES) || e.key === getAppStorageKey(NAV_STORAGE_KEYS.RECENT)) {
            renderQuickLinks();
            syncFavoriteButton();
        } else if (e.key === getAppStorageKey('xivig_branding') || e.key === getAppStorageKey('xivig_logo')) {
            applyBranding();
        }
    });

    try {
        if (typeof BroadcastChannel !== 'undefined') {
            const navCh = new BroadcastChannel(getAppStorageKey(NAV_SYNC_CHANNEL));
            navCh.addEventListener('message', (evt) => {
                const reason = evt?.data?.reason;
                if (reason === 'role' || reason === 'policy') {
                    renderSidebar(true);
                } else if (reason === 'favorites' || reason === 'recent') {
                    renderQuickLinks();
                    syncFavoriteButton();
                }
            });
        }
    } catch {
        // Ignore broadcast restrictions
    }

    // 1. TOGGLE LOGIC
    const updateToggleIcon = () => {
        const icon = toggleBtn?.querySelector('i');
        const isOpen = body.classList.contains('sidebar--collapsed') || sidebar?.classList.contains('open');
        if (toggleBtn) {
            toggleBtn.setAttribute('aria-expanded', String(Boolean(sidebar?.classList.contains('open'))));
        }
        if (sidebar) {
            if (window.innerWidth < 1200 && sidebar.classList.contains('open')) {
                sidebar.setAttribute('aria-modal', 'true');
            } else {
                sidebar.removeAttribute('aria-modal');
            }
        }
        if (!icon) return;

        if (isOpen) {
            icon.classList.replace('bi-list', 'bi-text-indent-left');
        } else {
            icon.classList.replace('bi-text-indent-left', 'bi-list');
        }
    };

    let animTimer = null;
    const armDrawerTransition = () => {
        if (!sidebar) return;
        sidebar.classList.add('sidebar--animating');
        if (animTimer) clearTimeout(animTimer);
        animTimer = window.setTimeout(() => {
            sidebar.classList.remove('sidebar--animating');
        }, 280);
    };

    const closeMobileSidebar = (restoreFocus = false) => {
        if (sidebar?.classList.contains('open')) armDrawerTransition();
        sidebar?.classList.remove('open');
        overlay?.classList.remove('active', 'show');
        body.style.overflow = '';
        updateToggleIcon();
        if (restoreFocus && toggleBtn) {
            toggleBtn.focus();
        }
    };

    const toggleSidebar = () => {
        if (window.innerWidth < 1200) {
            armDrawerTransition();
            const willOpen = !sidebar?.classList.contains('open');
            sidebar?.classList.toggle('open', willOpen);
            overlay?.classList.toggle('active', willOpen);
            overlay?.classList.toggle('show', willOpen);
            body.style.overflow = willOpen ? 'hidden' : '';
            if (willOpen) {
                const firstFocusable = sidebar?.querySelector('a, button');
                firstFocusable?.focus();
            }
        } else {
            const nextCollapsed = !body.classList.contains('sidebar--collapsed');
            body.classList.toggle('sidebar--collapsed', nextCollapsed);
            setSidebarCollapsedPref(nextCollapsed);
        }
        updateToggleIcon();
    };

    window.xivigToggleSidebar = toggleSidebar;

    // 2. EVENT LISTENERS + MOBILE DRAWER FOCUS TRAP & SWIPE-TO-CLOSE
    toggleBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        toggleSidebar();
    });

    const bottomMenuToggle = document.getElementById('sidebar-toggle');
    bottomMenuToggle?.addEventListener('click', (e) => {
        e.preventDefault();
        toggleSidebar();
    });

    overlay?.addEventListener('click', () => closeMobileSidebar(true));
    closeBtn?.addEventListener('click', () => closeMobileSidebar(true));

    document.addEventListener('keydown', (e) => {
        if (!sidebar?.classList.contains('open') || window.innerWidth >= 1200) return;

        if (e.key === 'Escape') {
            closeMobileSidebar(true);
            return;
        }

        if (e.key === 'Tab') {
            const focusable = Array.from(sidebar.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'))
                .filter((el) => el.offsetParent !== null);
            if (focusable.length === 0) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    });

    // Touch swipe-to-close on mobile drawer
    let touchStartX = 0;
    sidebar?.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches?.[0]?.clientX || 0;
    }, { passive: true });
    sidebar?.addEventListener('touchend', (e) => {
        if (window.innerWidth >= 1200 || !sidebar.classList.contains('open')) return;
        const touchEndX = e.changedTouches?.[0]?.clientX || 0;
        const isRtl = document.documentElement.getAttribute('dir') === 'rtl';
        const delta = touchEndX - touchStartX;
        if ((!isRtl && delta < -60) || (isRtl && delta > 60)) {
            closeMobileSidebar(true);
        }
    }, { passive: true });

    // 3. RIGHT OFFCANVAS ICON TOGGLE
    const rightOc = document.getElementById('rightSidebar');
    const rightOcBtn = document.querySelector('[data-bs-target="#rightSidebar"]');

    if (rightOc && rightOcBtn) {
        const icon = rightOcBtn.querySelector('i');
        rightOc.addEventListener('show.bs.offcanvas', () => {
            icon?.classList.replace('bi-gear', 'bi-x-lg');
        });
        rightOc.addEventListener('hide.bs.offcanvas', () => {
            icon?.classList.replace('bi-x-lg', 'bi-gear');
        });
    }

    // 4. ACCORDION MENU + RESTRICTED GUARD + STATE PERSISTENCE
    menu?.addEventListener('click', (e) => {
        const link = e.target.closest('.sidebar__link, .sidebar__sub-link');
        if (!link) return;

        const parentItem = link.parentElement;
        if (!parentItem) return;

        if (parentItem.classList.contains('is-restricted')) {
            e.preventDefault();
            NotificationService?.warning?.(
                'Restricted Destination',
                `Switch to an authorized demo role in the profile menu to access "${link.textContent.trim()}".`
            );
            return;
        }

        if (
            parentItem.classList.contains('sidebar__item--has-dropdown') ||
            parentItem.classList.contains('sidebar__sub-item--has-dropdown')
        ) {
            e.preventDefault();

            const siblingMenus = parentItem.parentElement?.querySelectorAll(
                ':scope > .sidebar__item.show, :scope > .sidebar__sub-item.show'
            );
            siblingMenus?.forEach((item) => {
                if (item !== parentItem) {
                    item.classList.remove('show');
                    const siblingLink = item.querySelector(':scope > a[aria-expanded]');
                    siblingLink?.setAttribute('aria-expanded', 'false');
                    if (item.dataset.groupKey) {
                        setSidebarGroupState(item.dataset.groupKey, false);
                    }
                }
            });

            const willExpand = !parentItem.classList.contains('show');
            parentItem.classList.toggle('show', willExpand);
            link.setAttribute('aria-expanded', String(willExpand));
            if (parentItem.dataset.groupKey) {
                setSidebarGroupState(parentItem.dataset.groupKey, willExpand);
            }
        } else if (window.innerWidth < 1200) {
            closeMobileSidebar(false);
        }
    });

    // 5. RESIZE HANDLER
    window.addEventListener('resize', () => {
        if (window.innerWidth >= 1200) {
            closeMobileSidebar(false);
        } else {
            body.classList.remove('sidebar--collapsed');
            updateToggleIcon();
        }
    });
}
