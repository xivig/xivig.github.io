/**
 * XIVIG Deployments & Releases UI (Build Status, Logs, Rollback & Release History)
 */
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import {
    loadAppsState,
    triggerNewDeployment,
    rollbackToDeployment,
} from '../core/apps-store.js';

function depStatusBadge(status) {
    const map = {
        succeeded: '<span class="badge bg-success-subtle text-success rounded-pill px-2 py-1 fs-11"><i class="bi bi-check-circle-fill me-1"></i>Succeeded</span>',
        failed: '<span class="badge bg-danger-subtle text-danger rounded-pill px-2 py-1 fs-11"><i class="bi bi-x-circle-fill me-1"></i>Failed</span>',
        rolled_back: '<span class="badge bg-warning-subtle text-warning rounded-pill px-2 py-1 fs-11"><i class="bi bi-arrow-counterclockwise me-1"></i>Rolled Back</span>',
        running: '<span class="badge bg-info-subtle text-info rounded-pill px-2 py-1 fs-11">Running</span>',
    };
    return map[status] || map.succeeded;
}

export function initDeploymentListPage() {
    const root = document.getElementById('deploymentListRoot');
    if (!root) return;

    let envFilter = 'all';
    let statusFilter = 'all';

    const render = () => {
        const state = loadAppsState();
        const deps = state.deployments || [];
        const succeededCount = deps.filter((d) => d.status === 'succeeded').length;
        const rate = deps.length ? Math.round((succeededCount / deps.length) * 100) : 100;

        const filtered = deps.filter((d) => {
            if (envFilter !== 'all' && d.environment !== envFilter) return false;
            if (statusFilter !== 'all' && d.status !== statusFilter) return false;
            return true;
        });

        root.innerHTML = `
            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Success Rate</div><div class="fs-22 fw-bold text-main mt-1">${rate}%</div></div>
                    <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-check-circle fs-18"></i></span>
                </div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Recorded Builds</div><div class="fs-22 fw-bold text-main mt-1" id="depKpiCount">${deps.length}</div></div>
                    <span class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-rocket-takeoff fs-18"></i></span>
                </div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Releases Logged</div><div class="fs-22 fw-bold text-main mt-1">${(state.releases || []).length}</div></div>
                    <span class="rounded-circle bg-info-subtle text-info d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-tags fs-18"></i></span>
                </div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Rollbacks</div><div class="fs-22 fw-bold text-main mt-1">${deps.filter((d) => d.status === 'rolled_back').length}</div></div>
                    <span class="rounded-circle bg-warning-subtle text-warning d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-arrow-counterclockwise fs-18"></i></span>
                </div></div></div>
            </div>

            <div class="card border rounded-4 overflow-hidden">
                <div class="p-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div class="d-flex gap-2">
                        <select id="depEnvFilter" class="form-select form-select-sm" style="width: 155px;">
                            <option value="all" ${envFilter === 'all' ? 'selected' : ''}>All Environments</option>
                            <option value="production" ${envFilter === 'production' ? 'selected' : ''}>production</option>
                            <option value="staging" ${envFilter === 'staging' ? 'selected' : ''}>staging</option>
                            <option value="preview" ${envFilter === 'preview' ? 'selected' : ''}>preview</option>
                        </select>
                        <select id="depStatusFilter" class="form-select form-select-sm" style="width: 150px;">
                            <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
                            <option value="succeeded" ${statusFilter === 'succeeded' ? 'selected' : ''}>Succeeded</option>
                            <option value="failed" ${statusFilter === 'failed' ? 'selected' : ''}>Failed</option>
                            <option value="rolled_back" ${statusFilter === 'rolled_back' ? 'selected' : ''}>Rolled Back</option>
                        </select>
                    </div>
                    <div class="d-flex gap-2">
                        <a href="releases.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Release History</a>
                        <a href="deployment-add.html" class="btn btn-primary btn-sm rounded-pill px-3"><i class="bi bi-play-fill me-1"></i>Trigger Deploy</a>
                    </div>
                </div>
                <div class="table-responsive">
                    <table class="table align-middle mb-0">
                        <thead><tr><th>Version &amp; Branch</th><th>Environment</th><th>Commit</th><th>Status</th><th>Duration</th><th class="text-end">Actions</th></tr></thead>
                        <tbody>
                            ${filtered.map((d) => `
                                <tr>
                                    <td><div class="fw-bold text-main fs-13">${escapeHtml(d.version)}</div><div class="fs-11 text-muted">${escapeHtml(d.branch)} &bull; ${escapeHtml(d.author)}</div></td>
                                    <td><span class="badge bg-primary-subtle text-primary rounded-pill">${escapeHtml(d.environment)}</span></td>
                                    <td class="font-monospace fs-12 text-muted">${escapeHtml(d.commit)}</td>
                                    <td>${depStatusBadge(d.status)}</td>
                                    <td class="fs-12 text-muted">${escapeHtml(d.duration)}</td>
                                    <td class="text-end text-nowrap">
                                        <a href="deployment-details.html?id=${encodeURIComponent(d.id)}" class="btn btn-outline-primary btn-sm rounded-pill px-2 py-1 fs-11"><i class="bi bi-terminal me-1"></i>Logs</a>
                                        <button type="button" class="btn btn-outline-warning btn-sm rounded-pill px-2 py-1 fs-11" data-dep-rollback="${escapeHtml(d.id)}"><i class="bi bi-arrow-counterclockwise me-1"></i>Rollback</button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        initRoundedSelects(root);

        root.querySelector('#depEnvFilter')?.addEventListener('change', (e) => { envFilter = e.target.value; render(); });
        root.querySelector('#depStatusFilter')?.addEventListener('change', (e) => { statusFilter = e.target.value; render(); });
        root.querySelectorAll('[data-dep-rollback]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const depId = btn.getAttribute('data-dep-rollback');
                const res = await NotificationService.confirm('Execute Rollback?', 'Traffic will be restored to this build snapshot.');
                if (res?.isConfirmed) {
                    const rb = rollbackToDeployment(depId);
                    NotificationService.toast(`Rollback active: ${rb.version}`, 'success');
                    render();
                }
            });
        });
    };

    render();
}

