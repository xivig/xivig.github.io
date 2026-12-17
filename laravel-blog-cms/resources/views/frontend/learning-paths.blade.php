@extends('layouts.frontend')

@section('meta')
    <title>Learning Paths &mdash; XIVIG Academy</title>
    <meta name="description" content="Structured engineering and design learning paths from XIVIG Academy: Design Systems, Vanilla JS, Cloud CI/CD, Security, and Full-Stack Laravel.">
@endsection

@section('body_class', 'home-layout home-brand-page public-academy')

@section('content')
@php
    $paths = \App\Support\AcademyCatalog::learningPaths();
    $selectedTrack = trim((string) request()->query('track', 'all'));
    $tracks = collect($paths)->pluck('track')->all();
    if ($selectedTrack !== 'all' && !in_array($selectedTrack, $tracks, true)) {
        $selectedTrack = 'all';
    }
@endphp

<header class="hero-section mt-0 position-relative overflow-hidden">
    <div class="hero-ambient-glow hero-ambient-glow--1"></div>
    <div class="hero-ambient-glow hero-ambient-glow--2"></div>
    <div class="container position-relative z-2">
        <div class="row align-items-center g-4 g-lg-5">
            <div class="col-lg-7">
                <div class="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 mb-3">
                    <span class="badge bg-primary rounded-pill px-2 py-0.5 extra-small fw-bold">ACADEMY</span>
                    <span class="text-primary small fw-bold">Curated Learning Paths</span>
                </div>
                <h1 class="display-4 fw-black text-dark mb-3 lh-sm">
                    Structured <span class="text-gradient">Learning Paths</span> for Product Teams.
                </h1>
                <p class="lead text-secondary mb-4" style="max-width: 620px; line-height: 1.8;">
                    Follow step-by-step tracks designed by XIVIG principal architects. Combine foundational design tokens, zero-dependency JavaScript, security hardening, and production cloud pipelines.
                </p>
                <div class="xv-btn-fit-row justify-content-start">
                    <a href="{{ route('frontend.instructors') }}" class="btn btn-primary rounded-pill px-4 py-2.5 fw-bold shadow-primary d-inline-flex align-items-center gap-2">
                        <i class="bi bi-people" aria-hidden="true"></i> Meet the Instructors
                    </a>
                    <a href="{{ route('frontend.features') }}" class="btn btn-outline-primary rounded-pill px-4 py-2.5 fw-bold d-inline-flex align-items-center gap-2">
                        <i class="bi bi-layers" aria-hidden="true"></i> Platform Features
                    </a>
                </div>
                <div class="hero-metrics" role="region" aria-label="Academy highlights">
                    <div class="hero-metrics__item">
                        <div class="hero-metrics__head">
                            <span class="hero-metrics__icon hero-metrics__icon--primary" aria-hidden="true"><i class="bi bi-compass"></i></span>
                            <div class="hero-metrics__value">{{ count($paths) }}</div>
                        </div>
                        <div class="hero-metrics__copy">
                            <p class="hero-metrics__label">Curated Tracks</p>
                            <p class="hero-metrics__sub">Role-Focused Paths</p>
                        </div>
                    </div>
                    <div class="hero-metrics__item">
                        <div class="hero-metrics__head">
                            <span class="hero-metrics__icon hero-metrics__icon--cyan" aria-hidden="true"><i class="bi bi-collection-play"></i></span>
                            <div class="hero-metrics__value">12</div>
                        </div>
                        <div class="hero-metrics__copy">
                            <p class="hero-metrics__label">Core Milestones</p>
                            <p class="hero-metrics__sub">Applied Architecture</p>
                        </div>
                    </div>
                    <div class="hero-metrics__item">
                        <div class="hero-metrics__head">
                            <span class="hero-metrics__icon hero-metrics__icon--emerald" aria-hidden="true"><i class="bi bi-award"></i></span>
                            <div class="hero-metrics__value">100<span class="hero-metrics__accent">%</span></div>
                        </div>
                        <div class="hero-metrics__copy">
                            <p class="hero-metrics__label">Production Ready</p>
                            <p class="hero-metrics__sub">Verified Blueprints</p>
                        </div>
                    </div>
                </div>
            </div>

            <div class="col-lg-5">
                <div class="glass-card p-4 p-md-5 shadow-lg">
                    <span class="extra-small fw-bold text-uppercase tracking-wider text-primary d-block mb-2">3-Stage Mastery Progression</span>
                    <h2 class="h5 fw-black text-dark mb-4">From Token Foundations to Production</h2>
                    <div class="d-grid gap-3">
                        <div class="d-flex align-items-center gap-3 p-3 rounded-4 border border-secondary border-opacity-15">
                            <span class="badge bg-primary rounded-pill px-2.5 py-1.5 fw-bold">01</span>
                            <div>
                                <strong class="d-block small text-dark">Design Tokens &amp; Accessibility</strong>
                                <span class="extra-small text-muted">4px optical grids, WCAG 2.2 AA &amp; dual-theme surfaces</span>
                            </div>
                        </div>
                        <div class="d-flex align-items-center gap-3 p-3 rounded-4 border border-secondary border-opacity-15">
                            <span class="badge bg-info rounded-pill px-2.5 py-1.5 fw-bold">02</span>
                            <div>
                                <strong class="d-block small text-dark">Vanilla JS &amp; Visualization</strong>
                                <span class="extra-small text-muted">Zero-dependency DOM stores &amp; lazy ECharts telemetry</span>
                            </div>
                        </div>
                        <div class="d-flex align-items-center gap-3 p-3 rounded-4 border border-secondary border-opacity-15">
                            <span class="badge bg-success rounded-pill px-2.5 py-1.5 fw-bold">03</span>
                            <div>
                                <strong class="d-block small text-dark">Security &amp; Edge CI/CD</strong>
                                <span class="extra-small text-muted">Capability scopes, deterministic builds &amp; Laravel delivery</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</header>

