import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset } from '../core/cms-assets.js';
import { loadCmsState, renderSafeMarkdown, startScheduledPostPublishing, subscribeToBlogNewsletter, upsertBlogComment } from '../core/cms-store.js';

const dateLabel = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Recently' : date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
};

const imageUrl = (value) => resolveCmsAsset(value, 'dashboard-banner.png');
const portalHref = (path) => {
    const base = (typeof document !== 'undefined' && document.body?.dataset?.portalBase) || '';
    return `${base}${path}`;
};
const homeHref = (path) => {
    const base = (typeof document !== 'undefined' && document.body?.dataset?.homeBase);
    return `${base !== undefined ? base : 'home/'}${path}`;
};

function setMetaContent(name, content, attribute = 'name') {
    let element = document.head.querySelector(`meta[${attribute}="${name}"]`);
    if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, name);
        document.head.append(element);
    }
    element.content = content;
}

function initialsOf(name) {
    return String(name || 'X').split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
}

function renderArticleCard(post, author) {
    const detailUrl = portalHref(`blog-detail.html?slug=${encodeURIComponent(post.slug)}`);
    return `<article class="journal-card glass-card h-100"><a class="journal-card__image" href="${detailUrl}"><img src="${escapeHtml(imageUrl(post.featuredImage))}" alt="${escapeHtml(post.title)}" loading="lazy"><span>${escapeHtml(post.category || 'Journal')}</span></a><div class="journal-card__body"><div class="journal-meta"><span>${dateLabel(post.publishedAt)}</span><span>${Number(post.readMinutes) || 4} min read</span></div><h2><a href="${detailUrl}">${escapeHtml(post.title)}</a></h2><p>${escapeHtml(post.excerpt || '')}</p><div class="journal-card__footer"><span class="journal-author">${escapeHtml(author?.name || 'XIVIG Editorial')}</span><a href="${detailUrl}" aria-label="Read ${escapeHtml(post.title)}"><i class="bi bi-arrow-up-right" aria-hidden="true"></i></a></div></div></article>`;
}

export function initBlogHomeTeasers() {
    const root = document.getElementById('blogHomeRoot');
    if (!root) return;
    const state = loadCmsState();
    const authors = new Map((state.authors || []).map((author) => [author.id, author]));
    const posts = (state.posts || []).filter((post) => post.status === 'published').sort((a, b) => Number(b.publishedAt || 0) - Number(a.publishedAt || 0)).slice(0, 3);
    root.innerHTML = posts.length
        ? `<div class="row g-4">${posts.map((post) => `<div class="col-md-6 col-xl-4">${renderArticleCard(post, authors.get(post.authorId))}</div>`).join('')}</div>`
        : '<div class="journal-empty"><i class="bi bi-journal-text"></i><p>No articles have been published yet.</p></div>';
}

