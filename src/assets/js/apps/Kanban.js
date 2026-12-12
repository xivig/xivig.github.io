/**
 * XIVIG Interactive Kanban Module
 * Drag-and-drop workflow, Swimlane grouping, Task Assignments & persistent storage.
 */
import * as bootstrap from 'bootstrap';
import Sortable from 'sortablejs';
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset } from '../core/cms-assets.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import {
    loadAppsState,
    moveKanbanTask,
    upsertKanbanTask,
    deleteKanbanTask,
} from '../core/apps-store.js';

const COLUMNS = [
    { id: 'todo', label: 'To Do', badgeCls: 'bg-primary-subtle text-primary', borderCls: 'border-primary' },
    { id: 'inprogress', label: 'In Progress', badgeCls: 'bg-info-subtle text-info', borderCls: 'border-info' },
    { id: 'review', label: 'In Review', badgeCls: 'bg-warning-subtle text-warning', borderCls: 'border-warning' },
    { id: 'completed', label: 'Completed', badgeCls: 'bg-success-subtle text-success', borderCls: 'border-success' },
];

const SWIMLANES = ['All Swimlanes', 'Engineering', 'Design', 'Security', 'Operations'];

const ASSIGNEE_MAP = {
    'Marcus Architect': 'images/avatar-01.jpg',
    'Sarah Chen': 'images/avatar-02.jpg',
    'Julian Vance': 'images/avatar-03.jpg',
    'Elena Vance': 'images/avatar-jane.jpg',
    'Alex Carter': 'images/avatar-05.jpg',
};

