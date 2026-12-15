import { resolveCmsAsset } from '../core/cms-assets.js';
import { escapeHtml } from '../core/security.js';
import { getCourseProgress, loadCmsState, slugifyText, toggleCourseEnrollment } from '../core/cms-store.js';

const courseSlug = (course) => course.slug || slugifyText(course.title);
const publishedCourses = (state) => (state.courses || []).filter((course) => (course.status || 'published') === 'published');
const instructorMap = (state) => new Map((state.instructors || []).map((instructor) => [instructor.id, instructor]));
const coverUrl = (value) => resolveCmsAsset(value, 'gallery-item-01.jpg');
const portalHref = (path) => {
    const base = (typeof document !== 'undefined' && document.body?.dataset?.portalBase) || '';
    return `${base}${path}`;
};
const homeHref = (path) => {
    const base = (typeof document !== 'undefined' && document.body?.dataset?.homeBase);
    return `${base !== undefined ? base : 'home/'}${path}`;
};

function renderCourseCard(course, instructor) {
    const progress = getCourseProgress(course);
    const lessonCount = progress.total;
    const courseUrl = portalHref(`academy-course.html?slug=${encodeURIComponent(courseSlug(course))}`);
    const resolvedCover = coverUrl(course.coverImage);
    const loadingAttr = resolvedCover.startsWith('data:') ? 'decoding="async"' : 'loading="lazy" decoding="async"';
    return `<article class="academy-course-card"><a class="academy-course-card__cover" href="${courseUrl}" tabindex="-1" aria-hidden="true"><img src="${escapeHtml(resolvedCover)}" alt="" width="640" height="360" ${loadingAttr}></a><div class="academy-course-card__body"><div class="d-flex flex-wrap justify-content-between gap-2"><span class="badge rounded-pill bg-primary-subtle text-primary">${escapeHtml(course.category || 'Learning')}</span><span class="badge rounded-pill bg-secondary-subtle text-secondary">${escapeHtml(course.level || 'All levels')}</span></div><h3 class="academy-course-card__title"><a href="${courseUrl}">${escapeHtml(course.title)}</a></h3><p class="academy-course-card__summary">${escapeHtml(course.description || 'A practical course built for teams shipping modern digital products.')}</p><div class="academy-course-card__meta"><span><i class="bi bi-person me-1"></i>${escapeHtml(instructor?.name || 'XIVIG Faculty')}</span><span><i class="bi bi-play-circle me-1"></i>${lessonCount} lessons</span></div><a class="btn btn-outline-primary rounded-pill px-3 mt-3 align-self-start" href="${courseUrl}">View course <i class="bi bi-arrow-up-right ms-1"></i></a></div></article>`;
}

function scrollToHashIfPresent(allowedHashes = []) {
    if (typeof window === 'undefined' || !window.location.hash) return;
    const id = window.location.hash.slice(1);
    if (!id || (allowedHashes.length > 0 && !allowedHashes.includes(id))) return;
    const target = document.getElementById(id);
    if (!target) return;
    const nav = document.querySelector('.glass-nav');
    const isFixedNav = Boolean(nav && ['fixed', 'sticky'].includes(window.getComputedStyle(nav).position));
    const offset = isFixedNav ? nav.getBoundingClientRect().height + 16 : 20;
    window.requestAnimationFrame(() => {
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
    });
}

export function initAcademyHomeSection() {
    const root = document.getElementById('academyHomeRoot');
    if (!root) return;
    const state = loadCmsState();
    const instructors = instructorMap(state);
    const courses = publishedCourses(state).slice(0, 3);
    root.innerHTML = courses.length
        ? `<div class="row g-4">${courses.map((course) => `<div class="col-md-6 col-xl-4">${renderCourseCard(course, instructors.get(course.instructorId))}</div>`).join('')}</div>`
        : '<div class="academy-empty"><i class="bi bi-journal-bookmark fs-2 d-block mb-2"></i>No courses are published yet.</div>';
    scrollToHashIfPresent(['academy', 'academyHomeRoot']);
}

