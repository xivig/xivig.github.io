/**
 * XIVIG Content & Learning Management Engine (Blog CMS + LMS)
 * Manages articles, rich-text/Markdown rendering, revisions, authors, media library,
 * courses, modules/lessons, student enrollments, progress, assessments, certificates,
 * instructors, and enrollment analytics.
 */

import { escapeHtml, sanitizeUrl } from './security.js';
import { getAppStorageKey } from './navigation-state.js';

export const CMS_STORAGE_KEY = 'xivig_cms_lms_store_v1';
export const CMS_AUTOSAVE_KEY = 'xivig_blog_autosave_v1';
export const CMS_SYNC_CHANNEL = 'xivig-cms-sync-v1';

let uidSeq = 1;
const nextUid = (prefix) => `${prefix}-${Date.now()}-${uidSeq++}`;

export function slugifyText(input) {
    return String(input || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '') || 'untitled-item';
}

/**
 * XSS-safe lightweight Markdown -> HTML renderer for article previews & lesson notes.
 */
export function renderSafeMarkdown(markdown) {
    const escaped = escapeHtml(String(markdown || ''));
    const lines = escaped.split(/\r?\n/);
    const html = [];
    let inList = false;
    let inCode = false;
    let codeBuf = [];

    const formatInline = (txt) => txt
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, rawHref) => {
            const safe = sanitizeUrl(rawHref.replace(/&amp;/g, '&'), { fallback: '#', allowExternal: true, allowHash: true });
            return `<a href="${escapeHtml(safe)}" class="text-primary fw-semibold">${label}</a>`;
        });

    for (const rawLine of lines) {
        if (rawLine.startsWith('```')) {
            if (inList) { html.push('</ul>'); inList = false; }
            if (inCode) {
                html.push(`<pre class="p-3 rounded-3 bg-dark text-light font-monospace small mb-3"><code>${codeBuf.join('\n')}</code></pre>`);
                codeBuf = [];
                inCode = false;
            } else {
                inCode = true;
            }
            continue;
        }
        if (inCode) {
            codeBuf.push(rawLine);
            continue;
        }
        const trimmed = rawLine.trim();
        if (!trimmed) {
            if (inList) { html.push('</ul>'); inList = false; }
            continue;
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            if (!inList) { html.push('<ul class="mb-3">'); inList = true; }
            html.push(`<li>${formatInline(trimmed.slice(2))}</li>`);
            continue;
        }
        if (inList) { html.push('</ul>'); inList = false; }

        if (trimmed.startsWith('### ')) {
            html.push(`<h5 class="fw-bold mt-3 mb-2 text-main">${formatInline(trimmed.slice(4))}</h5>`);
        } else if (trimmed.startsWith('## ')) {
            html.push(`<h4 class="fw-bold mt-4 mb-2 text-main">${formatInline(trimmed.slice(3))}</h4>`);
        } else if (trimmed.startsWith('# ')) {
            html.push(`<h3 class="fw-bold mt-4 mb-3 text-main">${formatInline(trimmed.slice(2))}</h3>`);
        } else if (trimmed.startsWith('&gt; ')) {
            html.push(`<blockquote class="border-start border-4 border-primary ps-3 py-1 my-3 fst-italic text-muted">${formatInline(trimmed.slice(5))}</blockquote>`);
        } else {
            html.push(`<p class="mb-3">${formatInline(trimmed)}</p>`);
        }
    }
    if (inList) html.push('</ul>');
    if (inCode && codeBuf.length > 0) {
        html.push(`<pre class="p-3 rounded-3 bg-dark text-light font-monospace small mb-3"><code>${codeBuf.join('\n')}</code></pre>`);
    }
    return html.join('\n');
}

