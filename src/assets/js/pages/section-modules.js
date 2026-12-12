/**
 * XIVIG Section Extension Controllers
 * Shared interactive controllers for Content, Learning, Projects, Users, Pipeline, Analytics, Tables & UI sections.
 */
import ApexCharts from 'apexcharts';
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset, CMS_AVATAR_OPTIONS } from '../core/cms-assets.js';
import {
    loadCmsState,
    upsertAuthor,
    upsertInstructor,
    toggleCourseEnrollment,
    getCourseProgress,
} from '../core/cms-store.js';
import {
    ROLE_PERMISSIONS,
    PERMISSION_LABELS,
    loadAppsState,
    getProjectProgress,
} from '../core/apps-store.js';

function getThemePalette() {
    const dark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
    return {
        dark,
        muted: dark ? '#94A3B8' : '#64748B',
        text: dark ? '#F3F4F6' : '#0F172A',
        grid: dark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
        surface: dark ? '#14161D' : '#FFFFFF',
    };
}

function mountApex(el, buildOptions) {
    if (!el) return null;
    let chart = null;
    const render = () => {
        if (chart) chart.destroy();
        chart = new ApexCharts(el, buildOptions(getThemePalette()));
        chart.render();
    };
    window.addEventListener('themeChanged', render);
    render();
    return chart;
}

/* ============================================================================
 * 1. CONTENT (BLOG): Categories, Authors & Readership Analytics
 * ========================================================================== */
export function initBlogCategoriesPage() {
    const root = document.getElementById('blogCategoriesRoot');
    if (!root) return;

    let extraCategories = [
        { name: 'Architecture', desc: 'Design systems, layout architecture, and token standards.', color: 'primary' },
        { name: 'Engineering', desc: 'Frontend performance, Vite bundling, and runtime optimization.', color: 'info' },
        { name: 'Security', desc: 'XSS sanitization, CSP headers, and RBAC permission boundaries.', color: 'success' },
        { name: 'Releases', desc: 'Product changelogs, canary rollouts, and migration guides.', color: 'warning' },
    ];
    let query = '';

    const render = () => {
        const posts = loadCmsState().posts || [];
        const allCats = new Map();
        extraCategories.forEach((c) => allCats.set(c.name, { ...c, count: 0, views: 0 }));
        posts.forEach((p) => {
            const name = p.category || 'General';
            const existing = allCats.get(name) || { name, desc: 'Curated editorial topic.', color: 'primary', count: 0, views: 0 };
            existing.count += 1;
            existing.views += Number(p.views || 0);
            allCats.set(name, existing);
        });

        const rows = Array.from(allCats.values()).filter((c) =>
            !query.trim() || `${c.name} ${c.desc}`.toLowerCase().includes(query.trim().toLowerCase())
        );

        root.innerHTML = `
            <div class="row g-4 mb-4">
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">ACTIVE TOPICS</span><div class="stat-card__icon stat-card__icon--primary"><i class="bi bi-tags"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${allCats.size}</h3><div class="stat-card__label">Editorial taxonomies</div></div></div></div></div>
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">TOTAL POSTS</span><div class="stat-card__icon stat-card__icon--emerald"><i class="bi bi-journal-check"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${posts.length}</h3><div class="stat-card__label">Categorized articles</div></div></div></div></div>
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">TOP TOPIC</span><div class="stat-card__icon stat-card__icon--cyan"><i class="bi bi-fire"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${escapeHtml(rows[0]?.name || 'Engineering')}</h3><div class="stat-card__label">Highest reader engagement</div></div></div></div></div>
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">AVG READS</span><div class="stat-card__icon stat-card__icon--warning"><i class="bi bi-eye"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${posts.length ? Math.round(posts.reduce((s, p) => s + Number(p.views || 0), 0) / posts.length).toLocaleString() : '0'}</h3><div class="stat-card__label">Views per article</div></div></div></div></div>
            </div>

            <div class="card card-box border rounded-4 p-4">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                    <div class="input-group input-group-sm" style="max-width: 280px;">
                        <span class="input-group-text"><i class="bi bi-search"></i></span>
                        <input type="search" id="blogCatSearch" class="form-control" placeholder="Filter categories..." value="${escapeHtml(query)}">
                    </div>
                    <form id="blogCatAddForm" class="d-flex gap-2">
                        <input type="text" id="blogCatNewName" class="form-control form-control-sm" placeholder="New topic name..." required style="max-width: 190px;">
                        <button type="submit" class="btn btn-primary btn-sm rounded-pill px-3 text-nowrap"><i class="bi bi-plus-lg me-1"></i>Add Category</button>
                    </form>
                </div>
                <div class="row g-3">
                    ${rows.map((cat) => `
                        <div class="col-md-6 col-xl-4">
                            <div class="card border rounded-4 p-3 h-100 shadow-none">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <span class="badge bg-${cat.color}-subtle text-${cat.color} rounded-pill px-3 py-1 fw-bold">${escapeHtml(cat.name)}</span>
                                    <span class="extra-small fw-semibold text-muted">${cat.count} posts</span>
                                </div>
                                <p class="text-muted small mb-3">${escapeHtml(cat.desc)}</p>
                                <div class="mt-auto d-flex justify-content-between align-items-center pt-2 border-top extra-small">
                                    <span class="text-muted"><i class="bi bi-bar-chart me-1"></i>${cat.views.toLocaleString()} views</span>
                                    <a href="blog-list.html" class="fw-semibold text-primary text-decoration-none">Browse Posts <i class="bi bi-arrow-right ms-1"></i></a>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        const sEl = root.querySelector('#blogCatSearch');
        if (sEl) {
            sEl.addEventListener('input', (e) => {
                query = e.target.value;
                render();
                const focusEl = root.querySelector('#blogCatSearch');
                focusEl?.focus();
            });
        }
        root.querySelector('#blogCatAddForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const val = root.querySelector('#blogCatNewName')?.value.trim();
            if (!val) return;
            extraCategories.push({ name: val, desc: 'Custom editorial taxonomy category.', color: 'primary' });
            NotificationService.toast(`Category "${val}" added.`, 'success');
            render();
        });
    };

    render();
}

