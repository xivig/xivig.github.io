@extends('layouts.frontend')

@section('meta')
    @php
        $homeSeoTitle = \Illuminate\Support\Facades\Schema::hasTable('settings') ? \App\Models\Setting::getValue('seo_meta_title') : null;
        $homeSeoDesc = \Illuminate\Support\Facades\Schema::hasTable('settings') ? \App\Models\Setting::getValue('seo_meta_description') : null;
        $homeSeoKeywords = \Illuminate\Support\Facades\Schema::hasTable('settings') ? \App\Models\Setting::getValue('seo_meta_keywords') : null;
    @endphp
    <title>{{ $homeSeoTitle ?: 'XIVIG — Modular Enterprise Admin UI & Laravel Blog CMS' }}</title>
    <meta name="description" content="{{ $homeSeoDesc ?: 'XIVIG v1.1.4 — A modular enterprise admin UI platform and Laravel publishing engine powered by Vite, Sass tokens, and Bootstrap 5.3.' }}">
    @if($homeSeoKeywords)
        <meta name="keywords" content="{{ $homeSeoKeywords }}">
    @endif
    @php
        $schemaWebSite = [
            '@context' => 'https://schema.org',
            '@type' => 'WebSite',
            'name' => $homeSeoTitle ?: config('app.name', 'XIVIG'),
            'url' => url('/'),
            'potentialAction' => [
                '@type' => 'SearchAction',
                'target' => route('frontend.blog.index') . '?search={search_term_string}',
                'query-input' => 'required name=search_term_string',
            ],
        ];
    @endphp
    <script type="application/ld+json">{!! json_encode($schemaWebSite, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
@endsection

@section('content')
@php
    $posts = $posts ?? collect();
    $categories = $categories ?? collect();
@endphp
        <header id="home" class="hero-section mt-0 position-relative overflow-hidden">
            <div class="hero-ambient-glow hero-ambient-glow--1"></div>
            <div class="hero-ambient-glow hero-ambient-glow--2"></div>
            <div class="container position-relative z-2">
                <div class="row align-items-center g-4 g-lg-5">
                    <div class="col-lg-6">
                        <div class="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 mb-4 shadow-sm">
                            <span class="badge bg-primary rounded-pill px-2.5 py-1 extra-small fw-bold">v1.1.4</span>
                            <span class="text-primary small fw-bold tracking-wide">Enterprise Laravel Blog CMS</span>
                            <i class="bi bi-arrow-right text-primary small" aria-hidden="true"></i>
                        </div>
                        <h1 class="display-3 fw-black text-dark mb-4 lh-sm">
                            Architecting the <span class="text-gradient">Next Generation</span> of Web Publishing.
                        </h1>
                        <p class="lead text-secondary mb-4" style="max-width: 580px; line-height: 1.8;">
                            A production-ready modular CMS and enterprise UI platform engineered with Laravel 13, XIVIG Studio tokens, and a Bootstrap 5.3 + Vite foundation.
                        </p>
                        <div class="d-flex flex-wrap align-items-center gap-3">
                            @auth
                                <a href="{{ route('admin.dashboard') }}" class="btn btn-primary btn-lg rounded-pill px-5 py-3 shadow-primary fw-black d-inline-flex align-items-center gap-2 hover-up">
                                    <i class="bi bi-grid-fill" aria-hidden="true"></i> Open Admin Dashboard
                                </a>
                            @else
                                <a href="{{ route('login') }}" class="btn btn-primary btn-lg rounded-pill px-5 py-3 shadow-primary fw-black d-inline-flex align-items-center gap-2 hover-up">
                                    <i class="bi bi-grid-fill" aria-hidden="true"></i> Launch CMS Portal
                                </a>
                            @endauth
                            <a href="{{ route('frontend.features') }}" class="btn btn-outline-primary btn-lg rounded-pill px-4 py-3 fw-bold d-inline-flex align-items-center gap-2">
                                <i class="bi bi-collection-play" aria-hidden="true"></i> Explore Features
                            </a>
                            <button type="button" class="btn btn-link text-secondary text-decoration-none fw-bold px-3 py-3 d-inline-flex align-items-center gap-2" data-bs-toggle="modal" data-bs-target="#contactModal">
                                <i class="bi bi-envelope-paper fs-5" aria-hidden="true"></i> Contact
                            </button>
                        </div>
                        <div class="hero-metrics" role="region" aria-label="Platform highlights">
                            <div class="hero-metrics__item">
                                @php
                                    $heroPublishedCount = $totalPublishedPosts ?? $posts->count();
                                @endphp
                                <div class="hero-metrics__head">
                                    <span class="hero-metrics__icon hero-metrics__icon--primary" aria-hidden="true"><i class="bi bi-window-stack"></i></span>
                                    <div class="hero-metrics__value">{{ $heroPublishedCount > 0 ? $heroPublishedCount : '145' }}@if($heroPublishedCount === 0)<span class="hero-metrics__accent">+</span>@endif</div>
                                </div>
                                <div class="hero-metrics__copy">
                                    <p class="hero-metrics__label">{{ $heroPublishedCount > 0 ? 'Published Articles' : 'Compiled Views' }}</p>
                                    <p class="hero-metrics__sub">Journal &amp; App Suites</p>
                                </div>
                            </div>
                            <div class="hero-metrics__item">
                                <div class="hero-metrics__head">
                                    <span class="hero-metrics__icon hero-metrics__icon--cyan" aria-hidden="true"><i class="bi bi-bootstrap-fill"></i></span>
                                    <div class="hero-metrics__value">5<span class="hero-metrics__accent">.3</span></div>
                                </div>
                                <div class="hero-metrics__copy">
                                    <p class="hero-metrics__label">Bootstrap Core</p>
                                    <p class="hero-metrics__sub">Sass 7-1 &amp; Vite 8</p>
                                </div>
                            </div>
                            <div class="hero-metrics__item">
                                <div class="hero-metrics__head">
                                    <span class="hero-metrics__icon hero-metrics__icon--emerald" aria-hidden="true"><i class="bi bi-shield-check"></i></span>
                                    <div class="hero-metrics__value">AA</div>
                                </div>
                                <div class="hero-metrics__copy">
                                    <p class="hero-metrics__label">WCAG 2.2 Target</p>
                                    <p class="hero-metrics__sub">Light &amp; Dark Themes</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="col-lg-6">
                        <div class="showcase-window shadow-2xl">
                            <div class="showcase-window-header d-flex align-items-center justify-content-between px-3 py-2 border-bottom border-secondary border-opacity-10">
                                <div class="d-flex align-items-center gap-1.5">
                                    <span class="window-dot window-dot--close"></span>
                                    <span class="window-dot window-dot--min"></span>
                                    <span class="window-dot window-dot--max"></span>
                                </div>
                                <div class="extra-small font-monospace text-muted fw-bold">xivig.ui.template // preview</div>
                                <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary extra-small fw-bold px-2 py-0.5">LIVE CMS</span>
                            </div>
                            <div class="position-relative overflow-hidden">
                                <img src="{{ asset('assets/xivig-dashboard-preview.png') }}" loading="eager" fetchpriority="high" decoding="async" class="img-fluid w-100 d-block" alt="XIVIG Dashboard Showcase">
                                <div class="floating-badge floating-badge--top glass-card p-3 shadow-lg">
                                    <div class="d-flex align-items-center gap-2">
                                        <div class="icon-shape bg-success bg-opacity-15 text-success rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0" style="width: 34px; height: 34px;">
                                            <i class="bi bi-graph-up-arrow fs-6" aria-hidden="true"></i>
                                        </div>
                                        <div>
                                            <div class="extra-small text-muted fw-bold">Modular Publishing</div>
                                            <div class="small fw-black text-dark">{{ $categories->count() }} Active Categories</div>
                                        </div>
                                    </div>
                                </div>
                                <div class="floating-badge floating-badge--bottom glass-card p-3 shadow-lg">
                                    <div class="d-flex align-items-center gap-2">
                                        <div class="icon-shape bg-primary bg-opacity-15 text-primary rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0" style="width: 34px; height: 34px;">
                                            <i class="bi bi-cpu fs-6" aria-hidden="true"></i>
                                        </div>
                                        <div>
                                            <div class="extra-small text-muted fw-bold">Architecture Engine</div>
                                            <div class="small fw-black text-dark">Laravel 13 // Vite + Sass</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </header>

        <div class="tech-stack-ribbon py-4 border-top border-bottom border-secondary border-opacity-10 section-theme-light">
            <div class="container text-center">
                <p class="text-muted extra-small fw-bold text-uppercase tracking-widest mb-3">Enterprise Stack &amp; Standards</p>
                <div class="d-flex flex-wrap justify-content-center align-items-center gap-3 gap-md-4">
                    <span class="tech-pill"><i class="bi bi-lightning-charge-fill text-warning me-1" aria-hidden="true"></i> Vite Engine</span>
                    <span class="tech-pill"><i class="bi bi-bootstrap-fill text-primary me-1" aria-hidden="true"></i> Bootstrap 5.3</span>
                    <span class="tech-pill"><i class="bi bi-filetype-sass text-danger me-1" aria-hidden="true"></i> Modular Sass 7-1</span>
                    <span class="tech-pill"><i class="bi bi-shield-lock-fill text-info me-1" aria-hidden="true"></i> Laravel 13 Modular CMS</span>
                    <span class="tech-pill"><i class="bi bi-code-slash text-success me-1" aria-hidden="true"></i> ES2022 Modules</span>
                    <span class="tech-pill"><i class="bi bi-universal-access text-primary me-1" aria-hidden="true"></i> WCAG 2.2 AA</span>
                </div>
            </div>
        </div>

        <section id="overview" class="py-100">
            @php
                $showcaseModules = \App\Support\AcademyCatalog::showcaseModules();
            @endphp
            <div class="container">
                <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                    <div>
                        <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-2 small fw-bold text-uppercase tracking-widest mb-3">Platform Pillars</span>
                        <h2 class="display-5 fw-black text-dark mb-2">Built Different. Engineered for Scale.</h2>
                        <p class="text-secondary mb-0" style="max-width: 600px;">Explore every layer of the XIVIG &amp; Enterprise CMS ecosystem across modular content, design tokens, and security.</p>
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <a href="https://xivig.github.io/" target="_blank" rel="noopener noreferrer" class="btn btn-primary rounded-pill px-4 fw-bold d-inline-flex align-items-center gap-2">
                            <i class="bi bi-speedometer2" aria-hidden="true"></i>
                            <span>Admin Panel</span>
                            <i class="bi bi-box-arrow-up-right small" aria-hidden="true"></i>
                        </a>
                        <a href="https://github.com/xivig/xivig.github.io" target="_blank" rel="noopener noreferrer" class="btn btn-outline-primary rounded-pill px-4 fw-bold d-inline-flex align-items-center gap-2">
                            <i class="bi bi-github" aria-hidden="true"></i>
                            <span>GitHub Page</span>
                            <i class="bi bi-box-arrow-up-right small" aria-hidden="true"></i>
                        </a>
                        <a href="{{ route('frontend.features') }}" class="btn btn-outline-secondary rounded-pill px-4 fw-bold">See all features <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i></a>
                    </div>
                </div>
                <div class="row g-4 mb-4">
                    <div class="col-lg-3 col-md-6">
                        <div class="elite-section-card">
                            <div>
                                <div class="icon-box mb-4 bg-primary bg-opacity-10 text-primary rounded-4 d-inline-flex align-items-center justify-content-center" style="width: 60px; height: 60px;">
                                    <i class="bi bi-speedometer fs-3" aria-hidden="true"></i>
                                </div>
                                <h3 class="fw-black text-dark h5 mb-3">Modular Architecture</h3>
                                <p class="text-secondary small mb-3 lh-base">Decoupled Blog, Comment, Media, Menu, Newsletter, PageBuilder, and SEO modules keep every domain clean and maintainable.</p>
                                <ul class="list-unstyled extra-small text-muted d-grid gap-1.5 mb-4">
                                    <li><i class="bi bi-check2 text-primary me-1" aria-hidden="true"></i> 8 Independent Domain Modules</li>
                                    <li><i class="bi bi-check2 text-primary me-1" aria-hidden="true"></i> Sanctum API + Scheduled Cron</li>
                                </ul>
                            </div>
                            <div class="pt-3 border-top border-secondary border-opacity-15 d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <a href="https://xivig.github.io/index.html" target="_blank" rel="noopener noreferrer" class="extra-small fw-bold text-primary text-decoration-none d-inline-flex align-items-center gap-1">
                                    <i class="bi bi-layout-sidebar-inset" aria-hidden="true"></i>
                                    <span>Admin Panel</span>
                                    <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                                </a>
                                <a href="https://xivig.github.io/home/features.html" target="_blank" rel="noopener noreferrer" class="extra-small fw-semibold text-secondary text-decoration-none d-inline-flex align-items-center gap-1">
                                    <i class="bi bi-github" aria-hidden="true"></i>
                                    <span>GitHub Page</span>
                                    <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                                </a>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-3 col-md-6">
                        <div class="elite-section-card">
                            <div>
                                <div class="icon-box mb-4 bg-info bg-opacity-10 text-info rounded-4 d-inline-flex align-items-center justify-content-center" style="width: 60px; height: 60px;">
                                    <i class="bi bi-palette fs-3" aria-hidden="true"></i>
                                </div>
                                <h3 class="fw-black text-dark h5 mb-3">Porcelain &amp; Obsidian</h3>
                                <p class="text-secondary small mb-3 lh-base">Unified CSS token system featuring multi-layered Obsidian dark surfaces and WCAG AA Porcelain light surfaces.</p>
                                <ul class="list-unstyled extra-small text-muted d-grid gap-1.5 mb-4">
                                    <li><i class="bi bi-check2 text-info me-1" aria-hidden="true"></i> Zero-Flash Theme Polarity</li>
                                    <li><i class="bi bi-check2 text-info me-1" aria-hidden="true"></i> Custom Accent, Font &amp; Radius</li>
                                </ul>
                            </div>
                            <div class="pt-3 border-top border-secondary border-opacity-15 d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <a href="https://xivig.github.io/design-system.html" target="_blank" rel="noopener noreferrer" class="extra-small fw-bold text-primary text-decoration-none d-inline-flex align-items-center gap-1">
                                    <i class="bi bi-sliders" aria-hidden="true"></i>
                                    <span>Admin Panel</span>
                                    <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                                </a>
                                <a href="https://xivig.github.io/home/features.html#design-system" target="_blank" rel="noopener noreferrer" class="extra-small fw-semibold text-secondary text-decoration-none d-inline-flex align-items-center gap-1">
                                    <i class="bi bi-github" aria-hidden="true"></i>
                                    <span>GitHub Page</span>
                                    <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                                </a>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-3 col-md-6">
                        <div class="elite-section-card">
                            <div>
                                <div class="icon-box mb-4 bg-success bg-opacity-10 text-success rounded-4 d-inline-flex align-items-center justify-content-center" style="width: 60px; height: 60px;">
                                    <i class="bi bi-layers fs-3" aria-hidden="true"></i>
                                </div>
                                <h3 class="fw-black text-dark h5 mb-3">Dynamic Page &amp; Media Studio</h3>
                                <p class="text-secondary small mb-3 lh-base">Compose structured JSON-block pages, image crops, curated visual galleries, navigation menus, and polymorphic SEO.</p>
                                <ul class="list-unstyled extra-small text-muted d-grid gap-1.5 mb-4">
                                    <li><i class="bi bi-check2 text-success me-1" aria-hidden="true"></i> Built-In Image Cropper &amp; Lightbox</li>
                                    <li><i class="bi bi-check2 text-success me-1" aria-hidden="true"></i> Sitemap, RSS &amp; 301/302 Redirects</li>
                                </ul>
                            </div>
                            <div class="pt-3 border-top border-secondary border-opacity-15 d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <a href="https://xivig.github.io/blog-media.html" target="_blank" rel="noopener noreferrer" class="extra-small fw-bold text-primary text-decoration-none d-inline-flex align-items-center gap-1">
                                    <i class="bi bi-images" aria-hidden="true"></i>
                                    <span>Admin Panel</span>
                                    <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                                </a>
                                <a href="https://xivig.github.io/standalone-dashboards/" target="_blank" rel="noopener noreferrer" class="extra-small fw-semibold text-secondary text-decoration-none d-inline-flex align-items-center gap-1">
                                    <i class="bi bi-github" aria-hidden="true"></i>
                                    <span>GitHub Page</span>
                                    <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                                </a>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-3 col-md-6">
                        <div class="elite-section-card">
                            <div>
                                <div class="icon-box mb-4 bg-warning bg-opacity-10 text-warning rounded-4 d-inline-flex align-items-center justify-content-center" style="width: 60px; height: 60px;">
                                    <i class="bi bi-shield-check fs-3" aria-hidden="true"></i>
                                </div>
                                <h3 class="fw-black text-dark h5 mb-3">Enterprise Verified</h3>
                                <p class="text-secondary small mb-3 lh-base">Role-based access control, 6-digit OTP reset, visual captcha protection, SoftDeletes trash, and activity auditing built in.</p>
                                <ul class="list-unstyled extra-small text-muted d-grid gap-1.5 mb-4">
                                    <li><i class="bi bi-check2 text-warning me-1" aria-hidden="true"></i> Live Spatie Permission Matrix</li>
                                    <li><i class="bi bi-check2 text-warning me-1" aria-hidden="true"></i> Security Headers &amp; WAL Backups</li>
                                </ul>
                            </div>
                            <div class="pt-3 border-top border-secondary border-opacity-15 d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <a href="https://xivig.github.io/admin-settings.html" target="_blank" rel="noopener noreferrer" class="extra-small fw-bold text-primary text-decoration-none d-inline-flex align-items-center gap-1">
                                    <i class="bi bi-shield-lock" aria-hidden="true"></i>
                                    <span>Admin Panel</span>
                                    <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                                </a>
                                <a href="https://github.com/xivig/xivig.github.io" target="_blank" rel="noopener noreferrer" class="extra-small fw-semibold text-secondary text-decoration-none d-inline-flex align-items-center gap-1">
                                    <i class="bi bi-github" aria-hidden="true"></i>
                                    <span>GitHub Page</span>
                                    <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="glass-card p-4 p-md-5 border-0 shadow-sm">
                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                        <div>
                            <span class="extra-small fw-bold text-uppercase tracking-wider text-primary d-block mb-1">Suite Overview</span>
                            <h3 class="h4 fw-black text-dark mb-0">Ready-to-Deploy Platform Capabilities</h3>
                        </div>
                        <a href="{{ route('frontend.features') }}#showcase" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold">
                            Full Capability Matrix <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i>
                        </a>
                    </div>
                    <div class="row g-3">
                        @foreach($showcaseModules as $mod)
                            @php
                                $tone = $mod['tone'] ?? 'primary';
                                $adminHref = $mod['github_admin_url'] ?? 'https://xivig.github.io/';
                                $githubHref = $mod['github_url'] ?? 'https://github.com/xivig/xivig.github.io';
                            @endphp
                            <div class="col-md-6 col-xl-4">
                                <div class="d-flex flex-column justify-content-between gap-3 p-3 rounded-4 border border-secondary border-opacity-15 h-100">
                                    <div class="d-flex align-items-start gap-3">
                                        <span class="icon-shape bg-{{ $tone }} bg-opacity-10 text-{{ $tone }} rounded-3 d-inline-flex align-items-center justify-content-center flex-shrink-0" style="width: 40px; height: 40px;">
                                            <i class="bi {{ $mod['icon'] }} fs-5" aria-hidden="true"></i>
                                        </span>
                                        <div class="min-width-0">
                                            <div class="d-flex align-items-center gap-2 mb-1">
                                                <strong class="small fw-bold text-dark">{{ $mod['title'] }}</strong>
                                            </div>
                                            <p class="extra-small text-secondary mb-1">{{ $mod['summary'] }}</p>
                                            <span class="extra-small fw-semibold text-{{ $tone }}">{{ $mod['bullets'][0] ?? '' }}</span>
                                        </div>
                                    </div>
                                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top border-secondary border-opacity-10">
                                        <a href="{{ $adminHref }}" target="_blank" rel="noopener noreferrer" class="extra-small fw-bold text-primary text-decoration-none d-inline-flex align-items-center gap-1">
                                            <i class="bi bi-speedometer2" aria-hidden="true"></i>
                                            <span>{{ $mod['admin_label'] ?? 'Admin Panel' }}</span>
                                            <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                                        </a>
                                        <a href="{{ $githubHref }}" target="_blank" rel="noopener noreferrer" class="extra-small fw-semibold text-secondary text-decoration-none d-inline-flex align-items-center gap-1">
                                            <i class="bi bi-github" aria-hidden="true"></i>
                                            <span>{{ $mod['github_label'] ?? 'GitHub Page' }}</span>
                                            <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                                        </a>
                                    </div>
                                </div>
                            </div>
                        @endforeach
                    </div>
                </div>
            </div>
        </section>

        <section id="academy" class="academy-home-section py-100 section-theme-light border-top border-bottom border-secondary border-opacity-10">
            @php
                $learningPaths = \App\Support\AcademyCatalog::learningPaths();
            @endphp
            <div class="container">
                <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                    <div>
                        <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-2 small fw-bold text-uppercase tracking-widest mb-3">XIVIG Academy · Learning Paths</span>
                        <h2 class="display-5 fw-black text-dark mb-2">Build skills that ship.</h2>
                        <p class="text-secondary mb-0">Practical, instructor-led learning paths in design systems, frontend architecture, cloud CI/CD, and hardened Laravel delivery.</p>
                    </div>
                    <div class="d-flex flex-wrap gap-2">
                        <a href="{{ route('frontend.learning_paths') }}" class="btn btn-outline-secondary rounded-pill px-4">Learning paths</a>
                        <a href="{{ route('frontend.instructors') }}" class="btn btn-outline-secondary rounded-pill px-4">Meet instructors</a>
                        <a href="#journal" class="btn btn-outline-secondary rounded-pill px-4">Latest Articles</a>
                        @auth
                            <a href="{{ route('admin.dashboard') }}" class="btn btn-outline-primary rounded-pill px-4">Admin Studio <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i></a>
                        @else
                            <a href="{{ route('register') }}" class="btn btn-outline-primary rounded-pill px-4">Get Started <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i></a>
                        @endauth
                    </div>
                </div>

                <div class="row g-3 mb-5">
                    @foreach($learningPaths as $idx => $lp)
                        @php
                            $tone = $lp['tone'] ?? 'primary';
                        @endphp
                        <div class="col-md-6 col-xl-3">
                            <a href="{{ route('frontend.learning_paths', ['track' => $lp['track']]) }}#{{ $lp['id'] }}"
                               class="glass-card p-3 px-4 d-flex flex-column justify-content-between gap-2 text-decoration-none hover-up h-100">
                                <div>
                                    <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
                                        <span class="extra-small fw-bold text-{{ $tone }} text-uppercase">Path 0{{ $idx + 1 }}</span>
                                        <span class="extra-small text-muted">{{ $lp['duration'] }}</span>
                                    </div>
                                    <strong class="text-dark d-block mb-1">{{ $lp['title'] }}</strong>
                                    <span class="extra-small text-secondary d-block">{{ \Illuminate\Support\Str::limit($lp['summary'], 78) }}</span>
                                </div>
                                <div class="d-flex align-items-center justify-content-between pt-2 border-top border-secondary border-opacity-10">
                                    <span class="extra-small fw-semibold text-{{ $tone }}">{{ $lp['level'] }}</span>
                                    <i class="bi bi-arrow-right text-{{ $tone }}" aria-hidden="true"></i>
                                </div>
                            </a>
                        </div>
                    @endforeach
                </div>

                <div class="row g-4">
                    <div class="col-md-6 col-xl-4">
                        <article class="academy-course-card">
                            <a class="academy-course-card__cover" href="{{ route('frontend.learning_paths', ['track' => 'Design & UI Systems']) }}" tabindex="-1" aria-hidden="true">
                                <img src="{{ asset('assets/blog-cover-themes.svg') }}" alt="" width="640" height="360" loading="lazy" decoding="async">
                            </a>
                            <div class="academy-course-card__body">
                                <div class="d-flex flex-wrap justify-content-between gap-2">
                                    <span class="badge rounded-pill bg-primary-subtle text-primary">UI/UX Design</span>
                                    <span class="badge rounded-pill bg-secondary-subtle text-secondary">Intermediate</span>
                                </div>
                                <h3 class="academy-course-card__title"><a href="{{ route('frontend.learning_paths', ['track' => 'Design & UI Systems']) }}">UI/UX Basic Fundamentals &amp; Design Systems</a></h3>
                                <p class="academy-course-card__summary">Master optical spacing grids, semantic token architecture, WCAG AA contrast verification, and dual-theme design systems.</p>
                                <div class="academy-course-card__meta">
                                    <span><i class="bi bi-person me-1" aria-hidden="true"></i>Prof. Devonne Wallbridge</span>
                                    <span><i class="bi bi-play-circle me-1" aria-hidden="true"></i>6&ndash;8 hrs track</span>
                                </div>
                                <a class="btn btn-outline-primary rounded-pill px-3 mt-3 align-self-start" href="{{ route('frontend.learning_paths', ['track' => 'Design & UI Systems']) }}">Explore path <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i></a>
                            </div>
                        </article>
                    </div>
                    <div class="col-md-6 col-xl-4">
                        <article class="academy-course-card">
                            <a class="academy-course-card__cover" href="{{ route('frontend.learning_paths', ['track' => 'Cloud & DevOps']) }}" tabindex="-1" aria-hidden="true">
                                <img src="{{ asset('assets/blog-cover-devops.svg') }}" alt="" width="640" height="360" loading="lazy" decoding="async">
                            </a>
                            <div class="academy-course-card__body">
                                <div class="d-flex flex-wrap justify-content-between gap-2">
                                    <span class="badge rounded-pill bg-primary-subtle text-primary">Cloud Architecture</span>
                                    <span class="badge rounded-pill bg-secondary-subtle text-secondary">Advanced</span>
                                </div>
                                <h3 class="academy-course-card__title"><a href="{{ route('frontend.learning_paths', ['track' => 'Cloud & DevOps']) }}">Distributed Cloud Architecture &amp; Edge CI/CD</a></h3>
                                <p class="academy-course-card__summary">Engineer multi-region failovers, automated asset bundling pipelines, and deterministic quality gates.</p>
                                <div class="academy-course-card__meta">
                                    <span><i class="bi bi-person me-1" aria-hidden="true"></i>Dr. Julian Mercer</span>
                                    <span><i class="bi bi-play-circle me-1" aria-hidden="true"></i>4&ndash;6 hrs track</span>
                                </div>
                                <a class="btn btn-outline-primary rounded-pill px-3 mt-3 align-self-start" href="{{ route('frontend.learning_paths', ['track' => 'Cloud & DevOps']) }}">Explore path <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i></a>
                            </div>
                        </article>
                    </div>
                    <div class="col-md-6 col-xl-4">
                        <article class="academy-course-card">
                            <a class="academy-course-card__cover" href="{{ route('frontend.learning_paths', ['track' => 'Frontend & Visualization']) }}" tabindex="-1" aria-hidden="true">
                                <img src="{{ asset('assets/blog-cover-architecture.svg') }}" alt="" width="640" height="360" loading="lazy" decoding="async">
                            </a>
                            <div class="academy-course-card__body">
                                <div class="d-flex flex-wrap justify-content-between gap-2">
                                    <span class="badge rounded-pill bg-primary-subtle text-primary">Vanilla JS &amp; DOM</span>
                                    <span class="badge rounded-pill bg-secondary-subtle text-secondary">Intermediate</span>
                                </div>
                                <h3 class="academy-course-card__title"><a href="{{ route('frontend.learning_paths', ['track' => 'Frontend & Visualization']) }}">Vanilla JS &amp; Zero-Dependency DOM Engineering</a></h3>
                                <p class="academy-course-card__summary">Build sortable tables, drag-and-drop trees, XSS-safe template renderers, and BroadcastChannel stores in pure JS.</p>
                                <div class="academy-course-card__meta">
                                    <span><i class="bi bi-person me-1" aria-hidden="true"></i>Aria Montgomery</span>
                                    <span><i class="bi bi-play-circle me-1" aria-hidden="true"></i>5&ndash;7 hrs track</span>
                                </div>
                                <a class="btn btn-outline-primary rounded-pill px-3 mt-3 align-self-start" href="{{ route('frontend.learning_paths', ['track' => 'Frontend & Visualization']) }}">Explore path <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i></a>
                            </div>
                        </article>
                    </div>
                </div>
            </div>
        </section>

        <section id="journal" class="journal-home-section py-100">
            <div class="container">
                <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                    <div>
                        <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-2 small fw-bold text-uppercase tracking-widest mb-3">The XIVIG Journal</span>
                        <h2 class="display-5 fw-black text-dark mb-2">Published Articles &amp; Insights.</h2>
                        <p class="text-secondary mb-0">Practical perspectives on Laravel architecture, design systems, and modern web engineering.</p>
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <a href="{{ route('frontend.blog.index') }}" class="btn btn-outline-primary rounded-pill px-4">Explore the journal <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i></a>
                        @auth
                            <a href="{{ route('admin.dashboard') }}" class="btn btn-primary rounded-pill px-4">Manage in CMS <i class="bi bi-speedometer2 ms-1" aria-hidden="true"></i></a>
                        @else
                            <a href="{{ route('login') }}" class="btn btn-outline-secondary rounded-pill px-4">Writer Sign In <i class="bi bi-box-arrow-in-right ms-1" aria-hidden="true"></i></a>
                        @endauth
                    </div>
                </div>

                @php
                    $homePosts = $posts->take(6);
                    $homeCategories = $categories->filter(function ($category) use ($homePosts) {
                        return $homePosts->contains(fn ($p) => $p->categories->contains('id', $category->id));
                    });
                @endphp

                @if($homeCategories->count() > 0)
                    <div class="journal-filters mb-4" role="group" aria-label="Filter articles by category">
                        <button type="button" class="is-active" data-category-filter="all">All topics ({{ $homePosts->count() }})</button>
                        @foreach($homeCategories as $category)
                            @php
                                $catCount = $homePosts->filter(fn ($p) => $p->categories->contains('id', $category->id))->count();
                            @endphp
                            <button type="button" data-category-filter="{{ $category->slug }}">
                                {{ $category->name }} ({{ $catCount }})
                            </button>
                        @endforeach
                    </div>
                @endif

                @if($homePosts->count() > 0)
                    <div class="row g-4" id="journalPostsGrid">
                        @foreach($homePosts as $post)
                            @php
                                $postCategorySlugs = $post->categories->pluck('slug')->implode(' ');
                                $primaryCategory = $post->categories->first()?->name ?? 'Journal';
                                $postDate = $post->published_at ? $post->published_at->format('M d, Y') : $post->created_at->format('M d, Y');
                                $postImg = $post->featured_image ? preg_replace('#^https?://localhost(?::\d+)?(/(?:storage|media-storage)/)#i', '$1', $post->featured_image) : null;
                                if ($postImg && !preg_match('#^(https?://|data:|/)#i', $postImg)) {
                                    $postImg = '/' . ltrim($postImg, '/');
                                }
                            @endphp
                            <div class="col-md-6 col-xl-4 journal-post-col" data-categories="{{ $postCategorySlugs }}">
                                <article class="journal-card glass-card h-100">
                                    <a class="journal-card__image" href="{{ route('frontend.posts.show', $post->slug) }}">
                                        @if($postImg)
                                            <img src="{{ $postImg }}" alt="{{ $post->title }}" loading="lazy">
                                        @else
                                            <img src="{{ asset('assets/dashboard-banner.png') }}" alt="{{ $post->title }}" loading="lazy">
                                        @endif
                                        <span>{{ $primaryCategory }}</span>
                                    </a>
                                    <div class="journal-card__body">
                                        <div class="journal-meta">
                                            <span>{{ $postDate }}</span>
                                            <span>{{ $post->reading_time }} min read</span>
                                        </div>
                                        <h2>
                                            <a href="{{ route('frontend.posts.show', $post->slug) }}">{{ $post->title }}</a>
                                        </h2>
                                        <p>{{ $post->excerpt }}</p>
                                        <div class="journal-card__footer">
                                            <span class="journal-author">By {{ $post->author?->name ?? 'Editorial Team' }}</span>
                                            <a href="{{ route('frontend.posts.show', $post->slug) }}" aria-label="Read {{ $post->title }}">
                                                <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
                                            </a>
                                        </div>
                                    </div>
                                </article>
                            </div>
                        @endforeach
                    </div>
                    <div id="journalFilterEmpty" class="journal-empty d-none mt-4">
                        <i class="bi bi-journal-text"></i>
                        <p>No published articles match this category yet.</p>
                    </div>
                    <div class="text-center mt-5">
                        <a href="{{ route('frontend.blog.index') }}" class="btn btn-primary rounded-pill px-4 py-2 fw-bold shadow-primary d-inline-flex align-items-center gap-2">
                            <span>View Full Blog Archive</span>
                            <i class="bi bi-arrow-right" aria-hidden="true"></i>
                        </a>
                    </div>
                @else
                    <div class="journal-empty glass-card">
                        <i class="bi bi-journal-text"></i>
                        <p>No published articles yet.</p>
                    </div>
                @endif
            </div>
        </section>

        <section id="stats" class="py-3">
            <div class="container">
                <div class="telemetry-boxed-card text-white py-4 px-4 px-md-5 shadow-2xl position-relative overflow-hidden">
                    <div class="position-absolute top-0 start-50 translate-middle w-50 h-50 rounded-circle" style="background: radial-gradient(circle, rgba(64, 89, 232, 0.18) 0%, transparent 70%); filter: blur(50px); pointer-events: none;"></div>
                    <div class="row g-0 text-center position-relative" style="z-index: 1;">
                        <div class="col-lg-3 col-6 telemetry-item">
                            <div class="display-4 fw-black text-gradient mb-2">Vite 8</div>
                            <p class="text-white opacity-60 extra-small text-uppercase fw-black tracking-widest mb-0">Build Pipeline</p>
                        </div>
                        <div class="col-lg-3 col-6 telemetry-item">
                            <div class="display-4 fw-black text-gradient mb-2">145+</div>
                            <p class="text-white opacity-60 extra-small text-uppercase fw-black tracking-widest mb-0">Inventoried Views</p>
                        </div>
                        <div class="col-lg-3 col-6 telemetry-item">
                            <div class="display-4 fw-black text-gradient mb-2">25</div>
                            <p class="text-white opacity-60 extra-small text-uppercase fw-black tracking-widest mb-0">Component Systems</p>
                        </div>
                        <div class="col-lg-3 col-6 telemetry-item">
                            <div class="display-4 fw-black text-gradient mb-2">AA</div>
                            <p class="text-white opacity-60 extra-small text-uppercase fw-black tracking-widest mb-0">WCAG 2.2 Target</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <section id="testimonials" class="py-100">
            <div class="container">
                <div class="text-center mb-4">
                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-2 small fw-bold text-uppercase tracking-widest mb-3">Sample Testimonials</span>
                    <h2 class="display-5 fw-black text-dark mb-3">Built for Modern SaaS Interfaces</h2>
                    <p class="text-muted extra-small fw-bold text-uppercase tracking-widest mb-0">Representative testimonial layout for starter templates</p>
                </div>
                <div class="row g-4">
                    <div class="col-lg-4">
                        <article class="elite-section-card elite-author-card">
                            <div>
                                <div class="elite-section-card__top">
                                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary extra-small fw-bold px-2.5 py-1">SYSTEMS LEAD</span>
                                    <span class="elite-section-card__meta-pill"><i class="bi bi-cpu text-primary" aria-hidden="true"></i> Architecture</span>
                                </div>
                                <div class="d-flex align-items-center gap-3 mb-3">
                                    <div class="elite-author-card__avatar-wrap">
                                        <img loading="lazy" decoding="async" src="{{ asset('assets/avatar-01.jpg') }}" class="elite-author-card__avatar" width="58" height="58" alt="Robert Wilson">
                                        <span class="elite-author-card__status-dot" title="Verified Architect"></span>
                                    </div>
                                    <div>
                                        <h3 class="h6 mb-0 fw-black text-dark">Robert Wilson</h3>
                                        <small class="text-primary fw-bold">Principal Systems Architect</small>
                                    </div>
                                </div>
                                <p class="text-secondary fst-italic small mb-0" style="line-height: 1.7;">
                                    "The level of polish in XIVIG is strong. Having modular pages with zero unstyled flash and fast loading streamlines client portal delivery."
                                </p>
                            </div>
                            <div class="elite-section-card__footer">
                                <span class="extra-small fw-semibold text-secondary">Zero-FOUC Core</span>
                                <a href="{{ route('frontend.features') }}" class="elite-section-card__action">Explore Pillars</a>
                            </div>
                        </article>
                    </div>
                    <div class="col-lg-4">
                        <article class="elite-section-card elite-author-card">
                            <div>
                                <div class="elite-section-card__top">
                                    <span class="badge rounded-pill bg-info bg-opacity-10 text-info extra-small fw-bold px-2.5 py-1">DESIGN SYSTEMS</span>
                                    <span class="elite-section-card__meta-pill"><i class="bi bi-palette text-info" aria-hidden="true"></i> WCAG AA</span>
                                </div>
                                <div class="d-flex align-items-center gap-3 mb-3">
                                    <div class="elite-author-card__avatar-wrap">
                                        <img loading="lazy" decoding="async" src="{{ asset('assets/avatar-02.jpg') }}" class="elite-author-card__avatar" width="58" height="58" alt="Sarah Chen">
                                        <span class="elite-author-card__status-dot" title="Verified Design Lead"></span>
                                    </div>
                                    <div>
                                        <h3 class="h6 mb-0 fw-black text-dark">Sarah Chen</h3>
                                        <small class="text-primary fw-bold">Head of Product Design</small>
                                    </div>
                                </div>
                                <p class="text-secondary fst-italic small mb-0" style="line-height: 1.7;">
                                    "The glassmorphic design system is deeply cohesive. It looks like a flagship SaaS product straight out of the box."
                                </p>
                            </div>
                            <div class="elite-section-card__footer">
                                <span class="extra-small fw-semibold text-secondary">Porcelain &amp; Obsidian</span>
                                <a href="{{ route('frontend.docs') }}" class="elite-section-card__action">Read Docs</a>
                            </div>
                        </article>
                    </div>
                    <div class="col-lg-4">
                        <article class="elite-section-card elite-author-card">
                            <div>
                                <div class="elite-section-card__top">
                                    <span class="badge rounded-pill bg-success bg-opacity-10 text-success extra-small fw-bold px-2.5 py-1">DEVOPS &amp; CI</span>
                                    <span class="elite-section-card__meta-pill"><i class="bi bi-hdd-stack text-success" aria-hidden="true"></i> 7 Suites</span>
                                </div>
                                <div class="d-flex align-items-center gap-3 mb-3">
                                    <div class="elite-author-card__avatar-wrap">
                                        <img loading="lazy" decoding="async" src="{{ asset('assets/avatar-03.jpg') }}" class="elite-author-card__avatar" width="58" height="58" alt="James Peterson">
                                        <span class="elite-author-card__status-dot" title="Verified Cloud Lead"></span>
                                    </div>
                                    <div>
                                        <h3 class="h6 mb-0 fw-black text-dark">James Peterson</h3>
                                        <small class="text-primary fw-bold">Senior Cloud Engineer</small>
                                    </div>
                                </div>
                                <p class="text-secondary fst-italic small mb-0" style="line-height: 1.7;">
                                    "Integrating the modular frontend design tokens with Laravel Blade and Vite solved our portal consistency and deployment headaches."
                                </p>
                            </div>
                            <div class="elite-section-card__footer">
                                <span class="extra-small fw-semibold text-secondary">Editorial Contributors</span>
                                <a href="{{ route('frontend.blog.index') }}#contributors" class="elite-section-card__action">View Journal</a>
                            </div>
                        </article>
                    </div>
                </div>
            </div>
        </section>

        <section id="contact-cta" class="py-3 py-md-4 section-theme-light border-top border-secondary border-opacity-10">
            <div class="container">
                <div class="glass-card shadow-2xl border-0 cta-gradient-bg cta-banner-compact position-relative overflow-hidden">
                    <div class="row align-items-center g-3 g-lg-4">
                        <div class="col-lg-7 text-center text-lg-start">
                            <div class="d-flex flex-column flex-sm-row align-items-center align-items-lg-center gap-3">
                                <div class="icon-box bg-primary bg-opacity-10 d-inline-flex align-items-center justify-content-center rounded-circle shadow-sm flex-shrink-0" style="width: 52px; height: 52px;">
                                    <i class="bi bi-rocket-takeoff-fill fs-4 text-primary" aria-hidden="true"></i>
                                </div>
                                <div>
                                    <h2 class="h3 fw-black mb-1 text-dark">Ready to Experience <span class="text-gradient">XIVIG?</span></h2>
                                    <p class="text-secondary small mb-0" style="max-width: 520px; line-height: 1.55;">
                                        Launch the publishing studio right now, explore our feature suite, or connect directly with our architecture team.
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div class="col-lg-5 d-flex justify-content-center justify-content-lg-end">
                            <div class="xv-btn-fit-row">
                                @auth
                                    <a href="{{ route('admin.dashboard') }}" class="btn btn-primary rounded-pill px-4 py-2.5 shadow-primary hover-up fw-black text-uppercase tracking-wider">
                                        <i class="bi bi-grid-fill" aria-hidden="true"></i> Open Dashboard
                                    </a>
                                @else
                                    <a href="{{ route('login') }}" class="btn btn-primary rounded-pill px-4 py-2.5 shadow-primary hover-up fw-black text-uppercase tracking-wider">
                                        <i class="bi bi-grid-fill" aria-hidden="true"></i> Sign In to Portal
                                    </a>
                                @endauth
                                <a href="{{ url('/contact-us') }}" class="btn btn-outline-primary rounded-pill px-4 py-2.5 fw-bold text-uppercase tracking-wider">
                                    <i class="bi bi-send-fill" aria-hidden="true"></i> Contact Support
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
@endsection

@section('scripts')
    <script>
        function filterJournalCategory(slug) {
            const buttons = document.querySelectorAll('[data-category-filter]');
            const cards = document.querySelectorAll('.journal-post-col');
            const emptyState = document.getElementById('journalFilterEmpty');
            let visibleCount = 0;

            buttons.forEach(btn => {
                btn.classList.toggle('is-active', btn.getAttribute('data-category-filter') === slug);
            });

            cards.forEach(card => {
                const cats = (card.getAttribute('data-categories') || '').split(/\s+/).filter(Boolean);
                const match = slug === 'all' || cats.includes(slug);
                card.classList.toggle('d-none', !match);
                if (match) visibleCount++;
            });

            if (emptyState) {
                emptyState.classList.toggle('d-none', visibleCount > 0);
            }
        }

        document.addEventListener('DOMContentLoaded', function () {
            document.querySelectorAll('[data-category-filter]').forEach(btn => {
                btn.addEventListener('click', function () {
                    filterJournalCategory(this.getAttribute('data-category-filter'));
                });
            });
        });
    </script>
@endsection
