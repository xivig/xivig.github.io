@extends('layouts.frontend')

@section('meta')
    <title>Docs &amp; Developer Guide &mdash; XIVIG Enterprise CMS</title>
    <meta name="description" content="Everything you need to run the Vite 8 dev server, customize Porcelain &amp; Obsidian tokens, configure Laravel modules, and ship verified builds.">
@endsection

@section('content')
<header class="hero-section mt-0 position-relative overflow-hidden">
    <div class="hero-ambient-glow hero-ambient-glow--1"></div>
    <div class="hero-ambient-glow hero-ambient-glow--2"></div>
    <div class="container position-relative z-2">
        <div class="row align-items-center g-4">
            <div class="col-lg-8">
                <div class="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 mb-3">
                    <span class="badge bg-primary rounded-pill px-2 py-0.5 extra-small fw-bold">v1.2.0</span>
                    <span class="text-primary small fw-bold">Developer Documentation</span>
                </div>
                <h1 class="display-4 fw-black text-dark mb-3 lh-sm">
                    Build with <span class="text-gradient">XIVIG Architecture.</span>
                </h1>
                <p class="lead text-secondary mb-4" style="max-width: 640px; line-height: 1.8;">
                    Everything you need to run the Vite 8 dev server, customize Porcelain &amp; Obsidian tokens, export the standalone <code>home/</code> brand site, and ship verified builds.
                </p>
                <div class="d-flex flex-wrap gap-3">
                    <a href="#quick-start" class="btn btn-primary rounded-pill px-4 py-2.5 fw-bold shadow-primary d-inline-flex align-items-center gap-2">
                        <i class="bi bi-terminal-fill" aria-hidden="true"></i>
                        <span>Quick Start</span>
                    </a>
                    <a href="https://xivig.github.io/documentation/index.html" target="_blank" rel="noopener noreferrer" class="btn btn-outline-primary rounded-pill px-4 py-2.5 fw-bold d-inline-flex align-items-center gap-2">
                        <i class="bi bi-journal-richtext" aria-hidden="true"></i>
                        <span>Full Guides Portal</span>
                        <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
                    </a>
                    <a href="https://xivig.github.io/component-playground.html" target="_blank" rel="noopener noreferrer" class="btn btn-outline-secondary rounded-pill px-4 py-2.5 fw-bold d-inline-flex align-items-center gap-2">
                        <i class="bi bi-sliders2" aria-hidden="true"></i>
                        <span>Component Studio</span>
                    </a>
                </div>
            </div>
            <div class="col-lg-4">
                <div class="glass-card p-4 shadow-sm">
                    <div class="extra-small fw-bold text-uppercase tracking-wider text-primary mb-2">Environment Matrix</div>
                    <ul class="list-unstyled mb-0 small text-secondary d-grid gap-2">
                        <li class="d-flex justify-content-between border-bottom border-secondary border-opacity-10 pb-2">
                            <span>Runtime</span>
                            <strong class="text-dark">Node 22+ / npm 10+</strong>
                        </li>
                        <li class="d-flex justify-content-between border-bottom border-secondary border-opacity-10 pb-2">
                            <span>Bundler</span>
                            <strong class="text-dark">Vite 8 + Sass 7-1</strong>
                        </li>
                        <li class="d-flex justify-content-between border-bottom border-secondary border-opacity-10 pb-2">
                            <span>UI Core</span>
                            <strong class="text-dark">Bootstrap 5.3.8</strong>
                        </li>
                        <li class="d-flex justify-content-between">
                            <span>License</span>
                            <strong class="text-dark">GPL-3.0-only</strong>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</header>

