@extends('layouts.admin')

@section('title', 'Notifications')

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><span>Communications</span></li>
                        <li class="breadcrumb-item active" aria-current="page">Notifications</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">Notifications</h1>
                    <span class="badge bg-success-subtle text-success rounded-pill px-2.5 py-1 extra-small fw-bold">Live DB</span>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2.5 flex-wrap">
                <button type="button" class="btn btn-primary shadow-sm rounded-pill px-4 py-2 fw-bold extra-small" id="notifMarkAllReadBtn">
                    Mark All Read
                </button>
            </div>
        </div>
    </div>
@endsection

@section('content')
<div id="laravelNotificationsRoot" class="container-fluid px-0">
    <!-- Top 4 KPI Cards -->
    <div class="row g-3 mb-4">
        <div class="col-6 col-xl-3">
            <div class="xv-card p-3 h-100 d-flex align-items-center justify-content-between gap-2">
                <div>
                    <div class="extra-small text-muted fw-semibold">Total Alerts</div>
                    <div class="h4 fw-bold mb-0 kpi-metric text-main" id="notifStatTotal">{{ $initialFeed['stats']['total'] }}</div>
                </div>
                <span class="xv-avatar xv-avatar--md bg-primary-subtle text-primary"><i class="bi bi-bell" aria-hidden="true"></i></span>
            </div>
        </div>
        <div class="col-6 col-xl-3">
            <div class="xv-card p-3 h-100 d-flex align-items-center justify-content-between gap-2">
                <div>
                    <div class="extra-small text-muted fw-semibold">Unread Inbox</div>
                    <div class="h4 fw-bold mb-0 kpi-metric text-main" id="notifStatUnread">{{ $initialFeed['stats']['unread'] }}</div>
                </div>
                <span class="xv-avatar xv-avatar--md bg-warning-subtle text-warning"><i class="bi bi-envelope-exclamation" aria-hidden="true"></i></span>
            </div>
        </div>
        <div class="col-6 col-xl-3">
            <div class="xv-card p-3 h-100 d-flex align-items-center justify-content-between gap-2">
                <div>
                    <div class="extra-small text-muted fw-semibold">Critical &amp; Security</div>
                    <div class="h4 fw-bold mb-0 kpi-metric text-main" id="notifStatCritical">{{ $initialFeed['stats']['critical'] }}</div>
                </div>
                <span class="xv-avatar xv-avatar--md bg-danger-subtle text-danger"><i class="bi bi-shield-exclamation" aria-hidden="true"></i></span>
            </div>
        </div>
        <div class="col-6 col-xl-3">
            <div class="xv-card p-3 h-100 d-flex align-items-center justify-content-between gap-2">
                <div>
                    <div class="extra-small text-muted fw-semibold">Active Channels</div>
                    <div class="h4 fw-bold mb-0 kpi-metric text-main" id="notifStatChannels">{{ $initialFeed['stats']['active_channels'] }} / {{ $initialFeed['stats']['total_channels'] }}</div>
                </div>
                <span class="xv-avatar xv-avatar--md bg-success-subtle text-success"><i class="bi bi-broadcast" aria-hidden="true"></i></span>
            </div>
        </div>
    </div>

    <div class="row g-4 align-items-start">
        <!-- Left: Notification Activity Stream -->
        <div class="col-12 col-xl-8">
            <div class="xv-card p-0 overflow-hidden">
                <div class="p-3 p-md-4 border-bottom">
                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                        <div>
                            <h2 class="h6 fw-bold mb-1 text-main">Notification Activity Stream</h2>
                            <p class="extra-small text-muted mb-0">Filter, triage, archive, or simulate incoming system events</p>
                        </div>
                        <div class="d-flex flex-wrap align-items-center gap-2">
                            <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3" id="notifSimulateBtn">
                                <i class="bi bi-plus-lg me-1" aria-hidden="true"></i> Simulate Alert
                            </button>
                            <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3" id="notifResetDemoBtn" title="Restore sample alerts">
                                <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i> Seed Samples
                            </button>
                        </div>
                    </div>

                    <div class="d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-3">
                        <div class="btn-group flex-wrap" role="group" aria-label="Filter notifications by category" id="notifFilterTabs">
                            <button type="button" class="btn btn-sm btn-primary active" data-notif-filter="all">All</button>
                            <button type="button" class="btn btn-sm btn-outline-secondary" data-notif-filter="unread">Unread</button>
                            <button type="button" class="btn btn-sm btn-outline-secondary" data-notif-filter="Security">Security</button>
                            <button type="button" class="btn btn-sm btn-outline-secondary" data-notif-filter="Deployments">Deployments</button>
                            <button type="button" class="btn btn-sm btn-outline-secondary" data-notif-filter="Chat">Chat</button>
                            <button type="button" class="btn btn-sm btn-outline-secondary" data-notif-filter="Mail">Mail</button>
                        </div>
                        <div class="input-group input-group-sm" style="max-width: 260px;">
                            <span class="input-group-text"><i class="bi bi-search" aria-hidden="true"></i></span>
                            <label class="visually-hidden" for="notifSearchInput">Search notifications</label>
                            <input type="search" id="notifSearchInput" class="form-control" placeholder="Search alerts...">
                        </div>
                    </div>

                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-3 mt-3 border-top">
                        <div class="form-check mb-0">
                            <input class="form-check-input" type="checkbox" id="select-all-notifications">
                            <label class="form-check-label small fw-semibold" for="select-all-notifications">Select all visible</label>
                        </div>
                        <div class="d-flex flex-wrap align-items-center gap-2 d-none" id="notifBulkActionsBar">
                            <span class="badge bg-primary-subtle text-primary rounded-pill" id="notifSelectedBadge">0 selected</span>
                            <button type="button" class="btn btn-sm btn-outline-primary rounded-pill" id="notifBulkMarkReadBtn">
                                <i class="bi bi-check2-all me-1" aria-hidden="true"></i> Mark Read
                            </button>
                            <button type="button" class="btn btn-sm btn-outline-danger rounded-pill" id="notifBulkDeleteBtn">
                                <i class="bi bi-trash me-1" aria-hidden="true"></i> Dismiss Selected
                            </button>
                        </div>
                    </div>
                </div>

                <div class="notification-list" id="notificationsStreamList" role="region" aria-label="Notification items"></div>
            </div>
        </div>

        <!-- Right: Delivery Preferences & Retention -->
        <div class="col-12 col-xl-4">
            <div class="xv-card mb-4">
                <h2 class="h6 fw-bold text-main mb-1">Delivery Preferences</h2>
                <p class="extra-small text-muted mb-3">Configure how alerts are surfaced across your workspace</p>
                <div class="d-flex flex-column gap-3" id="notifPreferencesGroup">
                    <div class="d-flex align-items-center justify-content-between gap-2 p-2.5 rounded-3 border">
                        <div>
                            <div class="small fw-semibold text-main">In-App Live Toasts</div>
                            <div class="extra-small text-muted">Immediate alerts for deployments &amp; status changes</div>
                        </div>
                        <div class="form-check form-switch mb-0">
                            <input class="form-check-input" type="checkbox" role="switch" id="prefLiveToasts" data-channel="toasts" {{ $preferences->toasts ? 'checked' : '' }} aria-label="Toggle in-app live toasts">
                        </div>
                    </div>
                    <div class="d-flex align-items-center justify-content-between gap-2 p-2.5 rounded-3 border">
                        <div>
                            <div class="small fw-semibold text-main">Security Escalations</div>
                            <div class="extra-small text-muted">Auth anomalies, token rotation, &amp; RBAC edits</div>
                        </div>
                        <div class="form-check form-switch mb-0">
                            <input class="form-check-input" type="checkbox" role="switch" id="prefSecurity" data-channel="security" {{ $preferences->security ? 'checked' : '' }} aria-label="Toggle security escalations">
                        </div>
                    </div>
                    <div class="d-flex align-items-center justify-content-between gap-2 p-2.5 rounded-3 border">
                        <div>
                            <div class="small fw-semibold text-main">Deployment Digests</div>
                            <div class="extra-small text-muted">Build telemetry &amp; edge release summaries</div>
                        </div>
                        <div class="form-check form-switch mb-0">
                            <input class="form-check-input" type="checkbox" role="switch" id="prefDeployments" data-channel="deployments" {{ $preferences->deployments ? 'checked' : '' }} aria-label="Toggle deployment digests">
                        </div>
                    </div>
                    <div class="d-flex align-items-center justify-content-between gap-2 p-2.5 rounded-3 border">
                        <div>
                            <div class="small fw-semibold text-main">Weekly Billing Digest</div>
                            <div class="extra-small text-muted">Quota threshold &amp; invoice settlement updates</div>
                        </div>
                        <div class="form-check form-switch mb-0">
                            <input class="form-check-input" type="checkbox" role="switch" id="prefBilling" data-channel="billing" {{ $preferences->billing ? 'checked' : '' }} aria-label="Toggle weekly billing digest">
                        </div>
                    </div>
                </div>
            </div>

            <div class="xv-card">
                <h2 class="h6 fw-bold text-main mb-2">Retention &amp; Quiet Hours</h2>
                <p class="extra-small text-muted mb-3">Non-critical notifications pause outside your active timezone window.</p>
                <div class="d-flex align-items-center justify-content-between small py-2 border-bottom">
                    <span class="text-muted">Quiet Schedule</span>
                    <span class="fw-semibold text-main">{{ $preferences->quiet_hours }}</span>
                </div>
                <div class="d-flex align-items-center justify-content-between small pt-2">
                    <span class="text-muted">Retention Policy</span>
                    <span class="badge bg-info-subtle text-info rounded-pill">{{ $preferences->retention_days }} Days DB</span>
                </div>
            </div>
        </div>
    </div>