export function initBlogAuthorsPage() {
    const root = document.getElementById('blogAuthorsRoot');
    if (!root) return;

    const render = () => {
        const state = loadCmsState();
        const authors = state.authors || [];
        const posts = state.posts || [];

        root.innerHTML = `
            <div class="row g-4 mb-4">
                ${authors.map((a) => {
                    const count = posts.filter((p) => p.authorId === a.id).length;
                    const views = posts.filter((p) => p.authorId === a.id).reduce((s, p) => s + Number(p.views || 0), 0);
                    return `
                    <div class="col-md-6 col-xl-4">
                        <div class="card card-box border rounded-4 p-4 h-100 d-flex flex-column">
                            <div class="d-flex align-items-center gap-3 mb-3">
                                <img src="${escapeHtml(resolveCmsAsset(a.avatar, 'avatar-01.jpg'))}" alt="${escapeHtml(a.name)}" class="rounded-circle object-fit-cover border" width="56" height="56">
                                <div class="min-w-0">
                                    <h3 class="h6 fw-bold text-main mb-0 text-truncate">${escapeHtml(a.name)}</h3>
                                    <div class="extra-small text-primary fw-semibold text-truncate">${escapeHtml(a.role)}</div>
                                </div>
                            </div>
                            <p class="text-muted small mb-3 flex-grow-1">${escapeHtml(a.bio)}</p>
                            <div class="d-flex justify-content-between align-items-center pt-3 border-top extra-small">
                                <span class="badge bg-secondary-subtle text-main rounded-pill">${count} articles</span>
                                <span class="text-muted fw-semibold">${views.toLocaleString()} total reads</span>
                            </div>
                        </div>
                    </div>`;
                }).join('')}
            </div>

            <div class="card card-box border rounded-4 p-4">
                <h2 class="h6 fw-bold text-main mb-3">Add Editorial Contributor</h2>
                <form id="blogAuthorAddForm" class="row g-3 align-items-end">
                    <div class="col-md-3">
                        <label class="form-label" for="authorNameInput">Full Name</label>
                        <input type="text" id="authorNameInput" class="form-control form-control-sm" placeholder="Jordan Blake" required>
                    </div>
                    <div class="col-md-3">
                        <label class="form-label" for="authorRoleInput">Editorial Role</label>
                        <input type="text" id="authorRoleInput" class="form-control form-control-sm" placeholder="Staff Technical Writer" required>
                    </div>
                    <div class="col-md-4">
                        <label class="form-label" for="authorBioInput">Short Bio</label>
                        <input type="text" id="authorBioInput" class="form-control form-control-sm" placeholder="Writes on frontend engineering and accessibility.">
                    </div>
                    <div class="col-md-2">
                        <button type="submit" class="btn btn-primary btn-sm rounded-pill w-100">Add Author</button>
                    </div>
                </form>
            </div>
        `;

        root.querySelector('#blogAuthorAddForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = root.querySelector('#authorNameInput')?.value.trim();
            const role = root.querySelector('#authorRoleInput')?.value.trim();
            const bio = root.querySelector('#authorBioInput')?.value.trim();
            if (!name || !role) return;
            const avatar = CMS_AVATAR_OPTIONS[authors.length % CMS_AVATAR_OPTIONS.length];
            upsertAuthor({ name, role, bio, avatar });
            NotificationService.toast(`Added contributor "${name}".`, 'success');
            render();
        });
    };

    render();
}

export function initBlogAnalyticsPage() {
    const trendEl = document.getElementById('blogTrafficTrendChart');
    const sourceEl = document.getElementById('blogSourcesDonutChart');
    if (!trendEl && !sourceEl) return;

    mountApex(trendEl, (t) => ({
        series: [
            { name: 'Article Views', data: [4200, 5100, 4800, 6400, 7200, 6800, 8450] },
            { name: 'Newsletter Signups', data: [210, 265, 240, 340, 390, 355, 460] },
        ],
        chart: { type: 'area', height: 300, toolbar: { show: false }, background: 'transparent', fontFamily: 'Inter, sans-serif' },
        colors: ['#4059E8', '#10B981'],
        stroke: { curve: 'smooth', width: [2.5, 2] },
        fill: { type: 'gradient', gradient: { opacityFrom: 0.35, opacityTo: 0.04 } },
        dataLabels: { enabled: false },
        xaxis: { categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], labels: { style: { colors: t.muted } } },
        yaxis: [
            { labels: { style: { colors: t.muted } } },
            { opposite: true, labels: { style: { colors: t.muted } } },
        ],
        grid: { borderColor: t.grid, strokeDashArray: 4 },
        legend: { labels: { colors: t.text } },
        tooltip: { theme: t.dark ? 'dark' : 'light' },
    }));

    mountApex(sourceEl, (t) => ({
        series: [44, 28, 18, 10],
        labels: ['Organic Search', 'Newsletter', 'Social & Dev', 'Direct'],
        chart: { type: 'donut', height: 260, background: 'transparent', fontFamily: 'Inter, sans-serif' },
        colors: ['#4059E8', '#0EA5E9', '#8B5CF6', '#10B981'],
        stroke: { width: 2, colors: [t.surface] },
        legend: { position: 'bottom', labels: { colors: t.text } },
        dataLabels: { enabled: false },
        tooltip: { theme: t.dark ? 'dark' : 'light' },
    }));
}