<section class="py-100 section-theme-light border-top border-bottom border-secondary border-opacity-10">
    <div class="container">
        <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
            <div>
                <span class="academy-kicker">CURATED TRACKS</span>
                <h2 class="display-6 fw-black text-dark mb-1 mt-1">Choose Your Learning Path</h2>
                <p class="text-secondary mb-0">Filter by engineering discipline and inspect track milestones, duration, and related guides.</p>
            </div>
            <div class="d-flex flex-wrap gap-2" role="group" aria-label="Filter learning paths">
                <button type="button"
                        class="btn btn-sm rounded-pill px-3 fw-semibold js-path-filter-btn {{ $selectedTrack === 'all' ? 'btn-primary' : 'btn-outline-secondary' }}"
                        data-path-track="all">
                    All Paths
                </button>
                @foreach($tracks as $track)
                    <button type="button"
                            class="btn btn-sm rounded-pill px-3 fw-semibold js-path-filter-btn {{ $selectedTrack === $track ? 'btn-primary' : 'btn-outline-secondary' }}"
                            data-path-track="{{ $track }}">
                        {{ $track }}
                    </button>
                @endforeach
            </div>
        </div>

        <div class="row g-4" id="learningPathsGrid">
            @foreach($paths as $path)
                @php
                    $isHidden = $selectedTrack !== 'all' && $selectedTrack !== $path['track'];
                    $tone = $path['tone'] ?? 'primary';
                @endphp
                <div class="col-lg-6 js-learning-path-col {{ $isHidden ? 'd-none' : '' }}" data-track="{{ $path['track'] }}" id="{{ $path['id'] }}">
                    <article class="glass-card p-4 p-md-5 h-100 d-flex flex-column justify-content-between shadow-sm">
                        <div>
                            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                                <span class="badge rounded-pill bg-{{ $tone }} bg-opacity-10 text-{{ $tone }} px-3 py-1.5 extra-small fw-bold">{{ $path['badge'] }}</span>
                                <span class="extra-small fw-semibold text-muted">
                                    <i class="bi bi-clock me-1" aria-hidden="true"></i>{{ $path['duration'] }} &middot; {{ $path['level'] }}
                                </span>
                            </div>
                            <h3 class="h4 fw-black text-dark mb-2">{{ $path['title'] }}</h3>
                            <p class="small text-secondary mb-4" style="line-height: 1.7;">{{ $path['summary'] }}</p>

                            <div class="mb-4">
                                <span class="extra-small fw-bold text-uppercase tracking-wider text-muted d-block mb-2">Path Milestones</span>
                                <ul class="list-unstyled d-grid gap-2 small text-secondary mb-0">
                                    @foreach($path['milestones'] as $milestone)
                                        <li class="d-flex gap-2">
                                            <i class="bi bi-check2-circle text-{{ $tone }} mt-0.5 flex-shrink-0" aria-hidden="true"></i>
                                            <span>{{ $milestone }}</span>
                                        </li>
                                    @endforeach
                                </ul>
                            </div>
                        </div>

                        <div class="pt-3 border-top border-secondary border-opacity-10 d-flex flex-wrap align-items-center justify-content-between gap-2">
                            <div class="d-flex flex-wrap gap-1.5">
                                @foreach($path['categories'] as $catLabel)
                                    <span class="badge rounded-pill bg-secondary bg-opacity-10 text-secondary extra-small px-2.5 py-1">{{ $catLabel }}</span>
                                @endforeach
                            </div>
                            <a href="{{ route('frontend.blog.index', ['search' => explode(' ', $path['track'])[0]]) }}#journal-archive"
                               class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold">
                                Browse Path Guides <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i>
                            </a>
                        </div>
                    </article>
                </div>
            @endforeach
        </div>
    </div>
