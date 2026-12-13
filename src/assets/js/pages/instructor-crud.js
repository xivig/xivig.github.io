/**
 * Shared Academy Instructor CRUD Panel
 * Powers both course-instructors.html and the Instructors tab inside course-studio.html.
 */

import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset, CMS_AVATAR_OPTIONS } from '../core/cms-assets.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import {
    loadCmsState,
    upsertInstructor,
    deleteInstructor,
    reassignInstructorCourses,
} from '../core/cms-store.js';

export function mountInstructorCrudPanel(container, { showHeader = true, onAfterChange = null } = {}) {
    if (!container) return;

    if (typeof container._xivigInstructorCleanup === 'function') {
        container._xivigInstructorCleanup();
    }

    let editingId = '';
    let reassignSourceId = '';
    let query = '';
    let specialtyFilter = 'all';
    let statusFilter = 'all';
    let draft = null;

    const resetDraft = (instructor = null, fallbackIndex = 0) => {
        draft = {
            id: instructor?.id || '',
            name: instructor?.name || '',
            title: instructor?.title || '',
            email: instructor?.email || '',
            specialty: instructor?.specialty || '',
            status: instructor?.status || 'active',
            rating: instructor?.rating ?? 4.9,
            studentsCount: instructor?.studentsCount ?? 0,
            avatar: instructor?.avatar || CMS_AVATAR_OPTIONS[fallbackIndex % CMS_AVATAR_OPTIONS.length],
            bio: instructor?.bio || '',
        };
    };

    const render = () => {
        const state = loadCmsState();
        const instructors = state.instructors || [];
        const courses = state.courses || [];
        const enrollments = (state.enrollments || []).filter((e) => e.status !== 'cancelled');

        const editing = editingId ? instructors.find((item) => item.id === editingId) || null : null;
        if (editingId && !editing) editingId = '';
        if (!draft || draft.id !== (editing?.id || '')) {
            resetDraft(editing, instructors.length);
        }

        const specialties = Array.from(new Set(instructors.map((i) => i.specialty).filter(Boolean)));
        const q = query.trim().toLowerCase();
        const filtered = instructors.filter((inst) => {
            if (specialtyFilter !== 'all' && inst.specialty !== specialtyFilter) return false;
            if (statusFilter !== 'all' && (inst.status || 'active') !== statusFilter) return false;
            if (!q) return true;
            return `${inst.name} ${inst.title || ''} ${inst.specialty || ''} ${inst.email || ''} ${inst.bio || ''}`
                .toLowerCase()
                .includes(q);
        });

        const activeCount = instructors.filter((i) => (i.status || 'active') === 'active').length;
        const assignedCourseCount = courses.filter((c) => instructors.some((i) => i.id === c.instructorId)).length;
        const avgRating = instructors.length
            ? (instructors.reduce((sum, i) => sum + Number(i.rating || 4.9), 0) / instructors.length).toFixed(1)
            : '—';

        container.innerHTML = `
            ${showHeader ? `
            <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span class="text-primary fw-semibold small text-uppercase">Learning operations</span>
                    <h2 class="h3 fw-bold text-main mt-1 mb-1">Instructor directory</h2>
                    <p class="text-muted mb-0">Create, edit, reassign, and manage Academy faculty profiles synced with public pages.</p>
                </div>
                <div class="d-flex flex-wrap gap-2">
                    <button type="button" id="instCrudFocusNew" class="btn btn-outline-primary rounded-pill px-3">
                        <i class="bi bi-person-plus me-1"></i>New Instructor
                    </button>
                    <a href="course-studio.html?tab=builder" class="btn btn-primary rounded-pill px-3">
                        <i class="bi bi-plus-lg me-1"></i>Build a course
                    </a>
                </div>
            </div>` : ''}

            <div class="row g-3 mb-4">
                ${[
                    ['Total faculty', instructors.length, 'primary', 'bi-people'],
                    ['Active instructors', activeCount, 'success', 'bi-person-check'],
                    ['Assigned courses', assignedCourseCount, 'info', 'bi-journal-bookmark'],
                    ['Avg rating', `${avgRating}${instructors.length ? '★' : ''}`, 'warning', 'bi-star-fill'],
                ].map(([label, value, tone, icon]) => `
                <div class="col-6 col-xl-3">
                    <div class="card card-box border rounded-4 h-100">
                        <div class="card-body py-3 d-flex align-items-center justify-content-between gap-2">
                            <div>
                                <span class="small text-muted d-block">${label}</span>
                                <strong class="fs-4 text-${tone}">${value}</strong>
                            </div>
                            <span class="course-admin-dashboard__metric-icon text-${tone} bg-${tone}-subtle"><i class="bi ${icon}"></i></span>
                        </div>
                    </div>
                </div>`).join('')}
            </div>

            <section class="card card-box border rounded-4 p-3 mb-4">
                <div class="row g-2 align-items-center">
                    <div class="col-lg-5">
                        <div class="input-group input-group-sm">
                            <span class="input-group-text"><i class="bi bi-search"></i></span>
                            <input type="search" id="instCrudSearch" class="form-control" placeholder="Search name, specialty, email, or bio..." value="${escapeHtml(query)}" aria-label="Search instructors">
                        </div>
                    </div>
                    <div class="col-6 col-lg-3">
                        <select id="instCrudSpecialtyFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter instructors by specialty">
                            <option value="all" ${specialtyFilter === 'all' ? 'selected' : ''}>All specialties</option>
                            ${specialties.map((spec) => `<option value="${escapeHtml(spec)}" ${specialtyFilter === spec ? 'selected' : ''}>${escapeHtml(spec)}</option>`).join('')}
                        </select>
                    </div>
                    <div class="col-6 col-lg-2">
                        <select id="instCrudStatusFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter instructors by status">
                            <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All statuses</option>
                            <option value="active" ${statusFilter === 'active' ? 'selected' : ''}>Active</option>
                            <option value="inactive" ${statusFilter === 'inactive' ? 'selected' : ''}>Inactive</option>
                        </select>
                    </div>
                    <div class="col-lg-2 text-lg-end">
                        <span class="small text-muted fw-semibold">${filtered.length} of ${instructors.length} shown</span>
                    </div>
                </div>
            </section>

            <div class="row g-4 align-items-start">
                <div class="col-xl-8">
                    <div class="row g-4">
                        ${filtered.map((inst) => {
                            const instCourses = courses.filter((c) => c.instructorId === inst.id);
                            const liveEnrollments = enrollments.filter((rec) => instCourses.some((c) => c.id === rec.courseId)).length;
                            const displayedLearners = Math.max(Number(inst.studentsCount || 0), liveEnrollments);
                            const otherInstructors = instructors.filter((other) => other.id !== inst.id);
                            const isReassignOpen = reassignSourceId === inst.id;
                            const isInactive = (inst.status || 'active') === 'inactive';

                            return `
                            <div class="col-md-6">
                                <article class="card card-box border rounded-4 p-4 h-100 d-flex flex-column">
                                    <div class="d-flex align-items-start justify-content-between gap-2 mb-3">
                                        <div class="d-flex align-items-center gap-3 flex-grow-1 overflow-hidden" style="min-width: 0;">
                                            <img src="${escapeHtml(resolveCmsAsset(inst.avatar, 'avatar-jane.jpg'))}" alt="${escapeHtml(inst.name)}" class="rounded-circle object-fit-cover border flex-shrink-0" width="56" height="56">
                                            <div class="flex-grow-1 overflow-hidden" style="min-width: 0;">
                                                <h3 class="h6 fw-bold text-main mb-0 text-truncate">${escapeHtml(inst.name)}</h3>
                                                ${inst.title ? `<div class="extra-small text-muted text-truncate">${escapeHtml(inst.title)}</div>` : ''}
                                                <div class="extra-small text-primary fw-semibold text-truncate">${escapeHtml(inst.specialty || 'Systems Engineering')}</div>
                                            </div>
                                        </div>
                                        <span class="badge rounded-pill ${isInactive ? 'bg-secondary-subtle text-secondary' : 'bg-success-subtle text-success'} flex-shrink-0">${isInactive ? 'Inactive' : 'Active'}</span>
                                    </div>

                                    ${inst.email ? `<div class="extra-small text-muted mb-2 text-truncate"><i class="bi bi-envelope me-1"></i>${escapeHtml(inst.email)}</div>` : ''}
                                    <p class="text-muted small mb-3 flex-grow-1">${escapeHtml(inst.bio || 'No biography provided yet.')}</p>

                                    <div class="mb-3">
                                        <span class="extra-small fw-bold text-muted text-uppercase d-block mb-1">Assigned courses (${instCourses.length})</span>
                                        ${instCourses.length ? `
                                        <div class="d-flex flex-wrap gap-1">
                                            ${instCourses.map((c) => `<a href="course-studio.html?id=${encodeURIComponent(c.id)}&amp;tab=builder" class="badge bg-primary-subtle text-primary text-decoration-none rounded-pill text-truncate" style="max-width: 200px;">${escapeHtml(c.title)}</a>`).join('')}
                                        </div>` : '<span class="extra-small text-muted">Unassigned — ready to delete or assign.</span>'}
                                    </div>

                                    <div class="d-flex justify-content-between align-items-center pt-3 border-top extra-small">
                                        <span class="text-warning fw-bold"><i class="bi bi-star-fill me-1"></i>${Number(inst.rating || 4.9).toFixed(1)}</span>
                                        <span class="text-muted fw-semibold">${displayedLearners.toLocaleString()} learners</span>
                                    </div>

                                    <div class="d-flex flex-wrap gap-2 mt-3">
                                        <button type="button" class="btn btn-sm btn-outline-primary rounded-pill flex-grow-1" data-instructor-edit="${escapeHtml(inst.id)}">
                                            <i class="bi bi-pencil me-1"></i>Edit
                                        </button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill" data-instructor-status="${escapeHtml(inst.id)}" title="Toggle active status">
                                            ${isInactive ? 'Activate' : 'Deactivate'}
                                        </button>
                                        ${instCourses.length && otherInstructors.length ? `
                                        <button type="button" class="btn btn-sm btn-outline-warning rounded-pill" data-instructor-reassign-toggle="${escapeHtml(inst.id)}" title="Reassign courses to another instructor">
                                            Reassign
                                        </button>` : ''}
                                        <button type="button" class="btn btn-sm btn-outline-danger rounded-pill" data-instructor-delete="${escapeHtml(inst.id)}" ${instCourses.length ? 'disabled title="Reassign courses before deleting this instructor"' : ''} aria-label="Delete ${escapeHtml(inst.name)}">
                                            <i class="bi bi-trash"></i>
                                        </button>
                                    </div>

                                    ${isReassignOpen && instCourses.length && otherInstructors.length ? `
                                    <form class="mt-3 p-3 rounded-3 border bg-body-tertiary" data-reassign-form="${escapeHtml(inst.id)}">
                                        <label class="form-label extra-small fw-bold mb-1" for="reassign-target-${escapeHtml(inst.id)}">Move ${instCourses.length} course(s) to:</label>
                                        <div class="input-group input-group-sm mb-2">
                                            <select id="reassign-target-${escapeHtml(inst.id)}" name="targetId" class="form-select form-select-sm">
                                                ${otherInstructors.map((other) => `<option value="${escapeHtml(other.id)}">${escapeHtml(other.name)}</option>`).join('')}
                                            </select>
                                        </div>
                                        <div class="d-flex gap-2">
                                            <button type="submit" class="btn btn-warning btn-sm rounded-pill flex-grow-1">Reassign Only</button>
                                            <button type="button" class="btn btn-danger btn-sm rounded-pill" data-reassign-and-delete="${escapeHtml(inst.id)}">Reassign &amp; Delete</button>
                                        </div>
                                    </form>` : ''}
                                </article>
                            </div>`;
                        }).join('') || `
                        <div class="col-12">
                            <div class="card card-box border rounded-4 p-5 text-center">
                                <p class="text-muted mb-3">No instructors match those filters.</p>
                                <div><button type="button" id="instCrudResetFilters" class="btn btn-outline-primary btn-sm rounded-pill px-3">Reset filters</button></div>
                            </div>
                        </div>`}
                    </div>
                </div>

                <aside class="col-xl-4">
                    <section class="card card-box border rounded-4">
                        <div class="card-header bg-transparent px-4 py-3 d-flex align-items-center justify-content-between">
                            <h3 class="h6 fw-bold text-main mb-0">${editing ? 'Edit Instructor Profile' : 'Add Academy Instructor'}</h3>
                            ${editing ? '<span class="badge bg-primary-subtle text-primary rounded-pill">Editing</span>' : '<span class="badge bg-success-subtle text-success rounded-pill">New</span>'}
                        </div>
                        <div class="card-body p-4">
                            <form id="lmsInstructorAddForm" class="d-grid gap-3" novalidate>
                                <input type="hidden" name="id" value="${escapeHtml(draft.id)}">

                                <div class="d-flex align-items-center gap-3">
                                    <img id="instCrudAvatarPreview" src="${escapeHtml(resolveCmsAsset(draft.avatar, 'avatar-01.jpg'))}" alt="Selected avatar preview" class="rounded-circle object-fit-cover border flex-shrink-0" width="54" height="54">
                                    <div class="flex-grow-1">
                                        <label class="form-label fs-12 fw-semibold mb-1" for="instCrudAvatar">Avatar</label>
                                        <select id="instCrudAvatar" name="avatar" class="form-select form-select-sm">
                                            ${CMS_AVATAR_OPTIONS.map((path, idx) => `<option value="${escapeHtml(path)}" ${draft.avatar === path ? 'selected' : ''}>Faculty Avatar ${idx + 1}</option>`).join('')}
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label class="form-label fs-12 fw-semibold mb-1" for="instCrudName">Instructor Name</label>
                                    <input type="text" id="instCrudName" name="name" class="form-control form-control-sm" placeholder="Dr. Maya Lin" value="${escapeHtml(draft.name)}" required maxlength="64">
                                </div>

                                <div class="row g-2">
                                    <div class="col-sm-6">
                                        <label class="form-label fs-12 fw-semibold mb-1" for="instCrudTitle">Role / Title</label>
                                        <input type="text" id="instCrudTitle" name="title" class="form-control form-control-sm" placeholder="Principal Architect" value="${escapeHtml(draft.title)}" maxlength="80">
                                    </div>
                                    <div class="col-sm-6">
                                        <label class="form-label fs-12 fw-semibold mb-1" for="instCrudStatus">Status</label>
                                        <select id="instCrudStatus" name="status" class="form-select form-select-sm">
                                            <option value="active" ${draft.status === 'active' ? 'selected' : ''}>Active</option>
                                            <option value="inactive" ${draft.status === 'inactive' ? 'selected' : ''}>Inactive</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label class="form-label fs-12 fw-semibold mb-1" for="instCrudSpecInput">Specialty / Track</label>
                                    <input type="text" id="instCrudSpecInput" name="specialty" class="form-control form-control-sm" placeholder="Cloud Security Architecture" value="${escapeHtml(draft.specialty)}" required maxlength="80">
                                </div>

                                <div>
                                    <label class="form-label fs-12 fw-semibold mb-1" for="instCrudEmail">Faculty Email (optional)</label>
                                    <input type="email" id="instCrudEmail" name="email" class="form-control form-control-sm" placeholder="maya.lin@xivig.dev" value="${escapeHtml(draft.email)}" maxlength="160">
                                </div>

                                <div class="row g-2">
                                    <div class="col-6">
                                        <label class="form-label fs-12 fw-semibold mb-1" for="instCrudRating">Rating (0–5)</label>
                                        <input type="number" id="instCrudRating" name="rating" class="form-control form-control-sm" min="0" max="5" step="0.1" value="${Number(draft.rating ?? 4.9)}">
                                    </div>
                                    <div class="col-6">
                                        <label class="form-label fs-12 fw-semibold mb-1" for="instCrudStudents">Learners Taught</label>
                                        <input type="number" id="instCrudStudents" name="studentsCount" class="form-control form-control-sm" min="0" step="1" value="${Number(draft.studentsCount ?? 0)}">
                                    </div>
                                </div>

                                <div>
                                    <label class="form-label fs-12 fw-semibold mb-1" for="instCrudBio">Biography</label>
                                    <textarea id="instCrudBio" name="bio" class="form-control form-control-sm" rows="3" maxlength="400" placeholder="10+ years architecting design systems and distributed cloud runtimes.">${escapeHtml(draft.bio)}</textarea>
                                </div>

                                <div class="d-flex gap-2">
                                    <button type="submit" class="btn btn-primary btn-sm rounded-pill flex-grow-1">
                                        <i class="bi bi-check2-circle me-1"></i>${editing ? 'Save Profile' : 'Add Instructor'}
                                    </button>
                                    ${editing ? '<button type="button" id="cancelInstructorEdit" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Cancel</button>' : ''}
                                </div>
                            </form>
                        </div>
                    </section>
                </aside>
            </div>
        `;

        initRoundedSelects(container);

        const searchInput = container.querySelector('#instCrudSearch');
        searchInput?.addEventListener('input', (e) => {
            query = e.target.value;
            render();
            const restored = container.querySelector('#instCrudSearch');
            restored?.focus();
            restored?.setSelectionRange(query.length, query.length);
        });
        container.querySelector('#instCrudSpecialtyFilter')?.addEventListener('change', (e) => {
            specialtyFilter = e.target.value;
            render();
        });
        container.querySelector('#instCrudStatusFilter')?.addEventListener('change', (e) => {
            statusFilter = e.target.value;
            render();
        });
        container.querySelector('#instCrudResetFilters')?.addEventListener('click', () => {
            query = '';
            specialtyFilter = 'all';
            statusFilter = 'all';
            render();
        });
        container.querySelector('#instCrudFocusNew')?.addEventListener('click', () => {
            editingId = '';
            resetDraft(null, instructors.length);
            render();
            container.querySelector('#instCrudName')?.focus();
        });

        const formEl = container.querySelector('#lmsInstructorAddForm');
        formEl?.querySelectorAll('input, select, textarea').forEach((field) => {
            field.addEventListener(field.tagName === 'SELECT' ? 'change' : 'input', () => {
                if (!draft) resetDraft(editing, instructors.length);
                if (field.name && field.name !== 'id') {
                    draft[field.name] = field.value;
                }
                if (field.id === 'instCrudAvatar') {
                    const preview = container.querySelector('#instCrudAvatarPreview');
                    if (preview) preview.src = resolveCmsAsset(field.value, 'avatar-01.jpg');
                }
            });
        });

        formEl?.addEventListener('submit', (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            try {
                const saved = upsertInstructor({
                    id: form.get('id') || undefined,
                    name: form.get('name'),
                    title: form.get('title'),
                    email: form.get('email'),
                    specialty: form.get('specialty'),
                    status: form.get('status'),
                    rating: form.get('rating'),
                    studentsCount: form.get('studentsCount'),
                    avatar: form.get('avatar'),
                    bio: form.get('bio'),
                });
                editingId = '';
                draft = null;
                NotificationService.toast(`Instructor "${saved.name}" saved.`, 'success');
                render();
                onAfterChange?.('instructors');
            } catch (error) {
                NotificationService.toast(error.message || 'Instructor could not be saved.', 'error');
            }
        });

        container.querySelectorAll('[data-instructor-edit]').forEach((button) => {
            button.addEventListener('click', () => {
                editingId = button.dataset.instructorEdit || '';
                const target = instructors.find((item) => item.id === editingId) || null;
                resetDraft(target, instructors.length);
                render();
                container.querySelector('#instCrudName')?.focus();
            });
        });

        container.querySelector('#cancelInstructorEdit')?.addEventListener('click', () => {
            editingId = '';
            resetDraft(null, instructors.length);
            render();
        });

        container.querySelectorAll('[data-instructor-status]').forEach((button) => {
            button.addEventListener('click', () => {
                const inst = instructors.find((item) => item.id === button.dataset.instructorStatus);
                if (!inst) return;
                const nextStatus = (inst.status || 'active') === 'inactive' ? 'active' : 'inactive';
                upsertInstructor({ ...inst, status: nextStatus });
                NotificationService.toast(`${inst.name} marked ${nextStatus}.`, 'success');
                render();
                onAfterChange?.('instructors');
            });
        });

        container.querySelectorAll('[data-instructor-reassign-toggle]').forEach((button) => {
            button.addEventListener('click', () => {
                const targetId = button.dataset.instructorReassignToggle || '';
                reassignSourceId = reassignSourceId === targetId ? '' : targetId;
                render();
            });
        });

        container.querySelectorAll('[data-reassign-form]').forEach((reassignForm) => {
            reassignForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const fromId = reassignForm.dataset.reassignForm;
                const toId = new FormData(reassignForm).get('targetId');
                try {
                    const count = reassignInstructorCourses(fromId, toId);
                    reassignSourceId = '';
                    NotificationService.toast(`Reassigned ${count} course(s).`, 'success');
                    render();
                    onAfterChange?.('courses');
                } catch (err) {
                    NotificationService.toast(err.message || 'Course reassignment failed.', 'error');
                }
            });
        });

        container.querySelectorAll('[data-reassign-and-delete]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const fromId = btn.dataset.reassignAndDelete;
                const inst = instructors.find((item) => item.id === fromId);
                const form = container.querySelector(`[data-reassign-form="${CSS.escape(fromId)}"]`);
                const toId = form ? new FormData(form).get('targetId') : '';
                const replacement = instructors.find((item) => item.id === toId);
                const result = await NotificationService.confirm(
                    'Reassign & delete instructor?',
                    `Move courses from ${inst?.name || 'this instructor'} to ${replacement?.name || 'selected faculty'} and remove profile?`
                );
                if (!result?.isConfirmed) return;
                try {
                    deleteInstructor(fromId, undefined, { reassignTo: toId });
                    if (editingId === fromId) {
                        editingId = '';
                        draft = null;
                    }
                    reassignSourceId = '';
                    NotificationService.toast(`Reassigned courses and removed "${inst?.name || 'instructor'}".`, 'success');
                    render();
                    onAfterChange?.('instructors');
                } catch (error) {
                    NotificationService.toast(error.message || 'Could not reassign and delete instructor.', 'error');
                }
            });
        });

        container.querySelectorAll('[data-instructor-delete]').forEach((button) => {
            button.addEventListener('click', async () => {
                if (button.disabled) return;
                const id = button.dataset.instructorDelete;
                const instructor = instructors.find((item) => item.id === id);
                const result = await NotificationService.confirm(
                    'Delete instructor?',
                    `Remove ${instructor?.name || 'this instructor'} from the directory?`
                );
                if (!result?.isConfirmed) return;
                try {
                    deleteInstructor(id);
                    if (editingId === id) {
                        editingId = '';
                        draft = null;
                    }
                    NotificationService.toast(`Instructor "${instructor?.name || ''}" removed.`, 'success');
                    render();
                    onAfterChange?.('instructors');
                } catch (error) {
                    NotificationService.toast(error.message || 'Instructor could not be deleted.', 'error');
                }
            });
        });
    };

    const onCmsChange = () => {
        const focusedInsideForm = container.querySelector('#lmsInstructorAddForm')?.contains(document.activeElement);
        if (!focusedInsideForm) render();
    };
    window.addEventListener('xivig:cms-change', onCmsChange);
    container._xivigInstructorCleanup = () => window.removeEventListener('xivig:cms-change', onCmsChange);

    render();
}
