@extends('layouts.frontend')

@section('meta')
    <title>Academy Instructors &mdash; XIVIG Faculty Directory</title>
    <meta name="description" content="Meet the XIVIG Academy principal systems architects, UI/UX researchers, cloud CI/CD leads, and full-stack Laravel faculty.">
@endsection

@section('body_class', 'home-layout home-brand-page public-academy')

@section('content')
@php
    $instructors = \App\Support\AcademyCatalog::instructors();
    $specialties = collect($instructors)->pluck('specialty')->unique()->values()->all();
@endphp

<header class="hero-section mt-0 position-relative overflow-hidden">
    <div class="hero-ambient-glow hero-ambient-glow--1"></div>
    <div class="hero-ambient-glow hero-ambient-glow--2"></div>
    <div class="container position-relative z-2">
        <div class="row align-items-center g-4 g-lg-5">
            <div class="col-lg-7">
                <div class="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 mb-3">
                    <span class="badge bg-primary rounded-pill px-2 py-0.5 extra-small fw-bold">FACULTY</span>
                    <span class="text-primary small fw-bold">Practitioner-Led Teaching</span>
                </div>
                <h1 class="display-4 fw-black text-dark mb-3 lh-sm">
                    Learn Directly from <span class="text-gradient">Systems Architects.</span>
                </h1>
                <p class="lead text-secondary mb-4" style="max-width: 620px; line-height: 1.8;">
                    Every XIVIG Academy course is authored and reviewed by practitioners who build production design systems, hardened frontend runtimes, and deterministic CI pipelines.
                </p>
                <div class="xv-btn-fit-row justify-content-start">
                    <a href="{{ route('frontend.learning_paths') }}" class="btn btn-primary rounded-pill px-4 py-2.5 fw-bold shadow-primary">
                        <i class="bi bi-stars" aria-hidden="true"></i> Browse Learning Paths
                    </a>
                    <a href="{{ route('frontend.features') }}" class="btn btn-outline-primary rounded-pill px-4 py-2.5 fw-bold">
                        <i class="bi bi-layers" aria-hidden="true"></i> Explore Platform Features
                    </a>
                </div>

                <div class="hero-metrics" role="region" aria-label="Faculty highlights">
                    <div class="hero-metrics__item">
                        <div class="hero-metrics__head">
                            <span class="hero-metrics__icon hero-metrics__icon--primary" aria-hidden="true"><i class="bi bi-people-fill"></i></span>
                            <div class="hero-metrics__value">{{ count($instructors) }}</div>
                        </div>
                        <div class="hero-metrics__copy">
                            <p class="hero-metrics__label">Principal Faculty</p>
                            <p class="hero-metrics__sub">Systems Architects</p>
                        </div>
                    </div>
                    <div class="hero-metrics__item">
                        <div class="hero-metrics__head">
                            <span class="hero-metrics__icon hero-metrics__icon--cyan" aria-hidden="true"><i class="bi bi-star-fill"></i></span>
                            <div class="hero-metrics__value">4<span class="hero-metrics__accent">.9&#9733;</span></div>
                        </div>
                        <div class="hero-metrics__copy">
                            <p class="hero-metrics__label">Average Rating</p>
                            <p class="hero-metrics__sub">Peer-Reviewed Labs</p>
                        </div>
                    </div>
                    <div class="hero-metrics__item">
                        <div class="hero-metrics__head">
                            <span class="hero-metrics__icon hero-metrics__icon--emerald" aria-hidden="true"><i class="bi bi-mortarboard-fill"></i></span>
                            <div class="hero-metrics__value">5,900<span class="hero-metrics__accent">+</span></div>
                        </div>
                        <div class="hero-metrics__copy">
                            <p class="hero-metrics__label">Active Learners</p>
                            <p class="hero-metrics__sub">Academy Tracks</p>
                        </div>
                    </div>
                </div>
            </div>

            <div class="col-lg-5">
                <div class="glass-card p-4 p-md-5 shadow-lg">
                    <span class="extra-small fw-bold text-uppercase tracking-wider text-primary d-block mb-2">Faculty Standards</span>
                    <h2 class="h5 fw-black text-dark mb-3">Why Learn with XIVIG?</h2>
                    <ul class="list-unstyled d-grid gap-3 small text-secondary mb-0">
                        <li class="d-flex gap-2">
                            <i class="bi bi-check-circle-fill text-primary mt-0.5 flex-shrink-0" aria-hidden="true"></i>
                            <span><strong class="text-dark">Production-first curriculum:</strong> Lessons mirror real patterns inside XIVIG's own Sass, ES2022, and Laravel modules.</span>
                        </li>
                        <li class="d-flex gap-2">
                            <i class="bi bi-check-circle-fill text-success mt-0.5 flex-shrink-0" aria-hidden="true"></i>
                            <span><strong class="text-dark">Verified assessments:</strong> Every track maps directly to structured learning milestones and architectural blueprints.</span>
                        </li>
                        <li class="d-flex gap-2">
                            <i class="bi bi-check-circle-fill text-info mt-0.5 flex-shrink-0" aria-hidden="true"></i>
                            <span><strong class="text-dark">Team mentorship:</strong> Request bespoke architecture reviews or Laravel migration workshops for your organization.</span>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</header>

