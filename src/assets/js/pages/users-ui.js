/**
 * XIVIG Users, Roles, Permissions & Invitations UI
 */
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset, CMS_AVATAR_OPTIONS } from '../core/cms-assets.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import {
    ROLE_PERMISSIONS,
    PERMISSION_LABELS,
    loadAppsState,
    upsertUserAccount,
    toggleUserAccountStatus,
    sendUserInvitation,
    acceptUserInvitation,
    revokeUserInvitation,
} from '../core/apps-store.js';

function statusPill(st) {
    if (st === 'Active') return '<span class="badge bg-success-subtle text-success rounded-pill px-2 py-1 fs-11">Active</span>';
    if (st === 'Suspended') return '<span class="badge bg-danger-subtle text-danger rounded-pill px-2 py-1 fs-11">Suspended</span>';
    return '<span class="badge bg-warning-subtle text-warning rounded-pill px-2 py-1 fs-11">Pending</span>';
}

export function initUserListPage() {
    const root = document.getElementById('userListRoot');
    if (!root) return;

    let activeTab = 'directory';
    let roleFilter = 'all';
    let statusFilter = 'all';
    let searchQuery = '';

    const render = () => {
        const state = loadAppsState();
        const users = state.users || [];
        const invitations = state.invitations || [];
        const q = searchQuery.trim().toLowerCase();

        const filtered = users.filter((u) => {
            if (roleFilter !== 'all' && u.role !== roleFilter) return false;
            if (statusFilter !== 'all' && u.status !== statusFilter) return false;
            if (q && !`${u.name} ${u.email} ${u.department} ${u.role}`.toLowerCase().includes(q)) return false;
            return true;
        });

        root.innerHTML = `
            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Total Accounts</div><div class="fs-22 fw-bold text-main mt-1" id="usrKpiTotal">${users.length}</div></div>
                    <span class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-people fs-18"></i></span>
                </div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Active Users</div><div class="fs-22 fw-bold text-main mt-1">${users.filter((u) => u.status === 'Active').length}</div></div>
                    <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-person-check fs-18"></i></span>
                </div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Suspended</div><div class="fs-22 fw-bold text-main mt-1">${users.filter((u) => u.status === 'Suspended').length}</div></div>
                    <span class="rounded-circle bg-danger-subtle text-danger d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-person-slash fs-18"></i></span>
                </div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Pending Invites</div><div class="fs-22 fw-bold text-main mt-1" id="usrKpiInvites">${invitations.length}</div></div>
                    <span class="rounded-circle bg-warning-subtle text-warning d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-envelope-plus fs-18"></i></span>
                </div></div></div>
            </div>

            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <ul class="nav nav-pills gap-2">
                    <li class="nav-item"><button type="button" class="nav-link rounded-pill px-3 ${activeTab === 'directory' ? 'active' : ''}" data-usr-tab="directory">Users &amp; Permissions</button></li>
                    <li class="nav-item"><button type="button" class="nav-link rounded-pill px-3 ${activeTab === 'invites' ? 'active' : ''}" data-usr-tab="invites">Invitations (${invitations.length})</button></li>
                </ul>
                <a href="user-add.html" class="btn btn-primary btn-sm rounded-pill px-3"><i class="bi bi-person-plus me-1"></i>Add User</a>
            </div>

            ${activeTab === 'directory' ? `
                <div class="card border rounded-4 overflow-hidden">
                    <div class="p-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div class="input-group input-group-sm" style="width: 240px;">
                            <span class="input-group-text"><i class="bi bi-search"></i></span>
                            <input type="search" id="usrSearchInput" class="form-control" placeholder="Search name, email, role..." value="${escapeHtml(searchQuery)}">
                        </div>
                        <div class="d-flex gap-2">
                            <select id="usrRoleFilter" class="form-select form-select-sm" style="width: 140px;">
                                <option value="all" ${roleFilter === 'all' ? 'selected' : ''}>All Roles</option>
                                ${Object.keys(ROLE_PERMISSIONS).map((r) => `<option value="${r}" ${roleFilter === r ? 'selected' : ''}>${r}</option>`).join('')}
                            </select>
                            <select id="usrStatusFilter" class="form-select form-select-sm" style="width: 140px;">
                                <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
                                <option value="Active" ${statusFilter === 'Active' ? 'selected' : ''}>Active</option>
                                <option value="Suspended" ${statusFilter === 'Suspended' ? 'selected' : ''}>Suspended</option>
                            </select>
                        </div>
                    </div>
                    <div class="table-responsive">
                        <table class="table align-middle mb-0">
                            <thead><tr><th>User</th><th>Role</th><th>Permissions</th><th>Status</th><th class="text-end">Actions</th></tr></thead>
                            <tbody>
                                ${filtered.map((u) => `
                                    <tr>
                                        <td>
                                            <div class="d-flex align-items-center gap-2">
                                                <img src="${escapeHtml(resolveCmsAsset(u.avatar, 'avatar-01.jpg'))}" alt="${escapeHtml(u.name)}" class="rounded-circle object-fit-cover" width="34" height="34">
                                                <div>
                                                    <div class="fw-semibold fs-13 text-main">${escapeHtml(u.name)}</div>
                                                    <div class="fs-11 text-muted">${escapeHtml(u.email)}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td><span class="badge bg-primary-subtle text-primary rounded-pill text-uppercase fs-11">${escapeHtml(u.role)}</span></td>
                                        <td>
                                            <div class="d-flex flex-wrap gap-1">${(u.permissions || []).slice(0, 4).map((p) => `<span class="badge bg-secondary-subtle text-main rounded-pill fs-10 fw-normal">${escapeHtml(p)}</span>`).join('')}${(u.permissions || []).length > 4 ? `<span class="fs-11 text-muted">+${u.permissions.length - 4}</span>` : ''}</div>
                                        </td>
                                        <td>${statusPill(u.status)}</td>
                                        <td class="text-end text-nowrap">
                                            <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11" data-usr-toggle="${escapeHtml(u.id)}">${u.status === 'Active' ? 'Suspend' : 'Activate'}</button>
                                            <a href="user-details.html?id=${encodeURIComponent(u.id)}" class="btn btn-outline-primary btn-sm rounded-pill px-2 py-1 fs-11">Inspect</a>
                                            <a href="user-edit.html?id=${encodeURIComponent(u.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11"><i class="bi bi-pencil"></i></a>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            ` : `
                <div class="row g-4">
                    <div class="col-lg-5">
                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Send Workspace Invitation</h2>
                                <form id="usrInviteForm">
                                    <div class="mb-3">
                                        <label for="usrInviteEmail" class="form-label fs-12 fw-semibold">Invitee Email</label>
                                        <input type="email" id="usrInviteEmail" class="form-control form-control-sm" placeholder="engineer@company.com" required>
                                    </div>
                                    <div class="mb-3">
                                        <label for="usrInviteRole" class="form-label fs-12 fw-semibold">Assigned Role</label>
                                        <select id="usrInviteRole" class="form-select form-select-sm">
                                            ${Object.keys(ROLE_PERMISSIONS).map((r) => `<option value="${r}">${r}</option>`).join('')}
                                        </select>
                                    </div>
                                    <button type="submit" class="btn btn-primary btn-sm rounded-pill w-100" id="usrSendInviteBtn">Send Invitation</button>
                                </form>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-7">
                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Pending Invitations</h2>
                                ${invitations.length === 0 ? `<div class="text-muted fs-13">No pending invitations.</div>` : `
                                    <div class="d-flex flex-column gap-2">
                                        ${invitations.map((inv) => `
                                            <div class="p-3 rounded-4 border d-flex flex-wrap justify-content-between align-items-center gap-2">
                                                <div>
                                                    <div class="fw-semibold fs-13 text-main">${escapeHtml(inv.email)}</div>
                                                    <div class="fs-11 text-muted">Role: ${escapeHtml(inv.role)} &bull; Sent ${escapeHtml(inv.sentAt)}</div>
                                                </div>
                                                <div class="d-flex gap-1">
                                                    <button type="button" class="btn btn-outline-success btn-sm rounded-pill px-2 py-1 fs-11" data-inv-accept="${escapeHtml(inv.id)}">Accept (Demo)</button>
                                                    <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-1 fs-11" data-inv-revoke="${escapeHtml(inv.id)}">Revoke</button>
                                                </div>
                                            </div>
                                        `).join('')}
                                    </div>
                                `}
                            </div>
                        </div>
                    </div>
                </div>
            `}
        `;

        initRoundedSelects(root);

        root.querySelectorAll('[data-usr-tab]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeTab = btn.getAttribute('data-usr-tab') || 'directory';
                render();
            });
        });

        const sInput = root.querySelector('#usrSearchInput');
        if (sInput) {
            sInput.addEventListener('input', (e) => {
                searchQuery = e.target.value;
                render();
                const restored = root.querySelector('#usrSearchInput');
                if (restored) {
                    restored.focus();
                    restored.setSelectionRange(restored.value.length, restored.value.length);
                }
            });
        }
        root.querySelector('#usrRoleFilter')?.addEventListener('change', (e) => { roleFilter = e.target.value; render(); });
        root.querySelector('#usrStatusFilter')?.addEventListener('change', (e) => { statusFilter = e.target.value; render(); });

        root.querySelectorAll('[data-usr-toggle]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const updated = toggleUserAccountStatus(btn.getAttribute('data-usr-toggle'));
                NotificationService.toast(`${updated.name} is now ${updated.status}.`, 'info');
                render();
            });
        });

        root.querySelector('#usrInviteForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            try {
                const inv = sendUserInvitation(root.querySelector('#usrInviteEmail')?.value, root.querySelector('#usrInviteRole')?.value);
                NotificationService.toast(`Invitation sent to ${inv.email}.`, 'success');
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Invite failed.', 'error');
            }
        });

        root.querySelectorAll('[data-inv-accept]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const user = acceptUserInvitation(btn.getAttribute('data-inv-accept'));
                NotificationService.toast(`Activated "${user.name}".`, 'success');
                render();
            });
        });

        root.querySelectorAll('[data-inv-revoke]').forEach((btn) => {
            btn.addEventListener('click', () => {
                revokeUserInvitation(btn.getAttribute('data-inv-revoke'));
                NotificationService.toast('Invitation revoked.', 'success');
                render();
            });
        });
    };

    render();
}

export function initUserDetailsPage() {
    const root = document.getElementById('userDetailsRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const uid = params.get('id') || 'usr-1';
    const user = (loadAppsState().users || []).find((u) => u.id === uid) || loadAppsState().users[0];
    if (!user) return;

    root.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4">
            <a href="user-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-arrow-left me-1"></i>Back to Users</a>
            <a href="user-edit.html?id=${encodeURIComponent(user.id)}" class="btn btn-primary btn-sm rounded-pill px-3">Edit Role &amp; Permissions</a>
        </div>
        <div class="card border rounded-4">
            <div class="card-body p-4">
                <div class="d-flex flex-wrap align-items-center gap-3 mb-4">
                    <img src="${escapeHtml(resolveCmsAsset(user.avatar, 'avatar-01.jpg'))}" alt="${escapeHtml(user.name)}" class="rounded-circle object-fit-cover" width="64" height="64">
                    <div>
                        <h1 class="h4 fw-bold text-main mb-1">${escapeHtml(user.name)}</h1>
                        <div class="fs-13 text-muted">${escapeHtml(user.email)} &bull; ${escapeHtml(user.department)}</div>
                    </div>
                    <div class="ms-auto d-flex gap-2">${statusPill(user.status)}<span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1 text-uppercase">${escapeHtml(user.role)}</span></div>
                </div>
                <h2 class="h6 fw-bold text-main mb-2">Granted Capabilities</h2>
                <div class="d-flex flex-wrap gap-2">
                    ${PERMISSION_LABELS.map((p) => {
                        const has = (user.permissions || []).includes(p);
                        return `<span class="badge ${has ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-muted'} rounded-pill px-3 py-2 fs-12"><i class="bi ${has ? 'bi-check-circle-fill' : 'bi-dash-circle'} me-1"></i>${escapeHtml(p)}</span>`;
                    }).join('')}
                </div>
            </div>
        </div>
    `;
}

export function initUserFormPage() {
    const root = document.getElementById('userFormRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const editId = params.get('id') || '';
    const existing = editId ? (loadAppsState().users || []).find((u) => u.id === editId) : null;
    const activePerms = new Set(existing?.permissions || ROLE_PERMISSIONS.developer);

    root.innerHTML = `
        <div class="card border rounded-4">
            <div class="card-body p-4">
                <h2 class="h5 fw-bold text-main mb-3">${existing ? `Edit User: ${escapeHtml(existing.name)}` : 'Add Workspace User'}</h2>
                <form id="userEditorForm" class="row g-3">
                    <div class="col-md-6">
                        <label for="usrNameInput" class="form-label fs-13 fw-semibold">Full Name</label>
                        <input type="text" id="usrNameInput" class="form-control" value="${escapeHtml(existing?.name || '')}" required>
                    </div>
                    <div class="col-md-6">
                        <label for="usrEmailInput" class="form-label fs-13 fw-semibold">Email Address</label>
                        <input type="email" id="usrEmailInput" class="form-control" value="${escapeHtml(existing?.email || '')}" required>
                    </div>
                    <div class="col-md-4">
                        <label for="usrRoleSelect" class="form-label fs-13 fw-semibold">RBAC Role</label>
                        <select id="usrRoleSelect" class="form-select">
                            ${Object.keys(ROLE_PERMISSIONS).map((r) => `<option value="${r}" ${(existing?.role || 'developer') === r ? 'selected' : ''}>${r}</option>`).join('')}
                        </select>
                    </div>
                    <div class="col-md-4">
                        <label for="usrStatusSelect" class="form-label fs-13 fw-semibold">Account Status</label>
                        <select id="usrStatusSelect" class="form-select">
                            ${['Active', 'Suspended', 'Pending'].map((st) => `<option value="${st}" ${(existing?.status || 'Active') === st ? 'selected' : ''}>${st}</option>`).join('')}
                        </select>
                    </div>
                    <div class="col-md-4">
                        <label for="usrDeptInput" class="form-label fs-13 fw-semibold">Department</label>
                        <input type="text" id="usrDeptInput" class="form-control" value="${escapeHtml(existing?.department || 'Engineering')}">
                    </div>
                    <div class="col-md-4">
                        <label for="usrAvatarSelect" class="form-label fs-13 fw-semibold">Avatar Preset</label>
                        <select id="usrAvatarSelect" class="form-select">
                            ${CMS_AVATAR_OPTIONS.map((a, idx) => `<option value="${escapeHtml(a)}" ${existing?.avatar === a ? 'selected' : ''}>Avatar ${idx + 1}</option>`).join('')}
                        </select>
                    </div>
                    <div class="col-12">
                        <div class="form-label fs-13 fw-semibold">Granular Permissions Matrix</div>
                        <div class="d-flex flex-wrap gap-2">
                            ${PERMISSION_LABELS.map((p) => `
                                <label class="btn btn-outline-secondary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-2 cursor-pointer">
                                    <input type="checkbox" class="form-check-input mt-0 usr-perm-cb" value="${escapeHtml(p)}" ${activePerms.has(p) ? 'checked' : ''}>
                                    <span>${escapeHtml(p)}</span>
                                </label>
                            `).join('')}
                        </div>
                    </div>
                    <div class="col-12 d-flex gap-2 mt-2">
                        <button type="submit" class="btn btn-primary rounded-pill px-4">${existing ? 'Update User' : 'Create User'}</button>
                        <a href="user-list.html" class="btn btn-outline-secondary rounded-pill px-4">Cancel</a>
                    </div>
                </form>
            </div>
        </div>
    `;

    initRoundedSelects(root);

    root.querySelector('#usrRoleSelect')?.addEventListener('change', (e) => {
        const defaults = new Set(ROLE_PERMISSIONS[e.target.value] || ROLE_PERMISSIONS.viewer);
        root.querySelectorAll('.usr-perm-cb').forEach((cb) => {
            cb.checked = defaults.has(cb.value);
        });
    });

    root.querySelector('#userEditorForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            const perms = Array.from(root.querySelectorAll('.usr-perm-cb:checked')).map((c) => c.value);
            const saved = upsertUserAccount({
                id: existing?.id,
                name: root.querySelector('#usrNameInput')?.value,
                email: root.querySelector('#usrEmailInput')?.value,
                role: root.querySelector('#usrRoleSelect')?.value,
                status: root.querySelector('#usrStatusSelect')?.value,
                department: root.querySelector('#usrDeptInput')?.value,
                avatar: root.querySelector('#usrAvatarSelect')?.value,
                permissions: perms,
            });
            NotificationService.toast(`Saved user "${saved.name}".`, 'success');
            window.location.href = `user-details.html?id=${encodeURIComponent(saved.id)}`;
        } catch (err) {
            NotificationService.toast(err.message || 'User save failed.', 'error');
        }
    });
}
