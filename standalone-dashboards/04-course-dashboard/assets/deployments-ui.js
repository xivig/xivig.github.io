import{t as e}from"./sweet-alert.js";import{t}from"./security.js";import{t as n}from"./rounded-select.js";import{D as r,L as i,b as a}from"./apps-store.js";function o(e){let t={succeeded:`<span class="badge bg-success-subtle text-success rounded-pill px-2 py-1 fs-11"><i class="bi bi-check-circle-fill me-1"></i>Succeeded</span>`,failed:`<span class="badge bg-danger-subtle text-danger rounded-pill px-2 py-1 fs-11"><i class="bi bi-x-circle-fill me-1"></i>Failed</span>`,rolled_back:`<span class="badge bg-warning-subtle text-warning rounded-pill px-2 py-1 fs-11"><i class="bi bi-arrow-counterclockwise me-1"></i>Rolled Back</span>`,running:`<span class="badge bg-info-subtle text-info rounded-pill px-2 py-1 fs-11">Running</span>`};return t[e]||t.succeeded}function s(){let i=document.getElementById(`deploymentListRoot`);if(!i)return;let s=`all`,c=`all`,l=()=>{let u=a(),d=u.deployments||[],f=d.filter(e=>e.status===`succeeded`).length,p=d.length?Math.round(f/d.length*100):100,m=d.filter(e=>!(s!==`all`&&e.environment!==s||c!==`all`&&e.status!==c));i.innerHTML=`
            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Success Rate</div><div class="fs-22 fw-bold text-main mt-1">${p}%</div></div>
                    <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-check-circle fs-18"></i></span>
                </div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Recorded Builds</div><div class="fs-22 fw-bold text-main mt-1" id="depKpiCount">${d.length}</div></div>
                    <span class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-rocket-takeoff fs-18"></i></span>
                </div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Releases Logged</div><div class="fs-22 fw-bold text-main mt-1">${(u.releases||[]).length}</div></div>
                    <span class="rounded-circle bg-info-subtle text-info d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-tags fs-18"></i></span>
                </div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                    <div><div class="fs-12 text-muted fw-medium">Rollbacks</div><div class="fs-22 fw-bold text-main mt-1">${d.filter(e=>e.status===`rolled_back`).length}</div></div>
                    <span class="rounded-circle bg-warning-subtle text-warning d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-arrow-counterclockwise fs-18"></i></span>
                </div></div></div>
            </div>

            <div class="card border rounded-4 overflow-hidden">
                <div class="p-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div class="d-flex gap-2">
                        <select id="depEnvFilter" class="form-select form-select-sm" style="width: 155px;">
                            <option value="all" ${s===`all`?`selected`:``}>All Environments</option>
                            <option value="production" ${s===`production`?`selected`:``}>production</option>
                            <option value="staging" ${s===`staging`?`selected`:``}>staging</option>
                            <option value="preview" ${s===`preview`?`selected`:``}>preview</option>
                        </select>
                        <select id="depStatusFilter" class="form-select form-select-sm" style="width: 150px;">
                            <option value="all" ${c===`all`?`selected`:``}>All Statuses</option>
                            <option value="succeeded" ${c===`succeeded`?`selected`:``}>Succeeded</option>
                            <option value="failed" ${c===`failed`?`selected`:``}>Failed</option>
                            <option value="rolled_back" ${c===`rolled_back`?`selected`:``}>Rolled Back</option>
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
                            ${m.map(e=>`
                                <tr>
                                    <td><div class="fw-bold text-main fs-13">${t(e.version)}</div><div class="fs-11 text-muted">${t(e.branch)} &bull; ${t(e.author)}</div></td>
                                    <td><span class="badge bg-primary-subtle text-primary rounded-pill">${t(e.environment)}</span></td>
                                    <td class="font-monospace fs-12 text-muted">${t(e.commit)}</td>
                                    <td>${o(e.status)}</td>
                                    <td class="fs-12 text-muted">${t(e.duration)}</td>
                                    <td class="text-end text-nowrap">
                                        <a href="deployment-details.html?id=${encodeURIComponent(e.id)}" class="btn btn-outline-primary btn-sm rounded-pill px-2 py-1 fs-11"><i class="bi bi-terminal me-1"></i>Logs</a>
                                        <button type="button" class="btn btn-outline-warning btn-sm rounded-pill px-2 py-1 fs-11" data-dep-rollback="${t(e.id)}"><i class="bi bi-arrow-counterclockwise me-1"></i>Rollback</button>
                                    </td>
                                </tr>
                            `).join(``)}
                        </tbody>
                    </table>
                </div>
            </div>
        `,n(i),i.querySelector(`#depEnvFilter`)?.addEventListener(`change`,e=>{s=e.target.value,l()}),i.querySelector(`#depStatusFilter`)?.addEventListener(`change`,e=>{c=e.target.value,l()}),i.querySelectorAll(`[data-dep-rollback]`).forEach(t=>{t.addEventListener(`click`,async()=>{let n=t.getAttribute(`data-dep-rollback`);if((await e.confirm(`Execute Rollback?`,`Traffic will be restored to this build snapshot.`))?.isConfirmed){let t=r(n);e.toast(`Rollback active: ${t.version}`,`success`),l()}})})};l()}function c(){let n=document.getElementById(`deploymentDetailsRoot`);if(!n)return;let i=new URLSearchParams(window.location.search).get(`id`)||`dep-240`;(()=>{let s=(a().deployments||[]).find(e=>e.id===i)||a().deployments[0];s&&(n.innerHTML=`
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
                            <h1 class="h4 fw-bold text-main mb-1">${t(s.version)} &mdash; <span class="text-primary">${t(s.environment)}</span></h1>
                            <div class="fs-12 text-muted">Branch: <code>${t(s.branch)}</code> &bull; Commit: <code>${t(s.commit)}</code> &bull; Duration: ${t(s.duration)}</div>
                        </div>
                        ${o(s.status)}
                    </div>

                    <h2 class="h6 fw-bold text-main mb-2">Build Output Logs</h2>
                    <pre class="p-4 rounded-4 bg-dark text-light font-monospace fs-12 mb-0 overflow-auto" id="depConsoleLogs" style="max-height: 360px;">${(s.logs||[]).map(e=>t(e)).join(`
`)}</pre>
                </div>
            </div>
        `,n.querySelector(`#depDetailRollbackBtn`)?.addEventListener(`click`,async()=>{if((await e.confirm(`Rollback Environment?`,`Revert ${s.environment} to ${s.version}?`))?.isConfirmed){let t=r(s.id);e.toast(`Rolled back cleanly (${t.version}).`,`success`),window.location.href=`deployment-details.html?id=${encodeURIComponent(t.id)}`}}))})()}function l(){let t=document.getElementById(`deploymentAddRoot`);t&&(t.innerHTML=`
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
    `,n(t),t.querySelector(`#triggerDeployForm`)?.addEventListener(`submit`,n=>{n.preventDefault();let r=i({version:t.querySelector(`#depVersionInput`)?.value,environment:t.querySelector(`#depEnvSelect`)?.value,branch:t.querySelector(`#depBranchInput`)?.value,notes:t.querySelector(`#depNotesInput`)?.value,simulateFailure:!!t.querySelector(`#depSimulateFail`)?.checked});e.toast(`Deployment ${r.version} ${r.status}.`,r.status===`succeeded`?`success`:`error`),window.location.href=`deployment-details.html?id=${encodeURIComponent(r.id)}`}))}function u(){let n=document.getElementById(`releasesHistoryRoot`);if(!n)return;let i=()=>{let o=a().releases||[];n.innerHTML=`
            <div class="d-flex justify-content-between align-items-center mb-4">
                <a href="deployment-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-arrow-left me-1"></i>Deployments Overview</a>
                <a href="deployment-add.html" class="btn btn-primary btn-sm rounded-pill px-3">New Release Build</a>
            </div>
            <div class="d-flex flex-column gap-3" id="releasesTimelineList">
                ${o.map(e=>`
                    <div class="card border rounded-4">
                        <div class="card-body p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
                            <div>
                                <div class="d-flex align-items-center gap-2 mb-1">
                                    <span class="badge bg-primary-subtle text-primary rounded-pill px-3">${t(e.version)}</span>
                                    <span class="badge bg-secondary-subtle text-main rounded-pill px-2">${t(e.tag)}</span>
                                    <span class="fs-12 text-muted">${t(e.date)} &bull; ${t(e.author)}</span>
                                </div>
                                <p class="text-main fs-14 mb-0">${t(e.notes)}</p>
                            </div>
                            <div class="d-flex gap-2">
                                ${e.deploymentId?`<a href="deployment-details.html?id=${encodeURIComponent(e.deploymentId)}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Build Logs</a>`:``}
                                ${e.deploymentId?`<button type="button" class="btn btn-outline-warning btn-sm rounded-pill px-3" data-rel-rollback="${t(e.deploymentId)}">Rollback</button>`:``}
                            </div>
                        </div>
                    </div>
                `).join(``)}
            </div>
        `,n.querySelectorAll(`[data-rel-rollback]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=r(t.getAttribute(`data-rel-rollback`));e.toast(`Restored ${n.version}.`,`success`),i()})})};i()}export{l as initDeploymentAddPage,c as initDeploymentDetailsPage,s as initDeploymentListPage,u as initReleasesHistoryPage};