export function initDeploymentDetailsPage() {
    const root = document.getElementById('deploymentDetailsRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const id = params.get('id') || 'dep-240';

    const render = () => {
        const dep = (loadAppsState().deployments || []).find((d) => d.id === id) || loadAppsState().deployments[0];
        if (!dep) return;

        root.innerHTML = `
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                <a href="deployment-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-arrow-left me-1"></i>All Deployments</a>
                <div class="d-flex gap-2">
                    <a href="releases.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Release History</a>
                    <button type="button" class="btn btn-warning btn-sm rounded-pill px-3" id="depDetailRollbackBtn"><i class="bi bi-arrow-counterclockwise me-1"></i>Rollback to This Snapshot</button>
                </div>
            </div>

            <div class="card border rounded-4 mb-4">
                <div class="card-body p-4">
                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                        <div>
                            <h1 class="h4 fw-bold text-main mb-1">${escapeHtml(dep.version)} &mdash; <span class="text-primary">${escapeHtml(dep.environment)}</span></h1>
                            <div class="fs-12 text-muted">Branch: <code>${escapeHtml(dep.branch)}</code> &bull; Commit: <code>${escapeHtml(dep.commit)}</code> &bull; Duration: ${escapeHtml(dep.duration)}</div>
                        </div>
                        ${depStatusBadge(dep.status)}
                    </div>

                    <h2 class="h6 fw-bold text-main mb-2">Build Output Logs</h2>
                    <pre class="p-4 rounded-4 bg-dark text-light font-monospace fs-12 mb-0 overflow-auto" id="depConsoleLogs" style="max-height: 360px;">${(dep.logs || []).map((l) => escapeHtml(l)).join('\n')}</pre>
                </div>
            </div>
        `;

        root.querySelector('#depDetailRollbackBtn')?.addEventListener('click', async () => {
            const res = await NotificationService.confirm('Rollback Environment?', `Revert ${dep.environment} to ${dep.version}?`);
            if (res?.isConfirmed) {
                const rb = rollbackToDeployment(dep.id);
                NotificationService.toast(`Rolled back cleanly (${rb.version}).`, 'success');
                window.location.href = `deployment-details.html?id=${encodeURIComponent(rb.id)}`;
            }
        });
    };

    render();
}

export function initDeploymentAddPage() {
    const root = document.getElementById('deploymentAddRoot');
    if (!root) return;

    root.innerHTML = `
        <div class="card border rounded-4">
            <div class="card-body p-4">
                <h2 class="h5 fw-bold text-main mb-3">Trigger New Pipeline Deployment</h2>
                <form id="triggerDeployForm" class="row g-3">
                    <div class="col-md-4">
                        <label for="depVersionInput" class="form-label fs-13 fw-semibold">Release Version</label>
                        <input type="text" id="depVersionInput" class="form-control" value="v2.5.0" required>
                    </div>
                    <div class="col-md-4">
                        <label for="depEnvSelect" class="form-label fs-13 fw-semibold">Target Environment</label>
                        <select id="depEnvSelect" class="form-select">
                            <option value="staging" selected>staging</option>
                            <option value="production">production</option>
                            <option value="preview">preview</option>
                        </select>
                    </div>
                    <div class="col-md-4">
                        <label for="depBranchInput" class="form-label fs-13 fw-semibold">Git Branch</label>
                        <input type="text" id="depBranchInput" class="form-control" value="main" required>
                    </div>
                    <div class="col-12">
                        <label for="depNotesInput" class="form-label fs-13 fw-semibold">Changelog / Release Notes</label>
                        <textarea id="depNotesInput" class="form-control" rows="2">Section F interactive workflow bundle and Edge regression gate.</textarea>
                    </div>
                    <div class="col-12">
                        <label class="form-check d-inline-flex align-items-center gap-2 cursor-pointer">
                            <input type="checkbox" id="depSimulateFail" class="form-check-input">
                            <span class="fs-13 text-muted">Simulate failed smoke gate (for rollback testing)</span>
                        </label>
                    </div>
                    <div class="col-12 d-flex gap-2">
                        <button type="submit" class="btn btn-primary rounded-pill px-4"><i class="bi bi-rocket-takeoff me-1"></i>Run Build &amp; Deploy</button>
                        <a href="deployment-list.html" class="btn btn-outline-secondary rounded-pill px-4">Cancel</a>
                    </div>
                </form>
            </div>
        </div>
    `;

    initRoundedSelects(root);

    root.querySelector('#triggerDeployForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const dep = triggerNewDeployment({
            version: root.querySelector('#depVersionInput')?.value,
            environment: root.querySelector('#depEnvSelect')?.value,
            branch: root.querySelector('#depBranchInput')?.value,
            notes: root.querySelector('#depNotesInput')?.value,
            simulateFailure: Boolean(root.querySelector('#depSimulateFail')?.checked),
        });
        NotificationService.toast(`Deployment ${dep.version} ${dep.status}.`, dep.status === 'succeeded' ? 'success' : 'error');
        window.location.href = `deployment-details.html?id=${encodeURIComponent(dep.id)}`;
    });
}

