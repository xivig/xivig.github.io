/**
 * XIVIG Learning Management UI (Course Admin, Learner Player, Course Studio & Analytics)
 */

import Chart from 'chart.js/auto';
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset, CMS_COURSE_COVER_OPTIONS } from '../core/cms-assets.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import { mountInstructorCrudPanel } from './instructor-crud.js';
import { downloadSvgCertificate } from './lms-certificate.js';
import {
    renderSafeMarkdown,
    loadCmsState,
    getCourseProgress,
    toggleLessonCompletion,
    submitCourseAssessment,
    upsertCourse,
    deleteCourse,
    upsertCourseEnrollmentRecord,
} from '../core/cms-store.js';

function safeImage(url, fallback = 'images/gallery-item-01.jpg') {
    const fallbackFile = String(fallback || 'gallery-item-01.jpg').split('/').pop();
    return resolveCmsAsset(url, fallbackFile);
}

function getThemePalette() {
    const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
    const styles = getComputedStyle(document.documentElement);
    const brand = styles.getPropertyValue('--xv-brand').trim() || '#4059E8';
    return {
        isDark,
        brand,
        textColor: isDark ? '#9398A6' : '#64748B',
        headingColor: isDark ? '#F3F4F6' : '#111827',
        gridColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.07)',
        borderColor: isDark ? '#2A2F3D' : '#E2E8F0',
    };
}

/* ============================================================================
 * 1. COURSE ADMINISTRATION OVERVIEW (#courseAdminDashboardRoot)
 * ========================================================================== */
