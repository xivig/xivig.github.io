/**
 * XIVIG Interactive Task Manager
 * Supports Priorities, Due Dates, Active Reminders, Subtasks checklists, and Persistence.
 */
import * as bootstrap from 'bootstrap';
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset } from '../core/cms-assets.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import {
    loadAppsState,
    upsertTaskItem,
    addSubtaskItem,
    toggleSubtaskItem,
    deleteTaskItem,
    getDueTaskReminders,
} from '../core/apps-store.js';

export const initTaskManager = () => {
    const root = document.getElementById('taskManagerRoot');
    if (!root) return;

    let priorityFilter = 'all';
    let statusFilter = 'all';
    let searchQuery = '';
    let selectedTaskId = '';

    const priorityClass = (p) => {
        if (p === 'Urgent') return 'bg-danger-subtle text-danger';
        if (p === 'High') return 'bg-warning-subtle text-warning';
        if (p === 'Low') return 'bg-secondary-subtle text-muted';
        return 'bg-primary-subtle text-primary';
    };

    const render = () => {
        const state = loadAppsState();
        const tasks = state.tasks || [];
        const dueReminders = getDueTaskReminders(new Date());

        if (!selectedTaskId || !tasks.some((t) => t.id === selectedTaskId)) {
            selectedTaskId = tasks[0]?.id || '';
        }
        const selectedTask = tasks.find((t) => t.id === selectedTaskId);

        const q = searchQuery.trim().toLowerCase();
        const filtered = tasks.filter((t) => {
            if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
            if (statusFilter !== 'all' && t.status !== statusFilter) return false;
            if (q && !`${t.title} ${t.category} ${t.assignee?.name || ''}`.toLowerCase().includes(q)) return false;
            return true;
        });

        root.innerHTML = `
            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100">
                        <div class="card-body d-flex justify-content-between align-items-center">
                            <div>
                                <div class="fs-12 text-muted fw-medium">Total Tasks</div>
                                <div class="fs-22 fw-bold text-main mt-1" id="kpiTotalTasks">${tasks.length}</div>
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
                                <div class="fs-22 fw-bold text-main mt-1" id="kpiInProgressTasks">${tasks.filter((t) => t.status === 'inprogress').length}</div>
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
                                <div class="fs-22 fw-bold text-main mt-1" id="kpiDueReminders">${dueReminders.length}</div>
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
                                <div class="fs-22 fw-bold text-main mt-1" id="kpiCompletedTasks">${tasks.filter((t) => t.status === 'completed').length}</div>
                            </div>
                            <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;"><i class="bi bi-check2-all fs-18"></i></span>
                        </div>
                    </div>
                </div>
            </div>

            ${dueReminders.length > 0 ? `
                <div class="alert alert-warning rounded-4 d-flex align-items-center justify-content-between gap-2 mb-4" id="taskReminderBanner">
                    <span class="fs-13"><i class="bi bi-alarm-fill me-2"></i><strong>${dueReminders.length} active reminder(s) due:</strong> ${dueReminders.map((r) => escapeHtml(r.title)).join(', ')}</span>
                </div>
            ` : ''}

            <div class="row g-4">
                <div class="col-xl-7">
                    <div class="card border rounded-4">
                        <div class="card-body p-3 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2">
                            <div class="input-group input-group-sm" style="width: 220px;">
                                <span class="input-group-text"><i class="bi bi-search"></i></span>
                                <input type="search" id="taskSearchInput" class="form-control" placeholder="Search tasks..." value="${escapeHtml(searchQuery)}">
                            </div>
                            <div class="d-flex flex-wrap gap-2">
                                <select id="taskPriorityFilter" class="form-select form-select-sm" style="width: 135px;">
                                    <option value="all" ${priorityFilter === 'all' ? 'selected' : ''}>All Priorities</option>
                                    <option value="Urgent" ${priorityFilter === 'Urgent' ? 'selected' : ''}>Urgent</option>
                                    <option value="High" ${priorityFilter === 'High' ? 'selected' : ''}>High</option>
                                    <option value="Normal" ${priorityFilter === 'Normal' ? 'selected' : ''}>Normal</option>
                                    <option value="Low" ${priorityFilter === 'Low' ? 'selected' : ''}>Low</option>
                                </select>
                                <select id="taskStatusFilter" class="form-select form-select-sm" style="width: 135px;">
                                    <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
                                    <option value="inprogress" ${statusFilter === 'inprogress' ? 'selected' : ''}>In Progress</option>
                                    <option value="upcoming" ${statusFilter === 'upcoming' ? 'selected' : ''}>Upcoming</option>
                                    <option value="completed" ${statusFilter === 'completed' ? 'selected' : ''}>Completed</option>
                                </select>
                                <button type="button" class="btn btn-primary btn-sm rounded-pill px-3" id="taskOpenCreateModalBtn">
                                    <i class="bi bi-plus-lg me-1"></i>New Task
                                </button>
                            </div>
                        </div>

                        <div class="p-3 d-flex flex-column gap-2" id="taskListContainer">
                            ${filtered.length === 0 ? `<div class="p-4 text-center text-muted fs-13">No tasks match current filters.</div>` : filtered.map((t) => {
                                const subTotal = (t.subtasks || []).length;
                                const subDone = (t.subtasks || []).filter((s) => s.done).length;
                                const isSel = t.id === selectedTask?.id;
                                return `
                                <div class="p-3 rounded-4 border ${isSel ? 'border-primary bg-primary-subtle' : ''}" data-task-card="${escapeHtml(t.id)}">
                                    <div class="d-flex align-items-start gap-3">
                                        <input type="checkbox" class="form-check-input mt-1" data-task-done="${escapeHtml(t.id)}" ${t.status === 'completed' ? 'checked' : ''} aria-label="Toggle task completion">
                                        <div class="flex-grow-1 min-w-0">
                                            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                                                <button type="button" class="btn btn-link p-0 text-start fw-bold fs-14 text-main text-decoration-none ${t.status === 'completed' ? 'text-decoration-line-through opacity-75' : ''}" data-select-task="${escapeHtml(t.id)}">
                                                    ${escapeHtml(t.title)}
                                                </button>
                                                <div class="d-flex align-items-center gap-1">
                                                    <span class="badge ${priorityClass(t.priority)} rounded-pill fs-11">${escapeHtml(t.priority)}</span>
                                                    <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-0 fs-11" data-del-task="${escapeHtml(t.id)}"><i class="bi bi-trash"></i></button>
                                                </div>
                                            </div>
                                            <div class="d-flex flex-wrap align-items-center gap-3 fs-12 text-muted">
                                                <span><i class="bi bi-calendar3 me-1"></i>Due: ${escapeHtml(t.dueDate)}</span>
                                                ${t.reminderAt ? `<span class="text-warning"><i class="bi bi-bell me-1"></i>${escapeHtml(t.reminderAt.replace('T', ' '))}</span>` : ''}
                                                <span><i class="bi bi-check2-square me-1"></i>Subtasks: ${subDone}/${subTotal}</span>
                                                <span class="ms-auto d-inline-flex align-items-center gap-1">
                                                    <img src="${escapeHtml(resolveCmsAsset(t.assignee?.avatar, 'avatar-01.jpg'))}" alt="${escapeHtml(t.assignee?.name || 'Assignee')}" class="rounded-circle object-fit-cover" width="20" height="20">
                                                    ${escapeHtml(t.assignee?.name || 'Alex')}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>`;
                            }).join('')}
                        </div>
                    </div>
                </div>

                <div class="col-xl-5">
                    <div class="card border rounded-4">
                        <div class="card-body p-4" id="taskDetailPane">
                            ${selectedTask ? `
                                <div class="d-flex justify-content-between align-items-center mb-3">
                                    <span class="badge ${priorityClass(selectedTask.priority)} rounded-pill px-3 py-1">${escapeHtml(selectedTask.priority)} Priority</span>
                                    <span class="fs-12 text-muted">${escapeHtml(selectedTask.category)}</span>
                                </div>
                                <h2 class="h5 fw-bold text-main mb-3">${escapeHtml(selectedTask.title)}</h2>

                                <div class="row g-2 mb-4">
                                    <div class="col-6">
                                        <label for="detailDueDate" class="form-label fs-12 fw-semibold">Due Date</label>
                                        <input type="date" id="detailDueDate" class="form-control form-control-sm" value="${escapeHtml(selectedTask.dueDate)}">
                                    </div>
                                    <div class="col-6">
                                        <label for="detailReminderAt" class="form-label fs-12 fw-semibold">Reminder Alert</label>
                                        <input type="datetime-local" id="detailReminderAt" class="form-control form-control-sm" value="${escapeHtml(selectedTask.reminderAt || '')}">
                                    </div>
                                </div>

                                <h3 class="h6 fw-bold text-main mb-2">Subtasks Checklist</h3>
                                <div class="d-flex flex-column gap-2 mb-3" id="taskSubtasksList">
                                    ${(selectedTask.subtasks || []).length === 0 ? `<div class="fs-12 text-muted">No subtasks yet.</div>` : (selectedTask.subtasks || []).map((st) => `
                                        <label class="d-flex align-items-center gap-2 p-2 rounded-3 border cursor-pointer fs-13">
                                            <input type="checkbox" class="form-check-input mt-0" data-toggle-subtask="${escapeHtml(st.id)}" ${st.done ? 'checked' : ''}>
                                            <span class="${st.done ? 'text-decoration-line-through text-muted' : 'text-main'}">${escapeHtml(st.text)}</span>
                                        </label>
                                    `).join('')}
                                </div>

                                <form id="addSubtaskForm" class="input-group input-group-sm">
                                    <input type="text" id="newSubtaskInput" class="form-control" placeholder="Add new subtask step..." required>
                                    <button type="submit" class="btn btn-primary px-3">Add</button>
                                </form>
                            ` : '<div class="text-muted text-center py-4">Select a task to inspect subtasks & reminders.</div>'}
                        </div>
                    </div>
                </div>
            </div>
        `;

        initRoundedSelects(root);

        const searchEl = root.querySelector('#taskSearchInput');
        if (searchEl) {
            searchEl.addEventListener('input', (e) => {
                searchQuery = e.target.value;
                render();
                const restored = root.querySelector('#taskSearchInput');
                if (restored) {
                    restored.focus();
                    restored.setSelectionRange(restored.value.length, restored.value.length);
                }
            });
        }

        root.querySelector('#taskPriorityFilter')?.addEventListener('change', (e) => {
            priorityFilter = e.target.value;
            render();
        });
        root.querySelector('#taskStatusFilter')?.addEventListener('change', (e) => {
            statusFilter = e.target.value;
            render();
        });

        root.querySelectorAll('[data-select-task]').forEach((btn) => {
            btn.addEventListener('click', () => {
                selectedTaskId = btn.getAttribute('data-select-task') || '';
                render();
            });
        });

        root.querySelectorAll('[data-task-done]').forEach((chk) => {
            chk.addEventListener('change', () => {
                const tid = chk.getAttribute('data-task-done');
                const t = loadAppsState().tasks.find((x) => x.id === tid);
                if (!t) return;
                upsertTaskItem({ ...t, status: chk.checked ? 'completed' : 'inprogress' });
                render();
            });
        });

        root.querySelectorAll('[data-del-task]').forEach((btn) => {
            btn.addEventListener('click', () => {
                deleteTaskItem(btn.getAttribute('data-del-task'));
                NotificationService.toast('Task deleted.', 'success');
                render();
            });
        });

        root.querySelectorAll('[data-toggle-subtask]').forEach((chk) => {
            chk.addEventListener('change', () => {
                toggleSubtaskItem(selectedTaskId, chk.getAttribute('data-toggle-subtask'));
                render();
            });
        });

        root.querySelector('#addSubtaskForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            try {
                const val = root.querySelector('#newSubtaskInput')?.value;
                addSubtaskItem(selectedTaskId, val);
                NotificationService.toast('Subtask added.', 'success');
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Subtask error', 'warning');
            }
        });

        root.querySelector('#detailDueDate')?.addEventListener('change', (e) => {
            if (!selectedTask) return;
            upsertTaskItem({ ...selectedTask, dueDate: e.target.value });
            NotificationService.toast('Due date updated.', 'success');
            render();
        });

        root.querySelector('#detailReminderAt')?.addEventListener('change', (e) => {
            if (!selectedTask) return;
            upsertTaskItem({ ...selectedTask, reminderAt: e.target.value });
            NotificationService.toast('Reminder saved.', 'success');
            render();
        });

        root.querySelector('#taskOpenCreateModalBtn')?.addEventListener('click', () => {
            const modalEl = document.getElementById('createTaskModal');
            if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
        });
    };

    const primaryAction = document.getElementById('pagePrimaryActionBtn');
    const modalEl = document.getElementById('createTaskModal');
    if (primaryAction && modalEl) {
        primaryAction.dataset.pageActionHandled = 'true';
        primaryAction.addEventListener('click', () => {
            bootstrap.Modal.getOrCreateInstance(modalEl).show();
        });
    }

    document.getElementById('createTaskForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            const saved = upsertTaskItem({
                title: document.getElementById('newTaskTitle')?.value,
                priority: document.getElementById('newTaskPriority')?.value || 'Normal',
                category: document.getElementById('newTaskCategory')?.value || 'Engineering',
                dueDate: document.getElementById('newTaskDueDate')?.value,
                reminderAt: document.getElementById('newTaskReminderAt')?.value || '',
                status: 'inprogress',
            });
            selectedTaskId = saved.id;
            e.target.reset();
            if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).hide();
            NotificationService.toast(`Task "${saved.title}" created.`, 'success');
            render();
        } catch (err) {
            NotificationService.toast(err.message || 'Unable to create task.', 'error');
        }
    });

    render();
    initRoundedSelects(document);
};