export function initPublicAcademyCatalog() {
    const root = document.getElementById('publicAcademyRoot');
    if (!root) return;
    const initialCategory = new URLSearchParams(window.location.search).get('category') || 'all';
    let query = '';
    let category = initialCategory;
    let initialScrollDone = false;
    const render = () => {
        const state = loadCmsState();
        const instructors = instructorMap(state);
        const courses = publishedCourses(state).sort((a, b) => String(a.title).localeCompare(String(b.title)));
        const categories = Array.from(new Set(courses.map((course) => course.category).filter(Boolean))).sort();
        if (category !== 'all' && !categories.includes(category)) {
            category = 'all';
        }
        const filtered = courses.filter((course) => {
            if (category !== 'all' && course.category !== category) return false;
            return !query || `${course.title} ${course.description} ${course.category} ${course.level}`.toLowerCase().includes(query.toLowerCase());
        });
        const activeInstructors = (state.instructors || []).filter((i) => (i.status || 'active') === 'active');
        document.title = 'XIVIG Academy — Practical courses for product teams';
        root.innerHTML = `
            <header class="hero-section mt-0 position-relative overflow-hidden">
                <div class="hero-ambient-glow hero-ambient-glow--1"></div>
                <div class="hero-ambient-glow hero-ambient-glow--2"></div>
                <div class="container position-relative z-2">
                    <div class="row align-items-center g-5">
                        <div class="col-lg-7">
                            <div class="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 mb-3">
                                <span class="badge bg-primary rounded-pill px-2 py-0.5 extra-small fw-bold">ACADEMY</span>
                                <span class="text-primary small fw-bold">Learn by Building</span>
                            </div>
                            <h1 class="display-4 fw-black text-dark mb-3 lh-sm">
                                Practical Knowledge for <span class="text-gradient">Work That Matters.</span>
                            </h1>
                            <p class="lead text-secondary mb-4" style="max-width: 620px; line-height: 1.8;">
                                Explore focused courses in design systems, cloud architecture, application security, and frontend engineering. Inspect the syllabus and meet the instructor before you begin.
                            </p>
                            <div class="xv-btn-fit-row">
                                <a href="${homeHref('learning-paths.html')}" class="btn btn-primary rounded-pill px-4 py-2.5 fw-bold shadow-primary">
                                    <i class="bi bi-stars" aria-hidden="true"></i>Browse Learning Paths
                                </a>
                                <a href="${homeHref('instructors.html')}" class="btn btn-outline-primary rounded-pill px-4 py-2.5 fw-bold">
                                    <i class="bi bi-people" aria-hidden="true"></i>Meet the Instructors
                                </a>
                            </div>
                            <div class="hero-metrics" role="region" aria-label="Academy highlights">
                                <div class="hero-metrics__item">
                                    <div class="hero-metrics__head">
                                        <span class="hero-metrics__icon hero-metrics__icon--primary" aria-hidden="true">
                                            <i class="bi bi-collection-play"></i>
                                        </span>
                                        <div class="hero-metrics__value">${courses.length}</div>
                                    </div>
                                    <div class="hero-metrics__copy">
                                        <p class="hero-metrics__label">Published Courses</p>
                                        <p class="hero-metrics__sub">Hands-On Curriculum</p>
                                    </div>
                                </div>
                                <div class="hero-metrics__item">
                                    <div class="hero-metrics__head">
                                        <span class="hero-metrics__icon hero-metrics__icon--cyan" aria-hidden="true">
                                            <i class="bi bi-compass"></i>
                                        </span>
                                        <div class="hero-metrics__value">${categories.length}</div>
                                    </div>
                                    <div class="hero-metrics__copy">
                                        <p class="hero-metrics__label">Disciplines</p>
                                        <p class="hero-metrics__sub">Focused Tracks</p>
                                    </div>
                                </div>
                                <div class="hero-metrics__item">
                                    <div class="hero-metrics__head">
                                        <span class="hero-metrics__icon hero-metrics__icon--emerald" aria-hidden="true">
                                            <i class="bi bi-people-fill"></i>
                                        </span>
                                        <div class="hero-metrics__value">${activeInstructors.length}</div>
                                    </div>
                                    <div class="hero-metrics__copy">
                                        <p class="hero-metrics__label">Faculty Leads</p>
                                        <p class="hero-metrics__sub">Systems Architects</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="col-lg-5">
                            <div class="glass-card p-4 p-md-5 shadow-lg">
                                <span class="extra-small fw-bold text-uppercase tracking-wider text-primary d-block mb-2">Academy Highlights</span>
                                <h2 class="h5 fw-black text-dark mb-3">Included in Every Track</h2>
                                <ul class="list-unstyled d-grid gap-3 small text-secondary mb-0">
                                    <li class="d-flex gap-2"><i class="bi bi-check-circle-fill text-primary mt-0.5" aria-hidden="true"></i><span><strong class="text-dark">Modular video &amp; reading lessons</strong> tuned for real product teams</span></li>
                                    <li class="d-flex gap-2"><i class="bi bi-check-circle-fill text-success mt-0.5" aria-hidden="true"></i><span><strong class="text-dark">Interactive knowledge checks</strong> with verified passing thresholds</span></li>
                                    <li class="d-flex gap-2"><i class="bi bi-check-circle-fill text-info mt-0.5" aria-hidden="true"></i><span><strong class="text-dark">Downloadable SVG certificates</strong> saved right in your workspace</span></li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <section class="py-100 section-theme-light border-top border-bottom border-secondary border-opacity-10">
                <div class="container">
                    <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                        <div>
                            <span class="academy-kicker">COURSE LIBRARY</span>
                            <h2 class="display-6 fw-black text-dark mb-0 mt-1">Explore Courses</h2>
                        </div>
                        <label class="input-group rounded-pill overflow-hidden glass-card" style="max-width:320px">
                            <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-muted" aria-hidden="true"></i></span>
                            <input class="form-control border-start-0 bg-transparent" id="academySearch" type="search" placeholder="Search courses" aria-label="Search courses" value="${escapeHtml(query)}">
                        </label>
                    </div>
                    <div class="d-flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter courses by category">
                        ${['all', ...categories].map((item) => `<button type="button" class="btn btn-sm rounded-pill px-3 fw-semibold ${category === item ? 'btn-primary' : 'btn-outline-secondary'}" data-academy-category="${escapeHtml(item)}">${item === 'all' ? 'All topics' : escapeHtml(item)}</button>`).join('')}
                    </div>
                    <div class="row g-4">
                        ${filtered.map((course) => `<div class="col-md-6 col-xl-4">${renderCourseCard(course, instructors.get(course.instructorId))}</div>`).join('') || `<div class="col-12"><div class="academy-empty glass-card">${courses.length ? 'No courses match your filters.' : 'New courses are being prepared.'}</div></div>`}
                    </div>
                </div>
            </section>

            <section id="instructors" class="py-100">
                <div class="container">
                    <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                        <div>
                            <span class="academy-kicker">LEARN FROM PRACTITIONERS</span>
                            <h2 class="display-6 fw-black text-dark mt-1 mb-0">Meet the instructors</h2>
                        </div>
                        <a href="${homeHref('instructors.html')}" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold">Full faculty directory <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i></a>
                    </div>
                    <div class="row g-4">
                        ${activeInstructors.map((instructor) => `
                        <div class="col-md-6 col-xl-4">
                            <article class="glass-card p-4 h-100 d-flex align-items-center gap-3 hover-up shadow-sm">
                                <img src="${escapeHtml(coverUrl(instructor.avatar))}" alt="${escapeHtml(instructor.name)}" class="rounded-circle border flex-shrink-0" width="56" height="56" style="object-fit: cover;" loading="lazy">
                                <div class="min-w-0">
                                    <h3 class="h6 fw-black text-dark mb-1">${escapeHtml(instructor.name)}</h3>
                                    <p class="small text-primary fw-semibold mb-1">${escapeHtml(instructor.specialty || '')}</p>
                                    <p class="small text-muted mb-0">${escapeHtml(instructor.bio || '')}</p>
                                </div>
                            </article>
                        </div>`).join('') || '<div class="col-12"><div class="academy-empty glass-card">Instructor profiles will appear here.</div></div>'}
                    </div>
                </div>
            </section>`;
        root.querySelector('#academySearch')?.addEventListener('input', (event) => { query = event.target.value; render(); const input = root.querySelector('#academySearch'); input?.focus(); input?.setSelectionRange(query.length, query.length); });
        root.querySelectorAll('[data-academy-category]').forEach((button) => button.addEventListener('click', () => { category = button.dataset.academyCategory; render(); }));
        if (!initialScrollDone) {
            initialScrollDone = true;
            scrollToHashIfPresent(['instructors', 'publicAcademyRoot']);
        }
    };
    render();
}