export function initCourseAdminDashboardPage() {
    const root = document.getElementById('courseAdminDashboardRoot');
    if (!root) return;

    if (typeof root._xivigDashCleanup === 'function') {
        root._xivigDashCleanup();
    }

    const render = () => {
        const state = loadCmsState();
        const courses = state.courses || [];
        const instructorById = new Map((state.instructors || []).map((inst) => [inst.id, inst]));
        const enrollments = (state.enrollments || []).filter((record) => record.status !== 'cancelled');
        const courseById = new Map(courses.map((course) => [course.id, course]));
        const publishedCount = courses.filter((course) => (course.status || 'published') === 'published').length;
        const draftsCount = courses.filter((course) => course.status === 'draft').length;
        const activeLearners = new Set(enrollments.filter((record) => record.status === 'active').map((record) => record.email.toLowerCase()));
        const completedEnrollments = enrollments.filter((record) => record.status === 'completed');
        const completionRate = enrollments.length ? Math.round((completedEnrollments.length / enrollments.length) * 100) : 0;
        const enrollmentCounts = new Map();
        enrollments.forEach((record) => enrollmentCounts.set(record.courseId, (enrollmentCounts.get(record.courseId) || 0) + 1));
        const recentEnrollments = [...enrollments].sort((a, b) => Number(b.updatedAt || b.enrolledAt || 0) - Number(a.updatedAt || a.enrolledAt || 0)).slice(0, 6);
        const popularCourses = [...courses].sort((a, b) => (enrollmentCounts.get(b.id) || 0) - (enrollmentCounts.get(a.id) || 0)).slice(0, 5);
        const formatDate = (value) => Number(value)
            ? new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(Number(value)))
            : '—';

        const courseRows = popularCourses.map((course) => {
            const status = course.status || 'published';
            const statusClass = status === 'published' ? 'bg-success-subtle text-success' : status === 'draft' ? 'bg-warning-subtle text-warning' : 'bg-secondary-subtle text-secondary';
            const inst = instructorById.get(course.instructorId);
            return '<tr>'
                + '<td class="ps-4"><div class="d-flex align-items-center gap-3"><img class="rounded-3 object-fit-cover" src="' + escapeHtml(safeImage(course.coverImage)) + '" alt="" width="52" height="42"><div class="min-w-0"><div class="fw-semibold text-main text-truncate">' + escapeHtml(course.title) + '</div><div class="small text-muted">' + escapeHtml(course.category || 'Uncategorized') + ' · ' + escapeHtml(inst?.name || 'XIVIG Faculty') + '</div></div></div></td>'
                + '<td><span class="badge rounded-pill ' + statusClass + '">' + escapeHtml(status) + '</span></td>'
                + '<td class="fw-semibold">' + (enrollmentCounts.get(course.id) || 0) + '</td>'
                + '<td class="small text-muted">' + escapeHtml(course.level || 'All levels') + '</td>'
                + '<td class="text-end pe-4"><a href="course-studio.html?id=' + encodeURIComponent(course.id) + '&amp;tab=builder" class="btn btn-sm btn-outline-primary rounded-pill px-3">Edit</a></td>'
                + '</tr>';
        }).join('');
        const enrollmentRows = recentEnrollments.map((record) => {
            const statusClass = record.status === 'completed' ? 'bg-success-subtle text-success' : record.status === 'active' ? 'bg-primary-subtle text-primary' : record.status === 'requested' ? 'bg-info-subtle text-info' : 'bg-secondary-subtle text-secondary';
            const progress = Math.min(100, Math.max(0, Number(record.progress) || 0));
            return '<tr>'
                + '<td class="ps-4"><div class="fw-semibold text-main">' + escapeHtml(record.name) + '</div><div class="small text-muted">' + escapeHtml(record.email) + '</div></td>'
                + '<td class="small">' + escapeHtml(courseById.get(record.courseId)?.title || 'Course removed') + '</td>'
                + '<td><span class="badge rounded-pill ' + statusClass + '">' + escapeHtml(record.status) + '</span></td>'
                + '<td><div class="d-flex align-items-center gap-2"><div class="progress flex-grow-1" style="min-width:64px;height:6px"><div class="progress-bar ' + (progress === 100 ? 'bg-success' : 'bg-primary') + '" style="width:' + progress + '%"></div></div><span class="small fw-semibold">' + progress + '%</span></div></td>'
                + '<td class="text-end pe-4 small text-muted">'
                + (record.status === 'requested'
                    ? '<button type="button" class="btn btn-sm btn-outline-success rounded-pill px-2.5 py-0.5 me-2" data-dash-approve-enrollment="' + escapeHtml(record.id) + '">Approve</button>'
                    : '')
                + formatDate(record.updatedAt || record.enrolledAt) + '</td>'
                + '</tr>';
        }).join('');

        root.innerHTML = '<div class="course-module course-admin-dashboard pb-4">'
            + '<section class="course-admin-dashboard__welcome card border-0 rounded-4 overflow-hidden mb-4"><div class="card-body p-4 p-xl-5 d-flex flex-wrap align-items-center justify-content-between gap-4"><div class="course-admin-dashboard__intro"><span class="badge rounded-pill bg-white bg-opacity-75 text-primary px-3 py-2 mb-3"><i class="bi bi-shield-check me-1"></i>ACADEMY ADMINISTRATION</span><h2 class="h3 fw-bold mb-2">Learning operations</h2><p class="mb-0">Manage courses, enrollments, faculty, and learner outcomes from one workspace.</p></div><div class="d-flex flex-wrap gap-2"><a href="course-instructors.html" class="btn btn-outline-primary rounded-pill px-3"><i class="bi bi-person-badge me-1"></i>Manage instructors</a><a href="course-studio.html?tab=builder" class="btn btn-primary rounded-pill px-4"><i class="bi bi-plus-lg me-1"></i>Create course</a></div></div></section>'
            + '<div class="row g-3 mb-4">'
            + '<div class="col-6 col-xl-3"><article class="card border rounded-4 h-100"><div class="card-body d-flex align-items-center justify-content-between gap-2"><div><div class="small text-muted">Published courses</div><div class="fs-3 fw-bold text-main">' + publishedCount + '</div></div><span class="course-admin-dashboard__metric-icon text-primary bg-primary-subtle"><i class="bi bi-journal-check"></i></span></div></article></div>'
            + '<div class="col-6 col-xl-3"><article class="card border rounded-4 h-100"><div class="card-body d-flex align-items-center justify-content-between gap-2"><div><div class="small text-muted">Active learners</div><div class="fs-3 fw-bold text-main">' + activeLearners.size + '</div></div><span class="course-admin-dashboard__metric-icon text-success bg-success-subtle"><i class="bi bi-people"></i></span></div></article></div>'
            + '<div class="col-6 col-xl-3"><article class="card border rounded-4 h-100"><div class="card-body d-flex align-items-center justify-content-between gap-2"><div><div class="small text-muted">Completion rate</div><div class="fs-3 fw-bold text-main">' + completionRate + '%</div></div><span class="course-admin-dashboard__metric-icon text-info bg-info-subtle"><i class="bi bi-graph-up-arrow"></i></span></div></article></div>'
            + '<div class="col-6 col-xl-3"><article class="card border rounded-4 h-100"><div class="card-body d-flex align-items-center justify-content-between gap-2"><div><div class="small text-muted">Draft courses</div><div class="fs-3 fw-bold text-main">' + draftsCount + '</div></div><span class="course-admin-dashboard__metric-icon text-warning bg-warning-subtle"><i class="bi bi-pencil-square"></i></span></div></article></div>'
            + '</div><div class="row g-4 align-items-start"><div class="col-xl-8">'
            + '<section class="card border rounded-4 overflow-hidden mb-4"><div class="card-header bg-transparent px-4 py-3 d-flex flex-wrap align-items-center justify-content-between gap-3"><div><h3 class="h6 fw-bold mb-1">Course portfolio</h3><p class="small text-muted mb-0">' + courses.length + ' courses across the Academy</p></div><div class="d-flex gap-2"><a href="course-catalog.html" class="btn btn-sm btn-outline-secondary rounded-pill px-3">Catalog</a><a href="course-studio.html?tab=builder" class="btn btn-sm btn-primary rounded-pill px-3">Manage courses</a></div></div><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr><th class="ps-4">Course</th><th>Status</th><th>Learners</th><th>Level</th><th class="text-end pe-4">Manage</th></tr></thead><tbody>' + (courseRows || '<tr><td colspan="5" class="text-center text-muted py-5">No courses yet. Create the first course to start building the Academy.</td></tr>') + '</tbody></table></div></section>'
            + '<section class="card border rounded-4 overflow-hidden"><div class="card-header bg-transparent px-4 py-3 d-flex flex-wrap justify-content-between align-items-center gap-2"><div><h3 class="h6 fw-bold mb-1">Recent enrollments</h3><p class="small text-muted mb-0">Latest learner records across courses</p></div><a href="course-students.html" class="btn btn-sm btn-outline-primary rounded-pill px-3">All learners</a></div><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr><th class="ps-4">Learner</th><th>Course</th><th>Status</th><th>Progress</th><th class="text-end pe-4">Updated</th></tr></thead><tbody>' + (enrollmentRows || '<tr><td colspan="5" class="text-center text-muted py-5">Enrollment records will appear here.</td></tr>') + '</tbody></table></div></section>'
            + '</div><aside class="col-xl-4"><section class="card border rounded-4 mb-4"><div class="card-header bg-transparent px-4 py-3"><h3 class="h6 fw-bold mb-0">Administration</h3></div><div class="card-body p-3 d-grid gap-2">'
            + '<a class="course-admin-dashboard__link" href="course-catalog.html"><span class="course-admin-dashboard__link-icon"><i class="bi bi-grid-3x3-gap"></i></span><span><strong>Course catalog</strong><small>Publish, clone, and filter courses</small></span><i class="bi bi-arrow-up-right ms-auto"></i></a>'
            + '<a class="course-admin-dashboard__link" href="course-studio.html?tab=builder"><span class="course-admin-dashboard__link-icon"><i class="bi bi-easel2"></i></span><span><strong>Course studio</strong><small>Build curriculum and assessments</small></span><i class="bi bi-arrow-up-right ms-auto"></i></a>'
            + '<a class="course-admin-dashboard__link" href="course-students.html"><span class="course-admin-dashboard__link-icon"><i class="bi bi-people"></i></span><span><strong>Learners &amp; enrollments</strong><small>Review progress and certificates</small></span><i class="bi bi-arrow-up-right ms-auto"></i></a>'
            + '<a class="course-admin-dashboard__link" href="course-instructors.html"><span class="course-admin-dashboard__link-icon"><i class="bi bi-person-badge"></i></span><span><strong>Instructor directory</strong><small>Full CRUD for faculty and reassignments</small></span><i class="bi bi-arrow-up-right ms-auto"></i></a>'
            + '<a class="course-admin-dashboard__link" href="academy.html"><span class="course-admin-dashboard__link-icon"><i class="bi bi-mortarboard"></i></span><span><strong>Public Academy</strong><small>Preview live learner storefront</small></span><i class="bi bi-arrow-up-right ms-auto"></i></a>'
            + '</div></section><section class="card border rounded-4"><div class="card-header bg-transparent px-4 py-3"><h3 class="h6 fw-bold mb-0">Academy snapshot</h3></div><div class="card-body px-4">'
            + '<div class="d-flex justify-content-between align-items-center py-2 border-bottom"><span class="small text-muted">Total enrollments</span><strong>' + enrollments.length + '</strong></div>'
            + '<div class="d-flex justify-content-between align-items-center py-2 border-bottom"><span class="small text-muted">Completed enrollments</span><strong>' + completedEnrollments.length + '</strong></div>'
            + '<div class="d-flex justify-content-between align-items-center py-2"><span class="small text-muted">Faculty members</span><strong>' + (state.instructors || []).length + '</strong></div>'
            + '</div></section></aside></div></div>';

        root.querySelectorAll('[data-dash-approve-enrollment]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const rec = enrollments.find((r) => r.id === btn.dataset.dashApproveEnrollment);
                if (!rec) return;
                const saved = upsertCourseEnrollmentRecord({ ...rec, status: 'active' });
                NotificationService.toast(`Enrollment for ${saved.name} approved.`, 'success');
                render();
            });
        });
    };

    render();
    window.addEventListener('xivig:cms-change', render);
    root._xivigDashCleanup = () => window.removeEventListener('xivig:cms-change', render);
}

/* ============================================================================
 * 2. COURSE PLAYER / INTERFACE (#courseInterfaceRoot)
 * ========================================================================== */
