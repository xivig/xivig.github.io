/**
 * XIVIG Learning Management UI (Course Dashboard, Interactive Lesson Player, Course Studio & Analytics)
 */

import Chart from 'chart.js/auto';
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset, CMS_AVATAR_OPTIONS } from '../core/cms-assets.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import {
    renderSafeMarkdown,
    loadCmsState,
    getCourseProgress,
    toggleCourseEnrollment,
    toggleLessonCompletion,
    submitCourseAssessment,
    upsertCourse,
    upsertInstructor,
} from '../core/cms-store.js';

const INSTRUCTOR_AVATARS = CMS_AVATAR_OPTIONS;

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

function buildCertificateSvg(course, instructor) {
    const certId = course.certificateId || `CERT-XIV-${new Date().getFullYear()}`;
    const issuedOn = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    return `
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560" viewBox="0 0 900 560">
  <rect width="900" height="560" rx="24" fill="#0F172A"/>
  <rect x="20" y="20" width="860" height="520" rx="18" fill="#182235" stroke="#4059E8" stroke-width="3"/>
  <rect x="34" y="34" width="832" height="492" rx="12" fill="none" stroke="#94A3B8" stroke-opacity="0.35" stroke-dasharray="6 6"/>
  <text x="450" y="105" text-anchor="middle" fill="#60A5FA" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="4">XIVIG ENTERPRISE ACADEMY</text>
  <text x="450" y="160" text-anchor="middle" fill="#F8FAFC" font-family="Inter, Arial, sans-serif" font-size="38" font-weight="700">Certificate of Mastery</text>
  <text x="450" y="215" text-anchor="middle" fill="#CBD5E1" font-family="Inter, Arial, sans-serif" font-size="16">This certifies successful completion of</text>
  <text x="450" y="270" text-anchor="middle" fill="#FFFFFF" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="700">${escapeHtml(course.title.slice(0, 48))}</text>
  <text x="450" y="320" text-anchor="middle" fill="#94A3B8" font-family="Inter, Arial, sans-serif" font-size="16">Discipline: ${escapeHtml(course.category)}  |  Level: ${escapeHtml(course.level || 'Intermediate')}</text>
  <text x="450" y="365" text-anchor="middle" fill="#34D399" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700">Assessment Score: ${course.assessment?.lastScore ?? 100}%</text>
  <line x1="140" y1="435" x2="360" y2="435" stroke="#475569" stroke-width="1.5"/>
  <text x="250" y="460" text-anchor="middle" fill="#F1F5F9" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="600">${escapeHtml(instructor?.name || 'XIVIG Faculty')}</text>
  <text x="250" y="482" text-anchor="middle" fill="#94A3B8" font-family="Inter, Arial, sans-serif" font-size="12">Lead Instructor</text>
  <line x1="540" y1="435" x2="760" y2="435" stroke="#475569" stroke-width="1.5"/>
  <text x="650" y="460" text-anchor="middle" fill="#F1F5F9" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="600">${escapeHtml(issuedOn)}</text>
  <text x="650" y="482" text-anchor="middle" fill="#94A3B8" font-family="Inter, Arial, sans-serif" font-size="12">Credential ID: ${escapeHtml(certId)}</text>
</svg>`.trim();
}

function downloadSvgCertificate(course, instructor) {
    const svg = buildCertificateSvg(course, instructor);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(course.certificateId || course.id || 'certificate').replace(/[^a-z0-9-_]/gi, '_')}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

/* ============================================================================
 * 1. COURSE DASHBOARD (#courseDashboardRoot)
 * ========================================================================== */