<section class="py-100 section-theme-light border-top border-bottom border-secondary border-opacity-10">
    <div class="container">
        <div class="row g-4 align-items-start">
            <aside class="col-lg-4 col-xl-3" aria-label="Documentation sections">
                <div class="home-doc-rail glass-card p-3 shadow-sm">
                    <div class="mb-3">
                        <label for="homeDocFilter" class="form-label extra-small fw-bold text-uppercase tracking-wider text-muted mb-2">Filter Topics</label>
                        <div class="input-group input-group-sm">
                            <span class="input-group-text bg-transparent border-end-0">
                                <i class="bi bi-search text-muted" aria-hidden="true"></i>
                            </span>
                            <input type="search" id="homeDocFilter" class="form-control border-start-0" placeholder="Search docs (press /)..." aria-label="Filter documentation topics" autocomplete="off">
                        </div>
                    </div>

                    <nav id="homeDocNav" class="nav flex-column gap-1 home-doc-nav" aria-label="Documentation table of contents">
                        <a class="nav-link active" href="#quick-start"><span class="home-doc-index">01</span> Quick Start</a>
                        <a class="nav-link" href="#directory-layout"><span class="home-doc-index">02</span> Directory Layout</a>
                        <a class="nav-link" href="#design-tokens"><span class="home-doc-index">03</span> Design Tokens</a>
                        <a class="nav-link" href="#cli-workflows"><span class="home-doc-index">04</span> CLI &amp; Pipelines</a>
                        <a class="nav-link" href="#component-api"><span class="home-doc-index">05</span> Component API</a>
                        <a class="nav-link" href="#browser-support"><span class="home-doc-index">06</span> Browser &amp; Offline</a>
                        <a class="nav-link" href="#docs-faq"><span class="home-doc-index">07</span> Troubleshooting FAQ</a>
                        <a class="nav-link" href="#starter-projects"><span class="home-doc-index">08</span> Starters &amp; Examples</a>
                        <a class="nav-link" href="#migration-guides"><span class="home-doc-index">09</span> Migration Guides</a>
                    </nav>

                    <div id="homeDocFilterEmpty" class="small text-muted text-center py-3 d-none">No matching documentation sections.</div>

                    <hr class="border-secondary border-opacity-15 my-3">
                    <div class="xv-btn-fit-stack mx-auto">
                        <a href="{{ route('frontend.blog.index', ['category' => 'documentation']) }}#journal-archive" class="btn btn-sm btn-primary rounded-pill fw-semibold px-3">
                            <span>Blog Documentation</span>
                            <i class="bi bi-journal-text" aria-hidden="true"></i>
                        </a>
                        <a href="https://xivig.github.io/documentation/index.html" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-primary rounded-pill fw-semibold px-3">
                            <span>Full Guides Reader</span>
                            <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
                        </a>
                        <a href="https://xivig.github.io/design-system.html" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-primary rounded-pill fw-semibold px-3">
                            <span>Design System Catalog</span>
                            <i class="bi bi-palette" aria-hidden="true"></i>
                        </a>
                    </div>
                </div>
            </aside>

            <div class="col-lg-8 col-xl-9 d-flex flex-column gap-4" style="min-width: 0;">
                <article id="quick-start" class="home-doc-section glass-card p-4 p-md-5 shadow-sm" data-doc-topic="quick start install clone npm dev build preview">
                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1 extra-small fw-bold mb-2">01 &middot; QUICK START</span>
                    <h2 class="h3 fw-black text-dark mb-3">Installation &amp; Local Development</h2>
                    <p class="text-secondary mb-4">Clone the repository, install dependencies with Node 22+, and launch Vite 8 with instant Handlebars + Sass compilation.</p>
                    <div class="home-doc-code mb-3">
                        <div class="home-doc-code__head">
                            <span>bash</span>
                            <button type="button" class="btn btn-sm btn-link text-light text-decoration-none p-0 home-doc-copy" aria-label="Copy quick start commands">
                                <i class="bi bi-clipboard me-1" aria-hidden="true"></i>Copy
                            </button>
                        </div>
                        <pre><code>git clone https://github.com/xivig/xivig.github.io.git