function createDefaultState() {
    const now = Date.now();
    return {
        schemaVersion: 1,
        authors: [
            { id: 'auth-1', name: 'Marcus Architect', role: 'Chief Systems Officer', bio: 'Designs zero-hydration dashboard shells and SCSS token pipelines.', avatar: 'images/avatar-01.jpg' },
            { id: 'auth-2', name: 'Elena Vance', role: 'Lead Staff Writer', bio: 'Covers CSS Grid, Vite 8 bundling, and accessibility telemetry.', avatar: 'images/avatar-jane.jpg' },
            { id: 'auth-3', name: 'Alex Carter', role: 'Principal Architect', bio: 'Maintains XIVIG Commerce and Studio preference engines.', avatar: 'images/avatar-05.jpg' },
        ],
        mediaLibrary: [
            { id: 'med-1', title: 'Architecture Hero', url: 'images/hero-background.jpg', mime: 'image/jpeg', width: 1600, height: 900, sizeKb: 184, optimized: true },
            { id: 'med-2', title: 'Workspace Dashboard Banner', url: 'images/dashboard-banner.png', mime: 'image/png', width: 1440, height: 810, sizeKb: 242, optimized: true },
            { id: 'med-3', title: 'Design System Hardware', url: 'images/gallery-item-01.jpg', mime: 'image/jpeg', width: 1200, height: 800, sizeKb: 136, optimized: true },
            { id: 'med-4', title: 'Studio Commerce Asset', url: 'images/gallery-item-02.jpg', mime: 'image/jpeg', width: 1200, height: 800, sizeKb: 128, optimized: true },
        ],
        posts: [
            {
                id: 'post-1',
                title: 'Architecting Next-Generation Administrative Workspaces',
                slug: 'architecting-next-generation-workspaces',
                category: 'UI Engineering',
                tags: ['VanillaJS', 'SCSS Tokens', 'Vite', 'Architecture'],
                status: 'published',
                scheduledAt: '',
                authorId: 'auth-1',
                featuredImage: 'images/dashboard-banner.png',
                excerpt: 'How combining modular Vanilla JS, 4px spacing hierarchies, and Vite bundling creates instantaneous dashboard rendering.',
                contentMarkdown: '## The Principle of Instantaneous Telemetry\nTraditional administrative dashboards suffer from heavy framework hydration overhead.\n\n> "The truly elite interface is invisible; it elevates human decision-making with instant data clarity."\n\n### Core Architecture Takeaways\n- Zero hydration delay via native **ES Modules**.\n- Unified Porcelain Light & Obsidian Dark CSS custom properties.\n- Automated link and viewport regression verification.',
                contentHtml: '<h4 class="fw-bold mt-4 mb-2 text-main">The Principle of Instantaneous Telemetry</h4><p class="mb-3">Traditional administrative dashboards suffer from heavy framework hydration overhead.</p><blockquote class="border-start border-4 border-primary ps-3 py-1 my-3 fst-italic text-muted">&quot;The truly elite interface is invisible; it elevates human decision-making with instant data clarity.&quot;</blockquote>',
                seo: {
                    title: 'Architecting Next-Gen Workspaces | XIVIG Engineering',
                    description: 'Learn modular Vanilla JS and semantic design token patterns for high-speed admin consoles.',
                    canonical: '/blog/architecting-next-generation-workspaces',
                },
                views: 42800,
                readMinutes: 6,
                publishedAt: now - 86400000 * 5,
                updatedAt: now - 86400000 * 2,
                revisions: [
                    { id: 'rev-1', timestamp: now - 86400000 * 5, author: 'Marcus Architect', summary: 'Initial published draft', wordCount: 64, contentMarkdown: '## Initial Draft\nFirst release of architectural workspace guide.' },
                ],
            },
            {
                id: 'post-2',
                title: 'Porcelain Light & Obsidian Dark Contrast Engineering',
                slug: 'porcelain-light-obsidian-dark-contrast',
                category: 'UI Engineering',
                tags: ['WCAG AA', 'Contrast', 'Theming'],
                status: 'published',
                scheduledAt: '',
                authorId: 'auth-2',
                featuredImage: 'images/gallery-item-01.jpg',
                excerpt: 'Designing calm daylight porcelain surfaces alongside low-glare neutral dark elevations without color washout.',
                contentMarkdown: '## Surface Hierarchy Without Glare\nPorcelain Light relies on `#F6F8FC` canvas paired with crisp `#FFFFFF` elevated surfaces.\n\n### Obsidian Dark Calibration\n- Deep `#0A0B0F` background canvas.\n- `#14161D` elevated cards and `#1A1D26` nested controls.\n- `#252834` subtle borders preserving structure.',
                contentHtml: '',
                seo: { title: 'Porcelain Light & Obsidian Dark Contrast', description: 'Semantic dual-theme token guide for WCAG AA dashboards.', canonical: '/blog/porcelain-light-obsidian-dark-contrast' },
                views: 28400,
                readMinutes: 5,
                publishedAt: now - 86400000 * 3,
                updatedAt: now - 86400000 * 1,
                revisions: [],
            },
            {
                id: 'post-3',
                title: 'Zero-JQuery Vanilla JS State & Local Persistence',
                slug: 'zero-jquery-vanilla-js-state',
                category: 'Vanilla JS',
                tags: ['BroadcastChannel', 'LocalStorage', 'DOM'],
                status: 'scheduled',
                scheduledAt: '2027-01-15T09:00',
                authorId: 'auth-3',
                featuredImage: 'images/hero-background.jpg',
                excerpt: 'Synchronizing preferences across browser tabs safely using BroadcastChannel, schema validation, and defensive escaping.',
                contentMarkdown: '## Cross-Tab Preference Sync\nCombine `localStorage` schemas with **BroadcastChannel** messaging for instant UI state propagation.',
                contentHtml: '',
                seo: { title: 'Zero-JQuery State Sync', description: 'Build resilient cross-tab preferences in modern Vanilla JS.', canonical: '/blog/zero-jquery-vanilla-js-state' },
                views: 0,
                readMinutes: 4,
                publishedAt: null,
                updatedAt: now - 86400000 * 1,
                revisions: [],
            },
            {
                id: 'post-4',
                title: 'Automated Link Integrity Gates in Static CI Pipelines',
                slug: 'automated-link-integrity-gates',
                category: 'DevOps & Build',
                tags: ['Vite', 'CI/CD', 'QA'],
                status: 'draft',
                scheduledAt: '',
                authorId: 'auth-1',
                featuredImage: 'images/gallery-item-02.jpg',
                excerpt: 'How build-time HTML flattening and automated headless Edge verification guarantee zero broken assets.',
                contentMarkdown: '## Continuous Verification\nAlways validate flattened HTML links and mobile viewports automatically before shipping.',
                contentHtml: '',
                seo: { title: 'Automated Link Integrity Gates', description: 'Static build quality gates for multi-page admin kits.', canonical: '/blog/automated-link-integrity-gates' },
                views: 0,
                readMinutes: 3,
                publishedAt: null,
                updatedAt: now - 3600000 * 6,
                revisions: [],
            },
        ],
        instructors: [
            { id: 'inst-1', name: 'Prof. Devonne Wallbridge', specialty: 'UI/UX Architecture & Design Systems', bio: '14+ years building enterprise design token architectures.', rating: 4.9, studentsCount: 38815, avatar: 'images/avatar-jane.jpg' },
            { id: 'inst-2', name: 'Dr. Julian Mercer', specialty: 'Distributed Edge Systems & Cloud', bio: 'Former principal systems architect specializing in multi-region clusters.', rating: 4.8, studentsCount: 21400, avatar: 'images/avatar-01.jpg' },
            { id: 'inst-3', name: 'Aria Montgomery', specialty: 'Vanilla JS & DOM Performance', bio: 'Web runtime optimization specialist and tooling author.', rating: 4.9, studentsCount: 16290, avatar: 'images/avatar-05.jpg' },
        ],
        courses: [
            {
                id: 'crs-1',
                title: 'UI/UX Basic Fundamentals & Design Systems',
                category: 'UI/UX Design',
                instructorId: 'inst-1',
                coverImage: 'images/gallery-item-01.jpg',
                level: 'Intermediate',
                rating: 4.9,
                enrolledStudents: 38815,
                enrolled: true,
                description: 'Master optical spacing grids, semantic token architecture, WCAG AA contrast verification, and dual-theme design systems.',
                modules: [
                    {
                        id: 'mod-1',
                        title: 'Module 1: Token & Surface Architecture',
                        lessons: [
                            { id: 'les-1', title: '1.1 Optical 4px/8px Spacing Rhythm', durationMins: 14, type: 'video', summary: 'Establishing deterministic spacing tokens and grid alignment.' },
                            { id: 'les-2', title: '1.2 Porcelain Light & Obsidian Dark Tokens', durationMins: 18, type: 'reading', summary: 'Mapping surface elevations (`--xv-canvas`, `--card-bg`, `--bg-subtle`) cleanly.' },
                        ],
                    },
                    {
                        id: 'mod-2',
                        title: 'Module 2: Accessible Interactive Components',
                        lessons: [
                            { id: 'les-3', title: '2.1 Focus-Visible & Keyboard Trap Patterns', durationMins: 16, type: 'video', summary: 'WCAG 2.2 AA drawer and modal keyboard workflows.' },
                            { id: 'les-4', title: '2.2 Architecture Final Assessment', durationMins: 10, type: 'quiz', summary: 'Validate mastery of dual-theme tokens and accessibility standards.' },
                        ],
                    },
                ],
                completedLessonIds: ['les-1', 'les-2'],
                assessment: {
                    passingScore: 70,
                    lastScore: null,
                    passed: false,
                    questions: [
                        { id: 'q-1', prompt: 'Which pair represents the XIVIG Obsidian Dark elevated card background & border?', options: ['#14161D surface / #252834 border', '#FFFFFF surface / #000000 border', '#2563EB surface / #F43F5E border'], correctIndex: 0 },
                        { id: 'q-2', prompt: 'What should overlay/drawer dialogs always provide on mobile (<1200px)?', options: ['Disabled zoom viewport', 'Escape close + keyboard focus trap', 'Hidden skip links'], correctIndex: 1 },
                        { id: 'q-3', prompt: 'Why use CSS Custom Properties (--xv-*) for theme tokens?', options: ['Eliminates instant theme switching', 'Enables runtime theme polarity swaps without rebuilding stylesheets', 'Prevents form validation'], correctIndex: 1 },
                    ],
                },
                certificateId: null,
            },
            {
                id: 'crs-2',
                title: 'Distributed Cloud Architecture & Edge CI/CD',
                category: 'Cloud Architecture',
                instructorId: 'inst-2',
                coverImage: 'images/hero-background.jpg',
                level: 'Advanced',
                rating: 4.8,
                enrolledStudents: 21400,
                enrolled: true,
                description: 'Engineer multi-region failovers, automated asset bundling pipelines, and deterministic quality gates.',
                modules: [
                    {
                        id: 'mod-21',
                        title: 'Module 1: Static Edge Pipelines',
                        lessons: [
                            { id: 'les-21', title: '1.1 Vite Bundle Splitting & WebP Conversion', durationMins: 22, type: 'video', summary: 'Shrinking bundle payloads while preserving relative GitHub Pages paths.' },
                            { id: 'les-22', title: '1.2 Zero-Broken-Links Quality Gate', durationMins: 12, type: 'quiz', summary: 'Continuous link and asset integrity auditing.' },
                        ],
                    },
                ],
                completedLessonIds: ['les-21', 'les-22'],
                assessment: {
                    passingScore: 70,
                    lastScore: 100,
                    passed: true,
                    questions: [
                        { id: 'q-21', prompt: 'Which directory serves as the GitHub Pages compiled output?', options: ['node_modules/', 'docs/', 'src/'], correctIndex: 1 },
                    ],
                },
                certificateId: 'CERT-XIV-2026-8841',
            },
            {
                id: 'crs-3',
                title: 'Vanilla JS & Zero-Dependency DOM Engineering',
                category: 'Vanilla JS & DOM',
                instructorId: 'inst-3',
                coverImage: 'images/product-04.jpg',
                level: 'All Levels',
                rating: 4.9,
                enrolledStudents: 16290,
                enrolled: false,
                description: 'Build sortable tables, drag-and-drop trees, XSS-safe template renderers, and BroadcastChannel stores in pure JS.',
                modules: [
                    {
                        id: 'mod-31',
                        title: 'Module 1: Defensive DOM & Cross-Tab Stores',
                        lessons: [
                            { id: 'les-31', title: '1.1 Preventing DOM XSS with escapeHtml & URL Sanitization', durationMins: 20, type: 'reading', summary: 'Securing dynamic imports and HTML templates.' },
                            { id: 'les-32', title: '1.2 Reactive State Validation Assessment', durationMins: 10, type: 'quiz', summary: 'Quiz on schema validation and XSS sanitization.' },
                        ],
                    },
                ],
                completedLessonIds: [],
                assessment: {
                    passingScore: 70,
                    lastScore: null,
                    passed: false,
                    questions: [
                        { id: 'q-31', prompt: 'Why must user-supplied URLs pass sanitizeUrl before assigning href or src?', options: ['To compress JPG bytes', 'To block javascript:, vbscript:, and protocol-relative schemes', 'To enable CSS animations'], correctIndex: 1 },
                    ],
                },
                certificateId: null,
            },
        ],
    };
}