export function initCourseDashboardPage() {
    const root = document.getElementById('courseDashboardRoot');
    if (!root) return;

    let activeCategory = 'all';
    let enrollmentFilter = 'all';
    let searchQuery = '';

    const render = () => {
        const state = loadCmsState();
        const courses = state.courses || [];
        const instructorsMap = new Map((state.instructors || []).map((i) => [i.id, i]));
        const categories = ['all', ...Array.from(new Set(courses.map((c) => c.category).filter(Boolean)))];

        const enrolledCourses = courses.filter((c) => c.enrolled);
        const earnedCerts = courses.filter((c) => Boolean(c.certificateId));
        const completedMins = courses.reduce((sum, c) => {
            const done = new Set(c.completedLessonIds || []);
            (c.modules || []).forEach((m) => (m.lessons || []).forEach((l) => {
                if (done.has(l.id)) sum += Number(l.durationMins || 10);
            }));
            return sum;
        }, 0);
        const scored = courses.map((c) => c.assessment?.lastScore).filter((s) => typeof s === 'number');
        const avgScore = scored.length ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : 0;

        const q = searchQuery.trim().toLowerCase();
        const filtered = courses.filter((c) => {
            if (activeCategory !== 'all' && c.category !== activeCategory) return false;
            if (enrollmentFilter === 'enrolled' && !c.enrolled) return false;
            if (enrollmentFilter === 'available' && c.enrolled) return false;
            if (q) {
                const instName = instructorsMap.get(c.instructorId)?.name || '';
                const hay = [c.title, c.category, c.level, c.description, instName].join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        root.innerHTML = `
            <div class="card border rounded-4 mb-4 overflow-hidden shadow-2xs" style="background: var(--bg-subtle);">
                <div class="card-body p-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
                    <div>
                        <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1 mb-2">XIVIG Academy</span>
                        <h2 class="h4 fw-bold text-main mb-1">Enterprise Learning &amp; Certification Hub</h2>
                        <p class="text-muted fs-14 mb-0">Track curriculum mastery, complete graded assessments, and download verifiable certificates.</p>
                    </div>
                    <div class="d-flex gap-2 flex-wrap">
                        <a href="course-interface.html" class="btn btn-outline-primary btn-sm rounded-pill px-3">
                            <i class="bi bi-play-circle me-1"></i>Resume Player
                        </a>
                        <a href="course-studio.html" class="btn btn-primary btn-sm rounded-pill px-3">
                            <i class="bi bi-easel2 me-1"></i>Course Studio &amp; Analytics
                        </a>
                    </div>
                </div>
            </div>

            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100">
                        <div class="card-body d-flex align-items-center justify-content-between">
                            <div>
                                <div class="fs-12 text-muted fw-medium">Enrolled Courses</div>
                                <div class="fs-22 fw-bold text-main mt-1" id="lmsKpiEnrolled">${enrolledCourses.length} <span class="fs-12 fw-normal text-muted">/ ${courses.length}</span></div>
                            </div>
                            <span class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;">
                                <i class="bi bi-mortarboard fs-18"></i>
                            </span>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100">
                        <div class="card-body d-flex align-items-center justify-content-between">
                            <div>
                                <div class="fs-12 text-muted fw-medium">Learning Hours</div>
                                <div class="fs-22 fw-bold text-main mt-1">${(completedMins / 60).toFixed(1)}h</div>
                            </div>
                            <span class="rounded-circle bg-info-subtle text-info d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;">
                                <i class="bi bi-clock-history fs-18"></i>
                            </span>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100">
                        <div class="card-body d-flex align-items-center justify-content-between">
                            <div>
                                <div class="fs-12 text-muted fw-medium">Certificates Earned</div>
                                <div class="fs-22 fw-bold text-main mt-1" id="lmsKpiCerts">${earnedCerts.length}</div>
                            </div>
                            <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;">
                                <i class="bi bi-award-fill fs-18"></i>
                            </span>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border rounded-4 h-100">
                        <div class="card-body d-flex align-items-center justify-content-between">
                            <div>
                                <div class="fs-12 text-muted fw-medium">Avg Assessment</div>
                                <div class="fs-22 fw-bold text-main mt-1">${avgScore ? `${avgScore}%` : 'Pending'}</div>
                            </div>
                            <span class="rounded-circle bg-warning-subtle text-warning d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;">
                                <i class="bi bi-check2-square fs-18"></i>
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div class="card border rounded-4 mb-4">
                <div class="card-body p-3">
                    <div class="row g-2 align-items-center">
                        <div class="col-lg-6">
                            <div class="d-flex flex-wrap gap-1" role="group" aria-label="Course discipline filter">
                                ${categories.map((cat) => `
                                    <button type="button" class="btn btn-sm rounded-pill px-3 ${activeCategory === cat ? 'btn-primary' : 'btn-outline-secondary'}" data-lms-cat="${escapeHtml(cat)}">
                                        ${cat === 'all' ? 'All Disciplines' : escapeHtml(cat)}
                                    </button>
                                `).join('')}
                            </div>
                        </div>
                        <div class="col-6 col-lg-2">
                            <select id="lmsEnrollmentFilter" class="form-select form-select-sm" aria-label="Filter by enrollment">
                                <option value="all" ${enrollmentFilter === 'all' ? 'selected' : ''}>All Courses</option>
                                <option value="enrolled" ${enrollmentFilter === 'enrolled' ? 'selected' : ''}>My Enrolled</option>
                                <option value="available" ${enrollmentFilter === 'available' ? 'selected' : ''}>Catalog Available</option>
                            </select>
                        </div>
                        <div class="col-6 col-lg-4">
                            <div class="input-group input-group-sm">
                                <span class="input-group-text"><i class="bi bi-search"></i></span>
                                <input type="search" id="lmsSearchInput" class="form-control" placeholder="Search course or instructor..." value="${escapeHtml(searchQuery)}" aria-label="Search courses">
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="row g-4" id="lmsCoursesGrid">
                ${filtered.length === 0 ? `
                    <div class="col-12">
                        <div class="card border rounded-4 p-5 text-center">
                            <h3 class="h5 fw-bold text-main">No matching courses</h3>
                            <p class="text-muted fs-14 mb-3">Reset your filters or build a new course in Course Studio.</p>
                            <div><button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="lmsResetFiltersBtn">Reset Filters</button></div>
                        </div>
                    </div>
                ` : filtered.map((course) => {
                    const inst = instructorsMap.get(course.instructorId);
                    const prog = getCourseProgress(course);
                    return `
                    <div class="col-md-6 col-xl-4">
                        <div class="card border rounded-4 h-100 d-flex flex-column overflow-hidden shadow-2xs">
                            <div class="position-relative" style="height: 185px;">
                                <img src="${escapeHtml(safeImage(course.coverImage))}" alt="${escapeHtml(course.title)}" class="w-100 h-100 object-fit-cover">
                                <span class="position-absolute top-0 start-0 m-2 badge bg-dark bg-opacity-75 text-white rounded-pill px-2 py-1 fs-11">${escapeHtml(course.category)}</span>
                                <span class="position-absolute top-0 end-0 m-2 badge ${course.enrolled ? 'bg-success' : 'bg-secondary'} rounded-pill px-2 py-1 fs-11">
                                    ${course.certificateId ? 'Certified' : (course.enrolled ? 'Enrolled' : 'Open')}
                                </span>
                            </div>
                            <div class="card-body p-3 d-flex flex-column flex-grow-1">
                                <div class="d-flex justify-content-between fs-11 text-muted mb-1">
                                    <span>${escapeHtml(course.level || 'Intermediate')}</span>
                                    <span><i class="bi bi-star-fill text-warning me-1"></i>${course.rating || 4.8} (${Number(course.enrolledStudents || 0).toLocaleString('en-US')})</span>
                                </div>
                                <h3 class="h6 fw-bold text-main mb-2">${escapeHtml(course.title)}</h3>
                                <p class="text-muted fs-13 mb-3 flex-grow-1">${escapeHtml(course.description)}</p>

                                <div class="mb-3">
                                    <div class="d-flex justify-content-between fs-11 mb-1">
                                        <span class="text-muted">Progress (${prog.completed}/${prog.total} lessons)</span>
                                        <span class="fw-semibold text-main">${prog.percent}%</span>
                                    </div>
                                    <div class="progress rounded-pill" style="height: 7px;">
                                        <div class="progress-bar ${prog.percent === 100 ? 'bg-success' : 'bg-primary'}" style="width: ${prog.percent}%;" role="progressbar" aria-valuenow="${prog.percent}" aria-valuemin="0" aria-valuemax="100"></div>
                                    </div>
                                </div>

                                <div class="d-flex align-items-center justify-content-between pt-2 border-top gap-2">
                                    <div class="d-flex align-items-center gap-2 min-w-0">
                                        <img src="${escapeHtml(safeImage(inst?.avatar, 'images/avatar-01.jpg'))}" alt="${escapeHtml(inst?.name || 'Instructor')}" class="rounded-circle object-fit-cover" width="26" height="26">
                                        <span class="fs-12 fw-medium text-main text-truncate">${escapeHtml(inst?.name || 'XIVIG Faculty')}</span>
                                    </div>
                                    <div class="d-flex align-items-center gap-1 flex-shrink-0">
                                        <button type="button" class="btn ${course.enrolled ? 'btn-outline-secondary' : 'btn-outline-success'} btn-sm rounded-pill px-2 py-1 fs-11" data-lms-enroll="${escapeHtml(course.id)}">
                                            ${course.enrolled ? 'Enrolled' : 'Enroll'}
                                        </button>
                                        <a href="course-interface.html?id=${encodeURIComponent(course.id)}" class="btn btn-primary btn-sm rounded-pill px-2 py-1 fs-11">
                                            ${course.enrolled ? 'Continue' : 'Preview'}
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>`;
                }).join('')}
            </div>
        `;

        initRoundedSelects(root);

        root.querySelectorAll('[data-lms-cat]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeCategory = btn.getAttribute('data-lms-cat') || 'all';
                render();
            });
        });

        root.querySelector('#lmsEnrollmentFilter')?.addEventListener('change', (e) => {
            enrollmentFilter = e.target.value;
            render();
        });

        const sInput = root.querySelector('#lmsSearchInput');
        if (sInput) {
            sInput.addEventListener('input', (e) => {
                searchQuery = e.target.value;
                render();
                const restored = root.querySelector('#lmsSearchInput');
                if (restored) {
                    restored.focus();
                    restored.setSelectionRange(restored.value.length, restored.value.length);
                }
            });
        }

        root.querySelector('#lmsResetFiltersBtn')?.addEventListener('click', () => {
            activeCategory = 'all';
            enrollmentFilter = 'all';
            searchQuery = '';
            render();
        });

        root.querySelectorAll('[data-lms-enroll]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = btn.getAttribute('data-lms-enroll');
                const updated = toggleCourseEnrollment(cid);
                NotificationService.toast(updated.enrolled ? `Enrolled in "${updated.title}".` : `Unenrolled from "${updated.title}".`, 'success');
                render();
            });
        });
    };

    render();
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
        const state = loadCmsState();
        const course = (state.courses || []).find((c) => c.id === activeCourseId) || state.courses[0];
        if (!course) {
            root.innerHTML = `<div class="card border rounded-4 p-5 text-center"><h2 class="h5">No courses configured</h2><a href="course-studio.html" class="btn btn-primary btn-sm rounded-pill mt-2">Create Course</a></div>`;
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
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <a href="course-dashboard.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                        <i class="bi bi-arrow-left me-1"></i>Catalog
                    </a>
                    <select id="lmsCourseSwitcher" class="form-select form-select-sm" style="width: 260px;" aria-label="Switch active course">
                        ${(state.courses || []).map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === course.id ? 'selected' : ''}>${escapeHtml(c.title.slice(0, 42))}</option>`).join('')}
                    </select>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <span class="badge ${prog.percent === 100 ? 'bg-success-subtle text-success' : 'bg-primary-subtle text-primary'} rounded-pill px-3 py-2" id="lmsPlayerProgressBadge">
                        ${prog.completed}/${prog.total} Lessons (${prog.percent}%)
                    </span>
                    ${course.certificateId ? `
                        <button type="button" class="btn btn-success btn-sm rounded-pill px-3" id="viewCertificateBtn">
                            <i class="bi bi-award-fill me-1"></i>Download Certificate
                        </button>
                    ` : ''}
                </div>
            </div>

            <div class="row g-4">
                <div class="col-lg-8">
                    <div class="card border rounded-4 overflow-hidden mb-4">
                        <div class="card-body p-4">
                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                <div>
                                    <div class="fs-12 text-primary fw-semibold">${escapeHtml(activeLesson?.moduleTitle || course.category)}</div>
                                    <h2 class="h4 fw-bold text-main mb-0">${escapeHtml(activeLesson?.title || course.title)}</h2>
                                </div>
                                ${activeLesson ? `
                                    <button type="button" class="btn ${completedSet.has(activeLesson.id) ? 'btn-success' : 'btn-outline-primary'} btn-sm rounded-pill px-3" id="lmsToggleCurrentLessonBtn">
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
                                            Last Attempt: <strong>${course.assessment.lastScore}%</strong> — ${course.assessment.passed ? `Passed! ${course.certificateId ? `Credential ${escapeHtml(course.certificateId)} unlocked.` : 'Complete remaining lessons to unlock certificate.'}` : 'Review modules and retake to reach 70%.'}
                                        </div>
                                    ` : ''}
                                    <form id="lmsAssessmentForm">
                                        ${(course.assessment?.questions || []).map((q, qIdx) => `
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
                                        `).join('')}
                                        <button type="submit" class="btn btn-primary rounded-pill px-4" id="lmsSubmitQuizBtn">
                                            <i class="bi bi-send-check me-1"></i>Grade Assessment
                                        </button>
                                    </form>
                                </div>
                            ` : activeLesson?.type === 'reading' ? `
                                <div class="p-4 rounded-4 border xv-article-prose" style="background: var(--bg-subtle);">
                                    ${renderSafeMarkdown(`### Lesson Reading Brief\n\n${activeLesson.summary || ''}\n\n- Review design system tokens before applying layout overrides.\n- Verify contrast parity across both Porcelain Light and Obsidian Dark palettes.`)}
                                </div>
                            ` : `
                                <div class="rounded-4 overflow-hidden border position-relative mb-3" style="background: #0F172A; min-height: 290px;">
                                    <img src="${escapeHtml(safeImage(course.coverImage))}" alt="${escapeHtml(course.title)}" class="w-100 object-fit-cover opacity-25" style="height: 290px;">
                                    <div class="position-absolute inset-0 d-flex flex-column justify-content-between p-4 text-white" style="top:0;right:0;bottom:0;left:0;">
                                        <div class="d-flex justify-content-between align-items-center">
                                            <span class="badge bg-primary rounded-pill px-3 py-1">Interactive HD Stage</span>
                                            <span class="fs-12 opacity-75">${activeLesson?.durationMins || 15} min module</span>
                                        </div>
                                        <div class="text-center my-auto">
                                            <button type="button" class="btn btn-primary btn-lg rounded-circle shadow" style="width: 64px; height: 64px;" id="lmsVideoToggleBtn" aria-label="Play or pause lesson">
                                                <i class="bi ${isPlayingSim ? 'bi-pause-fill' : 'bi-play-fill'} fs-24"></i>
                                            </button>
                                            <div class="mt-2 fw-semibold fs-15">${escapeHtml(activeLesson?.title || 'Module Video')}</div>
                                            <div class="fs-12 opacity-75">${escapeHtml(activeLesson?.summary || '')}</div>
                                        </div>
                                        <div>
                                            <div class="progress rounded-pill mb-1" style="height: 6px; background: rgba(255,255,255,0.2);">
                                                <div class="progress-bar bg-info" id="lmsVideoScrubBar" style="width: ${simProgressPct}%;"></div>
                                            </div>
                                            <div class="d-flex justify-content-between fs-11 opacity-75">
                                                <span id="lmsVideoStatusText">${isPlayingSim ? 'Playing Interactive Lecture...' : 'Ready to Play'}</span>
                                                <span>${simProgressPct}% buffered</span>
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

                    <div class="card border rounded-4">
                        <div class="card-body p-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
                            <div class="d-flex align-items-center gap-3">
                                <img src="${escapeHtml(safeImage(instructor?.avatar, 'images/avatar-jane.jpg'))}" alt="${escapeHtml(instructor?.name || 'Instructor')}" class="rounded-circle object-fit-cover" width="48" height="48">
                                <div>
                                    <div class="fw-bold text-main fs-15">${escapeHtml(instructor?.name || 'XIVIG Faculty')}</div>
                                    <div class="fs-12 text-muted">${escapeHtml(instructor?.specialty || course.category)}</div>
                                </div>
                            </div>
                            <a href="course-studio.html?id=${encodeURIComponent(course.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Edit Curriculum in Studio</a>
                        </div>
                    </div>
                </div>

                <div class="col-lg-4">
                    <div class="card border rounded-4">
                        <div class="card-body p-4">
                            <div class="d-flex justify-content-between align-items-center mb-3">
                                <h2 class="h6 fw-bold text-main mb-0">Course Curriculum</h2>
                                <span class="fs-12 fw-semibold text-primary">${prog.percent}%</span>
                            </div>
                            <div class="progress rounded-pill mb-4" style="height: 8px;">
                                <div class="progress-bar ${prog.percent === 100 ? 'bg-success' : 'bg-primary'}" style="width: ${prog.percent}%;"></div>
                            </div>

                            <div class="d-flex flex-column gap-3" id="coursePlaylist">
                                ${(course.modules || []).map((mod, mIdx) => `
                                    <div class="border rounded-4 p-3" style="background: var(--bg-subtle);">
                                        <div class="fw-bold fs-13 text-main mb-2">${mIdx + 1}. ${escapeHtml(mod.title)}</div>
                                        <div class="d-flex flex-column gap-2">
                                            ${(mod.lessons || []).map((les) => {
                                                const done = completedSet.has(les.id);
                                                const isCurr = les.id === activeLesson?.id;
                                                const icon = les.type === 'quiz' ? 'bi-patch-question' : (les.type === 'reading' ? 'bi-file-earmark-text' : 'bi-play-circle');
                                                return `
                                                <div class="d-flex align-items-center justify-content-between gap-2 p-2 rounded-3 border ${isCurr ? 'border-primary bg-primary-subtle' : ''}">
                                                    <button type="button" class="btn btn-link text-start p-0 text-decoration-none flex-grow-1 fs-12 fw-medium text-main" data-select-lesson="${escapeHtml(les.id)}">
                                                        <i class="bi ${icon} me-1 text-primary"></i>${escapeHtml(les.title)}
                                                        <span class="d-block fs-11 text-muted">${les.durationMins || 10} min &bull; ${escapeHtml(les.type || 'video')}</span>
                                                    </button>
                                                    <input type="checkbox" class="form-check-input mt-0" data-toggle-lesson="${escapeHtml(les.id)}" ${done ? 'checked' : ''} aria-label="Mark ${escapeHtml(les.title)} complete">
                                                </div>`;
                                            }).join('')}
                                        </div>
                                    </div>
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
            render();
        });

        root.querySelectorAll('[data-select-lesson]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeLessonId = btn.getAttribute('data-select-lesson') || '';
                render();
            });
        });

        root.querySelectorAll('[data-toggle-lesson]').forEach((chk) => {
            chk.addEventListener('change', () => {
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
            isPlayingSim = !isPlayingSim;
            const statusEl = root.querySelector('#lmsVideoStatusText');
            const iconBtn = root.querySelector('#lmsVideoToggleBtn i');
            const bar = root.querySelector('#lmsVideoScrubBar');
            if (statusEl) statusEl.textContent = isPlayingSim ? 'Playing Interactive Lecture...' : 'Paused';
            if (iconBtn) iconBtn.className = `bi ${isPlayingSim ? 'bi-pause-fill' : 'bi-play-fill'} fs-24`;
            if (isPlayingSim) {
                simInterval = setInterval(() => {
                    simProgressPct = simProgressPct >= 100 ? 10 : simProgressPct + 5;
                    if (bar) bar.style.width = `${simProgressPct}%`;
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
    let activeTab = params.get('tab') || 'analytics';
    let editingCourseId = params.get('id') || '';
    let chartInstances = [];

    const destroyCharts = () => {
        chartInstances.forEach((c) => c?.destroy());
        chartInstances = [];
    };

    const mountAnalyticsCharts = (state) => {
        destroyCharts();
        const pal = getThemePalette();
        const courses = state.courses || [];

        const enrollCanvas = root.querySelector('#lmsEnrollmentChart');
        if (enrollCanvas) {
            const inst1 = new Chart(enrollCanvas, {
                type: 'bar',
                data: {
                    labels: courses.map((c) => c.title.slice(0, 22)),
                    datasets: [
                        {
                            label: 'Completion %',
                            data: courses.map((c) => getCourseProgress(c).percent),
                            backgroundColor: pal.brand,
                            borderRadius: 8,
                        },
                        {
                            label: 'Assessment Score %',
                            data: courses.map((c) => Number(c.assessment?.lastScore ?? 0)),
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
            courses.forEach((c) => {
                counts[c.category] = (counts[c.category] || 0) + Number(c.enrolledStudents || 1);
            });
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
        const instructors = state.instructors || [];
        const instructorsMap = new Map(instructors.map((i) => [i.id, i]));
        const editingCourse = editingCourseId ? courses.find((c) => c.id === editingCourseId) : null;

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
                <a href="course-dashboard.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Back to Catalog</a>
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
                                        <th>Progress</th>
                                        <th>Quiz Score</th>
                                        <th>Certificate</th>
                                        <th class="text-end">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${courses.map((c) => {
                                        const inst = instructorsMap.get(c.instructorId);
                                        const prog = getCourseProgress(c);
                                        return `
                                        <tr>
                                            <td class="fw-semibold text-main">${escapeHtml(c.title)}</td>
                                            <td class="text-muted fs-13">${escapeHtml(inst?.name || 'Faculty')}</td>
                                            <td><span class="badge ${c.enrolled ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-muted'} rounded-pill">${c.enrolled ? 'Active' : 'Open'}</span></td>
                                            <td class="fs-13">${prog.percent}% (${prog.completed}/${prog.total})</td>
                                            <td class="fs-13">${c.assessment?.lastScore !== null && c.assessment?.lastScore !== undefined ? `${c.assessment.lastScore}%` : '—'}</td>
                                            <td>${c.certificateId ? `<button type="button" class="btn btn-outline-success btn-sm rounded-pill px-2 py-1 fs-11" data-dl-cert="${escapeHtml(c.id)}"><i class="bi bi-award me-1"></i>${escapeHtml(c.certificateId)}</button>` : '<span class="text-muted fs-12">Locked</span>'}</td>
                                            <td class="text-end">
                                                <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11" data-edit-course="${escapeHtml(c.id)}">Edit</button>
                                                <a href="course-interface.html?id=${encodeURIComponent(c.id)}" class="btn btn-primary btn-sm rounded-pill px-2 py-1 fs-11">Launch</a>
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
                                <input type="text" id="lmsCourseTitle" class="form-control" value="${escapeHtml(editingCourse?.title || '')}" placeholder="e.g. Zero-Trust Web Security" required>
                            </div>
                            <div class="col-md-3">
                                <label for="lmsCourseCategory" class="form-label fs-12 fw-semibold">Discipline</label>
                                <input type="text" id="lmsCourseCategory" class="form-control" value="${escapeHtml(editingCourse?.category || 'Engineering')}">
                            </div>
                            <div class="col-md-3">
                                <label for="lmsCourseLevel" class="form-label fs-12 fw-semibold">Difficulty Level</label>
                                <select id="lmsCourseLevel" class="form-select">
                                    ${['Beginner', 'Intermediate', 'Advanced'].map((lvl) => `<option value="${lvl}" ${(editingCourse?.level || 'Intermediate') === lvl ? 'selected' : ''}>${lvl}</option>`).join('')}
                                </select>
                            </div>
                            <div class="col-md-6">
                                <label for="lmsCourseInstructor" class="form-label fs-12 fw-semibold">Lead Instructor</label>
                                <select id="lmsCourseInstructor" class="form-select">
                                    ${instructors.map((i) => `<option value="${escapeHtml(i.id)}" ${editingCourse?.instructorId === i.id ? 'selected' : ''}>${escapeHtml(i.name)} — ${escapeHtml(i.specialty)}</option>`).join('')}
                                </select>
                            </div>
                            <div class="col-md-6">
                                <label for="lmsCourseCover" class="form-label fs-12 fw-semibold">Cover Asset Path</label>
                                <input type="text" id="lmsCourseCover" class="form-control" value="${escapeHtml(editingCourse?.coverImage || 'images/gallery-item-01.jpg')}">
                            </div>
                            <div class="col-12">
                                <label for="lmsCourseDesc" class="form-label fs-12 fw-semibold">Course Description</label>
                                <textarea id="lmsCourseDesc" class="form-control" rows="2">${escapeHtml(editingCourse?.description || '')}</textarea>
                            </div>
                            <div class="col-md-6">
                                <label for="lmsNewModuleTitle" class="form-label fs-12 fw-semibold">Module 1 Title</label>
                                <input type="text" id="lmsNewModuleTitle" class="form-control" value="${escapeHtml(editingCourse?.modules?.[0]?.title || 'Module 1: Architecture Foundations')}">
                            </div>
                            <div class="col-md-6">
                                <label for="lmsNewLessonTitle" class="form-label fs-12 fw-semibold">First Lesson Title</label>
                                <input type="text" id="lmsNewLessonTitle" class="form-control" value="${escapeHtml(editingCourse?.modules?.[0]?.lessons?.[0]?.title || '1.1 Core Concepts & Setup')}">
                            </div>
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

            <div id="lmsStudioInstructors" class="${activeTab === 'instructors' ? '' : 'd-none'}">
                <div class="row g-4">
                    <div class="col-lg-7">
                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Faculty &amp; Instructors</h2>
                                <div class="d-flex flex-column gap-3">
                                    ${instructors.map((inst) => `
                                        <div class="d-flex align-items-center justify-content-between gap-3 p-3 rounded-4 border">
                                            <div class="d-flex align-items-center gap-3">
                                                <img src="${escapeHtml(safeImage(inst.avatar, 'images/avatar-jane.jpg'))}" alt="${escapeHtml(inst.name)}" class="rounded-circle object-fit-cover" width="46" height="46">
                                                <div>
                                                    <div class="fw-bold text-main fs-14">${escapeHtml(inst.name)}</div>
                                                    <div class="fs-12 text-primary fw-medium">${escapeHtml(inst.specialty)}</div>
                                                    <div class="fs-12 text-muted">${inst.rating || 4.9} stars &bull; ${Number(inst.studentsCount || 0).toLocaleString('en-US')} learners</div>
                                                </div>
                                            </div>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-5">
                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Add Instructor</h2>
                                <form id="lmsInstructorForm" novalidate>
                                    <div class="mb-3">
                                        <label for="lmsInstName" class="form-label fs-12 fw-semibold">Instructor Name</label>
                                        <input type="text" id="lmsInstName" class="form-control form-control-sm" required>
                                    </div>
                                    <div class="mb-3">
                                        <label for="lmsInstSpecialty" class="form-label fs-12 fw-semibold">Specialty</label>
                                        <input type="text" id="lmsInstSpecialty" class="form-control form-control-sm" placeholder="e.g. Cloud Security">
                                    </div>
                                    <div class="mb-3">
                                        <label for="lmsInstAvatar" class="form-label fs-12 fw-semibold">Avatar</label>
                                        <select id="lmsInstAvatar" class="form-select form-select-sm">
                                            ${INSTRUCTOR_AVATARS.map((p, idx) => `<option value="${escapeHtml(p)}">Faculty Avatar ${idx + 1}</option>`).join('')}
                                        </select>
                                    </div>
                                    <div class="mb-3">
                                        <label for="lmsInstBio" class="form-label fs-12 fw-semibold">Bio</label>
                                        <textarea id="lmsInstBio" class="form-control fs-13" rows="2"></textarea>
                                    </div>
                                    <button type="submit" class="btn btn-primary btn-sm rounded-pill w-100">Save Instructor</button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        initRoundedSelects(root);
        if (activeTab === 'analytics') {
            mountAnalyticsCharts(state);
        } else {
            destroyCharts();
        }

        root.querySelectorAll('[data-lms-studio-tab]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeTab = btn.getAttribute('data-lms-studio-tab') || 'analytics';
                render();
            });
        });

        root.querySelectorAll('[data-dl-cert]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = btn.getAttribute('data-dl-cert');
                const c = loadCmsState().courses.find((x) => x.id === cid);
                if (!c) return;
                const inst = instructorsMap.get(c.instructorId);
                downloadSvgCertificate(c, inst);
                NotificationService.toast(`Downloaded certificate ${c.certificateId}.`, 'success');
            });
        });

        root.querySelectorAll('[data-edit-course]').forEach((btn) => {
            btn.addEventListener('click', () => {
                editingCourseId = btn.getAttribute('data-edit-course') || '';
                activeTab = 'builder';
                render();
            });
        });

        root.querySelector('#lmsNewCourseModeBtn')?.addEventListener('click', () => {
            editingCourseId = '';
            render();
        });

        root.querySelector('#lmsCourseBuilderForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            try {
                const modTitle = root.querySelector('#lmsNewModuleTitle')?.value?.trim() || 'Module 1: Core Foundations';
                const lesTitle = root.querySelector('#lmsNewLessonTitle')?.value?.trim() || '1.1 Introduction';
                const modules = editingCourse?.modules?.length
                    ? editingCourse.modules.map((m, idx) => (idx === 0
                        ? {
                            ...m,
                            title: modTitle,
                            lessons: (m.lessons || []).map((l, lIdx) => (lIdx === 0 ? { ...l, title: lesTitle } : l)),
                        }
                        : m))
                    : [{
                        id: `mod-${Date.now()}`,
                        title: modTitle,
                        lessons: [
                            { id: `les-${Date.now()}-1`, title: lesTitle, durationMins: 15, type: 'video', summary: 'Core concept walkthrough.' },
                            { id: `les-${Date.now()}-2`, title: '1.2 Final Assessment', durationMins: 10, type: 'quiz', summary: 'Graded verification quiz.' },
                        ],
                    }];

                const saved = upsertCourse({
                    id: editingCourseId || undefined,
                    title: root.querySelector('#lmsCourseTitle')?.value,
                    category: root.querySelector('#lmsCourseCategory')?.value,
                    level: root.querySelector('#lmsCourseLevel')?.value,
                    instructorId: root.querySelector('#lmsCourseInstructor')?.value,
                    coverImage: root.querySelector('#lmsCourseCover')?.value,
                    description: root.querySelector('#lmsCourseDesc')?.value,
                    modules,
                });
                editingCourseId = saved.id;
                NotificationService.toast(`Course "${saved.title}" saved.`, 'success');
                activeTab = 'analytics';
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Course save failed.', 'error');
            }
        });

        root.querySelector('#lmsInstructorForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            try {
                const saved = upsertInstructor({
                    name: root.querySelector('#lmsInstName')?.value,
                    specialty: root.querySelector('#lmsInstSpecialty')?.value,
                    avatar: root.querySelector('#lmsInstAvatar')?.value,
                    bio: root.querySelector('#lmsInstBio')?.value,
                });
                NotificationService.toast(`Instructor "${saved.name}" added.`, 'success');
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Instructor save failed.', 'error');
            }
        });
    };

    render();
    window.addEventListener('xivig:theme-change', () => {
        if (activeTab === 'analytics') {
            mountAnalyticsCharts(loadCmsState());
        }
    });
}