export function initCourseInterfacePage() {
    const root = document.getElementById('courseInterfaceRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    let activeCourseId = params.get('id') || 'crs-1';
    let activeLessonId = '';
    let isPlayingSim = false;
    let simInterval = null;
    let simProgressPct = 34;

    const render = () => {
        clearInterval(simInterval);
        simInterval = null;
        isPlayingSim = false;
        const state = loadCmsState();
        const course = (state.courses || []).find((c) => c.id === activeCourseId) || state.courses[0];
        if (!course) {
            root.innerHTML = `<div class="card border rounded-4 p-5 text-center"><h2 class="h5">No courses available</h2><a href="academy.html" class="btn btn-primary btn-sm rounded-pill mt-2">Browse Academy</a></div>`;
            return;
        }
        activeCourseId = course.id;
        const instructor = (state.instructors || []).find((i) => i.id === course.instructorId);
        const allLessons = (course.modules || []).flatMap((m) => (m.lessons || []).map((l) => ({ ...l, moduleTitle: m.title })));
        if (!activeLessonId || !allLessons.some((l) => l.id === activeLessonId)) {
            activeLessonId = allLessons[0]?.id || '';
        }
        const activeLesson = allLessons.find((l) => l.id === activeLessonId) || allLessons[0];
        const prog = getCourseProgress(course);
        const completedSet = new Set(course.completedLessonIds || []);

        root.innerHTML = `
            <div class="course-player__toolbar">
                <div class="course-player__toolbar-main">
                    <a href="course-learner-dashboard.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                        <i class="bi bi-arrow-left me-1"></i>My learning
                    </a>
                    <label class="visually-hidden" for="lmsCourseSwitcher">Switch course</label>
                    <select id="lmsCourseSwitcher" class="form-select form-select-sm rounded-pill course-player__course-select" data-native-select aria-label="Switch active course">
                        ${(state.courses || []).map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === course.id ? 'selected' : ''}>${escapeHtml(c.title.slice(0, 42))}</option>`).join('')}
                    </select>
                </div>
                <div class="course-player__toolbar-status">
                    <span class="badge ${prog.percent === 100 ? 'bg-success-subtle text-success' : 'bg-primary-subtle text-primary'} rounded-pill px-3 py-2" id="lmsPlayerProgressBadge" aria-live="polite">
                        ${prog.completed}/${prog.total} Lessons (${prog.percent}%)
                    </span>
                    ${course.certificateId ? `
                        <button type="button" class="btn btn-success btn-sm rounded-pill px-3" id="viewCertificateBtn">
                            <i class="bi bi-award-fill me-1"></i>Download Certificate
                        </button>
                    ` : ''}
                </div>
            </div>

            <div class="row g-4 course-player__layout">
                <div class="col-lg-8">
                    <div class="card border rounded-4 overflow-hidden mb-4 course-player__lesson-card">
                        <div class="card-body p-4">
                            <div class="course-player__lesson-heading">
                                <div>
                                    <div class="course-player__eyebrow">${escapeHtml(activeLesson?.moduleTitle || course.category || 'XIVIG Academy')}</div>
                                    <h1 class="course-player__title">${escapeHtml(activeLesson?.title || course.title)}</h1>
                                    <p class="course-player__subtitle mb-0">${escapeHtml(course.title)}${activeLesson ? ` <span aria-hidden="true">·</span> ${Number(activeLesson.durationMins) || 10} min ${escapeHtml(activeLesson.type || 'lesson')}` : ''}</p>
                                </div>
                                ${activeLesson ? `
                                    <button type="button" class="btn ${completedSet.has(activeLesson.id) ? 'btn-success' : 'btn-outline-primary'} btn-sm rounded-pill px-3 flex-shrink-0" id="lmsToggleCurrentLessonBtn" aria-pressed="${completedSet.has(activeLesson.id)}">
                                        <i class="bi ${completedSet.has(activeLesson.id) ? 'bi-check-circle-fill' : 'bi-circle'} me-1"></i>
                                        ${completedSet.has(activeLesson.id) ? 'Completed' : 'Mark Lesson Complete'}
                                    </button>
                                ` : ''}
                            </div>

                            ${activeLesson?.type === 'quiz' ? `
                                <div class="p-4 rounded-4 border" style="background: var(--bg-subtle);" id="lmsAssessmentStage">
                                    <div class="d-flex justify-content-between align-items-center mb-3">
                                        <h3 class="h5 fw-bold text-main mb-0"><i class="bi bi-patch-check me-2 text-primary"></i>Graded Module Assessment</h3>
                                        <span class="badge bg-secondary-subtle text-main rounded-pill px-3">Passing Score: ${course.assessment?.passingScore || 70}%</span>
                                    </div>
                                    ${course.assessment?.lastScore !== null && course.assessment?.lastScore !== undefined ? `
                                        <div class="alert ${course.assessment.passed ? 'alert-success' : 'alert-warning'} rounded-4 fs-13 mb-4" id="lmsQuizResultAlert">
                                            Last Attempt: <strong>${course.assessment.lastScore}%</strong> — ${course.assessment.passed ? `Passed! ${course.certificateId ? `Credential ${escapeHtml(course.certificateId)} unlocked.` : 'Complete remaining lessons to unlock certificate.'}` : `Review the lessons and retake to reach ${course.assessment?.passingScore || 70}%.`}
                                        </div>
                                    ` : ''}
                                    <form id="lmsAssessmentForm">
                                        ${(course.assessment?.questions || []).length ? (course.assessment.questions || []).map((q, qIdx) => `
                                            <div class="card border rounded-4 mb-3">
                                                <div class="card-body p-3">
                                                    <div class="fw-semibold text-main fs-14 mb-2">${qIdx + 1}. ${escapeHtml(q.prompt)}</div>
                                                    <div class="d-flex flex-column gap-2">
                                                        ${(q.options || []).map((opt, oIdx) => `
                                                            <label class="d-flex align-items-center gap-2 p-2 rounded-3 border cursor-pointer fs-13">
                                                                <input type="radio" class="form-check-input mt-0" name="quiz_q_${escapeHtml(q.id)}" value="${oIdx}" required>
                                                                <span class="text-main">${escapeHtml(opt)}</span>
                                                            </label>
                                                        `).join('')}
                                                    </div>
                                                </div>
                                            </div>
                                        `).join('') : '<div class="alert alert-light border rounded-4 mb-3">No questions have been added to this assessment yet.</div>'}
                                        ${(course.assessment?.questions || []).length ? `<button type="submit" class="btn btn-primary rounded-pill px-4" id="lmsSubmitQuizBtn"><i class="bi bi-send-check me-1"></i>Grade Assessment</button>` : ''}
                                    </form>
                                </div>
                            ` : activeLesson?.type === 'reading' ? `
                                <div class="p-4 rounded-4 border xv-article-prose" style="background: var(--bg-subtle);">
                                    ${renderSafeMarkdown(`### Lesson Reading Brief\n\n${activeLesson.summary || ''}\n\n- Review design system tokens before applying layout overrides.\n- Verify contrast parity across both Porcelain Light and Obsidian Dark palettes.`)}
                                </div>
                            ` : `
                                <div class="course-player__stage rounded-4 overflow-hidden border position-relative mb-3">
                                    <img src="${escapeHtml(safeImage(course.coverImage))}" alt="" class="course-player__stage-image">
                                    <div class="course-player__stage-content d-flex flex-column justify-content-between p-4 text-white">
                                        <div class="d-flex justify-content-between align-items-center">
                                            <span class="badge bg-white bg-opacity-10 text-white rounded-pill px-3 py-1">Lesson preview</span>
                                            <span class="fs-12 opacity-75">${activeLesson?.durationMins || 15} min</span>
                                        </div>
                                        <div class="text-center my-auto">
                                            <button type="button" class="btn btn-primary btn-lg rounded-circle shadow" style="width: 64px; height: 64px;" id="lmsVideoToggleBtn" aria-label="Play or pause lesson">
                                                <i class="bi ${isPlayingSim ? 'bi-pause-fill' : 'bi-play-fill'} fs-24"></i>
                                            </button>
                                            <div class="mt-2 fw-semibold fs-15">${escapeHtml(activeLesson?.title || 'Module Video')}</div>
                                            <div class="fs-12 opacity-75">${escapeHtml(activeLesson?.summary || '')}</div>
                                        </div>
                                        <div>
                                            <div class="progress rounded-pill mb-1" style="height: 6px; background: rgba(255,255,255,0.2);" role="progressbar" aria-label="Lesson preview progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${simProgressPct}">
                                                <div class="progress-bar bg-info" id="lmsVideoScrubBar" style="width: ${simProgressPct}%;"></div>
                                            </div>
                                            <div class="d-flex justify-content-between fs-11 opacity-75">
                                                <span id="lmsVideoStatusText" aria-live="polite">${isPlayingSim ? 'Preview playing' : 'Preview ready'}</span>
                                                <span>${simProgressPct}%</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div class="p-3 rounded-4 border fs-14 text-muted" style="background: var(--bg-subtle);">
                                    <strong class="text-main d-block mb-1">Lesson Summary &amp; Instructor Guidance</strong>
                                    ${escapeHtml(activeLesson?.summary || course.description)}
                                </div>
                            `}
                        </div>
                    </div>

                    <div class="card border rounded-4 course-player__instructor">
                        <div class="card-body p-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
                            <div class="d-flex align-items-center gap-3">
                                <img src="${escapeHtml(safeImage(instructor?.avatar, 'images/avatar-jane.jpg'))}" alt="${escapeHtml(instructor?.name || 'Instructor')}" class="rounded-circle object-fit-cover" width="48" height="48">
                                <div>
                                    <div class="fw-bold text-main fs-15">${escapeHtml(instructor?.name || 'XIVIG Faculty')}</div>
                                    <div class="fs-12 text-muted">${escapeHtml(instructor?.specialty || course.category)}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="col-lg-4">
                    <div class="card border rounded-4 course-player__curriculum-card">
                        <div class="card-body p-3">
                            <div class="d-flex justify-content-between align-items-center mb-3">
                                <div><span class="course-player__eyebrow">Your learning path</span><h2 class="h5 fw-bold text-main mb-0">Curriculum</h2></div>
                                <span class="fs-12 fw-semibold text-primary">${prog.percent}%</span>
                            </div>
                            <div class="progress rounded-pill mb-4" style="height: 8px;">
                                <div class="progress-bar ${prog.percent === 100 ? 'bg-success' : 'bg-primary'}" style="width: ${prog.percent}%;"></div>
                            </div>

                            <div class="d-flex flex-column gap-2 course-player__module-list" id="coursePlaylist">
                                ${(course.modules || []).map((mod, mIdx) => `
                                    <details class="course-player__module" ${activeLesson?.moduleTitle === mod.title ? 'open' : ''}>
                                        <summary class="course-player__module-summary"><span><span class="course-player__module-index">${String(mIdx + 1).padStart(2, '0')}</span>${escapeHtml(mod.title)}</span><span class="course-player__module-count">${(mod.lessons || []).length} lessons</span></summary>
                                        <div class="d-flex flex-column gap-2 course-player__lesson-list">
                                            ${(mod.lessons || []).map((les) => {
                                                const done = completedSet.has(les.id);
                                                const isCurr = les.id === activeLesson?.id;
                                                const icon = les.type === 'quiz' ? 'bi-patch-question' : (les.type === 'reading' ? 'bi-file-earmark-text' : 'bi-play-circle');
                                                return `
                                                <div class="course-player__lesson ${isCurr ? 'is-current' : ''} ${done ? 'is-complete' : ''}">
                                                    <button type="button" class="course-player__lesson-select" data-select-lesson="${escapeHtml(les.id)}" ${isCurr ? 'aria-current="step"' : ''}>
                                                        <span class="course-player__lesson-icon"><i class="bi ${done ? 'bi-check-lg' : icon}"></i></span><span class="course-player__lesson-copy"><span class="course-player__lesson-title">${escapeHtml(les.title)}</span>
                                                        <span class="course-player__lesson-meta">${Number(les.durationMins) || 10} min <span aria-hidden="true">·</span> ${escapeHtml(les.type || 'video')}</span></span>
                                                    </button>
                                                    <button type="button" class="course-player__complete-button" data-toggle-lesson="${escapeHtml(les.id)}" aria-label="${done ? 'Mark incomplete' : 'Mark complete'}: ${escapeHtml(les.title)}" aria-pressed="${done}"><i class="bi ${done ? 'bi-check-circle-fill' : 'bi-circle'}"></i></button>
                                                </div>`;
                                            }).join('')}
                                        </div>
                                    </details>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        initRoundedSelects(root);

        root.querySelector('#lmsCourseSwitcher')?.addEventListener('change', (e) => {
            activeCourseId = e.target.value;
            activeLessonId = '';
            simProgressPct = 0;
            render();
        });

        root.querySelectorAll('[data-select-lesson]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeLessonId = btn.getAttribute('data-select-lesson') || '';
                simProgressPct = 0;
                render();
            });
        });

        root.querySelectorAll('[data-toggle-lesson]').forEach((chk) => {
            chk.addEventListener('click', () => {
                const lid = chk.getAttribute('data-toggle-lesson');
                const res = toggleLessonCompletion(activeCourseId, lid);
                if (res.progress.percent === 100 && res.course.certificateId) {
                    NotificationService.toast(`100% Complete! Certificate ${res.course.certificateId} unlocked.`, 'success');
                }
                render();
            });
        });

        root.querySelector('#lmsToggleCurrentLessonBtn')?.addEventListener('click', () => {
            if (!activeLesson) return;
            const res = toggleLessonCompletion(activeCourseId, activeLesson.id);
            if (res.progress.percent === 100 && res.course.certificateId) {
                NotificationService.toast(`Certificate ${res.course.certificateId} unlocked!`, 'success');
            }
            render();
        });

        root.querySelector('#lmsVideoToggleBtn')?.addEventListener('click', () => {
            if (simProgressPct >= 100) simProgressPct = 0;
            isPlayingSim = !isPlayingSim;
            const statusEl = root.querySelector('#lmsVideoStatusText');
            const playButton = root.querySelector('#lmsVideoToggleBtn');
            const iconBtn = root.querySelector('#lmsVideoToggleBtn i');
            const bar = root.querySelector('#lmsVideoScrubBar');
            const progress = root.querySelector('.course-player__stage .progress');
            if (!isPlayingSim) {
                clearInterval(simInterval);
                simInterval = null;
            }
            if (statusEl) statusEl.textContent = isPlayingSim ? 'Preview playing' : 'Preview paused';
            if (iconBtn) iconBtn.className = `bi ${isPlayingSim ? 'bi-pause-fill' : 'bi-play-fill'} fs-24`;
            if (playButton) playButton.setAttribute('aria-label', isPlayingSim ? 'Pause lesson preview' : 'Play lesson preview');
            if (bar) bar.style.width = `${simProgressPct}%`;
            if (progress) progress.setAttribute('aria-valuenow', String(simProgressPct));
            if (isPlayingSim) {
                simInterval = setInterval(() => {
                    simProgressPct = Math.min(100, simProgressPct + 2);
                    if (bar) bar.style.width = `${simProgressPct}%`;
                    if (progress) progress.setAttribute('aria-valuenow', String(simProgressPct));
                    const value = root.querySelector('.course-player__stage .d-flex.justify-content-between.fs-11 span:last-child');
                    if (value) value.textContent = `${simProgressPct}%`;
                    if (simProgressPct >= 100) {
                        clearInterval(simInterval);
                        simInterval = null;
                        isPlayingSim = false;
                        if (statusEl) statusEl.textContent = 'Preview complete';
                        if (iconBtn) iconBtn.className = 'bi bi-arrow-counterclockwise fs-24';
                        playButton?.setAttribute('aria-label', 'Replay lesson preview');
                    }
                }, 700);
            }
        });

        root.querySelector('#lmsAssessmentForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const answers = {};
            (course.assessment?.questions || []).forEach((q) => {
                const checked = root.querySelector(`input[name="quiz_q_${q.id}"]:checked`);
                if (checked) answers[q.id] = Number(checked.value);
            });
            try {
                const outcome = submitCourseAssessment(course.id, answers);
                NotificationService.toast(
                    outcome.passed
                        ? `Assessment Passed (${outcome.score}% — ${outcome.correctCount}/${outcome.totalQuestions})!`
                        : `Scored ${outcome.score}%. Reach ${course.assessment?.passingScore || 70}% to pass.`,
                    outcome.passed ? 'success' : 'warning'
                );
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Could not submit assessment.', 'error');
            }
        });

        root.querySelector('#viewCertificateBtn')?.addEventListener('click', () => {
            downloadSvgCertificate(course, instructor);
            NotificationService.toast('SVG Certificate downloaded.', 'success');
        });
    };

    render();
}