/* ============================================================================
 * 2. LEARNING (LMS): Catalog, Students & Instructors
 * ========================================================================== */
export function initCourseCatalogPage() {
    const root = document.getElementById('courseCatalogRoot');
    if (!root) return;

    let filterLevel = 'all';
    let query = '';

    const render = () => {
        const state = loadCmsState();
        const courses = state.courses || [];
        const instMap = new Map((state.instructors || []).map((i) => [i.id, i]));
        const q = query.trim().toLowerCase();
        const filtered = courses.filter((c) => {
            if (filterLevel !== 'all' && c.level !== filterLevel) return false;
            if (q && !`${c.title} ${c.category} ${c.level}`.toLowerCase().includes(q)) return false;
            return true;
        });

        root.innerHTML = `
            <div class="card card-box border rounded-4 p-3 mb-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div class="input-group input-group-sm" style="max-width: 280px;">
                    <span class="input-group-text"><i class="bi bi-search"></i></span>
                    <input type="search" id="catCourseSearch" class="form-control" placeholder="Search courses or topics..." value="${escapeHtml(query)}">
                </div>
                <div class="d-flex flex-wrap gap-1.5">
                    ${['all', 'Beginner', 'Intermediate', 'Advanced'].map((lv) => `
                        <button type="button" class="btn btn-sm rounded-pill px-3 ${filterLevel === lv ? 'btn-primary' : 'btn-outline-secondary'}" data-lv="${lv}">${lv === 'all' ? 'All Levels' : lv}</button>
                    `).join('')}
                </div>
            </div>

            <div class="row g-4">
                ${filtered.map((c) => {
                    const inst = instMap.get(c.instructorId);
                    const prog = getCourseProgress(c);
                    return `
                    <div class="col-md-6 col-xl-4">
                        <div class="card card-box p-0 border rounded-4 overflow-hidden h-100 d-flex flex-column">
                            <img src="${escapeHtml(resolveCmsAsset(c.coverImage, 'gallery-item-01.jpg'))}" alt="${escapeHtml(c.title)}" class="w-100 object-fit-cover" style="height: 170px;">
                            <div class="p-4 d-flex flex-column flex-grow-1">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <span class="badge bg-primary-subtle text-primary rounded-pill">${escapeHtml(c.category)}</span>
                                    <span class="badge bg-secondary-subtle text-main rounded-pill">${escapeHtml(c.level || 'Intermediate')}</span>
                                </div>
                                <h3 class="h6 fw-bold text-main mb-2">${escapeHtml(c.title)}</h3>
                                <p class="text-muted small mb-3 flex-grow-1">${escapeHtml(c.summary || '')}</p>
                                <div class="d-flex align-items-center gap-2 mb-3">
                                    <img src="${escapeHtml(resolveCmsAsset(inst?.avatar, 'avatar-jane.jpg'))}" alt="${escapeHtml(inst?.name || 'Instructor')}" class="rounded-circle object-fit-cover" width="26" height="26">
                                    <span class="extra-small fw-semibold text-main">${escapeHtml(inst?.name || 'XIVIG Faculty')}</span>
                                    <span class="extra-small text-muted ms-auto"><i class="bi bi-star-fill text-warning me-1"></i>${c.rating || 4.9}</span>
                                </div>
                                <div class="d-flex gap-2 pt-3 border-top">
                                    <a href="course-interface.html?id=${encodeURIComponent(c.id)}" class="btn btn-outline-primary btn-sm rounded-pill flex-grow-1">Open Player (${prog.percent}%)</a>
                                    <button type="button" class="btn btn-sm rounded-pill px-3 ${c.enrolled ? 'btn-success' : 'btn-primary'}" data-enroll-course="${escapeHtml(c.id)}">${c.enrolled ? 'Enrolled' : 'Enroll'}</button>
                                </div>
                            </div>
                        </div>
                    </div>`;
                }).join('')}
            </div>
        `;

        const sEl = root.querySelector('#catCourseSearch');
        if (sEl) {
            sEl.addEventListener('input', (e) => {
                query = e.target.value;
                render();
                root.querySelector('#catCourseSearch')?.focus();
            });
        }
        root.querySelectorAll('[data-lv]').forEach((btn) => {
            btn.addEventListener('click', () => {
                filterLevel = btn.getAttribute('data-lv') || 'all';
                render();
            });
        });
        root.querySelectorAll('[data-enroll-course]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const updated = toggleCourseEnrollment(btn.getAttribute('data-enroll-course'));
                if (updated) NotificationService.toast(`${updated.enrolled ? 'Enrolled in' : 'Unenrolled from'} "${updated.title}".`, 'success');
                render();
            });
        });
    };

    render();
}