export function initPublicCourseDetail() {
    const root = document.getElementById('publicCourseDetailRoot');
    if (!root) return;
    const slug = new URLSearchParams(window.location.search).get('slug') || '';
    const state = loadCmsState();
    const course = publishedCourses(state).find((item) => courseSlug(item) === slug);
    if (!course) {
        document.title = 'Course not found — XIVIG Academy';
        root.innerHTML = '<section class="container py-5"><div class="academy-empty glass-card"><span class="academy-kicker">Course unavailable</span><h1 class="h3 fw-black text-dark mt-2">This course is not currently published.</h1><p class="text-secondary mb-3">Browse the Academy catalog to find an available course.</p><a href="academy.html" class="btn btn-primary rounded-pill px-4">Browse courses</a></div></section>';
        return;
    }
    const instructor = instructorMap(state).get(course.instructorId);
    const stats = getCourseProgress(course);
    const description = course.description || 'A practical learning experience from XIVIG Academy.';
    document.title = `${course.title} — XIVIG Academy`;
    const descriptionMeta = document.head.querySelector('meta[name="description"]');
    if (descriptionMeta) descriptionMeta.content = description.slice(0, 240);
    root.innerHTML = `
        <header class="hero-section mt-0 position-relative overflow-hidden">
            <div class="hero-ambient-glow hero-ambient-glow--1"></div>
            <div class="hero-ambient-glow hero-ambient-glow--2"></div>
            <div class="container position-relative z-2">
                <nav class="journal-breadcrumb" aria-label="Breadcrumb">
                    <a href="${homeHref('index.html')}">XIVIG</a>
                    <i class="bi bi-chevron-right" aria-hidden="true"></i>
                    <a href="academy.html">Academy</a>
                    <i class="bi bi-chevron-right" aria-hidden="true"></i>
                    <span>${escapeHtml(course.category || 'Course')}</span>
                </nav>
                <div class="row g-5 align-items-center">
                    <div class="col-lg-7">
                        <div class="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 mb-3">
                            <span class="badge bg-primary rounded-pill px-2 py-0.5 extra-small fw-bold">${escapeHtml(course.level || 'COURSE')}</span>
                            <span class="text-primary small fw-bold">${escapeHtml(course.category || 'Learning Path')}</span>
                        </div>
                        <h1 class="display-5 fw-black text-dark mb-3 lh-sm">${escapeHtml(course.title)}</h1>
                        <p class="lead text-secondary mb-4" style="line-height: 1.75;">${escapeHtml(description)}</p>
                        <div class="d-flex flex-wrap gap-3 small text-muted">
                            <span><i class="bi bi-bar-chart me-1 text-primary" aria-hidden="true"></i>${escapeHtml(course.level || 'All levels')}</span>
                            <span><i class="bi bi-collection me-1 text-primary" aria-hidden="true"></i>${(course.modules || []).length} modules</span>
                            <span><i class="bi bi-play-circle me-1 text-primary" aria-hidden="true"></i>${stats.total} lessons</span>
                        </div>
                    </div>
                    <div class="col-lg-5">
                        <div class="glass-card p-2 shadow-2xl overflow-hidden">
                            <img src="${escapeHtml(coverUrl(course.coverImage))}" alt="${escapeHtml(course.title)}" class="img-fluid rounded-4 w-100" style="aspect-ratio: 16/10; object-fit: cover;">
                        </div>
                    </div>
                </div>
            </div>
        </header>
        <section class="py-100 section-theme-light border-top border-secondary border-opacity-10">
            <div class="container">
                <div class="row g-4 g-xl-5 align-items-start academy-detail">
                    <div class="col-lg-8">
                        <section class="mb-5">
                            <h2 class="h4 fw-black text-dark mb-3">Curriculum</h2>
                            ${(course.modules || []).map((module, index) => `<article class="glass-card p-4 mb-3 shadow-sm"><h3 class="h6 fw-bold text-dark mb-3">${index + 1}. ${escapeHtml(module.title)}</h3>${(module.lessons || []).map((lesson) => `<div class="academy-module__lesson"><span>${escapeHtml(lesson.title)}</span><span class="text-nowrap">${Number(lesson.durationMins) || 10} min · ${escapeHtml(lesson.type || 'lesson')}</span></div>`).join('') || '<p class="small text-muted mb-0">Lessons will be added soon.</p>'}</article>`).join('') || '<div class="academy-empty glass-card">Course curriculum coming soon.</div>'}
                        </section>
                        ${instructor ? `
                        <section class="mb-5">
                            <h2 class="h4 fw-black text-dark mb-3">Your instructor</h2>
                            <article class="glass-card p-4 d-flex align-items-center gap-3 shadow-sm">
                                <img src="${escapeHtml(coverUrl(instructor.avatar))}" alt="${escapeHtml(instructor.name)}" class="rounded-circle border flex-shrink-0" width="56" height="56" style="object-fit: cover;">
                                <div>
                                    <h3 class="h6 fw-bold text-dark mb-1">${escapeHtml(instructor.name)}</h3>
                                    <p class="small text-primary fw-semibold mb-1">${escapeHtml(instructor.specialty || '')}</p>
                                    <p class="small text-muted mb-0">${escapeHtml(instructor.bio || '')}</p>
                                </div>
                            </article>
                        </section>` : ''}
                    </div>
                    <aside class="col-lg-4">
                        <div class="academy-detail__panel glass-card sticky-lg-top shadow-sm" style="top: 6rem">
                            <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                                <span class="badge rounded-pill bg-primary-subtle text-primary">${escapeHtml(course.level || 'All levels')}</span>
                                <span class="small fw-semibold text-success"><i class="bi bi-patch-check me-1" aria-hidden="true"></i>Available</span>
                            </div>
                            <h2 class="h5 fw-bold text-dark">Course overview</h2>
                            <ul class="list-unstyled d-grid gap-3 small text-secondary my-4">
                                <li><i class="bi bi-person me-2 text-primary" aria-hidden="true"></i>${escapeHtml(instructor?.name || 'XIVIG Faculty')}</li>
                                <li><i class="bi bi-collection me-2 text-primary" aria-hidden="true"></i>${(course.modules || []).length} learning modules</li>
                                <li><i class="bi bi-play-circle me-2 text-primary" aria-hidden="true"></i>${stats.total} lessons</li>
                                <li><i class="bi bi-award me-2 text-primary" aria-hidden="true"></i>Knowledge checks and completion certificate</li>
                            </ul>
                            <div class="d-flex justify-content-center"><a href="course-interface.html?id=${encodeURIComponent(course.id)}" class="btn btn-primary rounded-pill xv-btn-fit px-4 py-2 fw-bold">Open learning preview <i class="bi bi-arrow-up-right" aria-hidden="true"></i></a></div>
                            <p class="small text-muted mt-3 mb-0">Your demo progress and certificates stay in this browser.</p>
                        </div>
                    </aside>
                </div>
            </div>
        </section>`;
    const startLink = root.querySelector('.academy-detail__panel a[href^="course-interface.html"]');
    if (startLink) {
        startLink.innerHTML = course.enrolled
            ? 'Continue learning <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i>'
            : 'Enroll and start learning <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i>';
        if (!course.enrolled) {
            startLink.addEventListener('click', (event) => {
                event.preventDefault();
                toggleCourseEnrollment(course.id);
                window.location.assign(`course-interface.html?id=${encodeURIComponent(course.id)}`);
            });
        }
    }
}

