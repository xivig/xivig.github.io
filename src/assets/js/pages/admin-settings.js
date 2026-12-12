import Sortable from 'sortablejs';
import * as bootstrap from 'bootstrap';
import NotificationService from '../components/sweet-alert.js';
import { loadStaticJson } from '../core/static-data.js';
import { resolveCmsAsset } from '../core/cms-assets.js';
import {
    escapeHtml,
    sanitizeUrl,
    sanitizeCssClass,
    sanitizeHexColor,
    validateImageFile,
    validateSidebarConfig,
} from '../core/security.js';
import {
    NAV_STORAGE_KEYS,
    getAppStorageKey,
    getDemoRole,
    setDemoRole,
    getPermissionPolicy,
    setPermissionPolicy,
    clearRecentPages,
    flattenNavItems,
    normalizeRoutePath,
    parseSidebarDom,
} from '../core/navigation-state.js';

const SIDEBAR_STORAGE_KEY = 'xivig_sidebar_config_v2';
const SIDEBAR_CUSTOMIZED_KEY = 'xivig_sidebar_customized_v1';
const LEGACY_SIDEBAR_STORAGE_KEY = 'xivig_sidebar_config';
const MAX_IMPORT_BYTES = 512 * 1024;

function countTreeNodes(items) {
    if (!Array.isArray(items)) return 0;
    let count = 0;
    for (const item of items) {
        count += 1;
        if (Array.isArray(item.submenu)) {
            count += countTreeNodes(item.submenu);
        }
    }
    return count;
}

/**
 * Admin Settings Configuration Subsystem
 * Manages recursive unlimited-depth navigation builder, multi-level SortableJS drag-and-drop,
 * role permissions, route validation, branding, live shell preview, and validated JSON import/export.
 */
