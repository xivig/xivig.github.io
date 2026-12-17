<header class="hero-section mt-0 position-relative overflow-hidden">
    <div class="hero-ambient-glow hero-ambient-glow--1"></div>
    <div class="hero-ambient-glow hero-ambient-glow--2"></div>
    <div class="container position-relative z-2">
        <div class="row g-5 align-items-center">
            <div class="col-lg-5">
                <div class="position-relative">
                    <img loading="lazy" decoding="async" src="{{ asset('assets/avatar-07.jpg') }}" class="img-fluid rounded-5 shadow-lg border border-white border-opacity-10" alt="XIVIG Engineering Leadership">
                    <div class="glass-card p-4 position-absolute bottom-0 end-0 m-3 shadow-lg d-none d-md-block border-primary border-opacity-20" style="width: 220px;">
                        <div class="h4 fw-black mb-1 text-primary">Since 2018</div>
                        <p class="text-muted extra-small fw-bold text-uppercase tracking-widest mb-0">Architectural Leadership</p>
                    </div>
                </div>
            </div>
            <div class="col-lg-7">
                <div class="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 mb-3">
                    <span class="badge bg-primary rounded-pill px-2 py-0.5 extra-small fw-bold">ABOUT XIVIG</span>
                    <span class="text-primary small fw-bold">Our Engineering Heritage</span>
                </div>
                <h1 class="display-4 fw-black text-dark mb-3 lh-sm">
                    Engineered for Velocity. <span class="text-gradient">Designed for Scale.</span>
                </h1>
                <p class="text-secondary fs-5 mb-4" style="line-height: 1.8;">
                    {{ !empty($page->seo->meta_description) ? $page->seo->meta_description : 'It started with one clear vision: to free product teams from bloated, fragile frontend stacks. We believe modern web applications should feel native, load instantaneously, and maintain structural clarity across every viewport.' }}
                </p>
                <div class="row g-4">
                    <div class="col-sm-6">
                        <div class="d-flex gap-3">
                            <div class="icon-shape bg-primary bg-opacity-10 text-primary rounded-4 p-3 h-100">
                                <i class="bi bi-phone-fill fs-4" aria-hidden="true"></i>
                            </div>
                            <div>
                                <h2 class="h5 fw-bold text-dark mb-1">Mobile First</h2>
                                <p class="small text-muted mb-0">Responsive fluid breakpoints verified from 320px handhelds to 1440px+ displays.</p>
                            </div>
                        </div>
                    </div>
                    <div class="col-sm-6">
                        <div class="d-flex gap-3">
                            <div class="icon-shape bg-primary bg-opacity-10 text-primary rounded-4 p-3 h-100">
                                <i class="bi bi-code-square fs-4" aria-hidden="true"></i>
                            </div>
                            <div>
                                <h2 class="h5 fw-bold text-dark mb-1">Zero Overhead</h2>
                                <p class="small text-muted mb-0">Modular ES2022 controllers and DOM-first hydration without heavy runtime lock-in.</p>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="hero-metrics" role="region" aria-label="Platform scale highlights">
                    <div class="hero-metrics__item">
                        <div class="hero-metrics__head">
                            <span class="hero-metrics__icon hero-metrics__icon--primary" aria-hidden="true"><i class="bi bi-window-stack"></i></span>
                            <div class="hero-metrics__value">8<span class="hero-metrics__accent">+</span></div>
                        </div>
                        <div class="hero-metrics__copy">
                            <p class="hero-metrics__label">Core Modules</p>
                            <p class="hero-metrics__sub">Admin &amp; Brand Pages</p>
                        </div>
                    </div>
                    <div class="hero-metrics__item">
                        <div class="hero-metrics__head">
                            <span class="hero-metrics__icon hero-metrics__icon--cyan" aria-hidden="true"><i class="bi bi-layers"></i></span>
                            <div class="hero-metrics__value">100<span class="hero-metrics__accent">%</span></div>
                        </div>
                        <div class="hero-metrics__copy">
                            <p class="hero-metrics__label">Laravel Native</p>
                            <p class="hero-metrics__sub">Modular CMS Architecture</p>
                        </div>
                    </div>
                    <div class="hero-metrics__item">
                        <div class="hero-metrics__head">
                            <span class="hero-metrics__icon hero-metrics__icon--emerald" aria-hidden="true"><i class="bi bi-shield-check"></i></span>
                            <div class="hero-metrics__value">AA</div>
                        </div>
                        <div class="hero-metrics__copy">
                            <p class="hero-metrics__label">WCAG 2.2 Target</p>
                            <p class="hero-metrics__sub">Verified Contrast</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</header>