function getStorage(customStorage) {
    if (customStorage) return customStorage;
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    return null;
}

function emitCmsChange(reason = 'update') {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('xivig:cms-change', { detail: { reason } }));
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            const ch = new BroadcastChannel(getAppStorageKey(CMS_SYNC_CHANNEL));
            ch.postMessage({ reason, at: Date.now() });
            ch.close();
        }
    } catch {}
}

export function loadCmsState(storage) {
    const store = getStorage(storage);
    const key = getAppStorageKey(CMS_STORAGE_KEY);
    try {
        const raw = store?.getItem(key);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.posts) && Array.isArray(parsed.courses)) {
                return parsed;
            }
        }
    } catch {}
    const defaults = createDefaultState();
    saveCmsState(defaults, storage, 'init');
    return defaults;
}

export function saveCmsState(state, storage, reason = 'update') {
    const store = getStorage(storage);
    try {
        store?.setItem(getAppStorageKey(CMS_STORAGE_KEY), JSON.stringify(state));
    } catch {}
    emitCmsChange(reason);
    return state;
}

export function resetCmsState(storage) {
    return saveCmsState(createDefaultState(), storage, 'reset');
}

// ---------------- BLOG CMS OPERATIONS ----------------

export function promoteScheduledPosts(referenceDate = new Date(), storage) {
    const state = loadCmsState(storage);
    let promoted = 0;
    const refMs = referenceDate.getTime();
    state.posts.forEach((post) => {
        if (post.status === 'scheduled' && post.scheduledAt) {
            const schedMs = Date.parse(post.scheduledAt);
            if (Number.isFinite(schedMs) && schedMs <= refMs) {
                post.status = 'published';
                post.publishedAt = schedMs;
                promoted += 1;
            }
        }
    });
    if (promoted > 0) saveCmsState(state, storage, 'posts-promoted');
    return promoted;
}

