/**
 * XIVIG Content Management UI (Blog List, Blog Detail, Blog Studio & Media Optimizer)
 */

import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset, CMS_AVATAR_OPTIONS } from '../core/cms-assets.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import { isFavoritePage, toggleFavoritePage } from '../core/navigation-state.js';
import {
    CMS_AUTOSAVE_KEY,
    slugifyText,
    renderSafeMarkdown,
    loadCmsState,
    promoteScheduledPosts,
    upsertBlogPost,
    deleteBlogPost,
    restorePostRevision,
    upsertAuthor,
    addMediaAsset,
} from '../core/cms-store.js';

const AVATAR_PRESETS = CMS_AVATAR_OPTIONS;

function formatDateTime(tsOrIso) {
    if (!tsOrIso) return '—';
    const d = new Date(tsOrIso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatShortDate(tsOrIso) {
    if (!tsOrIso) return 'Draft';
    const d = new Date(tsOrIso);
    if (Number.isNaN(d.getTime())) return 'Draft';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function renderStatusPill(status) {
    const map = {
        published: { cls: 'bg-success-subtle text-success', icon: 'bi-check-circle-fill', label: 'Published' },
        scheduled: { cls: 'bg-info-subtle text-info', icon: 'bi-clock-fill', label: 'Scheduled' },
        draft: { cls: 'bg-warning-subtle text-warning', icon: 'bi-pencil-fill', label: 'Draft' },
    };
    const cfg = map[status] || map.draft;
    return `<span class="badge ${cfg.cls} rounded-pill px-2 py-1 d-inline-flex align-items-center gap-1 fw-medium"><i class="bi ${cfg.icon}"></i>${cfg.label}</span>`;
}

function safeImage(url, fallback = 'images/dashboard-banner.png') {
    const fallbackFile = String(fallback || 'dashboard-banner.png').split('/').pop();
    return resolveCmsAsset(url, fallbackFile);
}

/* ============================================================================
 * 1. BLOG LIST PAGE (#blogListRoot)
 * ========================================================================== */
export function initBlogListPage() {
    const root = document.getElementById('blogListRoot');
    if (!root) return;

    promoteScheduledPosts();

    let state = loadCmsState();
    let activeCategory = 'all';
    let activeStatus = 'all';
    let activeAuthor = 'all';
    let searchQuery = '';

    const getAuthorsMap = () => new Map((state.authors || []).map((a) => [a.id, a]));

    const render = () => {
        state = loadCmsState();
        const authorsMap = getAuthorsMap();
        const posts = state.posts || [];
        const categories = ['all', ...Array.from(new Set(posts.map((p) => p.category).filter(Boolean)))];

        const publishedCount = posts.filter((p) => p.status === 'published').length;
        const scheduledCount = posts.filter((p) => p.status === 'scheduled').length;
        const draftCount = posts.filter((p) => p.status === 'draft').length;
        const totalViews = posts.reduce((acc, p) => acc + Number(p.views || 0), 0);

        const q = searchQuery.trim().toLowerCase();
        const filtered = posts.filter((post) => {
            if (activeCategory !== 'all' && post.category !== activeCategory) return false;
            if (activeStatus !== 'all' && post.status !== activeStatus) return false;
            if (activeAuthor !== 'all' && post.authorId !== activeAuthor) return false;
            if (q) {
                const hay = [
                    post.title,
                    post.excerpt,
                    post.category,
                    post.slug,
                    ...(post.tags || []),
                    authorsMap.get(post.authorId)?.name || '',
                ].join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        const featured = filtered.find((p) => p.status === 'published') || filtered[0] || posts[0];
        const featuredAuthor = featured ? authorsMap.get(featured.authorId) : null;

        root.innerHTML = `
            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3">
                    <div class="card border h-100 rounded-4 shadow-2xs">
                        <div class="card-body d-flex align-items-center justify-content-between">
                            <div>
                                <div class="text-muted fs-12 fw-medium">Published Articles</div>
                                <div class="fs-22 fw-bold text-main mt-1" id="cmsKpiPublished">${publishedCount}</div>
                            </div>
                            <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;">
                                <i class="bi bi-journal-check fs-18"></i>
                            </span>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border h-100 rounded-4 shadow-2xs">
                        <div class="card-body d-flex align-items-center justify-content-between">
                            <div>
                                <div class="text-muted fs-12 fw-medium">Scheduled Queue</div>
                                <div class="fs-22 fw-bold text-main mt-1" id="cmsKpiScheduled">${scheduledCount}</div>
                            </div>
                            <span class="rounded-circle bg-info-subtle text-info d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;">
                                <i class="bi bi-calendar2-week fs-18"></i>
                            </span>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border h-100 rounded-4 shadow-2xs">
                        <div class="card-body d-flex align-items-center justify-content-between">
                            <div>
                                <div class="text-muted fs-12 fw-medium">Active Drafts</div>
                                <div class="fs-22 fw-bold text-main mt-1" id="cmsKpiDrafts">${draftCount}</div>
                            </div>
                            <span class="rounded-circle bg-warning-subtle text-warning d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;">
                                <i class="bi bi-file-earmark-text fs-18"></i>
                            </span>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border h-100 rounded-4 shadow-2xs">
                        <div class="card-body d-flex align-items-center justify-content-between">
                            <div>
                                <div class="text-muted fs-12 fw-medium">Total Reads &amp; Authors</div>
                                <div class="fs-22 fw-bold text-main mt-1">${totalViews.toLocaleString('en-US')} <span class="fs-12 fw-normal text-muted">(${(state.authors || []).length} writers)</span></div>
                            </div>
                            <span class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;">
                                <i class="bi bi-eye fs-18"></i>
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            ${featured ? `
            <div class="card border rounded-4 overflow-hidden mb-4 shadow-sm">
                <div class="row g-0 align-items-stretch">
                    <div class="col-lg-5 position-relative" style="min-height: 240px;">
                        <img src="${escapeHtml(safeImage(featured.featuredImage))}" alt="${escapeHtml(featured.title)}" class="w-100 h-100 object-fit-cover" style="min-height:240px; max-height: 320px;">
                    </div>
                    <div class="col-lg-7">
                        <div class="card-body p-4 d-flex flex-column h-100 justify-content-between">
                            <div>
                                <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
                                    <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">Featured</span>
                                    <span class="badge bg-secondary-subtle text-main rounded-pill px-3 py-1">${escapeHtml(featured.category)}</span>
                                    ${renderStatusPill(featured.status)}
                                    <span class="text-muted fs-12 ms-auto">${featured.readMinutes || 5} min read</span>
                                </div>
                                <h2 class="h4 fw-bold text-main mb-2">${escapeHtml(featured.title)}</h2>
                                <p class="text-muted fs-14 mb-3">${escapeHtml(featured.excerpt)}</p>
                            </div>
                            <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 pt-3 border-top">
                                <div class="d-flex align-items-center gap-2">
                                    <img src="${escapeHtml(safeImage(featuredAuthor?.avatar, 'images/avatar-01.jpg'))}" alt="${escapeHtml(featuredAuthor?.name || 'Author')}" class="rounded-circle object-fit-cover" width="36" height="36">
                                    <div>
                                        <div class="fw-semibold fs-13 text-main">${escapeHtml(featuredAuthor?.name || 'Editorial Team')}</div>
                                        <div class="fs-11 text-muted">${formatShortDate(featured.publishedAt || featured.updatedAt)} &bull; /blog/${escapeHtml(featured.slug)}</div>
                                    </div>
                                </div>
                                <div class="d-flex gap-2">
                                    <a href="blog-studio.html?id=${encodeURIComponent(featured.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                                        <i class="bi bi-pencil-square me-1"></i>Edit in Studio
                                    </a>
                                    <a href="blog-detail.html?slug=${encodeURIComponent(featured.slug)}" class="btn btn-primary btn-sm rounded-pill px-3">
                                        Read Article <i class="bi bi-arrow-right ms-1"></i>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>` : ''}

            <div class="card border rounded-4 mb-4">
                <div class="card-body p-3">
                    <div class="row g-2 align-items-center">
                        <div class="col-12 col-md-4 col-lg-3">
                            <label class="visually-hidden" for="cmsFilterCategory">Filter by category</label>
                            <select class="form-select form-select-sm rounded-pill" id="cmsFilterCategory">
                                ${categories.map((cat) => `<option value="${escapeHtml(cat)}" ${activeCategory === cat ? 'selected' : ''}>${cat === 'all' ? 'All Topics' : escapeHtml(cat)}</option>`).join('')}
                            </select>
                        </div>
                        <div class="col-6 col-md-4 col-lg-2">
                            <select class="form-select form-select-sm" id="cmsFilterStatus" aria-label="Filter by publish status">
                                <option value="all" ${activeStatus === 'all' ? 'selected' : ''}>All Statuses</option>
                                <option value="published" ${activeStatus === 'published' ? 'selected' : ''}>Published</option>
                                <option value="scheduled" ${activeStatus === 'scheduled' ? 'selected' : ''}>Scheduled</option>
                                <option value="draft" ${activeStatus === 'draft' ? 'selected' : ''}>Draft</option>
                            </select>
                        </div>
                        <div class="col-6 col-md-4 col-lg-2">
                            <select class="form-select form-select-sm" id="cmsFilterAuthor" aria-label="Filter by author">
                                <option value="all" ${activeAuthor === 'all' ? 'selected' : ''}>All Authors</option>
                                ${(state.authors || []).map((a) => `
                                    <option value="${escapeHtml(a.id)}" ${activeAuthor === a.id ? 'selected' : ''}>${escapeHtml(a.name)}</option>
                                `).join('')}
                            </select>
                        </div>
                        <div class="col-12 col-md-4 col-lg-5 d-flex gap-2">
                            <div class="input-group input-group-sm">
                                <span class="input-group-text"><i class="bi bi-search"></i></span>
                                <input type="search" id="cmsSearchInput" class="form-control" placeholder="Search title, tag, slug..." value="${escapeHtml(searchQuery)}" aria-label="Search blog articles">
                            </div>
                            <a href="blog-studio.html" class="btn btn-primary btn-sm rounded-pill px-3 text-nowrap">
                                <i class="bi bi-plus-lg me-1"></i>Write
                            </a>
                        </div>
                    </div>
                </div>
            </div>

            ${filtered.length === 0 ? `
                <div class="card border rounded-4 text-center p-5">
                    <div class="mb-2 text-muted"><i class="bi bi-journal-x fs-36"></i></div>
                    <h3 class="h5 fw-bold text-main">No matching articles found</h3>
                    <p class="text-muted fs-14 mb-3">Try clearing search terms or create a new article in Blog Studio.</p>
                    <div class="d-flex justify-content-center gap-2">
                        <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="cmsClearFiltersBtn">Reset Filters</button>
                        <a href="blog-studio.html" class="btn btn-primary btn-sm rounded-pill px-3">Open Blog Studio</a>
                    </div>
                </div>
            ` : `
                <div class="row g-4" id="cmsArticlesGrid">
                    ${filtered.map((post) => {
                        const author = authorsMap.get(post.authorId);
                        return `
                        <div class="col-md-6 col-xl-4">
                            <article class="card border rounded-4 h-100 d-flex flex-column overflow-hidden shadow-2xs">
                                <div class="position-relative" style="height:185px;">
                                    <img src="${escapeHtml(safeImage(post.featuredImage))}" alt="${escapeHtml(post.title)}" class="w-100 h-100 object-fit-cover">
                                    <span class="position-absolute top-0 start-0 m-2 badge bg-dark bg-opacity-75 text-white rounded-pill px-2 py-1 fs-11">
                                        ${escapeHtml(post.category)}
                                    </span>
                                    <div class="position-absolute top-0 end-0 m-2">${renderStatusPill(post.status)}</div>
                                </div>
                                <div class="card-body p-3 d-flex flex-column flex-grow-1">
                                    <div class="d-flex align-items-center justify-content-between fs-11 text-muted mb-2">
                                        <span>${post.status === 'scheduled' ? `Scheduled: ${formatDateTime(post.scheduledAt)}` : formatShortDate(post.publishedAt || post.updatedAt)}</span>
                                        <span>${post.readMinutes || 4} min &bull; ${Number(post.views || 0).toLocaleString('en-US')} views</span>
                                    </div>
                                    <h3 class="h6 fw-bold text-main mb-2">${escapeHtml(post.title)}</h3>
                                    <p class="text-muted fs-13 mb-3 flex-grow-1">${escapeHtml(post.excerpt)}</p>
                                    <div class="d-flex flex-wrap gap-1 mb-3">
                                        ${(post.tags || []).slice(0, 3).map((tag) => `<span class="badge bg-secondary-subtle text-main rounded-pill fw-normal fs-11">#${escapeHtml(tag)}</span>`).join('')}
                                    </div>
                                    <div class="d-flex align-items-center justify-content-between pt-2 border-top">
                                        <div class="d-flex align-items-center gap-2 min-w-0">
                                            <img src="${escapeHtml(safeImage(author?.avatar, 'images/avatar-01.jpg'))}" alt="${escapeHtml(author?.name || 'Author')}" class="rounded-circle object-fit-cover" width="26" height="26">
                                            <span class="fs-12 fw-medium text-main text-truncate">${escapeHtml(author?.name || 'Editorial')}</span>
                                        </div>
                                        <div class="d-flex align-items-center gap-1">
                                            <a href="blog-detail.html?slug=${encodeURIComponent(post.slug)}" class="btn btn-outline-primary btn-sm rounded-pill px-2 py-1 fs-11" title="Read Article">Read</a>
                                            <a href="blog-studio.html?id=${encodeURIComponent(post.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11" title="Edit in Studio"><i class="bi bi-pencil"></i></a>
                                            <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-1 fs-11" data-cms-delete="${escapeHtml(post.id)}" title="Delete Article"><i class="bi bi-trash"></i></button>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        </div>`;
                    }).join('')}
                </div>
            `}
        `;

        const kpiPanel = root.querySelector('.row.g-3.mb-4');
        const filterPanel = root.querySelector('#cmsSearchInput')?.closest('.card');
        root.replaceChildren(...[kpiPanel, filterPanel].filter(Boolean));

        const tableRows = filtered.map((post) => {
            const author = authorsMap.get(post.authorId);
            const previewAction = post.status === 'published'
                ? '<a href="blog-detail.html?slug=' + encodeURIComponent(post.slug) + '" class="btn btn-sm btn-outline-secondary rounded-pill" title="Preview article" aria-label="Preview ' + escapeHtml(post.title) + '"><i class="bi bi-eye"></i></a>'
                : '';
            return '<tr>' +
                '<td class="ps-4"><div class="d-flex align-items-center gap-3" style="min-width:300px">' +
                    '<img src="' + escapeHtml(safeImage(post.featuredImage)) + '" alt="" class="rounded-3 object-fit-cover flex-shrink-0 border" width="54" height="44">' +
                    '<div class="min-w-0"><a href="blog-studio.html?id=' + encodeURIComponent(post.id) + '" class="fw-semibold text-main text-decoration-none d-block text-truncate">' + escapeHtml(post.title) + '</a>' +
                    '<span class="small text-muted d-block text-truncate" style="max-width:390px">' + escapeHtml(post.excerpt || post.slug) + '</span></div></div></td>' +
                '<td class="text-nowrap">' + renderStatusPill(post.status) + '</td>' +
                '<td><span class="badge bg-secondary-subtle text-main rounded-pill">' + escapeHtml(post.category || 'Uncategorized') + '</span></td>' +
                '<td><div class="d-flex align-items-center gap-2 text-nowrap"><img src="' + escapeHtml(safeImage(author?.avatar, 'images/avatar-01.jpg')) + '" alt="" width="28" height="28" class="rounded-circle object-fit-cover"><span class="small fw-medium">' + escapeHtml(author?.name || 'Editorial Team') + '</span></div></td>' +
                '<td class="text-nowrap"><span class="small text-main">' + (post.status === 'scheduled' ? 'Publishes ' + formatShortDate(post.scheduledAt) : formatShortDate(post.updatedAt)) + '</span></td>' +
                '<td class="text-end text-nowrap">' + Number(post.views || 0).toLocaleString('en-US') + '</td>' +
                '<td class="text-end pe-4"><div class="d-inline-flex gap-1">' +
                    previewAction +
                    '<a href="blog-studio.html?id=' + encodeURIComponent(post.id) + '" class="btn btn-sm btn-outline-primary rounded-pill" title="Edit article" aria-label="Edit ' + escapeHtml(post.title) + '"><i class="bi bi-pencil"></i></a>' +
                    '<button type="button" class="btn btn-sm btn-outline-danger rounded-pill" data-cms-delete="' + escapeHtml(post.id) + '" title="Delete article" aria-label="Delete ' + escapeHtml(post.title) + '"><i class="bi bi-trash"></i></button>' +
                '</div></td>' +
            '</tr>';
        }).join('');

        root.insertAdjacentHTML('beforeend',
            '<section class="card card-box border rounded-4 overflow-hidden">' +
                '<div class="card-header bg-transparent d-flex flex-wrap align-items-center justify-content-between gap-2 px-4 py-3">' +
                    '<div><h2 class="h6 fw-bold text-main mb-1">All articles</h2><p class="small text-muted mb-0">Manage drafts, scheduled posts, and published content.</p></div>' +
                    '<span class="badge bg-secondary-subtle text-main rounded-pill px-3 py-2">' + filtered.length + ' of ' + posts.length + ' articles</span>' +
                '</div>' +
                '<div class="table-responsive"><table class="table table-hover align-middle mb-0" style="min-width:980px">' +
                    '<thead><tr><th class="ps-4">Article</th><th>Status</th><th>Category</th><th>Author</th><th>Updated</th><th class="text-end">Reads</th><th class="text-end pe-4">Actions</th></tr></thead>' +
                    '<tbody>' + (tableRows || '<tr><td colspan="7" class="text-center py-5"><i class="bi bi-journal-x fs-3 text-muted d-block mb-2"></i><span class="d-block fw-semibold text-main">No matching articles</span><span class="small text-muted">Adjust your filters or reset the search.</span><button type="button" class="btn btn-sm btn-outline-secondary rounded-pill mt-3" id="cmsClearFiltersBtn">Reset filters</button></td></tr>') + '</tbody>' +
                '</table></div>' +
            '</section>'
        );

        initRoundedSelects(root);

        root.querySelector('#cmsFilterCategory')?.addEventListener('change', (e) => {
            activeCategory = e.target.value || 'all';
            render();
        });

        root.querySelector('#cmsFilterStatus')?.addEventListener('change', (e) => {
            activeStatus = e.target.value;
            render();
        });

        root.querySelector('#cmsFilterAuthor')?.addEventListener('change', (e) => {
            activeAuthor = e.target.value;
            render();
        });

        const searchEl = root.querySelector('#cmsSearchInput');
        if (searchEl) {
            searchEl.addEventListener('input', (e) => {
                searchQuery = e.target.value;
                render();
                const restored = root.querySelector('#cmsSearchInput');
                if (restored) {
                    restored.focus();
                    restored.setSelectionRange(restored.value.length, restored.value.length);
                }
            });
        }

        root.querySelector('#cmsClearFiltersBtn')?.addEventListener('click', () => {
            activeCategory = 'all';
            activeStatus = 'all';
            activeAuthor = 'all';
            searchQuery = '';
            render();
        });

        root.querySelectorAll('[data-cms-delete]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const postId = btn.getAttribute('data-cms-delete');
                const target = state.posts.find((p) => p.id === postId);
                const res = await NotificationService.confirm(
                    'Delete article?',
                    `"${target?.title || 'This article'}" and its revision history will be removed.`
                );
                if (res?.isConfirmed) {
                    deleteBlogPost(postId);
                    NotificationService.toast('Article deleted from CMS store.', 'success');
                    render();
                }
            });
        });
    };

    render();
    window.addEventListener('xivig:cms-change', render);
}

/* ============================================================================
 * 2. BLOG DETAIL PAGE (#blogDetailRoot)
 * ========================================================================== */
export function initBlogDetailPage() {
    const root = document.getElementById('blogDetailRoot');
    if (!root) return;

    promoteScheduledPosts();
    const state = loadCmsState();
    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get('id');
    const requestedSlug = params.get('slug');

    const post = state.posts.find((p) => p.id === requestedId || (requestedSlug && p.slug === requestedSlug))
        || state.posts.find((p) => p.status === 'published')
        || state.posts[0];

    if (!post) {
        root.innerHTML = `<div class="card border rounded-4 p-5 text-center"><h2 class="h5">No articles available</h2><a href="blog-studio.html" class="btn btn-primary btn-sm rounded-pill mt-3">Create First Article</a></div>`;
        return;
    }

    const author = (state.authors || []).find((a) => a.id === post.authorId) || state.authors[0];
    const related = (state.posts || []).filter((p) => p.id !== post.id).slice(0, 3);
    const favPath = `blog-detail.html?slug=${encodeURIComponent(post.slug)}`;
    const isSaved = isFavoritePage(favPath);

    root.innerHTML = `
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
            <a href="blog-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                <i class="bi bi-arrow-left me-1"></i>All Articles
            </a>
            <div class="d-flex align-items-center gap-2">
                <button type="button" class="btn ${isSaved ? 'btn-warning' : 'btn-outline-secondary'} btn-sm rounded-pill px-3" id="cmsBookmarkBtn">
                    <i class="bi ${isSaved ? 'bi-bookmark-fill' : 'bi-bookmark'} me-1"></i>${isSaved ? 'Bookmarked' : 'Bookmark'}
                </button>
                <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="cmsCopyLinkBtn">
                    <i class="bi bi-link-45deg me-1"></i>Copy Permalink
                </button>
                <a href="blog-studio.html?id=${encodeURIComponent(post.id)}" class="btn btn-primary btn-sm rounded-pill px-3">
                    <i class="bi bi-pencil-square me-1"></i>Edit Article
                </a>
            </div>
        </div>

        <div class="row g-4">
            <div class="col-lg-8">
                <article class="card border rounded-4 overflow-hidden shadow-2xs">
                    <div class="position-relative" style="max-height: 360px; overflow: hidden;">
                        <img src="${escapeHtml(safeImage(post.featuredImage))}" alt="${escapeHtml(post.title)}" class="w-100 object-fit-cover" style="height: 340px;">
                    </div>
                    <div class="card-body p-4 p-lg-5">
                        <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
                            <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">${escapeHtml(post.category)}</span>
                            ${renderStatusPill(post.status)}
                            <span class="text-muted fs-12 ms-auto">${post.readMinutes || 4} min read &bull; ${Number(post.views || 0).toLocaleString('en-US')} views</span>
                        </div>
                        <h1 class="h2 fw-bold text-main mb-3">${escapeHtml(post.title)}</h1>
                        <p class="lead fs-16 text-muted mb-4">${escapeHtml(post.excerpt)}</p>

                        <div class="d-flex align-items-center gap-3 p-3 rounded-4 border mb-4" style="background: var(--bg-subtle);">
                            <img src="${escapeHtml(safeImage(author?.avatar, 'images/avatar-01.jpg'))}" alt="${escapeHtml(author?.name || 'Author')}" class="rounded-circle object-fit-cover" width="48" height="48">
                            <div class="flex-grow-1">
                                <div class="fw-bold text-main fs-14">${escapeHtml(author?.name || 'Editorial Staff')}</div>
                                <div class="fs-12 text-muted">${escapeHtml(author?.role || 'Staff Contributor')} &bull; Updated ${formatDateTime(post.updatedAt)}</div>
                            </div>
                        </div>

                        <div class="xv-article-prose fs-15 lh-lg text-main" id="cmsArticleBody">
                            ${post.contentHtml || renderSafeMarkdown(post.contentMarkdown)}
                        </div>

                        <div class="d-flex flex-wrap align-items-center gap-2 pt-4 mt-4 border-top">
                            <span class="fs-12 fw-semibold text-muted me-1">Tags:</span>
                            ${(post.tags || []).map((t) => `<span class="badge bg-secondary-subtle text-main rounded-pill px-3 py-1 fw-normal">#${escapeHtml(t)}</span>`).join('')}
                        </div>
                    </div>
                </article>
            </div>

            <div class="col-lg-4">
                <div class="card border rounded-4 mb-4">
                    <div class="card-body p-4">
                        <h2 class="h6 fw-bold text-main mb-3"><i class="bi bi-search me-2 text-primary"></i>SEO &amp; Permalink Metadata</h2>
                        <div class="p-3 rounded-3 border mb-3" style="background: var(--bg-subtle);">
                            <div class="fs-12 text-success text-truncate mb-1">https://xivig.admin${escapeHtml(post.seo?.canonical || `/blog/${post.slug}`)}</div>
                            <div class="fw-semibold text-primary fs-14 mb-1">${escapeHtml(post.seo?.title || post.title)}</div>
                            <div class="text-muted fs-12">${escapeHtml(post.seo?.description || post.excerpt)}</div>
                        </div>
                        <div class="d-flex justify-content-between fs-12 text-muted">
                            <span>Saved Revisions</span>
                            <span class="fw-semibold text-main">${(post.revisions || []).length} snapshot(s)</span>
                        </div>
                    </div>
                </div>

                <div class="card border rounded-4">
                    <div class="card-body p-4">
                        <h2 class="h6 fw-bold text-main mb-3">Related Publications</h2>
                        <div class="d-flex flex-column gap-3">
                            ${related.map((rel) => `
                                <a href="blog-detail.html?slug=${encodeURIComponent(rel.slug)}" class="d-flex gap-3 text-decoration-none align-items-center p-2 rounded-3 border">
                                    <img src="${escapeHtml(safeImage(rel.featuredImage))}" alt="${escapeHtml(rel.title)}" class="rounded-3 object-fit-cover flex-shrink-0" width="64" height="52">
                                    <div class="min-w-0">
                                        <div class="fs-11 text-primary fw-medium">${escapeHtml(rel.category)}</div>
                                        <div class="fs-13 fw-semibold text-main text-truncate">${escapeHtml(rel.title)}</div>
                                        <div class="fs-11 text-muted">${rel.readMinutes || 4} min read</div>
                                    </div>
                                </a>
                            `).join('')}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    document.getElementById('cmsCopyLinkBtn')?.addEventListener('click', async () => {
        const permalink = `${window.location.origin}${window.location.pathname}?id=${encodeURIComponent(post.id)}`;
        try {
            await navigator.clipboard.writeText(permalink);
            NotificationService.toast('Article link copied to clipboard.', 'success');
        } catch {
            NotificationService.toast('Permalink ready in address bar.', 'info');
        }
    });

    document.getElementById('cmsBookmarkBtn')?.addEventListener('click', (e) => {
        const nextFavs = toggleFavoritePage({ path: favPath, label: post.title, icon: 'bi bi-journal-text' });
        const nowSaved = nextFavs.some((f) => f.path === favPath);
        const btn = e.currentTarget;
        btn.className = `btn ${nowSaved ? 'btn-warning' : 'btn-outline-secondary'} btn-sm rounded-pill px-3`;
        btn.innerHTML = `<i class="bi ${nowSaved ? 'bi-bookmark-fill' : 'bi-bookmark'} me-1"></i>${nowSaved ? 'Bookmarked' : 'Bookmark'}`;
        NotificationService.toast(nowSaved ? 'Added to favorites.' : 'Removed from favorites.', 'success');
    });
}

/* ============================================================================
 * 3. BLOG STUDIO PAGE (#blogStudioRoot)
 * ========================================================================== */
export function initBlogStudioPage() {
    const root = document.getElementById('blogStudioRoot');
    if (!root) return;

    promoteScheduledPosts();
    const params = new URLSearchParams(window.location.search);
    let activePostId = params.get('id') || '';
    let activeStudioTab = params.get('tab') || 'editor';
    let editorViewMode = 'split'; // split | markdown | html | preview
    let autosaveTimer = null;
    let manualSlugEdited = false;

    const getEditingDraft = (state) => {
        if (activePostId) {
            const found = state.posts.find((p) => p.id === activePostId);
            if (found) return { ...found };
        }
        return {
            id: '',
            title: '',
            slug: '',
            category: state.categories?.[0]?.name || 'UI Engineering',
            tags: ['design-system', 'xivig'],
            status: state.blogSettings?.defaultStatus || 'draft',
            scheduledAt: '',
            authorId: state.authors[0]?.id || 'auth-1',
            featuredImage: 'images/dashboard-banner.png',
            excerpt: '',
            contentMarkdown: '## New Engineering Brief\n\nWrite Markdown or use the rich-text formatting toolbar above.\n\n- Supports live sanitized **HTML preview**\n- Tracks revision snapshots automatically\n- Optimizes media directly in browser',
            seo: { title: '', description: '' },
            revisions: [],
        };
    };

    const runClientImageOptimization = async (file, quality = 0.82, maxWidth = 1200) => {
        const originalKb = Math.max(1, Math.round(file.size / 1024));
        const bitmapUrl = URL.createObjectURL(file);
        try {
            const img = await new Promise((resolve, reject) => {
                const el = new Image();
                el.onload = () => resolve(el);
                el.onerror = reject;
                el.src = bitmapUrl;
            });
            const scale = img.width > maxWidth ? maxWidth / img.width : 1;
            const targetW = Math.max(1, Math.round(img.width * scale));
            const targetH = Math.max(1, Math.round(img.height * scale));
            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, targetW, targetH);

            const webpDataUrl = canvas.toDataURL('image/webp', quality);
            const byteLen = Math.round((webpDataUrl.length - 'data:image/webp;base64,'.length) * 0.75);
            const optimizedKb = Math.max(1, Math.round(byteLen / 1024));
            const savedPct = Math.max(0, Math.round(((originalKb - optimizedKb) / originalKb) * 100));

            return {
                url: webpDataUrl,
                mime: 'image/webp',
                width: targetW,
                height: targetH,
                originalKb,
                sizeKb: optimizedKb,
                savedPct,
            };
        } finally {
            URL.revokeObjectURL(bitmapUrl);
        }
    };

    const render = () => {
        const state = loadCmsState();
        const draft = getEditingDraft(state);
        const safeSavedAutosave = (() => {
            try {
                const raw = localStorage.getItem(CMS_AUTOSAVE_KEY);
                return raw ? JSON.parse(raw) : null;
            } catch {
                return null;
            }
        })();

        root.innerHTML = `
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
                <ul class="nav nav-pills gap-2" role="tablist">
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${activeStudioTab === 'editor' ? 'active' : ''}" data-studio-tab="editor">
                            <i class="bi bi-pencil-square me-1"></i>Editor &amp; SEO
                        </button>
                    </li>
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${activeStudioTab === 'revisions' ? 'active' : ''}" data-studio-tab="revisions">
                            <i class="bi bi-clock-history me-1"></i>Revisions (${(draft.revisions || []).length})
                        </button>
                    </li>
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${activeStudioTab === 'media' ? 'active' : ''}" data-studio-tab="media">
                            <i class="bi bi-images me-1"></i>Media &amp; Optimizer (${(state.mediaLibrary || []).length})
                        </button>
                    </li>
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${activeStudioTab === 'authors' ? 'active' : ''}" data-studio-tab="authors">
                            <i class="bi bi-people me-1"></i>Authors (${(state.authors || []).length})
                        </button>
                    </li>
                </ul>

                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span class="badge bg-secondary-subtle text-muted rounded-pill px-3 py-2 fw-normal" id="cmsAutosaveIndicator">
                        <i class="bi bi-cloud-check me-1 text-success"></i>Autosave ready
                    </span>
                    <select class="form-select form-select-sm" id="cmsPostSelector" style="width: 220px;" aria-label="Select article to edit">
                        <option value="">+ Create New Article</option>
                        ${(state.posts || []).map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === activePostId ? 'selected' : ''}>${escapeHtml(p.title.slice(0, 36))} (${p.status})</option>`).join('')}
                    </select>
                    <a href="blog-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3">All Posts</a>
                </div>
            </div>

            ${safeSavedAutosave && safeSavedAutosave.postId === (activePostId || '') ? `
                <div class="alert alert-info border rounded-4 d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4" id="cmsAutosaveBanner">
                    <span class="fs-13"><i class="bi bi-arrow-counterclockwise me-2"></i>Recovered autosaved draft from ${formatDateTime(safeSavedAutosave.savedAt)}.</span>
                    <div class="d-flex gap-2">
                        <button type="button" class="btn btn-sm btn-primary rounded-pill px-3" id="cmsRestoreAutosaveBtn">Apply Autosave</button>
                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3" id="cmsDismissAutosaveBtn">Discard</button>
                    </div>
                </div>
            ` : ''}

            <div id="studioTabEditor" class="${activeStudioTab === 'editor' ? '' : 'd-none'}">
                <form id="cmsArticleForm" class="row g-4" novalidate>
                    <div class="col-xl-8">
                        <div class="card border rounded-4 mb-4">
                            <div class="card-body p-4">
                                <div class="mb-3">
                                    <label for="cmsTitle" class="form-label fw-semibold fs-13">Article Title</label>
                                    <input type="text" id="cmsTitle" class="form-control" placeholder="Enter publication headline..." value="${escapeHtml(draft.title)}" required>
                                </div>
                                <div class="row g-3 mb-3">
                                    <div class="col-md-6">
                                        <label for="cmsSlug" class="form-label fw-semibold fs-13">Permalink Slug</label>
                                        <div class="input-group input-group-sm">
                                            <span class="input-group-text">/blog/</span>
                                            <input type="text" id="cmsSlug" class="form-control" value="${escapeHtml(draft.slug || slugifyText(draft.title || 'new-article'))}" required>
                                        </div>
                                    </div>
                                    <div class="col-md-3">
                                        <label for="cmsCategory" class="form-label fw-semibold fs-13">Category</label>
                                        <input type="text" id="cmsCategory" class="form-control form-control-sm" value="${escapeHtml(draft.category || 'UI Engineering')}" list="blogCategoryOptions">
                                        <datalist id="blogCategoryOptions">${(state.categories || []).map((category) => `<option value="${escapeHtml(category.name)}">`).join('')}</datalist>
                                    </div>
                                    <div class="col-md-3">
                                        <label for="cmsTags" class="form-label fw-semibold fs-13">Tags (comma separated)</label>
                                        <input type="text" id="cmsTags" class="form-control form-control-sm" value="${escapeHtml((draft.tags || []).join(', '))}">
                                    </div>
                                </div>

                                <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 p-2 rounded-3 border mb-2" style="background: var(--bg-subtle);">
                                    <div class="d-flex flex-wrap gap-1" role="toolbar" aria-label="Markdown Formatting Toolbar">
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2" data-md-snippet="## " title="Heading 2">H2</button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2" data-md-wrap="**" title="Bold"><i class="bi bi-type-bold"></i></button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2" data-md-wrap="*" title="Italic"><i class="bi bi-type-italic"></i></button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2" data-md-snippet="- " title="Bullet List"><i class="bi bi-list-ul"></i></button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2" data-md-snippet="> " title="Blockquote"><i class="bi bi-quote"></i></button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2" data-md-wrap="\`" title="Inline Code"><i class="bi bi-code"></i></button>
                                    </div>
                                    <div class="btn-group btn-group-sm" role="group" aria-label="Editor View Mode">
                                        <button type="button" class="btn ${editorViewMode === 'split' ? 'btn-primary' : 'btn-outline-secondary'}" data-view-mode="split">Split</button>
                                        <button type="button" class="btn ${editorViewMode === 'markdown' ? 'btn-primary' : 'btn-outline-secondary'}" data-view-mode="markdown">Markdown</button>
                                        <button type="button" class="btn ${editorViewMode === 'preview' ? 'btn-primary' : 'btn-outline-secondary'}" data-view-mode="preview">Preview</button>
                                        <button type="button" class="btn ${editorViewMode === 'html' ? 'btn-primary' : 'btn-outline-secondary'}" data-view-mode="html">HTML</button>
                                    </div>
                                </div>

                                <div class="row g-3" id="cmsEditorSplitWrap">
                                    <div class="${editorViewMode === 'split' ? 'col-md-6' : (editorViewMode === 'markdown' ? 'col-12' : 'd-none')}" id="cmsMarkdownPane">
                                        <label for="cmsContentMarkdown" class="form-label fs-12 text-muted">Markdown Source</label>
                                        <textarea id="cmsContentMarkdown" class="form-control font-monospace fs-13" rows="13">${escapeHtml(draft.contentMarkdown || '')}</textarea>
                                    </div>
                                    <div class="${editorViewMode === 'split' ? 'col-md-6' : (editorViewMode === 'preview' ? 'col-12' : 'd-none')}" id="cmsPreviewPane">
                                        <div class="fs-12 text-muted mb-2 d-flex justify-content-between">
                                            <span>Live Content Preview</span>
                                            <span id="cmsWordReadStats">0 words</span>
                                        </div>
                                        <div id="cmsLivePreviewBox" class="p-3 rounded-3 border overflow-auto xv-article-prose" style="min-height: 295px; max-height: 340px; background: var(--bg-subtle);"></div>
                                    </div>
                                    <div class="${editorViewMode === 'html' ? 'col-12' : 'd-none'}" id="cmsHtmlSourcePane">
                                        <div class="fs-12 text-muted mb-2">Compiled Safe HTML Output (read-only sanitized)</div>
                                        <pre id="cmsHtmlCodeOutput" class="p-3 rounded-3 border fs-12 overflow-auto mb-0" style="min-height: 295px; max-height: 340px; background: var(--bg-subtle);"></pre>
                                    </div>
                                </div>

                                <div class="mt-3">
                                    <label for="cmsExcerpt" class="form-label fw-semibold fs-13">Summary Excerpt</label>
                                    <textarea id="cmsExcerpt" class="form-control fs-13" rows="2" placeholder="Concise article summary shown on blog cards...">${escapeHtml(draft.excerpt || '')}</textarea>
                                </div>
                            </div>
                        </div>

                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3"><i class="bi bi-globe2 me-2 text-primary"></i>SEO Metadata &amp; Search Snippet</h2>
                                <div class="row g-3 mb-3">
                                    <div class="col-md-6">
                                        <label for="cmsSeoTitle" class="form-label fs-12 fw-semibold">Meta Title (max 80 chars)</label>
                                        <input type="text" id="cmsSeoTitle" class="form-control form-control-sm" maxlength="80" value="${escapeHtml(draft.seo?.title || draft.title)}">
                                    </div>
                                    <div class="col-md-6">
                                        <label for="cmsSeoDesc" class="form-label fs-12 fw-semibold">Meta Description (max 180 chars)</label>
                                        <input type="text" id="cmsSeoDesc" class="form-control form-control-sm" maxlength="180" value="${escapeHtml(draft.seo?.description || draft.excerpt)}">
                                    </div>
                                </div>
                                <div class="p-3 rounded-3 border" style="background: var(--bg-subtle);" id="cmsSeoPreviewCard">
                                    <div class="fs-12 text-success" id="cmsSeoCanonicalPreview">https://xivig.admin/blog/${escapeHtml(draft.slug || 'untitled-item')}</div>
                                    <div class="fw-semibold text-primary fs-15" id="cmsSeoTitlePreview">${escapeHtml(draft.seo?.title || draft.title || 'Article Headline')}</div>
                                    <div class="text-muted fs-12" id="cmsSeoDescPreview">${escapeHtml(draft.seo?.description || draft.excerpt || 'Search engine snippet description preview.')}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="col-xl-4">
                        <div class="card border rounded-4 mb-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Publishing Workflow</h2>
                                <div class="mb-3">
                                    <label for="cmsStatus" class="form-label fs-12 fw-semibold">Publish State</label>
                                    <select id="cmsStatus" class="form-select form-select-sm">
                                        <option value="draft" ${draft.status === 'draft' ? 'selected' : ''}>Draft</option>
                                        <option value="published" ${draft.status === 'published' ? 'selected' : ''}>Published</option>
                                        <option value="scheduled" ${draft.status === 'scheduled' ? 'selected' : ''}>Scheduled</option>
                                    </select>
                                </div>
                                <div class="mb-3 ${draft.status === 'scheduled' ? '' : 'd-none'}" id="cmsScheduleWrap">
                                    <label for="cmsScheduledAt" class="form-label fs-12 fw-semibold">Publish Date &amp; Time</label>
                                    <input type="datetime-local" id="cmsScheduledAt" class="form-control form-control-sm" value="${escapeHtml(draft.scheduledAt || '')}">
                                </div>
                                <div class="mb-3">
                                    <label for="cmsAuthorId" class="form-label fs-12 fw-semibold">Assigned Author</label>
                                    <select id="cmsAuthorId" class="form-select form-select-sm">
                                        ${(state.authors || []).map((a) => `<option value="${escapeHtml(a.id)}" ${a.id === draft.authorId ? 'selected' : ''}>${escapeHtml(a.name)} — ${escapeHtml(a.role)}</option>`).join('')}
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label for="cmsRevisionNote" class="form-label fs-12 fw-semibold">Revision Note</label>
                                    <input type="text" id="cmsRevisionNote" class="form-control form-control-sm" placeholder="e.g. Updated code examples & SEO tags">
                                </div>
                                <div class="d-grid gap-2">
                                    <button type="submit" class="btn btn-primary rounded-pill" id="cmsSavePublishBtn">
                                        <i class="bi bi-check2-circle me-1"></i>Save Article
                                    </button>
                                    ${activePostId ? `
                                        ${draft.status === 'published' ? `<a href="blog-detail.html?slug=${encodeURIComponent(draft.slug)}" class="btn btn-outline-secondary btn-sm rounded-pill">Open Public View</a>` : ''}
                                        <button type="button" class="btn btn-outline-danger btn-sm rounded-pill" id="cmsStudioDeleteBtn">Delete Article</button>
                                    ` : ''}
                                </div>
                            </div>
                        </div>

                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Featured Image</h2>
                                <img id="cmsFeaturedPreview" src="${escapeHtml(safeImage(draft.featuredImage))}" alt="Featured preview" class="w-100 rounded-3 object-fit-cover border mb-3" style="height: 150px;">
                                <div class="mb-2">
                                    <label for="cmsFeaturedImage" class="form-label fs-12 fw-semibold">Image Path or Optimized WebP</label>
                                    <input type="text" id="cmsFeaturedImage" class="form-control form-control-sm" value="${escapeHtml(draft.featuredImage || 'images/dashboard-banner.png')}">
                                </div>
                                <button type="button" class="btn btn-outline-primary btn-sm rounded-pill w-100" id="cmsOpenMediaFromEditorBtn">
                                    <i class="bi bi-images me-1"></i>Choose or Optimize in Media Library
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>

            <div id="studioTabRevisions" class="${activeStudioTab === 'revisions' ? '' : 'd-none'}">
                <div class="card border rounded-4">
                    <div class="card-body p-4">
                        <div class="d-flex justify-content-between align-items-center mb-3">
                            <div>
                                <h2 class="h5 fw-bold text-main mb-1">Revision History</h2>
                                <p class="text-muted fs-13 mb-0">Restore any previous content snapshot for "${escapeHtml(draft.title || 'Unsaved Draft')}".</p>
                            </div>
                        </div>
                        ${(draft.revisions || []).length === 0 ? `
                            <div class="p-4 text-center text-muted border rounded-4">No revisions recorded yet. Save edits to generate history snapshots.</div>
                        ` : `
                            <div class="list-group list-group-flush">
                                ${(draft.revisions || []).map((rev) => `
                                    <div class="list-group-item bg-transparent d-flex flex-wrap align-items-center justify-content-between gap-2 py-3 px-0">
                                        <div>
                                            <div class="fw-semibold text-main fs-14">${escapeHtml(rev.summary || 'Revision snapshot')}</div>
                                            <div class="fs-12 text-muted">${formatDateTime(rev.timestamp)} &bull; By ${escapeHtml(rev.author)} &bull; ${rev.wordCount || 0} words</div>
                                        </div>
                                        <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3" data-restore-rev="${escapeHtml(rev.id)}">
                                            <i class="bi bi-arrow-counterclockwise me-1"></i>Restore Snapshot
                                        </button>
                                    </div>
                                `).join('')}
                            </div>
                        `}
                    </div>
                </div>
            </div>

            <div id="studioTabMedia" class="${activeStudioTab === 'media' ? '' : 'd-none'}">
                <div class="row g-4">
                    <div class="col-lg-4">
                        <div class="card border rounded-4 h-100">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-2"><i class="bi bi-magic me-2 text-primary"></i>Client-Side Image Optimizer</h2>
                                <p class="text-muted fs-13 mb-3">Upload PNG/JPG/WebP to resize &amp; compress into lightweight WebP before saving to the Media Library.</p>
                                <div class="mb-3">
                                    <label for="cmsMediaTitleInput" class="form-label fs-12 fw-semibold">Asset Label</label>
                                    <input type="text" id="cmsMediaTitleInput" class="form-control form-control-sm" placeholder="e.g. Hero Banner v2">
                                </div>
                                <div class="mb-3">
                                    <label for="cmsWebpQuality" class="form-label fs-12 fw-semibold d-flex justify-content-between">
                                        <span>WebP Quality</span><span id="cmsQualityVal">82%</span>
                                    </label>
                                    <input type="range" id="cmsWebpQuality" class="form-range" min="40" max="95" value="82">
                                </div>
                                <div class="mb-3">
                                    <label for="cmsMediaFileInput" class="form-label fs-12 fw-semibold">Upload &amp; Compress Image</label>
                                    <input type="file" id="cmsMediaFileInput" class="form-control form-control-sm" accept="image/*">
                                </div>
                                <div id="cmsOptimizeResult" class="p-3 rounded-3 border fs-12 text-muted d-none" style="background: var(--bg-subtle);"></div>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-8">
                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Media Library Assets</h2>
                                <div class="row g-3">
                                    ${(state.mediaLibrary || []).map((asset) => `
                                        <div class="col-sm-6 col-md-4">
                                            <div class="card border rounded-3 h-100 overflow-hidden">
                                                <img src="${escapeHtml(safeImage(asset.url))}" alt="${escapeHtml(asset.title)}" class="w-100 object-fit-cover" style="height:110px;">
                                                <div class="card-body p-2">
                                                    <div class="fw-semibold fs-12 text-main text-truncate">${escapeHtml(asset.title)}</div>
                                                    <div class="fs-11 text-muted mb-2">${asset.width || 1200}x${asset.height || 800} &bull; ${asset.sizeKb || 120} KB ${asset.optimized ? '<span class="badge bg-success-subtle text-success rounded-pill ms-1">WebP/Opt</span>' : ''}</div>
                                                    <button type="button" class="btn btn-outline-primary btn-sm rounded-pill w-100 py-1 fs-11" data-pick-media="${escapeHtml(asset.url)}">Use as Featured</button>
                                                </div>
                                            </div>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div id="studioTabAuthors" class="${activeStudioTab === 'authors' ? '' : 'd-none'}">
                <div class="row g-4">
                    <div class="col-lg-7">
                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Editorial Team</h2>
                                <div class="d-flex flex-column gap-3">
                                    ${(state.authors || []).map((a) => `
                                        <div class="d-flex align-items-center justify-content-between gap-3 p-3 rounded-4 border">
                                            <div class="d-flex align-items-center gap-3">
                                                <img src="${escapeHtml(safeImage(a.avatar, 'images/avatar-01.jpg'))}" alt="${escapeHtml(a.name)}" class="rounded-circle object-fit-cover" width="46" height="46">
                                                <div>
                                                    <div class="fw-bold text-main fs-14">${escapeHtml(a.name)}</div>
                                                    <div class="fs-12 text-primary fw-medium">${escapeHtml(a.role)}</div>
                                                    <div class="fs-12 text-muted">${escapeHtml(a.bio)}</div>
                                                </div>
                                            </div>
                                            <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" data-edit-author="${escapeHtml(a.id)}">Edit</button>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-5">
                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3" id="cmsAuthorFormTitle">Add / Update Author</h2>
                                <form id="cmsAuthorForm" novalidate>
                                    <input type="hidden" id="cmsEditAuthorId" value="">
                                    <div class="mb-3">
                                        <label for="cmsAuthorName" class="form-label fs-12 fw-semibold">Full Name</label>
                                        <input type="text" id="cmsAuthorName" class="form-control form-control-sm" required>
                                    </div>
                                    <div class="mb-3">
                                        <label for="cmsAuthorRole" class="form-label fs-12 fw-semibold">Editorial Role</label>
                                        <input type="text" id="cmsAuthorRole" class="form-control form-control-sm" placeholder="e.g. Senior Technical Writer">
                                    </div>
                                    <div class="mb-3">
                                        <label for="cmsAuthorAvatar" class="form-label fs-12 fw-semibold">Avatar Preset</label>
                                        <select id="cmsAuthorAvatar" class="form-select form-select-sm">
                                            ${AVATAR_PRESETS.map((p, idx) => `<option value="${escapeHtml(p)}">Avatar Preset ${idx + 1}</option>`).join('')}
                                        </select>
                                    </div>
                                    <div class="mb-3">
                                        <label for="cmsAuthorBio" class="form-label fs-12 fw-semibold">Short Bio</label>
                                        <textarea id="cmsAuthorBio" class="form-control fs-13" rows="3"></textarea>
                                    </div>
                                    <button type="submit" class="btn btn-primary btn-sm rounded-pill w-100">Save Author Profile</button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        initRoundedSelects(root);

        // Tab switching
        root.querySelectorAll('[data-studio-tab]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeStudioTab = btn.getAttribute('data-studio-tab') || 'editor';
                render();
            });
        });

        root.querySelector('#cmsOpenMediaFromEditorBtn')?.addEventListener('click', () => {
            activeStudioTab = 'media';
            render();
        });

        // Post selector
        root.querySelector('#cmsPostSelector')?.addEventListener('change', (e) => {
            activePostId = e.target.value;
            manualSlugEdited = false;
            render();
        });

        // Live Editor Telemetry & Preview Sync
        const titleEl = root.querySelector('#cmsTitle');
        const slugEl = root.querySelector('#cmsSlug');
        const mdEl = root.querySelector('#cmsContentMarkdown');
        const excerptEl = root.querySelector('#cmsExcerpt');
        const seoTitleEl = root.querySelector('#cmsSeoTitle');
        const seoDescEl = root.querySelector('#cmsSeoDesc');
        const previewBox = root.querySelector('#cmsLivePreviewBox');
        const htmlCodeOut = root.querySelector('#cmsHtmlCodeOutput');
        const wordStatsEl = root.querySelector('#cmsWordReadStats');
        const statusEl = root.querySelector('#cmsStatus');
        const scheduleWrap = root.querySelector('#cmsScheduleWrap');

        const syncLivePreviewAndSeo = () => {
            const md = mdEl?.value || '';
            const renderedHtml = renderSafeMarkdown(md);
            if (previewBox) previewBox.innerHTML = renderedHtml;
            if (htmlCodeOut) htmlCodeOut.textContent = renderedHtml;
            const words = md.trim() ? md.trim().split(/\s+/).filter(Boolean).length : 0;
            const readMins = Math.max(1, Math.ceil(words / 200));
            if (wordStatsEl) wordStatsEl.textContent = `${words} words • ${readMins} min read`;

            const slugVal = slugifyText(slugEl?.value || titleEl?.value || 'untitled-item');
            const seoCanPrev = root.querySelector('#cmsSeoCanonicalPreview');
            const seoTitPrev = root.querySelector('#cmsSeoTitlePreview');
            const seoDescPrev = root.querySelector('#cmsSeoDescPreview');
            if (seoCanPrev) seoCanPrev.textContent = `https://xivig.admin/blog/${slugVal}`;
            if (seoTitPrev) seoTitPrev.textContent = seoTitleEl?.value || titleEl?.value || 'Article Headline';
            if (seoDescPrev) seoDescPrev.textContent = seoDescEl?.value || excerptEl?.value || 'Search snippet description.';
        };

        const scheduleAutosave = () => {
            clearTimeout(autosaveTimer);
            autosaveTimer = setTimeout(() => {
                try {
                    const payload = {
                        postId: activePostId || '',
                        savedAt: Date.now(),
                        title: titleEl?.value || '',
                        slug: slugEl?.value || '',
                        category: root.querySelector('#cmsCategory')?.value || '',
                        tags: root.querySelector('#cmsTags')?.value || '',
                        excerpt: excerptEl?.value || '',
                        contentMarkdown: mdEl?.value || '',
                    };
                    localStorage.setItem(CMS_AUTOSAVE_KEY, JSON.stringify(payload));
                    const ind = root.querySelector('#cmsAutosaveIndicator');
                    if (ind) {
                        const nowStr = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
                        ind.innerHTML = `<i class="bi bi-cloud-check-fill me-1 text-success"></i>Autosaved ${nowStr}`;
                    }
                } catch {
                    // Ignore quota limits during rapid typing
                }
            }, 350);
        };

        syncLivePreviewAndSeo();

        titleEl?.addEventListener('input', () => {
            if (!manualSlugEdited && slugEl && !activePostId) {
                slugEl.value = slugifyText(titleEl.value);
            }
            syncLivePreviewAndSeo();
            scheduleAutosave();
        });

        slugEl?.addEventListener('input', () => {
            manualSlugEdited = true;
            syncLivePreviewAndSeo();
            scheduleAutosave();
        });

        [mdEl, excerptEl, seoTitleEl, seoDescEl, root.querySelector('#cmsCategory'), root.querySelector('#cmsTags')].forEach((el) => {
            el?.addEventListener('input', () => {
                syncLivePreviewAndSeo();
                scheduleAutosave();
            });
        });

        statusEl?.addEventListener('change', () => {
            if (scheduleWrap) {
                scheduleWrap.classList.toggle('d-none', statusEl.value !== 'scheduled');
            }
        });

        root.querySelector('#cmsFeaturedImage')?.addEventListener('input', (e) => {
            const imgPrev = root.querySelector('#cmsFeaturedPreview');
            if (imgPrev) imgPrev.src = safeImage(e.target.value);
        });

        // View mode switcher
        root.querySelectorAll('[data-view-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                editorViewMode = btn.getAttribute('data-view-mode') || 'split';
                render();
            });
        });

        // Formatting toolbar
        root.querySelectorAll('[data-md-snippet]').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (!mdEl) return;
                const snip = btn.getAttribute('data-md-snippet') || '';
                const start = mdEl.selectionStart || 0;
                mdEl.value = `${mdEl.value.slice(0, start)}\n${snip}${mdEl.value.slice(start)}`;
                syncLivePreviewAndSeo();
                scheduleAutosave();
            });
        });

        root.querySelectorAll('[data-md-wrap]').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (!mdEl) return;
                const token = btn.getAttribute('data-md-wrap') || '**';
                const start = mdEl.selectionStart || 0;
                const end = mdEl.selectionEnd || start;
                const selected = mdEl.value.slice(start, end) || 'highlighted text';
                mdEl.value = `${mdEl.value.slice(0, start)}${token}${selected}${token}${mdEl.value.slice(end)}`;
                syncLivePreviewAndSeo();
                scheduleAutosave();
            });
        });

        // Restore/dismiss autosave
        root.querySelector('#cmsRestoreAutosaveBtn')?.addEventListener('click', () => {
            if (!safeSavedAutosave) return;
            if (titleEl) titleEl.value = safeSavedAutosave.title || '';
            if (slugEl) slugEl.value = safeSavedAutosave.slug || '';
            if (mdEl) mdEl.value = safeSavedAutosave.contentMarkdown || '';
            if (excerptEl) excerptEl.value = safeSavedAutosave.excerpt || '';
            syncLivePreviewAndSeo();
            root.querySelector('#cmsAutosaveBanner')?.remove();
            NotificationService.toast('Autosaved draft applied.', 'success');
        });

        root.querySelector('#cmsDismissAutosaveBtn')?.addEventListener('click', () => {
            localStorage.removeItem(CMS_AUTOSAVE_KEY);
            root.querySelector('#cmsAutosaveBanner')?.remove();
        });

        // Save Article
        root.querySelector('#cmsArticleForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            try {
                const md = mdEl?.value || '';
                const saved = upsertBlogPost({
                    id: activePostId || undefined,
                    title: titleEl?.value,
                    slug: slugEl?.value,
                    category: root.querySelector('#cmsCategory')?.value,
                    tags: root.querySelector('#cmsTags')?.value,
                    status: statusEl?.value,
                    scheduledAt: root.querySelector('#cmsScheduledAt')?.value,
                    authorId: root.querySelector('#cmsAuthorId')?.value,
                    featuredImage: root.querySelector('#cmsFeaturedImage')?.value,
                    excerpt: excerptEl?.value,
                    contentMarkdown: md,
                    contentHtml: renderSafeMarkdown(md),
                    revisionNote: root.querySelector('#cmsRevisionNote')?.value,
                    seo: {
                        title: seoTitleEl?.value || titleEl?.value,
                        description: seoDescEl?.value || excerptEl?.value,
                    },
                });
                localStorage.removeItem(CMS_AUTOSAVE_KEY);
                activePostId = saved.id;
                NotificationService.toast(`Article "${saved.title}" saved (${saved.status}).`, 'success');
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Unable to save article.', 'error');
            }
        });

        // Delete active post
        root.querySelector('#cmsStudioDeleteBtn')?.addEventListener('click', async () => {
            const res = await NotificationService.confirm('Delete current article?', 'This permanently removes the article and its revision log.');
            if (res?.isConfirmed && activePostId) {
                deleteBlogPost(activePostId);
                activePostId = '';
                NotificationService.toast('Article removed.', 'success');
                render();
            }
        });

        // Restore Revision
        root.querySelectorAll('[data-restore-rev]').forEach((btn) => {
            btn.addEventListener('click', () => {
                try {
                    const revId = btn.getAttribute('data-restore-rev');
                    restorePostRevision(activePostId, revId);
                    activeStudioTab = 'editor';
                    NotificationService.toast('Revision restored into editor.', 'success');
                    render();
                } catch (err) {
                    NotificationService.toast(err.message || 'Unable to restore revision.', 'error');
                }
            });
        });

        // Media Optimizer
        const qualitySlider = root.querySelector('#cmsWebpQuality');
        const qualityVal = root.querySelector('#cmsQualityVal');
        qualitySlider?.addEventListener('input', () => {
            if (qualityVal) qualityVal.textContent = `${qualitySlider.value}%`;
        });

        root.querySelector('#cmsMediaFileInput')?.addEventListener('change', async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const resBox = root.querySelector('#cmsOptimizeResult');
            try {
                const quality = Number(qualitySlider?.value || 82) / 100;
                const opt = await runClientImageOptimization(file, quality, 1200);
                const label = root.querySelector('#cmsMediaTitleInput')?.value?.trim() || file.name.replace(/\.[^.]+$/, '');
                const added = addMediaAsset({
                    title: label,
                    url: opt.url,
                    mime: opt.mime,
                    width: opt.width,
                    height: opt.height,
                    sizeKb: opt.sizeKb,
                    optimized: true,
                });
                if (resBox) {
                    resBox.classList.remove('d-none');
                    resBox.innerHTML = `<strong class="text-success">Optimized to WebP!</strong><br>Dimensions: ${opt.width}x${opt.height}<br>Size: ${opt.originalKb} KB &rarr; ${opt.sizeKb} KB (${opt.savedPct}% smaller)`;
                }
                NotificationService.toast(`"${added.title}" compressed & added to library.`, 'success');
                setTimeout(() => render(), 600);
            } catch {
                NotificationService.toast('Could not process image file.', 'error');
            }
        });

        root.querySelectorAll('[data-pick-media]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const pickedUrl = btn.getAttribute('data-pick-media');
                if (activePostId) {
                    const cur = loadCmsState().posts.find((p) => p.id === activePostId);
                    if (cur) {
                        upsertBlogPost({ ...cur, featuredImage: pickedUrl, revisionNote: 'Updated featured image from Media Library' });
                    }
                }
                activeStudioTab = 'editor';
                NotificationService.toast('Featured image selected.', 'success');
                render();
                const featInput = root.querySelector('#cmsFeaturedImage');
                const featImg = root.querySelector('#cmsFeaturedPreview');
                if (featInput && pickedUrl) featInput.value = pickedUrl;
                if (featImg && pickedUrl) featImg.src = safeImage(pickedUrl);
            });
        });

        // Authors CRUD
        root.querySelectorAll('[data-edit-author]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const aid = btn.getAttribute('data-edit-author');
                const a = loadCmsState().authors.find((x) => x.id === aid);
                if (!a) return;
                root.querySelector('#cmsEditAuthorId').value = a.id;
                root.querySelector('#cmsAuthorName').value = a.name;
                root.querySelector('#cmsAuthorRole').value = a.role;
                root.querySelector('#cmsAuthorBio').value = a.bio || '';
                root.querySelector('#cmsAuthorFormTitle').textContent = `Edit Author: ${a.name}`;
            });
        });

        root.querySelector('#cmsAuthorForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            try {
                const savedAuthor = upsertAuthor({
                    id: root.querySelector('#cmsEditAuthorId')?.value || undefined,
                    name: root.querySelector('#cmsAuthorName')?.value,
                    role: root.querySelector('#cmsAuthorRole')?.value,
                    avatar: root.querySelector('#cmsAuthorAvatar')?.value,
                    bio: root.querySelector('#cmsAuthorBio')?.value,
                });
                NotificationService.toast(`Author "${savedAuthor.name}" saved.`, 'success');
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Author save failed.', 'error');
            }
        });
    };

    render();
}