export function initReleasesHistoryPage() {
    const root = document.getElementById('releasesHistoryRoot');
    if (!root) return;

    const render = () => {
        const state = loadAppsState();
        const releases = state.releases || [];

        root.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <a href="deployment-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-arrow-left me-1"></i>Deployments Overview</a>
                <a href="deployment-add.html" class="btn btn-primary btn-sm rounded-pill px-3">New Release Build</a>
            </div>
            <div class="d-flex flex-column gap-3" id="releasesTimelineList">
                ${releases.map((rel) => `
                    <div class="card border rounded-4">
                        <div class="card-body p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
                            <div>
                                <div class="d-flex align-items-center gap-2 mb-1">
                                    <span class="badge bg-primary-subtle text-primary rounded-pill px-3">${escapeHtml(rel.version)}</span>
                                    <span class="badge bg-secondary-subtle text-main rounded-pill px-2">${escapeHtml(rel.tag)}</span>
                                    <span class="fs-12 text-muted">${escapeHtml(rel.date)} &bull; ${escapeHtml(rel.author)}</span>
                                </div>
                                <p class="text-main fs-14 mb-0">${escapeHtml(rel.notes)}</p>
                            </div>
                            <div class="d-flex gap-2">
                                ${rel.deploymentId ? `<a href="deployment-details.html?id=${encodeURIComponent(rel.deploymentId)}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Build Logs</a>` : ''}
                                ${rel.deploymentId ? `<button type="button" class="btn btn-outline-warning btn-sm rounded-pill px-3" data-rel-rollback="${escapeHtml(rel.deploymentId)}">Rollback</button>` : ''}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        root.querySelectorAll('[data-rel-rollback]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const rb = rollbackToDeployment(btn.getAttribute('data-rel-rollback'));
                NotificationService.toast(`Restored ${rb.version}.`, 'success');
                render();
            });
        });
    };

    render();
}