</section>

<section class="py-100">
    <div class="container">
        <div class="glass-card shadow-2xl border-0 cta-gradient-bg cta-banner-compact position-relative overflow-hidden">
            <div class="row align-items-center g-3 g-lg-4">
                <div class="col-lg-7 text-center text-lg-start">
                    <div class="d-flex flex-column flex-sm-row align-items-center align-items-lg-center gap-3">
                        <div class="icon-box bg-primary bg-opacity-10 d-inline-flex align-items-center justify-content-center rounded-circle shadow-sm flex-shrink-0" style="width: 52px; height: 52px;">
                            <i class="bi bi-mortarboard-fill fs-4 text-primary" aria-hidden="true"></i>
                        </div>
                        <div>
                            <h2 class="h3 fw-black text-dark mb-1">Ready to Build with <span class="text-gradient">XIVIG?</span></h2>
                            <p class="text-secondary small mb-0" style="max-width: 520px; line-height: 1.55;">Explore technical guides in our editorial journal or launch the CMS workspace to create and publish your own articles.</p>
                        </div>
                    </div>
                </div>
                <div class="col-lg-5 d-flex justify-content-center justify-content-lg-end">
                    <div class="xv-btn-fit-row">
                        <a href="{{ route('frontend.blog.index') }}" class="btn btn-primary rounded-pill px-4 py-2.5 fw-bold shadow-primary">Explore the Journal <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i></a>
                        <a href="{{ url('/about-us') }}" class="btn btn-outline-primary rounded-pill px-4 py-2.5 fw-bold">Our Story</a>
                    </div>
                </div>
            </div>
        </div>
    </div>
</section>
@endsection

@section('scripts')
<script>
document.addEventListener('DOMContentLoaded', function () {
    const filterBtns = document.querySelectorAll('.js-path-filter-btn');
    const pathCards = document.querySelectorAll('.js-learning-path-col');

    filterBtns.forEach(btn => {
        btn.addEventListener('click', function () {
            const targetTrack = this.getAttribute('data-path-track') || 'all';

            filterBtns.forEach(other => {
                const isActive = other === this;
                other.classList.toggle('btn-primary', isActive);
                other.classList.toggle('btn-outline-secondary', !isActive);
            });

            pathCards.forEach(col => {
                const match = targetTrack === 'all' || col.getAttribute('data-track') === targetTrack;
                col.classList.toggle('d-none', !match);
            });
        });
    });
});
</script>
@endsection