export function initLearnerCourseDashboardPage() {
    const root = document.getElementById('courseLearnerDashboardRoot');
    if (!root) return;

    const state = loadCmsState();
    const instructors = instructorMap(state);
    const courses = publishedCourses(state);
    const enrolledCourses = courses.filter((course) => course.enrolled);
    const recommendedCourses = courses.filter((course) => !course.enrolled).slice(0, 3);
    let completedLessons = 0;
    let totalLessons = 0;
    let completedMinutes = 0;

    enrolledCourses.forEach((course) => {
        const progress = getCourseProgress(course);
        const completedIds = new Set(course.completedLessonIds || []);
        completedLessons += progress.completed;
        totalLessons += progress.total;
        (course.modules || []).forEach((module) => (module.lessons || []).forEach((lesson) => {
            if (completedIds.has(lesson.id)) completedMinutes += Number(lesson.durationMins || 10);
        }));
    });

    const overallProgress = totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0;
    const certificates = enrolledCourses.filter((course) => Boolean(course.certificateId));
    const courseCards = enrolledCourses.map((course) => {
        const progress = getCourseProgress(course);
        const instructor = instructors.get(course.instructorId);
        const completedIds = new Set(course.completedLessonIds || []);
        const nextLesson = (course.modules || []).flatMap((module) => module.lessons || []).find((lesson) => !completedIds.has(lesson.id));
        const nextLabel = nextLesson ? nextLesson.title : 'Course completed';
        const stateLabel = progress.percent >= 100 ? 'Complete' : 'In progress';
        return '<article class="learner-course-card">'
            + '<a class="learner-course-card__cover" href="course-interface.html?id=' + encodeURIComponent(course.id) + '" tabindex="-1" aria-hidden="true"><img src="' + escapeHtml(coverUrl(course.coverImage)) + '" alt="" loading="lazy"></a>'
            + '<div class="learner-course-card__body"><div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2"><span class="badge rounded-pill bg-primary-subtle text-primary">' + escapeHtml(course.category || 'Academy') + '</span><span class="small fw-semibold ' + (progress.percent >= 100 ? 'text-success' : 'text-primary') + '">' + stateLabel + '</span></div>'
            + '<h2 class="h5 fw-bold mb-2"><a href="course-interface.html?id=' + encodeURIComponent(course.id) + '">' + escapeHtml(course.title) + '</a></h2>'
            + '<p class="small text-muted mb-3">' + escapeHtml(course.description || 'Continue your practical learning path.') + '</p>'
            + '<div class="learner-course-card__next"><span class="small text-muted">Next lesson</span><strong>' + escapeHtml(nextLabel) + '</strong></div>'
            + '<div class="d-flex justify-content-between small mb-2 mt-3"><span class="text-muted">' + progress.completed + ' of ' + progress.total + ' lessons</span><strong>' + progress.percent + '%</strong></div>'
            + '<div class="progress rounded-pill learner-course-card__progress" role="progressbar" aria-label="' + escapeHtml(course.title) + ' completion" aria-valuenow="' + progress.percent + '" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar ' + (progress.percent >= 100 ? 'bg-success' : 'bg-primary') + '" style="width:' + progress.percent + '%"></div></div>'
            + '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3"><span class="small text-muted"><i class="bi bi-person me-1"></i>' + escapeHtml(instructor?.name || 'XIVIG Faculty') + '</span><a class="btn btn-primary btn-sm rounded-pill px-3" href="course-interface.html?id=' + encodeURIComponent(course.id) + '">' + (progress.percent >= 100 ? 'Review course' : 'Continue learning') + '<i class="bi bi-arrow-right ms-1"></i></a></div></div></article>';
    }).join('');
    const suggestedCards = recommendedCourses.map((course) => renderCourseCard(course, instructors.get(course.instructorId))).join('');
    const certificateItems = certificates.map((course) => '<a class="learner-certificate" href="course-interface.html?id=' + encodeURIComponent(course.id) + '"><span class="learner-certificate__icon"><i class="bi bi-award"></i></span><span><strong>' + escapeHtml(course.title) + '</strong><small>Certificate earned · ' + escapeHtml(course.certificateId) + '</small></span><i class="bi bi-arrow-up-right ms-auto"></i></a>').join('');

    root.innerHTML = '<div class="learner-dashboard">'
        + '<section class="learner-dashboard__hero"><div class="learner-dashboard__hero-copy"><span class="academy-kicker">YOUR XIVIG ACADEMY</span><h1>Your learning, at a glance.</h1><p>Pick up where you left off, see your progress, and keep building practical skills at your own pace.</p><div class="xv-btn-fit-row mt-4"><a class="btn btn-primary rounded-pill px-4" href="#my-courses">Continue learning<i class="bi bi-arrow-down"></i></a><a class="btn btn-outline-primary rounded-pill px-4" href="academy.html">Explore courses<i class="bi bi-arrow-up-right"></i></a></div></div><div class="learner-dashboard__hero-mark" aria-hidden="true"><span class="learner-dashboard__hero-orbit"></span><span class="learner-dashboard__hero-icon"><i class="bi bi-mortarboard-fill"></i></span><span class="learner-dashboard__hero-caption">LEARN<br>BY BUILDING</span></div></section>'
        + '<section class="learner-dashboard__stats" aria-label="Learning summary">'
        + '<article class="learner-stat"><span class="learner-stat__icon text-primary bg-primary-subtle"><i class="bi bi-journal-bookmark"></i></span><span class="learner-stat__label">My courses</span><strong>' + enrolledCourses.length + '</strong><small>enrolled learning paths</small></article>'
        + '<article class="learner-stat"><span class="learner-stat__icon text-success bg-success-subtle"><i class="bi bi-check2-circle"></i></span><span class="learner-stat__label">Lessons complete</span><strong>' + completedLessons + '<small class="learner-stat__total"> / ' + totalLessons + '</small></strong><small>across your courses</small></article>'
        + '<article class="learner-stat"><span class="learner-stat__icon text-info bg-info-subtle"><i class="bi bi-clock-history"></i></span><span class="learner-stat__label">Learning time</span><strong>' + (completedMinutes / 60).toFixed(1) + '<small class="learner-stat__total"> hrs</small></strong><small>time in completed lessons</small></article>'
        + '<article class="learner-stat"><span class="learner-stat__icon text-warning bg-warning-subtle"><i class="bi bi-award"></i></span><span class="learner-stat__label">Certificates</span><strong>' + certificates.length + '</strong><small>earned achievements</small></article>'
        + '</section>'
        + '<div class="row g-4 align-items-start"><section class="col-xl-8" id="my-courses"><div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3"><div><span class="academy-kicker">PICK UP WHERE YOU LEFT OFF</span><h2 class="h3 fw-bold mb-0 mt-1">My courses</h2></div><span class="learner-dashboard__overall"><i class="bi bi-bar-chart-line me-1"></i>' + overallProgress + '% overall progress</span></div>'
        + (courseCards ? '<div class="d-grid gap-3">' + courseCards + '</div>' : '<div class="academy-empty"><i class="bi bi-journal-bookmark fs-2 d-block mb-2"></i><h2 class="h5 fw-bold text-main">Your learning list is ready</h2><p class="mb-3">Browse the Academy and enroll in a course to start tracking your progress here.</p><a class="btn btn-primary rounded-pill px-4" href="academy.html">Browse courses</a></div>')
        + '</section><aside class="col-xl-4"><section class="learner-side-card mb-4"><span class="academy-kicker">YOUR PROGRESS</span><div class="learner-side-card__progress"><div class="learner-side-card__progress-ring" style="--learner-progress:' + overallProgress + '%"><span>' + overallProgress + '<small>%</small></span></div><div><h2 class="h6 fw-bold mb-1">A steady pace wins</h2><p class="small text-muted mb-0">Every completed lesson moves your skills forward.</p></div></div><div class="learner-side-card__meta"><span>' + completedLessons + ' lessons complete</span><span>' + certificates.length + ' certificates</span></div></section>'
        + '<section class="learner-side-card"><div class="d-flex justify-content-between align-items-center gap-2 mb-3"><div><span class="academy-kicker">MILESTONES</span><h2 class="h5 fw-bold mb-0 mt-1">Certificates</h2></div><i class="bi bi-award fs-4 text-warning"></i></div>'
        + (certificateItems || '<div class="learner-dashboard__empty-certificate"><i class="bi bi-patch-check me-2"></i>Finish a course to earn your first certificate.</div>')
        + '</section><div class="learner-dashboard__help mt-4"><i class="bi bi-lightbulb"></i><div><strong>Make time for one lesson</strong><p>Short, focused sessions help you keep momentum through a course.</p></div></div></aside></div>'
        + (suggestedCards ? '<section class="mt-5"><div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3"><div><span class="academy-kicker">KEEP EXPLORING</span><h2 class="h3 fw-bold mb-0 mt-1">Recommended courses</h2></div><a class="btn btn-outline-primary btn-sm rounded-pill px-3" href="academy.html">View Academy</a></div><div class="row g-4">' + recommendedCourses.map((course) => '<div class="col-md-6 col-xl-4">' + renderCourseCard(course, instructors.get(course.instructorId)) + '</div>').join('') + '</div></section>' : '')
        + '<p class="learner-dashboard__demo-note"><i class="bi bi-info-circle me-1"></i>Learning activity is sample data saved in this browser preview.</p></div>';
}