<section class="py-100 section-theme-light border-top border-bottom border-secondary border-opacity-10">
    <div class="container">
        <div class="text-center mb-4">
            <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-2 small fw-bold text-uppercase tracking-widest mb-3">Engineering Principles</span>
            <h2 class="display-5 fw-black text-dark mb-2">How We Build Software</h2>
            <p class="text-secondary mx-auto mb-0" style="max-width: 620px;">Four non-negotiable standards guide every release of the XIVIG platform.</p>
        </div>
        <div class="row g-4">
            <div class="col-md-6 col-lg-3">
                <div class="glass-card p-4 h-100 shadow-sm hover-up">
                    <div class="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-1 mb-3 fw-bold">01 &middot; CLARITY</div>
                    <h3 class="h5 fw-bold text-dark mb-2">Token-Driven Craft</h3>
                    <p class="small text-secondary mb-0">Every surface, contrast pair, and radius is anchored to semantic design tokens rather than ad-hoc overrides.</p>
                </div>
            </div>
            <div class="col-md-6 col-lg-3">
                <div class="glass-card p-4 h-100 shadow-sm hover-up">
                    <div class="badge bg-success bg-opacity-10 text-success rounded-pill px-3 py-1 mb-3 fw-bold">02 &middot; ACCESSIBILITY</div>
                    <h3 class="h5 fw-bold text-dark mb-2">WCAG 2.2 AA First</h3>
                    <p class="small text-secondary mb-0">Keyboard navigation, focus restoration, landmark semantics, and reduced-motion support are tested automatically.</p>
                </div>
            </div>
            <div class="col-md-6 col-lg-3">
                <div class="glass-card p-4 h-100 shadow-sm hover-up">
                    <div class="badge bg-info bg-opacity-10 text-info rounded-pill px-3 py-1 mb-3 fw-bold">03 &middot; DETERMINISM</div>
                    <h3 class="h5 fw-bold text-dark mb-2">Reproducible Builds</h3>
                    <p class="small text-secondary mb-0">SHA-256 verified outputs across consecutive builds ensure what you audit is byte-for-byte what you deploy.</p>
                </div>
            </div>
            <div class="col-md-6 col-lg-3">
                <div class="glass-card p-4 h-100 shadow-sm hover-up">
                    <div class="badge bg-warning bg-opacity-10 text-warning rounded-pill px-3 py-1 mb-3 fw-bold">04 &middot; PORTABILITY</div>
                    <h3 class="h5 fw-bold text-dark mb-2">Deploy Anywhere</h3>
                    <p class="small text-secondary mb-0">Engineered for modular Laravel deployments, Vite assets, SQLite/SQL clusters, and hardened production servers.</p>
                </div>
            </div>
        </div>
    </div>
</section>

