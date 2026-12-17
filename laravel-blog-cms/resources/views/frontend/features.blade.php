@extends('layouts.frontend')

@section('meta')
    <title>Features &amp; Showcase &mdash; XIVIG Enterprise Laravel CMS</title>
    <meta name="description" content="Explore XIVIG core modules: Editorial Command Center, Post Insights Analytics, Publishing &amp; Galleries, Real-Time Workspace, SEO &amp; Monetization, and Enterprise Security.">
@endsection

@section('content')
@php
    $modules = \App\Support\AcademyCatalog::showcaseModules();
@endphp

<header class="hero-section mt-0 position-relative overflow-hidden">
    <div class="hero-ambient-glow hero-ambient-glow--1"></div>
    <div class="hero-ambient-glow hero-ambient-glow--2"></div>
    <div class="container position-relative z-2">
        <div class="row align-items-center g-4 g-lg-5">
            <div class="col-lg-7">
                <div class="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 mb-3">
                    <span class="badge bg-primary rounded-pill px-2 py-0.5 extra-small fw-bold">FEATURES</span>
                    <span class="text-primary small fw-bold">Platform Capabilities</span>
                </div>
                <h1 class="display-4 fw-black text-dark mb-3 lh-sm">
                    Every Module You Need to <span class="text-gradient">Ship Faster.</span>
                </h1>
                <p class="lead text-secondary mb-4" style="max-width: 620px; line-height: 1.8;">
                    From multi-author editorial publishing, image cropping, and visual galleries to real-time workspace chat, SEO automation, and role-based governance.
                </p>
                <div class="d-flex flex-wrap align-items-center gap-3">
                    <a href="{{ route('frontend.learning_paths') }}" class="btn btn-primary rounded-pill px-4 py-2.5 fw-bold shadow-primary d-inline-flex align-items-center gap-2">
                        <i class="bi bi-compass" aria-hidden="true"></i> Explore Learning Paths
                    </a>
                    <a href="{{ route('frontend.blog.index') }}" class="btn btn-outline-primary rounded-pill px-4 py-2.5 fw-bold d-inline-flex align-items-center gap-1">
                        Browse Journal <i class="bi bi-arrow-right" aria-hidden="true"></i>
                    </a>
                </div>
            </div>
            <div class="col-lg-5">
                <div class="glass-card p-4 shadow-lg">
                    <div class="d-flex align-items-center justify-content-between mb-3">
                        <span class="extra-small fw-bold text-uppercase tracking-wider text-primary">Build Telemetry</span>
                        <span class="badge bg-success bg-opacity-10 text-success rounded-pill px-2.5 py-1 extra-small fw-bold">PRODUCTION HARDENED</span>
                    </div>
                    <ul class="list-unstyled mb-0 d-grid gap-2.5 small text-secondary">
                        <li class="d-flex justify-content-between border-bottom border-secondary border-opacity-10 pb-2">
                            <span><i class="bi bi-lightning-charge-fill text-warning me-2" aria-hidden="true"></i>Runtime</span>
                            <strong class="text-dark">Laravel {{ app()->version() }} &bull; PHP {{ PHP_MAJOR_VERSION }}.{{ PHP_MINOR_VERSION }}</strong>
                        </li>
                        <li class="d-flex justify-content-between border-bottom border-secondary border-opacity-10 pb-2">
                            <span><i class="bi bi-filetype-sass text-danger me-2" aria-hidden="true"></i>Design System</span>
                            <strong class="text-dark">Porcelain &amp; Obsidian Tokens</strong>
                        </li>
                        <li class="d-flex justify-content-between border-bottom border-secondary border-opacity-10 pb-2">
                            <span><i class="bi bi-universal-access text-primary me-2" aria-hidden="true"></i>Security</span>
                            <strong class="text-dark">RBAC, OTP &amp; Security Headers</strong>
                        </li>
                        <li class="d-flex justify-content-between">
                            <span><i class="bi bi-box-seam text-success me-2" aria-hidden="true"></i>Architecture</span>
                            <strong class="text-dark">Modular Controllers &amp; REST API</strong>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</header>

