import{f as e}from"./vendor-core.js";import{t}from"./sweet-alert.js";import{t as n}from"./security.js";import{r}from"./cms-assets.js";import{t as i}from"./rounded-select.js";import{F as a,U as o,b as s,m as c,o as l,v as u}from"./apps-store.js";var d=()=>{let d=document.getElementById(`taskManagerRoot`);if(!d)return;let f=`all`,p=`all`,m=``,h=``,g=e=>e===`Urgent`?`bg-danger-subtle text-danger`:e===`High`?`bg-warning-subtle text-warning`:e===`Low`?`bg-secondary-subtle text-muted`:`bg-primary-subtle text-primary`,_=()=>{let v=s().tasks||[],y=u(new Date);h&&v.some(e=>e.id===h)||(h=v[0]?.id||``);let b=v.find(e=>e.id===h),x=m.trim().toLowerCase(),S=v.filter(e=>!(f!==`all`&&e.priority!==f||p!==`all`&&e.status!==p||x&&!`${e.title} ${e.category} ${e.assignee?.name||``}`.toLowerCase().includes(x)));d.innerHTML=`
            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100">
                        <div class="card-body d-flex justify-content-between align-items-center">
                            <div>
                                <div class="fs-12 text-muted fw-medium">Total Tasks</div>
                                <div class="fs-22 fw-bold text-main mt-1" id="kpiTotalTasks">${v.length}</div>
                            </div>
                            <span class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-list-task fs-18"></i></span>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100">
                        <div class="card-body d-flex justify-content-between align-items-center">
                            <div>
                                <div class="fs-12 text-muted fw-medium">In Progress</div>
                                <div class="fs-22 fw-bold text-main mt-1" id="kpiInProgressTasks">${v.filter(e=>e.status===`inprogress`).length}</div>
                            </div>
                            <span class="rounded-circle bg-info-subtle text-info d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-arrow-repeat fs-18"></i></span>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100">
                        <div class="card-body d-flex justify-content-between align-items-center">
                            <div>
                                <div class="fs-12 text-muted fw-medium">Active Reminders</div>
                                <div class="fs-22 fw-bold text-main mt-1" id="kpiDueReminders">${y.length}</div>
                            </div>
                            <span class="rounded-circle bg-warning-subtle text-warning d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-bell-fill fs-18"></i></span>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100">
                        <div class="card-body d-flex justify-content-between align-items-center">
                            <div>
                                <div class="fs-12 text-muted fw-medium">Completed</div>
                                <div class="fs-22 fw-bold text-main mt-1" id="kpiCompletedTasks">${v.filter(e=>e.status===`completed`).length}</div>
                            </div>
                            <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-check2-all fs-18"></i></span>
                        </div>
                    </div>
                </div>
            </div>

            ${y.length>0?`
                <div class="alert alert-warning rounded-4 d-flex align-items-center justify-content-between gap-2 mb-4" id="taskReminderBanner">
                    <span class="fs-13"><i class="bi bi-alarm-fill me-2"></i><strong>${y.length} active reminder(s) due:</strong> ${y.map(e=>n(e.title)).join(`, `)}</span>
                </div>
            `:``}

            <div class="row g-4">
                <div class="col-xl-7">
                    <div class="card border rounded-4">
                        <div class="card-body p-3 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2">
                            <div class="input-group input-group-sm" style="width: 220px;">
                                <span class="input-group-text"><i class="bi bi-search"></i></span>
                                <input type="search" id="taskSearchInput" class="form-control" placeholder="Search tasks..." value="${n(m)}">
                            </div>
                            <div class="d-flex flex-wrap gap-2">
                                <select id="taskPriorityFilter" class="form-select form-select-sm" style="width: 135px;">
                                    <option value="all" ${f===`all`?`selected`:``}>All Priorities</option>
                                    <option value="Urgent" ${f===`Urgent`?`selected`:``}>Urgent</option>
                                    <option value="High" ${f===`High`?`selected`:``}>High</option>
                                    <option value="Normal" ${f===`Normal`?`selected`:``}>Normal</option>
                                    <option value="Low" ${f===`Low`?`selected`:``}>Low</option>
                                </select>
                                <select id="taskStatusFilter" class="form-select form-select-sm" style="width: 135px;">
                                    <option value="all" ${p===`all`?`selected`:``}>All Statuses</option>
                                    <option value="inprogress" ${p===`inprogress`?`selected`:``}>In Progress</option>
                                    <option value="upcoming" ${p===`upcoming`?`selected`:``}>Upcoming</option>
                                    <option value="completed" ${p===`completed`?`selected`:``}>Completed</option>
                                </select>
                                <button type="button" class="btn btn-primary btn-sm rounded-pill px-3" id="taskOpenCreateModalBtn">
                                    <i class="bi bi-plus-lg me-1"></i>New Task
                                </button>
                            </div>
                        </div>

                        <div class="p-3 d-flex flex-column gap-2" id="taskListContainer">
                            ${S.length===0?`<div class="p-4 text-center text-muted fs-13">No tasks match current filters.</div>`:S.map(e=>{let t=(e.subtasks||[]).length,i=(e.subtasks||[]).filter(e=>e.done).length;return`
                                <div class="p-3 rounded-4 border ${e.id===b?.id?`border-primary bg-primary-subtle`:``}" data-task-card="${n(e.id)}">
                                    <div class="d-flex align-items-start gap-3">
                                        <input type="checkbox" class="form-check-input mt-1" data-task-done="${n(e.id)}" ${e.status===`completed`?`checked`:``} aria-label="Toggle task completion">
                                        <div class="flex-grow-1 min-w-0">
                                            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                                                <button type="button" class="btn btn-link p-0 text-start fw-bold fs-14 text-main text-decoration-none ${e.status===`completed`?`text-decoration-line-through opacity-75`:``}" data-select-task="${n(e.id)}">
                                                    ${n(e.title)}
                                                </button>
                                                <div class="d-flex align-items-center gap-1">
                                                    <span class="badge ${g(e.priority)} rounded-pill fs-11">${n(e.priority)}</span>
                                                    <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-0 fs-11" data-del-task="${n(e.id)}"><i class="bi bi-trash"></i></button>
                                                </div>
                                            </div>
                                            <div class="d-flex flex-wrap align-items-center gap-3 fs-12 text-muted">
                                                <span><i class="bi bi-calendar3 me-1"></i>Due: ${n(e.dueDate)}</span>
                                                ${e.reminderAt?`<span class="text-warning"><i class="bi bi-bell me-1"></i>${n(e.reminderAt.replace(`T`,` `))}</span>`:``}
                                                <span><i class="bi bi-check2-square me-1"></i>Subtasks: ${i}/${t}</span>
                                                <span class="ms-auto d-inline-flex align-items-center gap-1">
                                                    <img src="${n(r(e.assignee?.avatar,`avatar-01.jpg`))}" alt="${n(e.assignee?.name||`Assignee`)}" class="rounded-circle object-fit-cover" width="20" height="20">
                                                    ${n(e.assignee?.name||`Alex`)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>`}).join(``)}
                        </div>
                    </div>
                </div>

                <div class="col-xl-5">
                    <div class="card border rounded-4">
                        <div class="card-body p-4" id="taskDetailPane">
                            ${b?`
                                <div class="d-flex justify-content-between align-items-center mb-3">
                                    <span class="badge ${g(b.priority)} rounded-pill px-3 py-1">${n(b.priority)} Priority</span>
                                    <span class="fs-12 text-muted">${n(b.category)}</span>
                                </div>
                                <h2 class="h5 fw-bold text-main mb-3">${n(b.title)}</h2>

                                <div class="row g-2 mb-4">
                                    <div class="col-6">
                                        <label for="detailDueDate" class="form-label fs-12 fw-semibold">Due Date</label>
                                        <input type="date" id="detailDueDate" class="form-control form-control-sm" value="${n(b.dueDate)}">
                                    </div>
                                    <div class="col-6">
                                        <label for="detailReminderAt" class="form-label fs-12 fw-semibold">Reminder Alert</label>
                                        <input type="datetime-local" id="detailReminderAt" class="form-control form-control-sm" value="${n(b.reminderAt||``)}">
                                    </div>
                                </div>

                                <h3 class="h6 fw-bold text-main mb-2">Subtasks Checklist</h3>
                                <div class="d-flex flex-column gap-2 mb-3" id="taskSubtasksList">
                                    ${(b.subtasks||[]).length===0?`<div class="fs-12 text-muted">No subtasks yet.</div>`:(b.subtasks||[]).map(e=>`
                                        <label class="d-flex align-items-center gap-2 p-2 rounded-3 border cursor-pointer fs-13">
                                            <input type="checkbox" class="form-check-input mt-0" data-toggle-subtask="${n(e.id)}" ${e.done?`checked`:``}>
                                            <span class="${e.done?`text-decoration-line-through text-muted`:`text-main`}">${n(e.text)}</span>
                                        </label>
                                    `).join(``)}
                                </div>

                                <form id="addSubtaskForm" class="input-group input-group-sm">
                                    <input type="text" id="newSubtaskInput" class="form-control" placeholder="Add new subtask step..." required>
                                    <button type="submit" class="btn btn-primary px-3">Add</button>
                                </form>
                            `:`<div class="text-muted text-center py-4">Select a task to inspect subtasks & reminders.</div>`}
                        </div>
                    </div>
                </div>
            </div>
        `,i(d);let C=d.querySelector(`#taskSearchInput`);C&&C.addEventListener(`input`,e=>{m=e.target.value,_();let t=d.querySelector(`#taskSearchInput`);t&&(t.focus(),t.setSelectionRange(t.value.length,t.value.length))}),d.querySelector(`#taskPriorityFilter`)?.addEventListener(`change`,e=>{f=e.target.value,_()}),d.querySelector(`#taskStatusFilter`)?.addEventListener(`change`,e=>{p=e.target.value,_()}),d.querySelectorAll(`[data-select-task]`).forEach(e=>{e.addEventListener(`click`,()=>{h=e.getAttribute(`data-select-task`)||``,_()})}),d.querySelectorAll(`[data-task-done]`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.getAttribute(`data-task-done`),n=s().tasks.find(e=>e.id===t);n&&(o({...n,status:e.checked?`completed`:`inprogress`}),_())})}),d.querySelectorAll(`[data-del-task]`).forEach(e=>{e.addEventListener(`click`,()=>{c(e.getAttribute(`data-del-task`)),t.toast(`Task deleted.`,`success`),_()})}),d.querySelectorAll(`[data-toggle-subtask]`).forEach(e=>{e.addEventListener(`change`,()=>{a(h,e.getAttribute(`data-toggle-subtask`)),_()})}),d.querySelector(`#addSubtaskForm`)?.addEventListener(`submit`,e=>{e.preventDefault();try{let e=d.querySelector(`#newSubtaskInput`)?.value;l(h,e),t.toast(`Subtask added.`,`success`),_()}catch(e){t.toast(e.message||`Subtask error`,`warning`)}}),d.querySelector(`#detailDueDate`)?.addEventListener(`change`,e=>{b&&(o({...b,dueDate:e.target.value}),t.toast(`Due date updated.`,`success`),_())}),d.querySelector(`#detailReminderAt`)?.addEventListener(`change`,e=>{b&&(o({...b,reminderAt:e.target.value}),t.toast(`Reminder saved.`,`success`),_())}),d.querySelector(`#taskOpenCreateModalBtn`)?.addEventListener(`click`,()=>{let t=document.getElementById(`createTaskModal`);t&&e.getOrCreateInstance(t).show()})},v=document.getElementById(`pagePrimaryActionBtn`),y=document.getElementById(`createTaskModal`);v&&y&&(v.dataset.pageActionHandled=`true`,v.addEventListener(`click`,()=>{e.getOrCreateInstance(y).show()})),document.getElementById(`createTaskForm`)?.addEventListener(`submit`,n=>{n.preventDefault();try{let r=o({title:document.getElementById(`newTaskTitle`)?.value,priority:document.getElementById(`newTaskPriority`)?.value||`Normal`,category:document.getElementById(`newTaskCategory`)?.value||`Engineering`,dueDate:document.getElementById(`newTaskDueDate`)?.value,reminderAt:document.getElementById(`newTaskReminderAt`)?.value||``,status:`inprogress`});h=r.id,n.target.reset(),y&&e.getOrCreateInstance(y).hide(),t.toast(`Task "${r.title}" created.`,`success`),_()}catch(e){t.toast(e.message||`Unable to create task.`,`error`)}}),_(),i(document)};export{d as initTaskManager};