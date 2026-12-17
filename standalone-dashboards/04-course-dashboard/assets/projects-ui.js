import{t as e}from"./sweet-alert.js";import{t}from"./security.js";import{r as n}from"./cms-assets.js";import{t as r}from"./rounded-select.js";import{H as i,P as a,R as o,_ as s,a as c,b as l,f as u,h as d,i as f,p,w as m,y as h}from"./apps-store.js";var g=Object.freeze([{name:`Marcus Architect`,role:`Systems Architect`,avatar:`images/avatar-01.jpg`},{name:`Sarah Chen`,role:`Design Lead`,avatar:`images/avatar-02.jpg`},{name:`Julian Vance`,role:`Security Lead`,avatar:`images/avatar-03.jpg`},{name:`Elena Vance`,role:`Product Analytics`,avatar:`images/avatar-jane.jpg`},{name:`Alex Carter`,role:`Principal Engineer`,avatar:`images/avatar-05.jpg`}]),_=Object.freeze([`Active`,`At Risk`,`Planned`,`Completed`]),v=Object.freeze([`Critical`,`High`,`Medium`,`Low`]),y=Object.freeze([`Design Systems`,`E-Commerce`,`Security`,`Infrastructure`,`Mobile UI`,`Analytics`,`Engineering`]);function b(e){return`<span class="badge ${{Active:`bg-primary-subtle text-primary`,Completed:`bg-success-subtle text-success`,"At Risk":`bg-danger-subtle text-danger`,Planned:`bg-secondary-subtle text-main`}[e]||`bg-secondary-subtle text-main`} rounded-pill px-2 py-1 fs-11">${t(e)}</span>`}function x(e=`Medium`){return`<span class="badge ${{Critical:`bg-danger-subtle text-danger`,High:`bg-warning-subtle text-warning`,Medium:`bg-info-subtle text-info`,Low:`bg-secondary-subtle text-secondary`}[e]||`bg-secondary-subtle text-secondary`} rounded-pill px-2 py-1 fs-11">${t(e)}</span>`}function S(e){if(!e)return null;let t=new Date(`${e}T00:00:00`);if(Number.isNaN(t.getTime()))return null;let n=new Date;return n.setHours(0,0,0,0),Math.round((t-n)/864e5)}function C(e){if(!e?.deadline)return``;if(e.status===`Completed`)return`<span class="fs-11 text-success fw-semibold"><i class="bi bi-check2-circle me-1"></i>Delivered</span>`;let t=S(e.deadline);return t===null?``:t<0?`<span class="fs-11 text-danger fw-semibold">${Math.abs(t)}d overdue</span>`:t<=5?`<span class="fs-11 text-warning fw-semibold">${t}d left</span>`:`<span class="fs-11 text-muted">${t}d left</span>`}function w(e){let t=m(e?.budget),n=m(e?.spent);return{allocated:t,spent:n,remaining:Math.max(0,t-n),burnPct:t>0?Math.min(100,Math.round(n/t*100)):0}}function T(e){let t=String(e??``);return`"${(/^[=+\-@\t\r]/.test(t)?`'${t}`:t).replace(/"/g,`""`)}"`}function E(e,t=`xivig-projects-portfolio.csv`){let n=[[`ID`,`Project Name`,`Client`,`Category`,`Priority`,`Status`,`Start Date`,`Deadline`,`Allocated ($)`,`Spent ($)`,`Progress (%)`,`Milestones`],...e.map(e=>{let t=h(e),n=w(e);return[e.id,e.name,e.client,e.category||`Engineering`,e.priority||`Medium`,e.status,e.startDate||``,e.deadline||``,n.allocated,n.spent,t.percent,`${t.completed}/${t.total}`]})].map(e=>e.map(T).join(`,`)).join(`\r
`),r=URL.createObjectURL(new Blob([n],{type:`text/csv;charset=utf-8`})),i=document.createElement(`a`);i.href=r,i.download=t,i.click(),URL.revokeObjectURL(r)}function D(e=[]){return`<div class="d-flex align-items-center">${e.slice(0,4).map((e,r)=>`<img src="${t(n(e.avatar,`avatar-01.jpg`))}" alt="${t(e.name)}" title="${t(e.name)}" class="rounded-circle object-fit-cover border border-2 border-white" width="28" height="28" style="${r>0?`margin-left:-8px;`:``}">`).join(``)}</div>`}function O(e){let n=h(e),r=w(e);return`
    <div class="col-md-6 col-xl-4">
        <div class="card border rounded-4 h-100 d-flex flex-column">
            <div class="card-body p-4 d-flex flex-column flex-grow-1">
                <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
                    <span class="fs-12 text-primary fw-semibold text-truncate">${t(e.client)} &bull; ${t(e.category||`Engineering`)}</span>
                    <div class="d-flex align-items-center gap-1 flex-shrink-0">
                        ${x(e.priority)}
                        ${b(e.status)}
                    </div>
                </div>
                <h2 class="h6 fw-bold text-main mb-2"><a href="project-details.html?id=${encodeURIComponent(e.id)}" class="text-main text-decoration-none">${t(e.name)}</a></h2>
                <p class="text-muted fs-13 mb-3 flex-grow-1">${t(e.description)}</p>

                <div class="mb-3">
                    <div class="d-flex justify-content-between fs-11 mb-1">
                        <span class="text-muted">Milestones (${n.completed}/${n.total})</span>
                        <span class="fw-bold text-main">${n.percent}%</span>
                    </div>
                    <div class="progress rounded-pill" style="height: 7px;">
                        <div class="progress-bar ${n.percent===100?`bg-success`:e.status===`At Risk`?`bg-danger`:`bg-primary`}" style="width: ${n.percent}%;"></div>
                    </div>
                </div>

                <div class="d-flex align-items-center justify-content-between fs-12 text-muted mb-3">
                    <span><i class="bi bi-calendar3 me-1"></i>${t(e.deadline)} (${C(e)})</span>
                    <span class="fw-semibold text-main" title="Spent ${s(r.spent)} of ${t(e.budget)}">${t(e.budget)} <span class="text-muted fw-normal">(${r.burnPct}%)</span></span>
                </div>

                <div class="d-flex align-items-center justify-content-between pt-3 border-top gap-2">
                    ${D(e.members)}
                    <div class="d-flex flex-wrap gap-1">
                        <a href="project-details.html?id=${encodeURIComponent(e.id)}" class="btn btn-outline-primary btn-sm rounded-pill px-2 py-1 fs-11">Details</a>
                        <a href="project-edit.html?id=${encodeURIComponent(e.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11" aria-label="Edit ${t(e.name)}" title="Edit project"><i class="bi bi-pencil"></i></a>
                        <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11" data-prj-clone="${t(e.id)}" aria-label="Duplicate ${t(e.name)}" title="Duplicate project"><i class="bi bi-copy"></i></button>
                        <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-1 fs-11" data-prj-del="${t(e.id)}" aria-label="Delete ${t(e.name)}" title="Delete project"><i class="bi bi-trash"></i></button>
                    </div>
                </div>
            </div>
        </div>
    </div>`}function k(e){return`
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
                    ${e.map(e=>{let n=h(e),r=w(e);return`
                        <tr>
                            <td class="ps-4">
                                <a href="project-details.html?id=${encodeURIComponent(e.id)}" class="fw-bold text-main text-decoration-none d-block">${t(e.name)}</a>
                                <span class="fs-12 text-muted">${t(e.client)} &bull; ${t(e.category||`Engineering`)}</span>
                            </td>
                            <td>${x(e.priority)}</td>
                            <td>
                                <select class="form-select form-select-sm rounded-pill" style="min-width: 118px;" data-prj-status="${t(e.id)}" aria-label="Status for ${t(e.name)}">
                                    ${_.map(t=>`<option value="${t}" ${e.status===t?`selected`:``}>${t}</option>`).join(``)}
                                </select>
                            </td>
                            <td>
                                <div class="d-flex align-items-center gap-2" style="min-width: 110px;">
                                    <div class="progress flex-grow-1" style="height:6px;"><div class="progress-bar ${n.percent===100?`bg-success`:`bg-primary`}" style="width:${n.percent}%;"></div></div>
                                    <span class="fs-12 fw-semibold">${n.completed}/${n.total}</span>
                                </div>
                            </td>
                            <td class="fs-12 text-nowrap">
                                <strong class="text-main">${t(e.budget)}</strong>
                                <span class="text-muted d-block fs-11">${s(r.spent)} (${r.burnPct}%)</span>
                            </td>
                            <td class="fs-12 text-nowrap">
                                <div>${t(e.deadline)}</div>
                                ${C(e)}
                            </td>
                            <td>${D(e.members)}</td>
                            <td class="text-end pe-4 text-nowrap">
                                <a href="project-details.html?id=${encodeURIComponent(e.id)}" class="btn btn-outline-primary btn-sm rounded-pill px-2 me-1">Details</a>
                                <a href="project-edit.html?id=${encodeURIComponent(e.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-2 me-1" aria-label="Edit ${t(e.name)}"><i class="bi bi-pencil"></i></a>
                                <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2" data-prj-del="${t(e.id)}" aria-label="Delete ${t(e.name)}"><i class="bi bi-trash"></i></button>
                            </td>
                        </tr>`}).join(``)}
                </tbody>
            </table>
        </div>
    </div>`}function A(){let n=document.getElementById(`projectListRoot`);if(!n)return;let i=`all`,a=`all`,c=`deadline`,u=`grid`,f=``,m=()=>{let g=l().projects||[],y=g.reduce((e,t)=>e+(t.milestones||[]).length,0),b=g.reduce((e,t)=>e+(t.milestones||[]).filter(e=>e.done).length,0),x=g.filter(e=>e.status===`At Risk`).length,S=g.reduce((e,t)=>e+w(t).allocated,0),C=g.reduce((e,t)=>e+w(t).spent,0),T=S>0?Math.round(C/S*100):0,D=f.trim().toLowerCase(),A=g.filter(e=>!(i!==`all`&&e.status!==i||a!==`all`&&(e.priority||`Medium`)!==a||D&&!`${e.name} ${e.client} ${e.category||``} ${e.status}`.toLowerCase().includes(D))).sort((e,t)=>c===`progress`?h(t).percent-h(e).percent:c===`budget`?w(t).allocated-w(e).allocated:c===`name`?String(e.name).localeCompare(String(t.name)):String(e.deadline||``).localeCompare(String(t.deadline||``)));n.innerHTML=`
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
                        <div><div class="fs-12 text-muted fw-medium">Total Projects</div><div class="fs-22 fw-bold text-main mt-1" id="prjKpiTotal">${g.length}</div><div class="fs-11 text-muted">${g.filter(e=>e.status===`Active`).length} active</div></div>
                        <span class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-briefcase fs-18"></i></span>
                    </div></div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                        <div><div class="fs-12 text-muted fw-medium">Portfolio Budget</div><div class="fs-22 fw-bold text-main mt-1">${s(S)}</div><div class="fs-11 text-muted">${T}% utilized (${s(C)})</div></div>
                        <span class="rounded-circle bg-info-subtle text-info d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-wallet2 fs-18"></i></span>
                    </div></div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                        <div><div class="fs-12 text-muted fw-medium">Milestones Hit</div><div class="fs-22 fw-bold text-main mt-1">${b}/${y}</div><div class="fs-11 text-muted">${y?Math.round(b/y*100):0}% completion</div></div>
                        <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-flag-fill fs-18"></i></span>
                    </div></div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100"><div class="card-body d-flex justify-content-between align-items-center">
                        <div><div class="fs-12 text-muted fw-medium">At Risk / Flagged</div><div class="fs-22 fw-bold ${x?`text-danger`:`text-main`} mt-1">${x}</div><div class="fs-11 text-muted">${g.filter(e=>e.status===`Completed`).length} completed</div></div>
                        <span class="rounded-circle bg-danger-subtle text-danger d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-exclamation-triangle fs-18"></i></span>
                    </div></div>
                </div>
            </div>

            <div class="card border rounded-4 mb-4">
                <div class="card-body p-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <div class="input-group input-group-sm" style="width: 240px;">
                            <span class="input-group-text"><i class="bi bi-search"></i></span>
                            <input type="search" id="prjSearchInput" class="form-control" placeholder="Search project, client, tag..." value="${t(f)}">
                        </div>
                        <select id="prjStatusFilter" class="form-select form-select-sm" style="width: 145px;" aria-label="Filter by status">
                            <option value="all" ${i===`all`?`selected`:``}>All Statuses</option>
                            ${_.map(e=>`<option value="${e}" ${i===e?`selected`:``}>${e}</option>`).join(``)}
                        </select>
                        <select id="prjPriorityFilter" class="form-select form-select-sm" style="width: 140px;" aria-label="Filter by priority">
                            <option value="all" ${a===`all`?`selected`:``}>All Priorities</option>
                            ${v.map(e=>`<option value="${e}" ${a===e?`selected`:``}>${e}</option>`).join(``)}
                        </select>
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <select id="prjSortSelect" class="form-select form-select-sm" style="width: 165px;" aria-label="Sort projects">
                            <option value="deadline" ${c===`deadline`?`selected`:``}>Sort: Deadline</option>
                            <option value="progress" ${c===`progress`?`selected`:``}>Sort: Progress</option>
                            <option value="budget" ${c===`budget`?`selected`:``}>Sort: Budget</option>
                            <option value="name" ${c===`name`?`selected`:``}>Sort: Name (A–Z)</option>
                        </select>
                        <div class="btn-group btn-group-sm" role="group" aria-label="View mode">
                            <button type="button" class="btn ${u===`grid`?`btn-primary`:`btn-outline-secondary`}" data-prj-view="grid" aria-label="Grid view"><i class="bi bi-grid"></i></button>
                            <button type="button" class="btn ${u===`table`?`btn-primary`:`btn-outline-secondary`}" data-prj-view="table" aria-label="Table view"><i class="bi bi-list-ul"></i></button>
                        </div>
                    </div>
                </div>
            </div>

            ${A.length===0?`<div class="card border rounded-4 p-5 text-center"><h3 class="h6 fw-bold text-main mb-2">No projects match those filters</h3><p class="small text-muted mb-3">Try clearing search terms or switching status filters.</p><div><button type="button" id="prjResetFiltersBtn" class="btn btn-outline-primary btn-sm rounded-pill px-4">Reset Filters</button></div></div>`:u===`table`?k(A):`<div class="row g-4" id="prjCardsGrid">${A.map(O).join(``)}</div>`}
        `,r(n),n.querySelector(`#prjSearchInput`)?.addEventListener(`input`,e=>{f=e.target.value,m();let t=n.querySelector(`#prjSearchInput`);t&&(t.focus(),t.setSelectionRange(t.value.length,t.value.length))}),n.querySelector(`#prjStatusFilter`)?.addEventListener(`change`,e=>{i=e.target.value,m()}),n.querySelector(`#prjPriorityFilter`)?.addEventListener(`change`,e=>{a=e.target.value,m()}),n.querySelector(`#prjSortSelect`)?.addEventListener(`change`,e=>{c=e.target.value,m()}),n.querySelectorAll(`[data-prj-view]`).forEach(e=>e.addEventListener(`click`,()=>{u=e.dataset.prjView||`grid`,m()})),n.querySelector(`#prjResetFiltersBtn`)?.addEventListener(`click`,()=>{i=`all`,a=`all`,f=``,m()}),n.querySelector(`#prjExportCsvBtn`)?.addEventListener(`click`,()=>{E(A),e.toast(`Exported ${A.length} project records to CSV.`,`success`)}),n.querySelectorAll(`[data-prj-status]`).forEach(t=>t.addEventListener(`change`,()=>{o(t.dataset.prjStatus,t.value),e.toast(`Status updated to ${t.value}.`,`success`),m()})),n.querySelectorAll(`[data-prj-clone]`).forEach(t=>t.addEventListener(`click`,()=>{let n=d(t.dataset.prjClone);n&&(e.toast(`Duplicated "${n.name}".`,`success`),m())})),n.querySelectorAll(`[data-prj-del]`).forEach(t=>t.addEventListener(`click`,async()=>{(await e.confirm(`Delete project?`,`Milestones and member allocations for this project will be removed.`))?.isConfirmed&&(p(t.getAttribute(`data-prj-del`)),e.toast(`Project deleted.`,`success`),m())}))};m(),window.addEventListener(`xivig:apps-change`,e=>{e.detail?.domain===`projects`&&!n.contains(document.activeElement)&&m()})}function j(){let d=document.getElementById(`projectDetailsRoot`);if(!d)return;let p=new URLSearchParams(window.location.search).get(`id`)||`prj-1`,m=`all`,v=()=>{let y=l().projects||[],b=y.find(e=>e.id===p)||y[0];if(!b){d.innerHTML=`<div class="card border rounded-4 p-5 text-center"><h2 class="h5">No projects found</h2><a href="project-add.html" class="btn btn-primary btn-sm rounded-pill mt-2">Create Project</a></div>`;return}p=b.id;let S=h(b),T=w(b),E=(b.milestones||[]).filter(e=>m===`open`?!e.done:m!==`done`||e.done),D=new Set((b.members||[]).map(e=>e.name)),O=g.filter(e=>!D.has(e.name));d.innerHTML=`
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                <div class="d-flex flex-wrap align-items-center gap-2">
                    <a href="project-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-arrow-left me-1"></i>All Projects</a>
                    <select id="prjDetailsSwitcher" class="form-select form-select-sm rounded-pill" style="min-width: 240px;" aria-label="Switch project">
                        ${y.map(e=>`<option value="${t(e.id)}" ${e.id===b.id?`selected`:``}>${t(e.name)} (${t(e.status)})</option>`).join(``)}
                    </select>
                </div>
                <div class="d-flex flex-wrap align-items-center gap-2">
                    <a href="project-timeline.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-calendar-range me-1"></i>Timeline</a>
                    <a href="project-reports.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-bar-chart-line me-1"></i>Budget Reports</a>
                    <a href="project-edit.html?id=${encodeURIComponent(b.id)}" class="btn btn-primary btn-sm rounded-pill px-3"><i class="bi bi-pencil-square me-1"></i>Edit Project</a>
                </div>
            </div>

            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Milestone Progress</div><div class="fs-22 fw-bold text-primary mt-1" id="prjDetailProgressPct">${S.percent}%</div><div class="fs-11 text-muted">${S.completed} of ${S.total} done</div></div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Budget Allocated</div><div class="fs-22 fw-bold text-main mt-1">${t(b.budget)}</div><div class="fs-11 text-muted">${s(T.remaining)} remaining</div></div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Utilized Spend</div><div class="fs-22 fw-bold ${T.burnPct>90?`text-danger`:`text-success`} mt-1">${s(T.spent)}</div><div class="fs-11 text-muted">${T.burnPct}% burn rate</div></div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Target Deadline</div><div class="fs-22 fw-bold text-main mt-1">${t(b.deadline)}</div><div class="fs-11">${C(b)}</div></div></div></div>
            </div>

            <div class="row g-4">
                <div class="col-lg-8">
                    <div class="card border rounded-4 mb-4">
                        <div class="card-body p-4">
                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                <span class="fs-12 text-primary fw-semibold">${t(b.client)} &bull; ${t(b.category||`Engineering`)}</span>
                                <div class="d-flex align-items-center gap-2">
                                    ${x(b.priority)}
                                    <select id="prjDetailsStatusSelect" class="form-select form-select-sm rounded-pill" style="width: 128px;" aria-label="Project status">
                                        ${_.map(e=>`<option value="${e}" ${b.status===e?`selected`:``}>${e}</option>`).join(``)}
                                    </select>
                                </div>
                            </div>
                            <h1 class="h3 fw-bold text-main mb-2">${t(b.name)}</h1>
                            <p class="text-muted fs-14 mb-4">${t(b.description)}</p>

                            <div class="row g-3 mb-4">
                                <div class="col-md-6">
                                    <div class="p-3 rounded-4 border" style="background: var(--bg-subtle);">
                                        <div class="d-flex justify-content-between align-items-center mb-2">
                                            <span class="fw-bold fs-12 text-main">Delivery Completion (${S.completed}/${S.total})</span>
                                            <span class="fw-bold text-primary fs-13">${S.percent}%</span>
                                        </div>
                                        <div class="progress rounded-pill" style="height: 8px;">
                                            <div class="progress-bar ${S.percent===100?`bg-success`:`bg-primary`}" style="width: ${S.percent}%;"></div>
                                        </div>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="p-3 rounded-4 border" style="background: var(--bg-subtle);">
                                        <div class="d-flex justify-content-between align-items-center mb-2">
                                            <span class="fw-bold fs-12 text-main">Budget Utilization</span>
                                            <span class="fw-bold ${T.burnPct>90?`text-danger`:`text-success`} fs-13">${T.burnPct}%</span>
                                        </div>
                                        <div class="progress rounded-pill" style="height: 8px;">
                                            <div class="progress-bar ${T.burnPct>90?`bg-danger`:`bg-success`}" style="width: ${T.burnPct}%;"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                <h2 class="h6 fw-bold text-main mb-0">Interactive Milestones</h2>
                                <div class="btn-group btn-group-sm" role="group" aria-label="Filter milestones">
                                    <button type="button" class="btn ${m===`all`?`btn-primary`:`btn-outline-secondary`}" data-ms-filter="all">All (${(b.milestones||[]).length})</button>
                                    <button type="button" class="btn ${m===`open`?`btn-primary`:`btn-outline-secondary`}" data-ms-filter="open">Open (${S.total-S.completed})</button>
                                    <button type="button" class="btn ${m===`done`?`btn-primary`:`btn-outline-secondary`}" data-ms-filter="done">Done (${S.completed})</button>
                                </div>
                            </div>

                            <div class="d-flex flex-column gap-2 mb-3" id="prjMilestonesList">
                                ${E.map(e=>`
                                    <div class="d-flex align-items-center justify-content-between gap-2 p-3 rounded-4 border">
                                        <label class="d-flex align-items-center gap-3 flex-grow-1 mb-0 cursor-pointer">
                                            <input type="checkbox" class="form-check-input mt-0" data-toggle-ms="${t(e.id)}" ${e.done?`checked`:``}>
                                            <span class="fs-14 ${e.done?`text-decoration-line-through text-muted`:`fw-medium text-main`}">${t(e.title)}</span>
                                        </label>
                                        <div class="d-flex align-items-center gap-2">
                                            ${e.dueDate?`<span class="badge bg-secondary-subtle text-secondary rounded-pill fs-11">${t(e.dueDate)}</span>`:``}
                                            <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-0" data-del-ms="${t(e.id)}" aria-label="Remove milestone ${t(e.title)}"><i class="bi bi-x-lg"></i></button>
                                        </div>
                                    </div>
                                `).join(``)||`<p class="text-muted small py-2 mb-0">No milestones in this view.</p>`}
                            </div>

                            <form id="prjAddMilestoneForm" class="row g-2">
                                <div class="col-sm-7">
                                    <input type="text" id="prjNewMilestoneInput" class="form-control form-control-sm" placeholder="Add new delivery milestone..." required>
                                </div>
                                <div class="col-sm-3">
                                    <input type="date" id="prjNewMilestoneDate" class="form-control form-control-sm" value="${t(b.deadline||``)}" aria-label="Milestone due date">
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
                                ${(b.activity||[]).map(e=>`
                                    <div class="p-3 rounded-3 border" style="background: var(--bg-subtle);">
                                        <div class="d-flex justify-content-between fs-11 text-muted mb-1">
                                            <strong class="text-main">${t(e.author)}</strong>
                                            <span>${t(e.at)}</span>
                                        </div>
                                        <div class="fs-13 text-main">${t(e.text)}</div>
                                    </div>
                                `).join(``)||`<p class="text-muted small mb-0">No delivery notes recorded yet.</p>`}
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
                                    <span class="fw-semibold text-main">${t(b.startDate||`—`)}</span>
                                </div>
                                <div class="p-2 px-3 rounded-3 border d-flex justify-content-between" style="background: var(--bg-subtle);">
                                    <span class="text-muted">Target Deadline</span>
                                    <span class="fw-bold text-main">${t(b.deadline)}</span>
                                </div>
                            </div>
                            <label for="prjRiskInput" class="form-label fs-12 fw-semibold text-muted">Risks &amp; Blockers</label>
                            <textarea id="prjRiskInput" class="form-control form-control-sm mb-2" rows="3" maxlength="400">${t(b.risks||``)}</textarea>
                            <button type="button" id="prjSaveRiskBtn" class="btn btn-outline-primary btn-sm rounded-pill px-3">Save Risk Note</button>
                        </div>
                    </div>

                    <div class="card border rounded-4">
                        <div class="card-body p-4">
                            <h2 class="h6 fw-bold text-main mb-3">Assigned Team (${(b.members||[]).length})</h2>
                            <div class="d-flex flex-column gap-2 mb-3">
                                ${(b.members||[]).map(e=>`
                                    <div class="d-flex align-items-center justify-content-between gap-2 p-2 rounded-3 border">
                                        <div class="d-flex align-items-center gap-2 min-w-0">
                                            <img src="${t(n(e.avatar,`avatar-01.jpg`))}" alt="${t(e.name)}" class="rounded-circle object-fit-cover" width="34" height="34">
                                            <div class="min-w-0">
                                                <div class="fw-semibold fs-13 text-main text-truncate">${t(e.name)}</div>
                                                <div class="fs-11 text-muted text-truncate">${t(e.role)}</div>
                                            </div>
                                        </div>
                                        ${(b.members||[]).length>1?`<button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-0" data-remove-member="${t(e.name)}" aria-label="Remove ${t(e.name)}"><i class="bi bi-x"></i></button>`:``}
                                    </div>
                                `).join(``)}
                            </div>
                            ${O.length?`
                            <div class="input-group input-group-sm">
                                <select id="prjAddMemberSelect" class="form-select form-select-sm" aria-label="Assign member">
                                    ${O.map(e=>`<option value="${t(e.name)}">${t(e.name)} (${t(e.role)})</option>`).join(``)}
                                </select>
                                <button type="button" id="prjAddMemberBtn" class="btn btn-outline-primary">Assign</button>
                            </div>`:`<span class="fs-11 text-muted">All directory members are assigned.</span>`}
                        </div>
                    </div>
                </div>
            </div>
        `,r(d),d.querySelector(`#prjDetailsSwitcher`)?.addEventListener(`change`,e=>{p=e.target.value,v()}),d.querySelector(`#prjDetailsStatusSelect`)?.addEventListener(`change`,t=>{o(b.id,t.target.value),e.toast(`Project status updated to ${t.target.value}.`,`success`),v()}),d.querySelectorAll(`[data-ms-filter]`).forEach(e=>e.addEventListener(`click`,()=>{m=e.dataset.msFilter||`all`,v()})),d.querySelectorAll(`[data-toggle-ms]`).forEach(e=>e.addEventListener(`change`,()=>{a(b.id,e.getAttribute(`data-toggle-ms`)),v()})),d.querySelectorAll(`[data-del-ms]`).forEach(t=>t.addEventListener(`click`,()=>{u(b.id,t.dataset.delMs),e.toast(`Milestone removed.`,`info`),v()})),d.querySelector(`#prjAddMilestoneForm`)?.addEventListener(`submit`,t=>{t.preventDefault();try{c(b.id,d.querySelector(`#prjNewMilestoneInput`)?.value,d.querySelector(`#prjNewMilestoneDate`)?.value),e.toast(`Milestone added.`,`success`),v()}catch(t){e.toast(t.message||`Milestone error`,`warning`)}}),d.querySelector(`#prjActivityForm`)?.addEventListener(`submit`,t=>{t.preventDefault();try{f(b.id,d.querySelector(`#prjActivityInput`)?.value),e.toast(`Activity note logged.`,`success`),v()}catch(t){e.toast(t.message||`Note error`,`warning`)}}),d.querySelector(`#prjSaveRiskBtn`)?.addEventListener(`click`,()=>{let t=d.querySelector(`#prjRiskInput`)?.value||``;i({...b,risks:t}),e.toast(`Risk notes updated.`,`success`),v()}),d.querySelector(`#prjAddMemberBtn`)?.addEventListener(`click`,()=>{let t=d.querySelector(`#prjAddMemberSelect`)?.value,n=g.find(e=>e.name===t);n&&(i({...b,members:[...b.members||[],n]}),e.toast(`${n.name} assigned.`,`success`),v())}),d.querySelectorAll(`[data-remove-member]`).forEach(t=>t.addEventListener(`click`,()=>{let n=(b.members||[]).filter(e=>e.name!==t.dataset.removeMember);i({...b,members:n}),e.toast(`${t.dataset.removeMember} unassigned.`,`info`),v()}))};v()}function M(){let n=document.getElementById(`projectFormRoot`);if(!n)return;let a=new URLSearchParams(window.location.search),o=window.location.pathname.includes(`project-edit.html`),s=l().projects||[],c=a.get(`id`)||(o&&s[0]?s[0].id:``),u=[],d=e=>{u=e?(e.milestones||[]).map(e=>({...e})):[{id:`ms-new-${Date.now()}-1`,title:`Architecture & Token Specification`,dueDate:new Date(Date.now()+6048e5).toISOString().slice(0,10),done:!1},{id:`ms-new-${Date.now()}-2`,title:`Core Implementation & Review`,dueDate:new Date(Date.now()+12096e5).toISOString().slice(0,10),done:!1},{id:`ms-new-${Date.now()}-3`,title:`QA & Accessibility Sign-Off`,dueDate:new Date(Date.now()+18144e5).toISOString().slice(0,10),done:!1}]};d(c?s.find(e=>e.id===c):null);let f=()=>{let a=l().projects||[],s=c?a.find(e=>e.id===c):null,p=new Set((s?.members||[g[0]]).map(e=>e.name)),h=s?.startDate||new Date().toISOString().slice(0,10),b=s?.deadline||new Date(Date.now()+18144e5).toISOString().slice(0,10),x=m(s?.budget||35e3),S=m(s?.spent||0),C=x>0?Math.min(100,Math.round(S/x*100)):0;n.innerHTML=`
            <div class="card border rounded-4">
                <div class="card-body p-4">
                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 pb-3 border-bottom">
                        <div>
                            <span class="text-primary fw-semibold small text-uppercase">${s?`Edit initiative`:`New initiative`}</span>
                            <h2 class="h4 fw-bold text-main mb-0 mt-1">${s?`Edit Project: ${t(s.name)}`:`Create New Project`}</h2>
                        </div>
                        ${o&&a.length?`
                        <div class="d-flex align-items-center gap-2">
                            <label for="prjFormSwitcher" class="small text-muted mb-0">Select project:</label>
                            <select id="prjFormSwitcher" class="form-select form-select-sm rounded-pill" style="min-width: 220px;">
                                ${a.map(e=>`<option value="${t(e.id)}" ${e.id===s?.id?`selected`:``}>${t(e.name)}</option>`).join(``)}
                            </select>
                        </div>`:``}
                    </div>

                    <form id="projectEditorForm" class="row g-3">
                        <div class="col-md-6">
                            <label for="prjNameInput" class="form-label fs-13 fw-semibold">Project Name</label>
                            <input type="text" id="prjNameInput" class="form-control" value="${t(s?.name||``)}" placeholder="e.g., Enterprise Billing Portal v2" required>
                        </div>
                        <div class="col-md-3">
                            <label for="prjClientInput" class="form-label fs-13 fw-semibold">Client / Sponsor</label>
                            <input type="text" id="prjClientInput" class="form-control" value="${t(s?.client||`Internal Platform`)}">
                        </div>
                        <div class="col-md-3">
                            <label for="prjCategorySelect" class="form-label fs-13 fw-semibold">Category</label>
                            <select id="prjCategorySelect" class="form-select">
                                ${y.map(e=>`<option value="${t(e)}" ${(s?.category||`Engineering`)===e?`selected`:``}>${t(e)}</option>`).join(``)}
                            </select>
                        </div>

                        <div class="col-md-3">
                            <label for="prjStatusSelect" class="form-label fs-13 fw-semibold">Status</label>
                            <select id="prjStatusSelect" class="form-select">
                                ${_.map(e=>`<option value="${e}" ${(s?.status||`Active`)===e?`selected`:``}>${e}</option>`).join(``)}
                            </select>
                        </div>
                        <div class="col-md-3">
                            <label for="prjPrioritySelect" class="form-label fs-13 fw-semibold">Priority</label>
                            <select id="prjPrioritySelect" class="form-select">
                                ${v.map(e=>`<option value="${e}" ${(s?.priority||`Medium`)===e?`selected`:``}>${e}</option>`).join(``)}
                            </select>
                        </div>
                        <div class="col-md-3">
                            <label for="prjStartInput" class="form-label fs-13 fw-semibold">Start Date</label>
                            <input type="date" id="prjStartInput" class="form-control" value="${t(h)}">
                        </div>
                        <div class="col-md-3">
                            <label for="prjDeadlineInput" class="form-label fs-13 fw-semibold">Target Deadline</label>
                            <input type="date" id="prjDeadlineInput" class="form-control" value="${t(b)}">
                        </div>

                        <div class="col-md-4">
                            <label for="prjBudgetInput" class="form-label fs-13 fw-semibold">Allocated Budget</label>
                            <input type="text" id="prjBudgetInput" class="form-control" value="${t(s?.budget||`$35,000`)}">
                        </div>
                        <div class="col-md-4">
                            <label for="prjSpentInput" class="form-label fs-13 fw-semibold">Utilized Spend ($)</label>
                            <input type="number" id="prjSpentInput" class="form-control" min="0" step="100" value="${S}">
                        </div>
                        <div class="col-md-4 d-flex flex-column justify-content-end">
                            <div class="p-2 px-3 rounded-3 border" style="background: var(--bg-subtle);">
                                <div class="d-flex justify-content-between fs-11 mb-1">
                                    <span class="text-muted">Live Burn Rate</span>
                                    <span class="fw-bold text-main" id="prjFormBurnText">${C}%</span>
                                </div>
                                <div class="progress rounded-pill" style="height: 6px;"><div id="prjFormBurnBar" class="progress-bar ${C>90?`bg-danger`:`bg-primary`}" style="width: ${C}%;"></div></div>
                            </div>
                        </div>

                        <div class="col-md-7">
                            <label for="prjDescInput" class="form-label fs-13 fw-semibold">Scope &amp; Deliverables</label>
                            <textarea id="prjDescInput" class="form-control" rows="3" placeholder="Outline core deliverables and target outcomes...">${t(s?.description||``)}</textarea>
                        </div>
                        <div class="col-md-5">
                            <label for="prjRisksInput" class="form-label fs-13 fw-semibold">Risks &amp; Dependencies</label>
                            <textarea id="prjRisksInput" class="form-control" rows="3" placeholder="Highlight blockers, third-party dependencies, or resource constraints...">${t(s?.risks||``)}</textarea>
                        </div>

                        <div class="col-12">
                            <div class="form-label fs-13 fw-semibold">Assign Team Members</div>
                            <div class="d-flex flex-wrap gap-2">
                                ${g.map(e=>`
                                    <label class="btn btn-outline-secondary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-2 cursor-pointer">
                                        <input type="checkbox" class="form-check-input mt-0 prj-member-cb" value="${t(e.name)}" ${p.has(e.name)?`checked`:``}>
                                        <span>${t(e.name)}</span>
                                    </label>
                                `).join(``)}
                            </div>
                        </div>

                        <div class="col-12">
                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                <span class="form-label fs-13 fw-semibold mb-0">Delivery Milestones (${u.length})</span>
                                <button type="button" id="prjFormAddMsBtn" class="btn btn-outline-primary btn-sm rounded-pill px-3"><i class="bi bi-plus-lg me-1"></i>Add Milestone</button>
                            </div>
                            <div class="d-flex flex-column gap-2" id="prjFormMilestonesList">
                                ${u.map((e,n)=>`
                                    <div class="row g-2 align-items-center" data-ms-row="${n}">
                                        <div class="col-auto">
                                            <input type="checkbox" class="form-check-input prj-ms-done" data-idx="${n}" ${e.done?`checked`:``} aria-label="Milestone completed">
                                        </div>
                                        <div class="col">
                                            <input type="text" class="form-control form-control-sm prj-ms-title" data-idx="${n}" value="${t(e.title)}" placeholder="Milestone title" required>
                                        </div>
                                        <div class="col-sm-3">
                                            <input type="date" class="form-control form-control-sm prj-ms-date" data-idx="${n}" value="${t(e.dueDate||b)}" aria-label="Milestone target date">
                                        </div>
                                        <div class="col-auto">
                                            <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2" data-remove-ms-row="${n}" aria-label="Remove milestone"><i class="bi bi-trash"></i></button>
                                        </div>
                                    </div>
                                `).join(``)}
                            </div>
                        </div>

                        <div class="col-12 d-flex flex-wrap gap-2 mt-3 pt-3 border-top">
                            <button type="submit" class="btn btn-primary rounded-pill px-4">${s?`Save Changes`:`Create Project`}</button>
                            ${s?`<a href="project-details.html?id=${encodeURIComponent(s.id)}" class="btn btn-outline-primary rounded-pill px-4">Open Details</a>`:``}
                            <a href="project-list.html" class="btn btn-outline-secondary rounded-pill px-4">Cancel</a>
                        </div>
                    </form>
                </div>
            </div>
        `,r(n);let w=()=>{let e=m(n.querySelector(`#prjBudgetInput`)?.value),t=m(n.querySelector(`#prjSpentInput`)?.value),r=e>0?Math.min(100,Math.round(t/e*100)):0,i=n.querySelector(`#prjFormBurnText`),a=n.querySelector(`#prjFormBurnBar`);i&&(i.textContent=`${r}%`),a&&(a.style.width=`${r}%`,a.className=`progress-bar ${r>90?`bg-danger`:`bg-primary`}`)},T=()=>{u=[...n.querySelectorAll(`#prjFormMilestonesList [data-ms-row]`)].map((e,t)=>({id:u[t]?.id||`ms-new-${Date.now()}-${t}`,title:e.querySelector(`.prj-ms-title`)?.value||``,dueDate:e.querySelector(`.prj-ms-date`)?.value||``,done:!!e.querySelector(`.prj-ms-done`)?.checked}))};n.querySelector(`#prjBudgetInput`)?.addEventListener(`input`,w),n.querySelector(`#prjSpentInput`)?.addEventListener(`input`,w),n.querySelector(`#prjFormSwitcher`)?.addEventListener(`change`,e=>{c=e.target.value,d(l().projects.find(e=>e.id===c)),f()}),n.querySelector(`#prjFormAddMsBtn`)?.addEventListener(`click`,()=>{T(),u.push({id:`ms-new-${Date.now()}`,title:``,dueDate:n.querySelector(`#prjDeadlineInput`)?.value||b,done:!1}),f();let e=n.querySelectorAll(`.prj-ms-title`);e[e.length-1]?.focus()}),n.querySelectorAll(`[data-remove-ms-row]`).forEach(t=>t.addEventListener(`click`,()=>{T();let n=Number(t.dataset.removeMsRow);u.length>1?(u.splice(n,1),f()):e.toast(`At least one milestone is recommended.`,`warning`)})),n.querySelector(`#projectEditorForm`)?.addEventListener(`submit`,t=>{t.preventDefault();try{T();let t=n.querySelector(`#prjStartInput`)?.value||h,r=n.querySelector(`#prjDeadlineInput`)?.value||b;if(t&&r&&r<t){e.toast(`Target deadline must be on or after the start date.`,`warning`);return}let a=Array.from(n.querySelectorAll(`.prj-member-cb:checked`)).map(e=>e.value),o=g.filter(e=>a.includes(e.name)),c=u.filter(e=>e.title.trim()),l=i({id:s?.id,name:n.querySelector(`#prjNameInput`)?.value,client:n.querySelector(`#prjClientInput`)?.value,category:n.querySelector(`#prjCategorySelect`)?.value,status:n.querySelector(`#prjStatusSelect`)?.value,priority:n.querySelector(`#prjPrioritySelect`)?.value,startDate:t,deadline:r,budget:n.querySelector(`#prjBudgetInput`)?.value,spent:n.querySelector(`#prjSpentInput`)?.value,description:n.querySelector(`#prjDescInput`)?.value,risks:n.querySelector(`#prjRisksInput`)?.value,members:o,milestones:c});e.toast(`Project "${l.name}" saved.`,`success`),window.location.href=`project-details.html?id=${encodeURIComponent(l.id)}`}catch(t){e.toast(t.message||`Project save failed.`,`error`)}})};f()}export{_ as PROJECT_STATUSES,S as daysUntilDate,C as deadlineBadge,E as exportProjectsCsv,w as getBudgetMetrics,j as initProjectDetailsPage,M as initProjectFormPage,A as initProjectListPage,x as priorityBadge,b as statusBadge};