export const initAdminSettings = async () => {
    const sortableContainer = document.getElementById('sortable-sidebar');
    if (!sortableContainer) return;

    const scopedSidebarKey = getAppStorageKey(SIDEBAR_STORAGE_KEY);
    const scopedCustomizedKey = getAppStorageKey(SIDEBAR_CUSTOMIZED_KEY);

    const loadStoredSidebar = () => {
        if (localStorage.getItem(scopedCustomizedKey) !== '1') return null;
        const allowLegacy = scopedSidebarKey === SIDEBAR_STORAGE_KEY;
        const raw = localStorage.getItem(scopedSidebarKey) || (allowLegacy ? localStorage.getItem(LEGACY_SIDEBAR_STORAGE_KEY) : null);
        if (!raw) return null;
        try {
            const parsed = JSON.parse(raw);
            const validation = validateSidebarConfig(parsed);
            return validation.valid ? validation.items : null;
        } catch {
            return null;
        }
    };

    let sidebarData = loadStoredSidebar();
    let currentEditingSubmenu = [];
    let sortableInstance = null;
    const nestedSortables = [];
    const knownRoutes = new Set(['index.html', 'documentation/index.html', 'standalone-dashboards/index.html', '404.html']);
    let navFilterQuery = '';

    const populateRouteSuggestions = (items) => {
        flattenNavItems(items).forEach((entry) => {
            if (entry.path && !entry.path.startsWith('http')) {
                knownRoutes.add(normalizeRoutePath(entry.path));
            }
        });
        const datalist = document.getElementById('adminRouteSuggestions');
        if (datalist) {
            datalist.innerHTML = Array.from(knownRoutes)
                .sort()
                .map((route) => `<option value="${escapeHtml(route)}"></option>`)
                .join('');
        }
    };

    const destroyNestedSortables = () => {
        while (nestedSortables.length > 0) {
            const inst = nestedSortables.pop();
            try { inst.destroy(); } catch {}
        }
    };

    const bindNestedSortable = (container) => {
        if (!container) return;
        const inst = new Sortable(container, {
            handle: '.sub-drag-handle',
            animation: 150,
            ghostClass: 'sortable-ghost',
            draggable: '.nested-item',
        });
        nestedSortables.push(inst);
    };

    const createNestedSubmenuElement = (item = null, depth = 1) => {
        const hasSubmenu = Boolean(item?.hasSubmenu) || (Array.isArray(item?.submenu) && item.submenu.length > 0);
        const div = document.createElement('div');
        div.className = 'nested-item border-start border-2 border-primary ps-3 my-2.5';
        const childRoles = Array.isArray(item?.roles) ? item.roles.join(',') : '';

        div.innerHTML = `
            <div class="d-flex gap-2 mb-2 align-items-center">
                <span class="sub-drag-handle text-muted px-1" style="cursor: grab;" title="Drag sub-item to reorder"><i class="bi bi-grip-vertical" aria-hidden="true"></i></span>
                <input type="text" class="form-control form-control-sm rounded-3 sub-label" value="${escapeHtml(item?.label || '')}" placeholder="Label (Level ${depth})">
                <input type="text" class="form-control form-control-sm rounded-3 sub-path" value="${escapeHtml(item?.path || '')}" list="adminRouteSuggestions" placeholder="${hasSubmenu ? '#' : 'page.html'}">
                <input type="text" class="form-control form-control-sm rounded-3 sub-roles" style="max-width: 110px;" value="${escapeHtml(childRoles)}" placeholder="Roles (all)">
                <button type="button" class="btn btn-sm btn-outline-danger border-0 remove-sub" aria-label="Remove sub-item"><i class="bi bi-x-lg"></i></button>
            </div>
            <div class="form-check form-switch mb-2">
                <input class="form-check-input has-nested-submenu" type="checkbox" ${hasSubmenu ? 'checked' : ''}>
                <label class="form-check-label extra-small text-muted fw-semibold">Has Nested Child Group (Level ${depth + 1})</label>
            </div>
            <div class="nested-submenu-container ps-3 ${hasSubmenu ? '' : 'd-none'}"></div>
            <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 mt-1 add-nested-submenu-item extra-small fw-semibold ${hasSubmenu ? '' : 'd-none'}">
                <i class="bi bi-plus-lg me-1"></i> Add Level ${depth + 1} Child
            </button>
        `;

        const nestedContainer = div.querySelector('.nested-submenu-container');
        if (hasSubmenu && Array.isArray(item?.submenu)) {
            item.submenu.forEach((child) => {
                nestedContainer.appendChild(createNestedSubmenuElement(child, depth + 1));
            });
        }
        bindNestedSortable(nestedContainer);
        return div;
    };

    const renderNestedSubmenus = (container, items, depth = 1) => {
        container.innerHTML = '';
        items.forEach((item) => {
            container.appendChild(createNestedSubmenuElement(item, depth));
        });
        bindNestedSortable(container);
    };

    const renderSubmenuItems = () => {
        destroyNestedSortables();
        const topLevelContainer = document.getElementById('submenu-list');
        if (topLevelContainer) {
            renderNestedSubmenus(topLevelContainer, currentEditingSubmenu, 1);
        }
    };

    const renderLivePreview = () => {
        const preview = document.getElementById('sidebar-live-preview');
        if (!preview) return;

        let currentBranding = {};
        try {
            currentBranding = JSON.parse(localStorage.getItem(getAppStorageKey('xivig_branding'))) || {};
        } catch {
            currentBranding = {};
        }

        const rawLogo = localStorage.getItem(getAppStorageKey('xivig_logo'));
        const logoSrc = resolveCmsAsset(rawLogo, 'logo.png');
        const brandTitle = escapeHtml(String(currentBranding.title || 'XIVIG').slice(0, 40));
        const brandAccent = sanitizeHexColor(currentBranding.accent, '#4059E8');

        const items = Array.isArray(sidebarData) ? sidebarData : [];
        const totalNodes = countTreeNodes(items);

        const html = `
            <div class="admin-mini-shell shadow-sm" style="border-radius: 14px; overflow: hidden; border: 1px solid var(--card-border); background: var(--xv-canvas, #F6F8FC);">
                <div class="d-flex" style="height: 300px;">
                    <div class="d-flex flex-column flex-shrink-0" style="width: 58%; background: #0E0F14; color: #F3F4F6; border-right: 1px solid #252834;">
                        <div class="px-3 py-2.5 d-flex align-items-center justify-content-between" style="border-bottom: 1px solid rgba(255,255,255,0.07);">
                            <div class="d-flex align-items-center gap-2 min-width-0">
                                <img src="${escapeHtml(logoSrc)}" alt="${brandTitle} logo" style="width: 20px; height: 20px; object-fit: contain;">
                                <span class="fw-bold text-white text-truncate" style="font-size: 0.72rem;">${brandTitle}</span>
                            </div>
                            <span class="rounded-pill px-2 py-0.5 fw-bold" style="font-size: 0.56rem; background: rgba(255,255,255,0.08); color: #9CA3AF;">${items.length}</span>
                        </div>
                        <div class="admin-preview-nav p-2 flex-grow-1" style="overflow-y: auto;">
                            ${items.map((item, idx) => {
                                const subCount = Array.isArray(item.submenu) ? item.submenu.length : 0;
                                const isFirstActive = idx === 0;
                                return `
                                <div class="d-flex align-items-center gap-2 px-2.5 py-1.5 mb-1 rounded-3" style="font-size: 0.7rem; background: ${isFirstActive ? `${brandAccent}24` : 'rgba(255,255,255,0.03)'}; border: 1px solid ${isFirstActive ? `${brandAccent}4D` : 'transparent'};">
                                    <i class="${sanitizeCssClass(item.icon, 'bi bi-grid')}" style="color: ${brandAccent}; font-size: 0.78rem;" aria-hidden="true"></i>
                                    <span class="text-white text-truncate fw-${isFirstActive ? 'semibold' : 'normal'}">${escapeHtml(item.label)}</span>
                                    ${subCount > 0 ? `<span class="ms-auto rounded-pill px-1.5" style="font-size: 0.56rem; background: rgba(255,255,255,0.08); color: #9CA3AF;">${subCount}</span>` : ''}
                                </div>`;
                            }).join('')}
                        </div>
                        <div class="px-2.5 py-2 d-flex align-items-center justify-content-between" style="border-top: 1px solid rgba(255,255,255,0.07); font-size: 0.65rem; color: #9CA3AF;">
                            <span>${totalNodes} total nodes (${escapeHtml(getDemoRole().toUpperCase())})</span>
                            <i class="bi bi-shield-check text-success" aria-hidden="true"></i>
                        </div>
                    </div>
                    <div class="d-flex flex-column flex-grow-1 p-2.5 justify-content-between" style="background: var(--xv-canvas, #F6F8FC);">
                        <div class="d-flex align-items-center justify-content-between px-2 py-1 rounded-pill border" style="background: var(--xv-surface, #FFFFFF); border-color: var(--card-border) !important;">
                            <span class="text-muted" style="font-size: 0.58rem;"><i class="bi bi-search me-1" aria-hidden="true"></i>⌘K Search...</span>
                            <span class="rounded-circle" style="width: 14px; height: 14px; background: ${brandAccent};"></span>
                        </div>
                        <div class="p-2.5 rounded-3 border" style="background: var(--xv-surface, #FFFFFF); border-color: var(--card-border) !important;">
                            <div class="d-flex align-items-center justify-content-between mb-1.5">
                                <span class="fw-bold text-main" style="font-size: 0.65rem;">Active Hue</span>
                                <span class="badge rounded-pill" style="background: ${brandAccent}; color: #fff; font-size: 0.54rem;">Live</span>
                            </div>
                            <div class="progress rounded-pill" style="height: 5px; background: rgba(148,163,184,0.2);">
                                <div class="progress-bar rounded-pill" style="width: 72%; background: ${brandAccent};"></div>
                            </div>
                        </div>
                        <div class="p-2.5 rounded-3 border d-flex align-items-center justify-content-between" style="background: var(--xv-surface, #FFFFFF); border-color: var(--card-border) !important;">
                            <span class="text-muted fw-semibold" style="font-size: 0.6rem;">Role Guard</span>
                            <span class="rounded-pill px-2 py-0.5 text-white fw-bold text-uppercase" style="background: ${brandAccent}; font-size: 0.54rem;">${escapeHtml(getDemoRole())}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
        preview.innerHTML = html;
    };

    const saveData = (silent = false) => {
        localStorage.setItem(scopedSidebarKey, JSON.stringify(sidebarData));
        localStorage.setItem(scopedCustomizedKey, '1');
        localStorage.removeItem(LEGACY_SIDEBAR_STORAGE_KEY);
        window.dispatchEvent(new Event('sidebarUpdated'));
        if (!silent) {
            NotificationService.success('Config Saved', 'Navigation configuration applied locally in this browser.');
        }
    };

    const renderNestedPreviewSummary = (submenu, depth = 1) => {
        if (!Array.isArray(submenu) || submenu.length === 0) return '';
        return submenu
            .map((child) => {
                const nested = Array.isArray(child.submenu) && child.submenu.length > 0;
                const roleChip = Array.isArray(child.roles) && child.roles.length > 0
                    ? `<span class="badge bg-warning-subtle text-warning ms-1 extra-small">${escapeHtml(child.roles.join(', '))}</span>`
                    : '';
                return `
                    <div class="extra-small text-muted d-flex align-items-center gap-1.5 py-0.5" style="padding-inline-start: ${depth * 14}px;">
                        <i class="bi ${nested ? 'bi-folder2 text-primary' : 'bi-dot'}" aria-hidden="true"></i>
                        <span class="text-main">${escapeHtml(child.label)}</span>
                        ${!nested && child.path && child.path !== '#' ? `<span class="opacity-75 font-monospace">(${escapeHtml(child.path)})</span>` : ''}
                        ${roleChip}
                    </div>
                    ${nested ? renderNestedPreviewSummary(child.submenu, depth + 1) : ''}
                `;
            })
            .join('');
    };

    const renderItems = () => {
        sortableContainer.innerHTML = '';
        if (!sidebarData || sidebarData.length === 0) {
            sortableContainer.innerHTML = `
                <li class="list-group-item p-4 text-center border-0">
                    <p class="text-muted small mb-0">No navigation items configured. Click "Add Menu Item" to begin.</p>
                </li>
            `;
            renderLivePreview();
            return;
        }

        const query = navFilterQuery.trim().toLowerCase();

        sidebarData.forEach((item, index) => {
            if (query) {
                const hay = `${item.label} ${item.path} ${JSON.stringify(item.submenu || [])}`.toLowerCase();
                if (!hay.includes(query)) return;
            }

            const li = document.createElement('li');
            li.className = 'list-group-item p-3 border-bottom border-light border-opacity-10';
            li.dataset.id = String(item.id);
            const subCount = Array.isArray(item.submenu) ? item.submenu.length : 0;
            const roleBadges = Array.isArray(item.roles) && item.roles.length > 0
                ? `<span class="badge bg-warning-subtle text-warning ms-1 extra-small">${escapeHtml(item.roles.join(', ').toUpperCase())}</span>`
                : '';
            const normalizedPath = item.path && item.path !== '#' && !item.path.startsWith('http') ? normalizeRoutePath(item.path) : '';
            const routeWarning = normalizedPath && !knownRoutes.has(normalizedPath)
                ? '<span class="badge bg-danger-subtle text-danger ms-1 extra-small" title="Custom path will route to smart 404 page if missing">Unregistered Path</span>'
                : '';

            li.innerHTML = `
                <div class="d-flex align-items-center justify-content-between gap-2">
                    <div class="d-flex align-items-center gap-3 min-width-0">
                        <div class="handle text-muted" style="cursor: grab;" title="Drag to reorder">
                            <i class="bi bi-grip-vertical fs-5" aria-hidden="true"></i>
                        </div>
                        <div class="icon-box bg-primary-subtle text-primary p-2 rounded-3 d-flex align-items-center justify-content-center flex-shrink-0" style="width: 36px; height: 36px;">
                            <i class="${sanitizeCssClass(item.icon, 'bi bi-grid')}" aria-hidden="true"></i>
                        </div>
                        <div class="min-width-0">
                            <div class="d-flex align-items-center flex-wrap gap-1">
                                <h6 class="mb-0 fw-bold text-main small">${escapeHtml(item.label)}</h6>
                                ${roleBadges}
                                ${routeWarning}
                            </div>
                            <small class="text-muted">${escapeHtml(item.path)} ${item.hasSubmenu ? `<span class="badge bg-secondary-subtle text-muted ms-1">${subCount} nested</span>` : ''}</small>
                        </div>
                    </div>
                    <div class="d-flex gap-2 flex-shrink-0">
                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-circle edit-item" data-index="${index}" title="Edit Item & Nested Children" aria-label="Edit ${escapeHtml(item.label)}" style="width: 32px; height: 32px; padding: 0;">
                            <i class="bi bi-pencil" aria-hidden="true"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-outline-danger rounded-circle delete-item" data-index="${index}" title="Delete Item" aria-label="Delete ${escapeHtml(item.label)}" style="width: 32px; height: 32px; padding: 0;">
                            <i class="bi bi-trash" aria-hidden="true"></i>
                        </button>
                    </div>
                </div>
                ${subCount > 0 ? `<div class="mt-2 pt-2 border-top border-opacity-10">${renderNestedPreviewSummary(item.submenu)}</div>` : ''}
            `;
            sortableContainer.appendChild(li);
        });

        if (sortableInstance) {
            sortableInstance.destroy();
        }
        sortableInstance = new Sortable(sortableContainer, {
            handle: '.handle',
            animation: 150,
            ghostClass: 'sortable-ghost',
            chosenClass: 'sortable-chosen',
            onEnd: function (evt) {
                if (query) return;
                const movedItem = sidebarData.splice(evt.oldIndex, 1)[0];
                sidebarData.splice(evt.newIndex, 0, movedItem);
                saveData(true);
                renderLivePreview();
            },
        });

        renderLivePreview();
    };

    // Load default candidate routes + stored sidebar data from HTML DOM
    const domTree = parseSidebarDom(document.getElementById('accordion-menu'));
    if (domTree.length > 0) {
        const validation = validateSidebarConfig(domTree);
        if (validation.valid) {
            populateRouteSuggestions(validation.items);
            if (!sidebarData || !Array.isArray(sidebarData) || sidebarData.length === 0) {
                sidebarData = validation.items;
            }
        }
    }

    if (!sidebarData || !Array.isArray(sidebarData) || sidebarData.length === 0) {
        sidebarData = [
            { id: 1, label: 'Dashboard', icon: 'bi bi-grid', path: 'index.html', hasSubmenu: false, submenu: null },
            { id: 2, label: 'Analytics', icon: 'bi bi-bar-chart', path: 'overview.html', hasSubmenu: false, submenu: null },
            { id: 3, label: 'System Metrics', icon: 'bi bi-cpu', path: 'system-metrics.html', hasSubmenu: false, submenu: null },
            { id: 4, label: 'Help & Support', icon: 'bi bi-question-circle', path: 'help-support.html', hasSubmenu: false, submenu: null },
            { id: 5, label: 'Profile', icon: 'bi bi-person', path: 'profile.html', hasSubmenu: false, submenu: null },
        ];
        localStorage.setItem(SIDEBAR_STORAGE_KEY, JSON.stringify(sidebarData));
    }
    populateRouteSuggestions(sidebarData);

    // Enrich route autocomplete & validation with complete built manifest
    const manifest = await loadStaticJson('routes-manifest.json', ['./data/routes-manifest.json', '/data/routes-manifest.json']);
    if (Array.isArray(manifest)) {
        manifest.forEach((r) => knownRoutes.add(normalizeRoutePath(r)));
        populateRouteSuggestions([]);
    }

    renderItems();

    document.getElementById('adminNavFilterInput')?.addEventListener('input', (e) => {
        navFilterQuery = e.target.value || '';
        renderItems();
    });

    // Shell Behavior & Permission Subsystem Controls
    const demoRoleSelect = document.getElementById('shellDemoRoleSelect');
    const permPolicySelect = document.getElementById('shellPermissionPolicySelect');
    const unsavedSwitch = document.getElementById('toggleUnsavedGuard');

    if (demoRoleSelect) {
        demoRoleSelect.value = getDemoRole();
        demoRoleSelect.addEventListener('change', () => {
            setDemoRole(demoRoleSelect.value);
            renderLivePreview();
            window.dispatchEvent(new Event('sidebarUpdated'));
            NotificationService.info('Demo Role Updated', `Active simulation role is now "${demoRoleSelect.value.toUpperCase()}".`);
        });
    }
    if (permPolicySelect) {
        permPolicySelect.value = getPermissionPolicy();
        permPolicySelect.addEventListener('change', () => {
            setPermissionPolicy(permPolicySelect.value);
            window.dispatchEvent(new Event('sidebarUpdated'));
        });
    }
    if (unsavedSwitch) {
        unsavedSwitch.checked = window.xivigUnsavedChanges ? window.xivigUnsavedChanges.isEnabled() : true;
        unsavedSwitch.addEventListener('change', () => {
            window.xivigUnsavedChanges?.setEnabled(unsavedSwitch.checked);
        });
    }

    document.getElementById('clearNavHistoryBtn')?.addEventListener('click', () => {
        clearRecentPages();
        NotificationService.success('History Cleared', 'Recently visited sidebar links were cleared.');
    });

    document.getElementById('clearGroupStatesBtn')?.addEventListener('click', () => {
        localStorage.removeItem(getAppStorageKey(NAV_STORAGE_KEYS.GROUPS));
        window.dispatchEvent(new Event('sidebarUpdated'));
        NotificationService.success('Groups Reset', 'Collapsed navigation states reverted to defaults.');
    });

    // Branding Initial Population
    let savedBranding = {};
    try {
        savedBranding = JSON.parse(localStorage.getItem(getAppStorageKey('xivig_branding'))) || {};
    } catch {
        savedBranding = {};
    }
    const titleInput = document.getElementById('sidebar-title-input');
    const accentInput = document.getElementById('accent-color');
    const accentHex = document.getElementById('accent-color-hex');
    const previewLogo = document.getElementById('preview-logo');
    const savedLogo = localStorage.getItem(getAppStorageKey('xivig_logo'));

    if (titleInput && typeof savedBranding.title === 'string') titleInput.value = savedBranding.title;
    if (accentInput && savedBranding.accent) {
        const safeAccent = sanitizeHexColor(savedBranding.accent, '#4059E8');
        accentInput.value = safeAccent;
        if (accentHex) accentHex.value = safeAccent;
    }
    if (previewLogo && savedLogo) {
        previewLogo.src = resolveCmsAsset(savedLogo, 'logo.png');
    }

    accentInput?.addEventListener('input', (e) => {
        if (accentHex) accentHex.value = e.target.value;
    });

    document.querySelectorAll('.swatch-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const color = sanitizeHexColor(btn.getAttribute('data-color'), '#4059E8');
            if (accentInput) accentInput.value = color;
            if (accentHex) accentHex.value = color;
        });
    });

    const logoUpload = document.getElementById('logo-upload');
    logoUpload?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const check = validateImageFile(file, { maxSizeBytes: 2 * 1024 * 1024 });
        if (!check.valid) {
            NotificationService.error('Invalid Image', check.error);
            e.target.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (re) => {
            const safeDataUrl = sanitizeUrl(String(re.target?.result || ''), {
                fallback: '',
                allowExternal: false,
                allowDataImage: true,
                allowHash: false,
            });
            if (!safeDataUrl) {
                NotificationService.error('Invalid Image', 'Uploaded image could not be verified.');
                return;
            }
            if (previewLogo) previewLogo.src = safeDataUrl;
            localStorage.setItem(getAppStorageKey('xivig_logo'), safeDataUrl);
            renderLivePreview();
            window.dispatchEvent(new Event('brandingUpdated'));
            NotificationService.success('Logo Updated', 'Brand visual identity refreshed in local storage.');
        };
        reader.readAsDataURL(file);
    });

    // Menu Editor Modal
    const menuForm = document.getElementById('menu-item-form');
    const modal = document.getElementById('addMenuModal');
    const bsModal = modal ? new bootstrap.Modal(modal) : null;
    const itemHasDropdown = document.getElementById('item-has-dropdown');
    const itemPathInput = document.getElementById('item-path');
    const pathValidationEl = document.getElementById('item-path-validation');

    const updatePathValidationHint = () => {
        if (!itemPathInput || !pathValidationEl) return;
        if (itemHasDropdown?.checked) {
            pathValidationEl.textContent = 'Group parent uses "#" to expand child navigation items.';
            pathValidationEl.className = 'extra-small mt-1 text-muted';
            return;
        }
        const val = itemPathInput.value.trim();
        if (!val) {
            pathValidationEl.textContent = '';
            return;
        }
        if (val.startsWith('http://') || val.startsWith('https://')) {
            pathValidationEl.textContent = 'Valid external URL';
            pathValidationEl.className = 'extra-small mt-1 text-info';
        } else if (knownRoutes.has(normalizeRoutePath(val))) {
            pathValidationEl.textContent = 'Verified workspace route';
            pathValidationEl.className = 'extra-small mt-1 text-success';
        } else {
            pathValidationEl.textContent = 'Route not in built manifest (404 recovery will assist if visited)';
            pathValidationEl.className = 'extra-small mt-1 text-warning';
        }
    };

    itemPathInput?.addEventListener('input', updatePathValidationHint);
    itemHasDropdown?.addEventListener('change', (e) => {
        document.getElementById('submenu-container')?.classList.toggle('d-none', !e.target.checked);
        updatePathValidationHint();
    });

    const itemIconInput = document.getElementById('item-icon');
    const iconPreview = document.getElementById('icon-preview');
    itemIconInput?.addEventListener('input', (e) => {
        if (iconPreview) {
            iconPreview.className = `${sanitizeCssClass(e.target.value, 'bi bi-star')} text-primary`;
        }
    });

    const buildNestedSubmenuData = (container) => {
        const items = [];
        const itemElements = container.querySelectorAll(':scope > .nested-item');

        itemElements.forEach((el) => {
            const label = el.querySelector('.sub-label')?.value?.trim().slice(0, 64) || '';
            const rawPath = el.querySelector('.sub-path')?.value?.trim() || '';
            const hasNested = Boolean(el.querySelector('.has-nested-submenu')?.checked);
            const nestedContainer = el.querySelector('.nested-submenu-container');
            const rawRoles = el.querySelector('.sub-roles')?.value || '';
            const parsedRoles = rawRoles
                .split(',')
                .map((r) => r.trim().toLowerCase())
                .filter((r) => ['admin', 'editor', 'viewer', 'guest'].includes(r));

            if (label && (rawPath || hasNested)) {
                const newItemData = {
                    label,
                    path: hasNested ? '#' : sanitizeUrl(rawPath, { fallback: '#', allowExternal: true, allowHash: true }),
                };
                if (parsedRoles.length > 0) {
                    newItemData.roles = parsedRoles;
                }
                if (hasNested && nestedContainer) {
                    const children = buildNestedSubmenuData(nestedContainer);
                    newItemData.hasSubmenu = children.length > 0;
                    newItemData.submenu = children.length > 0 ? children : null;
                } else {
                    newItemData.hasSubmenu = false;
                    newItemData.submenu = null;
                }
                items.push(newItemData);
            }
        });
        return items;
    };

    menuForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const editIndex = parseInt(document.getElementById('edit-index').value, 10);
        const label = document.getElementById('item-label').value.trim().slice(0, 64);
        const icon = sanitizeCssClass(document.getElementById('item-icon').value, 'bi bi-grid');
        const hasSubmenu = document.getElementById('item-has-dropdown').checked;
        const path = hasSubmenu
            ? '#'
            : sanitizeUrl(document.getElementById('item-path').value, { fallback: '#', allowExternal: true, allowHash: true });
        const selectedRoles = Array.from(document.querySelectorAll('.item-role-check:checked')).map((c) => c.value);

        if (!label) {
            NotificationService.error('Validation Error', 'Menu label is required.');
            return;
        }

        const newItem = {
            id: editIndex === -1 ? Date.now() : sidebarData[editIndex].id,
            label,
            icon,
            path,
            hasSubmenu,
            submenu: null,
        };
        if (selectedRoles.length > 0) {
            newItem.roles = selectedRoles;
        }

        if (hasSubmenu) {
            const topLevelContainer = document.getElementById('submenu-list');
            newItem.submenu = buildNestedSubmenuData(topLevelContainer);
            newItem.hasSubmenu = newItem.submenu.length > 0;
        }

        if (editIndex === -1) {
            sidebarData.push(newItem);
        } else {
            sidebarData[editIndex] = newItem;
        }

        saveData();
        renderItems();
        bsModal?.hide();
    });

    const getElementDepth = (el) => {
        let depth = 1;
        let p = el.parentElement;
        while (p && p.id !== 'submenu-list') {
            if (p.classList.contains('nested-submenu-container')) depth += 1;
            p = p.parentElement;
        }
        return depth;
    };

    document.getElementById('submenu-list')?.addEventListener('click', (e) => {
        if (e.target.closest('.remove-sub')) {
            e.target.closest('.nested-item')?.remove();
            return;
        }

        if (e.target.closest('.add-nested-submenu-item')) {
            const parentNested = e.target.closest('.nested-item');
            const container = parentNested?.querySelector('.nested-submenu-container');
            if (container) {
                const depth = getElementDepth(parentNested) + 1;
                container.appendChild(createNestedSubmenuElement(null, depth));
            }
        }
    });

    document.getElementById('submenu-list')?.addEventListener('change', (e) => {
        if (e.target.classList.contains('has-nested-submenu')) {
            const container = e.target.closest('.nested-item');
            if (container) {
                container.querySelector('.nested-submenu-container')?.classList.toggle('d-none', !e.target.checked);
                container.querySelector('.add-nested-submenu-item')?.classList.toggle('d-none', !e.target.checked);
            }
        }
    });

    document.getElementById('add-submenu-item')?.addEventListener('click', () => {
        const topLevelContainer = document.getElementById('submenu-list');
        if (topLevelContainer) {
            topLevelContainer.appendChild(createNestedSubmenuElement(null, 1));
            bindNestedSortable(topLevelContainer);
        }
    });

    sortableContainer.addEventListener('click', (e) => {
        const delBtn = e.target.closest('.delete-item');
        const editBtn = e.target.closest('.edit-item');

        if (delBtn) {
            const index = parseInt(delBtn.dataset.index, 10);
            NotificationService.confirm('Delete Item?', `Are you sure you want to remove "${sidebarData[index].label}"?`)
                .then((res) => {
                    if (res.isConfirmed) {
                        sidebarData.splice(index, 1);
                        saveData();
                        renderItems();
                    }
                });
        }

        if (editBtn) {
            const index = parseInt(editBtn.dataset.index, 10);
            const item = sidebarData[index];
            document.getElementById('edit-index').value = String(index);
            document.getElementById('item-label').value = item.label;
            document.getElementById('item-icon').value = item.icon;
            document.getElementById('item-path').value = item.path;
            document.getElementById('item-has-dropdown').checked = Boolean(item.hasSubmenu);

            const itemRoles = new Set(Array.isArray(item.roles) ? item.roles : []);
            document.querySelectorAll('.item-role-check').forEach((chk) => {
                chk.checked = itemRoles.has(chk.value);
            });

            if (iconPreview) {
                iconPreview.className = `${sanitizeCssClass(item.icon, 'bi bi-star')} text-primary`;
            }

            currentEditingSubmenu = item.submenu ? [...item.submenu] : [];
            document.getElementById('submenu-container').classList.toggle('d-none', !item.hasSubmenu);
            renderSubmenuItems();
            updatePathValidationHint();

            document.getElementById('menuModalLabel').innerText = 'Edit Menu Item';
            bsModal?.show();
        }
    });

    document.querySelector('[data-bs-target="#addMenuModal"]')?.addEventListener('click', () => {
        document.getElementById('edit-index').value = '-1';
        menuForm?.reset();
        document.querySelectorAll('.item-role-check').forEach((chk) => { chk.checked = false; });
        currentEditingSubmenu = [];
        document.getElementById('submenu-container')?.classList.add('d-none');
        document.getElementById('menuModalLabel').innerText = 'Add Menu Item';
        updatePathValidationHint();
    });

    // Branding Form submit
    const brandingForm = document.getElementById('branding-form');
    brandingForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = (document.getElementById('sidebar-title-input')?.value || 'XIVIG').trim().slice(0, 40);
        const accent = sanitizeHexColor(document.getElementById('accent-color')?.value, '#4059E8');
        localStorage.setItem(getAppStorageKey('xivig_branding'), JSON.stringify({ title, accent }));

        window.xivigUnsavedChanges?.clearDirty('branding-form');
        window.dispatchEvent(new Event('brandingUpdated'));
        renderLivePreview();
        NotificationService.success('Branding Updated', 'Look and feel synchronized in local browser storage.');
    });

    // Export full shell configuration bundle
    document.getElementById('export-config')?.addEventListener('click', () => {
        let brandingObj = {};
        try {
            brandingObj = JSON.parse(localStorage.getItem(getAppStorageKey('xivig_branding'))) || {};
        } catch {
            brandingObj = {};
        }
        const payload = JSON.stringify({
            schemaVersion: 2,
            sidebar: sidebarData,
            branding: brandingObj,
            logo: localStorage.getItem(getAppStorageKey('xivig_logo')),
            shellPolicy: {
                demoRole: getDemoRole(),
                permissionPolicy: getPermissionPolicy(),
                unsavedGuard: window.xivigUnsavedChanges ? window.xivigUnsavedChanges.isEnabled() : true,
            },
        }, null, 2);

        const blob = new Blob([payload], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute('href', url);
        downloadAnchorNode.setAttribute('download', 'xivig_shell_config.json');
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
        URL.revokeObjectURL(url);
    });

    // Validated Import Action
    const importTrigger = document.getElementById('import-trigger');
    const importInput = document.getElementById('import-config');

    importTrigger?.addEventListener('click', () => importInput?.click());
    importInput?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > MAX_IMPORT_BYTES) {
            NotificationService.error('Import Rejected', 'Configuration file exceeds the 512 KB size limit.');
            e.target.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (re) => {
            try {
                const config = JSON.parse(String(re.target?.result || ''));
                const candidateSidebar = Array.isArray(config) ? config : config?.sidebar;
                const validation = validateSidebarConfig(candidateSidebar);

                if (!validation.valid) {
                    throw new Error(validation.error || 'Invalid configuration schema');
                }

                if (!Array.isArray(config) && config.branding && typeof config.branding === 'object') {
                    const safeBranding = {
                        title: String(config.branding.title || 'XIVIG').trim().slice(0, 40),
                        accent: sanitizeHexColor(config.branding.accent, '#4059E8'),
                    };
                    localStorage.setItem(getAppStorageKey('xivig_branding'), JSON.stringify(safeBranding));
                    if (titleInput) titleInput.value = safeBranding.title;
                    if (accentInput) accentInput.value = safeBranding.accent;
                    if (accentHex) accentHex.value = safeBranding.accent;
                }

                if (!Array.isArray(config) && typeof config.logo === 'string') {
                    const safeLogo = sanitizeUrl(config.logo, {
                        fallback: '',
                        allowExternal: false,
                        allowDataImage: true,
                        allowHash: false,
                    });
                    if (safeLogo) {
                        localStorage.setItem(getAppStorageKey('xivig_logo'), safeLogo);
                        if (previewLogo) previewLogo.src = safeLogo;
                    }
                }

                if (!Array.isArray(config) && config.shellPolicy && typeof config.shellPolicy === 'object') {
                    if (config.shellPolicy.demoRole) setDemoRole(config.shellPolicy.demoRole);
                    if (config.shellPolicy.permissionPolicy) setPermissionPolicy(config.shellPolicy.permissionPolicy);
                    if (typeof config.shellPolicy.unsavedGuard === 'boolean') {
                        window.xivigUnsavedChanges?.setEnabled(config.shellPolicy.unsavedGuard);
                    }
                    if (demoRoleSelect) demoRoleSelect.value = getDemoRole();
                    if (permPolicySelect) permPolicySelect.value = getPermissionPolicy();
                    if (unsavedSwitch && window.xivigUnsavedChanges) unsavedSwitch.checked = window.xivigUnsavedChanges.isEnabled();
                }

                sidebarData = validation.items;
                localStorage.setItem(scopedSidebarKey, JSON.stringify(sidebarData));
                localStorage.setItem(scopedCustomizedKey, '1');
                localStorage.removeItem(LEGACY_SIDEBAR_STORAGE_KEY);
                renderItems();
                window.dispatchEvent(new Event('sidebarUpdated'));
                window.dispatchEvent(new Event('brandingUpdated'));
                NotificationService.success('Import Success', 'Validated shell & navigation configuration restored.');
            } catch (err) {
                console.error('Import Error:', err);
                NotificationService.error('Import Failed', err.message || 'Invalid JSON configuration file.');
            } finally {
                e.target.value = '';
            }
        };
        reader.readAsText(file);
    });

    // Reset All
    const resetTrigger = document.getElementById('admin-reset-settings') || document.getElementById('reset-settings');
    resetTrigger?.addEventListener('click', () => {
        NotificationService.confirm('Factory Reset?', 'Revert sidebar, permissions, history, and branding settings to defaults?')
            .then((res) => {
                if (res.isConfirmed) {
                    localStorage.removeItem(scopedSidebarKey);
                    localStorage.removeItem(scopedCustomizedKey);
                    localStorage.removeItem(SIDEBAR_STORAGE_KEY);
                    localStorage.removeItem(LEGACY_SIDEBAR_STORAGE_KEY);
                    localStorage.removeItem(getAppStorageKey('xivig_branding'));
                    localStorage.removeItem(getAppStorageKey('xivig_logo'));
                    localStorage.removeItem(getAppStorageKey(NAV_STORAGE_KEYS.ROLE));
                    localStorage.removeItem(getAppStorageKey(NAV_STORAGE_KEYS.PERMISSION_POLICY));
                    localStorage.removeItem(getAppStorageKey(NAV_STORAGE_KEYS.GROUPS));
                    localStorage.removeItem(getAppStorageKey(NAV_STORAGE_KEYS.RECENT));
                    localStorage.removeItem(getAppStorageKey(NAV_STORAGE_KEYS.FAVORITES));
                    localStorage.removeItem(getAppStorageKey(NAV_STORAGE_KEYS.UNSAVED_GUARD));
                    window.xivigUnsavedChanges?.clearAll();
                    window.location.reload();
                }
            });
    });
};