export function initCourseInstructorsPage() {
    const root = document.getElementById('courseInstructorsRoot');
    if (!root) return;

    const render = () => {
        const state = loadCmsState();
        const instructors = state.instructors || [];
        const courses = state.courses || [];

        root.innerHTML = `
            <div class="row g-4 mb-4">
                ${instructors.map((inst) => {
                    const count = courses.filter((c) => c.instructorId === inst.id).length;
                    return `
                    <div class="col-md-6 col-xl-4">
                        <div class="card card-box border rounded-4 p-4 h-100 d-flex flex-column">
                            <div class="d-flex align-items-center gap-3 mb-3">
                                <img src="${escapeHtml(resolveCmsAsset(inst.avatar, 'avatar-jane.jpg'))}" alt="${escapeHtml(inst.name)}" class="rounded-circle object-fit-cover border" width="58" height="58">
                                <div class="min-w-0">
                                    <h3 class="h6 fw-bold text-main mb-0 text-truncate">${escapeHtml(inst.name)}</h3>
                                    <div class="extra-small text-primary fw-semibold text-truncate">${escapeHtml(inst.specialty)}</div>
                                    <div class="extra-small text-warning fw-bold mt-0.5"><i class="bi bi-star-fill me-1"></i>${inst.rating || 4.9}</div>
                                </div>
                            </div>
                            <p class="text-muted small mb-3 flex-grow-1">${escapeHtml(inst.bio)}</p>
                            <div class="d-flex justify-content-between align-items-center pt-3 border-top extra-small">
                                <span class="badge bg-primary-subtle text-primary rounded-pill">${count} courses</span>
                                <span class="text-muted fw-semibold">${Number(inst.studentsCount || 1200).toLocaleString()} learners</span>
                            </div>
                        </div>
                    </div>`;
                }).join('')}
            </div>

            <div class="card card-box border rounded-4 p-4">
                <h2 class="h6 fw-bold text-main mb-3">Add Academy Instructor</h2>
                <form id="lmsInstructorAddForm" class="row g-3 align-items-end">
                    <div class="col-md-3">
                        <label class="form-label" for="instNameInput">Instructor Name</label>
                        <input type="text" id="instNameInput" class="form-control form-control-sm" placeholder="Dr. Maya Lin" required>
                    </div>
                    <div class="col-md-3">
                        <label class="form-label" for="instSpecInput">Specialty</label>
                        <input type="text" id="instSpecInput" class="form-control form-control-sm" placeholder="Cloud Security Architecture" required>
                    </div>
                    <div class="col-md-4">
                        <label class="form-label" for="instBioInput">Bio</label>
                        <input type="text" id="instBioInput" class="form-control form-control-sm" placeholder="10+ years teaching distributed engineering.">
                    </div>
                    <div class="col-md-2">
                        <button type="submit" class="btn btn-primary btn-sm rounded-pill w-100">Add Faculty</button>
                    </div>
                </form>
            </div>
        `;

        root.querySelector('#lmsInstructorAddForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = root.querySelector('#instNameInput')?.value.trim();
            const specialty = root.querySelector('#instSpecInput')?.value.trim();
            const bio = root.querySelector('#instBioInput')?.value.trim();
            if (!name || !specialty) return;
            const avatar = CMS_AVATAR_OPTIONS[instructors.length % CMS_AVATAR_OPTIONS.length];
            upsertInstructor({ name, specialty, bio, avatar });
            NotificationService.toast(`Added instructor "${name}".`, 'success');
            render();
        });
    };

    render();
}