cd xivig.github.io
npm install
npm run dev</code></pre>
                    </div>
                    <p class="small text-muted mb-0">The dev server runs on <code>http://localhost:3000</code> (with <code>/home/</code> serving the multi-page brand site and <code>/index.html</code> serving the Admin Dashboard).</p>
                </article>

                <article id="directory-layout" class="home-doc-section glass-card p-4 p-md-5 shadow-sm" data-doc-topic="directory structure src home dist docs standalone-dashboards laravel-generated">
                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1 extra-small fw-bold mb-2">02 &middot; ARCHITECTURE</span>
                    <h2 class="h3 fw-black text-dark mb-3">Workspace &amp; Output Structure</h2>
                    <p class="text-secondary mb-4">All authored code resides under <code>src/</code>, while clean distribution targets compile deterministically into dedicated root directories.</p>
                    <div class="home-doc-code mb-4">
                        <div class="home-doc-code__head">
                            <span>project tree</span>
                            <button type="button" class="btn btn-sm btn-link text-light text-decoration-none p-0 home-doc-copy" aria-label="Copy directory tree">
                                <i class="bi bi-clipboard me-1" aria-hidden="true"></i>Copy
                            </button>
                        </div>
                        <pre><code>xivig.github.io/
├── src/
│   ├── home/                 # Source pages for the multi-page brand site
│   ├── pages/                # Admin, Analytics, Commerce, Blog &amp; Academy views
│   ├── partials/             # Shared Handlebars layouts, headers &amp; footers
│   ├── assets/               # Sass 7-1, ES2022 modules, optimized images
│   └── tasks/                # Build, home export, standalone, Laravel &amp; verify tools
├── home/                     # Self-contained multi-page brand site export
├── dist/                     # Canonical GitHub Pages bundle (includes dist/home/)
├── docs/                     # Interactive Markdown Guides Portal
├── standalone-dashboards/    # 7 isolated standalone dashboard packages
└── laravel-generated/        # Generated Laravel Blade views, routes &amp; controller</code></pre>
                    </div>
                    <div class="row g-3">
                        <div class="col-md-6">
                            <div class="p-3 rounded-4 border border-secondary border-opacity-15 h-100">
                                <h3 class="h6 fw-bold text-dark mb-1"><code>src/home/</code> &rarr; <code>home/</code></h3>
                                <p class="small text-secondary mb-0">Compiled by Vite 8 and exported with self-contained assets, classic <code>file://</code> bundles, and <code>sitemap.xml</code>.</p>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <div class="p-3 rounded-4 border border-secondary border-opacity-15 h-100">
                                <h3 class="h6 fw-bold text-dark mb-1"><code>dist/</code> &amp; <code>docs/</code></h3>
                                <p class="small text-secondary mb-0">Full Admin suite in <code>dist/</code> (mirrored with <code>dist/home/</code> &amp; <code>dist/documentation/</code>) for single-branch GitHub Pages.</p>
                            </div>
                        </div>
                    </div>
                </article>

                <article id="design-tokens" class="home-doc-section glass-card p-4 p-md-5 shadow-sm" data-doc-topic="design tokens porcelain light obsidian dark theme hydration contrast wcag">
                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1 extra-small fw-bold mb-2">03 &middot; DESIGN SYSTEM</span>
                    <h2 class="h3 fw-black text-dark mb-3">Tokens, Themes &amp; Zero-Flash Hydration</h2>
                    <p class="text-secondary mb-4">XIVIG synchronizes Light (Porcelain) and Dark (Obsidian) themes synchronously in <code>&lt;head&gt;</code> via <code>localStorage</code> before first paint.</p>
                    <div class="home-doc-code mb-3">
                        <div class="home-doc-code__head">
                            <span>css tokens</span>
                            <button type="button" class="btn btn-sm btn-link text-light text-decoration-none p-0 home-doc-copy" aria-label="Copy CSS tokens">
                                <i class="bi bi-clipboard me-1" aria-hidden="true"></i>Copy
                            </button>
                        </div>
                        <pre><code>:root {
  --xv-brand: #4059E8;
  --xv-canvas: #F6F8FC;
  --xv-surface: #FFFFFF;
}