const LEARNING_PATH_DEFS = [
    {
        id: 'path-design-systems',
        track: 'Design & UI Systems',
        badge: 'TRACK 01 · DESIGN SYSTEMS',
        title: 'Design Tokens & Accessible UI Architecture',
        level: 'Intermediate',
        duration: '6–8 hours',
        summary: 'Master 4px optical spacing scales, Porcelain Light & Obsidian Dark tokens, and WCAG 2.2 AA interactive primitives.',
        categories: ['UI/UX Design', 'Data Visualization'],
        milestones: [
            'Audit semantic surface & contrast tokens across light and dark polarities',
            'Implement keyboard-trapped modals, focus restoration, and RTL mirroring',
            'Build multi-engine chart widgets with viewport-gated lazy loading',
        ],
    },
    {
        id: 'path-frontend-runtime',
        track: 'Frontend & Visualization',
        badge: 'TRACK 02 · VANILLA JS',
        title: 'Zero-Dependency ES2022 Engineering',
        level: 'Intermediate',
        duration: '5–7 hours',
        summary: 'Ship instantaneous dashboards without virtual DOM overhead using modular ES2022 controllers, BroadcastChannel sync, and tree-shaken visualization.',
        categories: ['Vanilla JS & DOM', 'Data Visualization'],
        milestones: [
            'Replace runtime bloat with conditional ES module loading and DOM-first hydration',
            'Harden dynamic UI templates against DOM XSS with escapeHtml & sanitizeUrl',
            'Synchronize user preferences and CMS/Commerce state across browser tabs',
        ],
    },
    {
        id: 'path-cloud-devops',
        track: 'Cloud & DevOps',
        badge: 'TRACK 03 · BUILD & CLOUD',
        title: 'Deterministic Vite 8 & Edge CI/CD Pipelines',
        level: 'Advanced',
        duration: '4–6 hours',
        summary: 'Engineer reproducible static distributions, WebP/AVIF asset pipelines, Playwright responsive matrices, and zero-broken-link quality gates.',
        categories: ['Cloud Architecture', 'Full-Stack Laravel'],
        milestones: [
            'Split ES2022 and classic IIFE fallback bundles for HTTP + file:// parity',
            'Enforce SOURCE_DATE_EPOCH reproducibility and SHA-256 build diffing',
            'Automate link/asset integrity and standalone package generation in CI',
        ],
    },
    {
        id: 'path-security-fullstack',
        track: 'Security & Full-Stack',
        badge: 'TRACK 04 · SECURITY & LARAVEL',
        title: 'Hardened Extensions & Enterprise Laravel Delivery',
        level: 'Advanced',
        duration: '5–6 hours',
        summary: 'Pair capability-scoped plugin sandboxes and compiled bundle scanning with automated Laravel Blade and controller scaffolding.',
        categories: ['Application Security', 'Full-Stack Laravel'],
        milestones: [
            'Enforce least-privilege capability scopes with frozen ExtensionRegistry contexts',
            'Audit compiled HTML/JS/CSS outputs for unsafe URIs and unallowlisted CDNs',
            'Generate categorized Laravel Blade views, routes, and REST API bridges from dist/',
        ],
    },
];

