/**
 * XIVIG Projects Management UI (Full Portfolio List, Details Workspace, Create/Edit, Timeline & Live Budget Telemetry)
 */
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset } from '../core/cms-assets.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import {
    loadAppsState,
    getProjectProgress,
    parseBudgetNumber,
    formatBudgetCurrency,
    upsertProjectRecord,
    updateProjectStatus,
    toggleProjectMilestone,
    addProjectMilestone,
    deleteProjectMilestone,
    addProjectActivityNote,
    duplicateProjectRecord,
    deleteProjectRecord,
} from '../core/apps-store.js';

export const TEAM_MEMBERS = Object.freeze([
    { name: 'Marcus Architect', role: 'Systems Architect', avatar: 'images/avatar-01.jpg' },
    { name: 'Sarah Chen', role: 'Design Lead', avatar: 'images/avatar-02.jpg' },
    { name: 'Julian Vance', role: 'Security Lead', avatar: 'images/avatar-03.jpg' },
    { name: 'Elena Vance', role: 'Product Analytics', avatar: 'images/avatar-jane.jpg' },
    { name: 'Alex Carter', role: 'Principal Engineer', avatar: 'images/avatar-05.jpg' },
]);

export const PROJECT_STATUSES = Object.freeze(['Active', 'At Risk', 'Planned', 'Completed']);
export const PROJECT_PRIORITIES = Object.freeze(['Critical', 'High', 'Medium', 'Low']);
export const PROJECT_CATEGORIES = Object.freeze(['Design Systems', 'E-Commerce', 'Security', 'Infrastructure', 'Mobile UI', 'Analytics', 'Engineering']);

export function statusBadge(status) {
    const map = {
        Active: 'bg-primary-subtle text-primary',
        Completed: 'bg-success-subtle text-success',
        'At Risk': 'bg-danger-subtle text-danger',
        Planned: 'bg-secondary-subtle text-main',
    };
    return `<span class="badge ${map[status] || 'bg-secondary-subtle text-main'} rounded-pill px-2 py-1 fs-11">${escapeHtml(status)}</span>`;
}

export function priorityBadge(priority = 'Medium') {
    const map = {
        Critical: 'bg-danger-subtle text-danger',
        High: 'bg-warning-subtle text-warning',
        Medium: 'bg-info-subtle text-info',
        Low: 'bg-secondary-subtle text-secondary',
    };
    return `<span class="badge ${map[priority] || 'bg-secondary-subtle text-secondary'} rounded-pill px-2 py-1 fs-11">${escapeHtml(priority)}</span>`;
}

export function daysUntilDate(dateStr) {
    if (!dateStr) return null;
    const target = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((target - today) / 86400000);
}

export function deadlineBadge(project) {
    if (!project?.deadline) return '';
    if (project.status === 'Completed') {
        return `<span class="fs-11 text-success fw-semibold"><i class="bi bi-check2-circle me-1"></i>Delivered</span>`;
    }
    const diff = daysUntilDate(project.deadline);
    if (diff === null) return '';
    if (diff < 0) return `<span class="fs-11 text-danger fw-semibold">${Math.abs(diff)}d overdue</span>`;
    if (diff <= 5) return `<span class="fs-11 text-warning fw-semibold">${diff}d left</span>`;
    return `<span class="fs-11 text-muted">${diff}d left</span>`;
}

export function getBudgetMetrics(project) {
    const allocated = parseBudgetNumber(project?.budget);
    const spent = parseBudgetNumber(project?.spent);
    const remaining = Math.max(0, allocated - spent);
    const burnPct = allocated > 0 ? Math.min(100, Math.round((spent / allocated) * 100)) : 0;
    return { allocated, spent, remaining, burnPct };
}