[data-bs-theme="dark"] {
  --landing-bg: #080B0E;
  --glass-card-bg: rgba(15, 23, 42, 0.65);
}</code></pre>
                    </div>
                    <p class="small text-secondary mb-0">Toggle themes with the moon/sun button in the navbar &mdash; your preference persists across Home, Features, About, Academy, Blog, Docs, Galleries, and the Admin Dashboard.</p>
                </article>

                <article id="cli-workflows" class="home-doc-section glass-card p-4 p-md-5 shadow-sm" data-doc-topic="cli scripts npm build test lint links audit dist reproducible home generate">
                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1 extra-small fw-bold mb-2">04 &middot; WORKFLOWS</span>
                    <h2 class="h3 fw-black text-dark mb-3">Build &amp; Verification Commands</h2>
                    <div class="table-responsive">
                        <table class="table table-borderless align-middle mb-0">
                            <thead>
                                <tr class="border-bottom border-secondary border-opacity-15 small text-uppercase text-muted">
                                    <th scope="col" class="py-2">Command</th>
                                    <th scope="col" class="py-2">Purpose</th>
                                </tr>
                            </thead>
                            <tbody class="small text-secondary">
                                <tr class="border-bottom border-secondary border-opacity-10">
                                    <td class="py-2.5"><code>npm run dev</code></td>
                                    <td>Starts Vite 8 dev server on port 3000 with live Handlebars &amp; SCSS HMR.</td>
                                </tr>
                                <tr class="border-bottom border-secondary border-opacity-10">
                                    <td class="py-2.5"><code>npm run build</code></td>
                                    <td>Builds <code>dist/</code>, exports <code>home/</code>, refreshes <code>docs/</code> &amp; <code>standalone-dashboards/</code>.</td>
                                </tr>
                                <tr class="border-bottom border-secondary border-opacity-10">
                                    <td class="py-2.5"><code>npm run home:generate</code></td>
                                    <td>Re-exports the standalone multi-page <code>home/</code> site from <code>dist/home/</code>.</td>
                                </tr>
                                <tr class="border-bottom border-secondary border-opacity-10">
                                    <td class="py-2.5"><code>npm run lint:links</code></td>
                                    <td>Verifies 0 broken internal links, missing assets, or missing <code>alt</code> attributes across <code>dist/</code>, <code>docs/</code>, and <code>home/</code>.</td>
                                </tr>
                                <tr class="border-bottom border-secondary border-opacity-10">
                                    <td class="py-2.5"><code>npm run verify:reproducible</code></td>
                                    <td>Runs two clean builds under <code>SOURCE_DATE_EPOCH</code> and asserts SHA-256 identity.</td>
                                </tr>
                                <tr>
                                    <td class="py-2.5"><code>npm run test:e2e</code></td>
                                    <td>Executes Playwright responsive, WCAG 2.2 AA, visual &amp; offline <code>file://</code> checks.</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </article>

                <article id="component-api" class="home-doc-section glass-card p-4 p-md-5 shadow-sm" data-doc-topic="component api xivigui toast multiselect pagination avatar skeleton">
                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1 extra-small fw-bold mb-2">05 &middot; COMPONENT API</span>
                    <h2 class="h3 fw-black text-dark mb-3"><code>window.XivigUI</code> &amp; Interactive Primitives</h2>
                    <p class="text-secondary mb-3">Use <code>XivigUI</code> helpers for accessible toasts, searchable multi-selects, pagination, avatars, skeletons, and empty/error states.</p>
                    <div class="home-doc-code">
                        <div class="home-doc-code__head">
                            <span>javascript</span>
                            <button type="button" class="btn btn-sm btn-link text-light text-decoration-none p-0 home-doc-copy" aria-label="Copy XivigUI snippet">
                                <i class="bi bi-clipboard me-1" aria-hidden="true"></i>Copy
                            </button>
                        </div>
                        <pre><code>window.XivigUI.toast('Design tokens synchronized.', {
  title: 'XIVIG Studio',
  variant: 'success',
});</code></pre>
                    </div>
                </article>

                <article id="browser-support" class="home-doc-section glass-card p-4 p-md-5 shadow-sm" data-doc-topic="browser compatibility chrome edge firefox safari offline file protocol iife">
                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1 extra-small fw-bold mb-2">06 &middot; BROWSER SUPPORT</span>
                    <h2 class="h3 fw-black text-dark mb-3">Dual-Mode HTTP &amp; Offline <code>file://</code> Runtime</h2>
                    <p class="text-secondary mb-0">Every compiled page in <code>home/</code> and <code>dist/</code> loads ES2022 modules over HTTP(S) and automatically switches to split classic IIFE bundles (<code>home.classic.js</code>, <code>main.classic.js</code>) when double-clicked locally via <code>file://</code>.</p>
                </article>

                <article id="docs-faq" class="home-doc-section glass-card p-4 p-md-5 shadow-sm" data-doc-topic="troubleshooting faq node 22 port 3000 github pages 404">
                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1 extra-small fw-bold mb-2">07 &middot; FAQ</span>
                    <h2 class="h3 fw-black text-dark mb-3">Troubleshooting &amp; Common Questions</h2>
                    <div class="accordion accordion-flush" id="homeDocsFaqAccordion">
                        <div class="accordion-item bg-transparent border-secondary border-opacity-15">
                            <h3 class="accordion-header">
                                <button class="accordion-button collapsed bg-transparent text-dark fw-semibold px-0" type="button" data-bs-toggle="collapse" data-bs-target="#faqCollapseOne">
                                    Why does XIVIG build into both dist/home/ and root home/?
                                </button>
                            </h3>
                            <div id="faqCollapseOne" class="accordion-collapse collapse" data-bs-parent="#homeDocsFaqAccordion">
                                <div class="accordion-body text-secondary small px-0">
                                    <code>dist/home/</code> integrates directly into the GitHub Pages deployment alongside the Admin Dashboard, Blog, Academy, and Docs, while root <code>home/</code> provides a self-contained portable brand website with its own local assets and <code>file://</code> fallback.
                                </div>
                            </div>
                        </div>
                        <div class="accordion-item bg-transparent border-secondary border-opacity-15">
                            <h3 class="accordion-header">
                                <button class="accordion-button collapsed bg-transparent text-dark fw-semibold px-0" type="button" data-bs-toggle="collapse" data-bs-target="#faqCollapseTwo">
                                    Where can I read all 24 Markdown engineering guides?
                                </button>
                            </h3>
                            <div id="faqCollapseTwo" class="accordion-collapse collapse" data-bs-parent="#homeDocsFaqAccordion">
                                <div class="accordion-body text-secondary small px-0">
                                    Browse every imported guide in the <a href="{{ route('frontend.blog.index', ['category' => 'documentation']) }}#journal-archive" class="fw-semibold text-primary">Blog Documentation Archive</a> or open the interactive <a href="https://xivig.github.io/documentation/index.html" target="_blank" rel="noopener noreferrer" class="fw-semibold text-primary">Full Guides Portal</a>.
                                </div>
                            </div>
                        </div>
                    </div>
                </article>

                <article id="starter-projects" class="home-doc-section glass-card p-4 p-md-5 shadow-sm" data-doc-topic="starter projects minimal admin rest api brand landing examples">
                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1 extra-small fw-bold mb-2">08 &middot; STARTERS &amp; EXAMPLES</span>
                    <h2 class="h3 fw-black text-dark mb-3">Starter Projects &amp; Real Integration Examples</h2>
                    <p class="text-secondary mb-4">Start lean with 3 runnable templates in <code>starters/</code> instead of cloning 145+ demo pages, or copy end-to-end REST, auth, and ECharts recipes.</p>
                    <div class="row g-3 mb-4">
                        <div class="col-md-4">
                            <div class="p-3 rounded-4 border border-secondary border-opacity-15 h-100">
                                <h3 class="h6 fw-bold text-dark mb-1"><code>minimal-admin</code></h3>
                                <p class="small text-secondary mb-0">Vite 8 + Bootstrap 5.3 shell with Porcelain/Obsidian theme hydration and zero demo bloat.</p>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="p-3 rounded-4 border border-secondary border-opacity-15 h-100">
                                <h3 class="h6 fw-bold text-dark mb-1"><code>rest-api-admin</code></h3>
                                <p class="small text-secondary mb-0">Includes Node 22 REST server (<code>server.mjs</code>), Vite <code>/api</code> proxy, live auth, and retry CRUD table.</p>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="p-3 rounded-4 border border-secondary border-opacity-15 h-100">
                                <h3 class="h6 fw-bold text-dark mb-1"><code>brand-landing</code></h3>
                                <p class="small text-secondary mb-0">Vite 8 + Handlebars partials, hover-intent nav dropdown, and filterable docs template.</p>
                            </div>
                        </div>
                    </div>
                    <div class="home-doc-code mb-3">
                        <div class="home-doc-code__head">
                            <span>bash</span>
                            <button type="button" class="btn btn-sm btn-link text-light text-decoration-none p-0 home-doc-copy" aria-label="Copy starter scaffold command">
                                <i class="bi bi-clipboard me-1" aria-hidden="true"></i>Copy
                            </button>
                        </div>
                        <pre><code>npm run starter:create -- --list