export function initLearningPathsPage() {
    const root = document.getElementById('learningPathsRoot');
    if (!root) return;
    let activeTrack = 'all';

    const render = () => {
        const state = loadCmsState();
        const courses = publishedCourses(state);
        const instructors = instructorMap(state);
        const tracks = ['all', ...LEARNING_PATH_DEFS.map((p) => p.track)];
        const visiblePaths = activeTrack === 'all'
            ? LEARNING_PATH_DEFS
            : LEARNING_PATH_DEFS.filter((p) => p.track === activeTrack);

        root.innerHTML = `
            <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span class="academy-kicker">CURATED TRACKS</span>
                    <h2 class="display-6 fw-black text-dark mb-1 mt-1">Choose Your Learning Path</h2>
                    <p class="text-secondary mb-0">Filter by engineering discipline and jump straight into any course in the path.</p>
                </div>
                <div class="d-flex flex-wrap gap-2" role="group" aria-label="Filter learning paths">
                    ${tracks.map((track) => `<button type="button" class="btn btn-sm rounded-pill px-3 fw-semibold ${activeTrack === track ? 'btn-primary' : 'btn-outline-secondary'}" data-path-track="${escapeHtml(track)}">${track === 'all' ? 'All Paths' : escapeHtml(track)}</button>`).join('')}
                </div>
            </div>
            <div class="row g-4">
                ${visiblePaths.map((pathSpec) => {
                    const matchedCourses = courses.filter((c) => pathSpec.categories.includes(c.category));
                    const primaryCat = pathSpec.categories[0] || '';
                    return `
                    <div class="col-lg-6">
                        <article class="glass-card p-4 p-md-5 h-100 d-flex flex-column justify-content-between shadow-sm">
                            <div>
                                <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1.5 extra-small fw-bold">${escapeHtml(pathSpec.badge)}</span>
                                    <span class="extra-small fw-semibold text-muted"><i class="bi bi-clock me-1" aria-hidden="true"></i>${escapeHtml(pathSpec.duration)} · ${escapeHtml(pathSpec.level)}</span>
                                </div>
                                <h3 class="h4 fw-black text-dark mb-2">${escapeHtml(pathSpec.title)}</h3>
                                <p class="small text-secondary mb-4" style="line-height: 1.7;">${escapeHtml(pathSpec.summary)}</p>

                                <div class="mb-4">
                                    <span class="extra-small fw-bold text-uppercase tracking-wider text-muted d-block mb-2">Path Milestones</span>
                                    <ul class="list-unstyled d-grid gap-2 small text-secondary mb-0">
                                        ${pathSpec.milestones.map((step) => `<li class="d-flex gap-2"><i class="bi bi-check2-circle text-primary mt-0.5" aria-hidden="true"></i><span>${escapeHtml(step)}</span></li>`).join('')}
                                    </ul>
                                </div>

                                ${matchedCourses.length ? `
                                <div class="mb-4">
                                    <span class="extra-small fw-bold text-uppercase tracking-wider text-muted d-block mb-2">Included Courses (${matchedCourses.length})</span>
                                    <div class="d-grid gap-2">
                                        ${matchedCourses.map((course) => {
                                            const inst = instructors.get(course.instructorId);
                                            const cUrl = portalHref(`academy-course.html?slug=${encodeURIComponent(courseSlug(course))}`);
                                            return `
                                            <a href="${cUrl}" class="p-3 rounded-4 border border-secondary border-opacity-15 d-flex align-items-center justify-content-between gap-3 text-decoration-none hover-up">
                                                <div class="min-width-0">
                                                    <strong class="d-block small text-dark text-truncate">${escapeHtml(course.title)}</strong>
                                                    <small class="text-muted">${escapeHtml(inst?.name || 'XIVIG Faculty')} · ${escapeHtml(course.level || 'All levels')}</small>
                                                </div>
                                                <i class="bi bi-arrow-up-right text-primary flex-shrink-0" aria-hidden="true"></i>
                                            </a>`;
                                        }).join('')}
                                    </div>
                                </div>` : ''}
                            </div>
                            <div class="pt-3 border-top border-secondary border-opacity-10 d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <a href="${portalHref(`academy.html?category=${encodeURIComponent(primaryCat)}`)}" class="btn btn-primary rounded-pill px-4 fw-bold">
                                    Start Path <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i>
                                </a>
                                <a href="${homeHref('instructors.html')}" class="small fw-semibold text-primary text-decoration-none">Meet path instructors <i class="bi bi-chevron-right" aria-hidden="true"></i></a>
                            </div>
                        </article>
                    </div>`;
                }).join('')}
            </div>`;

        root.querySelectorAll('[data-path-track]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeTrack = btn.dataset.pathTrack || 'all';
                render();
            });
        });
    };

    render();
}

