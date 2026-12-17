@php
    $matrixRoles = $roles ?? collect();
    $matrixPermissions = $permissions ?? \Spatie\Permission\Models\Permission::orderBy('id')->get();
    $tableName = $rolePermissionTable ?? config('permission.table_names.role_has_permissions', 'role_has_permissions');

    $authActor = Auth::user();
    $canManageRoles = $authActor
        && ($authActor->hasRole('Super Admin') || $authActor->hasRole('Admin') || $authActor->can('manage roles'));

    $rolePermissionMap = [];
    foreach ($matrixRoles as $matrixRole) {
        $rolePermissionMap[$matrixRole->id] = $matrixRole->permissions
            ->pluck('id')
            ->flip()
            ->all();
    }
@endphp

<div class="card card-box border-0 shadow-sm overflow-hidden rbac-matrix-card" id="rbac-matrix">
    <div class="card-header bg-transparent border-0 px-4 pt-4 pb-3">
        <div class="d-flex flex-column flex-md-row align-items-md-start justify-content-between gap-3">
            <div>
                <h5 class="fw-black text-main mb-1">Live Database RBAC Permission Matrix</h5>
                <p class="text-muted small mb-0">
                    Toggles persist directly to <code class="rbac-table-code">{{ $tableName }}</code> in your database
                </p>
            </div>
            <div class="d-flex align-items-center gap-2 flex-wrap">
                <div class="position-relative">
                    <i class="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-2.5 text-muted extra-small" aria-hidden="true"></i>
                    <input
                        type="search"
                        id="rbacMatrixFilter"
                        class="form-control form-control-sm rounded-pill ps-4 pe-3 rbac-filter-input"
                        placeholder="Filter capabilities..."
                        aria-label="Filter RBAC capabilities"
                    >
                </div>
                @if(!$canManageRoles)
                    <span class="badge bg-warning-subtle text-warning rounded-pill px-2.5 py-1.5 extra-small fw-bold">
                        <i class="bi bi-lock-fill me-1" aria-hidden="true"></i> Read-Only
                    </span>
                @endif
                <span
                    id="rbacMatrixStatusBadge"
                    class="badge rounded-pill px-3 py-1.5 extra-small fw-bold rbac-live-badge d-inline-flex align-items-center gap-1.5"
                    role="status"
                    aria-live="polite"
                >
                    <span class="rbac-live-dot" aria-hidden="true"></span>
                    <span id="rbacMatrixStatusText">Live Database</span>
                </span>
            </div>
        </div>
    </div>

    <div class="table-responsive">
        <table class="table align-middle mb-0 rbac-matrix-table" aria-label="Live Database RBAC Permission Matrix">
            <thead>
                <tr>
                    <th scope="col" class="ps-4 py-3 text-start rbac-col-capability">Capability</th>
                    @foreach($matrixRoles as $role)
                        <th scope="col" class="py-3 text-center rbac-col-role text-nowrap">
                            {{ strtoupper($role->name) }}
                        </th>
                    @endforeach
                </tr>
            </thead>
            <tbody id="rbacMatrixBody">
                @forelse($matrixPermissions as $permission)
                    @php
                        $capabilityLabel = \Illuminate\Support\Str::title($permission->name);
                    @endphp
                    <tr class="rbac-matrix-row" data-capability="{{ strtolower($capabilityLabel . ' ' . $permission->name) }}">
                        <td class="ps-4 py-3">
                            <div class="fw-semibold text-main rbac-capability-title">{{ $capabilityLabel }}</div>
                            <div class="font-monospace text-muted rbac-capability-slug">{{ $permission->name }}</div>
                        </td>
                        @foreach($matrixRoles as $role)
                            @php
                                $isSuperAdminRole = $role->name === 'Super Admin';
                                $hasPermission = $isSuperAdminRole || isset($rolePermissionMap[$role->id][$permission->id]);
                                $isLocked = !$canManageRoles || $isSuperAdminRole;
                                $checkboxTitle = $isSuperAdminRole
                                    ? 'Super Admin implicitly holds all permissions'
                                    : ($canManageRoles
                                        ? "Toggle {$permission->name} for {$role->name}"
                                        : 'You do not have permission to edit roles');
                            @endphp
                            <td class="py-3 text-center">
                                <div class="d-inline-flex align-items-center justify-content-center">
                                    <input
                                        type="checkbox"
                                        class="rbac-matrix-check"
                                        data-role-id="{{ $role->id }}"
                                        data-role-name="{{ $role->name }}"
                                        data-permission-id="{{ $permission->id }}"
                                        data-permission-name="{{ $permission->name }}"
                                        {{ $hasPermission ? 'checked' : '' }}
                                        {{ $isLocked ? 'disabled' : '' }}
                                        title="{{ $checkboxTitle }}"
                                        aria-label="Toggle {{ $permission->name }} for {{ $role->name }}"
                                    >
                                </div>
                            </td>
                        @endforeach
                    </tr>
                @empty
                    <tr>
                        <td colspan="{{ max(2, $matrixRoles->count() + 1) }}" class="text-center py-5 text-muted small">
                            No RBAC permissions found in the database.
                        </td>
                    </tr>
                @endforelse
                <tr id="rbacMatrixEmptyFilterRow" class="d-none">
                    <td colspan="{{ max(2, $matrixRoles->count() + 1) }}" class="text-center py-4 text-muted small">
                        No capabilities match your filter.
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</div>