/* ============================================================================
 * 3. COURSE STUDIO & ANALYTICS (#courseStudioRoot)
 * ========================================================================== */
export function initCourseStudioPage() {
    const root = document.getElementById('courseStudioRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    let activeTab = params.get('tab') || (params.get('id') ? 'builder' : 'analytics');
    let editingCourseId = params.get('id') || '';
    let draftCourseKey = null;
    let editorDraft = null;
    let moduleEditorCourseId = null;
    let editorModules = [];
    let questionEditorCourseId = null;
    let editorQuestions = [];
    let chartInstances = [];

    const destroyCharts = () => {
        chartInstances.forEach((c) => c?.destroy());
        chartInstances = [];
    };

    const mountAnalyticsCharts = (state) => {
        destroyCharts();
        const pal = getThemePalette();
        const courses = state.courses || [];
        const enrollments = state.enrollments || [];

        const enrollCanvas = root.querySelector('#lmsEnrollmentChart');
        if (enrollCanvas) {
            const inst1 = new Chart(enrollCanvas, {
                type: 'bar',
                data: {
                    labels: courses.map((c) => c.title.slice(0, 22)),
                    datasets: [
                        {
                            label: 'Completion %',
                            data: courses.map((course) => {
                                const records = enrollments.filter((record) => record.courseId === course.id && record.status !== 'cancelled');
                                return records.length ? Math.round(records.reduce((sum, record) => sum + Number(record.progress || 0), 0) / records.length) : 0;
                            }),
                            backgroundColor: pal.brand,
                            borderRadius: 8,
                        },
                        {
                            label: 'Assessment Score %',
                            data: courses.map((course) => {
                                const scores = enrollments.filter((record) => record.courseId === course.id && record.score !== null && record.score !== undefined).map((record) => Number(record.score));
                                return scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : 0;
                            }),
                            backgroundColor: '#10B981',
                            borderRadius: 8,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { labels: { color: pal.textColor } },
                    },
                    scales: {
                        x: { ticks: { color: pal.textColor }, grid: { color: pal.gridColor } },
                        y: { max: 100, ticks: { color: pal.textColor }, grid: { color: pal.gridColor } },
                    },
                },
            });
            chartInstances.push(inst1);
        }

        const catCanvas = root.querySelector('#lmsCategoryDistChart');
        if (catCanvas) {
            const counts = {};
            enrollments.filter((record) => record.status !== 'cancelled').forEach((record) => {
                const category = courses.find((course) => course.id === record.courseId)?.category || 'Uncategorized';
                counts[category] = (counts[category] || 0) + 1;
            });
            if (Object.keys(counts).length === 0) counts['No enrollments'] = 0;
            const inst2 = new Chart(catCanvas, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(counts),
                    datasets: [{
                        data: Object.values(counts),
                        backgroundColor: [pal.brand, '#10B981', '#F59E0B', '#EC4899'],
                        borderWidth: 0,
                    }],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom', labels: { color: pal.textColor } },
                    },
                },
            });
            chartInstances.push(inst2);
        }
    };

    const render = () => {
        const state = loadCmsState();
        const courses = state.courses || [];
        const enrollments = state.enrollments || [];
        const instructors = state.instructors || [];
        const instructorsMap = new Map(instructors.map((i) => [i.id, i]));
        const editingCourse = editingCourseId ? courses.find((c) => c.id === editingCourseId) : null;
        const editorKey = editingCourse?.id || '__new_course__';
        if (draftCourseKey !== editorKey) {
            draftCourseKey = editorKey;
            editorDraft = {
                title: editingCourse?.title || '',
                category: editingCourse?.category || 'Engineering',
                level: editingCourse?.level || 'Intermediate',
                instructorId: editingCourse?.instructorId || instructors[0]?.id || 'inst-1',
                coverImage: editingCourse?.coverImage || 'images/blog-cover-themes.svg',
                description: editingCourse?.description || '',
                status: editingCourse?.status || 'draft',
                passingScore: Number(editingCourse?.assessment?.passingScore) || 70,
            };
        }
        if (moduleEditorCourseId !== editorKey) {
            moduleEditorCourseId = editorKey;
            editorModules = JSON.parse(JSON.stringify(editingCourse?.modules?.length ? editingCourse.modules : [{ id: `mod-${Date.now()}`, title: 'Module 1: Course Foundations', lessons: [{ id: `les-${Date.now()}`, title: 'Introduction', durationMins: 12, type: 'video', summary: '' }] }]));
        }
        if (questionEditorCourseId !== editorKey) {
            questionEditorCourseId = editorKey;
            editorQuestions = JSON.parse(JSON.stringify(editingCourse?.assessment?.questions || []));
        }

        root.innerHTML = `
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
                <ul class="nav nav-pills gap-2">
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${activeTab === 'analytics' ? 'active' : ''}" data-lms-studio-tab="analytics">
                            <i class="bi bi-bar-chart-line me-1"></i>Course Analytics &amp; Certificates
                        </button>
                    </li>
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${activeTab === 'builder' ? 'active' : ''}" data-lms-studio-tab="builder">
                            <i class="bi bi-journal-plus me-1"></i>Course Builder
                        </button>
                    </li>
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${activeTab === 'instructors' ? 'active' : ''}" data-lms-studio-tab="instructors">
                            <i class="bi bi-person-badge me-1"></i>Instructors (${instructors.length})
                        </button>
                    </li>
                </ul>
                <a href="course-dashboard.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Admin dashboard</a>
            </div>

            <div id="lmsStudioAnalytics" class="${activeTab === 'analytics' ? '' : 'd-none'}">
                <div class="row g-4 mb-4">
                    <div class="col-lg-8">
                        <div class="card border rounded-4 h-100">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Course Completion &amp; Assessment Performance</h2>
                                <div style="height: 270px;"><canvas id="lmsEnrollmentChart"></canvas></div>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-4">
                        <div class="card border rounded-4 h-100">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Student Distribution by Discipline</h2>
                                <div style="height: 270px;"><canvas id="lmsCategoryDistChart"></canvas></div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="card border rounded-4">
                    <div class="card-body p-4">
                        <h2 class="h6 fw-bold text-main mb-3">Student Progress &amp; Certificate Registry</h2>
                        <div class="table-responsive">
                            <table class="table align-middle mb-0">
                                <thead>
                                    <tr>
                                        <th>Course</th>
                                        <th>Instructor</th>
                                        <th>Enrolled</th>
                                        <th>Publication</th>
                                        <th>Progress</th>
                                        <th>Quiz Score</th>
                                        <th>Certificate</th>
                                        <th class="text-end">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${courses.map((c) => {
                                        const inst = instructorsMap.get(c.instructorId);
                                        const learnerRecords = enrollments.filter((record) => record.courseId === c.id && record.status !== 'cancelled');
                                        const averageProgress = learnerRecords.length ? Math.round(learnerRecords.reduce((sum, record) => sum + Number(record.progress || 0), 0) / learnerRecords.length) : null;
                                        const scores = learnerRecords.map((record) => record.score).filter((score) => score !== null && score !== undefined).map(Number);
                                        const averageScore = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null;
                                        return `
                                        <tr>
                                            <td class="fw-semibold text-main">${escapeHtml(c.title)}</td>
                                            <td class="text-muted fs-13">${escapeHtml(inst?.name || 'Faculty')}</td>
                                            <td>${enrollments.filter((record) => record.courseId === c.id && record.status !== 'cancelled').length.toLocaleString()}</td>
                                            <td><span class="badge rounded-pill ${c.status === 'published' ? 'bg-success-subtle text-success' : c.status === 'archived' ? 'bg-secondary-subtle text-secondary' : 'bg-warning-subtle text-warning-emphasis'}">${escapeHtml(c.status || 'published')}</span></td>
                                            <td class="fs-13">${averageProgress === null ? '—' : `${averageProgress}% avg.`}</td>
                                            <td class="fs-13">${averageScore === null ? '—' : `${averageScore}% avg.`}</td>
                                            <td>${enrollments.filter((record) => record.courseId === c.id && record.certificateId).length.toLocaleString()} issued</td>
                                            <td class="text-end text-nowrap">
                                                ${c.certificateId || enrollments.some((r) => r.courseId === c.id && r.certificateId) ? `<button type="button" class="btn btn-outline-success btn-sm rounded-pill px-2 py-1 fs-11 me-1" data-dl-cert="${escapeHtml(c.id)}" title="Download SVG Certificate"><i class="bi bi-award"></i></button>` : ''}
                                                <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11 me-1" data-edit-course="${escapeHtml(c.id)}">Edit</button>
                                                <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-1 fs-11" data-delete-course="${escapeHtml(c.id)}" aria-label="Delete ${escapeHtml(c.title)}"><i class="bi bi-trash"></i></button>
                                            </td>
                                        </tr>`;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            <div id="lmsStudioBuilder" class="${activeTab === 'builder' ? '' : 'd-none'}">
                <div class="card border rounded-4">
                    <div class="card-body p-4">
                        <h2 class="h5 fw-bold text-main mb-3">${editingCourse ? `Edit Course: ${escapeHtml(editingCourse.title)}` : 'Create New Course'}</h2>
                        <form id="lmsCourseBuilderForm" class="row g-3" novalidate>
                            <div class="col-md-6">
                                <label for="lmsCourseTitle" class="form-label fs-12 fw-semibold">Course Title</label>
                                <input type="text" id="lmsCourseTitle" class="form-control" value="${escapeHtml(editorDraft.title)}" placeholder="e.g. Zero-Trust Web Security" required>
                            </div>
                            <div class="col-md-3">
                                <label for="lmsCourseCategory" class="form-label fs-12 fw-semibold">Discipline</label>
                                <input type="text" id="lmsCourseCategory" class="form-control" value="${escapeHtml(editorDraft.category)}">
                            </div>
                            <div class="col-md-3">
                                <label for="lmsCourseLevel" class="form-label fs-12 fw-semibold">Difficulty Level</label>
                                <select id="lmsCourseLevel" class="form-select">
                                    ${['Beginner', 'Intermediate', 'Advanced', 'All Levels'].map((lvl) => `<option value="${lvl}" ${editorDraft.level === lvl ? 'selected' : ''}>${lvl}</option>`).join('')}
                                </select>
                            </div>
                            <div class="col-md-6">
                                <label for="lmsCourseInstructor" class="form-label fs-12 fw-semibold">Lead Instructor</label>
                                <select id="lmsCourseInstructor" class="form-select">
                                    ${instructors.map((i) => `<option value="${escapeHtml(i.id)}" ${editorDraft.instructorId === i.id ? 'selected' : ''}>${escapeHtml(i.name)} — ${escapeHtml(i.specialty)}</option>`).join('')}
                                </select>
                            </div>
                            <div class="col-md-6">
                                <label for="lmsCourseCover" class="form-label fs-12 fw-semibold">Cover Asset</label>
                                <div class="d-flex align-items-center gap-2">
                                    <img id="lmsCourseCoverPreview" src="${escapeHtml(safeImage(editorDraft.coverImage))}" alt="Cover preview" class="rounded-3 object-fit-cover border flex-shrink-0" width="54" height="38">
                                    <select id="lmsCourseCoverPreset" class="form-select form-select-sm" aria-label="Preset course cover">
                                        ${CMS_COURSE_COVER_OPTIONS.map((opt) => `<option value="${escapeHtml(opt.path)}" ${editorDraft.coverImage === opt.path ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`).join('')}
                                    </select>
                                </div>
                                <input type="text" id="lmsCourseCover" class="form-control form-control-sm mt-2" value="${escapeHtml(editorDraft.coverImage)}" aria-label="Cover asset path">
                            </div>
                            <div class="col-12">
                                <label for="lmsCourseDesc" class="form-label fs-12 fw-semibold">Course Description</label>
                                <textarea id="lmsCourseDesc" class="form-control" rows="2">${escapeHtml(editorDraft.description)}</textarea>
                            </div>
                            <div class="col-md-6">
                                <label for="lmsCourseStatus" class="form-label fs-12 fw-semibold">Publication status</label>
                                <select id="lmsCourseStatus" class="form-select">
                                    ${[['draft', 'Draft'], ['published', 'Published'], ['archived', 'Archived']].map(([value, label]) => `<option value="${value}" ${editorDraft.status === value ? 'selected' : ''}>${label}</option>`).join('')}
                                </select>
                            </div>
                            <div class="col-12 d-flex flex-wrap align-items-center justify-content-between gap-2 pt-3 border-top">
                                <div><h3 class="h6 fw-bold mb-1">Course curriculum</h3><p class="small text-muted mb-0">Organize modules and video, reading, or quiz lessons.</p></div>
                                <button type="button" class="btn btn-outline-primary btn-sm rounded-pill" id="lmsAddModule"><i class="bi bi-plus-lg me-1"></i>Add module</button>
                            </div>
                            <div class="col-12" id="lmsModulesEditor">${editorModules.map((module, moduleIndex) => `<section class="border rounded-4 p-3 p-lg-4 mb-3" data-module-card="${escapeHtml(module.id)}"><div class="d-flex align-items-end gap-2 mb-3"><div class="flex-grow-1"><label class="form-label fs-12 fw-semibold" for="module-title-${escapeHtml(module.id)}">Module ${moduleIndex + 1} title</label><input id="module-title-${escapeHtml(module.id)}" class="form-control" data-module-title="${escapeHtml(module.id)}" value="${escapeHtml(module.title)}" maxlength="120" required></div><button type="button" class="btn btn-outline-danger btn-sm rounded-pill" data-remove-module="${escapeHtml(module.id)}" aria-label="Remove module ${moduleIndex + 1}"><i class="bi bi-trash"></i></button></div><div class="d-grid gap-2">${(module.lessons || []).map((lesson, lessonIndex) => `<div class="row g-2 align-items-end border-top pt-3" data-lesson-card="${escapeHtml(lesson.id)}"><div class="col-lg-4"><label class="form-label extra-small" for="lesson-title-${escapeHtml(lesson.id)}">Lesson ${lessonIndex + 1} title</label><input id="lesson-title-${escapeHtml(lesson.id)}" class="form-control form-control-sm" data-lesson-title="${escapeHtml(module.id)}|${escapeHtml(lesson.id)}" value="${escapeHtml(lesson.title)}" maxlength="120" required></div><div class="col-sm-4 col-lg-2"><label class="form-label extra-small" for="lesson-type-${escapeHtml(lesson.id)}">Type</label><select id="lesson-type-${escapeHtml(lesson.id)}" class="form-select form-select-sm" data-lesson-type="${escapeHtml(module.id)}|${escapeHtml(lesson.id)}">${[['video', 'Video'], ['reading', 'Reading'], ['quiz', 'Quiz']].map(([value, label]) => `<option value="${value}" ${(lesson.type || 'video') === value ? 'selected' : ''}>${label}</option>`).join('')}</select></div><div class="col-sm-4 col-lg-2"><label class="form-label extra-small" for="lesson-duration-${escapeHtml(lesson.id)}">Minutes</label><input id="lesson-duration-${escapeHtml(lesson.id)}" class="form-control form-control-sm" type="number" min="1" max="600" data-lesson-duration="${escapeHtml(module.id)}|${escapeHtml(lesson.id)}" value="${Number(lesson.durationMins) || 10}"></div><div class="col-sm-4 col-lg-3"><label class="form-label extra-small" for="lesson-summary-${escapeHtml(lesson.id)}">Summary</label><input id="lesson-summary-${escapeHtml(lesson.id)}" class="form-control form-control-sm" data-lesson-summary="${escapeHtml(module.id)}|${escapeHtml(lesson.id)}" value="${escapeHtml(lesson.summary || '')}" maxlength="500"></div><div class="col-lg-1 text-end"><button type="button" class="btn btn-outline-danger btn-sm rounded-pill" data-remove-lesson="${escapeHtml(module.id)}|${escapeHtml(lesson.id)}" aria-label="Remove ${escapeHtml(lesson.title)}"><i class="bi bi-x-lg"></i></button></div></div>`).join('') || '<p class="small text-muted mb-2">No lessons in this module yet.</p>'}</div><button type="button" class="btn btn-link btn-sm text-decoration-none px-0 mt-2" data-add-lesson="${escapeHtml(module.id)}"><i class="bi bi-plus-lg me-1"></i>Add lesson</button></section>`).join('')}</div>
                            <div class="col-12 pt-3 border-top"><div class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3"><div><h3 class="h6 fw-bold mb-1">Course assessment</h3><p class="small text-muted mb-0">Add knowledge checks and set the passing score.</p></div><button type="button" class="btn btn-outline-primary btn-sm rounded-pill" id="lmsAddQuestion"><i class="bi bi-plus-lg me-1"></i>Add question</button></div><div class="row g-3 mb-3"><div class="col-sm-4 col-lg-3"><label class="form-label extra-small" for="lmsPassingScore">Passing score (%)</label><input class="form-control form-control-sm" id="lmsPassingScore" type="number" min="1" max="100" value="${Number(editorDraft.passingScore) || 70}"></div></div><div id="lmsQuestionsEditor" class="row g-3">${editorQuestions.map((question, index) => `<div class="col-12" data-question-card="${escapeHtml(question.id)}"><section class="border rounded-4 p-3"><div class="d-flex gap-2 align-items-start"><div class="flex-grow-1"><label class="form-label extra-small" for="question-prompt-${escapeHtml(question.id)}">Question ${index + 1}</label><textarea id="question-prompt-${escapeHtml(question.id)}" class="form-control form-control-sm" rows="2" data-question-prompt="${escapeHtml(question.id)}" maxlength="500" required>${escapeHtml(question.prompt)}</textarea></div><button type="button" class="btn btn-outline-danger btn-sm rounded-pill mt-4" data-remove-question="${escapeHtml(question.id)}" aria-label="Remove question ${index + 1}"><i class="bi bi-trash"></i></button></div><div class="row g-2 mt-1"><div class="col-lg-8"><label class="form-label extra-small" for="question-options-${escapeHtml(question.id)}">Answer options (one per line)</label><textarea id="question-options-${escapeHtml(question.id)}" class="form-control form-control-sm" rows="3" data-question-options="${escapeHtml(question.id)}" required>${escapeHtml((question.options || []).join('\n'))}</textarea></div><div class="col-lg-4"><label class="form-label extra-small" for="question-answer-${escapeHtml(question.id)}">Correct answer</label><select id="question-answer-${escapeHtml(question.id)}" class="form-select form-select-sm" data-question-answer="${escapeHtml(question.id)}">${(question.options || []).map((option, optionIndex) => `<option value="${optionIndex}" ${Number(question.correctIndex) === optionIndex ? 'selected' : ''}>${String.fromCharCode(65 + optionIndex)} · ${escapeHtml(option.slice(0, 38))}</option>`).join('')}</select></div></div></section></div>`).join('') || '<div class="col-12"><p class="small text-muted">No assessment questions. Add questions if learners need a graded check.</p></div>'}</div></div>
                            <div class="col-12 d-flex gap-2">
                                <button type="submit" class="btn btn-primary rounded-pill px-4" id="lmsSaveCourseBtn">
                                    <i class="bi bi-check2-circle me-1"></i>${editingCourse ? 'Update Course' : 'Publish Course'}
                                </button>
                                ${editingCourse ? `<button type="button" class="btn btn-outline-secondary rounded-pill px-3" id="lmsNewCourseModeBtn">New Course Instead</button>` : ''}
                            </div>
                        </form>
                    </div>
                </div>
            </div>

            <div id="lmsStudioInstructors" class="${activeTab === 'instructors' ? '' : 'd-none'}"></div>
        `;

        initRoundedSelects(root);
        if (activeTab === 'analytics') {
            mountAnalyticsCharts(state);
        } else {
            destroyCharts();
        }
        if (activeTab === 'instructors') {
            const instPanel = root.querySelector('#lmsStudioInstructors');
            mountInstructorCrudPanel(instPanel, {
                showHeader: false,
                onAfterChange: () => {
                    const countBtn = root.querySelector('[data-lms-studio-tab="instructors"]');
                    if (countBtn) {
                        const latestCount = (loadCmsState().instructors || []).length;
                        countBtn.innerHTML = `<i class="bi bi-person-badge me-1"></i>Instructors (${latestCount})`;
                    }
                },
            });
        }

        const bindDraftInput = (selector, key, eventName = 'input') => {
            root.querySelector(selector)?.addEventListener(eventName, (e) => {
                if (editorDraft) editorDraft[key] = e.target.value;
            });
        };
        bindDraftInput('#lmsCourseTitle', 'title');
        bindDraftInput('#lmsCourseCategory', 'category');
        bindDraftInput('#lmsCourseLevel', 'level', 'change');
        bindDraftInput('#lmsCourseInstructor', 'instructorId', 'change');
        bindDraftInput('#lmsCourseDesc', 'description');
        bindDraftInput('#lmsCourseStatus', 'status', 'change');
        bindDraftInput('#lmsPassingScore', 'passingScore');
        root.querySelector('#lmsCourseCoverPreset')?.addEventListener('change', (e) => {
            const path = e.target.value;
            if (editorDraft) editorDraft.coverImage = path;
            const pathInput = root.querySelector('#lmsCourseCover');
            const previewImg = root.querySelector('#lmsCourseCoverPreview');
            if (pathInput) pathInput.value = path;
            if (previewImg) previewImg.src = safeImage(path);
        });
        root.querySelector('#lmsCourseCover')?.addEventListener('input', (e) => {
            const path = e.target.value;
            if (editorDraft) editorDraft.coverImage = path;
            const previewImg = root.querySelector('#lmsCourseCoverPreview');
            if (previewImg) previewImg.src = safeImage(path);
        });

        root.querySelectorAll('[data-lms-studio-tab]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeTab = btn.getAttribute('data-lms-studio-tab') || 'analytics';
                render();
            });
        });

        root.querySelectorAll('[data-dl-cert]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = btn.getAttribute('data-dl-cert');
                const fresh = loadCmsState();
                const c = fresh.courses.find((x) => x.id === cid);
                if (!c) return;
                const inst = instructorsMap.get(c.instructorId);
                const issuedEnr = (fresh.enrollments || []).find((r) => r.courseId === cid && r.certificateId);
                const certId = c.certificateId || issuedEnr?.certificateId || `CERT-${c.id}`;
                downloadSvgCertificate(c, inst, issuedEnr?.name || '', certId, issuedEnr?.score);
                NotificationService.toast(`Downloaded certificate ${certId}.`, 'success');
            });
        });

        root.querySelectorAll('[data-edit-course]').forEach((btn) => {
            btn.addEventListener('click', () => {
                editingCourseId = btn.getAttribute('data-edit-course') || '';
                activeTab = 'builder';
                render();
            });
        });

        root.querySelectorAll('[data-delete-course]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const course = courses.find((item) => item.id === btn.dataset.deleteCourse);
                const result = await NotificationService.confirm('Delete this course?', `“${course?.title || 'Course'}” and its enrollment records will be removed.`);
                if (!result?.isConfirmed) return;
                try {
                    deleteCourse(btn.dataset.deleteCourse);
                    if (editingCourseId === btn.dataset.deleteCourse) editingCourseId = '';
                    NotificationService.toast('Course and related enrollments deleted.', 'success');
                    render();
                } catch (error) {
                    NotificationService.toast(error.message || 'Course could not be deleted.', 'error');
                }
            });
        });

        root.querySelector('#lmsNewCourseModeBtn')?.addEventListener('click', () => {
            editingCourseId = '';
            draftCourseKey = null;
            render();
        });

        root.querySelector('#lmsAddModule')?.addEventListener('click', () => {
            editorModules.push({ id: `mod-${Date.now()}-${editorModules.length}`, title: `Module ${editorModules.length + 1}`, lessons: [] });
            render();
        });
        root.querySelectorAll('[data-remove-module]').forEach((btn) => btn.addEventListener('click', () => {
            if (editorModules.length <= 1) return;
            editorModules = editorModules.filter((module) => module.id !== btn.dataset.removeModule);
            render();
        }));
        root.querySelectorAll('[data-module-title]').forEach((input) => input.addEventListener('input', () => {
            const module = editorModules.find((item) => item.id === input.dataset.moduleTitle);
            if (module) module.title = input.value;
        }));
        root.querySelectorAll('[data-add-lesson]').forEach((btn) => btn.addEventListener('click', () => {
            const module = editorModules.find((item) => item.id === btn.dataset.addLesson);
            if (!module) return;
            module.lessons.push({ id: `les-${Date.now()}-${module.lessons.length}`, title: '', durationMins: 10, type: 'video', summary: '' });
            render();
        }));
        root.querySelectorAll('[data-remove-lesson]').forEach((btn) => btn.addEventListener('click', () => {
            const [moduleId, lessonId] = btn.dataset.removeLesson.split('|');
            const module = editorModules.find((item) => item.id === moduleId);
            if (!module || module.lessons.length <= 1) return;
            module.lessons = module.lessons.filter((lesson) => lesson.id !== lessonId);
            render();
        }));
        root.querySelectorAll('[data-lesson-title], [data-lesson-type], [data-lesson-duration], [data-lesson-summary]').forEach((input) => {
            input.addEventListener(input.tagName === 'SELECT' ? 'change' : 'input', () => {
                const [moduleId, lessonId] = input.dataset[input.hasAttribute('data-lesson-title') ? 'lessonTitle' : input.hasAttribute('data-lesson-type') ? 'lessonType' : input.hasAttribute('data-lesson-duration') ? 'lessonDuration' : 'lessonSummary'].split('|');
                const lesson = editorModules.find((module) => module.id === moduleId)?.lessons.find((item) => item.id === lessonId);
                if (!lesson) return;
                if (input.hasAttribute('data-lesson-title')) lesson.title = input.value;
                else if (input.hasAttribute('data-lesson-type')) lesson.type = input.value;
                else if (input.hasAttribute('data-lesson-duration')) lesson.durationMins = input.value;
                else lesson.summary = input.value;
            });
        });
        root.querySelector('#lmsAddQuestion')?.addEventListener('click', () => {
            editorQuestions.push({ id: `q-${Date.now()}-${editorQuestions.length}`, prompt: '', options: ['Option A', 'Option B'], correctIndex: 0 });
            render();
        });
        root.querySelectorAll('[data-remove-question]').forEach((btn) => btn.addEventListener('click', () => {
            editorQuestions = editorQuestions.filter((question) => question.id !== btn.dataset.removeQuestion);
            render();
        }));
        root.querySelectorAll('[data-question-prompt], [data-question-options], [data-question-answer]').forEach((input) => {
            input.addEventListener(input.tagName === 'SELECT' ? 'change' : 'input', () => {
                const question = editorQuestions.find((item) => item.id === input.dataset.questionPrompt || item.id === input.dataset.questionOptions || item.id === input.dataset.questionAnswer);
                if (!question) return;
                if (input.hasAttribute('data-question-prompt')) question.prompt = input.value;
                else if (input.hasAttribute('data-question-answer')) question.correctIndex = Number(input.value);
                else {
                    question.options = input.value.split(/\r?\n/).map((option) => option.trim()).filter(Boolean).slice(0, 6);
                    const answerSelect = root.querySelector(`[data-question-answer="${CSS.escape(question.id)}"]`);
                    const previousAnswer = Number(question.correctIndex);
                    if (answerSelect) {
                        answerSelect.innerHTML = question.options.map((option, index) => `<option value="${index}" ${index === previousAnswer ? 'selected' : ''}>${String.fromCharCode(65 + index)} · ${escapeHtml(option.slice(0, 38))}</option>`).join('');
                        question.correctIndex = Math.min(previousAnswer, Math.max(question.options.length - 1, 0));
                    }
                }
            });
        });

        root.querySelector('#lmsCourseBuilderForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            try {
                const saved = upsertCourse({
                    id: editingCourseId || undefined,
                    title: root.querySelector('#lmsCourseTitle')?.value,
                    category: root.querySelector('#lmsCourseCategory')?.value,
                    level: root.querySelector('#lmsCourseLevel')?.value,
                    instructorId: root.querySelector('#lmsCourseInstructor')?.value,
                    coverImage: root.querySelector('#lmsCourseCover')?.value,
                    description: root.querySelector('#lmsCourseDesc')?.value,
                    status: root.querySelector('#lmsCourseStatus')?.value,
                    modules: editorModules,
                    assessment: {
                        passingScore: root.querySelector('#lmsPassingScore')?.value,
                        questions: editorQuestions,
                    },
                });
                editingCourseId = saved.id;
                NotificationService.toast(`Course "${saved.title}" saved.`, 'success');
                draftCourseKey = null;
                activeTab = 'analytics';
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Course save failed.', 'error');
            }
        });
    };

    render();
    window.addEventListener('xivig:theme-change', () => {
        if (activeTab === 'analytics') {
            mountAnalyticsCharts(loadCmsState());
        }
    });
    window.addEventListener('xivig:cms-change', () => {
        if (activeTab === 'instructors') return;
        const focusedInsideBuilder = root.querySelector('#lmsCourseBuilderForm')?.contains(document.activeElement);
        if (!focusedInsideBuilder) render();
    });
}