export function upsertBlogPost(payload, storage) {
    const state = loadCmsState(storage);
    const title = String(payload.title || '').trim();
    if (!title) throw new Error('Article title is required.');

    const slug = slugifyText(payload.slug || title);
    const existingIdx = payload.id ? state.posts.findIndex((p) => p.id === payload.id) : -1;
    const duplicateSlug = state.posts.find((p, i) => i !== existingIdx && p.slug === slug);
    if (duplicateSlug) throw new Error(`Slug "${slug}" is already used by "${duplicateSlug.title}".`);

    const status = ['draft', 'published', 'scheduled'].includes(payload.status) ? payload.status : 'draft';
    if (status === 'scheduled' && !payload.scheduledAt) {
        throw new Error('Scheduled articles require a publish date and time.');
    }

    const md = String(payload.contentMarkdown || '');
    const words = md.trim() ? md.trim().split(/\s+/).filter(Boolean).length : 0;
    const readMinutes = Math.max(1, Math.ceil(words / 200));
    const tags = Array.isArray(payload.tags)
        ? payload.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 12)
        : String(payload.tags || '').split(',').map((t) => t.trim()).filter(Boolean).slice(0, 12);

    const author = state.authors.find((a) => a.id === payload.authorId) || state.authors[0];
    const now = Date.now();

    const prevPost = existingIdx >= 0 ? state.posts[existingIdx] : null;
    const revisions = prevPost && Array.isArray(prevPost.revisions) ? [...prevPost.revisions] : [];
    if (prevPost) {
        revisions.unshift({
            id: nextUid('rev'),
            timestamp: now,
            author: author?.name || 'Editor',
            summary: payload.revisionNote || `Updated (${status})`,
            wordCount: words,
            contentMarkdown: prevPost.contentMarkdown || '',
        });
    }

    const record = {
        id: prevPost ? prevPost.id : nextUid('post'),
        title: title.slice(0, 140),
        slug,
        category: String(payload.category || 'UI Engineering').trim().slice(0, 48),
        tags,
        status,
        scheduledAt: status === 'scheduled' ? String(payload.scheduledAt) : '',
        authorId: author?.id || 'auth-1',
        featuredImage: sanitizeUrl(payload.featuredImage || 'images/dashboard-banner.png', {
            fallback: 'images/dashboard-banner.png',
            allowExternal: false,
            allowDataImage: true,
            allowHash: false,
        }),
        excerpt: String(payload.excerpt || md.replace(/[#>*`]/g, '').slice(0, 160)).trim(),
        contentMarkdown: md,
        contentHtml: String(payload.contentHtml || renderSafeMarkdown(md)),
        seo: {
            title: String(payload.seo?.title || title).trim().slice(0, 80),
            description: String(payload.seo?.description || payload.excerpt || '').trim().slice(0, 180),
            canonical: `/blog/${slug}`,
        },
        views: prevPost ? prevPost.views : 0,
        readMinutes,
        publishedAt: status === 'published' ? (prevPost?.publishedAt || now) : prevPost?.publishedAt || null,
        updatedAt: now,
        revisions: revisions.slice(0, 25),
    };

    if (existingIdx >= 0) {
        state.posts[existingIdx] = record;
    } else {
        state.posts.unshift(record);
    }

    saveCmsState(state, storage, 'posts');
    return record;
}

export function deleteBlogPost(postId, storage) {
    const state = loadCmsState(storage);
    const before = state.posts.length;
    state.posts = state.posts.filter((p) => p.id !== postId);
    saveCmsState(state, storage, 'posts');
    return state.posts.length < before;
}

export function restorePostRevision(postId, revisionId, storage) {
    const state = loadCmsState(storage);
    const post = state.posts.find((p) => p.id === postId);
    if (!post) throw new Error('Article not found.');
    const rev = (post.revisions || []).find((r) => r.id === revisionId);
    if (!rev) throw new Error('Revision snapshot not found.');

    post.revisions.unshift({
        id: `rev-${Date.now()}`,
        timestamp: Date.now(),
        author: 'Revision Restore',
        summary: `Snapshot before restoring "${rev.summary}"`,
        wordCount: (post.contentMarkdown || '').split(/\s+/).filter(Boolean).length,
        contentMarkdown: post.contentMarkdown,
    });
    post.contentMarkdown = rev.contentMarkdown;
    post.contentHtml = renderSafeMarkdown(rev.contentMarkdown);
    post.updatedAt = Date.now();
    saveCmsState(state, storage, 'posts');
    return post;
}

export function upsertAuthor(payload, storage) {
    const state = loadCmsState(storage);
    const name = String(payload.name || '').trim();
    if (!name) throw new Error('Author name is required.');
    const record = {
        id: payload.id || nextUid('auth'),
        name: name.slice(0, 64),
        role: String(payload.role || 'Contributor').trim().slice(0, 64),
        bio: String(payload.bio || '').trim().slice(0, 200),
        avatar: sanitizeUrl(payload.avatar || 'images/avatar-01.jpg', {
            fallback: 'images/avatar-01.jpg',
            allowExternal: false,
            allowDataImage: true,
            allowHash: false,
        }),
    };
    const idx = state.authors.findIndex((a) => a.id === record.id);
    if (idx >= 0) state.authors[idx] = record;
    else state.authors.push(record);
    saveCmsState(state, storage, 'authors');
    return record;
}

export function addMediaAsset(asset, storage) {
    const state = loadCmsState(storage);
    const safeUrl = sanitizeUrl(asset.url, { fallback: '', allowExternal: false, allowDataImage: true, allowHash: false });
    if (!safeUrl) throw new Error('Invalid image URL or payload.');
    const record = {
        id: nextUid('med'),
        title: String(asset.title || 'Optimized Asset').trim().slice(0, 64),
        url: safeUrl,
        mime: String(asset.mime || 'image/webp'),
        width: Number(asset.width) || 1200,
        height: Number(asset.height) || 800,
        sizeKb: Number(asset.sizeKb) || 0,
        optimized: Boolean(asset.optimized),
    };
    state.mediaLibrary.unshift(record);
    saveCmsState(state, storage, 'media');
    return record;
}

// ---------------- LEARNING MANAGEMENT (LMS) OPERATIONS ----------------

export function getCourseProgress(course) {
    if (!course) return { completed: 0, total: 0, percent: 0 };
    const allLessons = (course.modules || []).flatMap((m) => m.lessons || []);
    const total = allLessons.length;
    if (total === 0) return { completed: 0, total: 0, percent: 0 };
    const completedSet = new Set(course.completedLessonIds || []);
    const completed = allLessons.filter((l) => completedSet.has(l.id)).length;
    return {
        completed,
        total,
        percent: Math.round((completed / total) * 100),
    };
}

export function toggleCourseEnrollment(courseId, storage) {
    const state = loadCmsState(storage);
    const course = state.courses.find((c) => c.id === courseId);
    if (!course) throw new Error('Course not found.');
    course.enrolled = !course.enrolled;
    course.enrolledStudents = Math.max(0, (course.enrolledStudents || 0) + (course.enrolled ? 1 : -1));
    saveCmsState(state, storage, 'courses');
    return course;
}

export function toggleLessonCompletion(courseId, lessonId, storage) {
    const state = loadCmsState(storage);
    const course = state.courses.find((c) => c.id === courseId);
    if (!course) throw new Error('Course not found.');
    const set = new Set(course.completedLessonIds || []);
    if (set.has(lessonId)) set.delete(lessonId);
    else set.add(lessonId);
    course.completedLessonIds = Array.from(set);

    const prog = getCourseProgress(course);
    if (prog.percent === 100 && (!course.assessment?.questions?.length || course.assessment?.passed)) {
        if (!course.certificateId) {
            course.certificateId = `CERT-XIV-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
        }
    }
    saveCmsState(state, storage, 'courses');
    return { course, progress: prog };
}

export function submitCourseAssessment(courseId, selectedAnswers, storage) {
    const state = loadCmsState(storage);
    const course = state.courses.find((c) => c.id === courseId);
    if (!course || !course.assessment) throw new Error('Assessment not configured for this course.');

    const questions = course.assessment.questions || [];
    if (questions.length === 0) throw new Error('No assessment questions defined.');

    let correctCount = 0;
    questions.forEach((q, idx) => {
        if (Number(selectedAnswers[q.id] ?? selectedAnswers[idx]) === Number(q.correctIndex)) {
            correctCount += 1;
        }
    });

    const score = Math.round((correctCount / questions.length) * 100);
    const passed = score >= (course.assessment.passingScore || 70);
    course.assessment.lastScore = score;
    course.assessment.passed = passed;

    if (passed) {
        // Also mark quiz lessons completed
        (course.modules || []).forEach((m) => {
            (m.lessons || []).forEach((l) => {
                if (l.type === 'quiz' && !course.completedLessonIds.includes(l.id)) {
                    course.completedLessonIds.push(l.id);
                }
            });
        });
        const prog = getCourseProgress(course);
        if (prog.percent === 100 && !course.certificateId) {
            course.certificateId = `CERT-XIV-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
        }
    }

    saveCmsState(state, storage, 'courses');
    return { score, passed, correctCount, totalQuestions: questions.length, certificateId: course.certificateId };
}

export function upsertCourse(payload, storage) {
    const state = loadCmsState(storage);
    const title = String(payload.title || '').trim();
    if (!title) throw new Error('Course title is required.');

    const existingIdx = payload.id ? state.courses.findIndex((c) => c.id === payload.id) : -1;
    const prev = existingIdx >= 0 ? state.courses[existingIdx] : null;
    const instructor = state.instructors.find((i) => i.id === payload.instructorId) || state.instructors[0];

    const record = {
        id: prev ? prev.id : nextUid('crs'),
        title: title.slice(0, 120),
        category: String(payload.category || 'UI/UX Design').trim().slice(0, 48),
        instructorId: instructor?.id || 'inst-1',
        coverImage: sanitizeUrl(payload.coverImage || 'images/gallery-item-01.jpg', {
            fallback: 'images/gallery-item-01.jpg',
            allowExternal: false,
            allowDataImage: true,
            allowHash: false,
        }),
        level: String(payload.level || 'Intermediate'),
        rating: prev ? prev.rating : 5.0,
        enrolledStudents: prev ? prev.enrolledStudents : 1,
        enrolled: prev ? prev.enrolled : true,
        description: String(payload.description || '').trim(),
        modules: Array.isArray(payload.modules) && payload.modules.length > 0
            ? payload.modules
            : (prev?.modules || [{
                id: `mod-${Date.now()}`,
                title: 'Module 1: Core Foundations',
                lessons: [{ id: `les-${Date.now()}`, title: '1.1 Course Introduction', durationMins: 12, type: 'video', summary: 'Overview of learning outcomes.' }],
            }]),
        completedLessonIds: prev ? prev.completedLessonIds : [],
        assessment: payload.assessment || prev?.assessment || {
            passingScore: 70,
            lastScore: null,
            passed: false,
            questions: [{
                id: `q-${Date.now()}`,
                prompt: `What is the primary discipline of "${title}"?`,
                options: [String(payload.category || 'Engineering'), 'Legacy Tape Backup', 'Unrelated'],
                correctIndex: 0,
            }],
        },
        certificateId: prev ? prev.certificateId : null,
    };

    if (existingIdx >= 0) state.courses[existingIdx] = record;
    else state.courses.unshift(record);

    saveCmsState(state, storage, 'courses');
    return record;
}

export function upsertInstructor(payload, storage) {
    const state = loadCmsState(storage);
    const name = String(payload.name || '').trim();
    if (!name) throw new Error('Instructor name is required.');
    const record = {
        id: payload.id || nextUid('inst'),
        name: name.slice(0, 64),
        specialty: String(payload.specialty || 'Systems Engineering').trim().slice(0, 80),
        bio: String(payload.bio || '').trim().slice(0, 200),
        rating: Number(payload.rating) || 4.9,
        studentsCount: Number(payload.studentsCount) || 0,
        avatar: sanitizeUrl(payload.avatar || 'images/avatar-01.jpg', {
            fallback: 'images/avatar-01.jpg',
            allowExternal: false,
            allowDataImage: true,
            allowHash: false,
        }),
    };
    const idx = state.instructors.findIndex((i) => i.id === record.id);
    if (idx >= 0) state.instructors[idx] = record;
    else state.instructors.push(record);
    saveCmsState(state, storage, 'instructors');
    return record;
}
