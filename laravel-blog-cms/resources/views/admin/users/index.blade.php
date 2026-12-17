@extends('layouts.admin')

@section('title', 'Users & Access Control')

@section('styles')
<style>
    .rbac-matrix-card {
        border-radius: var(--xv-radius-lg, 1rem);
    }
    .rbac-table-code {
        color: #db2777;
        font-size: 0.85em;
        font-weight: 600;
        background: transparent;
        padding: 0 0.15rem;
    }
    [data-bs-theme="dark"] .rbac-table-code {
        color: #f472b6;
    }
    .rbac-live-badge {
        background-color: #dcfce7;
        color: #15803d;
        border: 1px solid rgba(21, 128, 61, 0.16);
        transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
    }
    .rbac-live-badge.is-saving {
        background-color: #e0e7ff;
        color: #3730a3;
        border-color: rgba(64, 89, 232, 0.28);
    }
    .rbac-live-badge.is-error {
        background-color: #fee2e2;
        color: #b91c1c;
        border-color: rgba(185, 28, 28, 0.25);
    }
    [data-bs-theme="dark"] .rbac-live-badge {
        background-color: rgba(34, 197, 94, 0.16);
        color: #4ade80;
        border-color: rgba(74, 222, 128, 0.28);
    }
    [data-bs-theme="dark"] .rbac-live-badge.is-saving {
        background-color: rgba(99, 102, 241, 0.2);
        color: #a5b4fc;
        border-color: rgba(165, 180, 252, 0.3);
    }
    [data-bs-theme="dark"] .rbac-live-badge.is-error {
        background-color: rgba(239, 68, 68, 0.2);
        color: #fca5a5;
        border-color: rgba(252, 165, 165, 0.3);
    }
    .rbac-live-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background-color: currentColor;
        display: inline-block;
    }
    .rbac-filter-input {
        width: 190px;
        font-size: 0.78rem;
    }
    .rbac-matrix-table thead th {
        background-color: #f8fafc;
        border-top: 1px solid rgba(148, 163, 184, 0.22);
        border-bottom: 1px solid rgba(148, 163, 184, 0.22);
        color: #64748b;
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
    }
    [data-bs-theme="dark"] .rbac-matrix-table thead th {
        background-color: rgba(255, 255, 255, 0.04);
        border-top-color: rgba(255, 255, 255, 0.08);
        border-bottom-color: rgba(255, 255, 255, 0.08);
        color: #94a3b8;
    }
    .rbac-col-capability {
        min-width: 220px;
    }
    .rbac-col-role {
        min-width: 112px;
    }
    .rbac-matrix-row {
        transition: background-color 0.15s ease;
    }
    .rbac-matrix-row td {
        border-bottom: 1px solid rgba(148, 163, 184, 0.14);
        background-color: transparent;
    }
    .rbac-matrix-row:last-child td {
        border-bottom: 0;
    }
    .rbac-matrix-row:hover td {
        background-color: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.05);
    }
    [data-bs-theme="dark"] .rbac-matrix-row td {
        border-bottom-color: rgba(255, 255, 255, 0.06);
    }
    [data-bs-theme="dark"] .rbac-matrix-row:hover td {
        background-color: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.12);
    }
    .rbac-capability-title {
        font-size: 0.875rem;
        line-height: 1.3;
    }
    .rbac-capability-slug {
        font-size: 0.75rem;
        line-height: 1.3;
    }
    .rbac-matrix-check {
        -webkit-appearance: none;
        appearance: none;
        width: 20px;
        height: 20px;
        margin: 0;
        border-radius: 6px;
        border: 1.5px solid #cbd5e1;
        background-color: #ffffff;
        cursor: pointer;
        position: relative;
        display: inline-grid;
        place-content: center;
        transition: background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease, transform 0.1s ease, opacity 0.15s ease;
    }
    [data-bs-theme="dark"] .rbac-matrix-check {
        border-color: rgba(148, 163, 184, 0.35);
        background-color: rgba(15, 23, 42, 0.45);
    }
    .rbac-matrix-check:hover:not(:disabled) {
        border-color: var(--xv-brand, #6366f1);
        box-shadow: 0 0 0 3px rgba(var(--xv-brand-rgb, 99, 102, 241), 0.14);
    }
    .rbac-matrix-check:focus-visible {
        outline: none;
        box-shadow: 0 0 0 3px rgba(var(--xv-brand-rgb, 99, 102, 241), 0.25);
    }
    .rbac-matrix-check:checked {
        background-color: var(--xv-brand, #6366f1);
        border-color: var(--xv-brand, #6366f1);
    }
    .rbac-matrix-check:checked::after {
        content: "";
        width: 11px;
        height: 11px;
        background-color: #ffffff;
        -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='none' stroke='%23000' stroke-linecap='round' stroke-linejoin='round' stroke-width='2.4' d='M3 8.5l3.2 3.2L13 4.5'/%3E%3C/svg%3E") no-repeat center / contain;
        mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='none' stroke='%23000' stroke-linecap='round' stroke-linejoin='round' stroke-width='2.4' d='M3 8.5l3.2 3.2L13 4.5'/%3E%3C/svg%3E") no-repeat center / contain;
    }
    .rbac-matrix-check:disabled {
        cursor: not-allowed;
        opacity: 0.65;
    }
    .rbac-matrix-check.is-pending {
        opacity: 0.55;
        transform: scale(0.92);
    }
</style>
@endsection

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item active" aria-current="page">Users &amp; Roles</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">Users &amp; Access Control</h1>
                    <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 extra-small fw-bold">{{ $totalUsers }} Total</span>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2 flex-wrap">
                <a href="#rbac-matrix" class="btn btn-outline-secondary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-shield-lock me-1" aria-hidden="true"></i> RBAC Matrix
                </a>
                <a href="{{ route('admin.profile.index') }}" class="btn btn-outline-primary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-person-circle me-1" aria-hidden="true"></i> My Profile
                </a>
                <a href="{{ route('admin.users.create') }}" class="btn btn-primary shadow-sm rounded-pill px-4 py-2 fw-bold extra-small">
                    <i class="bi bi-person-plus-fill me-1" aria-hidden="true"></i> Add New User
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
@php
    $dateFormat = config('app.cms_date_format', 'M d, Y');
    $currentAuthId = Auth::id();
    $hasFilters = $search !== '' || $roleFilter !== '' || $statusFilter !== '';
@endphp

<div class="row g-4 mb-4">
    <div class="col-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <span class="extra-small fw-bold text-uppercase text-muted d-block mb-1">Total Users</span>
            <div class="h3 fw-black text-main mb-0">{{ $totalUsers }}</div>
        </div>
    </div>
    <div class="col-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <span class="extra-small fw-bold text-uppercase text-muted d-block mb-1">Active Accounts</span>
            <div class="h3 fw-black text-success mb-0">{{ $activeUsers }}</div>
        </div>
    </div>
    <div class="col-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <span class="extra-small fw-bold text-uppercase text-muted d-block mb-1">Inactive / Suspended</span>
            <div class="h3 fw-black text-warning mb-0">{{ $inactiveUsers }}</div>
        </div>
    </div>
    <div class="col-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <span class="extra-small fw-bold text-uppercase text-muted d-block mb-1">Configured Roles</span>
            <div class="h3 fw-black text-primary mb-0">{{ $roles->count() }}</div>
        </div>
    </div>
</div>

<div class="row g-4">
    <!-- Left: Users Table & Search -->
    <div class="col-12 col-xl-8">
        <div class="card card-box border-0 shadow-sm overflow-hidden">
            <div class="card-header bg-transparent border-bottom border-secondary border-opacity-10 p-4">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    @include('admin.partials.trash-toggle', [
                        'view' => $view ?? 'active',
                        'activeUrl' => route('admin.users.index'),
                        'trashUrl' => route('admin.users.index', ['view' => 'trash']),
                        'activeCount' => $totalUsers ?? 0,
                        'trashCount' => $trashCount ?? 0,
                    ])
                </div>
                <form action="{{ route('admin.users.index') }}" method="GET" class="row g-2 align-items-center">
                    @if(($view ?? 'active') === 'trash')
                        <input type="hidden" name="view" value="trash">
                    @endif
                    <div class="col-md-5">
                        <input type="search" name="search" value="{{ $search }}" class="form-control form-control-sm rounded-pill px-3" placeholder="Search name, username, email...">
                    </div>
                    <div class="col-md-3">
                        <select name="role" class="form-select form-select-sm rounded-pill px-3">
                            <option value="">All Roles</option>
                            @foreach($roles as $role)
                                <option value="{{ $role->name }}" {{ $roleFilter === $role->name ? 'selected' : '' }}>{{ $role->name }}</option>
                            @endforeach
                        </select>
                    </div>
                    <div class="col-md-2">
                        <select name="status" class="form-select form-select-sm rounded-pill px-3">
                            <option value="">All Status</option>
                            <option value="active" {{ $statusFilter === 'active' ? 'selected' : '' }}>Active</option>
                            <option value="inactive" {{ $statusFilter === 'inactive' ? 'selected' : '' }}>Inactive</option>
                            <option value="suspended" {{ $statusFilter === 'suspended' ? 'selected' : '' }}>Suspended</option>
                        </select>
                    </div>
                    <div class="col-md-2 d-flex gap-1">
                        <button type="submit" class="btn btn-primary btn-sm rounded-pill px-3 fw-bold flex-fill">Filter</button>
                        @if($hasFilters)
                            <a href="{{ route('admin.users.index') }}" class="btn btn-outline-secondary btn-sm rounded-circle btn-icon-circle--sm align-self-center" title="Clear filters" aria-label="Clear filters">
                                <i class="bi bi-x-lg" aria-hidden="true"></i>
                            </a>
                        @endif
                    </div>
                </form>
            </div>

            <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                    <thead class="table-light text-muted extra-small text-uppercase">
                        <tr>
                            <th scope="col" class="ps-4 py-3">User</th>
                            <th scope="col" class="py-3">Email</th>
                            <th scope="col" class="py-3">Roles</th>
                            <th scope="col" class="py-3">Status</th>
                            <th scope="col" class="py-3">Joined</th>
                            <th scope="col" class="pe-4 py-3 text-end">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="small">
                        @forelse($users as $user)
                            @php
                                $avatarUrl = $user->avatar
                                    ? preg_replace('#^https?://localhost(?::\d+)?(/(?:storage|media-storage)/)#i', '$1', $user->avatar)
                                    : null;
                                if ($avatarUrl && !preg_match('#^(https?://|data:|/)#i', $avatarUrl)) {
                                    $avatarUrl = '/' . ltrim($avatarUrl, '/');
                                }
                                $initials = strtoupper(substr($user->name ?: 'U', 0, 2));
                                $status = $user->status ?? 'active';
                                $statusBadge = $status === 'active'
                                    ? 'bg-success-subtle text-success'
                                    : ($status === 'suspended' ? 'bg-danger-subtle text-danger' : 'bg-warning-subtle text-warning');
                            @endphp
                            <tr>
                                <td class="ps-4 py-3">
                                    <div class="d-flex align-items-center gap-2.5">
                                        @if($avatarUrl)
                                            <img src="{{ $avatarUrl }}" alt="{{ $user->name }}" class="rounded-circle object-fit-cover flex-shrink-0" width="38" height="38">
                                        @else
                                            <div class="rounded-circle bg-primary-subtle text-primary fw-bold d-flex align-items-center justify-content-center flex-shrink-0" style="width: 38px; height: 38px; font-size: 0.78rem;">
                                                {{ $initials }}
                                            </div>
                                        @endif
                                        <div class="min-width-0">
                                            <a href="{{ route('admin.users.show', $user) }}" class="fw-bold text-main text-decoration-none d-block text-truncate">
                                                {{ $user->name }}
                                                @if($user->id === $currentAuthId)
                                                    <span class="badge bg-info-subtle text-info extra-small ms-1">You</span>
                                                @endif
                                            </a>
                                            <span class="extra-small text-muted">{{ '@' . $user->username }}</span>
                                        </div>
                                    </div>
                                </td>
                                <td class="py-3 text-muted">{{ $user->email }}</td>
                                <td class="py-3">
                                    @forelse($user->roles as $role)
                                        <span class="badge bg-primary-subtle text-primary rounded-pill px-2 py-0.5 extra-small fw-semibold">{{ $role->name }}</span>
                                    @empty
                                        <span class="text-muted extra-small">No role</span>
                                    @endforelse
                                </td>
                                <td class="py-3">
                                    <span class="badge {{ $statusBadge }} rounded-pill px-2.5 py-1 extra-small fw-bold">{{ ucfirst($status) }}</span>
                                </td>
                                <td class="py-3 extra-small text-muted">
                                    {{ $user->created_at ? $user->created_at->format($dateFormat) : 'N/A' }}
                                </td>
                                <td class="pe-4 py-3 text-end">
                                    <div class="d-inline-flex align-items-center gap-1">
                                        @if(!$user->trashed())
                                            <a href="{{ route('admin.users.show', $user) }}" class="btn btn-sm btn-outline-secondary rounded-circle btn-icon-circle--sm extra-small" title="View details" aria-label="View {{ $user->name }}">
                                                <i class="bi bi-eye" aria-hidden="true"></i>
                                            </a>
                                            <a href="{{ route('admin.users.edit', $user) }}" class="btn-elite-edit" title="Edit user" aria-label="Edit {{ $user->name }}">
                                                <i class="bi bi-pencil-square" aria-hidden="true"></i>
                                                <span>Edit</span>
                                            </a>
                                            @if($user->id !== $currentAuthId)
                                                <form action="{{ route('admin.users.destroy', $user) }}" method="POST" class="d-inline" data-confirm="Move user {{ $user->name }} to Trash?">
                                                    @csrf
                                                    @method('DELETE')
                                                    <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm extra-small" title="Move to Trash" aria-label="Delete {{ $user->name }}">
                                                        <i class="bi bi-trash" aria-hidden="true"></i>
                                                    </button>
                                                </form>
                                            @endif
                                        @else
                                            <form action="{{ route('admin.users.restore', $user->id) }}" method="POST" class="d-inline">
                                                @csrf
                                                <button type="submit" class="btn btn-sm btn-outline-success rounded-pill px-3 extra-small fw-semibold">
                                                    <i class="bi bi-arrow-counterclockwise me-1"></i>Restore
                                                </button>
                                            </form>
                                            <form action="{{ route('admin.users.force_delete', $user->id) }}" method="POST" class="d-inline" data-confirm="Permanently delete {{ $user->name }}?">
                                                @csrf
                                                @method('DELETE')
                                                <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm extra-small" title="Delete Forever" aria-label="Delete {{ $user->name }} forever">
                                                    <i class="bi bi-x-circle" aria-hidden="true"></i>
                                                </button>
                                            </form>
                                        @endif
                                    </div>
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="6" class="text-center py-5 text-muted">
                                    <i class="bi bi-people fs-1 d-block mb-2 opacity-50" aria-hidden="true"></i>
                                    No users matched your search or filter criteria.
                                </td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>

            @if($users->hasPages())
                <div class="card-footer bg-transparent border-top border-secondary border-opacity-10 py-3 px-4">
                    {{ $users->links() }}
                </div>
            @endif
        </div>
    </div>

    <!-- Right: Spatie Roles Summary -->
    <div class="col-12 col-xl-4">
        <div class="card card-box border-0 p-4 shadow-sm mb-4">
            <h5 class="fw-black mb-2 text-main">Roles &amp; Permissions</h5>
            <p class="text-muted extra-small mb-3">Click any role below to filter users assigned to it.</p>

            <div class="list-group list-group-flush small">
                @foreach($roles as $role)
                    <a href="{{ route('admin.users.index', ['role' => $role->name]) }}" class="list-group-item list-group-item-action px-0 py-3 text-decoration-none">
                        <div class="d-flex justify-content-between align-items-center mb-1">
                            <strong class="text-main">{{ $role->name }}</strong>
                            <span
                                class="badge bg-primary-subtle text-primary rounded-pill extra-small"
                                data-role-count-id="{{ $role->id }}"
                            >
                                {{ $role->permissions->count() }} permissions
                            </span>
                        </div>
                        <span
                            class="text-muted extra-small d-block"
                            data-role-preview-id="{{ $role->id }}"
                        >
                            {{ $role->permissions->take(4)->pluck('name')->implode(', ') ?: 'Full access or custom scope' }}{{ $role->permissions->count() > 4 ? '...' : '' }}
                        </span>
                    </a>
                @endforeach
            </div>
        </div>
    </div>
</div>

<!-- Bottom: Live Database RBAC Permission Matrix -->
<div class="row g-4 mt-0">
    <div class="col-12">
        @include('admin.users._rbac-matrix')
    </div>
</div>
@endsection

@section('scripts')
<script>
    (function () {
        var matrixBody = document.getElementById('rbacMatrixBody');
        if (!matrixBody) return;

        var toggleUrl = @json(route('admin.users.permissions.toggle'));
        var csrfToken = @json(csrf_token());
        var statusBadge = document.getElementById('rbacMatrixStatusBadge');
        var statusText = document.getElementById('rbacMatrixStatusText');
        var filterInput = document.getElementById('rbacMatrixFilter');
        var emptyFilterRow = document.getElementById('rbacMatrixEmptyFilterRow');
        var pendingRequests = 0;

        function setBadgeState(state, label) {
            if (!statusBadge || !statusText) return;
            statusBadge.classList.remove('is-saving', 'is-error');
            if (state === 'saving') {
                statusBadge.classList.add('is-saving');
            } else if (state === 'error') {
                statusBadge.classList.add('is-error');
            }
            statusText.textContent = label;
        }

        function updateRoleSummary(data) {
            var countEl = document.querySelector('[data-role-count-id="' + data.role_id + '"]');
            if (countEl && typeof data.role_permission_count === 'number') {
                countEl.textContent = data.role_permission_count + ' permissions';
            }
            var previewEl = document.querySelector('[data-role-preview-id="' + data.role_id + '"]');
            if (previewEl && typeof data.role_permission_preview === 'string') {
                previewEl.textContent = data.role_permission_preview;
            }
        }

        if (filterInput) {
            filterInput.addEventListener('input', function () {
                var term = filterInput.value.trim().toLowerCase();
                var rows = matrixBody.querySelectorAll('.rbac-matrix-row');
                var visibleCount = 0;

                rows.forEach(function (row) {
                    var hay = row.getAttribute('data-capability') || '';
                    var match = term === '' || hay.indexOf(term) !== -1;
                    row.classList.toggle('d-none', !match);
                    if (match) visibleCount++;
                });

                if (emptyFilterRow) {
                    emptyFilterRow.classList.toggle('d-none', visibleCount > 0 || rows.length === 0);
                }
            });
        }

        matrixBody.addEventListener('change', async function (event) {
            var checkbox = event.target;
            if (!checkbox || !checkbox.classList || !checkbox.classList.contains('rbac-matrix-check')) {
                return;
            }

            var roleId = Number(checkbox.getAttribute('data-role-id'));
            var permissionId = Number(checkbox.getAttribute('data-permission-id'));
            var nextState = Boolean(checkbox.checked);
            var previousState = !nextState;

            checkbox.disabled = true;
            checkbox.classList.add('is-pending');
            pendingRequests++;
            setBadgeState('saving', 'Saving...');

            try {
                var response = await fetch(toggleUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify({
                        role_id: roleId,
                        permission_id: permissionId,
                        enabled: nextState
                    })
                });

                var payload = await response.json().catch(function () { return {}; });
                if (!response.ok) {
                    throw new Error(payload.message || 'Unable to update RBAC permission.');
                }

                checkbox.checked = Boolean(payload.enabled);
                updateRoleSummary(payload);

                if (typeof window.cmsToast === 'function' && payload.message) {
                    window.cmsToast(payload.message, 'success', 2200);
                }
            } catch (err) {
                checkbox.checked = previousState;
                setBadgeState('error', 'Sync Failed');
                if (typeof window.cmsToast === 'function') {
                    window.cmsToast(err && err.message ? err.message : 'Failed to update permission.', 'error', 3600);
                }
                setTimeout(function () {
                    if (pendingRequests === 0) {
                        setBadgeState('live', 'Live Database');
                    }
                }, 2200);
            } finally {
                checkbox.disabled = false;
                checkbox.classList.remove('is-pending');
                pendingRequests = Math.max(0, pendingRequests - 1);
                if (pendingRequests === 0 && !statusBadge?.classList.contains('is-error')) {
                    setBadgeState('live', 'Live Database');
                }
            }
        });
    })();
</script>
@endsection