<section id="showcase" class="py-100 section-theme-light border-top border-bottom border-secondary border-opacity-10">
    <div class="container">
        <div class="text-center mb-4">
            <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-2 small fw-bold text-uppercase tracking-widest mb-3">Product Portfolio</span>
            <h2 class="display-5 fw-black text-dark mb-2">The Flagship Application Showcase</h2>
            <p class="text-secondary mx-auto mb-0" style="max-width: 650px;">Explore the complete suite of ready-to-deploy enterprise modules built into this Laravel CMS.</p>
        </div>

        <div class="row g-4">
            @foreach($modules as $mod)
                @php
                    $tone = $mod['tone'] ?? 'primary';
                    $adminHref = $mod['github_admin_url'] ?? 'https://xivig.github.io/';
                    $githubHref = $mod['github_url'] ?? 'https://github.com/xivig/xivig.github.io';
                @endphp
                <div class="col-lg-4 col-md-6">
                    <div class="showcase-card glass-card p-4 h-100 d-flex flex-column justify-content-between">
                        <div>
                            <div class="d-flex align-items-center justify-content-between mb-4">
                                <span class="badge bg-{{ $tone }} bg-opacity-10 text-{{ $tone }} rounded-pill px-3 py-1.5 fw-bold">{{ $mod['badge'] }}</span>
                                <i class="bi {{ $mod['icon'] }} fs-4 text-{{ $tone }}" aria-hidden="true"></i>
                            </div>
                            <h3 class="fw-black text-dark mb-2 h4">{{ $mod['title'] }}</h3>
                            <p class="text-secondary small mb-4" style="line-height: 1.65;">{{ $mod['summary'] }}</p>
                            <ul class="list-unstyled text-muted d-grid gap-2 small mb-4">
                                @foreach($mod['bullets'] as $bullet)
                                    <li class="d-flex align-items-start gap-2">
                                        <i class="bi bi-check2 text-{{ $tone }} mt-0.5 flex-shrink-0" aria-hidden="true"></i>
                                        <span>{{ $bullet }}</span>
                                    </li>
                                @endforeach
                            </ul>
                        </div>
                        <div class="pt-3 border-top border-secondary border-opacity-10 d-flex justify-content-center">
                            <div class="xv-btn-fit-row" style="gap: 0.5rem;">
                                <a href="{{ $adminHref }}" target="_blank" rel="noopener noreferrer" class="btn btn-primary rounded-pill px-3 py-2 fw-bold extra-small" style="font-size: 0.75rem;">
                                    <i class="bi bi-speedometer2" aria-hidden="true"></i>
                                    <span>{{ $mod['admin_label'] ?? 'Admin Panel' }}</span>
                                    <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                                </a>
                                <a href="{{ $githubHref }}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-primary rounded-pill px-3 py-2 fw-bold extra-small" style="font-size: 0.75rem;">
                                    <i class="bi bi-github" aria-hidden="true"></i>
                                    <span>{{ $mod['github_label'] ?? 'GitHub Page' }}</span>
                                    <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            @endforeach
        </div>
    </div>
</section>

<section id="design-system" class="py-100">
    <div class="container">
        <div class="row g-4 g-lg-5 align-items-center">
            <div class="col-lg-6">
                <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-2 small fw-bold text-uppercase tracking-widest mb-3">Design System &amp; Hardening</span>
                <h2 class="display-5 fw-black text-dark mb-4 lh-sm">Unified Tokens. Zero Guesswork.</h2>
                <p class="text-secondary mb-4" style="line-height: 1.8;">
                    Every spacing scale, radius preset, shadow layer, and surface contrast value is governed by CSS custom properties and paired with hardened server-side verification.
                </p>
                <div class="d-grid gap-3">
                    <div class="glass-card p-3 d-flex align-items-start gap-3">
                        <i class="bi bi-translate text-primary fs-4 mt-1" aria-hidden="true"></i>
                        <div>
                            <h3 class="h6 fw-bold text-dark mb-1">Porcelain Light &amp; Obsidian Dark</h3>
                            <p class="small text-secondary mb-0">Zero-flash polarity hydration persisted across public articles, galleries, error pages, and the admin studio.</p>
                        </div>
                    </div>
                    <div class="glass-card p-3 d-flex align-items-start gap-3">
                        <i class="bi bi-lock-fill text-success fs-4 mt-1" aria-hidden="true"></i>
                        <div>
                            <h3 class="h6 fw-bold text-dark mb-1">Permission &amp; Security Boundaries</h3>
                            <p class="small text-secondary mb-0">Spatie RBAC matrix, HTML sanitization on rich prose, defensive security headers, and Sanctum token scopes.</p>
                        </div>
                    </div>
                    <div class="glass-card p-3 d-flex align-items-start gap-3">
                        <i class="bi bi-hdd-network text-info fs-4 mt-1" aria-hidden="true"></i>
                        <div>
                            <h3 class="h6 fw-bold text-dark mb-1">Scheduled Cron &amp; Snapshot Backups</h3>
                            <p class="small text-secondary mb-0">Minute-level scheduled post publisher, SQLite WAL journaling, and instant pre-restore snapshot safety.</p>
                        </div>
                    </div>
                </div>
            </div>

            <div class="col-lg-6">
                <div class="glass-card p-4 p-md-5 shadow-lg">
                    <h3 class="h5 fw-black text-dark mb-3">Ready to explore the live CMS?</h3>
                    <p class="text-secondary mb-4">Jump directly into curated learning paths, browse the editorial archive, or sign in to configure your workspace.</p>
                    <div class="xv-btn-fit-stack mx-auto">
                        <a href="{{ route('frontend.learning_paths') }}" class="btn btn-outline-primary rounded-pill py-2.5 fw-bold px-4">
                            <span>XIVIG Academy &middot; Learning Paths</span>
                            <i class="bi bi-arrow-right" aria-hidden="true"></i>
                        </a>
                        <a href="{{ route('frontend.blog.index') }}" class="btn btn-outline-primary rounded-pill py-2.5 fw-bold px-4">
                            <span>The XIVIG Journal Archive</span>
                            <i class="bi bi-arrow-right" aria-hidden="true"></i>
                        </a>
                        <a href="{{ route('frontend.galleries.index') }}" class="btn btn-outline-primary rounded-pill py-2.5 fw-bold px-4">
                            <span>Visual Galleries &amp; Lightbox</span>
                            <i class="bi bi-arrow-right" aria-hidden="true"></i>
                        </a>
                        <a href="{{ auth()->check() ? route('admin.dashboard') : route('login') }}" class="btn btn-primary rounded-pill py-2.5 fw-bold px-4 mt-2 shadow-primary">
                            <span>{{ auth()->check() ? 'Launch Admin Workspace' : 'Sign In to Admin Studio' }}</span>
                            <i class="bi bi-speedometer2" aria-hidden="true"></i>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    </div>
</section>
@endsection