npm run starter:create -- --template=rest-api-admin --dir=../my-api-admin</code></pre>
                    </div>
                    <div class="d-flex flex-wrap gap-2">
                        <a href="{{ route('frontend.posts.show', 'xivig-starter-projects') }}" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold">Starter Projects Guide</a>
                        <a href="{{ route('frontend.posts.show', 'xivig-real-world-integration-examples') }}" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold">Real Examples Cookbook</a>
                    </div>
                </article>

                <article id="migration-guides" class="home-doc-section glass-card p-4 p-md-5 shadow-sm" data-doc-topic="migration upgrade gulp jquery bootstrap 4 v1.0 v1.2.0 laravel production">
                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1 extra-small fw-bold mb-2">09 &middot; MIGRATION GUIDES</span>
                    <h2 class="h3 fw-black text-dark mb-3">Upgrade &amp; Migration Checklists</h2>
                    <p class="text-secondary mb-4">Structured migration paths for upgrading XIVIG <code>v1.0.x &rarr; v1.2.0</code>, replacing Gulp/jQuery/BS4 templates, or moving from Demo Mode to REST &amp; Laravel backends.</p>
                    <ul class="small text-secondary mb-4 d-grid gap-2">
                        <li><strong>XIVIG v1.0.x &rarr; v1.2.0:</strong> Single <code>src/</code> root, DOM-first <code>parseSidebarDom</code>, Studio schema <code>v3</code> auto-migration, and scoped <code>ExtensionRegistry</code>.</li>
                        <li><strong>Gulp / BS4 / jQuery &rarr; XIVIG:</strong> Vite 8 + Node ESM tasks, <code>data-bs-*</code> attributes, <code>apiClient</code>, and <code>escapeHtml</code> XSS guards.</li>
                        <li><strong>Demo Mode &rarr; Production:</strong> Configure <code>XIVIG_API_BASE_URL</code> &amp; <code>XIVIG_AUTH_CONFIG</code> or export Blade scaffolds via <code>npm run laravel:generate</code>.</li>
                    </ul>
                    <a href="{{ route('frontend.posts.show', 'xivig-migration-guides') }}" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1">
                        <span>Open Migration Guide</span>
                        <i class="bi bi-arrow-right" aria-hidden="true"></i>
                    </a>
                </article>
            </div>
        </div>
    </div>
</section>

<section class="py-100">
    <div class="container">
        <div class="glass-card p-5 text-center shadow-lg">
            <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1.5 small fw-bold text-uppercase tracking-widest mb-3">Developer Resources</span>
            <h2 class="display-6 fw-black text-dark mb-3">Need Deeper API &amp; Component Guides?</h2>
            <p class="text-secondary mx-auto mb-4" style="max-width: 600px;">Open the documentation blog series or browse the interactive GitHub Guides Portal for Markdown search and version archives.</p>
            <div class="xv-btn-fit-row mx-auto">
                <a href="{{ route('frontend.blog.index', ['category' => 'documentation']) }}#journal-archive" class="btn btn-primary btn-lg rounded-pill px-5 py-3 fw-bold shadow-primary">Browse Documentation Posts</a>
                <a href="https://xivig.github.io/documentation/index.html" target="_blank" rel="noopener noreferrer" class="btn btn-outline-primary btn-lg rounded-pill px-4 py-3 fw-bold">Open Guides Portal</a>
            </div>
        </div>
    </div>
</section>
@endsection
