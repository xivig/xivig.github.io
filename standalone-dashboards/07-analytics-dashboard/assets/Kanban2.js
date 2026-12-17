import{f as e}from"./vendor-core.js";import{t}from"./vendor-sortable.js";import{t as n}from"./sweet-alert.js";import{t as r}from"./security.js";import{r as i}from"./cms-assets.js";import{t as a}from"./rounded-select.js";import{C as o,V as s,b as c,d as l}from"./apps-store.js";var u=[{id:`todo`,label:`To Do`,badgeCls:`bg-primary-subtle text-primary`,borderCls:`border-primary`},{id:`inprogress`,label:`In Progress`,badgeCls:`bg-info-subtle text-info`,borderCls:`border-info`},{id:`review`,label:`In Review`,badgeCls:`bg-warning-subtle text-warning`,borderCls:`border-warning`},{id:`completed`,label:`Completed`,badgeCls:`bg-success-subtle text-success`,borderCls:`border-success`}],d={"Marcus Architect":`images/avatar-01.jpg`,"Sarah Chen":`images/avatar-02.jpg`,"Julian Vance":`images/avatar-03.jpg`,"Elena Vance":`images/avatar-jane.jpg`,"Alex Carter":`images/avatar-05.jpg`},f=()=>{let f=document.getElementById(`kanbanBoardHost`);if(!f)return;let p=``,m=`all`,h=!1,g=`All Swimlanes`,_=e=>e===`Urgent`?`bg-danger-subtle text-danger`:e===`High`?`bg-warning-subtle text-warning`:`bg-secondary-subtle text-main`,v=(e,t)=>`
        <div class="card kanban-card border rounded-4 p-3 border-start border-4 ${t} cursor-grab" data-task-id="${r(e.id)}">
            <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                <span class="badge bg-primary-subtle text-primary rounded-pill fs-11">${r(e.swimlane||`Engineering`)}</span>
                <div class="d-flex align-items-center gap-1">
                    <span class="badge ${_(e.priority)} rounded-pill fs-11">${r(e.priority)}</span>
                    <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-0 fs-11" data-kanban-del="${r(e.id)}" title="Delete card"><i class="bi bi-x"></i></button>
                </div>
            </div>
            <h3 class="h6 fw-bold fs-14 text-main mb-1">${r(e.title)}</h3>
            <p class="text-muted fs-12 mb-3">${r(e.description||``)}</p>
            <div class="d-flex align-items-center justify-content-between pt-2 border-top fs-11 text-muted">
                <div class="d-flex align-items-center gap-2 min-w-0">
                    <img src="${r(i(e.avatar||d[e.assignee],`avatar-01.jpg`))}" alt="${r(e.assignee)}" class="rounded-circle object-fit-cover" width="24" height="24">
                    <span class="text-main fw-medium text-truncate">${r(e.assignee)}</span>
                </div>
                <span class="flex-shrink-0"><i class="bi bi-calendar3 me-1"></i>${r(e.dueDate||``)}</span>
            </div>
        </div>
    `,y=()=>{f.querySelectorAll(`.kanban-dropzone`).forEach(e=>{new t(e,{group:`kanban_board`,animation:180,ghostClass:`kanban-ghost`,chosenClass:`kanban-chosen`,dragClass:`kanban-drag`,handle:`.kanban-card`,onEnd:e=>{let t=e.item?.getAttribute(`data-task-id`),n=e.to?.getAttribute(`data-col-id`),r=e.to?.getAttribute(`data-swimlane-id`)||void 0;t&&n&&(o(t,n,r),b())}})})},b=()=>{let e=c(),t=p.trim().toLowerCase(),i=(e.kanbanTasks||[]).filter(e=>!(g!==`All Swimlanes`&&e.swimlane!==g||m===`high`&&![`Urgent`,`High`].includes(e.priority)||m===`mine`&&e.assignee!==`Marcus Architect`||t&&!`${e.title} ${e.description} ${e.assignee} ${e.swimlane}`.toLowerCase().includes(t)));f.innerHTML=(h?[`Engineering`,`Design`,`Security`,`Operations`]:[null]).map(e=>{let t=e?i.filter(t=>t.swimlane===e):i;return`
            <div class="${e?`mb-4 p-3 rounded-4 border`:``}" ${e?`style="background: var(--bg-subtle);"`:``}>
                ${e?`
                    <div class="d-flex align-items-center justify-content-between mb-3">
                        <h3 class="h6 fw-bold text-main mb-0"><i class="bi bi-layers me-2 text-primary"></i>Swimlane: ${r(e)}</h3>
                        <span class="badge bg-secondary-subtle text-main rounded-pill">${t.length} tasks</span>
                    </div>`:``}
                <div class="d-flex flex-nowrap gap-3 overflow-auto pb-2 custom-scroll">
                    ${u.map(n=>{let r=t.filter(e=>e.status===n.id);return`
                        <div class="kanban-column flex-shrink-0 p-3 rounded-4 border" style="width: 310px; background: var(--card-bg);">
                            <div class="d-flex align-items-center justify-content-between mb-3">
                                <span class="fw-bold fs-14 text-main">${n.label}</span>
                                <span class="badge ${n.badgeCls} rounded-pill" data-count-for="${n.id}">${r.length}</span>
                            </div>
                            <div id="${e?`${e}-${n.id}`:n.id}" class="kanban-dropzone d-flex flex-column gap-3" data-col-id="${n.id}" data-swimlane-id="${e||``}" style="min-height: 110px;">
                                ${r.map(e=>v(e,n.borderCls)).join(``)}
                            </div>
                        </div>`}).join(``)}
                </div>
            </div>`}).join(``),y(),f.querySelectorAll(`[data-kanban-del]`).forEach(e=>{e.addEventListener(`click`,t=>{t.stopPropagation();let r=e.getAttribute(`data-kanban-del`);l(r),n.toast(`Task removed from board.`,`success`),b()})})};document.getElementById(`kanbanSearchInput`)?.addEventListener(`input`,e=>{p=e.target.value,b()}),document.querySelectorAll(`[data-kanban-filter]`).forEach(e=>{e.addEventListener(`click`,()=>{m=e.getAttribute(`data-kanban-filter`)||`all`,document.querySelectorAll(`[data-kanban-filter]`).forEach(t=>t.classList.toggle(`active`,t===e)),b()})}),document.getElementById(`kanbanSwimlaneToggleBtn`)?.addEventListener(`click`,e=>{h=!h,e.currentTarget.className=`btn btn-sm rounded-pill px-3 ${h?`btn-primary`:`btn-outline-secondary`}`,b()}),document.getElementById(`kanbanSwimlaneFilter`)?.addEventListener(`change`,e=>{g=e.target.value,b()});let x=document.getElementById(`pagePrimaryActionBtn`),S=document.getElementById(`addKanbanTaskModal`);x&&S&&(x.dataset.pageActionHandled=`true`,x.addEventListener(`click`,()=>{e.getOrCreateInstance(S).show()})),document.getElementById(`addKanbanTaskForm`)?.addEventListener(`submit`,t=>{t.preventDefault();try{let r=document.getElementById(`taskAssigneeSelect`)?.value||`Marcus Architect`,i=s({title:document.getElementById(`taskTitleInput`)?.value,description:document.getElementById(`taskDescInput`)?.value,status:document.getElementById(`taskColumnSelect`)?.value||`todo`,priority:document.getElementById(`taskPrioritySelect`)?.value||`Normal`,swimlane:document.getElementById(`taskTagSelect`)?.value||`Engineering`,assignee:r,avatar:d[r]||`images/avatar-01.jpg`});t.target.reset(),S&&e.getOrCreateInstance(S).hide(),n.toast(`Added "${i.title}" to ${i.swimlane}.`,`success`),b()}catch(e){n.toast(e.message||`Unable to add task.`,`error`)}}),b(),a(document)};export{f as initKanban};