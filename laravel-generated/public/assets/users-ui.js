import{t as e}from"./sweet-alert.js";import{t}from"./security.js";import{r as n,t as r}from"./cms-assets.js";import{t as i}from"./rounded-select.js";import{A as a,E as o,I as s,W as c,b as l,n as u,r as d,t as f}from"./apps-store.js";function p(e){return e===`Active`?`<span class="badge bg-success-subtle text-success rounded-pill px-2 py-1 fs-11">Active</span>`:e===`Suspended`?`<span class="badge bg-danger-subtle text-danger rounded-pill px-2 py-1 fs-11">Suspended</span>`:`<span class="badge bg-warning-subtle text-warning rounded-pill px-2 py-1 fs-11">Pending</span>`}function m(){let r=document.getElementById(`userListRoot`);if(!r)return;let c=`directory`,f=`all`,m=`all`,h=``,g=()=>{let _=l(),v=_.users||[],y=_.invitations||[],b=h.trim().toLowerCase(),x=v.filter(e=>!(f!==`all`&&e.role!==f||m!==`all`&&e.status!==m||b&&!`${e.name} ${e.email} ${e.department} ${e.role}`.toLowerCase().includes(b)));r.innerHTML=`
            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Total Accounts</div><div class="fs-22 fw-bold text-main mt-1" id="usrKpiTotal">${v.length}</div></div>
                    <span class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-people fs-18"></i></span>
                </div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Active Users</div><div class="fs-22 fw-bold text-main mt-1">${v.filter(e=>e.status===`Active`).length}</div></div>
                    <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-person-check fs-18"></i></span>
                </div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Suspended</div><div class="fs-22 fw-bold text-main mt-1">${v.filter(e=>e.status===`Suspended`).length}</div></div>
                    <span class="rounded-circle bg-danger-subtle text-danger d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-person-slash fs-18"></i></span>
                </div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Pending Invites</div><div class="fs-22 fw-bold text-main mt-1" id="usrKpiInvites">${y.length}</div></div>
                    <span class="rounded-circle bg-warning-subtle text-warning d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-envelope-plus fs-18"></i></span>
                </div></div></div>
            </div>

            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <ul class="nav nav-pills gap-2">
                    <li class="nav-item"><button type="button" class="nav-link rounded-pill px-3 ${c===`directory`?`active`:``}" data-usr-tab="directory">Users &amp; Permissions</button></li>
                    <li class="nav-item"><button type="button" class="nav-link rounded-pill px-3 ${c===`invites`?`active`:``}" data-usr-tab="invites">Invitations (${y.length})</button></li>
                </ul>
                <a href="user-add.html" class="btn btn-primary btn-sm rounded-pill px-3"><i class="bi bi-person-plus me-1"></i>Add User</a>
            </div>

            ${c===`directory`?`
                <div class="card border rounded-4 overflow-hidden">
                    <div class="p-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div class="input-group input-group-sm" style="width: 240px;">
                            <span class="input-group-text"><i class="bi bi-search"></i></span>
                            <input type="search" id="usrSearchInput" class="form-control" placeholder="Search name, email, role..." value="${t(h)}">
                        </div>
                        <div class="d-flex gap-2">
                            <select id="usrRoleFilter" class="form-select form-select-sm" style="width: 140px;">
                                <option value="all" ${f===`all`?`selected`:``}>All Roles</option>
                                ${Object.keys(u).map(e=>`<option value="${e}" ${f===e?`selected`:``}>${e}</option>`).join(``)}
                            </select>
                            <select id="usrStatusFilter" class="form-select form-select-sm" style="width: 140px;">
                                <option value="all" ${m===`all`?`selected`:``}>All Statuses</option>
                                <option value="Active" ${m===`Active`?`selected`:``}>Active</option>
                                <option value="Suspended" ${m===`Suspended`?`selected`:``}>Suspended</option>
                            </select>
                        </div>
                    </div>
                    <div class="table-responsive">
                        <table class="table align-middle mb-0">
                            <thead><tr><th>User</th><th>Role</th><th>Permissions</th><th>Status</th><th class="text-end">Actions</th></tr></thead>
                            <tbody>
                                ${x.map(e=>`
                                    <tr>
                                        <td>
                                            <div class="d-flex align-items-center gap-2">
                                                <img src="${t(n(e.avatar,`avatar-01.jpg`))}" alt="${t(e.name)}" class="rounded-circle object-fit-cover" width="34" height="34">
                                                <div>
                                                    <div class="fw-semibold fs-13 text-main">${t(e.name)}</div>
                                                    <div class="fs-11 text-muted">${t(e.email)}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td><span class="badge bg-primary-subtle text-primary rounded-pill text-uppercase fs-11">${t(e.role)}</span></td>
                                        <td>
                                            <div class="d-flex flex-wrap gap-1">${(e.permissions||[]).slice(0,4).map(e=>`<span class="badge bg-secondary-subtle text-main rounded-pill fs-10 fw-normal">${t(e)}</span>`).join(``)}${(e.permissions||[]).length>4?`<span class="fs-11 text-muted">+${e.permissions.length-4}</span>`:``}</div>
                                        </td>
                                        <td>${p(e.status)}</td>
                                        <td class="text-end text-nowrap">
                                            <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11" data-usr-toggle="${t(e.id)}">${e.status===`Active`?`Suspend`:`Activate`}</button>
                                            <a href="user-details.html?id=${encodeURIComponent(e.id)}" class="btn btn-outline-primary btn-sm rounded-pill px-2 py-1 fs-11">Inspect</a>
                                            <a href="user-edit.html?id=${encodeURIComponent(e.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11"><i class="bi bi-pencil"></i></a>
                                        </td>
                                    </tr>
                                `).join(``)}
                            </tbody>
                        </table>
                    </div>
                </div>
            `:`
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
                                            ${Object.keys(u).map(e=>`<option value="${e}">${e}</option>`).join(``)}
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
                                ${y.length===0?`<div class="text-muted fs-13">No pending invitations.</div>`:`
                                    <div class="d-flex flex-column gap-2">
                                        ${y.map(e=>`
                                            <div class="p-3 rounded-4 border d-flex flex-wrap justify-content-between align-items-center gap-2">
                                                <div>
                                                    <div class="fw-semibold fs-13 text-main">${t(e.email)}</div>
                                                    <div class="fs-11 text-muted">Role: ${t(e.role)} &bull; Sent ${t(e.sentAt)}</div>
                                                </div>
                                                <div class="d-flex gap-1">
                                                    <button type="button" class="btn btn-outline-success btn-sm rounded-pill px-2 py-1 fs-11" data-inv-accept="${t(e.id)}">Accept (Demo)</button>
                                                    <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-1 fs-11" data-inv-revoke="${t(e.id)}">Revoke</button>
                                                </div>
                                            </div>
                                        `).join(``)}
                                    </div>
                                `}
                            </div>
                        </div>
                    </div>
                </div>
            `}
        `,i(r),r.querySelectorAll(`[data-usr-tab]`).forEach(e=>{e.addEventListener(`click`,()=>{c=e.getAttribute(`data-usr-tab`)||`directory`,g()})});let S=r.querySelector(`#usrSearchInput`);S&&S.addEventListener(`input`,e=>{h=e.target.value,g();let t=r.querySelector(`#usrSearchInput`);t&&(t.focus(),t.setSelectionRange(t.value.length,t.value.length))}),r.querySelector(`#usrRoleFilter`)?.addEventListener(`change`,e=>{f=e.target.value,g()}),r.querySelector(`#usrStatusFilter`)?.addEventListener(`change`,e=>{m=e.target.value,g()}),r.querySelectorAll(`[data-usr-toggle]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=s(t.getAttribute(`data-usr-toggle`));e.toast(`${n.name} is now ${n.status}.`,`info`),g()})}),r.querySelector(`#usrInviteForm`)?.addEventListener(`submit`,t=>{t.preventDefault();try{let t=a(r.querySelector(`#usrInviteEmail`)?.value,r.querySelector(`#usrInviteRole`)?.value);e.toast(`Invitation sent to ${t.email}.`,`success`),g()}catch(t){e.toast(t.message||`Invite failed.`,`error`)}}),r.querySelectorAll(`[data-inv-accept]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=d(t.getAttribute(`data-inv-accept`));e.toast(`Activated "${n.name}".`,`success`),g()})}),r.querySelectorAll(`[data-inv-revoke]`).forEach(t=>{t.addEventListener(`click`,()=>{o(t.getAttribute(`data-inv-revoke`)),e.toast(`Invitation revoked.`,`success`),g()})})};g()}function h(){let e=document.getElementById(`userDetailsRoot`);if(!e)return;let r=new URLSearchParams(window.location.search).get(`id`)||`usr-1`,i=(l().users||[]).find(e=>e.id===r)||l().users[0];i&&(e.innerHTML=`
        <div class="d-flex justify-content-between align-items-center mb-4">
            <a href="user-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-arrow-left me-1"></i>Back to Users</a>
            <a href="user-edit.html?id=${encodeURIComponent(i.id)}" class="btn btn-primary btn-sm rounded-pill px-3">Edit Role &amp; Permissions</a>
        </div>
        <div class="card border rounded-4">
            <div class="card-body p-4">
                <div class="d-flex flex-wrap align-items-center gap-3 mb-4">
                    <img src="${t(n(i.avatar,`avatar-01.jpg`))}" alt="${t(i.name)}" class="rounded-circle object-fit-cover" width="64" height="64">
                    <div>
                        <h1 class="h4 fw-bold text-main mb-1">${t(i.name)}</h1>
                        <div class="fs-13 text-muted">${t(i.email)} &bull; ${t(i.department)}</div>
                    </div>
                    <div class="ms-auto d-flex gap-2">${p(i.status)}<span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1 text-uppercase">${t(i.role)}</span></div>
                </div>
                <h2 class="h6 fw-bold text-main mb-2">Granted Capabilities</h2>
                <div class="d-flex flex-wrap gap-2">
                    ${f.map(e=>{let n=(i.permissions||[]).includes(e);return`<span class="badge ${n?`bg-success-subtle text-success`:`bg-secondary-subtle text-muted`} rounded-pill px-3 py-2 fs-12"><i class="bi ${n?`bi-check-circle-fill`:`bi-dash-circle`} me-1"></i>${t(e)}</span>`}).join(``)}
                </div>
            </div>
        </div>
    `)}function g(){let n=document.getElementById(`userFormRoot`);if(!n)return;let a=new URLSearchParams(window.location.search).get(`id`)||``,o=a?(l().users||[]).find(e=>e.id===a):null,s=new Set(o?.permissions||u.developer);n.innerHTML=`
        <div class="card border rounded-4">
            <div class="card-body p-4">
                <h2 class="h5 fw-bold text-main mb-3">${o?`Edit User: ${t(o.name)}`:`Add Workspace User`}</h2>
                <form id="userEditorForm" class="row g-3">
                    <div class="col-md-6">
                        <label for="usrNameInput" class="form-label fs-13 fw-semibold">Full Name</label>
                        <input type="text" id="usrNameInput" class="form-control" value="${t(o?.name||``)}" required>
                    </div>
                    <div class="col-md-6">
                        <label for="usrEmailInput" class="form-label fs-13 fw-semibold">Email Address</label>
                        <input type="email" id="usrEmailInput" class="form-control" value="${t(o?.email||``)}" required>
                    </div>
                    <div class="col-md-4">
                        <label for="usrRoleSelect" class="form-label fs-13 fw-semibold">RBAC Role</label>
                        <select id="usrRoleSelect" class="form-select">
                            ${Object.keys(u).map(e=>`<option value="${e}" ${(o?.role||`developer`)===e?`selected`:``}>${e}</option>`).join(``)}
                        </select>
                    </div>
                    <div class="col-md-4">
                        <label for="usrStatusSelect" class="form-label fs-13 fw-semibold">Account Status</label>
                        <select id="usrStatusSelect" class="form-select">
                            ${[`Active`,`Suspended`,`Pending`].map(e=>`<option value="${e}" ${(o?.status||`Active`)===e?`selected`:``}>${e}</option>`).join(``)}
                        </select>
                    </div>
                    <div class="col-md-4">
                        <label for="usrDeptInput" class="form-label fs-13 fw-semibold">Department</label>
                        <input type="text" id="usrDeptInput" class="form-control" value="${t(o?.department||`Engineering`)}">
                    </div>
                    <div class="col-md-4">
                        <label for="usrAvatarSelect" class="form-label fs-13 fw-semibold">Avatar Preset</label>
                        <select id="usrAvatarSelect" class="form-select">
                            ${r.map((e,n)=>`<option value="${t(e)}" ${o?.avatar===e?`selected`:``}>Avatar ${n+1}</option>`).join(``)}
                        </select>
                    </div>
                    <div class="col-12">
                        <div class="form-label fs-13 fw-semibold">Granular Permissions Matrix</div>
                        <div class="d-flex flex-wrap gap-2">
                            ${f.map(e=>`
                                <label class="btn btn-outline-secondary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-2 cursor-pointer">
                                    <input type="checkbox" class="form-check-input mt-0 usr-perm-cb" value="${t(e)}" ${s.has(e)?`checked`:``}>
                                    <span>${t(e)}</span>
                                </label>
                            `).join(``)}
                        </div>
                    </div>
                    <div class="col-12 d-flex gap-2 mt-2">
                        <button type="submit" class="btn btn-primary rounded-pill px-4">${o?`Update User`:`Create User`}</button>
                        <a href="user-list.html" class="btn btn-outline-secondary rounded-pill px-4">Cancel</a>
                    </div>
                </form>
            </div>
        </div>
    `,i(n),n.querySelector(`#usrRoleSelect`)?.addEventListener(`change`,e=>{let t=new Set(u[e.target.value]||u.viewer);n.querySelectorAll(`.usr-perm-cb`).forEach(e=>{e.checked=t.has(e.value)})}),n.querySelector(`#userEditorForm`)?.addEventListener(`submit`,t=>{t.preventDefault();try{let t=Array.from(n.querySelectorAll(`.usr-perm-cb:checked`)).map(e=>e.value),r=c({id:o?.id,name:n.querySelector(`#usrNameInput`)?.value,email:n.querySelector(`#usrEmailInput`)?.value,role:n.querySelector(`#usrRoleSelect`)?.value,status:n.querySelector(`#usrStatusSelect`)?.value,department:n.querySelector(`#usrDeptInput`)?.value,avatar:n.querySelector(`#usrAvatarSelect`)?.value,permissions:t});e.toast(`Saved user "${r.name}".`,`success`),window.location.href=`user-details.html?id=${encodeURIComponent(r.id)}`}catch(t){e.toast(t.message||`User save failed.`,`error`)}})}export{h as initUserDetailsPage,g as initUserFormPage,m as initUserListPage};