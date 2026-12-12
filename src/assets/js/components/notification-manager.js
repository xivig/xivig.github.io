/**
 * XIVIG Notification Center & Selection Controller
 * Handles filtering, search, unread state, bulk triage, live toast simulation, and channel toggles.
 */
import { escapeHtml, sanitizeCssClass } from '../core/security.js';
import { announce } from '../core/accessibility.js';
import { showToast } from './ui-kit.js';

const STORAGE_KEY = 'xivig_notifications_center_v1';
const PREFS_KEY = 'xivig_notification_prefs_v1';

const DEFAULT_NOTIFICATIONS = [
    {
        id: 'notif-1',
        title: 'Security policy & RBAC matrix synchronized',
        message: 'Two-factor enforcement verified for workspace Admin and Editor demo roles.',
        category: 'Security',
        severity: 'danger',
        icon: 'bi-shield-exclamation',
        time: '5 min ago',
        unread: true,
    },
    {
        id: 'notif-2',
        title: 'Production build v1.0.1 passed quality gate',
        message: '677 compiled HTML views validated with 0 broken internal links or missing assets.',
        category: 'Deployments',
        severity: 'success',
        icon: 'bi-rocket-takeoff',
        time: '14 min ago',
        unread: true,
    },
    {
        id: 'notif-3',
        title: 'Unified Design System tokens published',
        message: 'Inter typography, Indigo brand palette, and 25 component specs are active across studio.',
        category: 'Deployments',
        severity: 'primary',
        icon: 'bi-palette2',
        time: '38 min ago',
        unread: true,
    },
    {
        id: 'notif-4',
        title: 'TLS certificate auto-renewal scheduled',
        message: 'Edge gateway certificates across eu-west-1 and us-east-1 remain valid for 82 days.',
        category: 'Security',
        severity: 'warning',
        icon: 'bi-key',
        time: '2 hours ago',
        unread: false,
    },
    {
        id: 'notif-5',
        title: 'Monthly compute invoice statement ready',
        message: 'Sample billing ledger #INV-2026-12 has been archived to local exports.',
        category: 'Billing',
        severity: 'info',
        icon: 'bi-receipt',
        time: 'Yesterday',
        unread: false,
    },
    {
        id: 'notif-6',
        title: 'Edge cache hit ratio at 99.1%',
        message: 'AVIF & WebP image derivatives reduced static payload delivery by 34%.',
        category: 'Deployments',
        severity: 'success',
        icon: 'bi-speedometer2',
        time: '2 days ago',
        unread: false,
    },
];

function loadNotifications() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch {
        // Use default sample items
    }
    return DEFAULT_NOTIFICATIONS.map((n) => ({ ...n }));
}

function saveNotifications(list) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
        // Ignore storage limits
    }
}

export const initNotificationSelect = () => {
    const selectAllEl = document.querySelector('#select-all-notifications');
    const container = document.querySelector('.notification-list');
    if (!selectAllEl || !container || container.id === 'notificationsStreamList') return;

    selectAllEl.addEventListener('change', (e) => {
        const isChecked = e.target.checked;
        container.querySelectorAll('.notification-item .form-check-input').forEach((cb) => {
            cb.checked = isChecked;
            cb.closest('.notification-item')?.classList.toggle('is-selected', isChecked);
        });
    });

    container.addEventListener('change', (e) => {
        if (!e.target.classList.contains('form-check-input')) return;
        e.target.closest('.notification-item')?.classList.toggle('is-selected', e.target.checked);
        const inputs = Array.from(container.querySelectorAll('.notification-item .form-check-input'));
        const allChecked = inputs.length > 0 && inputs.every((cb) => cb.checked);
        const someChecked = inputs.some((cb) => cb.checked);
        selectAllEl.checked = allChecked;
        selectAllEl.indeterminate = someChecked && !allChecked;
    });
};