export function initPublicBlogPage() {
    const root = document.getElementById('publicBlogListRoot');
    if (!root) return;
    let query = '';
    let category = 'all';
    let authorId = 'all';
    let currentPage = 1;
    const render = () => {
        const state = loadCmsState();
        const authors = new Map((state.authors || []).map((author) => [author.id, author]));
        const posts = (state.posts || []).filter((post) => post.status === 'published').sort((a, b) => Number(b.publishedAt || 0) - Number(a.publishedAt || 0));
        const categories = Array.from(new Set(posts.map((post) => post.category).filter(Boolean)));
        const activeAuthor = authorId !== 'all' ? authors.get(authorId) : null;
        const filtered = posts.filter((post) => {
            if (category !== 'all' && post.category !== category) return false;
            if (authorId !== 'all' && post.authorId !== authorId) return false;
            if (!query) return true;
            return [post.title, post.excerpt, post.category, ...(post.tags || [])].join(' ').toLowerCase().includes(query.toLowerCase());
        });
        const featured = posts[0];
        const featuredAuthor = featured ? authors.get(featured.authorId) : null;
        const settings = state.blogSettings || {};
        const pageSize = Math.min(50, Math.max(1, Number(settings.postsPerPage) || 10));
        const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
        currentPage = Math.min(currentPage, pageCount);
        const start = (currentPage - 1) * pageSize;
        const pagePosts = filtered.slice(start, start + pageSize);
        document.title = `${settings.siteName || 'XIVIG Journal'} — Ideas for digital teams`;
        setMetaContent('description', settings.description || 'Practical notes on design systems, frontend engineering, and building better digital products.');

        root.innerHTML = `
            <header class="hero-section mt-0 position-relative overflow-hidden">
                <div class="hero-ambient-glow hero-ambient-glow--1"></div>
                <div class="hero-ambient-glow hero-ambient-glow--2"></div>
                <div class="container position-relative z-2">
                    <div class="row align-items-center g-5">
                        <div class="col-lg-6">
                            <div class="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 mb-3">
                                <span class="journal-hero__dot" aria-hidden="true"></span>
                                <span class="text-primary small fw-bold text-uppercase tracking-wider">The XIVIG Journal</span>
                            </div>
                            <h1 class="display-4 fw-black text-dark mb-3 lh-sm">
                                Better Systems <span class="text-gradient">Start with Ideas.</span>
                            </h1>
                            <p class="lead text-secondary mb-4" style="max-width: 560px; line-height: 1.8;">
                                ${escapeHtml(settings.description || 'Practical perspectives on design systems, frontend engineering, security boundaries, and product craft.')}
                            </p>
                            <div class="d-flex flex-wrap gap-3">
                                ${featured ? `<a href="blog-detail.html?slug=${encodeURIComponent(featured.slug)}" class="btn btn-primary rounded-pill px-4 py-2.5 fw-bold shadow-primary">Read Featured Story <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i></a>` : ''}
                                <a href="#journal-archive" class="btn btn-outline-primary rounded-pill px-4 py-2.5 fw-bold">Browse All Articles</a>
                            </div>
                            <div class="hero-metrics" role="region" aria-label="Journal highlights">
                                <div class="hero-metrics__item">
                                    <div class="hero-metrics__head">
                                        <span class="hero-metrics__icon hero-metrics__icon--primary" aria-hidden="true">
                                            <i class="bi bi-journal-richtext"></i>
                                        </span>
                                        <div class="hero-metrics__value">${posts.length}</div>
                                    </div>
                                    <div class="hero-metrics__copy">
                                        <p class="hero-metrics__label">Deep Guides</p>
                                        <p class="hero-metrics__sub">Engineering &amp; Craft</p>
                                    </div>
                                </div>
                                <div class="hero-metrics__item">
                                    <div class="hero-metrics__head">
                                        <span class="hero-metrics__icon hero-metrics__icon--cyan" aria-hidden="true">
                                            <i class="bi bi-tags"></i>
                                        </span>
                                        <div class="hero-metrics__value">${categories.length}</div>
                                    </div>
                                    <div class="hero-metrics__copy">
                                        <p class="hero-metrics__label">Topic Tracks</p>
                                        <p class="hero-metrics__sub">Curated Disciplines</p>
                                    </div>
                                </div>
                                <div class="hero-metrics__item">
                                    <div class="hero-metrics__head">
                                        <span class="hero-metrics__icon hero-metrics__icon--emerald" aria-hidden="true">
                                            <i class="bi bi-pencil-square"></i>
                                        </span>
                                        <div class="hero-metrics__value">${(state.authors || []).length}</div>
                                    </div>
                                    <div class="hero-metrics__copy">
                                        <p class="hero-metrics__label">Contributors</p>
                                        <p class="hero-metrics__sub">Practitioner Voices</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="col-lg-6">
                            ${featured ? `
                            <article class="glass-card overflow-hidden shadow-2xl hover-up">
                                <a href="blog-detail.html?slug=${encodeURIComponent(featured.slug)}" class="d-block position-relative" style="aspect-ratio: 16/9; overflow: hidden;">
                                    <img src="${escapeHtml(imageUrl(featured.featuredImage))}" alt="${escapeHtml(featured.title)}" class="w-100 h-100" style="object-fit: cover;">
                                    <span class="badge bg-primary rounded-pill px-3 py-1.5 position-absolute top-0 start-0 m-3 fw-bold">FEATURED · ${escapeHtml(featured.category || 'JOURNAL')}</span>
                                </a>
                                <div class="p-4">
                                    <div class="d-flex align-items-center justify-content-between text-muted extra-small mb-2">
                                        <span>${dateLabel(featured.publishedAt)}</span>
                                        <span>${Number(featured.readMinutes) || 6} min read</span>
                                    </div>
                                    <h2 class="h4 fw-black text-dark mb-2">
                                        <a href="blog-detail.html?slug=${encodeURIComponent(featured.slug)}" class="text-decoration-none text-dark">${escapeHtml(featured.title)}</a>
                                    </h2>
                                    <p class="small text-secondary mb-3">${escapeHtml(featured.excerpt || '')}</p>
                                    <div class="d-flex align-items-center justify-content-between pt-3 border-top border-secondary border-opacity-10">
                                        <span class="small fw-semibold text-dark">${escapeHtml(featuredAuthor?.name || 'XIVIG Editorial')}</span>
                                        <a href="blog-detail.html?slug=${encodeURIComponent(featured.slug)}" class="small fw-bold text-primary text-decoration-none">Read story <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i></a>
                                    </div>
                                </div>
                            </article>` : ''}
                        </div>
                    </div>
                </div>
            </header>

            <section id="journal-archive" class="py-100 section-theme-light border-top border-bottom border-secondary border-opacity-10">
                <div class="container">
                    <div class="journal-listing">
                        <div class="journal-listing__heading">
                            <div>
                                <span class="journal-kicker">FRESH PERSPECTIVES</span>
                                <h2 class="text-dark">From the engineering &amp; design journal</h2>
                            </div>
                            <label class="journal-search glass-card">
                                <i class="bi bi-search" aria-hidden="true"></i>
                                <input id="publicBlogSearch" type="search" value="${escapeHtml(query)}" placeholder="Search articles..." aria-label="Search published articles">
                            </label>
                        </div>

                        <div class="journal-filters" role="group" aria-label="Filter articles by topic">
                            ${['all', ...categories].map((item) => `<button type="button" data-blog-topic="${escapeHtml(item)}" class="${category === item ? 'is-active' : ''}">${item === 'all' ? 'All topics' : escapeHtml(item)}</button>`).join('')}
                            ${activeAuthor ? `<button type="button" id="clearAuthorFilter" class="is-active"><i class="bi bi-person-check me-1" aria-hidden="true"></i>${escapeHtml(activeAuthor.name)} <i class="bi bi-x ms-1" aria-hidden="true"></i></button>` : ''}
                        </div>

                        <div id="publicBlogResults" class="row g-4">
                            ${pagePosts.map((post) => `<div class="col-md-6 col-xl-4">${renderArticleCard(post, authors.get(post.authorId))}</div>`).join('') || `<div class="col-12"><div class="journal-empty glass-card"><i class="bi bi-search" aria-hidden="true"></i><p>${posts.length ? 'No stories match those filters.' : 'The next story is in the works. Check back soon.'}</p>${posts.length ? '<button class="btn btn-outline-primary rounded-pill" id="clearBlogFilters">Clear filters</button>' : ''}</div></div>`}
                        </div>

                        <div class="journal-count d-flex flex-wrap justify-content-between align-items-center gap-3 mt-4">
                            <span>${filtered.length ? `Showing ${start + 1}–${Math.min(start + pageSize, filtered.length)} of ${filtered.length} articles` : '0 articles'}</span>
                            ${pageCount > 1 ? `<nav class="d-flex align-items-center gap-2" aria-label="Journal pages"><button type="button" id="blogPagePrevious" class="btn btn-sm btn-outline-secondary rounded-pill" ${currentPage === 1 ? 'disabled' : ''}>Previous</button><span class="small">Page ${currentPage} of ${pageCount}</span><button type="button" id="blogPageNext" class="btn btn-sm btn-outline-secondary rounded-pill" ${currentPage === pageCount ? 'disabled' : ''}>Next</button></nav>` : ''}
                        </div>
                    </div>
                </div>
            </section>

            <section id="contributors" class="py-100">
                <div class="container">
                    <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                        <div>
                            <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-2 small fw-bold text-uppercase tracking-widest mb-2">Editorial Staff</span>
                            <h2 class="display-6 fw-black text-dark mb-1">Meet the XIVIG Contributors</h2>
                            <p class="text-secondary mb-0" style="max-width: 600px;">Click any contributor card to filter the journal archive by their published guides and tutorials.</p>
                        </div>
                        ${activeAuthor ? `<button type="button" id="resetContributorFilter" class="btn btn-outline-primary rounded-pill px-4 fw-bold"><i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i>Show All Contributors</button>` : ''}
                    </div>
                    <div class="row g-4">
                        ${(state.authors || []).map((author) => {
                            const authorPosts = posts.filter((post) => post.authorId === author.id);
                            const totalMinutes = authorPosts.reduce((sum, post) => sum + (Number(post.readMinutes) || 4), 0);
                            const topicCount = new Set(authorPosts.map((post) => post.category).filter(Boolean)).size;
                            const isSelected = authorId === author.id;
                            return `
                        <div class="col-md-6 col-lg-4">
                            <article class="elite-section-card elite-author-card ${isSelected ? 'is-active' : ''}" data-blog-author-card="${escapeHtml(author.id)}" role="button" tabindex="0" aria-pressed="${isSelected ? 'true' : 'false'}" aria-label="Filter articles by ${escapeHtml(author.name)}">
                                <div>
                                    <div class="elite-section-card__top">
                                        <span class="badge rounded-pill ${isSelected ? 'bg-primary text-white' : 'bg-primary bg-opacity-10 text-primary'} extra-small fw-bold px-2.5 py-1">
                                            ${isSelected ? 'ACTIVE FILTER' : escapeHtml(author.role || 'Contributor')}
                                        </span>
                                        <span class="elite-section-card__meta-pill">
                                            <i class="bi bi-journal-text text-primary" aria-hidden="true"></i>
                                            <span>${authorPosts.length} ${authorPosts.length === 1 ? 'Article' : 'Articles'}</span>
                                        </span>
                                    </div>
                                    <div class="d-flex align-items-center gap-3 mb-3">
                                        <div class="elite-author-card__avatar-wrap">
                                            <img src="${escapeHtml(imageUrl(author.avatar))}" alt="${escapeHtml(author.name)}" class="elite-author-card__avatar" width="58" height="58">
                                            <span class="elite-author-card__status-dot" title="Active Contributor"></span>
                                        </div>
                                        <div class="min-width-0">
                                            <h3 class="h6 fw-black text-dark mb-0 text-truncate">${escapeHtml(author.name)}</h3>
                                            <span class="extra-small fw-bold text-primary">${escapeHtml(author.role || 'Contributor')}</span>
                                        </div>
                                    </div>
                                    <p class="small text-secondary mb-0" style="line-height: 1.65;">${escapeHtml(author.bio || 'Engineering and design systems contributor at XIVIG.')}</p>
                                    <div class="elite-author-card__stats">
                                        <span class="elite-section-card__meta-pill"><i class="bi bi-clock text-info" aria-hidden="true"></i> ${totalMinutes} min read</span>
                                        <span class="elite-section-card__meta-pill"><i class="bi bi-tags text-success" aria-hidden="true"></i> ${topicCount || 1} Topic${topicCount === 1 ? '' : 's'}</span>
                                    </div>
                                </div>
                                <div class="elite-section-card__footer">
                                    <span class="extra-small fw-semibold text-secondary">${isSelected ? 'Showing contributor archive' : 'Explore authored guides'}</span>
                                    <span class="elite-section-card__action">${isSelected ? 'Clear Filter' : 'Filter Posts'}</span>
                                </div>
                            </article>
                        </div>`;
                        }).join('')}
                    </div>
                </div>
            </section>`;

        const search = root.querySelector('#publicBlogSearch');
        search?.addEventListener('input', (event) => { query = event.target.value; currentPage = 1; render(); const next = root.querySelector('#publicBlogSearch'); next?.focus(); next?.setSelectionRange(query.length, query.length); });
        root.querySelectorAll('[data-blog-topic]').forEach((button) => button.addEventListener('click', () => { category = button.dataset.blogTopic; currentPage = 1; render(); }));
        root.querySelector('#clearAuthorFilter')?.addEventListener('click', () => { authorId = 'all'; currentPage = 1; render(); });
        root.querySelector('#resetContributorFilter')?.addEventListener('click', () => { authorId = 'all'; currentPage = 1; render(); });
        root.querySelectorAll('[data-blog-author-card]').forEach((card) => {
            const toggleAuthor = () => {
                const picked = card.dataset.blogAuthorCard || 'all';
                authorId = authorId === picked ? 'all' : picked;
                currentPage = 1;
                render();
                document.getElementById('journal-archive')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            };
            card.addEventListener('click', toggleAuthor);
            card.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    toggleAuthor();
                }
            });
        });
        root.querySelector('#clearBlogFilters')?.addEventListener('click', () => { category = 'all'; authorId = 'all'; query = ''; render(); });
        root.querySelector('#blogPagePrevious')?.addEventListener('click', () => { currentPage = Math.max(1, currentPage - 1); render(); root.querySelector('.journal-listing')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
        root.querySelector('#blogPageNext')?.addEventListener('click', () => { currentPage = Math.min(pageCount, currentPage + 1); render(); root.querySelector('.journal-listing')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    };
    render();
    startScheduledPostPublishing(render);
}

export function initPublicNewsletterForm() {
    const form = document.getElementById('blogNewsletterForm');
    if (!form) return;
    const email = form.querySelector('[name="email"]');
    const consent = form.querySelector('[name="consentConfirmed"]');
    const feedback = document.getElementById('blogNewsletterFeedback');
    const button = form.querySelector('button[type="submit"]');
    if (loadCmsState().blogSettings?.newsletterEnabled === false) {
        form.setAttribute('aria-disabled', 'true');
        email.disabled = true;
        consent.disabled = true;
        button.disabled = true;
        if (feedback) feedback.textContent = 'Newsletter sign-ups are currently closed.';
        return;
    }
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        button.disabled = true;
        try {
            const result = subscribeToBlogNewsletter(email.value, consent.checked);
            if (feedback) feedback.textContent = result.alreadySubscribed ? 'This email is already subscribed.' : 'You’re subscribed. Thanks for joining the digest.';
            form.reset();
        } catch (error) {
            if (feedback) feedback.textContent = error.message || 'We could not save your subscription. Please try again.';
        } finally {
            button.disabled = false;
        }
    });
}