</div>
@endsection

@section('scripts')
<script>
    (function () {
        let feed = @json($initialFeed);
        let activeFilter = 'all';
        let searchQuery = '';
        const selectedIds = new Set();

        const csrfToken = @json(csrf_token());
        const feedUrl = @json(route('admin.notifications.feed'));
        const simulateUrl = @json(route('admin.notifications.simulate'));
        const resetUrl = @json(route('admin.notifications.reset'));
        const markAllUrl = @json(route('admin.notifications.mark_all_read'));
        const bulkUrl = @json(route('admin.notifications.bulk'));
        const prefsUrl = @json(route('admin.notifications.preferences'));
        const toggleUrlTpl = @json(route('admin.notifications.toggle_read', ['notification' => '__ID__']));
        const deleteUrlTpl = @json(route('admin.notifications.destroy', ['notification' => '__ID__']));

        const listEl = document.getElementById('notificationsStreamList');
        const selectAllEl = document.getElementById('select-all-notifications');
        const bulkBar = document.getElementById('notifBulkActionsBar');
        const selectedBadge = document.getElementById('notifSelectedBadge');
        const searchInput = document.getElementById('notifSearchInput');
        const filterTabs = document.getElementById('notifFilterTabs');

        function esc(value) {
            return String(value ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function filteredItems() {
            const term = searchQuery.trim().toLowerCase();
            return (feed.notifications || []).filter(item => {
                if (activeFilter === 'unread' && !item.unread) return false;
                if (activeFilter !== 'all' && activeFilter !== 'unread' && item.category !== activeFilter) return false;
                if (term && !`${item.title} ${item.message} ${item.category}`.toLowerCase().includes(term)) return false;
                return true;
            });
        }

        function updateStatsAndSelection() {
            const stats = feed.stats || {};
            document.getElementById('notifStatTotal').textContent = String(stats.total ?? 0);
            document.getElementById('notifStatUnread').textContent = String(stats.unread ?? 0);
            document.getElementById('notifStatCritical').textContent = String(stats.critical ?? 0);
            document.getElementById('notifStatChannels').textContent = `${stats.active_channels ?? 0} / ${stats.total_channels ?? 4}`;

            const visible = filteredItems();
            const count = visible.filter(i => selectedIds.has(i.id)).length;
            if (bulkBar) bulkBar.classList.toggle('d-none', count === 0);
            if (selectedBadge) selectedBadge.textContent = `${count} selected`;
            if (selectAllEl) {
                selectAllEl.checked = visible.length > 0 && count === visible.length;
                selectAllEl.indeterminate = count > 0 && count < visible.length;
            }
        }

        function render() {
            if (!listEl) return;
            const visible = filteredItems();
            updateStatsAndSelection();

            if (!visible.length) {
                listEl.innerHTML = `
                    <div class="xv-empty-state border-0 rounded-0 py-5 text-center">
                        <div class="xv-empty-state__icon bg-primary-subtle text-primary mx-auto mb-2">
                            <i class="bi bi-bell-slash" aria-hidden="true"></i>
                        </div>
                        <h3 class="h6 fw-bold text-main mb-1">No matching notifications</h3>
                        <p class="small text-muted mb-3">All caught up! Clear filters or simulate a sample alert.</p>
                        <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3" id="notifClearFilterBtn">Clear Filters</button>
                    </div>
                `;
                document.getElementById('notifClearFilterBtn')?.addEventListener('click', () => {
                    activeFilter = 'all';
                    searchQuery = '';
                    if (searchInput) searchInput.value = '';
                    filterTabs?.querySelectorAll('[data-notif-filter]').forEach(btn => {
                        const isAll = btn.getAttribute('data-notif-filter') === 'all';
                        btn.classList.toggle('active', isAll);
                        btn.classList.toggle('btn-primary', isAll);
                        btn.classList.toggle('btn-outline-secondary', !isAll);
                    });
                    render();
                });
                return;
            }

            const severityMap = {
                danger: 'bg-danger-subtle text-danger',
                success: 'bg-success-subtle text-success',
                warning: 'bg-warning-subtle text-warning',
                info: 'bg-info-subtle text-info',
                primary: 'bg-primary-subtle text-primary'
            };

            listEl.innerHTML = visible.map(item => {
                const isSelected = selectedIds.has(item.id);
                const tone = severityMap[item.severity] || severityMap.primary;
                const iconClass = item.icon || 'bi-bell';
                return `
                    <article class="notification-item ${item.unread ? 'is-unread' : ''} ${isSelected ? 'is-selected' : ''}" data-notif-id="${item.id}">
                        <div class="form-check mb-0 me-3 flex-shrink-0">
                            <input class="form-check-input notif-row-check" type="checkbox" data-notif-id="${item.id}" ${isSelected ? 'checked' : ''} aria-label="Select notification: ${esc(item.title)}">
                        </div>
                        <div class="xv-avatar xv-avatar--md ${tone} me-3 flex-shrink-0" aria-hidden="true">
                            <i class="bi ${esc(iconClass)}"></i>
                        </div>
                        <div class="notification-content flex-grow-1 min-w-0">
                            <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                                ${item.unread ? '<span class="notif-unread-dot" title="Unread" aria-label="Unread"></span>' : ''}
                                <h3 class="h6 fw-bold text-main mb-0 text-truncate">${esc(item.title)}</h3>
                                <span class="badge rounded-pill ${tone} extra-small fw-semibold">${esc(item.category)}</span>
                            </div>
                            <p class="small text-muted mb-1">${esc(item.message)}</p>
                            <div class="d-flex align-items-center gap-3">
                                <span class="notification-time extra-small text-muted fw-semibold">${esc(item.time)}</span>
                                ${item.action_url ? `<a href="${esc(item.action_url)}" class="extra-small fw-semibold text-decoration-none">Open &rarr;</a>` : ''}
                            </div>
                        </div>
                        <div class="action-buttons ms-md-3 d-flex align-items-center gap-1 flex-shrink-0">
                            <button type="button" class="btn btn-sm btn-ghost notif-toggle-read-btn" data-notif-id="${item.id}" title="${item.unread ? 'Mark as read' : 'Mark as unread'}">
                                <i class="bi ${item.unread ? 'bi-envelope-open' : 'bi-envelope'}" aria-hidden="true"></i>
                            </button>
                            <button type="button" class="btn btn-sm btn-ghost text-danger notif-delete-btn" data-notif-id="${item.id}" title="Dismiss">
                                <i class="bi bi-trash" aria-hidden="true"></i>
                            </button>
                        </div>
                    </article>
                `;
            }).join('');
        }

        function syncGlobalBadges() {
            const unreadCount = Number((feed.stats && feed.stats.unread) ?? 0);
            if (typeof window.syncAdminBadges === 'function') {
                window.syncAdminBadges({ workspace_notifications: unreadCount });
            }
            window.dispatchEvent(new CustomEvent('cms:realtime-sync'));
        }

        async function postJson(url, body = {}) {
            const res = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify(body)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Request failed');
            feed = data;
            syncGlobalBadges();
            return data;
        }

        filterTabs?.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-notif-filter]');
            if (!btn) return;
            activeFilter = btn.getAttribute('data-notif-filter') || 'all';
            filterTabs.querySelectorAll('[data-notif-filter]').forEach(el => {
                const active = el === btn;
                el.classList.toggle('active', active);
                el.classList.toggle('btn-primary', active);
                el.classList.toggle('btn-outline-secondary', !active);
            });
            render();
        });

        searchInput?.addEventListener('input', () => {
            searchQuery = searchInput.value || '';
            render();
        });

        selectAllEl?.addEventListener('change', () => {
            filteredItems().forEach(item => {
                if (selectAllEl.checked) selectedIds.add(item.id);
                else selectedIds.delete(item.id);
            });
            render();
        });

        listEl?.addEventListener('change', (e) => {
            const chk = e.target.closest('.notif-row-check');
            if (!chk) return;
            const id = Number(chk.getAttribute('data-notif-id'));
            if (chk.checked) selectedIds.add(id);
            else selectedIds.delete(id);
            chk.closest('.notification-item')?.classList.toggle('is-selected', chk.checked);
            updateStatsAndSelection();
        });

        listEl?.addEventListener('click', async (e) => {
            const toggleBtn = e.target.closest('.notif-toggle-read-btn');
            if (toggleBtn) {
                const id = Number(toggleBtn.getAttribute('data-notif-id'));
                const data = await postJson(toggleUrlTpl.replace('__ID__', String(id)));
                render();
                if (window.cmsToast) window.cmsToast(data.unread ? 'Marked unread.' : 'Marked as read.', 'info', 2000);
                return;
            }
            const delBtn = e.target.closest('.notif-delete-btn');
            if (delBtn) {
                const id = Number(delBtn.getAttribute('data-notif-id'));
                const res = await fetch(deleteUrlTpl.replace('__ID__', String(id)), {
                    method: 'DELETE',
                    headers: { 'Accept': 'application/json', 'X-CSRF-TOKEN': csrfToken, 'X-Requested-With': 'XMLHttpRequest' }
                });
                const data = await res.json();
                if (res.ok) {
                    selectedIds.delete(id);
                    feed = data;
                    render();
                    syncGlobalBadges();
                    if (window.cmsToast) window.cmsToast('Notification dismissed.', 'info', 2000);
                }
            }
        });

        document.getElementById('notifMarkAllReadBtn')?.addEventListener('click', async () => {
            await postJson(markAllUrl);
            render();
            if (window.cmsToast) window.cmsToast('All notifications marked as read.', 'success', 2200);
        });

        document.getElementById('notifBulkMarkReadBtn')?.addEventListener('click', async () => {
            if (!selectedIds.size) return;
            await postJson(bulkUrl, { action: 'read', ids: [...selectedIds] });
            selectedIds.clear();
            render();
            if (window.cmsToast) window.cmsToast('Selected alerts marked as read.', 'success', 2200);
        });

        document.getElementById('notifBulkDeleteBtn')?.addEventListener('click', async () => {
            if (!selectedIds.size) return;
            await postJson(bulkUrl, { action: 'delete', ids: [...selectedIds] });
            selectedIds.clear();
            render();
            if (window.cmsToast) window.cmsToast('Selected alerts dismissed.', 'info', 2200);
        });

        document.getElementById('notifSimulateBtn')?.addEventListener('click', async () => {
            const data = await postJson(simulateUrl);
            render();
            if (window.cmsToast && data.notification) window.cmsToast(data.notification.title, 'info', 2600);
        });

        document.getElementById('notifResetDemoBtn')?.addEventListener('click', async () => {
            await postJson(resetUrl);
            selectedIds.clear();
            render();
            if (window.cmsToast) window.cmsToast('Sample notification feed seeded.', 'success', 2200);
        });

        const prefInputs = Array.from(document.querySelectorAll('#notifPreferencesGroup input[data-channel]'));
        prefInputs.forEach(input => {
            input.addEventListener('change', async () => {
                const payload = {};
                prefInputs.forEach(el => {
                    payload[el.getAttribute('data-channel')] = el.checked;
                });
                await postJson(prefsUrl, payload);
                updateStatsAndSelection();
                if (window.cmsToast) window.cmsToast('Channel preference saved.', 'success', 1800);
            });
        });

        render();
        syncGlobalBadges();

        let notifFingerprint = JSON.stringify((feed.notifications || []).map(n => [n.id, n.unread]));
        setInterval(async () => {
            if (document.visibilityState !== 'visible') return;
            try {
                const res = await fetch(feedUrl, { headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' } });
                if (!res.ok) return;
                const data = await res.json();
                const nextFp = JSON.stringify((data.notifications || []).map(n => [n.id, n.unread]));
                if (nextFp !== notifFingerprint) {
                    notifFingerprint = nextFp;
                    feed = data;
                    render();
                    window.dispatchEvent(new CustomEvent('cms:realtime-sync'));
                }
            } catch (e) {}
        }, 3000);
    })();
</script>
@endsection