<section class="py-100">
    <div class="container">
        <div class="text-center mb-4">
            <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-2 small fw-bold text-uppercase tracking-widest mb-3">Team &amp; Craft</span>
            <h2 class="display-5 fw-black text-dark mb-2">Architectural Leadership</h2>
            <p class="text-secondary mx-auto mb-0" style="max-width: 600px;">Representative leadership roster showcasing the disciplines behind XIVIG.</p>
        </div>

        <div class="row g-4">
            <div class="col-lg-4 col-md-6">
                <div class="glass-card p-4 h-100 text-center">
                    <img loading="lazy" decoding="async" src="{{ asset('assets/avatar-01.jpg') }}" class="rounded-circle mb-3 border border-3 border-primary border-opacity-20 shadow-sm object-fit-cover" width="84" height="84" alt="Robert Wilson">
                    <h3 class="h5 fw-black text-dark mb-1">Robert Wilson</h3>
                    <p class="small text-primary fw-bold mb-2">Principal Systems Architect</p>
                    <p class="small text-secondary mb-0">Leads build reproducibility, bundle splitting, and zero-flash shell hydration across all XIVIG outputs.</p>
                </div>
            </div>
            <div class="col-lg-4 col-md-6">
                <div class="glass-card p-4 h-100 text-center">
                    <img loading="lazy" decoding="async" src="{{ asset('assets/avatar-02.jpg') }}" class="rounded-circle mb-3 border border-3 border-primary border-opacity-20 shadow-sm object-fit-cover" width="84" height="84" alt="Sarah Chen">
                    <h3 class="h5 fw-black text-dark mb-1">Sarah Chen</h3>
                    <p class="small text-primary fw-bold mb-2">Head of Product Design</p>
                    <p class="small text-secondary mb-0">Directs the Porcelain &amp; Obsidian visual systems, typography scales, and WCAG 2.2 AA component tokens.</p>
                </div>
            </div>
            <div class="col-lg-4 col-md-6 mx-auto">
                <div class="glass-card p-4 h-100 text-center">
                    <img loading="lazy" decoding="async" src="{{ asset('assets/avatar-03.jpg') }}" class="rounded-circle mb-3 border border-3 border-primary border-opacity-20 shadow-sm object-fit-cover" width="84" height="84" alt="James Peterson">
                    <h3 class="h5 fw-black text-dark mb-1">James Peterson</h3>
                    <p class="small text-primary fw-bold mb-2">Senior Platform Engineer</p>
                    <p class="small text-secondary mb-0">Maintains Playwright quality gates, modular admin slicing, and enterprise Laravel Blade publishing pipelines.</p>
                </div>
            </div>
        </div>

        @if(!empty($page->content_json) && is_array($page->content_json))
            @php
                $hasCustomEditorialBlocks = collect($page->content_json)->contains(function ($b) {
                    $text = trim((string) ($b['text'] ?? ''));
                    return ($b['type'] ?? '') === 'paragraph'
                        && !str_contains($text, 'We build production-ready CMS configurations utilizing native Laravel structures');
                });
            @endphp
            @if($hasCustomEditorialBlocks)
                <div class="glass-card p-4 p-md-5 mt-5 shadow-sm">
                    @foreach($page->content_json as $block)
                        @if(($block['type'] ?? '') === 'heading')
                            <h3 class="h4 fw-black text-dark mb-3">{{ $block['text'] ?? '' }}</h3>
                        @elseif(($block['type'] ?? '') === 'paragraph')
                            <div class="text-secondary mb-3" style="line-height: 1.8;">
                                {!! \App\Support\HtmlSanitizer::sanitize($block['text'] ?? '', 'prose') !!}
                            </div>
                        @endif
                    @endforeach
                </div>
            @endif
        @endif

        <div class="glass-card shadow-2xl border-0 cta-gradient-bg cta-banner-compact position-relative overflow-hidden mt-4">
            <div class="row align-items-center g-3 g-lg-4">
                <div class="col-lg-7 text-center text-lg-start">
                    <div class="d-flex flex-column flex-sm-row align-items-center align-items-lg-center gap-3">
                        <div class="icon-box bg-primary bg-opacity-10 d-inline-flex align-items-center justify-content-center rounded-circle shadow-sm flex-shrink-0" style="width: 52px; height: 52px;">
                            <i class="bi bi-compass-fill fs-4 text-primary" aria-hidden="true"></i>
                        </div>
                        <div>
                            <h2 class="h3 fw-black text-dark mb-1">Ready to Build on <span class="text-gradient">XIVIG Architecture?</span></h2>
                            <p class="text-secondary small mb-0" style="max-width: 520px; line-height: 1.55;">Connect with our engineering team or launch the interactive admin workspace directly in your browser.</p>
                        </div>
                    </div>
                </div>
                <div class="col-lg-5 d-flex justify-content-center justify-content-lg-end">
                    <div class="xv-btn-fit-row">
                        <a href="{{ url('/contact-us') }}" class="btn btn-primary rounded-pill px-4 py-2.5 fw-bold shadow-primary">
                            Connect with the Team <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i>
                        </a>
                        <a href="{{ auth()->check() ? route('admin.dashboard') : route('login') }}" class="btn btn-outline-primary rounded-pill px-4 py-2.5 fw-bold">
                            {{ auth()->check() ? 'Open Dashboard' : 'Launch Portal' }}
                        </a>
                    </div>
                </div>
            </div>
        </div>
    </div>
</section>