function csvCell(value) {
    const raw = String(value ?? '');
    const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${neutralized.replace(/"/g, '""')}"`;
}

export function exportProjectsCsv(projects, filename = 'xivig-projects-portfolio.csv') {
    const rows = [
        ['ID', 'Project Name', 'Client', 'Category', 'Priority', 'Status', 'Start Date', 'Deadline', 'Allocated ($)', 'Spent ($)', 'Progress (%)', 'Milestones'],
        ...projects.map((p) => {
            const prog = getProjectProgress(p);
            const fin = getBudgetMetrics(p);
            return [
                p.id,
                p.name,
                p.client,
                p.category || 'Engineering',
                p.priority || 'Medium',
                p.status,
                p.startDate || '',
                p.deadline || '',
                fin.allocated,
                fin.spent,
                prog.percent,
                `${prog.completed}/${prog.total}`,
            ];
        }),
    ];
    const csv = rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

function renderAvatarStack(members = []) {
    return `<div class="d-flex align-items-center">${members.slice(0, 4).map((m, idx) => `<img src="${escapeHtml(resolveCmsAsset(m.avatar, 'avatar-01.jpg'))}" alt="${escapeHtml(m.name)}" title="${escapeHtml(m.name)}" class="rounded-circle object-fit-cover border border-2 border-white" width="28" height="28" style="${idx > 0 ? 'margin-left:-8px;' : ''}">`).join('')}</div>`;
}

function renderListCard(p) {
    const prog = getProjectProgress(p);
    const fin = getBudgetMetrics(p);
    return `
    <div class="col-md-6 col-xl-4">
        <div class="card border rounded-4 h-100 d-flex flex-column">
            <div class="card-body p-4 d-flex flex-column flex-grow-1">
                <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
                    <span class="fs-12 text-primary fw-semibold text-truncate">${escapeHtml(p.client)} &bull; ${escapeHtml(p.category || 'Engineering')}</span>
                    <div class="d-flex align-items-center gap-1 flex-shrink-0">
                        ${priorityBadge(p.priority)}
                        ${statusBadge(p.status)}
                    </div>
                </div>
                <h2 class="h6 fw-bold text-main mb-2"><a href="project-details.html?id=${encodeURIComponent(p.id)}" class="text-main text-decoration-none">${escapeHtml(p.name)}</a></h2>
                <p class="text-muted fs-13 mb-3 flex-grow-1">${escapeHtml(p.description)}</p>

                <div class="mb-3">
                    <div class="d-flex justify-content-between fs-11 mb-1">
                        <span class="text-muted">Milestones (${prog.completed}/${prog.total})</span>
                        <span class="fw-bold text-main">${prog.percent}%</span>
                    </div>
                    <div class="progress rounded-pill" style="height: 7px;">
                        <div class="progress-bar ${prog.percent === 100 ? 'bg-success' : p.status === 'At Risk' ? 'bg-danger' : 'bg-primary'}" style="width: ${prog.percent}%;"></div>
                    </div>
                </div>

                <div class="d-flex align-items-center justify-content-between fs-12 text-muted mb-3">
                    <span><i class="bi bi-calendar3 me-1"></i>${escapeHtml(p.deadline)} (${deadlineBadge(p)})</span>
                    <span class="fw-semibold text-main" title="Spent ${formatBudgetCurrency(fin.spent)} of ${escapeHtml(p.budget)}">${escapeHtml(p.budget)} <span class="text-muted fw-normal">(${fin.burnPct}%)</span></span>
                </div>

                <div class="d-flex align-items-center justify-content-between pt-3 border-top gap-2">
                    ${renderAvatarStack(p.members)}
                    <div class="d-flex flex-wrap gap-1">
                        <a href="project-details.html?id=${encodeURIComponent(p.id)}" class="btn btn-outline-primary btn-sm rounded-pill px-2 py-1 fs-11">Details</a>
                        <a href="project-edit.html?id=${encodeURIComponent(p.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11" aria-label="Edit ${escapeHtml(p.name)}" title="Edit project"><i class="bi bi-pencil"></i></a>
                        <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11" data-prj-clone="${escapeHtml(p.id)}" aria-label="Duplicate ${escapeHtml(p.name)}" title="Duplicate project"><i class="bi bi-copy"></i></button>
                        <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-1 fs-11" data-prj-del="${escapeHtml(p.id)}" aria-label="Delete ${escapeHtml(p.name)}" title="Delete project"><i class="bi bi-trash"></i></button>
                    </div>
                </div>
            </div>
        </div>
    </div>`;
}

function renderListTable(filtered) {
    return `
    <div class="card border rounded-4 overflow-hidden">
        <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
                <thead>
                    <tr>
                        <th class="ps-4">Project &amp; Client</th>
                        <th>Priority</th>
                        <th>Status</th>
                        <th>Milestones</th>
                        <th>Budget Burn</th>
                        <th>Deadline</th>
                        <th>Team</th>
                        <th class="text-end pe-4">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${filtered.map((p) => {
                        const prog = getProjectProgress(p);
                        const fin = getBudgetMetrics(p);
                        return `
                        <tr>
                            <td class="ps-4">
                                <a href="project-details.html?id=${encodeURIComponent(p.id)}" class="fw-bold text-main text-decoration-none d-block">${escapeHtml(p.name)}</a>
                                <span class="fs-12 text-muted">${escapeHtml(p.client)} &bull; ${escapeHtml(p.category || 'Engineering')}</span>
                            </td>
                            <td>${priorityBadge(p.priority)}</td>
                            <td>
                                <select class="form-select form-select-sm rounded-pill" style="min-width: 118px;" data-prj-status="${escapeHtml(p.id)}" aria-label="Status for ${escapeHtml(p.name)}">
                                    ${PROJECT_STATUSES.map((st) => `<option value="${st}" ${p.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                                </select>
                            </td>
                            <td>
                                <div class="d-flex align-items-center gap-2" style="min-width: 110px;">
                                    <div class="progress flex-grow-1" style="height:6px;"><div class="progress-bar ${prog.percent === 100 ? 'bg-success' : 'bg-primary'}" style="width:${prog.percent}%;"></div></div>
                                    <span class="fs-12 fw-semibold">${prog.completed}/${prog.total}</span>
                                </div>
                            </td>
                            <td class="fs-12 text-nowrap">
                                <strong class="text-main">${escapeHtml(p.budget)}</strong>
                                <span class="text-muted d-block fs-11">${formatBudgetCurrency(fin.spent)} (${fin.burnPct}%)</span>
                            </td>
                            <td class="fs-12 text-nowrap">
                                <div>${escapeHtml(p.deadline)}</div>
                                ${deadlineBadge(p)}
                            </td>
                            <td>${renderAvatarStack(p.members)}</td>
                            <td class="text-end pe-4 text-nowrap">
                                <a href="project-details.html?id=${encodeURIComponent(p.id)}" class="btn btn-outline-primary btn-sm rounded-pill px-2 me-1">Details</a>
                                <a href="project-edit.html?id=${encodeURIComponent(p.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-2 me-1" aria-label="Edit ${escapeHtml(p.name)}"><i class="bi bi-pencil"></i></a>
                                <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2" data-prj-del="${escapeHtml(p.id)}" aria-label="Delete ${escapeHtml(p.name)}"><i class="bi bi-trash"></i></button>
                            </td>
                        </tr>`;
                    }).join('')}
                </tbody>
            </table>
        </div>
    </div>`;
}

export function initProjectListPage() {
    const root = document.getElementById('projectListRoot');
    if (!root) return;

    let statusFilter = 'all';
    let priorityFilter = 'all';
    let sortBy = 'deadline';
    let viewMode = 'grid';
    let searchQuery = '';

    const render = () => {
        const state = loadAppsState();
        const projects = state.projects || [];
        const totalMilestones = projects.reduce((acc, p) => acc + (p.milestones || []).length, 0);
        const doneMilestones = projects.reduce((acc, p) => acc + (p.milestones || []).filter((m) => m.done).length, 0);
        const atRiskCount = projects.filter((p) => p.status === 'At Risk').length;
        const totalBudget = projects.reduce((acc, p) => acc + getBudgetMetrics(p).allocated, 0);
        const totalSpent = projects.reduce((acc, p) => acc + getBudgetMetrics(p).spent, 0);
        const burnPct = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

        const q = searchQuery.trim().toLowerCase();
        const filtered = projects
            .filter((p) => {
                if (statusFilter !== 'all' && p.status !== statusFilter) return false;
                if (priorityFilter !== 'all' && (p.priority || 'Medium') !== priorityFilter) return false;
                if (q && !`${p.name} ${p.client} ${p.category || ''} ${p.status}`.toLowerCase().includes(q)) return false;
                return true;
            })
            .sort((a, b) => {
                if (sortBy === 'progress') return getProjectProgress(b).percent - getProjectProgress(a).percent;
                if (sortBy === 'budget') return getBudgetMetrics(b).allocated - getBudgetMetrics(a).allocated;
                if (sortBy === 'name') return String(a.name).localeCompare(String(b.name));
                return String(a.deadline || '').localeCompare(String(b.deadline || ''));
            });

        root.innerHTML = `
            <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span class="text-primary fw-semibold small text-uppercase">Portfolio command</span>
                    <h2 class="h3 fw-bold text-main mt-1 mb-1">Active initiatives &amp; delivery</h2>
                    <p class="text-muted mb-0">Track project milestones, team capacity, budget burn, and delivery timelines across programs.</p>
                </div>
                <div class="d-flex flex-wrap gap-2">
                    <a href="project-timeline.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-calendar-range me-1"></i>Timeline</a>
                    <a href="project-reports.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-bar-chart-line me-1"></i>Budget &amp; Reports</a>
                    <button type="button" id="prjExportCsvBtn" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-download me-1"></i>Export CSV</button>
                    <a href="project-add.html" class="btn btn-primary btn-sm rounded-pill px-3"><i class="bi bi-plus-lg me-1"></i>New Project</a>
                </div>
            </div>

            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                        <div><div class="fs-12 text-muted fw-medium">Total Projects</div><div class="fs-22 fw-bold text-main mt-1" id="prjKpiTotal">${projects.length}</div><div class="fs-11 text-muted">${projects.filter((p) => p.status === 'Active').length} active</div></div>
                        <span class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-briefcase fs-18"></i></span>
                    </div></div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                        <div><div class="fs-12 text-muted fw-medium">Portfolio Budget</div><div class="fs-22 fw-bold text-main mt-1">${formatBudgetCurrency(totalBudget)}</div><div class="fs-11 text-muted">${burnPct}% utilized (${formatBudgetCurrency(totalSpent)})</div></div>
                        <span class="rounded-circle bg-info-subtle text-info d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-wallet2 fs-18"></i></span>
                    </div></div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                        <div><div class="fs-12 text-muted fw-medium">Milestones Hit</div><div class="fs-22 fw-bold text-main mt-1">${doneMilestones}/${totalMilestones}</div><div class="fs-11 text-muted">${totalMilestones ? Math.round((doneMilestones / totalMilestones) * 100) : 0}% completion</div></div>
                        <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-flag-fill fs-18"></i></span>
                    </div></div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                        <div><div class="fs-12 text-muted fw-medium">At Risk / Flagged</div><div class="fs-22 fw-bold ${atRiskCount ? 'text-danger' : 'text-main'} mt-1">${atRiskCount}</div><div class="fs-11 text-muted">${projects.filter((p) => p.status === 'Completed').length} completed</div></div>
                        <span class="rounded-circle bg-danger-subtle text-danger d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-exclamation-triangle fs-18"></i></span>
                    </div></div>
                </div>
            </div>

            <div class="card border rounded-4 mb-4">
                <div class="card-body p-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <div class="input-group input-group-sm" style="width: 240px;">
                            <span class="input-group-text"><i class="bi bi-search"></i></span>
                            <input type="search" id="prjSearchInput" class="form-control" placeholder="Search project, client, tag..." value="${escapeHtml(searchQuery)}">
                        </div>
                        <select id="prjStatusFilter" class="form-select form-select-sm" style="width: 145px;" aria-label="Filter by status">
                            <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
                            ${PROJECT_STATUSES.map((st) => `<option value="${st}" ${statusFilter === st ? 'selected' : ''}>${st}</option>`).join('')}
                        </select>
                        <select id="prjPriorityFilter" class="form-select form-select-sm" style="width: 140px;" aria-label="Filter by priority">
                            <option value="all" ${priorityFilter === 'all' ? 'selected' : ''}>All Priorities</option>
                            ${PROJECT_PRIORITIES.map((pr) => `<option value="${pr}" ${priorityFilter === pr ? 'selected' : ''}>${pr}</option>`).join('')}
                        </select>
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <select id="prjSortSelect" class="form-select form-select-sm" style="width: 165px;" aria-label="Sort projects">
                            <option value="deadline" ${sortBy === 'deadline' ? 'selected' : ''}>Sort: Deadline</option>
                            <option value="progress" ${sortBy === 'progress' ? 'selected' : ''}>Sort: Progress</option>
                            <option value="budget" ${sortBy === 'budget' ? 'selected' : ''}>Sort: Budget</option>
                            <option value="name" ${sortBy === 'name' ? 'selected' : ''}>Sort: Name (A–Z)</option>
                        </select>
                        <div class="btn-group btn-group-sm" role="group" aria-label="View mode">
                            <button type="button" class="btn ${viewMode === 'grid' ? 'btn-primary' : 'btn-outline-secondary'}" data-prj-view="grid" aria-label="Grid view"><i class="bi bi-grid"></i></button>
                            <button type="button" class="btn ${viewMode === 'table' ? 'btn-primary' : 'btn-outline-secondary'}" data-prj-view="table" aria-label="Table view"><i class="bi bi-list-ul"></i></button>
                        </div>
                    </div>
                </div>
            </div>

            ${filtered.length === 0
                ? `<div class="card border rounded-4 p-5 text-center"><h3 class="h6 fw-bold text-main mb-2">No projects match those filters</h3><p class="small text-muted mb-3">Try clearing search terms or switching status filters.</p><div><button type="button" id="prjResetFiltersBtn" class="btn btn-outline-primary btn-sm rounded-pill px-4">Reset Filters</button></div></div>`
                : (viewMode === 'table' ? renderListTable(filtered) : `<div class="row g-4" id="prjCardsGrid">${filtered.map(renderListCard).join('')}</div>`)
            }
        `;

        initRoundedSelects(root);

        const sInput = root.querySelector('#prjSearchInput');
        sInput?.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            render();
            const restored = root.querySelector('#prjSearchInput');
            if (restored) {
                restored.focus();
                restored.setSelectionRange(restored.value.length, restored.value.length);
            }
        });
        root.querySelector('#prjStatusFilter')?.addEventListener('change', (e) => { statusFilter = e.target.value; render(); });
        root.querySelector('#prjPriorityFilter')?.addEventListener('change', (e) => { priorityFilter = e.target.value; render(); });
        root.querySelector('#prjSortSelect')?.addEventListener('change', (e) => { sortBy = e.target.value; render(); });
        root.querySelectorAll('[data-prj-view]').forEach((btn) => btn.addEventListener('click', () => { viewMode = btn.dataset.prjView || 'grid'; render(); }));
        root.querySelector('#prjResetFiltersBtn')?.addEventListener('click', () => { statusFilter = 'all'; priorityFilter = 'all'; searchQuery = ''; render(); });
        root.querySelector('#prjExportCsvBtn')?.addEventListener('click', () => {
            exportProjectsCsv(filtered);
            NotificationService.toast(`Exported ${filtered.length} project records to CSV.`, 'success');
        });
        root.querySelectorAll('[data-prj-status]').forEach((sel) => sel.addEventListener('change', () => {
            updateProjectStatus(sel.dataset.prjStatus, sel.value);
            NotificationService.toast(`Status updated to ${sel.value}.`, 'success');
            render();
        }));
        root.querySelectorAll('[data-prj-clone]').forEach((btn) => btn.addEventListener('click', () => {
            const copy = duplicateProjectRecord(btn.dataset.prjClone);
            if (copy) {
                NotificationService.toast(`Duplicated "${copy.name}".`, 'success');
                render();
            }
        }));
        root.querySelectorAll('[data-prj-del]').forEach((btn) => btn.addEventListener('click', async () => {
            const res = await NotificationService.confirm('Delete project?', 'Milestones and member allocations for this project will be removed.');
            if (res?.isConfirmed) {
                deleteProjectRecord(btn.getAttribute('data-prj-del'));
                NotificationService.toast('Project deleted.', 'success');
                render();
            }
        }));
    };

    const onAppsChange = (e) => {
        if (e.detail?.domain === 'projects' && !root.contains(document.activeElement)) render();
    };
    render();
    window.addEventListener('xivig:apps-change', onAppsChange);
}

export function initProjectDetailsPage() {
    const root = document.getElementById('projectDetailsRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    let prjId = params.get('id') || 'prj-1';
    let msFilter = 'all';

    const render = () => {
        const state = loadAppsState();
        const projects = state.projects || [];
        const project = projects.find((p) => p.id === prjId) || projects[0];
        if (!project) {
            root.innerHTML = `<div class="card border rounded-4 p-5 text-center"><h2 class="h5">No projects found</h2><a href="project-add.html" class="btn btn-primary btn-sm rounded-pill mt-2">Create Project</a></div>`;
            return;
        }
        prjId = project.id;
        const prog = getProjectProgress(project);
        const fin = getBudgetMetrics(project);
        const visibleMilestones = (project.milestones || []).filter((ms) => {
            if (msFilter === 'open') return !ms.done;
            if (msFilter === 'done') return ms.done;
            return true;
        });
        const assignedNames = new Set((project.members || []).map((m) => m.name));
        const unassignedMembers = TEAM_MEMBERS.filter((m) => !assignedNames.has(m.name));

        root.innerHTML = `
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                <div class="d-flex flex-wrap align-items-center gap-2">
                    <a href="project-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-arrow-left me-1"></i>All Projects</a>
                    <select id="prjDetailsSwitcher" class="form-select form-select-sm rounded-pill" style="min-width: 240px;" aria-label="Switch project">
                        ${projects.map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === project.id ? 'selected' : ''}>${escapeHtml(p.name)} (${escapeHtml(p.status)})</option>`).join('')}
                    </select>
                </div>
                <div class="d-flex flex-wrap align-items-center gap-2">
                    <a href="project-timeline.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-calendar-range me-1"></i>Timeline</a>
                    <a href="project-reports.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-bar-chart-line me-1"></i>Budget Reports</a>
                    <a href="project-edit.html?id=${encodeURIComponent(project.id)}" class="btn btn-primary btn-sm rounded-pill px-3"><i class="bi bi-pencil-square me-1"></i>Edit Project</a>
                </div>
            </div>

            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Milestone Progress</div><div class="fs-22 fw-bold text-primary mt-1" id="prjDetailProgressPct">${prog.percent}%</div><div class="fs-11 text-muted">${prog.completed} of ${prog.total} done</div></div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Budget Allocated</div><div class="fs-22 fw-bold text-main mt-1">${escapeHtml(project.budget)}</div><div class="fs-11 text-muted">${formatBudgetCurrency(fin.remaining)} remaining</div></div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Utilized Spend</div><div class="fs-22 fw-bold ${fin.burnPct > 90 ? 'text-danger' : 'text-success'} mt-1">${formatBudgetCurrency(fin.spent)}</div><div class="fs-11 text-muted">${fin.burnPct}% burn rate</div></div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Target Deadline</div><div class="fs-22 fw-bold text-main mt-1">${escapeHtml(project.deadline)}</div><div class="fs-11">${deadlineBadge(project)}</div></div></div></div>
            </div>

            <div class="row g-4">
                <div class="col-lg-8">
                    <div class="card border rounded-4 mb-4">
                        <div class="card-body p-4">
                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                <span class="fs-12 text-primary fw-semibold">${escapeHtml(project.client)} &bull; ${escapeHtml(project.category || 'Engineering')}</span>
                                <div class="d-flex align-items-center gap-2">
                                    ${priorityBadge(project.priority)}
                                    <select id="prjDetailsStatusSelect" class="form-select form-select-sm rounded-pill" style="width: 128px;" aria-label="Project status">
                                        ${PROJECT_STATUSES.map((st) => `<option value="${st}" ${project.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                                    </select>
                                </div>
                            </div>
                            <h1 class="h3 fw-bold text-main mb-2">${escapeHtml(project.name)}</h1>
                            <p class="text-muted fs-14 mb-4">${escapeHtml(project.description)}</p>

                            <div class="row g-3 mb-4">
                                <div class="col-md-6">
                                    <div class="p-3 rounded-4 border" style="background: var(--bg-subtle);">
                                        <div class="d-flex justify-content-between align-items-center mb-2">
                                            <span class="fw-bold fs-12 text-main">Delivery Completion (${prog.completed}/${prog.total})</span>
                                            <span class="fw-bold text-primary fs-13">${prog.percent}%</span>
                                        </div>
                                        <div class="progress rounded-pill" style="height: 8px;">
                                            <div class="progress-bar ${prog.percent === 100 ? 'bg-success' : 'bg-primary'}" style="width: ${prog.percent}%;"></div>
                                        </div>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="p-3 rounded-4 border" style="background: var(--bg-subtle);">
                                        <div class="d-flex justify-content-between align-items-center mb-2">
                                            <span class="fw-bold fs-12 text-main">Budget Utilization</span>
                                            <span class="fw-bold ${fin.burnPct > 90 ? 'text-danger' : 'text-success'} fs-13">${fin.burnPct}%</span>
                                        </div>
                                        <div class="progress rounded-pill" style="height: 8px;">
                                            <div class="progress-bar ${fin.burnPct > 90 ? 'bg-danger' : 'bg-success'}" style="width: ${fin.burnPct}%;"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                <h2 class="h6 fw-bold text-main mb-0">Interactive Milestones</h2>
                                <div class="btn-group btn-group-sm" role="group" aria-label="Filter milestones">
                                    <button type="button" class="btn ${msFilter === 'all' ? 'btn-primary' : 'btn-outline-secondary'}" data-ms-filter="all">All (${(project.milestones || []).length})</button>
                                    <button type="button" class="btn ${msFilter === 'open' ? 'btn-primary' : 'btn-outline-secondary'}" data-ms-filter="open">Open (${prog.total - prog.completed})</button>
                                    <button type="button" class="btn ${msFilter === 'done' ? 'btn-primary' : 'btn-outline-secondary'}" data-ms-filter="done">Done (${prog.completed})</button>
                                </div>
                            </div>

                            <div class="d-flex flex-column gap-2 mb-3" id="prjMilestonesList">
                                ${visibleMilestones.map((ms) => `
                                    <div class="d-flex align-items-center justify-content-between gap-2 p-3 rounded-4 border">
                                        <label class="d-flex align-items-center gap-3 flex-grow-1 mb-0 cursor-pointer">
                                            <input type="checkbox" class="form-check-input mt-0" data-toggle-ms="${escapeHtml(ms.id)}" ${ms.done ? 'checked' : ''}>
                                            <span class="fs-14 ${ms.done ? 'text-decoration-line-through text-muted' : 'fw-medium text-main'}">${escapeHtml(ms.title)}</span>
                                        </label>
                                        <div class="d-flex align-items-center gap-2">
                                            ${ms.dueDate ? `<span class="badge bg-secondary-subtle text-secondary rounded-pill fs-11">${escapeHtml(ms.dueDate)}</span>` : ''}
                                            <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-0" data-del-ms="${escapeHtml(ms.id)}" aria-label="Remove milestone ${escapeHtml(ms.title)}"><i class="bi bi-x-lg"></i></button>
                                        </div>
                                    </div>
                                `).join('') || '<p class="text-muted small py-2 mb-0">No milestones in this view.</p>'}
                            </div>

                            <form id="prjAddMilestoneForm" class="row g-2">
                                <div class="col-sm-7">
                                    <input type="text" id="prjNewMilestoneInput" class="form-control form-control-sm" placeholder="Add new delivery milestone..." required>
                                </div>
                                <div class="col-sm-3">
                                    <input type="date" id="prjNewMilestoneDate" class="form-control form-control-sm" value="${escapeHtml(project.deadline || '')}" aria-label="Milestone due date">
                                </div>
                                <div class="col-sm-2 d-grid">
                                    <button type="submit" class="btn btn-primary btn-sm rounded-pill">Add</button>
                                </div>
                            </form>
                        </div>
                    </div>

                    <div class="card border rounded-4">
                        <div class="card-body p-4">
                            <h2 class="h6 fw-bold text-main mb-3">Delivery Activity &amp; Notes</h2>
                            <form id="prjActivityForm" class="input-group input-group-sm mb-3">
                                <input type="text" id="prjActivityInput" class="form-control" placeholder="Log status update, blocker resolution, or deployment note..." maxlength="300" required>
                                <button type="submit" class="btn btn-outline-primary px-3">Post Note</button>
                            </form>
                            <div class="d-flex flex-column gap-2">
                                ${(project.activity || []).map((act) => `
                                    <div class="p-3 rounded-3 border" style="background: var(--bg-subtle);">
                                        <div class="d-flex justify-content-between fs-11 text-muted mb-1">
                                            <strong class="text-main">${escapeHtml(act.author)}</strong>
                                            <span>${escapeHtml(act.at)}</span>
                                        </div>
                                        <div class="fs-13 text-main">${escapeHtml(act.text)}</div>
                                    </div>
                                `).join('') || '<p class="text-muted small mb-0">No delivery notes recorded yet.</p>'}
                            </div>
                        </div>
                    </div>
                </div>

                <div class="col-lg-4">
                    <div class="card border rounded-4 mb-4">
                        <div class="card-body p-4">
                            <h2 class="h6 fw-bold text-main mb-3">Schedule &amp; Risk Notes</h2>
                            <div class="d-grid gap-2 mb-3 fs-13">
                                <div class="p-2 px-3 rounded-3 border d-flex justify-content-between" style="background: var(--bg-subtle);">
                                    <span class="text-muted">Kickoff Date</span>
                                    <span class="fw-semibold text-main">${escapeHtml(project.startDate || '—')}</span>
                                </div>
                                <div class="p-2 px-3 rounded-3 border d-flex justify-content-between" style="background: var(--bg-subtle);">
                                    <span class="text-muted">Target Deadline</span>
                                    <span class="fw-bold text-main">${escapeHtml(project.deadline)}</span>
                                </div>
                            </div>
                            <label for="prjRiskInput" class="form-label fs-12 fw-semibold text-muted">Risks &amp; Blockers</label>
                            <textarea id="prjRiskInput" class="form-control form-control-sm mb-2" rows="3" maxlength="400">${escapeHtml(project.risks || '')}</textarea>
                            <button type="button" id="prjSaveRiskBtn" class="btn btn-outline-primary btn-sm rounded-pill px-3">Save Risk Note</button>
                        </div>
                    </div>

                    <div class="card border rounded-4">
                        <div class="card-body p-4">
                            <h2 class="h6 fw-bold text-main mb-3">Assigned Team (${(project.members || []).length})</h2>
                            <div class="d-flex flex-column gap-2 mb-3">
                                ${(project.members || []).map((m) => `
                                    <div class="d-flex align-items-center justify-content-between gap-2 p-2 rounded-3 border">
                                        <div class="d-flex align-items-center gap-2 min-w-0">
                                            <img src="${escapeHtml(resolveCmsAsset(m.avatar, 'avatar-01.jpg'))}" alt="${escapeHtml(m.name)}" class="rounded-circle object-fit-cover" width="34" height="34">
                                            <div class="min-w-0">
                                                <div class="fw-semibold fs-13 text-main text-truncate">${escapeHtml(m.name)}</div>
                                                <div class="fs-11 text-muted text-truncate">${escapeHtml(m.role)}</div>
                                            </div>
                                        </div>
                                        ${(project.members || []).length > 1 ? `<button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-0" data-remove-member="${escapeHtml(m.name)}" aria-label="Remove ${escapeHtml(m.name)}"><i class="bi bi-x"></i></button>` : ''}
                                    </div>
                                `).join('')}
                            </div>
                            ${unassignedMembers.length ? `
                            <div class="input-group input-group-sm">
                                <select id="prjAddMemberSelect" class="form-select form-select-sm" aria-label="Assign member">
                                    ${unassignedMembers.map((m) => `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)} (${escapeHtml(m.role)})</option>`).join('')}
                                </select>
                                <button type="button" id="prjAddMemberBtn" class="btn btn-outline-primary">Assign</button>
                            </div>` : '<span class="fs-11 text-muted">All directory members are assigned.</span>'}
                        </div>
                    </div>
                </div>
            </div>
        `;

        initRoundedSelects(root);

        root.querySelector('#prjDetailsSwitcher')?.addEventListener('change', (e) => {
            prjId = e.target.value;
            render();
        });
        root.querySelector('#prjDetailsStatusSelect')?.addEventListener('change', (e) => {
            updateProjectStatus(project.id, e.target.value);
            NotificationService.toast(`Project status updated to ${e.target.value}.`, 'success');
            render();
        });
        root.querySelectorAll('[data-ms-filter]').forEach((btn) => btn.addEventListener('click', () => {
            msFilter = btn.dataset.msFilter || 'all';
            render();
        }));
        root.querySelectorAll('[data-toggle-ms]').forEach((chk) => chk.addEventListener('change', () => {
            toggleProjectMilestone(project.id, chk.getAttribute('data-toggle-ms'));
            render();
        }));
        root.querySelectorAll('[data-del-ms]').forEach((btn) => btn.addEventListener('click', () => {
            deleteProjectMilestone(project.id, btn.dataset.delMs);
            NotificationService.toast('Milestone removed.', 'info');
            render();
        }));
        root.querySelector('#prjAddMilestoneForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            try {
                addProjectMilestone(
                    project.id,
                    root.querySelector('#prjNewMilestoneInput')?.value,
                    root.querySelector('#prjNewMilestoneDate')?.value
                );
                NotificationService.toast('Milestone added.', 'success');
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Milestone error', 'warning');
            }
        });
        root.querySelector('#prjActivityForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            try {
                addProjectActivityNote(project.id, root.querySelector('#prjActivityInput')?.value);
                NotificationService.toast('Activity note logged.', 'success');
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Note error', 'warning');
            }
        });
        root.querySelector('#prjSaveRiskBtn')?.addEventListener('click', () => {
            const risks = root.querySelector('#prjRiskInput')?.value || '';
            upsertProjectRecord({ ...project, risks });
            NotificationService.toast('Risk notes updated.', 'success');
            render();
        });
        root.querySelector('#prjAddMemberBtn')?.addEventListener('click', () => {
            const chosen = root.querySelector('#prjAddMemberSelect')?.value;
            const member = TEAM_MEMBERS.find((m) => m.name === chosen);
            if (!member) return;
            upsertProjectRecord({ ...project, members: [...(project.members || []), member] });
            NotificationService.toast(`${member.name} assigned.`, 'success');
            render();
        });
        root.querySelectorAll('[data-remove-member]').forEach((btn) => btn.addEventListener('click', () => {
            const nextMembers = (project.members || []).filter((m) => m.name !== btn.dataset.removeMember);
            upsertProjectRecord({ ...project, members: nextMembers });
            NotificationService.toast(`${btn.dataset.removeMember} unassigned.`, 'info');
            render();
        }));
    };

    render();
}

export function initProjectFormPage() {
    const root = document.getElementById('projectFormRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const isEditRoute = window.location.pathname.includes('project-edit.html');
    const state = loadAppsState();
    const allProjects = state.projects || [];
    let editId = params.get('id') || (isEditRoute && allProjects[0] ? allProjects[0].id : '');

    let draftMilestones = [];
    const syncDraftFromProject = (proj) => {
        draftMilestones = proj
            ? (proj.milestones || []).map((m) => ({ ...m }))
            : [
                { id: `ms-new-${Date.now()}-1`, title: 'Architecture & Token Specification', dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10), done: false },
                { id: `ms-new-${Date.now()}-2`, title: 'Core Implementation & Review', dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), done: false },
                { id: `ms-new-${Date.now()}-3`, title: 'QA & Accessibility Sign-Off', dueDate: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10), done: false },
            ];
    };

    syncDraftFromProject(editId ? allProjects.find((p) => p.id === editId) : null);

    const renderForm = () => {
        const currentProjects = loadAppsState().projects || [];
        const existing = editId ? currentProjects.find((p) => p.id === editId) : null;
        const existingMembers = new Set((existing?.members || [TEAM_MEMBERS[0]]).map((m) => m.name));
        const defaultStart = existing?.startDate || new Date().toISOString().slice(0, 10);
        const defaultDeadline = existing?.deadline || new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10);
        const allocatedNum = parseBudgetNumber(existing?.budget || 35000);
        const spentNum = parseBudgetNumber(existing?.spent || 0);
        const burnPct = allocatedNum > 0 ? Math.min(100, Math.round((spentNum / allocatedNum) * 100)) : 0;

        root.innerHTML = `
            <div class="card border rounded-4">
                <div class="card-body p-4">
                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 pb-3 border-bottom">
                        <div>
                            <span class="text-primary fw-semibold small text-uppercase">${existing ? 'Edit initiative' : 'New initiative'}</span>
                            <h2 class="h4 fw-bold text-main mb-0 mt-1">${existing ? `Edit Project: ${escapeHtml(existing.name)}` : 'Create New Project'}</h2>
                        </div>
                        ${isEditRoute && currentProjects.length ? `
                        <div class="d-flex align-items-center gap-2">
                            <label for="prjFormSwitcher" class="small text-muted mb-0">Select project:</label>
                            <select id="prjFormSwitcher" class="form-select form-select-sm rounded-pill" style="min-width: 220px;">
                                ${currentProjects.map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === existing?.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
                            </select>
                        </div>` : ''}
                    </div>

                    <form id="projectEditorForm" class="row g-3">
                        <div class="col-md-6">
                            <label for="prjNameInput" class="form-label fs-13 fw-semibold">Project Name</label>
                            <input type="text" id="prjNameInput" class="form-control" value="${escapeHtml(existing?.name || '')}" placeholder="e.g., Enterprise Billing Portal v2" required>
                        </div>
                        <div class="col-md-3">
                            <label for="prjClientInput" class="form-label fs-13 fw-semibold">Client / Sponsor</label>
                            <input type="text" id="prjClientInput" class="form-control" value="${escapeHtml(existing?.client || 'Internal Platform')}">
                        </div>
                        <div class="col-md-3">
                            <label for="prjCategorySelect" class="form-label fs-13 fw-semibold">Category</label>
                            <select id="prjCategorySelect" class="form-select">
                                ${PROJECT_CATEGORIES.map((cat) => `<option value="${escapeHtml(cat)}" ${(existing?.category || 'Engineering') === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`).join('')}
                            </select>
                        </div>

                        <div class="col-md-3">
                            <label for="prjStatusSelect" class="form-label fs-13 fw-semibold">Status</label>
                            <select id="prjStatusSelect" class="form-select">
                                ${PROJECT_STATUSES.map((st) => `<option value="${st}" ${(existing?.status || 'Active') === st ? 'selected' : ''}>${st}</option>`).join('')}
                            </select>
                        </div>
                        <div class="col-md-3">
                            <label for="prjPrioritySelect" class="form-label fs-13 fw-semibold">Priority</label>
                            <select id="prjPrioritySelect" class="form-select">
                                ${PROJECT_PRIORITIES.map((pr) => `<option value="${pr}" ${(existing?.priority || 'Medium') === pr ? 'selected' : ''}>${pr}</option>`).join('')}
                            </select>
                        </div>
                        <div class="col-md-3">
                            <label for="prjStartInput" class="form-label fs-13 fw-semibold">Start Date</label>
                            <input type="date" id="prjStartInput" class="form-control" value="${escapeHtml(defaultStart)}">
                        </div>
                        <div class="col-md-3">
                            <label for="prjDeadlineInput" class="form-label fs-13 fw-semibold">Target Deadline</label>
                            <input type="date" id="prjDeadlineInput" class="form-control" value="${escapeHtml(defaultDeadline)}">
                        </div>

                        <div class="col-md-4">
                            <label for="prjBudgetInput" class="form-label fs-13 fw-semibold">Allocated Budget</label>
                            <input type="text" id="prjBudgetInput" class="form-control" value="${escapeHtml(existing?.budget || '$35,000')}">
                        </div>
                        <div class="col-md-4">
                            <label for="prjSpentInput" class="form-label fs-13 fw-semibold">Utilized Spend ($)</label>
                            <input type="number" id="prjSpentInput" class="form-control" min="0" step="100" value="${spentNum}">
                        </div>
                        <div class="col-md-4 d-flex flex-column justify-content-end">
                            <div class="p-2 px-3 rounded-3 border" style="background: var(--bg-subtle);">
                                <div class="d-flex justify-content-between fs-11 mb-1">
                                    <span class="text-muted">Live Burn Rate</span>
                                    <span class="fw-bold text-main" id="prjFormBurnText">${burnPct}%</span>
                                </div>
                                <div class="progress rounded-pill" style="height: 6px;"><div id="prjFormBurnBar" class="progress-bar ${burnPct > 90 ? 'bg-danger' : 'bg-primary'}" style="width: ${burnPct}%;"></div></div>
                            </div>
                        </div>

                        <div class="col-md-7">
                            <label for="prjDescInput" class="form-label fs-13 fw-semibold">Scope &amp; Deliverables</label>
                            <textarea id="prjDescInput" class="form-control" rows="3" placeholder="Outline core deliverables and target outcomes...">${escapeHtml(existing?.description || '')}</textarea>
                        </div>
                        <div class="col-md-5">
                            <label for="prjRisksInput" class="form-label fs-13 fw-semibold">Risks &amp; Dependencies</label>
                            <textarea id="prjRisksInput" class="form-control" rows="3" placeholder="Highlight blockers, third-party dependencies, or resource constraints...">${escapeHtml(existing?.risks || '')}</textarea>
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

                        <div class="col-12">
                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                <span class="form-label fs-13 fw-semibold mb-0">Delivery Milestones (${draftMilestones.length})</span>
                                <button type="button" id="prjFormAddMsBtn" class="btn btn-outline-primary btn-sm rounded-pill px-3"><i class="bi bi-plus-lg me-1"></i>Add Milestone</button>
                            </div>
                            <div class="d-flex flex-column gap-2" id="prjFormMilestonesList">
                                ${draftMilestones.map((ms, idx) => `
                                    <div class="row g-2 align-items-center" data-ms-row="${idx}">
                                        <div class="col-auto">
                                            <input type="checkbox" class="form-check-input prj-ms-done" data-idx="${idx}" ${ms.done ? 'checked' : ''} aria-label="Milestone completed">
                                        </div>
                                        <div class="col">
                                            <input type="text" class="form-control form-control-sm prj-ms-title" data-idx="${idx}" value="${escapeHtml(ms.title)}" placeholder="Milestone title" required>
                                        </div>
                                        <div class="col-sm-3">
                                            <input type="date" class="form-control form-control-sm prj-ms-date" data-idx="${idx}" value="${escapeHtml(ms.dueDate || defaultDeadline)}" aria-label="Milestone target date">
                                        </div>
                                        <div class="col-auto">
                                            <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2" data-remove-ms-row="${idx}" aria-label="Remove milestone"><i class="bi bi-trash"></i></button>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>

                        <div class="col-12 d-flex flex-wrap gap-2 mt-3 pt-3 border-top">
                            <button type="submit" class="btn btn-primary rounded-pill px-4">${existing ? 'Save Changes' : 'Create Project'}</button>
                            ${existing ? `<a href="project-details.html?id=${encodeURIComponent(existing.id)}" class="btn btn-outline-primary rounded-pill px-4">Open Details</a>` : ''}
                            <a href="project-list.html" class="btn btn-outline-secondary rounded-pill px-4">Cancel</a>
                        </div>
                    </form>
                </div>
            </div>
        `;

        initRoundedSelects(root);

        const updateBurn = () => {
            const alloc = parseBudgetNumber(root.querySelector('#prjBudgetInput')?.value);
            const sp = parseBudgetNumber(root.querySelector('#prjSpentInput')?.value);
            const pct = alloc > 0 ? Math.min(100, Math.round((sp / alloc) * 100)) : 0;
            const txt = root.querySelector('#prjFormBurnText');
            const bar = root.querySelector('#prjFormBurnBar');
            if (txt) txt.textContent = `${pct}%`;
            if (bar) {
                bar.style.width = `${pct}%`;
                bar.className = `progress-bar ${pct > 90 ? 'bg-danger' : 'bg-primary'}`;
            }
        };

        const syncMilestonesFromDom = () => {
            draftMilestones = [...root.querySelectorAll('#prjFormMilestonesList [data-ms-row]')].map((row, idx) => ({
                id: draftMilestones[idx]?.id || `ms-new-${Date.now()}-${idx}`,
                title: row.querySelector('.prj-ms-title')?.value || '',
                dueDate: row.querySelector('.prj-ms-date')?.value || '',
                done: Boolean(row.querySelector('.prj-ms-done')?.checked),
            }));
        };

        root.querySelector('#prjBudgetInput')?.addEventListener('input', updateBurn);
        root.querySelector('#prjSpentInput')?.addEventListener('input', updateBurn);
        root.querySelector('#prjFormSwitcher')?.addEventListener('change', (e) => {
            editId = e.target.value;
            syncDraftFromProject(loadAppsState().projects.find((p) => p.id === editId));
            renderForm();
        });
        root.querySelector('#prjFormAddMsBtn')?.addEventListener('click', () => {
            syncMilestonesFromDom();
            draftMilestones.push({
                id: `ms-new-${Date.now()}`,
                title: '',
                dueDate: root.querySelector('#prjDeadlineInput')?.value || defaultDeadline,
                done: false,
            });
            renderForm();
            const inputs = root.querySelectorAll('.prj-ms-title');
            inputs[inputs.length - 1]?.focus();
        });
        root.querySelectorAll('[data-remove-ms-row]').forEach((btn) => btn.addEventListener('click', () => {
            syncMilestonesFromDom();
            const idx = Number(btn.dataset.removeMsRow);
            if (draftMilestones.length > 1) {
                draftMilestones.splice(idx, 1);
                renderForm();
            } else {
                NotificationService.toast('At least one milestone is recommended.', 'warning');
            }
        }));

        root.querySelector('#projectEditorForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            try {
                syncMilestonesFromDom();
                const startVal = root.querySelector('#prjStartInput')?.value || defaultStart;
                const deadlineVal = root.querySelector('#prjDeadlineInput')?.value || defaultDeadline;
                if (startVal && deadlineVal && deadlineVal < startVal) {
                    NotificationService.toast('Target deadline must be on or after the start date.', 'warning');
                    return;
                }
                const chosenNames = Array.from(root.querySelectorAll('.prj-member-cb:checked')).map((c) => c.value);
                const members = TEAM_MEMBERS.filter((m) => chosenNames.includes(m.name));
                const milestones = draftMilestones.filter((m) => m.title.trim());

                const saved = upsertProjectRecord({
                    id: existing?.id,
                    name: root.querySelector('#prjNameInput')?.value,
                    client: root.querySelector('#prjClientInput')?.value,
                    category: root.querySelector('#prjCategorySelect')?.value,
                    status: root.querySelector('#prjStatusSelect')?.value,
                    priority: root.querySelector('#prjPrioritySelect')?.value,
                    startDate: startVal,
                    deadline: deadlineVal,
                    budget: root.querySelector('#prjBudgetInput')?.value,
                    spent: root.querySelector('#prjSpentInput')?.value,
                    description: root.querySelector('#prjDescInput')?.value,
                    risks: root.querySelector('#prjRisksInput')?.value,
                    members,
                    milestones,
                });
                NotificationService.toast(`Project "${saved.name}" saved.`, 'success');
                window.location.href = `project-details.html?id=${encodeURIComponent(saved.id)}`;
            } catch (err) {
                NotificationService.toast(err.message || 'Project save failed.', 'error');
            }
        });
    };

    renderForm();
}