export const initNotificationCenter = () => {
    const root = document.getElementById('notificationsCenterRoot');
    if (!root || root.dataset.mounted === '1') return;
    root.dataset.mounted = '1';

    let items = loadNotifications();
    let activeFilter = 'all';
    let searchTerm = '';
    const selectedIds = new Set();

    const listEl = document.getElementById('notificationsStreamList');
    const selectAllEl = document.getElementById('select-all-notifications');
    const bulkBar = document.getElementById('notifBulkActionsBar');
    const selectedBadge = document.getElementById('notifSelectedBadge');
    const searchInput = document.getElementById('notifSearchInput');
    const filterTabs = document.getElementById('notifFilterTabs');

    const getVisibleItems = () => {
        const q = searchTerm.trim().toLowerCase();
        return items.filter((n) => {
            if (activeFilter === 'unread' && !n.unread) return false;
            if (activeFilter !== 'all' && activeFilter !== 'unread' && n.category !== activeFilter) return false;
            if (q && !`${n.title} ${n.message} ${n.category}`.toLowerCase().includes(q)) return false;
            return true;
        });
    };

    const syncStats = () => {
        const unread = items.filter((n) => n.unread).length;
        const critical = items.filter((n) => n.severity === 'danger' || n.category === 'Security').length;
        const elTotal = document.getElementById('notifStatTotal');
        const elUnread = document.getElementById('notifStatUnread');
        const elCrit = document.getElementById('notifStatCritical');
        if (elTotal) elTotal.textContent = String(items.length);
        if (elUnread) elUnread.textContent = String(unread);
        if (elCrit) elCrit.textContent = String(critical);

        const visible = getVisibleItems();
        const visibleSelected = visible.filter((n) => selectedIds.has(n.id)).length;
        if (bulkBar) bulkBar.classList.toggle('d-none', visibleSelected === 0);
        if (selectedBadge) selectedBadge.textContent = `${visibleSelected} selected`;
        if (selectAllEl) {
            selectAllEl.checked = visible.length > 0 && visibleSelected === visible.length;
            selectAllEl.indeterminate = visibleSelected > 0 && visibleSelected < visible.length;
        }
    };

    const renderList = () => {
        if (!listEl) return;
        const visible = getVisibleItems();
        syncStats();

        if (!visible.length) {
            listEl.innerHTML = `
                <div class="xv-empty-state border-0 rounded-0 py-5">
                    <div class="xv-empty-state__icon bg-primary-subtle text-primary mx-auto">
                        <i class="bi bi-bell-slash" aria-hidden="true"></i>
                    </div>
                    <h3 class="h6 fw-bold text-main mb-1">No matching notifications</h3>
                    <p class="small text-muted mb-3">All caught up! Clear filters or simulate a sample system event.</p>
                    <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3" id="notifClearFilterBtn">Clear Filters</button>
                </div>
            `;
            document.getElementById('notifClearFilterBtn')?.addEventListener('click', () => {
                activeFilter = 'all';
                searchTerm = '';
                if (searchInput) searchInput.value = '';
                filterTabs?.querySelectorAll('[data-notif-filter]').forEach((b) => {
                    const isAll = b.getAttribute('data-notif-filter') === 'all';
                    b.classList.toggle('active', isAll);
                    b.classList.toggle('btn-primary', isAll);
                    b.classList.toggle('btn-outline-secondary', !isAll);
                });
                renderList();
            });
            return;
        }

        const badgeClassMap = {
            danger: 'bg-danger-subtle text-danger',
            success: 'bg-success-subtle text-success',
            warning: 'bg-warning-subtle text-warning',
            info: 'bg-info-subtle text-info',
            primary: 'bg-primary-subtle text-primary',
        };

        listEl.innerHTML = visible
            .map((n) => {
                const isSelected = selectedIds.has(n.id);
                const sevClass = badgeClassMap[n.severity] || badgeClassMap.primary;
                const safeIcon = sanitizeCssClass(n.icon, 'bi-bell');
                return `
                    <article class="notification-item ${n.unread ? 'is-unread' : ''} ${isSelected ? 'is-selected' : ''}" data-notif-id="${escapeHtml(n.id)}">
                        <div class="form-check mb-0 me-3 flex-shrink-0">
                            <input class="form-check-input notif-row-check" type="checkbox" data-notif-id="${escapeHtml(n.id)}" ${isSelected ? 'checked' : ''} aria-label="Select notification: ${escapeHtml(n.title)}">
                        </div>
                        <div class="xv-avatar xv-avatar--md ${sevClass} me-3 flex-shrink-0" aria-hidden="true">
                            <i class="bi ${safeIcon}"></i>
                        </div>
                        <div class="notification-content flex-grow-1 min-w-0">
                            <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                                ${n.unread ? '<span class="notif-unread-dot" title="Unread" aria-label="Unread"></span>' : ''}
                                <h3 class="h6 fw-bold text-main mb-0 text-truncate">${escapeHtml(n.title)}</h3>
                                <span class="badge rounded-pill ${sevClass} extra-small fw-semibold">${escapeHtml(n.category)}</span>
                            </div>
                            <p class="small text-muted mb-1">${escapeHtml(n.message)}</p>
                            <div class="notification-time extra-small text-muted fw-semibold">${escapeHtml(n.time)}</div>
                        </div>
                        <div class="action-buttons ms-md-3 d-flex align-items-center gap-1 flex-shrink-0">
                            <button type="button" class="btn btn-sm btn-ghost notif-toggle-read-btn" data-notif-id="${escapeHtml(n.id)}" aria-label="${n.unread ? 'Mark as read' : 'Mark as unread'}" title="${n.unread ? 'Mark as read' : 'Mark as unread'}">
                                <i class="bi ${n.unread ? 'bi-envelope-open' : 'bi-envelope'}" aria-hidden="true"></i>
                            </button>
                            <button type="button" class="btn btn-sm btn-ghost text-danger notif-delete-btn" data-notif-id="${escapeHtml(n.id)}" aria-label="Dismiss notification" title="Dismiss">
                                <i class="bi bi-trash" aria-hidden="true"></i>
                            </button>
                        </div>
                    </article>
                `;
            })
            .join('');
    };

    filterTabs?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-notif-filter]');
        if (!btn) return;
        activeFilter = btn.getAttribute('data-notif-filter') || 'all';
        filterTabs.querySelectorAll('[data-notif-filter]').forEach((b) => {
            const active = b === btn;
            b.classList.toggle('active', active);
            b.classList.toggle('btn-primary', active);
            b.classList.toggle('btn-outline-secondary', !active);
        });
        renderList();
    });

    searchInput?.addEventListener('input', (e) => {
        searchTerm = e.target.value || '';
        renderList();
    });

    selectAllEl?.addEventListener('change', (e) => {
        const checked = e.target.checked;
        getVisibleItems().forEach((n) => {
            if (checked) selectedIds.add(n.id);
            else selectedIds.delete(n.id);
        });
        renderList();
    });

    listEl?.addEventListener('change', (e) => {
        const chk = e.target.closest('.notif-row-check');
        if (!chk) return;
        const id = chk.getAttribute('data-notif-id');
        if (chk.checked) selectedIds.add(id);
        else selectedIds.delete(id);
        chk.closest('.notification-item')?.classList.toggle('is-selected', chk.checked);
        syncStats();
    });

    listEl?.addEventListener('click', (e) => {
        const toggleBtn = e.target.closest('.notif-toggle-read-btn');
        if (toggleBtn) {
            const id = toggleBtn.getAttribute('data-notif-id');
            const target = items.find((n) => n.id === id);
            if (target) {
                target.unread = !target.unread;
                saveNotifications(items);
                renderList();
                announce(target.unread ? 'Marked notification unread.' : 'Marked notification as read.');
            }
            return;
        }

        const delBtn = e.target.closest('.notif-delete-btn');
        if (delBtn) {
            const id = delBtn.getAttribute('data-notif-id');
            items = items.filter((n) => n.id !== id);
            selectedIds.delete(id);
            saveNotifications(items);
            renderList();
            announce('Notification dismissed.');
        }
    });

    document.getElementById('notifBulkMarkReadBtn')?.addEventListener('click', () => {
        items.forEach((n) => {
            if (selectedIds.has(n.id)) n.unread = false;
        });
        selectedIds.clear();
        saveNotifications(items);
        renderList();
        showToast('Selected alerts marked as read.', { variant: 'success', title: 'Inbox Updated' });
    });

    document.getElementById('notifBulkDeleteBtn')?.addEventListener('click', () => {
        const removedCount = selectedIds.size;
        items = items.filter((n) => !selectedIds.has(n.id));
        selectedIds.clear();
        saveNotifications(items);
        renderList();
        showToast(`${removedCount} alert(s) dismissed.`, { variant: 'info', title: 'Alerts Cleared' });
    });

    const markAllRead = () => {
        items.forEach((n) => {
            n.unread = false;
        });
        saveNotifications(items);
        renderList();
        showToast('All workspace notifications marked as read.', { variant: 'success', title: 'All Caught Up' });
    };

    const pageActionBtn = document.getElementById('pagePrimaryActionBtn');
    pageActionBtn?.addEventListener('click', markAllRead);

    document.getElementById('notifSimulateBtn')?.addEventListener('click', () => {
        const sample = {
            id: `notif-${Date.now()}`,
            title: 'Edge telemetry threshold check passed',
            message: 'Simulated live alert dispatched at balanced Studio density.',
            category: 'Security',
            severity: 'primary',
            icon: 'bi-activity',
            time: 'Just now',
            unread: true,
        };
        items.unshift(sample);
        saveNotifications(items);
        renderList();
        showToast(sample.message, { variant: 'info', title: sample.title });
    });

    document.getElementById('notifResetDemoBtn')?.addEventListener('click', () => {
        items = DEFAULT_NOTIFICATIONS.map((n) => ({ ...n }));
        selectedIds.clear();
        saveNotifications(items);
        renderList();
        showToast('Restored sample notification feed.', { variant: 'info' });
    });

    // Delivery Channel Preferences persistence
    const prefInputs = Array.from(document.querySelectorAll('#notifPreferencesGroup input[data-channel]'));
    try {
        const savedPrefs = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
        if (savedPrefs && typeof savedPrefs === 'object') {
            prefInputs.forEach((inp) => {
                const key = inp.getAttribute('data-channel');
                if (typeof savedPrefs[key] === 'boolean') inp.checked = savedPrefs[key];
            });
        }
    } catch {
        // Ignore storage error
    }

    const syncChannelCount = () => {
        const activeCount = prefInputs.filter((i) => i.checked).length;
        const chEl = document.getElementById('notifStatChannels');
        if (chEl) chEl.textContent = `${activeCount} / ${prefInputs.length}`;
    };

    prefInputs.forEach((inp) => {
        inp.addEventListener('change', () => {
            const payload = {};
            prefInputs.forEach((i) => {
                payload[i.getAttribute('data-channel')] = i.checked;
            });
            try {
                localStorage.setItem(PREFS_KEY, JSON.stringify(payload));
            } catch {}
            syncChannelCount();
            announce(`Channel preference updated.`);
        });
    });

    syncChannelCount();
    renderList();
};