export function initPublicBlogArticlePage() {
    const root = document.getElementById('publicBlogArticleRoot');
    if (!root) return;
    let feedback = '';
    const params = new URLSearchParams(window.location.search);
    const render = () => {
        const state = loadCmsState();
        const slug = params.get('slug');
        const publishedPosts = (state.posts || []).filter((item) => item.status === 'published').sort((a, b) => Number(b.publishedAt || 0) - Number(a.publishedAt || 0));
        const post = slug ? publishedPosts.find((item) => item.slug === slug) : publishedPosts[0];
        if (!post) {
            document.title = 'Article not found — XIVIG Journal';
            root.innerHTML = `<section class="container py-5"><div class="journal-not-found glass-card"><span class="journal-kicker">404 · ARTICLE NOT FOUND</span><h1>This story isn’t available.</h1><p>It may have been moved or unpublished. Browse the latest articles instead.</p><a href="blog.html" class="btn btn-primary rounded-pill px-4">Back to the journal</a></div></section>`;
            return;
        }
        const authors = new Map((state.authors || []).map((author) => [author.id, author]));
        const author = authors.get(post.authorId);
        const comments = (state.comments || []).filter((comment) => comment.postId === post.id && comment.status === 'approved').sort((a, b) => Number(a.createdAt) - Number(b.createdAt));
        const related = publishedPosts.filter((item) => item.id !== post.id).slice(0, 3);
        const settings = state.blogSettings || {};
        const articleDocument = new DOMParser().parseFromString(renderSafeMarkdown(post.contentMarkdown || post.excerpt || ''), 'text/html');
        const usedIds = new Set();
        const headings = Array.from(articleDocument.body.querySelectorAll('h2, h3, h4, h5')).map((heading, index) => {
            const baseId = heading.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `section-${index + 1}`;
            let id = baseId;
            let suffix = 2;
            while (usedIds.has(id)) id = `${baseId}-${suffix++}`;
            usedIds.add(id);
            heading.id = id;
            return { id, title: heading.textContent.trim() };
        });
        const articleHtml = articleDocument.body.innerHTML;
        const titleTemplate = String(settings.seoTitleTemplate || '').trim();
        const seoTitle = post.seo?.title || (titleTemplate ? titleTemplate.replace(/%title%/gi, post.title) : `${post.title} — ${settings.siteName || 'XIVIG Journal'}`);
        const description = post.seo?.description || post.excerpt || settings.description || '';
        document.title = seoTitle;
        setMetaContent('description', description);
        setMetaContent('og:title', seoTitle, 'property');
        setMetaContent('og:description', description, 'property');
        if (settings.baseUrl) {
            try {
                let canonical = document.head.querySelector('link[rel="canonical"]');
                if (!canonical) {
                    canonical = document.createElement('link');
                    canonical.rel = 'canonical';
                    document.head.append(canonical);
                }
                canonical.href = new URL(`blog-detail.html?slug=${encodeURIComponent(post.slug)}`, `${settings.baseUrl.replace(/\/$/, '')}/`).href;
            } catch { /* Invalid base URLs are rejected when saved in blog settings. */ }
        }

        root.innerHTML = `
            <header class="hero-section mt-0 position-relative overflow-hidden">
                <div class="hero-ambient-glow hero-ambient-glow--1"></div>
                <div class="hero-ambient-glow hero-ambient-glow--2"></div>
                <div class="container position-relative z-2">
                    <nav class="journal-breadcrumb" aria-label="Breadcrumb">
                        <a href="${homeHref('index.html')}">XIVIG</a>
                        <i class="bi bi-chevron-right" aria-hidden="true"></i>
                        <a href="blog.html">Journal</a>
                        <i class="bi bi-chevron-right" aria-hidden="true"></i>
                        <span>${escapeHtml(post.category || 'Article')}</span>
                    </nav>
                    <div class="row g-5 align-items-center">
                        <div class="col-lg-7">
                            <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1.5 extra-small fw-bold text-uppercase tracking-wider mb-3">${escapeHtml(post.category || 'XIVIG JOURNAL')}</span>
                            <h1 class="display-5 fw-black text-dark mb-3 lh-sm">${escapeHtml(post.title)}</h1>
                            <p class="lead text-secondary mb-4" style="line-height: 1.75;">${escapeHtml(post.excerpt || '')}</p>
                            <div class="journal-byline">
                                <span class="journal-avatar">${escapeHtml(initialsOf(author?.name))}</span>
                                <span>
                                    <strong class="text-dark">${escapeHtml(author?.name || 'XIVIG Editorial')}</strong>
                                    <small>${escapeHtml(author?.role || 'Engineering Team')} · ${dateLabel(post.publishedAt)} · ${Number(post.readMinutes) || 4} min read</small>
                                </span>
                            </div>
                        </div>
                        <div class="col-lg-5">
                            <div class="glass-card p-2 shadow-2xl overflow-hidden">
                                <img src="${escapeHtml(imageUrl(post.featuredImage))}" alt="${escapeHtml(post.title)}" class="img-fluid rounded-4 w-100" style="aspect-ratio: 16/10; object-fit: cover;">
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <section class="py-5 section-theme-light border-top border-secondary border-opacity-10">
                <div class="container py-4">
                    <div class="journal-article-wrap">
                        <div class="row g-4 align-items-start">
                            <div class="col-xl-8">
                                <article class="journal-prose glass-card p-4 p-md-5 shadow-sm">
                                    ${articleHtml}
                                    <div class="journal-tags mt-5">
                                        ${(post.tags || []).map((tag) => `<span>#${escapeHtml(tag)}</span>`).join('')}
                                    </div>
                                </article>
                            </div>

                            <aside class="col-xl-4 journal-article-sidebar" aria-label="Article sidebar">
                                <section class="learner-side-card mb-4">
                                    <span class="academy-kicker">ON THIS PAGE</span>
                                    <div class="learner-side-card__progress">
                                        <div class="learner-side-card__progress-ring" style="--learner-progress: 100%">
                                            <span>${Number(post.readMinutes) || 4}<small>m</small></span>
                                        </div>
                                        <div>
                                            <h2 class="h6 fw-bold mb-1">In this story</h2>
                                            <p class="small text-muted mb-0">Jump directly to any section in this guide.</p>
                                        </div>
                                    </div>
                                    ${headings.length ? `<nav class="journal-side-nav mb-3" aria-label="Article sections">${headings.map((heading) => `<a href="#${escapeHtml(heading.id)}"><span>${escapeHtml(heading.title)}</span><i class="bi bi-arrow-down-right" aria-hidden="true"></i></a>`).join('')}</nav>` : '<p class="small text-muted mb-3">A focused read with no sub-sections.</p>'}
                                    <div class="learner-side-card__meta">
                                        <span>${headings.length} section${headings.length === 1 ? '' : 's'}</span>
                                        <span>${escapeHtml(dateLabel(post.publishedAt))}</span>
                                    </div>
                                </section>

                                ${author ? `
                                <section class="learner-side-card mb-4">
                                    <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
                                        <div>
                                            <span class="academy-kicker">ABOUT THE AUTHOR</span>
                                            <h2 class="h5 fw-bold mb-0 mt-1">${escapeHtml(author.name)}</h2>
                                        </div>
                                        <img src="${escapeHtml(imageUrl(author.avatar))}" alt="${escapeHtml(author.name)}" class="rounded-circle border flex-shrink-0" width="44" height="44" style="object-fit: cover;">
                                    </div>
                                    <p class="small text-muted mb-3">${escapeHtml(author.bio || '')}</p>
                                    <div class="learner-side-card__meta">
                                        <span>${escapeHtml(author.role || 'XIVIG Editorial')}</span>
                                        <span>${escapeHtml(post.category || 'Journal')}</span>
                                    </div>
                                </section>` : ''}

                                ${related.length ? `
                                <section class="learner-side-card">
                                    <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
                                        <div>
                                            <span class="academy-kicker">UP NEXT</span>
                                            <h2 class="h5 fw-bold mb-0 mt-1">Keep reading</h2>
                                        </div>
                                        <i class="bi bi-journal-richtext fs-4 text-primary" aria-hidden="true"></i>
                                    </div>
                                    ${related.map((item) => `<a class="learner-certificate" href="blog-detail.html?slug=${encodeURIComponent(item.slug)}"><span class="learner-certificate__icon"><i class="bi bi-file-earmark-text" aria-hidden="true"></i></span><span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.category || 'Journal')} · ${Number(item.readMinutes) || 4} min read</small></span><i class="bi bi-arrow-up-right ms-auto" aria-hidden="true"></i></a>`).join('')}
                                </section>` : ''}

                                <div class="learner-dashboard__help mt-4">
                                    <i class="bi bi-share" aria-hidden="true"></i>
                                    <div class="w-100">
                                        <strong>Share or keep exploring</strong>
                                        <p>Copy a direct link to this article or return to the full journal archive.</p>
                                        <div class="d-flex flex-wrap gap-2 mt-2">
                                            <button type="button" class="btn btn-primary btn-sm rounded-pill px-3" id="copyArticleLink"><i class="bi bi-link-45deg me-1" aria-hidden="true"></i>Copy article link</button>
                                            <a href="blog.html" class="btn btn-outline-primary btn-sm rounded-pill px-3">All articles</a>
                                        </div>
                                    </div>
                                </div>
                            </aside>
                        </div>

                        <section class="journal-comments glass-card shadow-sm mt-5" id="comments">
                            <div class="journal-comments__heading">
                                <span class="journal-kicker">CONVERSATION</span>
                                <h2>Join the discussion</h2>
                                <p>Comments are reviewed to keep the conversation useful and welcoming.</p>
                            </div>
                            ${comments.length ? `<div class="journal-comment-list">${comments.map((comment) => `<article class="journal-comment"><span class="journal-avatar journal-avatar--small">${escapeHtml((comment.name || 'X').slice(0, 1).toUpperCase())}</span><div><div class="journal-comment__meta"><strong>${escapeHtml(comment.name)}</strong><time>${dateLabel(comment.createdAt)}</time></div><p>${escapeHtml(comment.content)}</p></div></article>`).join('')}</div>` : '<p class="journal-no-comments">Be the first to leave a thoughtful comment.</p>'}
                            ${settings.commentsEnabled === false ? '<p class="journal-comments-disabled">Comments are currently closed for this article.</p>' : `<form class="journal-comment-form" id="publicCommentForm"><div class="row g-3"><div class="col-md-6"><label for="publicCommentName">Name</label><input class="form-control" id="publicCommentName" name="name" maxlength="64" required></div><div class="col-md-6"><label for="publicCommentEmail">Email <span>(not published)</span></label><input class="form-control" id="publicCommentEmail" name="email" type="email" maxlength="120"></div><div class="col-12"><label for="publicCommentText">Your comment</label><textarea class="form-control" id="publicCommentText" name="content" maxlength="2000" rows="4" required></textarea></div><div class="col-12 d-flex flex-wrap justify-content-between align-items-center gap-3"><span class="small text-muted" id="publicCommentFeedback" role="status">${escapeHtml(feedback || (settings.moderationRequired === false ? 'Your comment will appear right away.' : 'Your comment will appear after review.'))}</span><button class="btn btn-primary rounded-pill px-4 fw-bold" type="submit">Post comment <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i></button></div></div></form>`}
                        </section>
                    </div>
                </div>
            </section>`;

        root.querySelector('#copyArticleLink')?.addEventListener('click', async (event) => {
            try {
                await navigator.clipboard.writeText(window.location.href);
                event.currentTarget.innerHTML = '<i class="bi bi-check2 me-1" aria-hidden="true"></i>Link copied';
            } catch {
                event.currentTarget.textContent = window.location.href;
            }
        });
        root.querySelector('#publicCommentForm')?.addEventListener('submit', (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            try {
                upsertBlogComment({ postId: post.id, name: data.get('name'), email: data.get('email'), content: data.get('content'), status: settings.moderationRequired === false ? 'approved' : 'pending' });
                feedback = settings.moderationRequired === false ? 'Thanks for joining the conversation.' : 'Thanks — your comment is awaiting review.';
                render();
            } catch (error) {
                const feedbackEl = root.querySelector('#publicCommentFeedback');
                if (feedbackEl) feedbackEl.textContent = error.message;
            }
        });
    };
    render();
    startScheduledPostPublishing(render);
}
