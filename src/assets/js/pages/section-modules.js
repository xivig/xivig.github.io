/**
 * XIVIG Section Extension Controllers
 * Shared interactive controllers for Content, Learning, Projects, Users, Pipeline, Analytics, Tables & UI sections.
 */
import ApexCharts from 'apexcharts';
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset } from '../core/cms-assets.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import { mountInstructorCrudPanel } from './instructor-crud.js';
import { downloadSvgCertificate } from './lms-certificate.js';
import {
    loadCmsState,
    upsertAuthor,
    deleteCourse,
    updateCourseStatus,
    duplicateCourse,
    upsertCourseEnrollmentRecord,
    deleteCourseEnrollmentRecord,
    slugifyText,
} from '../core/cms-store.js';
import {
    ROLE_PERMISSIONS,
    PERMISSION_LABELS,
    loadAppsState,
    getProjectProgress,
    formatBudgetCurrency,
} from '../core/apps-store.js';
import {
    PROJECT_STATUSES,
    statusBadge,
    priorityBadge,
    deadlineBadge,
    daysUntilDate,
    getBudgetMetrics,
    exportProjectsCsv,
} from './projects-ui.js';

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

    const posts = (loadCmsState().posts || []).filter((post) => post.status === 'published');
    const topPosts = [...posts].sort((a, b) => Number(b.views || 0) - Number(a.views || 0)).slice(0, 7);
    const topicCounts = new Map();
    posts.forEach((post) => topicCounts.set(post.category || 'Uncategorized', (topicCounts.get(post.category || 'Uncategorized') || 0) + 1));
    const topics = Array.from(topicCounts.entries()).sort((a, b) => b[1] - a[1]);

    if (trendEl && topPosts.length === 0) trendEl.innerHTML = '<div class="text-center text-muted py-5">Publish articles to see readership performance.</div>';
    if (sourceEl && topics.length === 0) sourceEl.innerHTML = '<div class="text-center text-muted py-5">Publish articles to see topic distribution.</div>';

    if (topPosts.length > 0) mountApex(trendEl, (t) => ({
        series: [{ name: 'Article reads', data: topPosts.map((post) => Number(post.views || 0)) }],
        chart: { type: 'bar', height: 300, toolbar: { show: false }, background: 'transparent', fontFamily: 'Inter, sans-serif' },
        colors: ['#6556DD'],
        plotOptions: { bar: { horizontal: true, borderRadius: 5, barHeight: '58%', distributed: true } },
        dataLabels: { enabled: true, formatter: (value) => Number(value).toLocaleString(), style: { colors: [t.text] } },
        xaxis: { categories: topPosts.map((post) => post.title.length > 32 ? `${post.title.slice(0, 29)}…` : post.title), labels: { style: { colors: t.muted } } },
        yaxis: { labels: { style: { colors: t.text } } },
        grid: { borderColor: t.grid, strokeDashArray: 4 },
        legend: { show: false },
        tooltip: { theme: t.dark ? 'dark' : 'light' },
    }));

    if (topics.length > 0) mountApex(sourceEl, (t) => ({
        series: topics.map(([, count]) => count),
        labels: topics.map(([name]) => name),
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
    let filterStatus = 'all';
    let filterCategory = 'all';
    let query = '';

    const render = () => {
        const state = loadCmsState();
        const courses = state.courses || [];
        const instMap = new Map((state.instructors || []).map((i) => [i.id, i]));
        const categories = Array.from(new Set(courses.map((c) => c.category).filter(Boolean)));
        const q = query.trim().toLowerCase();
        const filtered = courses.filter((c) => {
            if (filterLevel !== 'all' && c.level !== filterLevel) return false;
            if (filterStatus !== 'all' && (c.status || 'published') !== filterStatus) return false;
            if (filterCategory !== 'all' && c.category !== filterCategory) return false;
            const instructor = instMap.get(c.instructorId);
            if (q && !`${c.title} ${c.category} ${c.level} ${instructor?.name || ''}`.toLowerCase().includes(q)) return false;
            return true;
        });
        const publishedCount = courses.filter((c) => (c.status || 'published') === 'published').length;
        const draftCount = courses.filter((c) => c.status === 'draft').length;
        const archivedCount = courses.filter((c) => c.status === 'archived').length;

        root.innerHTML = `
            <section class="card border rounded-4 p-4 p-lg-5 mb-4" style="background:linear-gradient(120deg, var(--bg-subtle), var(--card-bg));">
                <div class="d-flex flex-wrap justify-content-between align-items-end gap-3">
                    <div><span class="small fw-bold text-primary text-uppercase">ADMIN CATALOG</span><h2 class="h3 fw-bold text-main mt-2 mb-1">Course portfolio</h2><p class="text-muted mb-0">Publish, clone, archive, and launch curriculum edits from one admin catalog.</p></div>
                    <div class="d-flex flex-wrap gap-2">
                        <a href="course-instructors.html" class="btn btn-outline-primary rounded-pill px-3"><i class="bi bi-person-badge me-1"></i>Instructors</a>
                        <a href="course-studio.html?tab=builder" class="btn btn-primary rounded-pill px-4"><i class="bi bi-plus-lg me-1"></i>Create course</a>
                    </div>
                </div>
                <div class="row g-3 mt-3">
                    <div class="col-6 col-lg-3"><div class="border rounded-4 bg-body p-3"><span class="small text-muted d-block">All courses</span><strong class="fs-4">${courses.length}</strong></div></div>
                    <div class="col-6 col-lg-3"><div class="border rounded-4 bg-body p-3"><span class="small text-muted d-block">Published</span><strong class="fs-4 text-success">${publishedCount}</strong></div></div>
                    <div class="col-6 col-lg-3"><div class="border rounded-4 bg-body p-3"><span class="small text-muted d-block">Drafts</span><strong class="fs-4 text-warning">${draftCount}</strong></div></div>
                    <div class="col-6 col-lg-3"><div class="border rounded-4 bg-body p-3"><span class="small text-muted d-block">Archived</span><strong class="fs-4 text-secondary">${archivedCount}</strong></div></div>
                </div>
            </section>

            <section class="card card-box border rounded-4 p-3 mb-4">
                <div class="row g-2 align-items-center">
                    <div class="col-lg-5"><div class="input-group input-group-sm"><span class="input-group-text"><i class="bi bi-search"></i></span><input type="search" id="catCourseSearch" class="form-control" placeholder="Search course, topic, or instructor..." value="${escapeHtml(query)}" aria-label="Search course portfolio"></div></div>
                    <div class="col-6 col-lg-2"><select id="catCourseCategoryFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter by discipline"><option value="all" ${filterCategory === 'all' ? 'selected' : ''}>All disciplines</option>${categories.map((cat) => `<option value="${escapeHtml(cat)}" ${filterCategory === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`).join('')}</select></div>
                    <div class="col-6 col-lg-3"><select id="catCourseStatusFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter by publication status"><option value="all" ${filterStatus === 'all' ? 'selected' : ''}>All publication states</option>${[['published', 'Published'], ['draft', 'Draft'], ['archived', 'Archived']].map(([value, label]) => `<option value="${value}" ${filterStatus === value ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
                    <div class="col-6 col-lg-2"><select id="catCourseLevelFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter by difficulty"><option value="all" ${filterLevel === 'all' ? 'selected' : ''}>All levels</option>${['Beginner', 'Intermediate', 'Advanced', 'All Levels'].map((level) => `<option value="${level}" ${filterLevel === level ? 'selected' : ''}>${level}</option>`).join('')}</select></div>
                </div>
            </section>

            <div class="row g-4" aria-live="polite">
                ${filtered.map((c) => {
                    const inst = instMap.get(c.instructorId);
                    const enrollmentCount = (state.enrollments || []).filter((record) => record.courseId === c.id && record.status !== 'cancelled').length;
                    const status = c.status || 'published';
                    const statusClass = status === 'published' ? 'bg-success-subtle text-success' : status === 'draft' ? 'bg-warning-subtle text-warning' : 'bg-secondary-subtle text-secondary';
                    const nextStatus = status === 'published' ? 'draft' : 'published';
                    const nextStatusLabel = status === 'published' ? 'Unpublish' : 'Publish';
                    return `
                    <div class="col-md-6 col-xl-4">
                        <div class="card card-box p-0 border rounded-4 overflow-hidden h-100 d-flex flex-column">
                            <img src="${escapeHtml(resolveCmsAsset(c.coverImage, 'gallery-item-01.jpg'))}" alt="${escapeHtml(c.title)}" class="w-100 object-fit-cover" style="height: 170px;">
                            <div class="p-4 d-flex flex-column flex-grow-1">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <span class="badge bg-primary-subtle text-primary rounded-pill">${escapeHtml(c.category)}</span>
                                    <span class="badge rounded-pill ${statusClass}">${escapeHtml(status)}</span>
                                </div>
                                <h3 class="h6 fw-bold text-main mb-2">${escapeHtml(c.title)}</h3>
                                <p class="text-muted small mb-3 flex-grow-1">${escapeHtml(c.description || c.summary || '')}</p>
                                <div class="d-flex align-items-center gap-2 mb-3">
                                    <img src="${escapeHtml(resolveCmsAsset(inst?.avatar, 'avatar-jane.jpg'))}" alt="${escapeHtml(inst?.name || 'Instructor')}" class="rounded-circle object-fit-cover" width="26" height="26">
                                    <span class="extra-small fw-semibold text-main">${escapeHtml(inst?.name || 'XIVIG Faculty')}</span>
                                    <span class="extra-small text-muted ms-auto"><i class="bi bi-people text-primary me-1"></i>${enrollmentCount} learners</span>
                                </div>
                                <div class="d-flex flex-wrap gap-2 pt-3 border-top">
                                    <a href="course-studio.html?id=${encodeURIComponent(c.id)}&amp;tab=builder" class="btn btn-primary btn-sm rounded-pill flex-grow-1"><i class="bi bi-pencil-square me-1"></i>Manage</a>
                                    <button type="button" class="btn btn-outline-primary btn-sm rounded-pill" data-cat-status="${escapeHtml(c.id)}|${nextStatus}" title="${nextStatusLabel}">${nextStatusLabel}</button>
                                    <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill" data-cat-duplicate="${escapeHtml(c.id)}" title="Clone course" aria-label="Duplicate ${escapeHtml(c.title)}"><i class="bi bi-copy"></i></button>
                                    <button type="button" class="btn btn-outline-danger btn-sm rounded-pill" data-cat-delete="${escapeHtml(c.id)}" title="Delete course" aria-label="Delete ${escapeHtml(c.title)}"><i class="bi bi-trash"></i></button>
                                    ${status === 'published' ? `<a href="academy-course.html?slug=${encodeURIComponent(c.slug || slugifyText(c.title))}" class="btn btn-outline-secondary btn-sm rounded-pill" title="Open public course page" aria-label="Preview ${escapeHtml(c.title)}"><i class="bi bi-box-arrow-up-right"></i></a>` : ''}
                                </div>
                            </div>
                        </div>
                    </div>`;
                }).join('') || `
                <div class="col-12">
                    <div class="card card-box border rounded-4 p-5 text-center">
                        <p class="text-muted mb-3">No courses match the selected filters.</p>
                        <div><button type="button" id="catClearFiltersBtn" class="btn btn-outline-primary btn-sm rounded-pill px-4">Reset filters</button></div>
                    </div>
                </div>`}
            </div>
        `;

        initRoundedSelects(root);
        const sEl = root.querySelector('#catCourseSearch');
        if (sEl) {
            sEl.addEventListener('input', (e) => {
                query = e.target.value;
                render();
                const restored = root.querySelector('#catCourseSearch');
                restored?.focus();
                restored?.setSelectionRange(query.length, query.length);
            });
        }
        root.querySelector('#catCourseCategoryFilter')?.addEventListener('change', (event) => { filterCategory = event.target.value; render(); });
        root.querySelector('#catCourseStatusFilter')?.addEventListener('change', (event) => { filterStatus = event.target.value; render(); });
        root.querySelector('#catCourseLevelFilter')?.addEventListener('change', (event) => { filterLevel = event.target.value; render(); });
        root.querySelector('#catClearFiltersBtn')?.addEventListener('click', () => { filterLevel = 'all'; filterStatus = 'all'; filterCategory = 'all'; query = ''; render(); });

        root.querySelectorAll('[data-cat-status]').forEach((btn) => btn.addEventListener('click', () => {
            const [courseId, next] = btn.dataset.catStatus.split('|');
            try {
                const updated = updateCourseStatus(courseId, next);
                NotificationService.toast(`"${updated.title}" marked ${updated.status}.`, 'success');
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Status update failed.', 'error');
            }
        }));

        root.querySelectorAll('[data-cat-duplicate]').forEach((btn) => btn.addEventListener('click', () => {
            try {
                const cloned = duplicateCourse(btn.dataset.catDuplicate);
                NotificationService.toast(`Created draft copy "${cloned.title}".`, 'success');
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Could not clone course.', 'error');
            }
        }));

        root.querySelectorAll('[data-cat-delete]').forEach((btn) => btn.addEventListener('click', async () => {
            const course = courses.find((c) => c.id === btn.dataset.catDelete);
            const result = await NotificationService.confirm('Delete course?', `Remove "${course?.title || 'this course'}" and its enrollment records?`);
            if (!result?.isConfirmed) return;
            try {
                deleteCourse(btn.dataset.catDelete);
                NotificationService.toast(`Course "${course?.title || ''}" deleted.`, 'success');
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Could not delete course.', 'error');
            }
        }));
    };

    render();
    window.addEventListener('xivig:cms-change', render);
}

export function initCourseInstructorsPage() {
    const root = document.getElementById('courseInstructorsRoot');
    if (!root) return;
    mountInstructorCrudPanel(root, { showHeader: true });
}

export function initCourseStudentsPage() {
    const root = document.getElementById('courseStudentsRoot');
    if (!root) return;
    let editingId = '';
    let query = '';
    let statusFilter = 'all';
    let courseFilter = 'all';
    const csvCell = (val) => {
        const s = String(val ?? '');
        const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
        return `"${safe.replace(/"/g, '""')}"`;
    };
    const render = () => {
        const state = loadCmsState();
        const courses = state.courses || [];
        const courseMap = new Map(courses.map((course) => [course.id, course]));
        const instructorMap = new Map((state.instructors || []).map((inst) => [inst.id, inst]));
        const enrollments = state.enrollments || [];
        const editing = enrollments.find((record) => record.id === editingId);
        const filtered = enrollments.filter((record) => {
            if (statusFilter !== 'all' && record.status !== statusFilter) return false;
            if (courseFilter !== 'all' && record.courseId !== courseFilter) return false;
            return `${record.name} ${record.email} ${courseMap.get(record.courseId)?.title || ''}`.toLowerCase().includes(query.toLowerCase());
        });
        const counts = {
            active: enrollments.filter((record) => record.status === 'active').length,
            requests: enrollments.filter((record) => record.status === 'requested').length,
            completed: enrollments.filter((record) => record.status === 'completed').length,
            certificates: enrollments.filter((record) => Boolean(record.certificateId)).length,
        };
        root.innerHTML = `<div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4"><div><span class="text-primary fw-semibold small text-uppercase">Learning operations</span><h2 class="h3 fw-bold text-main mt-1 mb-1">Learners &amp; enrollments</h2><p class="text-muted mb-0">Review enrollment requests, approve learners, update progress, and issue certificates.</p></div><div class="d-flex flex-wrap gap-2"><button type="button" id="exportEnrollmentsCsv" class="btn btn-outline-secondary rounded-pill px-3"><i class="bi bi-download me-1"></i>Export CSV</button><a href="course-studio.html?tab=builder" class="btn btn-outline-primary rounded-pill px-3"><i class="bi bi-plus-lg me-1"></i>Manage courses</a></div></div>
            <div class="row g-3 mb-4">${[['Active learners', counts.active, 'success'], ['New requests', counts.requests, 'info'], ['Completed', counts.completed, 'primary'], ['Certificates', counts.certificates, 'warning']].map(([label, value, color]) => `<div class="col-6 col-xl-3"><div class="card card-box border rounded-4 h-100"><div class="card-body py-3"><span class="small text-muted">${label}</span><div class="fs-4 fw-bold text-${color}">${value}</div></div></div></div>`).join('')}</div>
            <div class="row g-4 align-items-start"><div class="col-xl-8"><section class="card card-box border rounded-4 overflow-hidden"><div class="card-header bg-transparent d-flex flex-wrap justify-content-between align-items-center gap-3 px-4 py-3"><div><h3 class="h6 fw-bold mb-1">Enrollment registry</h3><p class="small text-muted mb-0">${filtered.length} of ${enrollments.length} learner records</p></div><div class="d-flex flex-wrap gap-2"><select id="enrollmentCourseFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter by course"><option value="all" ${courseFilter === 'all' ? 'selected' : ''}>All courses</option>${courses.map((course) => `<option value="${escapeHtml(course.id)}" ${courseFilter === course.id ? 'selected' : ''}>${escapeHtml(course.title.slice(0, 32))}</option>`).join('')}</select><select id="enrollmentStatusFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter enrollments"><option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All statuses</option>${['requested', 'active', 'paused', 'completed', 'cancelled'].map((status) => `<option value="${status}" ${statusFilter === status ? 'selected' : ''}>${status[0].toUpperCase() + status.slice(1)}</option>`).join('')}</select><input id="enrollmentSearch" class="form-control form-control-sm" type="search" placeholder="Search learners" value="${escapeHtml(query)}" aria-label="Search learners"></div></div><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr><th class="ps-4">Learner</th><th>Course</th><th>Status</th><th>Progress</th><th>Assessment</th><th>Certificate</th><th class="text-end pe-4">Actions</th></tr></thead><tbody>${filtered.map((record) => `<tr><td class="ps-4"><div class="fw-semibold text-main">${escapeHtml(record.name)}</div><div class="small text-muted">${escapeHtml(record.email)}</div></td><td class="small">${escapeHtml(courseMap.get(record.courseId)?.title || 'Course removed')}</td><td><span class="badge rounded-pill ${record.status === 'completed' ? 'bg-success-subtle text-success' : record.status === 'active' ? 'bg-primary-subtle text-primary' : record.status === 'requested' ? 'bg-info-subtle text-info' : 'bg-secondary-subtle text-secondary'}">${escapeHtml(record.status)}</span></td><td><div class="d-flex align-items-center gap-2"><div class="progress flex-grow-1" style="min-width:70px;height:6px"><div class="progress-bar ${record.progress === 100 ? 'bg-success' : 'bg-primary'}" style="width:${record.progress}%"></div></div><span class="small fw-semibold">${record.progress}%</span></div></td><td class="small">${record.score === null || record.score === undefined ? '—' : `${record.score}%`}</td><td class="small">${record.certificateId ? `<button type="button" class="btn btn-link btn-sm p-0 text-success text-decoration-none" data-enrollment-cert="${escapeHtml(record.id)}" title="${escapeHtml(record.certificateId)}"><i class="bi bi-award me-1"></i>Issued</button>` : '—'}</td><td class="text-end pe-4 text-nowrap">${record.status === 'requested' || record.status === 'paused' ? `<button type="button" class="btn btn-sm btn-outline-success rounded-pill me-1" data-enrollment-approve="${escapeHtml(record.id)}" title="Approve enrollment">Approve</button>` : record.status === 'active' ? `<button type="button" class="btn btn-sm btn-outline-primary rounded-pill me-1" data-enrollment-complete="${escapeHtml(record.id)}" title="Complete and issue certificate">Complete</button>` : ''}<button type="button" class="btn btn-sm btn-outline-primary rounded-pill me-1" data-enrollment-edit="${escapeHtml(record.id)}" aria-label="Edit ${escapeHtml(record.name)}"><i class="bi bi-pencil"></i></button><button type="button" class="btn btn-sm btn-outline-danger rounded-pill" data-enrollment-delete="${escapeHtml(record.id)}" aria-label="Delete enrollment for ${escapeHtml(record.name)}"><i class="bi bi-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="7" class="text-center text-muted py-5">No enrollments match this view. <button type="button" id="resetEnrollmentFilters" class="btn btn-link btn-sm px-1">Reset filters</button></td></tr>'}</tbody></table></div></section></div>
            <div class="col-xl-4"><section class="card card-box border rounded-4"><div class="card-header bg-transparent py-3 px-4"><h3 class="h6 fw-bold mb-0">${editing ? 'Edit learner record' : 'Add enrollment'}</h3></div><div class="card-body p-4"><form id="enrollmentForm" class="d-grid gap-3"><input type="hidden" name="id" value="${escapeHtml(editing?.id || '')}"><div><label class="form-label" for="learnerName">Learner name</label><input class="form-control" id="learnerName" name="name" maxlength="80" value="${escapeHtml(editing?.name || '')}" required></div><div><label class="form-label" for="learnerEmail">Email</label><input class="form-control" id="learnerEmail" name="email" type="email" maxlength="160" value="${escapeHtml(editing?.email || '')}" required></div><div><label class="form-label" for="learnerCourse">Course</label><select class="form-select" id="learnerCourse" name="courseId" required>${courses.map((course) => `<option value="${escapeHtml(course.id)}" ${editing?.courseId === course.id ? 'selected' : ''}>${escapeHtml(course.title)}</option>`).join('')}</select></div><div><label class="form-label" for="learnerStatus">Enrollment status</label><select class="form-select" id="learnerStatus" name="status">${['requested', 'active', 'paused', 'completed', 'cancelled'].map((status) => `<option value="${status}" ${(editing?.status || 'requested') === status ? 'selected' : ''}>${status[0].toUpperCase() + status.slice(1)}</option>`).join('')}</select></div><div class="row g-2"><div class="col-6"><label class="form-label" for="learnerProgress">Progress (%)</label><input class="form-control" id="learnerProgress" name="progress" type="number" min="0" max="100" value="${Number(editing?.progress) || 0}"></div><div class="col-6"><label class="form-label" for="learnerScore">Assessment (%)</label><input class="form-control" id="learnerScore" name="score" type="number" min="0" max="100" value="${editing?.score ?? ''}"></div></div><div><label class="form-label" for="learnerCertificate">Certificate ID</label><input class="form-control" id="learnerCertificate" name="certificateId" maxlength="48" value="${escapeHtml(editing?.certificateId || '')}" placeholder="Issued automatically on completion"></div><div class="d-flex gap-2"><button type="submit" class="btn btn-primary rounded-pill px-4">${editing ? 'Save learner' : 'Add enrollment'}</button>${editing ? '<button type="button" id="cancelEnrollmentEdit" class="btn btn-outline-secondary rounded-pill">Cancel</button>' : ''}</div></form><p class="small text-muted mt-3 mb-0">Enrollment records and certificates are stored in this browser CMS demo.</p></div></section></div></div>`;

        initRoundedSelects(root);
        root.querySelector('#enrollmentCourseFilter')?.addEventListener('change', (event) => { courseFilter = event.target.value; render(); });
        root.querySelector('#enrollmentStatusFilter')?.addEventListener('change', (event) => { statusFilter = event.target.value; render(); });
        root.querySelector('#enrollmentSearch')?.addEventListener('input', (event) => { query = event.target.value; render(); const input = root.querySelector('#enrollmentSearch'); input?.focus(); input?.setSelectionRange(query.length, query.length); });
        root.querySelector('#resetEnrollmentFilters')?.addEventListener('click', () => { query = ''; statusFilter = 'all'; courseFilter = 'all'; render(); });
        root.querySelector('#cancelEnrollmentEdit')?.addEventListener('click', () => { editingId = ''; render(); });
        root.querySelector('#learnerStatus')?.addEventListener('change', (event) => {
            if (event.target.value === 'completed') {
                const progInput = root.querySelector('#learnerProgress');
                if (progInput) progInput.value = '100';
            }
        });
        root.querySelector('#exportEnrollmentsCsv')?.addEventListener('click', () => {
            const rows = [
                ['Learner Name', 'Email', 'Course', 'Status', 'Progress (%)', 'Score (%)', 'Certificate ID'],
                ...filtered.map((rec) => [
                    rec.name,
                    rec.email,
                    courseMap.get(rec.courseId)?.title || rec.courseId,
                    rec.status,
                    rec.progress,
                    rec.score ?? '',
                    rec.certificateId || '',
                ]),
            ];
            const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
            const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
            const link = document.createElement('a');
            link.href = url;
            link.download = 'xivig-academy-enrollments.csv';
            link.click();
            URL.revokeObjectURL(url);
        });
        root.querySelector('#enrollmentForm')?.addEventListener('submit', (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            try {
                const saved = upsertCourseEnrollmentRecord({ id: data.get('id'), name: data.get('name'), email: data.get('email'), courseId: data.get('courseId'), status: data.get('status'), progress: data.get('progress'), score: data.get('score'), certificateId: data.get('certificateId') });
                editingId = '';
                NotificationService.toast(`Enrollment for ${saved.name} saved.`, 'success');
                render();
            } catch (error) {
                NotificationService.toast(error.message || 'Enrollment could not be saved.', 'error');
            }
        });
        root.querySelectorAll('[data-enrollment-approve]').forEach((btn) => btn.addEventListener('click', () => {
            const rec = enrollments.find((r) => r.id === btn.dataset.enrollmentApprove);
            if (!rec) return;
            const saved = upsertCourseEnrollmentRecord({ ...rec, status: 'active' });
            NotificationService.toast(`${saved.name} approved and activated.`, 'success');
            render();
        }));
        root.querySelectorAll('[data-enrollment-complete]').forEach((btn) => btn.addEventListener('click', () => {
            const rec = enrollments.find((r) => r.id === btn.dataset.enrollmentComplete);
            if (!rec) return;
            const saved = upsertCourseEnrollmentRecord({ ...rec, status: 'completed', progress: 100 });
            NotificationService.toast(`Completed "${courseMap.get(saved.courseId)?.title || 'course'}" & issued ${saved.certificateId}.`, 'success');
            render();
        }));
        root.querySelectorAll('[data-enrollment-cert]').forEach((btn) => btn.addEventListener('click', () => {
            const rec = enrollments.find((r) => r.id === btn.dataset.enrollmentCert);
            const course = rec ? courseMap.get(rec.courseId) : null;
            if (!rec || !course) return;
            downloadSvgCertificate(course, instructorMap.get(course.instructorId), rec.name, rec.certificateId, rec.score);
            NotificationService.toast(`Downloaded certificate ${rec.certificateId}.`, 'success');
        }));
        root.querySelectorAll('[data-enrollment-edit]').forEach((button) => button.addEventListener('click', () => { editingId = button.dataset.enrollmentEdit; render(); }));
        root.querySelectorAll('[data-enrollment-delete]').forEach((button) => button.addEventListener('click', async () => { const result = await NotificationService.confirm('Delete this enrollment?', 'The learner record will be removed from this course.'); if (result?.isConfirmed) { deleteCourseEnrollmentRecord(button.dataset.enrollmentDelete); if (editingId === button.dataset.enrollmentDelete) editingId = ''; render(); } }));
    };
    const onCmsChange = () => {
        const focusedInsideForm = root.querySelector('#enrollmentForm')?.contains(document.activeElement);
        if (!focusedInsideForm) render();
    };
    render();
    window.addEventListener('xivig:cms-change', onCmsChange);
}

/* ============================================================================
 * 3. PROJECTS: Interactive Portfolio Timeline & Live Budget Reports
 * ========================================================================== */
function toEpochMs(dateStr, fallbackMs) {
    if (!dateStr) return fallbackMs;
    const ms = new Date(`${dateStr}T00:00:00`).getTime();
    return Number.isNaN(ms) ? fallbackMs : ms;
}

export function initProjectTimelinePage() {
    const root = document.getElementById('projectTimelineRoot');
    if (!root) return;

    let statusFilter = 'all';
    let query = '';

    const render = () => {
        const projects = loadAppsState().projects || [];
        const q = query.trim().toLowerCase();
        const filtered = projects.filter((p) => {
            if (statusFilter !== 'all' && p.status !== statusFilter) return false;
            if (q && !`${p.name} ${p.client} ${p.category || ''}`.toLowerCase().includes(q)) return false;
            return true;
        });

        const nowMs = Date.now();
        const minMs = filtered.length
            ? Math.min(...filtered.map((p) => toEpochMs(p.startDate, nowMs - 14 * 86400000)))
            : nowMs - 14 * 86400000;
        const maxMs = filtered.length
            ? Math.max(...filtered.map((p) => toEpochMs(p.deadline, nowMs + 30 * 86400000)))
            : nowMs + 30 * 86400000;
        const spanMs = Math.max(86400000 * 7, maxMs - minMs);
        const todayPct = Math.max(0, Math.min(100, Math.round(((nowMs - minMs) / spanMs) * 100)));

        const upcomingMilestones = projects
            .flatMap((p) => (p.milestones || []).filter((m) => !m.done).map((m) => ({
                projectId: p.id,
                projectName: p.name,
                status: p.status,
                title: m.title,
                dueDate: m.dueDate || p.deadline,
                daysLeft: daysUntilDate(m.dueDate || p.deadline),
            })))
            .sort((a, b) => String(a.dueDate || '').localeCompare(String(b.dueDate || '')));

        const overdueCount = upcomingMilestones.filter((m) => m.daysLeft !== null && m.daysLeft < 0).length;
        const dueSoonCount = upcomingMilestones.filter((m) => m.daysLeft !== null && m.daysLeft >= 0 && m.daysLeft <= 7).length;
        const avgPct = projects.length
            ? Math.round(projects.reduce((acc, p) => acc + getProjectProgress(p).percent, 0) / projects.length)
            : 0;

        root.innerHTML = `
            <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span class="text-primary fw-semibold small text-uppercase">Delivery schedule</span>
                    <h2 class="h3 fw-bold text-main mt-1 mb-1">Portfolio delivery timeline</h2>
                    <p class="text-muted mb-0">Date-anchored Gantt spans, milestone checkpoints, and upcoming delivery deadlines across all initiatives.</p>
                </div>
                <div class="d-flex flex-wrap gap-2">
                    <a href="project-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-briefcase me-1"></i>Project List</a>
                    <a href="project-reports.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-bar-chart-line me-1"></i>Budget &amp; Reports</a>
                    <a href="project-add.html" class="btn btn-primary btn-sm rounded-pill px-3"><i class="bi bi-plus-lg me-1"></i>New Project</a>
                </div>
            </div>

            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Active Roadmaps</div><div class="fs-22 fw-bold text-main mt-1">${projects.length}</div><div class="fs-11 text-muted">${projects.filter((p) => p.status === 'Active').length} currently in flight</div></div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Open Milestones</div><div class="fs-22 fw-bold text-primary mt-1">${upcomingMilestones.length}</div><div class="fs-11 text-muted">${dueSoonCount} due within 7 days</div></div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Overdue / Flagged</div><div class="fs-22 fw-bold ${overdueCount ? 'text-danger' : 'text-success'} mt-1">${overdueCount}</div><div class="fs-11 text-muted">${projects.filter((p) => p.status === 'At Risk').length} projects at risk</div></div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Average Completion</div><div class="fs-22 fw-bold text-success mt-1">${avgPct}%</div><div class="fs-11 text-muted">Across all milestones</div></div></div></div>
            </div>

            <div class="row g-4 align-items-start">
                <div class="col-xl-8">
                    <div class="card card-box border rounded-4 p-4">
                        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                            <div class="d-flex flex-wrap gap-1" role="group" aria-label="Filter timeline by status">
                                ${['all', ...PROJECT_STATUSES].map((st) => `<button type="button" class="btn btn-sm rounded-pill px-3 ${statusFilter === st ? 'btn-primary' : 'btn-outline-secondary'}" data-tl-status="${escapeHtml(st)}">${st === 'all' ? 'All' : escapeHtml(st)}</button>`).join('')}
                            </div>
                            <div class="input-group input-group-sm" style="width: 220px;">
                                <span class="input-group-text"><i class="bi bi-search"></i></span>
                                <input type="search" id="prjTimelineSearch" class="form-control" placeholder="Search roadmap..." value="${escapeHtml(query)}">
                            </div>
                        </div>

                        <div class="d-flex justify-content-between fs-11 text-muted mb-2 px-1">
                            <span>Window Start: <strong>${new Date(minMs).toISOString().slice(0, 10)}</strong></span>
                            <span class="text-primary fw-semibold">Today marker (${todayPct}%)</span>
                            <span>Window End: <strong>${new Date(maxMs).toISOString().slice(0, 10)}</strong></span>
                        </div>

                        <div class="d-flex flex-column gap-3">
                            ${filtered.map((p) => {
                                const prog = getProjectProgress(p);
                                const sMs = toEpochMs(p.startDate, minMs);
                                const eMs = Math.max(sMs + 86400000 * 3, toEpochMs(p.deadline, maxMs));
                                const leftPct = Math.max(0, Math.min(88, Math.round(((sMs - minMs) / spanMs) * 100)));
                                const widthPct = Math.max(12, Math.min(100 - leftPct, Math.round(((eMs - sMs) / spanMs) * 100)));
                                const barColor = p.status === 'Completed' ? 'bg-success' : p.status === 'At Risk' ? 'bg-danger' : 'bg-primary';
                                return `
                                <div class="p-3 rounded-4 border bg-body">
                                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                        <div class="d-flex flex-wrap align-items-center gap-2">
                                            <a href="project-details.html?id=${encodeURIComponent(p.id)}" class="fw-bold text-main text-decoration-none small">${escapeHtml(p.name)}</a>
                                            <span class="badge bg-secondary-subtle text-main rounded-pill">${escapeHtml(p.client)}</span>
                                            ${priorityBadge(p.priority)}
                                            ${statusBadge(p.status)}
                                        </div>
                                        <div class="d-flex align-items-center gap-2 extra-small text-muted">
                                            <span>${escapeHtml(p.startDate || '')} &rarr; ${escapeHtml(p.deadline)}</span>
                                            ${deadlineBadge(p)}
                                            <a href="project-edit.html?id=${encodeURIComponent(p.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-0" aria-label="Edit ${escapeHtml(p.name)}"><i class="bi bi-pencil"></i></a>
                                        </div>
                                    </div>
                                    <div class="position-relative rounded-pill overflow-hidden border" style="height: 24px; background: var(--bg-subtle);">
                                        <div class="position-absolute top-0 bottom-0" style="left: ${todayPct}%; width: 2px; background: var(--bs-warning); z-index: 2; opacity: 0.7;" title="Today"></div>
                                        <div class="position-absolute top-0 bottom-0 rounded-pill d-flex align-items-center px-3 text-white extra-small fw-bold ${barColor}" style="left: ${leftPct}%; width: ${widthPct}%;">
                                            <span class="text-truncate">${prog.completed}/${prog.total} milestones (${prog.percent}%)</span>
                                        </div>
                                    </div>
                                </div>`;
                            }).join('') || '<p class="text-muted small py-4 text-center mb-0">No initiatives match the current timeline filters.</p>'}
                        </div>
                    </div>
                </div>

                <div class="col-xl-4">
                    <div class="card card-box border rounded-4 p-4">
                        <div class="d-flex justify-content-between align-items-center mb-3">
                            <div>
                                <h3 class="h6 fw-bold text-main mb-0">Upcoming Checkpoints</h3>
                                <small class="text-muted extra-small">Next open milestones across portfolio</small>
                            </div>
                            <span class="badge rounded-pill bg-primary-subtle text-primary">${upcomingMilestones.length}</span>
                        </div>
                        <div class="d-flex flex-column gap-2">
                            ${upcomingMilestones.slice(0, 8).map((ms) => `
                                <a href="project-details.html?id=${encodeURIComponent(ms.projectId)}" class="p-3 rounded-3 border text-decoration-none d-block" style="background: var(--bg-subtle);">
                                    <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                                        <strong class="small text-main">${escapeHtml(ms.title)}</strong>
                                        <span class="badge rounded-pill ${ms.daysLeft !== null && ms.daysLeft < 0 ? 'bg-danger-subtle text-danger' : 'bg-info-subtle text-info'} fs-11 flex-shrink-0">${escapeHtml(ms.dueDate || 'TBD')}</span>
                                    </div>
                                    <span class="extra-small text-muted d-block">${escapeHtml(ms.projectName)}</span>
                                </a>
                            `).join('') || '<p class="text-muted small mb-0">All portfolio milestones are complete.</p>'}
                        </div>
                    </div>
                </div>
            </div>
        `;

        root.querySelector('#prjTimelineSearch')?.addEventListener('input', (e) => {
            query = e.target.value;
            render();
            const restored = root.querySelector('#prjTimelineSearch');
            if (restored) {
                restored.focus();
                restored.setSelectionRange(restored.value.length, restored.value.length);
            }
        });
        root.querySelectorAll('[data-tl-status]').forEach((btn) => btn.addEventListener('click', () => {
            statusFilter = btn.dataset.tlStatus || 'all';
            render();
        }));
    };

    const onAppsChange = (e) => {
        if (e.detail?.domain === 'projects' && !root.contains(document.activeElement)) render();
    };
    render();
    window.addEventListener('xivig:apps-change', onAppsChange);
}

export function initProjectReportsPage() {
    const root = document.getElementById('projectReportsRoot');
    if (!root) {
        const legacyChart = document.getElementById('projectBudgetChart');
        if (!legacyChart) return;
        return;
    }

    let statusFilter = 'all';

    const render = () => {
        const allProjects = loadAppsState().projects || [];
        const filtered = statusFilter === 'all'
            ? allProjects
            : allProjects.filter((p) => p.status === statusFilter);

        const totalAllocated = filtered.reduce((acc, p) => acc + getBudgetMetrics(p).allocated, 0);
        const totalSpent = filtered.reduce((acc, p) => acc + getBudgetMetrics(p).spent, 0);
        const totalRemaining = Math.max(0, totalAllocated - totalSpent);
        const burnPct = totalAllocated > 0 ? Math.round((totalSpent / totalAllocated) * 100) : 0;
        const totalMs = filtered.reduce((acc, p) => acc + (p.milestones || []).length, 0);
        const doneMs = filtered.reduce((acc, p) => acc + (p.milestones || []).filter((m) => m.done).length, 0);
        const milestoneRate = totalMs > 0 ? Math.round((doneMs / totalMs) * 100) : 0;

        root.innerHTML = `
            <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span class="text-primary fw-semibold small text-uppercase">Financial &amp; delivery telemetry</span>
                    <h2 class="h3 fw-bold text-main mt-1 mb-1">Project budget &amp; performance reports</h2>
                    <p class="text-muted mb-0">Live portfolio burn metrics, initiative variance analysis, and milestone delivery adherence.</p>
                </div>
                <div class="d-flex flex-wrap gap-2">
                    <a href="project-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-briefcase me-1"></i>Project List</a>
                    <a href="project-timeline.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-calendar-range me-1"></i>Timeline</a>
                    <button type="button" id="prjReportsExportBtn" class="btn btn-outline-primary btn-sm rounded-pill px-3"><i class="bi bi-download me-1"></i>Export CSV Report</button>
                </div>
            </div>

            <div class="row g-3 mb-4">
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">ALLOCATED</span><div class="stat-card__icon stat-card__icon--primary"><i class="bi bi-wallet2"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${formatBudgetCurrency(totalAllocated)}</h3><div class="stat-card__label">Across ${filtered.length} initiatives</div></div></div></div></div>
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">UTILIZED</span><div class="stat-card__icon stat-card__icon--emerald"><i class="bi bi-cash-coin"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${formatBudgetCurrency(totalSpent)}</h3><div class="stat-card__label">${burnPct}% budget burn rate</div></div></div></div></div>
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">REMAINING RUNWAY</span><div class="stat-card__icon stat-card__icon--cyan"><i class="bi bi-piggy-bank"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${formatBudgetCurrency(totalRemaining)}</h3><div class="stat-card__label">${Math.max(0, 100 - burnPct)}% headroom available</div></div></div></div></div>
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">MILESTONE RATE</span><div class="stat-card__icon stat-card__icon--warning"><i class="bi bi-check2-circle"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${milestoneRate}%</h3><div class="stat-card__label">${doneMs}/${totalMs} milestones delivered</div></div></div></div></div>
            </div>

            <div class="card card-box border rounded-4 p-3 mb-4">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div class="d-flex flex-wrap gap-1" role="group" aria-label="Filter report by status">
                        ${['all', ...PROJECT_STATUSES].map((st) => `<button type="button" class="btn btn-sm rounded-pill px-3 ${statusFilter === st ? 'btn-primary' : 'btn-outline-secondary'}" data-rpt-status="${escapeHtml(st)}">${st === 'all' ? 'All Initiatives' : escapeHtml(st)}</button>`).join('')}
                    </div>
                    <span class="extra-small text-muted">Live synchronized with Projects store</span>
                </div>
            </div>

            <div class="row g-4 mb-4">
                <div class="col-lg-8">
                    <div class="card card-box border rounded-4 p-4 h-100">
                        <h3 class="h6 fw-bold text-main mb-1">Allocated vs Utilized Budget by Initiative</h3>
                        <p class="text-muted extra-small mb-3">Computed live from project budget and utilized spend records</p>
                        <div id="projectBudgetChart" style="min-height: 320px;"></div>
                    </div>
                </div>
                <div class="col-lg-4">
                    <div class="card card-box border rounded-4 p-4 h-100">
                        <h3 class="h6 fw-bold text-main mb-1">Portfolio Budget by Status</h3>
                        <p class="text-muted extra-small mb-3">Allocation share across delivery states</p>
                        <div id="projectStatusChart" style="min-height: 320px;"></div>
                    </div>
                </div>
            </div>

            <div class="card card-box border rounded-4 overflow-hidden">
                <div class="card-header bg-transparent d-flex flex-wrap justify-content-between align-items-center gap-2 px-4 py-3">
                    <div>
                        <h3 class="h6 fw-bold text-main mb-0">Program Financial &amp; Delivery Breakdown</h3>
                        <small class="text-muted extra-small">Click any initiative to inspect milestones or update spend allocation</small>
                    </div>
                    <a href="project-add.html" class="btn btn-outline-primary btn-sm rounded-pill px-3"><i class="bi bi-plus-lg me-1"></i>New Project</a>
                </div>
                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0">
                        <thead>
                            <tr>
                                <th class="ps-4">Initiative</th>
                                <th>Status</th>
                                <th>Priority</th>
                                <th class="text-end">Allocated</th>
                                <th class="text-end">Utilized</th>
                                <th class="text-end">Remaining</th>
                                <th>Burn Rate</th>
                                <th>Progress</th>
                                <th>Deadline</th>
                                <th class="text-end pe-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filtered.map((p) => {
                                const fin = getBudgetMetrics(p);
                                const prog = getProjectProgress(p);
                                return `
                                <tr>
                                    <td class="ps-4">
                                        <a href="project-details.html?id=${encodeURIComponent(p.id)}" class="fw-bold text-main text-decoration-none d-block">${escapeHtml(p.name)}</a>
                                        <span class="extra-small text-muted">${escapeHtml(p.client)} &bull; ${escapeHtml(p.category || 'Engineering')}</span>
                                    </td>
                                    <td>${statusBadge(p.status)}</td>
                                    <td>${priorityBadge(p.priority)}</td>
                                    <td class="text-end fw-semibold text-main">${formatBudgetCurrency(fin.allocated)}</td>
                                    <td class="text-end text-main">${formatBudgetCurrency(fin.spent)}</td>
                                    <td class="text-end ${fin.remaining === 0 ? 'text-danger fw-semibold' : 'text-success'}">${formatBudgetCurrency(fin.remaining)}</td>
                                    <td style="min-width: 110px;">
                                        <div class="d-flex align-items-center gap-2">
                                            <div class="progress flex-grow-1" style="height: 6px;"><div class="progress-bar ${fin.burnPct > 90 ? 'bg-danger' : 'bg-success'}" style="width: ${fin.burnPct}%;"></div></div>
                                            <span class="fs-11 fw-semibold">${fin.burnPct}%</span>
                                        </div>
                                    </td>
                                    <td style="min-width: 100px;">
                                        <div class="d-flex align-items-center gap-2">
                                            <div class="progress flex-grow-1" style="height: 6px;"><div class="progress-bar bg-primary" style="width: ${prog.percent}%;"></div></div>
                                            <span class="fs-11 fw-semibold">${prog.percent}%</span>
                                        </div>
                                    </td>
                                    <td class="fs-12 text-nowrap">${escapeHtml(p.deadline)}<div>${deadlineBadge(p)}</div></td>
                                    <td class="text-end pe-4 text-nowrap">
                                        <a href="project-edit.html?id=${encodeURIComponent(p.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-2" aria-label="Edit ${escapeHtml(p.name)}"><i class="bi bi-pencil"></i></a>
                                    </td>
                                </tr>`;
                            }).join('') || '<tr><td colspan="10" class="text-center text-muted py-5">No project financials in this status filter.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        mountApex(root.querySelector('#projectBudgetChart'), (t) => ({
            series: [
                { name: 'Allocated Budget ($k)', data: filtered.map((p) => Number((getBudgetMetrics(p).allocated / 1000).toFixed(1))) },
                { name: 'Utilized Spend ($k)', data: filtered.map((p) => Number((getBudgetMetrics(p).spent / 1000).toFixed(1))) },
            ],
            chart: { type: 'bar', height: 320, toolbar: { show: false }, background: 'transparent', fontFamily: 'Inter, sans-serif' },
            colors: ['#4059E8', '#10B981'],
            plotOptions: { bar: { borderRadius: 6, columnWidth: '48%' } },
            dataLabels: { enabled: false },
            xaxis: { categories: filtered.map((p) => p.name.slice(0, 22)), labels: { style: { colors: t.muted } } },
            yaxis: { labels: { style: { colors: t.muted } } },
            grid: { borderColor: t.grid, strokeDashArray: 4 },
            legend: { labels: { colors: t.text } },
            tooltip: { theme: t.dark ? 'dark' : 'light' },
        }));

        const statusTotals = PROJECT_STATUSES.map((st) => ({
            status: st,
            total: Math.round(allProjects.filter((p) => p.status === st).reduce((acc, p) => acc + getBudgetMetrics(p).allocated, 0) / 1000),
        })).filter((item) => item.total > 0);

        mountApex(root.querySelector('#projectStatusChart'), (t) => ({
            series: statusTotals.length ? statusTotals.map((s) => s.total) : [1],
            labels: statusTotals.length ? statusTotals.map((s) => `${s.status} ($k)`) : ['No Data'],
            chart: { type: 'donut', height: 320, background: 'transparent', fontFamily: 'Inter, sans-serif' },
            colors: ['#4059E8', '#EF4444', '#64748B', '#10B981'],
            stroke: { width: 2, colors: [t.surface] },
            legend: { position: 'bottom', labels: { colors: t.text } },
            tooltip: { theme: t.dark ? 'dark' : 'light' },
        }));

        root.querySelectorAll('[data-rpt-status]').forEach((btn) => btn.addEventListener('click', () => {
            statusFilter = btn.dataset.rptStatus || 'all';
            render();
        }));
        root.querySelector('#prjReportsExportBtn')?.addEventListener('click', () => {
            exportProjectsCsv(filtered, 'xivig-project-budget-report.csv');
            NotificationService.toast(`Exported ${filtered.length} initiative financials.`, 'success');
        });
    };

    const onAppsChange = (e) => {
        if (e.detail?.domain === 'projects' && !root.contains(document.activeElement)) render();
    };
    render();
    window.addEventListener('xivig:apps-change', onAppsChange);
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
