/**
 * XIVIG Projects Management UI (List, Milestones/Members Details, Add & Edit)
 */
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset } from '../core/cms-assets.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import {
    loadAppsState,
    getProjectProgress,
    upsertProjectRecord,
    toggleProjectMilestone,
    addProjectMilestone,
    deleteProjectRecord,
} from '../core/apps-store.js';

const TEAM_MEMBERS = [
    { name: 'Marcus Architect', role: 'Systems Architect', avatar: 'images/avatar-01.jpg' },
    { name: 'Sarah Chen', role: 'Design Lead', avatar: 'images/avatar-02.jpg' },
    { name: 'Julian Vance', role: 'Security Lead', avatar: 'images/avatar-03.jpg' },
    { name: 'Elena Vance', role: 'Product Analytics', avatar: 'images/avatar-jane.jpg' },
    { name: 'Alex Carter', role: 'Principal Engineer', avatar: 'images/avatar-05.jpg' },
];

function statusBadge(status) {
    const map = {
        Active: 'bg-primary-subtle text-primary',
        Completed: 'bg-success-subtle text-success',
        'At Risk': 'bg-danger-subtle text-danger',
        Planned: 'bg-secondary-subtle text-main',
    };
    return `<span class="badge ${map[status] || 'bg-secondary-subtle text-main'} rounded-pill px-2 py-1 fs-11">${escapeHtml(status)}</span>`;
}