export function initInstructorsDirectoryPage() {
    const root = document.getElementById('instructorsDirectoryRoot');
    if (!root) return;
    let query = '';
    let specialtyFilter = 'all';

    const render = () => {
        const state = loadCmsState();
        const courses = publishedCourses(state);
        const allInstructors = (state.instructors || []).filter((i) => (i.status || 'active') === 'active');
        const specialties = ['all', ...Array.from(new Set(allInstructors.map((i) => i.specialty).filter(Boolean)))];

        const filtered = allInstructors.filter((inst) => {
            if (specialtyFilter !== 'all' && inst.specialty !== specialtyFilter) return false;
            if (!query) return true;
            return `${inst.name} ${inst.specialty} ${inst.bio}`.toLowerCase().includes(query.toLowerCase());
        });

        root.innerHTML = `
            <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span class="academy-kicker">FACULTY DIRECTORY</span>
                    <h2 class="display-6 fw-black text-dark mb-1 mt-1">Meet the XIVIG Instructors</h2>
                    <p class="text-secondary mb-0">Browse faculty profiles, areas of expertise, and the courses they lead.</p>
                </div>
                <label class="input-group rounded-pill overflow-hidden glass-card" style="max-width: 320px;">
                    <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-muted" aria-hidden="true"></i></span>
                    <input id="instructorSearchInput" type="search" class="form-control border-start-0 bg-transparent" placeholder="Search instructors..." aria-label="Search instructors" value="${escapeHtml(query)}">
                </label>
            </div>

            <div class="d-flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter instructors by specialty">
                ${specialties.map((spec) => `<button type="button" class="btn btn-sm rounded-pill px-3 fw-semibold ${specialtyFilter === spec ? 'btn-primary' : 'btn-outline-secondary'}" data-inst-specialty="${escapeHtml(spec)}">${spec === 'all' ? 'All Specialties' : escapeHtml(spec)}</button>`).join('')}
            </div>

            <div class="row g-4">
                ${filtered.map((inst) => {
                    const taught = courses.filter((c) => c.instructorId === inst.id);
                    return `
                    <div class="col-md-6 col-xl-4">
                        <article class="glass-card p-4 h-100 d-flex flex-column justify-content-between shadow-sm hover-up">
                            <div>
                                <div class="d-flex align-items-center gap-3 mb-3">
                                    <img src="${escapeHtml(coverUrl(inst.avatar))}" alt="${escapeHtml(inst.name)}" class="rounded-circle border border-2 border-primary border-opacity-25 flex-shrink-0" width="68" height="68" style="object-fit: cover;">
                                    <div class="min-width-0">
                                        <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary extra-small fw-bold mb-1">FACULTY</span>
                                        <h3 class="h5 fw-black text-dark mb-0 text-truncate">${escapeHtml(inst.name)}</h3>
                                        <p class="small text-primary fw-semibold mb-0">${escapeHtml(inst.specialty || '')}</p>
                                    </div>
                                </div>
                                <p class="small text-secondary mb-3" style="line-height: 1.7;">${escapeHtml(inst.bio || '')}</p>

                                <div class="d-flex flex-wrap gap-3 extra-small text-muted mb-3 pb-3 border-bottom border-secondary border-opacity-10">
                                    <span><i class="bi bi-star-fill text-warning me-1" aria-hidden="true"></i><strong>${Number(inst.rating || 4.9).toFixed(1)}</strong> Rating</span>
                                    <span><i class="bi bi-people-fill text-primary me-1" aria-hidden="true"></i><strong>${Number(inst.studentsCount || 0).toLocaleString()}</strong> Learners</span>
                                    <span><i class="bi bi-collection-play-fill text-success me-1" aria-hidden="true"></i><strong>${taught.length}</strong> Course${taught.length === 1 ? '' : 's'}</span>
                                </div>

                                ${taught.length ? `
                                <div>
                                    <span class="extra-small fw-bold text-uppercase tracking-wider text-muted d-block mb-2">Courses Taught</span>
                                    <div class="d-grid gap-2">
                                        ${taught.map((course) => `
                                        <a href="${portalHref(`academy-course.html?slug=${encodeURIComponent(courseSlug(course))}`)}" class="p-2.5 px-3 rounded-3 border border-secondary border-opacity-15 d-flex align-items-center justify-content-between gap-2 text-decoration-none">
                                            <span class="small fw-semibold text-dark text-truncate">${escapeHtml(course.title)}</span>
                                            <i class="bi bi-arrow-up-right text-primary flex-shrink-0" aria-hidden="true"></i>
                                        </a>`).join('')}
                                    </div>
                                </div>` : ''}
                            </div>
                        </article>
                    </div>`;
                }).join('') || '<div class="col-12"><div class="academy-empty glass-card">No instructors match those filters.</div></div>'}
            </div>`;

        const searchEl = root.querySelector('#instructorSearchInput');
        searchEl?.addEventListener('input', (e) => {
            query = e.target.value;
            render();
            const next = root.querySelector('#instructorSearchInput');
            next?.focus();
            next?.setSelectionRange(query.length, query.length);
        });
        root.querySelectorAll('[data-inst-specialty]').forEach((btn) => {
            btn.addEventListener('click', () => {
                specialtyFilter = btn.dataset.instSpecialty || 'all';
                render();
            });
        });
    };

    render();
}
