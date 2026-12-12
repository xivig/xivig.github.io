import * as bootstrap from 'bootstrap';
import NotificationService from '../components/sweet-alert.js';
import { loadStaticJson } from './static-data.js';
import { sanitizeCssClass, sanitizeUrl, validateSidebarConfig } from './security.js';
import {
    getAppStorageKey,
    getDemoRole,
    setDemoRole,
    getPermissionPolicy,
    filterSidebarTreeByRole,
    getRecentPages,
    clearRecentPages,
    getFavoritePages,
    toggleFavoritePage,
    flattenNavItems,
    normalizeRoutePath,
    parseSidebarDom,
} from './navigation-state.js';

function isTypingContext(target) {
    if (!target || !(target instanceof Element)) return false;
    const tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    return Boolean(target.isContentEditable || target.closest('[contenteditable="true"]'));
}

/**
 * XIVIG Global Search, Command Palette (Cmd/Ctrl+K) & Keyboard Shortcuts Manager
 * Indexes pages, navigation menu groups, favorites, recents, RBAC-aware routes, and shell actions.
 */
export function initGlobalSearch({ openOnInit = false } = {}) {
    window.__xivigGlobalSearchReady = true;
    const headerInput = document.getElementById('headerGlobalSearchInput');
    const mobileTrigger = document.getElementById('mobileSearchTrigger');

    // Only mount on admin pages with header search controls
    if (!headerInput && !mobileTrigger) return;

    let searchIndex = [];
    let activeIndex = 0;
    let suppressNextFocusOpenUntil = 0;

    // Build Command Palette modal lazily once
    let modalEl = document.getElementById('xivigCommandPalette');
    if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.className = 'modal fade';
        modalEl.id = 'xivigCommandPalette';
        modalEl.tabIndex = -1;
        modalEl.setAttribute('aria-labelledby', 'commandPaletteTitle');
        modalEl.setAttribute('aria-hidden', 'true');
        modalEl.innerHTML = `
            <div class="modal-dialog modal-dialog-centered modal-lg">
                <div class="modal-content border rounded-4 shadow-lg overflow-hidden">
                    <div class="modal-header border-bottom py-2.5 px-3">
                        <div class="d-flex align-items-center gap-2 w-100">
                            <i class="bi bi-search text-primary fs-5" aria-hidden="true"></i>
                            <label class="visually-hidden" for="commandPaletteInput" id="commandPaletteTitle">Search pages, menus and actions</label>
                            <input type="search" id="commandPaletteInput" class="form-control border-0 shadow-none bg-transparent" placeholder="Search pages, menus, or type > for actions, * for favorites..." autocomplete="off">
                            <kbd class="header__kbd d-none d-sm-inline-block">ESC</kbd>
                        </div>
                    </div>
                    <div class="px-3 py-1.5 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2 extra-small text-muted" style="background: var(--bg-subtle, rgba(148,163,184,0.06));">
                        <div class="d-flex flex-wrap gap-1" id="commandPaletteFilters" role="tablist" aria-label="Search scope">
                            <button type="button" class="btn btn-xs btn-primary rounded-pill px-2.5 py-0.5 extra-small fw-semibold palette-scope-btn" data-scope="all">All</button>
                            <button type="button" class="btn btn-xs btn-outline-secondary rounded-pill px-2.5 py-0.5 extra-small fw-semibold palette-scope-btn" data-scope="page">Pages</button>
                            <button type="button" class="btn btn-xs btn-outline-secondary rounded-pill px-2.5 py-0.5 extra-small fw-semibold palette-scope-btn" data-scope="menu">Menus</button>
                            <button type="button" class="btn btn-xs btn-outline-secondary rounded-pill px-2.5 py-0.5 extra-small fw-semibold palette-scope-btn" data-scope="action">Actions</button>
                            <button type="button" class="btn btn-xs btn-outline-secondary rounded-pill px-2.5 py-0.5 extra-small fw-semibold palette-scope-btn" data-scope="favorite">Favorites</button>
                        </div>
                        <span id="commandPaletteCount">0 results</span>
                    </div>
                    <div class="modal-body p-2 custom-scroll" style="max-height: 400px; overflow-y: auto;">
                        <div id="commandPaletteList" class="list-group list-group-flush" role="listbox" aria-label="Search results"></div>
                    </div>
                    <div class="modal-footer border-top py-2 px-3 justify-content-between extra-small text-muted">
                        <span><kbd class="header__kbd">↑</kbd> <kbd class="header__kbd">↓</kbd> Navigate &bull; <kbd class="header__kbd">Enter</kbd> Open &bull; <kbd class="header__kbd">?</kbd> Shortcuts</span>
                        <span id="commandPaletteRoleHint" class="font-monospace"></span>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modalEl);
    }

    // Build Keyboard Shortcuts modal lazily once
    let shortcutsModalEl = document.getElementById('xivigShortcutsModal');
    if (!shortcutsModalEl) {
        shortcutsModalEl = document.createElement('div');
        shortcutsModalEl.className = 'modal fade';
        shortcutsModalEl.id = 'xivigShortcutsModal';
        shortcutsModalEl.tabIndex = -1;
        shortcutsModalEl.setAttribute('aria-labelledby', 'shortcutsModalTitle');
        shortcutsModalEl.setAttribute('aria-hidden', 'true');
        shortcutsModalEl.innerHTML = `
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content card-box p-0 border rounded-4 shadow-lg overflow-hidden">
                    <div class="modal-header border-bottom px-4 py-3">
                        <div class="d-flex align-items-center gap-2">
                            <i class="bi bi-keyboard text-primary fs-5" aria-hidden="true"></i>
                            <h5 class="modal-title fw-bold mb-0 text-main" id="shortcutsModalTitle">Workspace Keyboard Shortcuts</h5>
                        </div>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body p-4">
                        <div class="d-grid gap-2.5 small">
                            <div class="d-flex justify-content-between align-items-center py-1 border-bottom">
                                <span class="text-muted">Open Command Palette</span>
                                <span><kbd class="header__kbd">Ctrl / ⌘</kbd> + <kbd class="header__kbd">K</kbd> or <kbd class="header__kbd">/</kbd></span>
                            </div>
                            <div class="d-flex justify-content-between align-items-center py-1 border-bottom">
                                <span class="text-muted">Toggle Sidebar / Drawer</span>
                                <span><kbd class="header__kbd">Alt</kbd> + <kbd class="header__kbd">S</kbd></span>
                            </div>
                            <div class="d-flex justify-content-between align-items-center py-1 border-bottom">
                                <span class="text-muted">Toggle Light / Dark Mode</span>
                                <span><kbd class="header__kbd">Alt</kbd> + <kbd class="header__kbd">D</kbd></span>
                            </div>
                            <div class="d-flex justify-content-between align-items-center py-1 border-bottom">
                                <span class="text-muted">Pin / Unpin Favorite Page</span>
                                <span><kbd class="header__kbd">Alt</kbd> + <kbd class="header__kbd">P</kbd></span>
                            </div>
                            <div class="d-flex justify-content-between align-items-center py-1 border-bottom">
                                <span class="text-muted">Jump to Executive Dashboard</span>
                                <span><kbd class="header__kbd">Alt</kbd> + <kbd class="header__kbd">H</kbd></span>
                            </div>
                            <div class="d-flex justify-content-between align-items-center py-1">
                                <span class="text-muted">Show Keyboard Shortcuts</span>
                                <span><kbd class="header__kbd">?</kbd></span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(shortcutsModalEl);
    }

    const paletteModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    const shortcutsModal = bootstrap.Modal.getOrCreateInstance(shortcutsModalEl);
    const paletteInput = document.getElementById('commandPaletteInput');
    const paletteList = document.getElementById('commandPaletteList');
    const paletteCount = document.getElementById('commandPaletteCount');
    const roleHintEl = document.getElementById('commandPaletteRoleHint');

    let activeScope = 'all';

    const syncScopeButtons = () => {
        modalEl.querySelectorAll('.palette-scope-btn').forEach((btn) => {
            const isSelected = btn.dataset.scope === activeScope;
            btn.classList.toggle('btn-primary', isSelected);
            btn.classList.toggle('btn-outline-secondary', !isSelected);
        });
    };

    const collectMenuGroups = (nodes, trail = []) => {
        const groups = [];
        if (!Array.isArray(nodes)) return groups;
        for (const node of nodes) {
            if (!node || typeof node !== 'object') continue;
            const label = String(node.label || '').trim();
            const hasChildren = Array.isArray(node.submenu) && node.submenu.length > 0;
            if (hasChildren && label && !node._restricted) {
                const pathSlugs = [...trail, label].map((s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'group').join('/');
                groups.push({
                    title: `${label} Menu (${node.submenu.length} items)`,
                    group: trail.length > 0 ? trail.join(' › ') : 'Sidebar Menu',
                    icon: sanitizeCssClass(node.icon || 'bi bi-folder2-open', 'bi bi-folder2-open'),
                    type: 'menu',
                    groupKey: pathSlugs,
                    run: () => {
                        const targetGroup = document.querySelector(`#accordion-menu [data-group-key="${CSS.escape(pathSlugs)}"]`);
                        if (targetGroup) {
                            targetGroup.classList.add('show');
                            targetGroup.querySelector(':scope > a[aria-expanded]')?.setAttribute('aria-expanded', 'true');
                            targetGroup.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            targetGroup.querySelector(':scope > a')?.focus();
                        }
                    },
                });
                groups.push(...collectMenuGroups(node.submenu, [...trail, label]));
            }
        }
        return groups;
    };

    const navigateSafely = async (targetPath, label) => {
        if (!targetPath || targetPath === '#') return;
        if (window.xivigUnsavedChanges?.hasUnsavedChanges()) {
            const proceed = await window.xivigUnsavedChanges.confirmNavigation(label || targetPath);
            if (!proceed) return;
        }
        window.location.href = targetPath;
    };

    const loadIndex = async () => {
        const currentRole = getDemoRole();
        const policy = getPermissionPolicy();
        if (roleHintEl) {
            roleHintEl.textContent = `Role: ${currentRole.toUpperCase()}`;
        }

        const quickActions = [
            {
                title: 'Toggle Light / Dark Theme',
                group: 'Quick Action • Alt+D',
                icon: 'bi bi-moon-stars',
                type: 'action',
                run: () => document.getElementById('header-theme-toggle')?.click(),
            },
            {
                title: 'Open Layout Studio Customizer',
                group: 'Quick Action',
                icon: 'bi bi-sliders',
                type: 'action',
                run: () => {
                    const el = document.getElementById('rightSidebar');
                    if (el) bootstrap.Offcanvas.getOrCreateInstance(el).show();
                },
            },
            {
                title: 'Toggle Sidebar Collapse / Drawer',
                group: 'Quick Action • Alt+S',
                icon: 'bi bi-layout-sidebar',
                type: 'action',
                run: () => window.xivigToggleSidebar?.(),
            },
            {
                title: 'Pin / Unpin Current Page Bookmark',
                group: 'Quick Action • Alt+P',
                icon: 'bi bi-star',
                type: 'action',
                run: () => window.xivigToggleCurrentFavorite?.(),
            },
            {
                title: 'Expand or Collapse All Navigation Groups',
                group: 'Quick Action',
                icon: 'bi bi-arrows-expand',
                type: 'action',
                run: () => document.getElementById('sidebarCollapseAllBtn')?.click(),
            },
            {
                title: 'Switch Demo Role: Admin (Full Access)',
                group: 'RBAC Simulation',
                icon: 'bi bi-shield-check',
                type: 'action',
                run: () => {
                    setDemoRole('admin');
                    window.dispatchEvent(new Event('sidebarUpdated'));
                },
            },
            {
                title: 'Switch Demo Role: Viewer (Read-Only)',
                group: 'RBAC Simulation',
                icon: 'bi bi-eye',
                type: 'action',
                run: () => {
                    setDemoRole('viewer');
                    window.dispatchEvent(new Event('sidebarUpdated'));
                },
            },
            {
                title: 'Clear Recently Visited History',
                group: 'Quick Action',
                icon: 'bi bi-eraser',
                type: 'action',
                run: () => {
                    clearRecentPages();
                    NotificationService?.info?.('Recent History Cleared', 'Recently visited links have been cleared.');
                },
            },
            {
                title: 'Show Keyboard Shortcuts Reference',
                group: 'Help • ?',
                icon: 'bi bi-keyboard',
                type: 'action',
                run: () => shortcutsModal.show(),
            },
        ];

        let tree = [];
        try {
            const isCustomized = localStorage.getItem(getAppStorageKey('xivig_sidebar_customized_v1')) === '1';
            const rawStored = isCustomized ? localStorage.getItem(getAppStorageKey('xivig_sidebar_config_v2')) : null;
            if (rawStored) {
                const validation = validateSidebarConfig(JSON.parse(rawStored));
                if (validation.valid) tree = validation.items;
            }
            if (tree.length === 0) {
                const domTree = parseSidebarDom(document.getElementById('accordion-menu'));
                const validation = validateSidebarConfig(domTree);
                if (validation.valid) tree = validation.items;
            }
        } catch {
            tree = [];
        }

        const filteredTree = filterSidebarTreeByRole(tree, currentRole, policy);
        const flatPages = flattenNavItems(filteredTree).map((entry) => ({
            title: entry.label,
            group: entry.breadcrumb || entry.group,
            path: entry.path,
            icon: entry.icon,
            type: 'page',
            restricted: entry.restricted,
        }));

        const menuGroups = collectMenuGroups(filteredTree);

        // Fallback to DOM links if JSON config unavailable
        if (flatPages.length === 0) {
            document.querySelectorAll('#accordion-menu a[href]').forEach((a) => {
                const href = a.getAttribute('href');
                if (!href || href === '#' || href.startsWith('javascript:')) return;
                const label = a.textContent.trim();
                if (label) {
                    flatPages.push({
                        title: label,
                        group: 'Navigation',
                        path: sanitizeUrl(href, { fallback: '#', allowExternal: true, allowHash: true }),
                        icon: 'bi bi-arrow-right-circle',
                        type: 'page',
                        restricted: false,
                    });
                }
            });
        }

        const favorites = getFavoritePages().map((fav) => ({
            title: fav.title,
            group: `Pinned Favorite${fav.parentTitle ? ` • ${fav.parentTitle}` : ''}`,
            path: fav.path,
            icon: 'bi bi-star-fill text-warning',
            type: 'favorite',
            restricted: false,
        }));

        const recents = getRecentPages().map((rec) => ({
            title: rec.title,
            group: `Recently Visited${rec.parentTitle ? ` • ${rec.parentTitle}` : ''}`,
            path: rec.path,
            icon: 'bi bi-clock-history',
            type: 'recent',
            restricted: false,
        }));

        // Deduplicate by title + type + path cleanly
        const seen = new Set();
        const combined = [...favorites, ...recents, ...quickActions, ...menuGroups, ...flatPages];
        const deduped = [];
        for (const item of combined) {
            const key = `${item.type}::${item.title}::${item.path || item.groupKey || ''}`;
            if (!seen.has(key)) {
                seen.add(key);
                deduped.push(item);
            }
        }
        searchIndex = deduped;
    };

    const executeItem = async (item) => {
        if (item.restricted) {
            NotificationService?.warning?.('Restricted Route', `"${item.title}" is restricted for the current demo role.`);
            return;
        }
        paletteModal.hide();
        if (typeof item.run === 'function') {
            item.run();
        } else if (item.path) {
            await navigateSafely(item.path, item.title);
        }
    };

    const renderResults = (query = '') => {
        let q = query.trim().toLowerCase();
        let scope = activeScope;

        if (q.startsWith('>')) {
            scope = 'action';
            q = q.slice(1).trim();
        } else if (q.startsWith('*')) {
            scope = 'favorite';
            q = q.slice(1).trim();
        } else if (q.startsWith('@')) {
            scope = 'menu';
            q = q.slice(1).trim();
        }

        const pool = scope === 'all'
            ? searchIndex
            : searchIndex.filter((item) => item.type === scope);

        const filtered = q
            ? pool.filter(
                  (item) =>
                      item.title.toLowerCase().includes(q) ||
                      item.group.toLowerCase().includes(q) ||
                      (item.path && item.path.toLowerCase().includes(q))
              )
            : pool.slice(0, 16);

        paletteList.innerHTML = '';
        activeIndex = 0;

        if (paletteCount) {
            paletteCount.textContent = `${filtered.length} ${filtered.length === 1 ? 'result' : 'results'}`;
        }

        if (filtered.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'text-center text-muted py-4 small';
            empty.textContent = `No matching pages, menus, or actions found for "${query}".`;
            paletteList.appendChild(empty);
            return;
        }

        const badgeLabels = {
            page: 'Page',
            menu: 'Menu',
            action: 'Action',
            favorite: 'Pinned',
            recent: 'Recent',
        };

        filtered.slice(0, 35).forEach((item, idx) => {
            const row = document.createElement('div');
            row.role = 'option';
            row.tabIndex = -1;
            row.ariaSelected = String(idx === 0);
            row.className = `list-group-item list-group-item-action border-0 rounded-3 d-flex align-items-center gap-3 px-3 py-2 cursor-pointer ${idx === 0 ? 'active' : ''}`;
            row.style.cursor = 'pointer';

            const iconEl = document.createElement('i');
            iconEl.className = `${item.icon} fs-5 flex-shrink-0`;
            iconEl.setAttribute('aria-hidden', 'true');

            const textWrap = document.createElement('div');
            textWrap.className = 'text-start flex-grow-1 overflow-hidden';

            const titleEl = document.createElement('div');
            titleEl.className = 'fw-semibold small text-truncate';
            titleEl.textContent = item.restricted ? `${item.title} (Locked)` : item.title;

            const metaEl = document.createElement('div');
            metaEl.className = 'extra-small opacity-75 text-truncate';
            metaEl.textContent = item.path ? `${item.group} • ${item.path}` : item.group;

            textWrap.appendChild(titleEl);
            textWrap.appendChild(metaEl);

            const badge = document.createElement('span');
            badge.className = 'badge bg-secondary-subtle text-muted rounded-pill px-2 py-0.5 extra-small fw-semibold flex-shrink-0';
            badge.textContent = item.restricted ? 'Locked' : (badgeLabels[item.type] || 'Item');

            row.appendChild(iconEl);
            row.appendChild(textWrap);
            row.appendChild(badge);

            if (item.path && (item.type === 'page' || item.type === 'recent' || item.type === 'favorite') && !item.restricted) {
                const favToggle = document.createElement('button');
                favToggle.type = 'button';
                favToggle.className = 'btn btn-link btn-sm p-1 border-0 text-decoration-none flex-shrink-0';
                const pinned = getFavoritePages().some((f) => normalizeRoutePath(f.path) === normalizeRoutePath(item.path));
                favToggle.title = pinned ? 'Remove bookmark' : 'Pin bookmark';
                favToggle.setAttribute('aria-label', favToggle.title);
                favToggle.innerHTML = `<i class="bi ${pinned ? 'bi-star-fill text-warning' : 'bi-star opacity-75'}" aria-hidden="true"></i>`;
                favToggle.addEventListener('click', (evt) => {
                    evt.stopPropagation();
                    toggleFavoritePage({ path: item.path, title: item.title, parentTitle: item.group, icon: item.icon });
                    loadIndex().then(() => renderResults(paletteInput?.value || ''));
                });
                row.appendChild(favToggle);
            }

            row.addEventListener('click', () => executeItem(item));
            row._searchItem = item;
            paletteList.appendChild(row);
        });
    };

    const openPalette = async (initialQuery = '') => {
        await loadIndex();
        if (paletteInput) paletteInput.value = initialQuery;
        syncScopeButtons();
        renderResults(initialQuery);
        paletteModal.show();
    };

    modalEl.querySelector('#commandPaletteFilters')?.addEventListener('click', (e) => {
        const btn = e.target.closest('.palette-scope-btn[data-scope]');
        if (!btn) return;
        activeScope = btn.dataset.scope || 'all';
        syncScopeButtons();
        renderResults(paletteInput?.value || '');
        paletteInput?.focus();
    });

    modalEl.addEventListener('shown.bs.modal', () => {
        paletteInput?.focus();
    });

    modalEl.addEventListener('hidden.bs.modal', () => {
        suppressNextFocusOpenUntil = Date.now() + 250;
        if (headerInput) {
            headerInput.value = '';
            headerInput.blur();
        }
    });

    paletteInput?.addEventListener('input', (e) => {
        renderResults(e.target.value);
    });

    paletteInput?.addEventListener('keydown', (e) => {
        const items = Array.from(paletteList.querySelectorAll('[role="option"]'));
        if (items.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            items[activeIndex]?.classList.remove('active');
            items[activeIndex]?.setAttribute('aria-selected', 'false');
            activeIndex = (activeIndex + 1) % items.length;
            items[activeIndex]?.classList.add('active');
            items[activeIndex]?.setAttribute('aria-selected', 'true');
            items[activeIndex]?.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            items[activeIndex]?.classList.remove('active');
            items[activeIndex]?.setAttribute('aria-selected', 'false');
            activeIndex = (activeIndex - 1 + items.length) % items.length;
            items[activeIndex]?.classList.add('active');
            items[activeIndex]?.setAttribute('aria-selected', 'true');
            items[activeIndex]?.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const chosen = items[activeIndex]?._searchItem;
            if (chosen) executeItem(chosen);
        }
    });

    headerInput?.addEventListener('focus', () => {
        if (Date.now() < suppressNextFocusOpenUntil) return;
        openPalette(headerInput.value);
    });
    headerInput?.addEventListener('input', () => {
        openPalette(headerInput.value);
    });
    mobileTrigger?.addEventListener('click', () => openPalette(''));

    document.getElementById('headerShortcutsHelpBtn')?.addEventListener('click', () => {
        shortcutsModal.show();
    });

    // Global Keyboard Shortcuts Engine
    document.addEventListener('keydown', async (e) => {
        const keyLower = (e.key || '').toLowerCase();

        // Cmd+K / Ctrl+K works anywhere
        if ((e.metaKey || e.ctrlKey) && keyLower === 'k') {
            e.preventDefault();
            openPalette('');
            return;
        }

        // Ignore single-key or Alt shortcuts when typing in form fields
        const typing = isTypingContext(e.target);

        if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
            if (e.key === '/') {
                e.preventDefault();
                openPalette('');
                return;
            }
            if (e.key === '?') {
                e.preventDefault();
                shortcutsModal.show();
                return;
            }
        }

        if (e.altKey && !e.ctrlKey && !e.metaKey && !typing) {
            if (keyLower === 's') {
                e.preventDefault();
                window.xivigToggleSidebar?.();
            } else if (keyLower === 'd') {
                e.preventDefault();
                document.getElementById('header-theme-toggle')?.click();
            } else if (keyLower === 'p') {
                e.preventDefault();
                window.xivigToggleCurrentFavorite?.();
            } else if (keyLower === 'h') {
                e.preventDefault();
                await navigateSafely('index.html', 'Dashboard');
            }
        }
    });

    if (openOnInit) {
        openPalette(headerInput?.value || '');
    }
}