export function initCourseStudentsPage() {
    const root = document.getElementById('courseStudentsRoot');
    if (!root) return;
    const courses = loadCmsState().courses || [];
    const learners = [
        { name: 'Liam Henderson', email: 'liam@acme.dev', avatar: 'images/avatar-01.jpg', course: courses[0]?.title || 'Enterprise Design Systems', pct: 100, score: 96, cert: 'Issued' },
        { name: 'Sophia Patel', email: 'sophia@northwind.io', avatar: 'images/avatar-02.jpg', course: courses[1]?.title || 'Edge Systems Architecture', pct: 74, score: 88, cert: 'In Progress' },
        { name: 'Noah Brooks', email: 'noah@fincore.com', avatar: 'images/avatar-03.jpg', course: courses[0]?.title || 'Enterprise Design Systems', pct: 100, score: 92, cert: 'Issued' },
        { name: 'Maya Lin', email: 'maya@xivig.dev', avatar: 'images/avatar-jane.jpg', course: courses[2]?.title || 'Zero-Hydration JS', pct: 48, score: null, cert: 'Pending' },
    ];
    root.innerHTML = `
        <div class="card card-box p-0 border rounded-4 overflow-hidden">
            <div class="p-4 border-bottom d-flex justify-content-between align-items-center">
                <div><h2 class="h6 fw-bold text-main mb-0">Enrolled Cohort Learners</h2><small class="text-muted extra-small">Completion rate and certificate issuance log</small></div>
                <a href="course-studio.html" class="btn btn-outline-primary btn-sm rounded-pill px-3">Open Studio</a>
            </div>
            <div class="table-responsive">
                <table class="table align-middle mb-0">
                    <thead><tr><th class="ps-4">Learner</th><th>Course Track</th><th>Progress</th><th>Quiz Score</th><th class="pe-4 text-end">Credential</th></tr></thead>
                    <tbody>
                        ${learners.map((l) => `
                            <tr>
                                <td class="ps-4"><div class="d-flex align-items-center gap-2.5"><img src="${escapeHtml(resolveCmsAsset(l.avatar, 'avatar-01.jpg'))}" alt="${escapeHtml(l.name)}" class="rounded-circle object-fit-cover" width="36" height="36"><div><div class="fw-bold text-main fs-13">${escapeHtml(l.name)}</div><div class="extra-small text-muted">${escapeHtml(l.email)}</div></div></div></td>
                                <td class="small text-main fw-medium">${escapeHtml(l.course)}</td>
                                <td style="min-width:150px;"><div class="d-flex align-items-center gap-2"><div class="progress flex-grow-1" style="height:6px;"><div class="progress-bar ${l.pct === 100 ? 'bg-success' : 'bg-primary'}" style="width:${l.pct}%;"></div></div><span class="extra-small fw-bold text-main">${l.pct}%</span></div></td>
                                <td class="fw-semibold text-main small">${l.score ? `${l.score}%` : '—'}</td>
                                <td class="pe-4 text-end"><span class="badge ${l.cert === 'Issued' ? 'bg-success-subtle text-success' : l.cert === 'In Progress' ? 'bg-primary-subtle text-primary' : 'bg-secondary-subtle text-main'} rounded-pill">${l.cert}</span></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

/* ============================================================================
 * 3. PROJECTS: Timeline & Budget Reports
 * ========================================================================== */
export function initProjectTimelinePage() {
    const root = document.getElementById('projectTimelineRoot');
    if (!root) return;
    const projects = loadAppsState().projects || [];

    root.innerHTML = `
        <div class="card card-box border rounded-4 p-4">
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                <div><h2 class="h6 fw-bold text-main mb-0">Portfolio Delivery Timeline</h2><small class="text-muted extra-small">Cross-project milestone progression and target delivery dates</small></div>
                <a href="project-add.html" class="btn btn-primary btn-sm rounded-pill px-3"><i class="bi bi-plus-lg me-1"></i>New Project</a>
            </div>
            <div class="d-flex flex-column gap-3">
                ${projects.map((p, idx) => {
                    const prog = getProjectProgress(p);
                    const startOffset = (idx * 12) % 35;
                    const barWidth = Math.max(24, Math.min(85, prog.percent || 45));
                    return `
                    <div class="p-3 rounded-4 border bg-body">
                        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                            <div class="d-flex align-items-center gap-2">
                                <span class="fw-bold text-main small">${escapeHtml(p.name)}</span>
                                <span class="badge bg-secondary-subtle text-main rounded-pill">${escapeHtml(p.client)}</span>
                            </div>
                            <div class="d-flex align-items-center gap-2 extra-small text-muted">
                                <span><i class="bi bi-calendar3 me-1"></i>${escapeHtml(p.deadline)}</span>
                                <span class="fw-bold text-primary">${prog.percent}%</span>
                            </div>
                        </div>
                        <div class="position-relative rounded-pill overflow-hidden border" style="height: 22px; background: var(--bg-subtle);">
                            <div class="position-absolute top-0 bottom-0 rounded-pill d-flex align-items-center px-3 text-white extra-small fw-bold ${prog.percent === 100 ? 'bg-success' : 'bg-primary'}" style="left: ${startOffset}%; width: ${barWidth}%;">
                                ${prog.completed}/${prog.total} milestones
                            </div>
                        </div>
                    </div>`;
                }).join('')}
            </div>
        </div>
    `;
}

export function initProjectReportsPage() {
    const el = document.getElementById('projectBudgetChart');
    if (!el) return;
    mountApex(el, (t) => ({
        series: [
            { name: 'Allocated Budget ($k)', data: [48, 72.5, 95, 54, 62] },
            { name: 'Utilized Spend ($k)', data: [36, 49, 91, 31, 44] },
        ],
        chart: { type: 'bar', height: 320, toolbar: { show: false }, background: 'transparent', fontFamily: 'Inter, sans-serif' },
        colors: ['#4059E8', '#10B981'],
        plotOptions: { bar: { borderRadius: 6, columnWidth: '48%' } },
        dataLabels: { enabled: false },
        xaxis: { categories: ['Design System v3', 'Commerce Engine', 'Zero-Trust IAM', 'Mobile Kit', 'Edge Telemetry'], labels: { style: { colors: t.muted } } },
        yaxis: { labels: { style: { colors: t.muted } } },
        grid: { borderColor: t.grid, strokeDashArray: 4 },
        legend: { labels: { colors: t.text } },
        tooltip: { theme: t.dark ? 'dark' : 'light' },
    }));
}

/* ============================================================================
 * 4. USERS: RBAC Roles Matrix & Security Audit Activity
 * ========================================================================== */
export function initUserRolesPage() {
    const root = document.getElementById('userRolesRoot');
    if (!root) return;

    const roles = Object.keys(ROLE_PERMISSIONS);
    const perms = Object.keys(PERMISSION_LABELS);
    const matrix = Object.fromEntries(roles.map((r) => [r, new Set(ROLE_PERMISSIONS[r])]));

    const render = () => {
        root.innerHTML = `
            <div class="card card-box p-0 border rounded-4 overflow-hidden">
                <div class="p-4 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div><h2 class="h6 fw-bold text-main mb-0">Role-Based Access Control (RBAC) Matrix</h2><small class="text-muted extra-small">Toggle capability grants per system role (preview policy sandbox)</small></div>
                    <button type="button" class="btn btn-primary btn-sm rounded-pill px-3" id="saveRbacPolicyBtn">Save Policy Snapshot</button>
                </div>
                <div class="table-responsive">
                    <table class="table align-middle mb-0">
                        <thead>
                            <tr>
                                <th class="ps-4">Capability</th>
                                ${roles.map((r) => `<th class="text-center text-uppercase">${escapeHtml(r)}</th>`).join('')}
                            </tr>
                        </thead>
                        <tbody>
                            ${perms.map((p) => `
                                <tr>
                                    <td class="ps-4 fw-semibold text-main">${escapeHtml(PERMISSION_LABELS[p] || p)}</td>
                                    ${roles.map((r) => `
                                        <td class="text-center">
                                            <input type="checkbox" class="form-check-input rbac-cell-toggle" data-role="${escapeHtml(r)}" data-perm="${escapeHtml(p)}" ${matrix[r].has(p) ? 'checked' : ''} aria-label="${escapeHtml(r)} ${escapeHtml(p)}">
                                        </td>
                                    `).join('')}
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        root.querySelectorAll('.rbac-cell-toggle').forEach((chk) => {
            chk.addEventListener('change', () => {
                const role = chk.getAttribute('data-role');
                const perm = chk.getAttribute('data-perm');
                if (chk.checked) matrix[role].add(perm);
                else matrix[role].delete(perm);
            });
        });
        root.querySelector('#saveRbacPolicyBtn')?.addEventListener('click', () => {
            NotificationService.toast('RBAC permission policy snapshot saved.', 'success');
        });
    };

    render();
}

export function initUserActivityPage() {
    const root = document.getElementById('userActivityRoot');
    if (!root) return;
    const events = [
        { actor: 'Marcus Architect', avatar: 'images/avatar-01.jpg', event: 'Signed in via Passkey MFA', ip: '198.51.100.24', location: 'San Francisco, US', status: 'Verified', time: '2 mins ago' },
        { actor: 'Sarah Chen', avatar: 'images/avatar-02.jpg', event: 'Published Design Token v3.2', ip: '203.0.113.18', location: 'Seattle, US', status: 'Verified', time: '18 mins ago' },
        { actor: 'Julian Vance', avatar: 'images/avatar-03.jpg', event: 'Rotated API Gateway Secret', ip: '192.0.2.44', location: 'London, UK', status: 'Sensitive', time: '1 hr ago' },
        { actor: 'Unknown Client', avatar: 'images/avatar-john.jpg', event: 'Failed SSO Token Exchange (3x)', ip: '198.51.100.91', location: 'Frankfurt, DE', status: 'Blocked', time: '3 hrs ago' },
    ];
    root.innerHTML = `
        <div class="card card-box p-0 border rounded-4 overflow-hidden">
            <div class="p-4 border-bottom d-flex justify-content-between align-items-center">
                <div><h2 class="h6 fw-bold text-main mb-0">Authentication &amp; Audit Stream</h2><small class="text-muted extra-small">Recent SSO logins, secret rotations, and blocked security events</small></div>
                <span class="badge bg-success-subtle text-success rounded-pill px-3 py-1">SOC2 Audit Ready</span>
            </div>
            <div class="table-responsive">
                <table class="table align-middle mb-0">
                    <thead><tr><th class="ps-4">Actor</th><th>Action</th><th>Source IP</th><th>Location</th><th>Status</th><th class="pe-4 text-end">When</th></tr></thead>
                    <tbody>
                        ${events.map((ev) => `
                            <tr>
                                <td class="ps-4"><div class="d-flex align-items-center gap-2"><img src="${escapeHtml(resolveCmsAsset(ev.avatar, 'avatar-01.jpg'))}" alt="${escapeHtml(ev.actor)}" class="rounded-circle object-fit-cover" width="32" height="32"><span class="fw-semibold text-main small">${escapeHtml(ev.actor)}</span></div></td>
                                <td class="small text-main">${escapeHtml(ev.event)}</td>
                                <td class="font-monospace extra-small text-muted">${escapeHtml(ev.ip)}</td>
                                <td class="extra-small text-muted">${escapeHtml(ev.location)}</td>
                                <td><span class="badge ${ev.status === 'Blocked' ? 'bg-danger-subtle text-danger' : ev.status === 'Sensitive' ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success'} rounded-pill">${ev.status}</span></td>
                                <td class="pe-4 text-end extra-small text-muted">${ev.time}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

/* ============================================================================
 * 5. PIPELINE: Environments & Webhooks
 * ========================================================================== */
export function initPipelineEnvironmentsPage() {
    const root = document.getElementById('pipelineEnvironmentsRoot');
    if (!root) return;
    let revealed = false;
    const envs = [
        { name: 'Production Edge', branch: 'main', sha: 'a94c11f', health: '99.98%', region: 'Global Anycast', color: 'success' },
        { name: 'Staging QA', branch: 'release/v1.0.1', sha: 'e42b90c', health: '100%', region: 'us-east-1', color: 'primary' },
        { name: 'Canary Ring', branch: 'canary/ui-kit', sha: '71f08da', health: '99.4%', region: 'eu-central-1', color: 'warning' },
    ];
    const vars = [
        { key: 'XIVIG_EDGE_TOKEN', scope: 'Production', val: 'xvg_live_9823_sample_secret_masked' },
        { key: 'CDN_CACHE_SALT', scope: 'All Environments', val: 'v1.0.1-build-cache-tag' },
        { key: 'WEBHOOK_SIGNING_KEY', scope: 'Production', val: 'whsec_demo_hmac_sha256_placeholder' },
    ];
    const render = () => {
        root.innerHTML = `
            <div class="row g-4 mb-4">
                ${envs.map((e) => `
                    <div class="col-md-4">
                        <div class="card card-box border rounded-4 p-4 h-100">
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <span class="badge bg-${e.color}-subtle text-${e.color} rounded-pill">${e.name}</span>
                                <span class="extra-small fw-bold text-success">${e.health} SLA</span>
                            </div>
                            <div class="fw-bold text-main mb-1">Branch: <span class="font-monospace">${e.branch}</span></div>
                            <div class="extra-small text-muted mb-3">Commit <span class="font-monospace">${e.sha}</span> &bull; Region ${e.region}</div>
                            <a href="deployment-details.html" class="btn btn-outline-primary btn-sm rounded-pill mt-auto">Inspect Cluster Logs</a>
                        </div>
                    </div>
                `).join('')}
            </div>
            <div class="card card-box border rounded-4 p-4">
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <div><h2 class="h6 fw-bold text-main mb-0">Environment Variables (Sample)</h2><small class="text-muted extra-small">Scoped runtime configuration keys across deployment stages</small></div>
                    <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="toggleEnvSecretsBtn">${revealed ? 'Mask Values' : 'Reveal Sample'}</button>
                </div>
                <div class="table-responsive">
                    <table class="table align-middle mb-0">
                        <thead><tr><th>Variable Key</th><th>Scope</th><th>Value</th></tr></thead>
                        <tbody>
                            ${vars.map((v) => `
                                <tr>
                                    <td class="font-monospace fw-bold text-main small">${v.key}</td>
                                    <td><span class="badge bg-secondary-subtle text-main rounded-pill">${v.scope}</span></td>
                                    <td class="font-monospace extra-small text-muted">${revealed ? v.val : '••••••••••••••••••••••••'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        root.querySelector('#toggleEnvSecretsBtn')?.addEventListener('click', () => {
            revealed = !revealed;
            render();
        });
    };
    render();
}

export function initPipelineWebhooksPage() {
    const root = document.getElementById('pipelineWebhooksRoot');
    if (!root) return;
    const hooks = [
        { target: 'GitHub Actions Release Hook', url: 'https://hooks.xivig.internal/deploy/github', events: ['push', 'release'], status: '200 OK', latency: '42 ms' },
        { target: 'Slack #ops-deployments', url: 'https://hooks.xivig.internal/notify/slack', events: ['deploy.succeeded', 'rollback'], status: '200 OK', latency: '68 ms' },
        { target: 'PagerDuty Incident Escalation', url: 'https://hooks.xivig.internal/alert/pagerduty', events: ['deploy.failed'], status: '202 Accepted', latency: '51 ms' },
    ];
    root.innerHTML = `
        <div class="card card-box p-0 border rounded-4 overflow-hidden">
            <div class="p-4 border-bottom d-flex justify-content-between align-items-center">
                <div><h2 class="h6 fw-bold text-main mb-0">Configured CI/CD Webhooks</h2><small class="text-muted extra-small">Automated release notifications and rollback triggers</small></div>
                <button type="button" class="btn btn-primary btn-sm rounded-pill px-3" id="pingAllHooksBtn"><i class="bi bi-broadcast me-1"></i>Test Ping</button>
            </div>
            <div class="table-responsive">
                <table class="table align-middle mb-0">
                    <thead><tr><th class="ps-4">Integration</th><th>Events</th><th>Last Delivery</th><th class="pe-4 text-end">Latency</th></tr></thead>
                    <tbody>
                        ${hooks.map((h) => `
                            <tr>
                                <td class="ps-4"><div class="fw-bold text-main small">${h.target}</div><div class="font-monospace extra-small text-muted">${h.url}</div></td>
                                <td>${h.events.map((ev) => `<span class="badge bg-secondary-subtle text-main rounded-pill me-1">${ev}</span>`).join('')}</td>
                                <td><span class="badge bg-success-subtle text-success rounded-pill">${h.status}</span></td>
                                <td class="pe-4 text-end font-monospace extra-small text-main">${h.latency}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
    root.querySelector('#pingAllHooksBtn')?.addEventListener('click', () => {
        NotificationService.toast('Test ping delivered to 3 webhook endpoints (200 OK).', 'success');
    });
}

/* ============================================================================
 * 6. ANALYTICS: Audience, Conversion Funnel & Realtime Telemetry
 * ========================================================================== */
export function initAnalyticsExtensions() {
    mountApex(document.getElementById('audienceChannelChart'), (t) => ({
        series: [{ name: 'Sessions', data: [42100, 29400, 18900, 14200, 9800] }],
        chart: { type: 'bar', height: 300, toolbar: { show: false }, background: 'transparent', fontFamily: 'Inter, sans-serif' },
        colors: ['#4059E8'],
        plotOptions: { bar: { borderRadius: 6, horizontal: true, barHeight: '54%' } },
        dataLabels: { enabled: false },
        xaxis: { categories: ['Organic Search', 'Direct', 'GitHub Referral', 'Social', 'Newsletter'], labels: { style: { colors: t.muted } } },
        yaxis: { labels: { style: { colors: t.text } } },
        grid: { borderColor: t.grid, strokeDashArray: 4 },
        tooltip: { theme: t.dark ? 'dark' : 'light' },
    }));

    mountApex(document.getElementById('conversionFunnelChart'), (t) => ({
        series: [{ name: 'Conversion Users', data: [100000, 46200, 21800, 8450, 4210] }],
        chart: { type: 'bar', height: 310, toolbar: { show: false }, background: 'transparent', fontFamily: 'Inter, sans-serif' },
        colors: ['#0EA5E9'],
        plotOptions: { bar: { borderRadius: 6, columnWidth: '52%' } },
        dataLabels: { enabled: false },
        xaxis: { categories: ['Landing Visit', 'Template Preview', 'Signup', 'Workspace Init', 'Pro Upgrade'], labels: { style: { colors: t.muted } } },
        yaxis: { labels: { style: { colors: t.muted } } },
        grid: { borderColor: t.grid, strokeDashArray: 4 },
        tooltip: { theme: t.dark ? 'dark' : 'light' },
    }));

    const rtRoot = document.getElementById('realtimeFeedBody');
    const rpsEl = document.getElementById('rtRpsValue');
    if (rtRoot) {
        const sampleRows = [
            { path: '/api/v3/telemetry', region: 'us-east', status: '200 OK', ms: 18 },
            { path: '/assets/main.css', region: 'eu-west', status: '304 Cached', ms: 6 },
            { path: '/ecommerce-products.html', region: 'ap-south', status: '200 OK', ms: 24 },
            { path: '/data/routes-manifest.json', region: 'us-west', status: '200 OK', ms: 11 },
        ];
        const drawRows = () => {
            if (rpsEl) rpsEl.textContent = String(1820 + Math.floor(Math.random() * 140));
            rtRoot.innerHTML = sampleRows.map((r) => `
                <tr>
                    <td class="ps-4 font-monospace small text-main">${r.path}</td>
                    <td><span class="badge bg-secondary-subtle text-main rounded-pill">${r.region}</span></td>
                    <td><span class="badge bg-success-subtle text-success rounded-pill">${r.status}</span></td>
                    <td class="pe-4 text-end font-monospace extra-small text-muted">${r.ms + Math.floor(Math.random() * 5)} ms</td>
                </tr>
            `).join('');
        };
        drawRows();
        document.getElementById('rtRefreshBtn')?.addEventListener('click', () => {
            drawRows();
            NotificationService.toast('Realtime sample snapshot updated.', 'info');
        });
    }
}

/* ============================================================================
 * 7. TABLES: Interactive Editable Ledger
 * ========================================================================== */
export function initEditableTablePage() {
    const root = document.getElementById('editableTableRoot');
    if (!root) return;

    let rows = [
        { id: 'INV-401', owner: 'Marcus Architect', avatar: 'images/avatar-01.jpg', department: 'Platform Core', budget: 48000, status: 'Approved' },
        { id: 'INV-402', owner: 'Sarah Chen', avatar: 'images/avatar-02.jpg', department: 'Design Systems', budget: 32500, status: 'Approved' },
        { id: 'INV-403', owner: 'Julian Vance', avatar: 'images/avatar-03.jpg', department: 'Security Ops', budget: 64200, status: 'Review' },
        { id: 'INV-404', owner: 'Elena Vance', avatar: 'images/avatar-jane.jpg', department: 'BI Telemetry', budget: 29400, status: 'Draft' },
    ];
    let query = '';
    let editingId = '';

    const render = () => {
        const q = query.trim().toLowerCase();
        const filtered = rows.filter((r) => !q || `${r.id} ${r.owner} ${r.department} ${r.status}`.toLowerCase().includes(q));
        root.innerHTML = `
            <div class="card card-box p-0 border rounded-4 overflow-hidden">
                <div class="p-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div class="input-group input-group-sm" style="max-width: 260px;">
                        <span class="input-group-text"><i class="bi bi-search"></i></span>
                        <input type="search" id="edTblSearch" class="form-control" placeholder="Search ledger..." value="${escapeHtml(query)}">
                    </div>
                    <span class="extra-small text-muted">Click Edit on any row to update allocation inline</span>
                </div>
                <div class="table-responsive">
                    <table class="table align-middle mb-0">
                        <thead><tr><th class="ps-4">Ref</th><th>Owner</th><th>Department</th><th>Allocation ($)</th><th>Status</th><th class="pe-4 text-end">Action</th></tr></thead>
                        <tbody>
                            ${filtered.map((r) => {
                                const isEd = editingId === r.id;
                                return `
                                <tr>
                                    <td class="ps-4 font-monospace fw-bold small text-main">${escapeHtml(r.id)}</td>
                                    <td><div class="d-flex align-items-center gap-2"><img src="${escapeHtml(resolveCmsAsset(r.avatar, 'avatar-01.jpg'))}" alt="${escapeHtml(r.owner)}" class="rounded-circle object-fit-cover" width="30" height="30"><span class="small fw-semibold text-main">${escapeHtml(r.owner)}</span></div></td>
                                    <td class="small text-muted">${escapeHtml(r.department)}</td>
                                    <td>${isEd ? `<input type="number" class="form-control form-control-sm" id="edBudget-${escapeHtml(r.id)}" value="${r.budget}" style="width:120px;">` : `<span class="fw-bold text-main">$${Number(r.budget).toLocaleString()}</span>`}</td>
                                    <td><span class="badge ${r.status === 'Approved' ? 'bg-success-subtle text-success' : r.status === 'Review' ? 'bg-warning-subtle text-warning' : 'bg-secondary-subtle text-main'} rounded-pill">${escapeHtml(r.status)}</span></td>
                                    <td class="pe-4 text-end">
                                        ${isEd
                                            ? `<button type="button" class="btn btn-primary btn-sm rounded-pill px-3" data-save-row="${escapeHtml(r.id)}">Save</button>`
                                            : `<button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" data-edit-row="${escapeHtml(r.id)}">Edit</button>`}
                                    </td>
                                </tr>`;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        const sEl = root.querySelector('#edTblSearch');
        if (sEl) {
            sEl.addEventListener('input', (e) => {
                query = e.target.value;
                render();
                root.querySelector('#edTblSearch')?.focus();
            });
        }
        root.querySelectorAll('[data-edit-row]').forEach((b) => {
            b.addEventListener('click', () => {
                editingId = b.getAttribute('data-edit-row') || '';
                render();
            });
        });
        root.querySelectorAll('[data-save-row]').forEach((b) => {
            b.addEventListener('click', () => {
                const rid = b.getAttribute('data-save-row');
                const input = root.querySelector(`#edBudget-${rid}`);
                const nextVal = Math.max(0, Number(input?.value || 0));
                rows = rows.map((r) => (r.id === rid ? { ...r, budget: nextVal } : r));
                editingId = '';
                NotificationService.toast(`Updated ${rid} allocation to $${nextVal.toLocaleString()}.`, 'success');
                render();
            });
        });
    };

    render();
}
