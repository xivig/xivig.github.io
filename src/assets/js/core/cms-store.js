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
let scheduledPublishingInterval = null;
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
        schemaVersion: 6,
        authors: [
            { id: 'auth-1', name: 'Marcus Architect', role: 'Chief Systems Officer', bio: 'Designs zero-hydration dashboard shells and SCSS token pipelines.', avatar: 'images/avatar-01.jpg' },
            { id: 'auth-2', name: 'Elena Vance', role: 'Lead Staff Writer', bio: 'Covers CSS Grid, Vite 8 bundling, and accessibility telemetry.', avatar: 'images/avatar-jane.jpg' },
            { id: 'auth-3', name: 'Alex Carter', role: 'Principal Architect', bio: 'Maintains XIVIG Commerce and Studio preference engines.', avatar: 'images/avatar-05.jpg' },
        ],
        categories: [
            { id: 'cat-architecture', name: 'Architecture', description: 'Design systems, layout architecture, and token standards.', color: 'primary' },
            { id: 'cat-engineering', name: 'Engineering', description: 'Frontend performance, build tooling, and runtime optimization.', color: 'info' },
            { id: 'cat-security', name: 'Security', description: 'Application security, privacy, and permission boundaries.', color: 'success' },
            { id: 'cat-releases', name: 'Releases', description: 'Product changelogs, launches, and migration guides.', color: 'warning' },
            { id: 'cat-ui-engineering', name: 'UI Engineering', description: 'Interface systems and frontend implementation.', color: 'primary' },
            { id: 'cat-vanilla-js', name: 'Vanilla JS', description: 'Browser APIs, JavaScript patterns, and application state.', color: 'info' },
            { id: 'cat-devops-build', name: 'DevOps & Build', description: 'Build pipelines, delivery, and operational quality.', color: 'success' },
        ],
        tags: ['VanillaJS', 'SCSS Tokens', 'Vite', 'Architecture', 'WCAG AA', 'Contrast', 'Theming', 'BroadcastChannel', 'LocalStorage', 'DOM', 'CI/CD', 'QA'],
        comments: [
            { id: 'comment-1', postId: 'post-1', name: 'Riley Morgan', email: 'riley@example.com', content: 'The explanation of the token pipeline was especially useful. Would love a follow-up on migration strategy.', status: 'pending', createdAt: now - 1000 * 60 * 24 },
            { id: 'comment-2', postId: 'post-1', name: 'Sam Patel', email: 'sam@example.com', content: 'We adopted a similar spacing scale last quarter and it made reviews much more consistent.', status: 'approved', createdAt: now - 1000 * 60 * 60 * 7 },
            { id: 'comment-3', postId: 'post-2', name: 'Taylor Chen', email: 'taylor@example.com', content: 'Could you share how you test contrast across both themes?', status: 'pending', createdAt: now - 1000 * 60 * 60 * 26 },
            { id: 'comment-4', postId: 'post-2', name: 'Morgan Lee', email: 'morgan@example.com', content: 'Great notes. The surface hierarchy examples made this click for our team.', status: 'approved', createdAt: now - 1000 * 60 * 60 * 52 },
            { id: 'comment-5', postId: 'post-5', name: 'Devon Brooks', email: 'devon@example.com', content: 'Keeping synchronous head hydration under 30 lines completely eliminated dark-mode flicker on slow devices.', status: 'approved', createdAt: now - 1000 * 60 * 60 * 30 },
            { id: 'comment-6', postId: 'post-6', name: 'Hannah Kim', email: 'hannah@example.com', content: 'IntersectionObserver chart mounting dropped our initial dashboard payload noticeably.', status: 'approved', createdAt: now - 1000 * 60 * 60 * 40 },
            { id: 'comment-7', postId: 'post-7', name: 'Lucas Bennett', email: 'lucas@example.com', content: 'The capability scope table for ExtensionRegistry is a great pattern for third-party plugins.', status: 'approved', createdAt: now - 1000 * 60 * 60 * 18 },
        ],
        subscribers: [
            { id: 'sub-1', name: 'Jamie Rivers', email: 'jamie@example.com', status: 'active', source: 'Journal footer', consentAt: now - 86400000 * 28, subscribedAt: now - 86400000 * 28, updatedAt: now - 86400000 * 28 },
            { id: 'sub-2', name: 'Priya Nair', email: 'priya@example.com', status: 'active', source: 'Journal footer', consentAt: now - 86400000 * 16, subscribedAt: now - 86400000 * 16, updatedAt: now - 86400000 * 16 },
            { id: 'sub-3', name: 'Theo Martin', email: 'theo@example.com', status: 'unsubscribed', source: 'Editorial event', consentAt: now - 86400000 * 42, subscribedAt: now - 86400000 * 42, updatedAt: now - 86400000 * 3 },
            { id: 'sub-4', name: 'Avery Kim', email: 'avery@example.com', status: 'active', source: 'Journal footer', consentAt: now - 86400000 * 4, subscribedAt: now - 86400000 * 4, updatedAt: now - 86400000 * 4 },
        ],
        newsletterCampaigns: [
            { id: 'campaign-1', name: 'The Weekly Architecture Digest', subject: 'This week in digital architecture', previewText: 'New ideas on design systems, performance, and product craft.', contentMarkdown: '## This week from XIVIG\n\nA concise roundup of new articles and practical ideas for your team.', status: 'draft', scheduledAt: '', createdAt: now - 86400000 * 2, updatedAt: now - 86400000 },
        ],
        blogSettings: {
            siteName: 'XIVIG Journal',
            tagline: 'Ideas for better digital workspaces',
            description: 'Engineering, design, and product insights from the XIVIG team.',
            baseUrl: '',
            postsPerPage: 10,
            defaultStatus: 'draft',
            commentsEnabled: true,
            moderationRequired: true,
            newsletterEnabled: true,
            seoTitleTemplate: '%title% | XIVIG Journal',
        },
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
                excerpt: 'How combining modular ES2022 Vanilla JS, 4px optical spacing hierarchies, and Vite 8 bundling creates instantaneous dashboard rendering without framework overhead.',
                contentMarkdown: `## The Principle of Instantaneous Telemetry
Traditional administrative dashboards often suffer from heavy framework hydration delays, duplicated state trees, and layout shift during initial paint. When an operator opens an operational console, every extra 200ms of scripting blocks situational awareness.

> "The truly elite interface is invisible; it elevates human decision-making with instant data clarity."

## Why DOM-First Navigation Wins
Instead of duplicating sidebar structures in separate JSON manifests that can drift out of sync, XIVIG derives its runtime navigation graph directly from the compiled semantic DOM.

### Key Architectural Takeaways
- Zero hydration delay via native **ES2022 Modules** and conditional lazy imports in \`main.js\`.
- Unified Porcelain Light and Obsidian Dark CSS custom properties across all 25 reusable component families.
- Automated link, asset, and viewport regression verification on every build.

## Synchronous Theme Hydration in Head
To prevent unstyled flashes between light and dark themes, a tiny inline script reads the validated \`xivig_studio_config_v3\` envelope before the stylesheet finishes painting:

\`\`\`js
const savedTheme = studio?.atmosphere || localStorage.getItem('xivig-global-theme') || 'light';
document.documentElement.setAttribute('data-bs-theme', savedTheme);
\`\`\`

### Deterministic Deployment Targets
Whether your team ships flat static HTML on GitHub Pages, standalone micro-apps, or Laravel Blade templates, sharing a single \`src/\` source tree keeps design tokens and markup aligned.`,
                contentHtml: '',
                seo: {
                    title: 'Architecting Next-Gen Workspaces | XIVIG Engineering',
                    description: 'Learn modular Vanilla JS and semantic design token patterns for high-speed admin consoles.',
                    canonical: '/blog/architecting-next-generation-workspaces',
                },
                views: 42800,
                readMinutes: 6,
                publishedAt: now - 86400000 * 2,
                updatedAt: now - 86400000 * 1,
                revisions: [
                    { id: 'rev-1', timestamp: now - 86400000 * 5, author: 'Marcus Architect', summary: 'Initial published draft', wordCount: 240, contentMarkdown: '## Initial Draft\nFirst release of architectural workspace guide.' },
                ],
            },
            {
                id: 'post-2',
                title: 'Porcelain Light & Obsidian Dark Contrast Engineering',
                slug: 'porcelain-light-obsidian-dark-contrast',
                category: 'Design Systems',
                tags: ['WCAG AA', 'Contrast', 'Theming', 'SCSS Tokens'],
                status: 'published',
                scheduledAt: '',
                authorId: 'auth-2',
                featuredImage: 'images/blog-cover-themes.svg',
                excerpt: 'Designing calm daylight porcelain surfaces alongside low-glare neutral dark elevations with verified WCAG 2.2 AA contrast ratios across every interactive control.',
                contentMarkdown: `## Surface Hierarchy Without Glare
Porcelain Light relies on a subtle \`#F6F8FC\` canvas paired with crisp \`#FFFFFF\` elevated cards and \`#E6EBF3\` hairline borders. That separation lets data tables and metric cards breathe without heavy drop shadows.

> "Color contrast is not a post-launch polish item; it is structural typography."

## Calibrating Obsidian Dark Surfaces
Dark mode fails when teams simply invert hex colors. Pure \`#000000\` backgrounds create halation against white text, while overly blue slates wash out semantic badges.

### Layered Dark Elevations
- Primary page canvas anchored at \`#080B0E\` / \`#0A0B0F\`.
- Elevated glass cards at \`rgba(15, 23, 42, 0.65)\` with \`1px solid rgba(255, 255, 255, 0.08)\`.
- Brand Indigo \`#4059E8\` paired with luminous \`#818CF8\` hover states for dark surfaces.

## Automated Contrast Auditing
Every release executes Playwright contrast checks across Core Routes in both light and dark modes, verifying that body copy exceeds **4.5:1** and focus indicators remain clearly visible under keyboard navigation.

\`\`\`css
:root {
  --xv-brand: #4059E8;
  --xv-focus-ring: 0 0 0 3px rgba(64, 89, 232, 0.3);
}
\`\`\``,
                contentHtml: '',
                seo: { title: 'Porcelain Light & Obsidian Dark Contrast', description: 'Semantic dual-theme token guide for WCAG AA dashboards.', canonical: '/blog/porcelain-light-obsidian-dark-contrast' },
                views: 28400,
                readMinutes: 5,
                publishedAt: now - 86400000 * 4,
                updatedAt: now - 86400000 * 1,
                revisions: [],
            },
            {
                id: 'post-5',
                title: 'Unified Multi-Page Brand Architecture with Vite 8 & Handlebars',
                slug: 'unified-multi-page-brand-architecture-vite-8',
                category: 'Architecture',
                tags: ['Vite', 'Architecture', 'SCSS Tokens', 'QA'],
                status: 'published',
                scheduledAt: '',
                authorId: 'auth-1',
                featuredImage: 'images/xivig-dashboard-preview.png',
                excerpt: 'How XIVIG structures a dedicated multi-page brand site alongside an enterprise admin application without duplicating CSS bundles or breaking GitHub Pages routing.',
                contentMarkdown: `## One Source Tree, Multiple Delivery Surfaces
Product teams often struggle to keep marketing pages, documentation portals, and web applications aligned visually. When they live in separate repositories with different CSS setups, typography and navigation drift immediately.

## Shared Partials and Token Parity
By compiling \`src/home/*.html\` with the exact same Vite 8 pipeline and \`home-bundle.scss\` stylesheet as the Journal and Academy views, every public surface inherits identical spacing, glassmorphism, and theme persistence.

### How Dual-Target Exports Work
- **Integrated Deployment**: \`dist/home/\` sits cleanly beside \`dist/index.html\`, \`dist/blog.html\`, and \`dist/academy.html\` on GitHub Pages.
- **Portable Standalone Root**: \`home/\` packages self-contained assets and \`home.classic.js\` for offline \`file://\` inspection.
- **Shared Router Parity**: \`src/tasks/lib/page-router.js\` enforces strict path validation, 404 handling, and query preservation across dev and prod.

## Smooth Cross-Document Navigation
Combining native \`@view-transition { navigation: auto; }\` with offset-aware anchor scrolling ensures clicking between Features, Pricing, Docs, Blog, and Academy feels instantaneous and cohesive.`,
                contentHtml: '',
                seo: { title: 'Unified Multi-Page Brand Architecture', description: 'Building cohesive multi-page brand and app surfaces with Vite 8.', canonical: '/blog/unified-multi-page-brand-architecture-vite-8' },
                views: 19650,
                readMinutes: 7,
                publishedAt: now - 86400000 * 6,
                updatedAt: now - 86400000 * 2,
                revisions: [],
            },
            {
                id: 'post-6',
                title: 'Viewport-Gated Chart Rendering & Tree-Shaken ECharts',
                slug: 'viewport-gated-chart-rendering-echarts',
                category: 'Engineering',
                tags: ['Vite', 'Architecture', 'DOM', 'QA'],
                status: 'published',
                scheduledAt: '',
                authorId: 'auth-2',
                featuredImage: 'images/blog-cover-architecture.svg',
                excerpt: 'Cutting initial JavaScript payloads on analytics-heavy routes by tree-shaking ECharts modules and deferring below-the-fold canvas initialization with IntersectionObserver.',
                contentMarkdown: `## The Cost of Eager Data Visualization
Analytics dashboards frequently bundle four charting libraries upfront even when half the widgets sit below the fold. On mid-tier mobile devices, parsing megabytes of chart code at startup stalls interaction readiness.

## Tree-Shaking ECharts Core
Instead of importing the entire ECharts namespace, XIVIG imports only the specific renderers, grid components, and series charts required by each view:

\`\`\`js
import * as echarts from 'echarts/core';
import { LineChart, BarChart } from 'echarts/charts';
import { CanvasRenderer } from 'echarts/renderers';
\`\`\`

### Lazy Mounting with IntersectionObserver
- Below-the-fold chart containers register lightweight observers in \`lazy-chart.js\`.
- Charts initialize only when entering the viewport, preserving main-thread responsiveness.
- External JSON feeds in \`public/data/\` decouple sample series from application bundles.

## Dual Runtime Compatibility
Even when opened directly via \`file://\`, split classic IIFE chunks load on demand through \`window.__xivigLoadClassic\` with deterministic caching.`,
                contentHtml: '',
                seo: { title: 'Viewport-Gated Chart Rendering', description: 'Tree-shaken ECharts and lazy IntersectionObserver mounting in XIVIG.', canonical: '/blog/viewport-gated-chart-rendering-echarts' },
                views: 17320,
                readMinutes: 6,
                publishedAt: now - 86400000 * 8,
                updatedAt: now - 86400000 * 3,
                revisions: [],
            },
            {
                id: 'post-7',
                title: 'Capability-Scoped Extensions & Hardened Client Security',
                slug: 'capability-scoped-extensions-client-security',
                category: 'Security',
                tags: ['LocalStorage', 'DOM', 'CI/CD', 'QA'],
                status: 'published',
                scheduledAt: '',
                authorId: 'auth-3',
                featuredImage: 'images/blog-cover-security.svg',
                excerpt: 'Enforcing least-privilege permission boundaries in ExtensionRegistry, neutralizing CSV formula injection, and validating compiled bundles automatically.',
                contentMarkdown: `## Least Privilege in Frontend Plugins
When applications allow custom hooks for status checks, keyboard shortcuts, or internationalization, passing a mutable global registry exposes sensitive state to third-party scripts.

> "Security boundaries in the browser start with immutable contexts and explicit capability grants."

## Frozen Hook Contexts
\`ExtensionRegistry\` restricts extensions to explicit scopes such as \`hooks:status\`, \`ui:shortcuts\`, \`a11y:announce\`, \`sw:cache\`, and \`i18n:direction\`. Unauthorized hooks are blocked immediately and permissions can be revoked at runtime.

### Defense-in-Depth Checklist
- Strict HTML escaping (\`escapeHtml\`) and URL scheme allowlisting (\`sanitizeUrl\`) across all dynamic templates.
- CSV formula neutralization on Report Builder and Commerce exports.
- Automated \`audit:dist\` scanning of all compiled HTML, JS, CSS, and JSON artifacts for unallowlisted CDNs or unsafe URI schemes.

## Schema-Validated Imports
Theme Studio v3 rejects oversized JSON imports (>16 KB), invalid enums, and prototype pollution keys before applying a single CSS variable.`,
                contentHtml: '',
                seo: { title: 'Capability-Scoped Extensions & Security', description: 'Frontend permission boundaries and bundle auditing in XIVIG.', canonical: '/blog/capability-scoped-extensions-client-security' },
                views: 14900,
                readMinutes: 7,
                publishedAt: now - 86400000 * 10,
                updatedAt: now - 86400000 * 4,
                revisions: [],
            },
            {
                id: 'post-8',
                title: 'Reproducible Static Builds & SHA-256 Artifact Verification',
                slug: 'reproducible-static-builds-sha256-verification',
                category: 'DevOps & Build',
                tags: ['CI/CD', 'Vite', 'QA', 'Architecture'],
                status: 'published',
                scheduledAt: '',
                authorId: 'auth-1',
                featuredImage: 'images/blog-cover-devops.svg',
                excerpt: 'Eliminating non-deterministic timestamps and random hashes in static builds so consecutive CI runs produce byte-for-byte identical distribution directories.',
                contentMarkdown: `## Why Reproducibility Matters for UI Kits
If two builds from the exact same commit emit different CSS hashes, sitemaps, or manifest timestamps, security teams cannot verify provenance or trace regressions cleanly.

## Normalizing Timestamps with SOURCE_DATE_EPOCH
In \`src/tasks/lib/build-meta.js\`, build metadata, sitemaps, and manifests honor \`SOURCE_DATE_EPOCH\` and git commit timestamps rather than wall-clock \`Date.now()\` calls.

### Inside the Quality Gate
- **Link & Asset Audit**: \`npm run lint:links\` validates every internal anchor, image, script, and stylesheet across \`dist/\`, \`docs/\`, and \`home/\`.
- **Double-Build Diff**: \`npm run verify:reproducible\` executes two clean builds and compares SHA-256 digests across thousands of output artifacts.
- **Playwright Matrix**: Automated Chromium checks verify 5 responsive breakpoints from 320px to 1440px and offline \`file://\` execution.`,
                contentHtml: '',
                seo: { title: 'Reproducible Static Builds & Verification', description: 'SHA-256 deterministic build engineering with Vite 8 and Node.', canonical: '/blog/reproducible-static-builds-sha256-verification' },
                views: 12450,
                readMinutes: 5,
                publishedAt: now - 86400000 * 12,
                updatedAt: now - 86400000 * 5,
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
            { id: 'inst-1', name: 'Prof. Devonne Wallbridge', specialty: 'UI/UX Architecture & Design Systems', bio: '14+ years building enterprise design token architectures, optical 4px grids, and WCAG 2.2 AA component primitives.', rating: 4.9, studentsCount: 1420, avatar: 'images/avatar-jane.jpg' },
            { id: 'inst-2', name: 'Dr. Julian Mercer', specialty: 'Distributed Cloud & Edge CI/CD', bio: 'Former principal systems architect specializing in multi-region edge caching, Vite 8 bundling, and deterministic releases.', rating: 4.8, studentsCount: 980, avatar: 'images/avatar-01.jpg' },
            { id: 'inst-3', name: 'Aria Montgomery', specialty: 'Vanilla JS & DOM Performance', bio: 'Web runtime optimization specialist and tooling author focused on zero-dependency ES2022 state engines.', rating: 4.9, studentsCount: 1210, avatar: 'images/avatar-05.jpg' },
            { id: 'inst-4', name: 'Marcus Vance', specialty: 'Application Security & Hardening', bio: 'Leads capability-scoped extension sandboxes, DOM XSS sanitization, and SPDX provenance pipelines.', rating: 4.9, studentsCount: 860, avatar: 'images/avatar-02.jpg' },
            { id: 'inst-5', name: 'Elena Rostova', specialty: 'Data Visualization & Telemetry', bio: 'Architects tree-shaken ECharts, ApexCharts, and viewport-gated analytics dashboards for high-density consoles.', rating: 4.8, studentsCount: 740, avatar: 'images/avatar-03.jpg' },
            { id: 'inst-6', name: 'Daniel Okafor', specialty: 'Laravel & Full-Stack Integration', bio: 'Maintains static-to-Blade generators, REST API bridges, and enterprise portal deployment patterns.', rating: 4.9, studentsCount: 690, avatar: 'images/avatar-john.jpg' },
        ],
        enrollments: [
            { id: 'enr-1', name: 'Liam Henderson', email: 'liam@example.com', courseId: 'crs-1', status: 'completed', progress: 100, score: 96, certificateId: 'CERT-XIV-2026-1042', enrolledAt: now - 86400000 * 45, updatedAt: now - 86400000 * 3 },
            { id: 'enr-2', name: 'Sophia Patel', email: 'sophia@example.com', courseId: 'crs-2', status: 'active', progress: 74, score: 88, certificateId: '', enrolledAt: now - 86400000 * 18, updatedAt: now - 86400000 },
            { id: 'enr-3', name: 'Noah Brooks', email: 'noah@example.com', courseId: 'crs-1', status: 'completed', progress: 100, score: 92, certificateId: 'CERT-XIV-2026-2058', enrolledAt: now - 86400000 * 30, updatedAt: now - 86400000 * 5 },
            { id: 'enr-4', name: 'Maya Lin', email: 'maya@example.com', courseId: 'crs-3', status: 'active', progress: 48, score: null, certificateId: '', enrolledAt: now - 86400000 * 9, updatedAt: now - 86400000 * 2 },
        ],
        courses: [
            {
                id: 'crs-1',
                title: 'UI/UX Basic Fundamentals & Design Systems',
                slug: 'ui-ux-basic-fundamentals-design-systems',
                status: 'published',
                category: 'UI/UX Design',
                instructorId: 'inst-1',
                coverImage: 'images/blog-cover-themes.svg',
                level: 'Intermediate',
                rating: 4.9,
                enrolledStudents: 2,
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
                slug: 'distributed-cloud-architecture-edge-ci-cd',
                status: 'published',
                category: 'Cloud Architecture',
                instructorId: 'inst-2',
                coverImage: 'images/blog-cover-devops.svg',
                level: 'Advanced',
                rating: 4.8,
                enrolledStudents: 1,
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
                slug: 'vanilla-js-zero-dependency-dom-engineering',
                status: 'published',
                category: 'Vanilla JS & DOM',
                instructorId: 'inst-3',
                coverImage: 'images/blog-cover-architecture.svg',
                level: 'All Levels',
                rating: 4.9,
                enrolledStudents: 1,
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
            {
                id: 'crs-4',
                title: 'Capability-Scoped Security & Bundle Auditing',
                slug: 'capability-scoped-security-bundle-auditing',
                status: 'published',
                category: 'Application Security',
                instructorId: 'inst-4',
                coverImage: 'images/blog-cover-security.svg',
                level: 'Intermediate',
                rating: 4.9,
                enrolledStudents: 310,
                enrolled: false,
                description: 'Design frozen extension contexts, neutralize CSV formula payloads, and enforce automated compiled-artifact security gates.',
                modules: [
                    {
                        id: 'mod-41',
                        title: 'Module 1: Permission Boundaries & Sanitization',
                        lessons: [
                            { id: 'les-41', title: '1.1 Capability Scopes in ExtensionRegistry', durationMins: 18, type: 'video', summary: 'Isolating plugin hooks with frozen capability contexts.' },
                            { id: 'les-42', title: '1.2 Automated Dist Security Audits', durationMins: 15, type: 'reading', summary: 'Scanning HTML/JS outputs for unsafe URIs and unallowlisted CDNs.' },
                        ],
                    },
                ],
                completedLessonIds: [],
                assessment: {
                    passingScore: 70,
                    lastScore: null,
                    passed: false,
                    questions: [
                        { id: 'q-41', prompt: 'What does ExtensionRegistry pass to hook callbacks?', options: ['The mutable registry instance', 'A frozen isolated context scoped to granted permissions', 'Global window storage'], correctIndex: 1 },
                    ],
                },
                certificateId: null,
            },
            {
                id: 'crs-5',
                title: 'Multi-Engine Data Visualization & Lazy Telemetry',
                slug: 'multi-engine-data-visualization-lazy-telemetry',
                status: 'published',
                category: 'Data Visualization',
                instructorId: 'inst-5',
                coverImage: 'images/xivig-dashboard-preview.png',
                level: 'Intermediate',
                rating: 4.8,
                enrolledStudents: 275,
                enrolled: false,
                description: 'Pair tree-shaken ECharts, ApexCharts, and Chart.js with IntersectionObserver lazy mounting and decoupled JSON feeds.',
                modules: [
                    {
                        id: 'mod-51',
                        title: 'Module 1: Tree-Shaking & Viewport Gating',
                        lessons: [
                            { id: 'les-51', title: '1.1 ECharts Core Modular Imports', durationMins: 16, type: 'video', summary: 'Importing only required chart renderers and series.' },
                            { id: 'les-52', title: '1.2 IntersectionObserver Chart Lifecycle', durationMins: 14, type: 'reading', summary: 'Deferring below-the-fold canvas work until visible.' },
                        ],
                    },
                ],
                completedLessonIds: [],
                assessment: {
                    passingScore: 70,
                    lastScore: null,
                    passed: false,
                    questions: [
                        { id: 'q-51', prompt: 'Why mount below-the-fold charts via IntersectionObserver?', options: ['To block page scrolling', 'To reduce startup main-thread work until the widget enters view', 'To disable tooltips'], correctIndex: 1 },
                    ],
                },
                certificateId: null,
            },
            {
                id: 'crs-6',
                title: 'Static-to-Laravel Blade & Full-Stack Integration',
                slug: 'static-to-laravel-blade-full-stack-integration',
                status: 'published',
                category: 'Full-Stack Laravel',
                instructorId: 'inst-6',
                coverImage: 'images/dashboard-banner.png',
                level: 'Advanced',
                rating: 4.9,
                enrolledStudents: 215,
                enrolled: false,
                description: 'Transform compiled Vite distributions into categorized Blade templates, XivigPageController routes, and production APIs.',
                modules: [
                    {
                        id: 'mod-61',
                        title: 'Module 1: Automated Blade Scaffolding',
                        lessons: [
                            { id: 'les-61', title: '1.1 Layout Extraction & Asset Rewriting', durationMins: 20, type: 'video', summary: 'Mapping static HTML layouts cleanly to Blade @extends and @yield sections.' },
                            { id: 'les-62', title: '1.2 Connecting Live Auth & API Endpoints', durationMins: 18, type: 'reading', summary: 'Configuring XIVIG_API_BASE_URL and CSRF headers.' },
                        ],
                    },
                ],
                completedLessonIds: [],
                assessment: {
                    passingScore: 70,
                    lastScore: null,
                    passed: false,
                    questions: [
                        { id: 'q-61', prompt: 'Which command generates Laravel Blade views and routes from dist/?', options: ['npm run laravel:generate', 'npm run lint:links', 'npm run images'], correctIndex: 0 },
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
                const defaults = createDefaultState();
                parsed.authors = Array.isArray(parsed.authors) ? parsed.authors : defaults.authors;
                parsed.mediaLibrary = Array.isArray(parsed.mediaLibrary) ? parsed.mediaLibrary : defaults.mediaLibrary;
                parsed.categories = Array.isArray(parsed.categories) ? parsed.categories : defaults.categories;
                parsed.tags = Array.isArray(parsed.tags) ? parsed.tags : Array.from(new Set(parsed.posts.flatMap((post) => post.tags || [])));
                parsed.comments = Array.isArray(parsed.comments) ? parsed.comments : defaults.comments;
                parsed.subscribers = Array.isArray(parsed.subscribers) ? parsed.subscribers : defaults.subscribers;
                parsed.newsletterCampaigns = Array.isArray(parsed.newsletterCampaigns) ? parsed.newsletterCampaigns : defaults.newsletterCampaigns;
                parsed.blogSettings = { ...defaults.blogSettings, ...(parsed.blogSettings || {}) };
                parsed.enrollments = Array.isArray(parsed.enrollments) ? parsed.enrollments : [];
                parsed.courses = parsed.courses.map((course) => ({
                    ...course,
                    slug: String(course.slug || slugifyText(course.title)),
                    status: ['draft', 'published', 'archived'].includes(course.status) ? course.status : 'published',
                }));
                const existingVersion = Number(parsed.schemaVersion || 0);
                if (existingVersion < 6) {
                    const byPostId = new Map(parsed.posts.map((p) => [p.id, p]));
                    for (const defPost of defaults.posts) {
                        const existing = byPostId.get(defPost.id);
                        if (!existing) {
                            parsed.posts.push(defPost);
                        } else if (
                            ['post-1', 'post-2'].includes(defPost.id)
                            && String(existing.contentMarkdown || '').length < 480
                        ) {
                            Object.assign(existing, {
                                featuredImage: defPost.featuredImage,
                                excerpt: defPost.excerpt,
                                contentMarkdown: defPost.contentMarkdown,
                                readMinutes: defPost.readMinutes,
                                tags: defPost.tags,
                                category: defPost.category,
                            });
                        }
                    }
                    const byInstructorId = new Map(parsed.instructors.map((i) => [i.id, i]));
                    for (const defInst of defaults.instructors) {
                        const existing = byInstructorId.get(defInst.id);
                        if (!existing) {
                            parsed.instructors.push(defInst);
                        } else if (String(existing.bio || '').length < 90) {
                            Object.assign(existing, {
                                specialty: defInst.specialty,
                                bio: defInst.bio,
                                studentsCount: Math.max(Number(existing.studentsCount || 0), defInst.studentsCount),
                            });
                        }
                    }
                    const byCourseId = new Map(parsed.courses.map((c) => [c.id, c]));
                    for (const defCourse of defaults.courses) {
                        const existing = byCourseId.get(defCourse.id);
                        if (!existing) {
                            parsed.courses.push(defCourse);
                        } else if (['images/gallery-item-01.jpg', 'images/hero-background.jpg', 'images/product-04.jpg'].includes(existing.coverImage)) {
                            existing.coverImage = defCourse.coverImage;
                        }
                    }
                    const existingCommentIds = new Set(parsed.comments.map((c) => c.id));
                    for (const defComment of defaults.comments) {
                        if (!existingCommentIds.has(defComment.id)) {
                            parsed.comments.push(defComment);
                        }
                    }
                    parsed.schemaVersion = 6;
                    saveCmsState(parsed, storage, 'migrate-v6');
                }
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
    } catch (error) {
        const message = error?.name === 'QuotaExceededError'
            ? 'CMS storage is full. Remove unused media or clear space before saving.'
            : 'CMS changes could not be saved in this browser.';
        throw new Error(message, { cause: error });
    }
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

/** Best-effort static-site scheduler. A hosted backend should run this job server-side. */
export function startScheduledPostPublishing(onPublish) {
    const publishDue = () => {
        try {
            const promoted = promoteScheduledPosts();
            if (promoted > 0) onPublish?.(promoted);
        } catch (error) {
            console.error('Scheduled article publishing failed:', error);
        }
    };
    publishDue();
    if (typeof window === 'undefined' || scheduledPublishingInterval !== null) return;
    scheduledPublishingInterval = window.setInterval(publishDue, 60_000);
    window.addEventListener('focus', publishDue);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') publishDue();
    });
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

    if (!state.categories.some((category) => category.name.toLowerCase() === record.category.toLowerCase())) {
        state.categories.push({ id: nextUid('cat'), name: record.category, description: 'Editorial topic added from Blog Studio.', color: 'primary' });
    }

    if (existingIdx >= 0) {
        state.posts[existingIdx] = record;
    } else {
        state.posts.unshift(record);
    }
    record.tags.forEach((tag) => {
        if (!state.tags.some((savedTag) => savedTag.toLowerCase() === tag.toLowerCase())) state.tags.push(tag);
    });

    saveCmsState(state, storage, 'posts');
    return record;
}

export function deleteBlogPost(postId, storage) {
    const state = loadCmsState(storage);
    const before = state.posts.length;
    state.posts = state.posts.filter((p) => p.id !== postId);
    state.comments = (state.comments || []).filter((comment) => comment.postId !== postId);
    saveCmsState(state, storage, 'posts');
    return state.posts.length < before;
}

export function updateBlogPostSchedule(postId, scheduledAt, storage) {
    const state = loadCmsState(storage);
    const post = state.posts.find((item) => item.id === postId);
    if (!post) throw new Error('Article not found.');
    const timestamp = Date.parse(scheduledAt);
    if (!scheduledAt || !Number.isFinite(timestamp) || timestamp <= Date.now()) {
        throw new Error('Choose a future publish date and time.');
    }
    post.status = 'scheduled';
    post.scheduledAt = String(scheduledAt);
    post.updatedAt = Date.now();
    saveCmsState(state, storage, 'posts');
    return post;
}

export function unscheduleBlogPost(postId, storage) {
    const state = loadCmsState(storage);
    const post = state.posts.find((item) => item.id === postId);
    if (!post) throw new Error('Article not found.');
    if (post.status !== 'scheduled') return post;
    post.status = 'draft';
    post.scheduledAt = '';
    post.updatedAt = Date.now();
    saveCmsState(state, storage, 'posts');
    return post;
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

export function deleteAuthor(authorId, storage) {
    const state = loadCmsState(storage);
    if (state.authors.length <= 1) throw new Error('At least one author must remain in the directory.');
    const index = state.authors.findIndex((author) => author.id === authorId);
    if (index < 0) return false;
    const fallback = state.authors.find((author) => author.id !== authorId);
    state.posts.forEach((post) => {
        if (post.authorId === authorId) post.authorId = fallback.id;
    });
    state.authors.splice(index, 1);
    saveCmsState(state, storage, 'authors');
    return true;
}

export function upsertBlogCategory(payload, storage) {
    const state = loadCmsState(storage);
    const name = String(payload.name || '').trim().slice(0, 48);
    if (!name) throw new Error('Category name is required.');
    const index = state.categories.findIndex((category) => category.id === payload.id);
    if (state.categories.some((category, i) => i !== index && category.name.toLowerCase() === name.toLowerCase())) {
        throw new Error(`A category named "${name}" already exists.`);
    }
    const existing = index >= 0 ? state.categories[index] : null;
    const record = {
        id: existing?.id || nextUid('cat'),
        name,
        description: String(payload.description || '').trim().slice(0, 180),
        color: ['primary', 'info', 'success', 'warning', 'danger'].includes(payload.color) ? payload.color : 'primary',
    };
    if (existing) {
        state.categories[index] = record;
        state.posts.forEach((post) => { if (post.category === existing.name) post.category = name; });
    } else {
        state.categories.push(record);
    }
    saveCmsState(state, storage, 'categories');
    return record;
}

export function deleteBlogCategory(categoryId, storage) {
    const state = loadCmsState(storage);
    const category = state.categories.find((item) => item.id === categoryId);
    if (!category) return false;
    const replacement = state.categories.find((item) => item.id !== categoryId)?.name || 'General';
    state.posts.forEach((post) => { if (post.category === category.name) post.category = replacement; });
    state.categories = state.categories.filter((item) => item.id !== categoryId);
    saveCmsState(state, storage, 'categories');
    return true;
}

export function upsertBlogTag(tag, storage) {
    const state = loadCmsState(storage);
    const name = String(tag || '').trim().replace(/^#/, '').slice(0, 32);
    if (!name) throw new Error('Tag name is required.');
    if (state.tags.some((item) => item.toLowerCase() === name.toLowerCase())) throw new Error(`The tag "${name}" already exists.`);
    state.tags.push(name);
    saveCmsState(state, storage, 'tags');
    return name;
}

export function deleteBlogTag(tag, storage) {
    const state = loadCmsState(storage);
    const match = state.tags.find((item) => item.toLowerCase() === String(tag).toLowerCase());
    if (!match) return false;
    state.tags = state.tags.filter((item) => item !== match);
    state.posts.forEach((post) => { post.tags = (post.tags || []).filter((item) => item.toLowerCase() !== match.toLowerCase()); });
    saveCmsState(state, storage, 'tags');
    return true;
}

export function upsertBlogComment(payload, storage) {
    const state = loadCmsState(storage);
    const post = state.posts.find((item) => item.id === payload.postId);
    if (!post) throw new Error('Select an article for this comment.');
    const content = String(payload.content || '').trim().slice(0, 2000);
    if (!content) throw new Error('Comment content is required.');
    const name = String(payload.name || '').trim().slice(0, 64);
    if (!name) throw new Error('Comment author is required.');
    const existingIndex = state.comments.findIndex((comment) => comment.id === payload.id);
    const previous = existingIndex >= 0 ? state.comments[existingIndex] : null;
    const record = {
        id: previous?.id || nextUid('comment'),
        postId: post.id,
        name,
        email: String(payload.email || '').trim().slice(0, 120),
        content,
        status: ['pending', 'approved', 'spam'].includes(payload.status) ? payload.status : 'pending',
        createdAt: previous?.createdAt || Date.now(),
    };
    if (previous) state.comments[existingIndex] = record;
    else state.comments.unshift(record);
    saveCmsState(state, storage, 'comments');
    return record;
}

export function updateBlogCommentStatus(commentId, status, storage) {
    const state = loadCmsState(storage);
    const comment = state.comments.find((item) => item.id === commentId);
    if (!comment) return false;
    comment.status = ['pending', 'approved', 'spam'].includes(status) ? status : 'pending';
    saveCmsState(state, storage, 'comments');
    return comment;
}

export function deleteBlogComment(commentId, storage) {
    const state = loadCmsState(storage);
    const before = state.comments.length;
    state.comments = state.comments.filter((comment) => comment.id !== commentId);
    if (before !== state.comments.length) saveCmsState(state, storage, 'comments');
    return before !== state.comments.length;
}

export function updateBlogSettings(payload, storage) {
    const state = loadCmsState(storage);
    const postsPerPage = Number(payload.postsPerPage);
    state.blogSettings = {
        ...state.blogSettings,
        siteName: String(payload.siteName || '').trim().slice(0, 80),
        tagline: String(payload.tagline || '').trim().slice(0, 120),
        description: String(payload.description || '').trim().slice(0, 240),
        baseUrl: sanitizeUrl(payload.baseUrl || '', { fallback: '', allowExternal: true, allowDataImage: false, allowHash: false }),
        postsPerPage: Number.isFinite(postsPerPage) ? Math.min(50, Math.max(1, Math.round(postsPerPage))) : 10,
        defaultStatus: ['draft', 'published'].includes(payload.defaultStatus) ? payload.defaultStatus : 'draft',
        commentsEnabled: Boolean(payload.commentsEnabled),
        moderationRequired: Boolean(payload.moderationRequired),
        newsletterEnabled: Boolean(payload.newsletterEnabled),
        seoTitleTemplate: String(payload.seoTitleTemplate || '').trim().slice(0, 120),
    };
    if (!state.blogSettings.siteName) throw new Error('Blog name is required.');
    saveCmsState(state, storage, 'settings');
    return state.blogSettings;
}

export function upsertBlogSubscriber(payload, storage) {
    const state = loadCmsState(storage);
    const email = String(payload.email || '').trim().toLowerCase().slice(0, 160);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
    const existingIndex = state.subscribers.findIndex((item) => item.id === payload.id);
    if (state.subscribers.some((item, index) => index !== existingIndex && item.email.toLowerCase() === email)) {
        throw new Error('A subscriber with this email address already exists.');
    }
    const previous = existingIndex >= 0 ? state.subscribers[existingIndex] : null;
    const status = ['active', 'unsubscribed', 'bounced'].includes(payload.status) ? payload.status : 'active';
    const requiresFreshConsent = !previous || (previous.status !== 'active' && status === 'active');
    if (requiresFreshConsent && !payload.consentAt && payload.consentConfirmed !== true) {
        throw new Error('Record subscriber consent before adding this contact.');
    }
    const consentAt = Number(payload.consentAt) || (payload.consentConfirmed === true ? Date.now() : previous?.consentAt) || Date.now();
    const record = {
        id: previous?.id || nextUid('sub'),
        name: String(payload.name || email.split('@')[0]).trim().slice(0, 80),
        email,
        status,
        source: String(payload.source || 'Admin').trim().slice(0, 80),
        consentAt,
        subscribedAt: requiresFreshConsent ? consentAt : previous?.subscribedAt || Date.now(),
        unsubscribedAt: status === 'unsubscribed' && previous?.status !== 'unsubscribed' ? Date.now() : (previous?.unsubscribedAt || 0),
        updatedAt: Date.now(),
    };
    if (previous) state.subscribers[existingIndex] = record;
    else state.subscribers.unshift(record);
    saveCmsState(state, storage, 'subscribers');
    return record;
}

export function subscribeToBlogNewsletter(emailInput, consentConfirmed, source = 'Journal footer', storage) {
    const state = loadCmsState(storage);
    if (state.blogSettings?.newsletterEnabled === false) throw new Error('Newsletter sign-ups are currently closed.');
    if (!consentConfirmed) throw new Error('Please confirm that you want to receive the newsletter.');
    const email = String(emailInput || '').trim().toLowerCase();
    const existing = state.subscribers.find((item) => item.email.toLowerCase() === email);
    if (existing?.status === 'active') return { subscriber: existing, alreadySubscribed: true };
    const subscriber = upsertBlogSubscriber({
        id: existing?.id,
        email,
        name: existing?.name || email.split('@')[0],
        status: 'active',
        source,
        consentAt: Date.now(),
    }, storage);
    return { subscriber, alreadySubscribed: false };
}

export function setBlogSubscriberStatus(subscriberId, status, storage, consentConfirmed = false) {
    const state = loadCmsState(storage);
    const subscriber = state.subscribers.find((item) => item.id === subscriberId);
    if (!subscriber) return false;
    if (!['active', 'unsubscribed', 'bounced'].includes(status)) throw new Error('Invalid subscriber status.');
    if (subscriber.status !== 'active' && status === 'active') {
        if (!consentConfirmed) throw new Error('Confirm renewed subscriber consent before reactivation.');
        subscriber.consentAt = Date.now();
        subscriber.subscribedAt = subscriber.consentAt;
    }
    if (status === 'unsubscribed' && subscriber.status !== 'unsubscribed') subscriber.unsubscribedAt = Date.now();
    subscriber.status = status;
    subscriber.updatedAt = Date.now();
    saveCmsState(state, storage, 'subscribers');
    return subscriber;
}

export function deleteBlogSubscriber(subscriberId, storage) {
    const state = loadCmsState(storage);
    const before = state.subscribers.length;
    state.subscribers = state.subscribers.filter((item) => item.id !== subscriberId);
    if (before !== state.subscribers.length) saveCmsState(state, storage, 'subscribers');
    return before !== state.subscribers.length;
}

export function upsertNewsletterCampaign(payload, storage) {
    const state = loadCmsState(storage);
    const name = String(payload.name || '').trim().slice(0, 100);
    const subject = String(payload.subject || '').trim().slice(0, 140);
    if (!name || !subject) throw new Error('Campaign name and email subject are required.');
    const status = ['draft', 'scheduled', 'archived'].includes(payload.status) ? payload.status : 'draft';
    const scheduledAt = status === 'scheduled' ? String(payload.scheduledAt || '') : '';
    if (status === 'scheduled' && (!Number.isFinite(Date.parse(scheduledAt)) || Date.parse(scheduledAt) <= Date.now())) {
        throw new Error('Choose a future send date and time.');
    }
    const existingIndex = state.newsletterCampaigns.findIndex((item) => item.id === payload.id);
    const previous = existingIndex >= 0 ? state.newsletterCampaigns[existingIndex] : null;
    const record = {
        id: previous?.id || nextUid('campaign'),
        name,
        subject,
        previewText: String(payload.previewText || '').trim().slice(0, 180),
        contentMarkdown: String(payload.contentMarkdown || '').slice(0, 30000),
        status,
        scheduledAt,
        createdAt: previous?.createdAt || Date.now(),
        updatedAt: Date.now(),
    };
    if (previous) state.newsletterCampaigns[existingIndex] = record;
    else state.newsletterCampaigns.unshift(record);
    saveCmsState(state, storage, 'campaigns');
    return record;
}

export function updateNewsletterCampaignStatus(campaignId, status, storage) {
    const state = loadCmsState(storage);
    const campaign = state.newsletterCampaigns.find((item) => item.id === campaignId);
    if (!campaign) return false;
    if (!['draft', 'scheduled', 'archived'].includes(status)) throw new Error('Invalid campaign status.');
    if (status === 'scheduled' && (!Number.isFinite(Date.parse(campaign.scheduledAt)) || Date.parse(campaign.scheduledAt) <= Date.now())) {
        throw new Error('Set a future send date before scheduling this campaign.');
    }
    campaign.status = status;
    campaign.updatedAt = Date.now();
    if (status !== 'scheduled') campaign.scheduledAt = '';
    saveCmsState(state, storage, 'campaigns');
    return campaign;
}

export function deleteNewsletterCampaign(campaignId, storage) {
    const state = loadCmsState(storage);
    const before = state.newsletterCampaigns.length;
    state.newsletterCampaigns = state.newsletterCampaigns.filter((item) => item.id !== campaignId);
    if (before !== state.newsletterCampaigns.length) saveCmsState(state, storage, 'campaigns');
    return before !== state.newsletterCampaigns.length;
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

export function deleteMediaAsset(assetId, storage) {
    const state = loadCmsState(storage);
    const before = state.mediaLibrary.length;
    state.mediaLibrary = state.mediaLibrary.filter((asset) => asset.id !== assetId);
    if (before !== state.mediaLibrary.length) saveCmsState(state, storage, 'media');
    return before !== state.mediaLibrary.length;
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

export function updateCourseStatus(courseId, status, storage) {
    const state = loadCmsState(storage);
    const course = state.courses.find((item) => item.id === courseId);
    if (!course) throw new Error('Course not found.');
    if (!['draft', 'published', 'archived'].includes(status)) {
        throw new Error('Unsupported course status.');
    }
    course.status = status;
    saveCmsState(state, storage, 'courses');
    return course;
}

export function duplicateCourse(courseId, storage) {
    const state = loadCmsState(storage);
    const source = state.courses.find((item) => item.id === courseId);
    if (!source) throw new Error('Course not found.');
    let copyIndex = 1;
    let candidateTitle = `${source.title} (Copy)`.slice(0, 120);
    while (state.courses.some((c) => (c.slug || slugifyText(c.title)) === slugifyText(candidateTitle))) {
        copyIndex += 1;
        candidateTitle = `${source.title} (Copy ${copyIndex})`.slice(0, 120);
    }
    return upsertCourse({
        ...source,
        id: undefined,
        title: candidateTitle,
        slug: slugifyText(candidateTitle),
        status: 'draft',
        enrolled: false,
        enrolledStudents: 0,
        completedLessonIds: [],
        certificateId: null,
        modules: (source.modules || []).map((mod) => ({
            ...mod,
            id: nextUid('mod'),
            lessons: (mod.lessons || []).map((les) => ({ ...les, id: nextUid('les') })),
        })),
        assessment: {
            passingScore: source.assessment?.passingScore || 70,
            questions: (source.assessment?.questions || []).map((q) => ({ ...q, id: nextUid('q') })),
        },
    }, storage);
}

export function deleteCourse(courseId, storage) {
    const state = loadCmsState(storage);
    const before = state.courses.length;
    state.courses = state.courses.filter((course) => course.id !== courseId);
    if (state.courses.length === before) return false;
    state.enrollments = (state.enrollments || []).filter((enrollment) => enrollment.courseId !== courseId);
    saveCmsState(state, storage, 'courses');
    return true;
}

export function upsertCourse(payload, storage) {
    const state = loadCmsState(storage);
    const title = String(payload.title || '').trim();
    if (!title) throw new Error('Course title is required.');

    const existingIdx = payload.id ? state.courses.findIndex((c) => c.id === payload.id) : -1;
    const prev = existingIdx >= 0 ? state.courses[existingIdx] : null;
    const instructor = state.instructors.find((i) => i.id === payload.instructorId) || state.instructors[0];
    const slug = slugifyText(payload.slug || title);
    if (state.courses.some((course) => course.id !== prev?.id && (course.slug || slugifyText(course.title)) === slug)) {
        throw new Error('A course with this title already exists. Choose a unique title.');
    }
    const sourceModules = Array.isArray(payload.modules) ? payload.modules : (prev?.modules || []);
    const modules = sourceModules.map((module, moduleIndex) => {
        const moduleTitle = String(module.title || '').trim().slice(0, 120);
        if (!moduleTitle) throw new Error(`Module ${moduleIndex + 1} needs a title.`);
        return {
            id: String(module.id || nextUid('mod')),
            title: moduleTitle,
            lessons: (Array.isArray(module.lessons) ? module.lessons : []).map((lesson, lessonIndex) => {
                const lessonTitle = String(lesson.title || '').trim().slice(0, 120);
                if (!lessonTitle) throw new Error(`Every lesson needs a title (module ${moduleIndex + 1}, lesson ${lessonIndex + 1}).`);
                const duration = Number(lesson.durationMins);
                return {
                    id: String(lesson.id || nextUid('les')),
                    title: lessonTitle,
                    durationMins: Number.isFinite(duration) ? Math.min(600, Math.max(1, Math.round(duration))) : 10,
                    type: ['video', 'reading', 'quiz'].includes(lesson.type) ? lesson.type : 'video',
                    summary: String(lesson.summary || '').trim().slice(0, 500),
                };
            }),
        };
    });
    if (modules.length === 0) throw new Error('Add at least one course module.');

    const sourceAssessment = payload.assessment || prev?.assessment || {};
    const questions = (Array.isArray(sourceAssessment.questions) ? sourceAssessment.questions : []).map((question, index) => {
        const prompt = String(question.prompt || '').trim().slice(0, 500);
        const options = (Array.isArray(question.options) ? question.options : []).map((option) => String(option).trim().slice(0, 160)).filter(Boolean).slice(0, 6);
        if (!prompt && options.length === 0) return null;
        if (!prompt || options.length < 2) throw new Error(`Assessment question ${index + 1} needs a prompt and at least two answer options.`);
        const correctIndex = Number(question.correctIndex);
        return { id: String(question.id || nextUid('q')), prompt, options, correctIndex: Number.isInteger(correctIndex) && correctIndex >= 0 && correctIndex < options.length ? correctIndex : 0 };
    }).filter(Boolean);
    const passingScore = Number(sourceAssessment.passingScore);
    const assessment = {
        passingScore: Number.isFinite(passingScore) ? Math.min(100, Math.max(1, Math.round(passingScore))) : 70,
        lastScore: prev?.assessment?.lastScore ?? null,
        passed: Boolean(prev?.assessment?.passed),
        questions,
    };

    const record = {
        id: prev ? prev.id : nextUid('crs'),
        title: title.slice(0, 120),
        slug,
        status: ['draft', 'published', 'archived'].includes(payload.status) ? payload.status : (prev?.status || 'draft'),
        category: String(payload.category || 'UI/UX Design').trim().slice(0, 48),
        instructorId: instructor?.id || 'inst-1',
        coverImage: sanitizeUrl(payload.coverImage || 'images/gallery-item-01.jpg', {
            fallback: 'images/gallery-item-01.jpg',
            allowExternal: false,
            allowDataImage: true,
            allowHash: false,
        }),
        level: String(payload.level || 'Intermediate'),
        rating: prev ? prev.rating : 0,
        enrolledStudents: prev ? prev.enrolledStudents : 0,
        enrolled: payload.enrolled !== undefined ? Boolean(payload.enrolled) : (prev ? prev.enrolled : true),
        description: String(payload.description || '').trim().slice(0, 5000),
        modules,
        completedLessonIds: (prev?.completedLessonIds || []).filter((lessonId) => modules.some((module) => module.lessons.some((lesson) => lesson.id === lessonId))),
        assessment,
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
    const previous = payload.id ? state.instructors.find((instructor) => instructor.id === payload.id) : null;
    if (state.instructors.some((inst) => inst.id !== previous?.id && inst.name.trim().toLowerCase() === name.toLowerCase())) {
        throw new Error(`An instructor named "${name}" already exists.`);
    }
    const rawEmail = String(payload.email ?? previous?.email ?? '').trim().toLowerCase().slice(0, 160);
    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
        throw new Error('Enter a valid instructor email address.');
    }
    const suppliedRating = payload.rating === '' || payload.rating === null || payload.rating === undefined ? null : Number(payload.rating);
    const status = ['active', 'inactive'].includes(payload.status) ? payload.status : (previous?.status || 'active');
    const record = {
        id: previous?.id || payload.id || nextUid('inst'),
        name: name.slice(0, 64),
        title: String(payload.title ?? previous?.title ?? '').trim().slice(0, 80),
        email: rawEmail,
        specialty: String(payload.specialty || 'Systems Engineering').trim().slice(0, 80),
        bio: String(payload.bio ?? previous?.bio ?? '').trim().slice(0, 400),
        rating: Number.isFinite(suppliedRating) ? Math.min(5, Math.max(0, Number(suppliedRating.toFixed(1)))) : (previous?.rating ?? 4.9),
        studentsCount: payload.studentsCount === undefined ? (previous?.studentsCount || 0) : Math.max(0, Math.round(Number(payload.studentsCount) || 0)),
        status,
        avatar: sanitizeUrl(payload.avatar || previous?.avatar || 'images/avatar-01.jpg', {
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

export function reassignInstructorCourses(fromInstructorId, toInstructorId, storage) {
    const state = loadCmsState(storage);
    if (!fromInstructorId || !toInstructorId || fromInstructorId === toInstructorId) {
        throw new Error('Select a different target instructor for reassignment.');
    }
    if (!state.instructors.some((i) => i.id === toInstructorId)) {
        throw new Error('Selected replacement instructor does not exist.');
    }
    let moved = 0;
    state.courses.forEach((course) => {
        if (course.instructorId === fromInstructorId) {
            course.instructorId = toInstructorId;
            moved += 1;
        }
    });
    if (moved > 0) saveCmsState(state, storage, 'courses');
    return moved;
}

export function deleteInstructor(instructorId, storage, options = {}) {
    const state = loadCmsState(storage);
    const assignedCourses = state.courses.filter((course) => course.instructorId === instructorId);
    if (assignedCourses.length > 0) {
        if (options?.reassignTo && options.reassignTo !== instructorId && state.instructors.some((i) => i.id === options.reassignTo)) {
            assignedCourses.forEach((course) => {
                course.instructorId = options.reassignTo;
            });
        } else {
            throw new Error('Reassign this instructor’s courses before deleting the instructor.');
        }
    }
    const before = state.instructors.length;
    state.instructors = state.instructors.filter((instructor) => instructor.id !== instructorId);
    if (before !== state.instructors.length) saveCmsState(state, storage, 'instructors');
    return before !== state.instructors.length;
}

export function upsertCourseEnrollmentRecord(payload, storage) {
    const state = loadCmsState(storage);
    const name = String(payload.name || '').trim().slice(0, 80);
    const email = String(payload.email || '').trim().toLowerCase().slice(0, 160);
    const course = state.courses.find((item) => item.id === payload.courseId);
    if (!name) throw new Error('Learner name is required.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid learner email address.');
    if (!course) throw new Error('Choose an existing course.');
    const existingIndex = (state.enrollments || []).findIndex((item) => item.id === payload.id);
    const previous = existingIndex >= 0 ? state.enrollments[existingIndex] : null;
    const duplicate = state.enrollments.some((item, index) => index !== existingIndex && item.courseId === course.id && item.email.toLowerCase() === email && item.status !== 'cancelled');
    if (duplicate) throw new Error('This learner already has a non-cancelled enrollment for that course.');
    const status = ['requested', 'active', 'paused', 'completed', 'cancelled'].includes(payload.status) ? payload.status : 'requested';
    const numericProgress = Number(payload.progress);
    const progress = status === 'completed' ? 100 : (Number.isFinite(numericProgress) ? Math.min(100, Math.max(0, Math.round(numericProgress))) : 0);
    const scoreValue = payload.score === '' || payload.score === null || payload.score === undefined ? null : Number(payload.score);
    const score = Number.isFinite(scoreValue) ? Math.min(100, Math.max(0, Math.round(scoreValue))) : null;
    const certificateId = String(payload.certificateId || previous?.certificateId || '').trim().slice(0, 48);
    const record = {
        id: previous?.id || nextUid('enr'), name, email, courseId: course.id, status, progress, score,
        certificateId: status === 'completed' && !certificateId ? `CERT-XIV-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}` : certificateId,
        enrolledAt: previous?.enrolledAt || Date.now(), updatedAt: Date.now(),
    };
    if (previous) state.enrollments[existingIndex] = record;
    else state.enrollments.unshift(record);
    course.enrolledStudents = state.enrollments.filter((item) => item.courseId === course.id && item.status !== 'cancelled').length;
    if (previous && previous.courseId !== course.id) {
        const oldCourse = state.courses.find((item) => item.id === previous.courseId);
        if (oldCourse) oldCourse.enrolledStudents = state.enrollments.filter((item) => item.courseId === oldCourse.id && item.status !== 'cancelled').length;
    }
    saveCmsState(state, storage, 'enrollments');
    return record;
}

export function deleteCourseEnrollmentRecord(enrollmentId, storage) {
    const state = loadCmsState(storage);
    const enrollment = state.enrollments.find((item) => item.id === enrollmentId);
    if (!enrollment) return false;
    state.enrollments = state.enrollments.filter((item) => item.id !== enrollmentId);
    const course = state.courses.find((item) => item.id === enrollment.courseId);
    if (course) course.enrolledStudents = state.enrollments.filter((item) => item.courseId === course.id && item.status !== 'cancelled').length;
    saveCmsState(state, storage, 'enrollments');
    return true;
}