export function initProjectListPage() {
    const root = document.getElementById('projectListRoot');
    if (!root) return;

    let statusFilter = 'all';
    let searchQuery = '';

    const render = () => {
        const state = loadAppsState();
        const projects = state.projects || [];
        const totalMilestones = projects.reduce((acc, p) => acc + (p.milestones || []).length, 0);
        const doneMilestones = projects.reduce((acc, p) => acc + (p.milestones || []).filter((m) => m.done).length, 0);
        const avgPct = projects.length
            ? Math.round(projects.reduce((acc, p) => acc + getProjectProgress(p).percent, 0) / projects.length)
            : 0;

        const q = searchQuery.trim().toLowerCase();
        const filtered = projects.filter((p) => {
            if (statusFilter !== 'all' && p.status !== statusFilter) return false;
            if (q && !`${p.name} ${p.client} ${p.status}`.toLowerCase().includes(q)) return false;
            return true;
        });

        root.innerHTML = `
            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                        <div><div class="fs-12 text-muted fw-medium">Total Projects</div><div class="fs-22 fw-bold text-main mt-1" id="prjKpiTotal">${projects.length}</div></div>
                        <span class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-briefcase fs-18"></i></span>
                    </div></div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                        <div><div class="fs-12 text-muted fw-medium">Active Delivery</div><div class="fs-22 fw-bold text-main mt-1">${projects.filter((p) => p.status === 'Active').length}</div></div>
                        <span class="rounded-circle bg-info-subtle text-info d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-kanban fs-18"></i></span>
                    </div></div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                        <div><div class="fs-12 text-muted fw-medium">Milestones Hit</div><div class="fs-22 fw-bold text-main mt-1">${doneMilestones}/${totalMilestones}</div></div>
                        <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-flag-fill fs-18"></i></span>
                    </div></div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                        <div><div class="fs-12 text-muted fw-medium">Portfolio Progress</div><div class="fs-22 fw-bold text-main mt-1">${avgPct}%</div></div>
                        <span class="rounded-circle bg-warning-subtle text-warning d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-speedometer2 fs-18"></i></span>
                    </div></div>
                </div>
            </div>

            <div class="card border rounded-4 mb-4">
                <div class="card-body p-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div class="input-group input-group-sm" style="width: 240px;">
                        <span class="input-group-text"><i class="bi bi-search"></i></span>
                        <input type="search" id="prjSearchInput" class="form-control" placeholder="Search project or client..." value="${escapeHtml(searchQuery)}">
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <select id="prjStatusFilter" class="form-select form-select-sm" style="width: 150px;">
                            <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
                            <option value="Active" ${statusFilter === 'Active' ? 'selected' : ''}>Active</option>
                            <option value="At Risk" ${statusFilter === 'At Risk' ? 'selected' : ''}>At Risk</option>
                            <option value="Completed" ${statusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
                            <option value="Planned" ${statusFilter === 'Planned' ? 'selected' : ''}>Planned</option>
                        </select>
                        <a href="project-add.html" class="btn btn-primary btn-sm rounded-pill px-3"><i class="bi bi-plus-lg me-1"></i>New Project</a>
                    </div>
                </div>
            </div>

            <div class="row g-4" id="prjCardsGrid">
                ${filtered.map((p) => {
                    const prog = getProjectProgress(p);
                    return `
                    <div class="col-md-6 col-xl-4">
                        <div class="card border rounded-4 h-100 d-flex flex-column">
                            <div class="card-body p-4 d-flex flex-column flex-grow-1">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <span class="fs-12 text-primary fw-semibold">${escapeHtml(p.client)}</span>
                                    ${statusBadge(p.status)}
                                </div>
                                <h2 class="h6 fw-bold text-main mb-2">${escapeHtml(p.name)}</h2>
                                <p class="text-muted fs-13 mb-3 flex-grow-1">${escapeHtml(p.description)}</p>

                                <div class="mb-3">
                                    <div class="d-flex justify-content-between fs-11 mb-1">
                                        <span class="text-muted">Milestones (${prog.completed}/${prog.total})</span>
                                        <span class="fw-bold text-main">${prog.percent}%</span>
                                    </div>
                                    <div class="progress rounded-pill" style="height: 7px;">
                                        <div class="progress-bar ${prog.percent === 100 ? 'bg-success' : 'bg-primary'}" style="width: ${prog.percent}%;"></div>
                                    </div>
                                </div>

                                <div class="d-flex align-items-center justify-content-between fs-12 text-muted mb-3">
                                    <span><i class="bi bi-calendar3 me-1"></i>Deadline: ${escapeHtml(p.deadline)}</span>
                                    <span class="fw-semibold text-main">${escapeHtml(p.budget)}</span>
                                </div>

                                <div class="d-flex align-items-center justify-content-between pt-3 border-top">
                                    <div class="d-flex align-items-center">
                                        ${(p.members || []).slice(0, 4).map((m, idx) => `
                                            <img src="${escapeHtml(resolveCmsAsset(m.avatar, 'avatar-01.jpg'))}" alt="${escapeHtml(m.name)}" title="${escapeHtml(m.name)}" class="rounded-circle object-fit-cover border border-2 border-white" width="28" height="28" style="${idx > 0 ? 'margin-left:-8px;' : ''}">
                                        `).join('')}
                                    </div>
                                    <div class="d-flex gap-1">
                                        <a href="project-details.html?id=${encodeURIComponent(p.id)}" class="btn btn-outline-primary btn-sm rounded-pill px-2 py-1 fs-11">Milestones</a>
                                        <a href="project-edit.html?id=${encodeURIComponent(p.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11"><i class="bi bi-pencil"></i></a>
                                        <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-1 fs-11" data-prj-del="${escapeHtml(p.id)}"><i class="bi bi-trash"></i></button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>`;
                }).join('')}
            </div>
        `;

        initRoundedSelects(root);

        const sInput = root.querySelector('#prjSearchInput');
        if (sInput) {
            sInput.addEventListener('input', (e) => {
                searchQuery = e.target.value;
                render();
                const restored = root.querySelector('#prjSearchInput');
                if (restored) {
                    restored.focus();
                    restored.setSelectionRange(restored.value.length, restored.value.length);
                }
            });
        }
        root.querySelector('#prjStatusFilter')?.addEventListener('change', (e) => {
            statusFilter = e.target.value;
            render();
        });
        root.querySelectorAll('[data-prj-del]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const res = await NotificationService.confirm('Delete project?', 'Milestones and member allocations for this project will be removed.');
                if (res?.isConfirmed) {
                    deleteProjectRecord(btn.getAttribute('data-prj-del'));
                    NotificationService.toast('Project deleted.', 'success');
                    render();
                }
            });
        });
    };

    render();
}

export function initProjectDetailsPage() {
    const root = document.getElementById('projectDetailsRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const prjId = params.get('id') || 'prj-1';

    const render = () => {
        const state = loadAppsState();
        const project = (state.projects || []).find((p) => p.id === prjId) || state.projects[0];
        if (!project) {
            root.innerHTML = `<div class="card border rounded-4 p-5 text-center"><h2 class="h5">No projects found</h2><a href="project-add.html" class="btn btn-primary btn-sm rounded-pill mt-2">Create Project</a></div>`;
            return;
        }
        const prog = getProjectProgress(project);

        root.innerHTML = `
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                <a href="project-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-arrow-left me-1"></i>All Projects</a>
                <a href="project-edit.html?id=${encodeURIComponent(project.id)}" class="btn btn-primary btn-sm rounded-pill px-3"><i class="bi bi-pencil-square me-1"></i>Edit Project</a>
            </div>

            <div class="row g-4">
                <div class="col-lg-8">
                    <div class="card border rounded-4 mb-4">
                        <div class="card-body p-4">
                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                <span class="fs-12 text-primary fw-semibold">${escapeHtml(project.client)} &bull; Budget ${escapeHtml(project.budget)}</span>
                                ${statusBadge(project.status)}
                            </div>
                            <h1 class="h3 fw-bold text-main mb-2">${escapeHtml(project.name)}</h1>
                            <p class="text-muted fs-14 mb-4">${escapeHtml(project.description)}</p>

                            <div class="p-3 rounded-4 border mb-4" style="background: var(--bg-subtle);">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <span class="fw-bold fs-13 text-main">Completion Telemetry (${prog.completed}/${prog.total} milestones)</span>
                                    <span class="fw-bold text-primary fs-15" id="prjDetailProgressPct">${prog.percent}%</span>
                                </div>
                                <div class="progress rounded-pill" style="height: 10px;">
                                    <div class="progress-bar ${prog.percent === 100 ? 'bg-success' : 'bg-primary'}" style="width: ${prog.percent}%;"></div>
                                </div>
                            </div>

                            <h2 class="h6 fw-bold text-main mb-3">Interactive Milestones</h2>
                            <div class="d-flex flex-column gap-2 mb-3" id="prjMilestonesList">
                                ${(project.milestones || []).map((ms) => `
                                    <label class="d-flex align-items-center gap-3 p-3 rounded-4 border cursor-pointer">
                                        <input type="checkbox" class="form-check-input mt-0" data-toggle-ms="${escapeHtml(ms.id)}" ${ms.done ? 'checked' : ''}>
                                        <span class="fs-14 ${ms.done ? 'text-decoration-line-through text-muted' : 'fw-medium text-main'}">${escapeHtml(ms.title)}</span>
                                    </label>
                                `).join('')}
                            </div>

                            <form id="prjAddMilestoneForm" class="input-group input-group-sm">
                                <input type="text" id="prjNewMilestoneInput" class="form-control" placeholder="Add new delivery milestone..." required>
                                <button type="submit" class="btn btn-primary px-3">Add Milestone</button>
                            </form>
                        </div>
                    </div>
                </div>

                <div class="col-lg-4">
                    <div class="card border rounded-4">
                        <div class="card-body p-4">
                            <h2 class="h6 fw-bold text-main mb-3">Assigned Members &amp; Deadline</h2>
                            <div class="p-3 rounded-3 border mb-3 fs-13 d-flex justify-content-between" style="background: var(--bg-subtle);">
                                <span class="text-muted">Target Deadline</span>
                                <span class="fw-bold text-main">${escapeHtml(project.deadline)}</span>
                            </div>
                            <div class="d-flex flex-column gap-2 mb-3">
                                ${(project.members || []).map((m) => `
                                    <div class="d-flex align-items-center gap-2 p-2 rounded-3 border">
                                        <img src="${escapeHtml(resolveCmsAsset(m.avatar, 'avatar-01.jpg'))}" alt="${escapeHtml(m.name)}" class="rounded-circle object-fit-cover" width="34" height="34">
                                        <div>
                                            <div class="fw-semibold fs-13 text-main">${escapeHtml(m.name)}</div>
                                            <div class="fs-11 text-muted">${escapeHtml(m.role)}</div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        root.querySelectorAll('[data-toggle-ms]').forEach((chk) => {
            chk.addEventListener('change', () => {
                toggleProjectMilestone(project.id, chk.getAttribute('data-toggle-ms'));
                render();
            });
        });

        root.querySelector('#prjAddMilestoneForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            try {
                addProjectMilestone(project.id, root.querySelector('#prjNewMilestoneInput')?.value);
                NotificationService.toast('Milestone added.', 'success');
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Milestone error', 'warning');
            }
        });
    };

    render();
}

export function initProjectFormPage() {
    const root = document.getElementById('projectFormRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const editId = params.get('id') || '';
    const state = loadAppsState();
    const existing = editId ? (state.projects || []).find((p) => p.id === editId) : null;
    const existingMembers = new Set((existing?.members || [TEAM_MEMBERS[0]]).map((m) => m.name));

    root.innerHTML = `
        <div class="card border rounded-4">
            <div class="card-body p-4">
                <h2 class="h5 fw-bold text-main mb-3">${existing ? `Edit Project: ${escapeHtml(existing.name)}` : 'Create New Project'}</h2>
                <form id="projectEditorForm" class="row g-3">
                    <div class="col-md-6">
                        <label for="prjNameInput" class="form-label fs-13 fw-semibold">Project Name</label>
                        <input type="text" id="prjNameInput" class="form-control" value="${escapeHtml(existing?.name || '')}" required>
                    </div>
                    <div class="col-md-3">
                        <label for="prjClientInput" class="form-label fs-13 fw-semibold">Client / Sponsor</label>
                        <input type="text" id="prjClientInput" class="form-control" value="${escapeHtml(existing?.client || 'Internal Platform')}">
                    </div>
                    <div class="col-md-3">
                        <label for="prjStatusSelect" class="form-label fs-13 fw-semibold">Status</label>
                        <select id="prjStatusSelect" class="form-select">
                            ${['Active', 'Planned', 'At Risk', 'Completed'].map((st) => `<option value="${st}" ${(existing?.status || 'Active') === st ? 'selected' : ''}>${st}</option>`).join('')}
                        </select>
                    </div>
                    <div class="col-md-4">
                        <label for="prjDeadlineInput" class="form-label fs-13 fw-semibold">Target Deadline</label>
                        <input type="date" id="prjDeadlineInput" class="form-control" value="${escapeHtml(existing?.deadline || new Date().toISOString().slice(0, 10))}">
                    </div>
                    <div class="col-md-4">
                        <label for="prjBudgetInput" class="form-label fs-13 fw-semibold">Allocated Budget</label>
                        <input type="text" id="prjBudgetInput" class="form-control" value="${escapeHtml(existing?.budget || '$35,000')}">
                    </div>
                    <div class="col-12">
                        <label for="prjDescInput" class="form-label fs-13 fw-semibold">Scope &amp; Deliverables</label>
                        <textarea id="prjDescInput" class="form-control" rows="2">${escapeHtml(existing?.description || '')}</textarea>
                    </div>
                    <div class="col-12">
                        <div class="form-label fs-13 fw-semibold">Assign Team Members</div>
                        <div class="d-flex flex-wrap gap-2">
                            ${TEAM_MEMBERS.map((m) => `
                                <label class="btn btn-outline-secondary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-2 cursor-pointer">
                                    <input type="checkbox" class="form-check-input mt-0 prj-member-cb" value="${escapeHtml(m.name)}" ${existingMembers.has(m.name) ? 'checked' : ''}>
                                    <span>${escapeHtml(m.name)}</span>
                                </label>
                            `).join('')}
                        </div>
                    </div>
                    ${!existing ? `
                        <div class="col-12">
                            <label for="prjInitialMilestones" class="form-label fs-13 fw-semibold">Initial Milestones (comma-separated)</label>
                            <input type="text" id="prjInitialMilestones" class="form-control" value="Architecture Spec, Core Implementation, QA Verification">
                        </div>
                    ` : ''}
                    <div class="col-12 d-flex gap-2 mt-2">
                        <button type="submit" class="btn btn-primary rounded-pill px-4">${existing ? 'Save Changes' : 'Create Project'}</button>
                        <a href="project-list.html" class="btn btn-outline-secondary rounded-pill px-4">Cancel</a>
                    </div>
                </form>
            </div>
        </div>
    `;

    initRoundedSelects(root);

    root.querySelector('#projectEditorForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            const chosenNames = Array.from(root.querySelectorAll('.prj-member-cb:checked')).map((c) => c.value);
            const members = TEAM_MEMBERS.filter((m) => chosenNames.includes(m.name));
            const msStr = root.querySelector('#prjInitialMilestones')?.value;
            const milestones = msStr
                ? msStr.split(',').map((t, idx) => ({ id: `ms-new-${Date.now()}-${idx}`, title: t.trim(), done: false })).filter((m) => m.title)
                : existing?.milestones;

            const saved = upsertProjectRecord({
                id: existing?.id,
                name: root.querySelector('#prjNameInput')?.value,
                client: root.querySelector('#prjClientInput')?.value,
                status: root.querySelector('#prjStatusSelect')?.value,
                deadline: root.querySelector('#prjDeadlineInput')?.value,
                budget: root.querySelector('#prjBudgetInput')?.value,
                description: root.querySelector('#prjDescInput')?.value,
                members,
                milestones,
            });
            NotificationService.toast(`Project "${saved.name}" saved.`, 'success');
            window.location.href = `project-details.html?id=${encodeURIComponent(saved.id)}`;
        } catch (err) {
            NotificationService.toast(err.message || 'Project save failed.', 'error');
        }
    });
}