<section class="py-100 section-theme-light border-top border-bottom border-secondary border-opacity-10">
    <div class="container">
        <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
            <div>
                <span class="academy-kicker">FACULTY DIRECTORY</span>
                <h2 class="display-6 fw-black text-dark mb-1 mt-1">Meet the XIVIG Instructors</h2>
                <p class="text-secondary mb-0">Browse faculty profiles, areas of expertise, and the learning paths they lead.</p>
            </div>
            <label class="input-group rounded-pill overflow-hidden glass-card border" style="max-width: 300px;">
                <span class="input-group-text bg-transparent border-0 ps-3 pe-2"><i class="bi bi-search text-muted" aria-hidden="true"></i></span>
                <input id="instructorSearchInput" type="search" class="form-control border-0 bg-transparent shadow-none" style="outline: none;" placeholder="Search instructors..." aria-label="Search instructors">
            </label>
        </div>

        <div class="d-flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter instructors by specialty">
            <button type="button" class="btn btn-sm btn-primary rounded-pill px-3 fw-semibold js-instructor-filter" data-specialty="all">
                All Specialties
            </button>
            @foreach($specialties as $specialty)
                <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-semibold js-instructor-filter" data-specialty="{{ $specialty }}">
                    {{ $specialty }}
                </button>
            @endforeach
        </div>

        <div class="row g-4" id="instructorsGrid">
            @foreach($instructors as $inst)
                <div class="col-md-6 col-xl-4 js-instructor-card-col"
                     data-specialty="{{ $inst['specialty'] }}"
                     data-search="{{ strtolower($inst['name'] . ' ' . $inst['specialty'] . ' ' . $inst['bio']) }}">
                    <article class="glass-card p-4 h-100 d-flex flex-column justify-content-between shadow-sm hover-up">
                        <div>
                            <div class="d-flex align-items-center gap-3 mb-3">
                                <img src="{{ asset($inst['avatar']) }}"
                                     alt="{{ $inst['name'] }}"
                                     class="rounded-circle border border-2 border-primary border-opacity-25 flex-shrink-0 object-fit-cover"
                                     width="68"
                                     height="68">
                                <div class="min-width-0">
                                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary extra-small fw-bold mb-1">FACULTY</span>
                                    <h3 class="h5 fw-black text-dark mb-0 text-truncate">{{ $inst['name'] }}</h3>
                                    <p class="small text-primary fw-semibold mb-0">{{ $inst['specialty'] }}</p>
                                </div>
                            </div>
                            <p class="small text-secondary mb-3" style="line-height: 1.7;">{{ $inst['bio'] }}</p>

                            <div class="d-flex flex-wrap gap-3 extra-small text-muted mb-3 pb-3 border-bottom border-secondary border-opacity-10">
                                <span><i class="bi bi-star-fill text-warning me-1" aria-hidden="true"></i><strong>{{ number_format($inst['rating'], 1) }}</strong> Rating</span>
                                <span><i class="bi bi-people-fill text-primary me-1" aria-hidden="true"></i><strong>{{ number_format($inst['students_count']) }}</strong> Learners</span>
                                <span><i class="bi bi-collection-play-fill text-success me-1" aria-hidden="true"></i><strong>{{ count($inst['courses']) }}</strong> Track Lead</span>
                            </div>

                            @if(!empty($inst['courses']))
                                <div>
                                    <span class="extra-small fw-bold text-uppercase tracking-wider text-muted d-block mb-2">Track Led</span>
                                    <div class="d-grid gap-2">
                                        @foreach($inst['courses'] as $courseTitle)
                                            <a href="{{ route('frontend.learning_paths', ['track' => $inst['track']]) }}"
                                               class="p-2.5 px-3 rounded-3 border border-secondary border-opacity-15 d-flex align-items-center justify-content-between gap-2 text-decoration-none">
                                                <span class="small fw-semibold text-dark text-truncate">{{ $courseTitle }}</span>
                                                <i class="bi bi-arrow-up-right text-primary flex-shrink-0" aria-hidden="true"></i>
                                            </a>
                                        @endforeach
                                    </div>
                                </div>
                            @endif
                        </div>
                    </article>
                </div>
            @endforeach
        </div>

        <div id="instructorsEmptyState" class="glass-card p-5 text-center text-muted mt-4 d-none">
            No instructors match those filters.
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
                            <i class="bi bi-people-fill fs-4 text-primary" aria-hidden="true"></i>
                        </div>
                        <div>
                            <h2 class="h3 fw-black text-dark mb-1">Bring XIVIG Faculty to <span class="text-gradient">Your Team</span></h2>
                            <p class="text-secondary small mb-0" style="max-width: 520px; line-height: 1.55;">
                                Need a tailored design system audit, accessibility sprint, or Laravel migration workshop led by our architects?
                            </p>
                        </div>
                    </div>
                </div>
                <div class="col-lg-5 d-flex justify-content-center justify-content-lg-end">
                    <div class="xv-btn-fit-row">
                        <a href="{{ url('/contact-us') }}" class="btn btn-primary rounded-pill px-4 py-2.5 fw-bold shadow-primary">Request Team Workshop</a>
                        <a href="{{ route('frontend.learning_paths') }}" class="btn btn-outline-primary rounded-pill px-4 py-2.5 fw-bold">View Learning Paths</a>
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
    const searchInput = document.getElementById('instructorSearchInput');
    const filterButtons = document.querySelectorAll('.js-instructor-filter');
    const cards = document.querySelectorAll('.js-instructor-card-col');
    const emptyState = document.getElementById('instructorsEmptyState');
    let activeSpecialty = 'all';

    function applyFilter() {
        const query = (searchInput?.value || '').trim().toLowerCase();
        let visibleCount = 0;

        cards.forEach(col => {
            const matchesSpecialty = activeSpecialty === 'all' || col.getAttribute('data-specialty') === activeSpecialty;
            const hay = col.getAttribute('data-search') || '';
            const matchesSearch = query === '' || hay.includes(query);
            const show = matchesSpecialty && matchesSearch;
            col.classList.toggle('d-none', !show);
            if (show) visibleCount++;
        });

        if (emptyState) {
            emptyState.classList.toggle('d-none', visibleCount > 0);
        }
    }

    filterButtons.forEach(btn => {
        btn.addEventListener('click', function () {
            activeSpecialty = this.getAttribute('data-specialty') || 'all';
            filterButtons.forEach(other => {
                const isSelected = other === this;
                other.classList.toggle('btn-primary', isSelected);
                other.classList.toggle('btn-outline-secondary', !isSelected);
            });
            applyFilter();
        });
    });

    searchInput?.addEventListener('input', applyFilter);
});
</script>
@endsection