export const initKanban = () => {
    const boardWrap = document.getElementById('kanbanBoardHost');
    if (!boardWrap) return;

    let searchQuery = '';
    let filterMode = 'all'; // all | high | mine
    let groupBySwimlane = false;
    let activeSwimlane = 'All Swimlanes';

    const priorityBadge = (p) => {
        if (p === 'Urgent') return 'bg-danger-subtle text-danger';
        if (p === 'High') return 'bg-warning-subtle text-warning';
        return 'bg-secondary-subtle text-main';
    };

    const renderCardHtml = (t, colBorderCls) => `
        <div class="card kanban-card border rounded-4 p-3 border-start border-4 ${colBorderCls} cursor-grab" data-task-id="${escapeHtml(t.id)}">
            <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                <span class="badge bg-primary-subtle text-primary rounded-pill fs-11">${escapeHtml(t.swimlane || 'Engineering')}</span>
                <div class="d-flex align-items-center gap-1">
                    <span class="badge ${priorityBadge(t.priority)} rounded-pill fs-11">${escapeHtml(t.priority)}</span>
                    <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-0 fs-11" data-kanban-del="${escapeHtml(t.id)}" title="Delete card"><i class="bi bi-x"></i></button>
                </div>
            </div>
            <h3 class="h6 fw-bold fs-14 text-main mb-1">${escapeHtml(t.title)}</h3>
            <p class="text-muted fs-12 mb-3">${escapeHtml(t.description || '')}</p>
            <div class="d-flex align-items-center justify-content-between pt-2 border-top fs-11 text-muted">
                <div class="d-flex align-items-center gap-2 min-w-0">
                    <img src="${escapeHtml(resolveCmsAsset(t.avatar || ASSIGNEE_MAP[t.assignee], 'avatar-01.jpg'))}" alt="${escapeHtml(t.assignee)}" class="rounded-circle object-fit-cover" width="24" height="24">
                    <span class="text-main fw-medium text-truncate">${escapeHtml(t.assignee)}</span>
                </div>
                <span class="flex-shrink-0"><i class="bi bi-calendar3 me-1"></i>${escapeHtml(t.dueDate || '')}</span>
            </div>
        </div>
    `;

    const bindSortableLists = () => {
        boardWrap.querySelectorAll('.kanban-dropzone').forEach((zone) => {
            new Sortable(zone, {
                group: 'kanban_board',
                animation: 180,
                ghostClass: 'kanban-ghost',
                chosenClass: 'kanban-chosen',
                dragClass: 'kanban-drag',
                handle: '.kanban-card',
                onEnd: (evt) => {
                    const taskId = evt.item?.getAttribute('data-task-id');
                    const toCol = evt.to?.getAttribute('data-col-id');
                    const toLane = evt.to?.getAttribute('data-swimlane-id') || undefined;
                    if (taskId && toCol) {
                        moveKanbanTask(taskId, toCol, toLane);
                        renderBoard();
                    }
                },
            });
        });
    };

    const renderBoard = () => {
        const state = loadAppsState();
        const q = searchQuery.trim().toLowerCase();
        const tasks = (state.kanbanTasks || []).filter((t) => {
            if (activeSwimlane !== 'All Swimlanes' && t.swimlane !== activeSwimlane) return false;
            if (filterMode === 'high' && !['Urgent', 'High'].includes(t.priority)) return false;
            if (filterMode === 'mine' && t.assignee !== 'Marcus Architect') return false;
            if (q && !`${t.title} ${t.description} ${t.assignee} ${t.swimlane}`.toLowerCase().includes(q)) return false;
            return true;
        });

        const lanesToRender = groupBySwimlane ? ['Engineering', 'Design', 'Security', 'Operations'] : [null];

        boardWrap.innerHTML = lanesToRender.map((laneName) => {
            const laneTasks = laneName ? tasks.filter((t) => t.swimlane === laneName) : tasks;
            return `
            <div class="${laneName ? 'mb-4 p-3 rounded-4 border' : ''}" ${laneName ? 'style="background: var(--bg-subtle);"' : ''}>
                ${laneName ? `
                    <div class="d-flex align-items-center justify-content-between mb-3">
                        <h3 class="h6 fw-bold text-main mb-0"><i class="bi bi-layers me-2 text-primary"></i>Swimlane: ${escapeHtml(laneName)}</h3>
                        <span class="badge bg-secondary-subtle text-main rounded-pill">${laneTasks.length} tasks</span>
                    </div>` : ''}
                <div class="d-flex flex-nowrap gap-3 overflow-auto pb-2 custom-scroll">
                    ${COLUMNS.map((col) => {
                        const colTasks = laneTasks.filter((t) => t.status === col.id);
                        return `
                        <div class="kanban-column flex-shrink-0 p-3 rounded-4 border" style="width: 310px; background: var(--card-bg);">
                            <div class="d-flex align-items-center justify-content-between mb-3">
                                <span class="fw-bold fs-14 text-main">${col.label}</span>
                                <span class="badge ${col.badgeCls} rounded-pill" data-count-for="${col.id}">${colTasks.length}</span>
                            </div>
                            <div id="${!laneName ? col.id : `${laneName}-${col.id}`}" class="kanban-dropzone d-flex flex-column gap-3" data-col-id="${col.id}" data-swimlane-id="${laneName || ''}" style="min-height: 110px;">
                                ${colTasks.map((t) => renderCardHtml(t, col.borderCls)).join('')}
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            </div>`;
        }).join('');

        bindSortableLists();

        boardWrap.querySelectorAll('[data-kanban-del]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-kanban-del');
                deleteKanbanTask(id);
                NotificationService.toast('Task removed from board.', 'success');
                renderBoard();
            });
        });
    };

    document.getElementById('kanbanSearchInput')?.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderBoard();
    });

    document.querySelectorAll('[data-kanban-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
            filterMode = btn.getAttribute('data-kanban-filter') || 'all';
            document.querySelectorAll('[data-kanban-filter]').forEach((b) => b.classList.toggle('active', b === btn));
            renderBoard();
        });
    });

    document.getElementById('kanbanSwimlaneToggleBtn')?.addEventListener('click', (e) => {
        groupBySwimlane = !groupBySwimlane;
        e.currentTarget.className = `btn btn-sm rounded-pill px-3 ${groupBySwimlane ? 'btn-primary' : 'btn-outline-secondary'}`;
        renderBoard();
    });

    document.getElementById('kanbanSwimlaneFilter')?.addEventListener('change', (e) => {
        activeSwimlane = e.target.value;
        renderBoard();
    });

    const primaryActionBtn = document.getElementById('pagePrimaryActionBtn');
    const modalEl = document.getElementById('addKanbanTaskModal');
    if (primaryActionBtn && modalEl) {
        primaryActionBtn.dataset.pageActionHandled = 'true';
        primaryActionBtn.addEventListener('click', () => {
            bootstrap.Modal.getOrCreateInstance(modalEl).show();
        });
    }

    document.getElementById('addKanbanTaskForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            const assignee = document.getElementById('taskAssigneeSelect')?.value || 'Marcus Architect';
            const saved = upsertKanbanTask({
                title: document.getElementById('taskTitleInput')?.value,
                description: document.getElementById('taskDescInput')?.value,
                status: document.getElementById('taskColumnSelect')?.value || 'todo',
                priority: document.getElementById('taskPrioritySelect')?.value || 'Normal',
                swimlane: document.getElementById('taskTagSelect')?.value || 'Engineering',
                assignee,
                avatar: ASSIGNEE_MAP[assignee] || 'images/avatar-01.jpg',
            });
            e.target.reset();
            if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).hide();
            NotificationService.toast(`Added "${saved.title}" to ${saved.swimlane}.`, 'success');
            renderBoard();
        } catch (err) {
            NotificationService.toast(err.message || 'Unable to add task.', 'error');
        }
    });

    renderBoard();
    initRoundedSelects(document);
};
