@extends('layouts.frontend')

@section('meta')
    <title>XIVIG Standalone Dashboards Showcase &mdash; 7 Portable Enterprise Apps</title>
    <meta name="description" content="Explore all 7 XIVIG standalone dashboard packages: General, E-Commerce, Blog CMS, Course LMS, Projects, Pipeline &amp; Deployments, and Analytics.">
@endsection

@section('styles')
<style>
    .standalone-launcher-hero {
        background: var(--glass-card-bg, #ffffff);
        border: 1px solid var(--glass-card-border, rgba(15, 23, 42, 0.09));
        border-radius: 1.25rem;
        padding: 2rem;
    }
    .standalone-kpi-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(135px, 1fr));
        gap: 0.75rem;
    }
    .standalone-kpi-tile {
        padding: 0.85rem 1rem;
        border-radius: 0.85rem;
        background: rgba(148, 163, 184, 0.08);
        border: 1px solid rgba(148, 163, 184, 0.16);
    }
    .standalone-module-card {
        position: relative;
        display: flex;
        flex-direction: column;
        border-radius: 1.15rem;
        overflow: hidden;
        transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
    }
    .standalone-module-card:hover {
        transform: translateY(-3px);
        border-color: var(--module-accent, var(--xv-brand, #4059e8)) !important;
        box-shadow: 0 18px 36px -14px rgba(15, 23, 42, 0.18);
    }
    .standalone-module-card[hidden] {
        display: none !important;
    }
    .standalone-module-accent {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 4px;
        background: var(--module-accent, var(--xv-brand, #4059e8));
    }
    .standalone-module-num {
        width: 40px;
        height: 40px;
        border-radius: 0.75rem;
        background: color-mix(in srgb, var(--module-accent, #4059E8) 14%, transparent);
        color: var(--module-accent, var(--xv-brand, #4059e8));
        font-family: var(--xv-font-mono, monospace);
        font-weight: 800;
        font-size: 0.85rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
    }
    .standalone-routes-box {
        margin-top: auto;
        padding: 0.85rem;
        border-radius: 0.85rem;
        background: rgba(148, 163, 184, 0.08);
        border: 1px solid rgba(148, 163, 184, 0.16);
    }
    .standalone-route-chip {
        display: inline-flex;
        align-items: center;
        padding: 0.3rem 0.65rem;
        border-radius: 0.5rem;
        background: var(--landing-bg, #ffffff);
        border: 1px solid rgba(148, 163, 184, 0.24);
        color: var(--text-main, #0f172a);
        text-decoration: none !important;
        font-size: 0.76rem;
        font-weight: 600;
        transition: border-color 0.15s ease, color 0.15s ease;
    }
    .standalone-route-chip:hover {
        border-color: var(--module-accent, var(--xv-brand, #4059e8));
        color: var(--module-accent, var(--xv-brand, #4059e8));
    }
    .standalone-filter-pill {
        min-height: 36px;
        padding: 0.4rem 0.95rem;
        border-radius: 999px;
        border: 1px solid rgba(148, 163, 184, 0.28);
        background: var(--glass-card-bg, #ffffff);
        color: var(--text-muted, #475569);
        font-size: 0.82rem;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.16s ease;
    }
    .standalone-filter-pill.active,
    .standalone-filter-pill:hover {
        background: var(--xv-brand, #4059e8);
        border-color: var(--xv-brand, #4059e8);
        color: #ffffff;
    }
    .standalone-search-box {
        position: relative;
        min-width: 240px;
        max-width: 340px;
        width: 100%;
    }
    .standalone-search-box .form-control {
        padding-left: 2.3rem;
        padding-right: 2.2rem;
    }
    .standalone-search-icon {
        position: absolute;
        left: 0.85rem;
        top: 50%;
        transform: translateY(-50%);
        color: #64748b;
        pointer-events: none;
    }
    .standalone-search-kbd {
        position: absolute;
        right: 0.75rem;
        top: 50%;
        transform: translateY(-50%);
        font-family: var(--xv-font-mono, monospace);
        font-size: 0.7rem;
        color: #64748b;
        border: 1px solid rgba(148, 163, 184, 0.35);
        border-radius: 4px;
        padding: 1px 5px;
        pointer-events: none;
    }
    [data-bs-theme="dark"] .standalone-route-chip {
        background: rgba(15, 23, 42, 0.75);
        color: #e2e8f0;
        border-color: rgba(148, 163, 184, 0.22);
    }
</style>
@endsection

@section('content')
<main id="main-content" tabindex="-1">
    <section class="py-100 pb-5">
        <div class="container">
            <div class="standalone-launcher-hero glass-card shadow-sm mb-4">
                <div class="row align-items-center g-4">
                    <div class="col-lg-7">
                        <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1.5 extra-small fw-bold text-uppercase tracking-wider mb-3">
                            {{ $totalModules }} PORTABLE APPLICATIONS &bull; v{{ $version }}
                        </span>
                        <h1 class="display-5 fw-black text-dark mb-2">XIVIG Standalone Dashboards</h1>
                        <p class="text-secondary mb-0" style="max-width: 620px;">
                            Self-contained enterprise dashboard applications sliced cleanly from <code>dist/standalone-dashboards/</code> with isolated storage namespaces, scoped sidebars, classic fallbacks, PWA manifests, and live key entry routes.
                        </p>
                    </div>
                    <div class="col-lg-5">
                        <div class="standalone-kpi-grid">
                            <div class="standalone-kpi-tile">
                                <span class="d-block fs-4 fw-black text-dark">{{ $totalModules }}</span>
                                <span class="extra-small fw-semibold text-secondary">Standalone Modules</span>
                            </div>
                            <div class="standalone-kpi-tile">
                                <span class="d-block fs-4 fw-black text-dark">{{ number_format($totalCompiledViews) }}</span>
                                <span class="extra-small fw-semibold text-secondary">Compiled Views</span>
                            </div>
                            <div class="standalone-kpi-tile">
                                <span class="d-block fs-5 fw-black text-dark">HTTP + Static</span>
                                <span class="extra-small fw-semibold text-secondary">Dual Runtime</span>
                            </div>
                            <div class="standalone-kpi-tile">
                                <span class="d-block fs-5 fw-black text-success">0 Broken</span>
                                <span class="extra-small fw-semibold text-secondary">Link Gate Verified</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
                <div class="d-flex flex-wrap gap-2" role="group" aria-label="Filter dashboards by category">
                    <button type="button" class="standalone-filter-pill active" data-cat="all" aria-pressed="true">All ({{ count($modules) }})</button>
                    <button type="button" class="standalone-filter-pill" data-cat="ops" aria-pressed="false">Operations &amp; Projects</button>
                    <button type="button" class="standalone-filter-pill" data-cat="commerce" aria-pressed="false">Commerce, Blog &amp; LMS</button>
                    <button type="button" class="standalone-filter-pill" data-cat="engineering" aria-pressed="false">Pipeline &amp; Analytics</button>
                </div>

                <div class="d-flex flex-wrap align-items-center gap-3 ms-auto">
                    <div class="standalone-search-box">
                        <i class="bi bi-search standalone-search-icon" aria-hidden="true"></i>
                        <input type="search" id="launcherSearch" class="form-control form-control-sm rounded-pill" placeholder="Filter 7 standalone modules..." aria-label="Filter standalone modules">
                        <span class="standalone-search-kbd" aria-hidden="true">/</span>
                    </div>
                    <span class="extra-small fw-semibold text-secondary text-nowrap" id="launcherVisibleCount">Showing {{ count($modules) }} of {{ count($modules) }} modules</span>
                </div>
            </div>

            <div class="row g-4" id="launcherGrid" aria-label="Standalone Dashboard Packages">
                @foreach($modules as $mod)
                    @php
                        $folder = $mod['folder'];
                        $searchBlob = strtolower($mod['name'] . ' ' . $mod['brandTitle'] . ' ' . $mod['tagline'] . ' ' . $folder);
                    @endphp
                    <div class="col-md-6 col-xl-4 standalone-module-col" data-category="{{ $mod['category'] }}" data-search="{{ $searchBlob }}">
                        <article class="standalone-module-card glass-card p-4 h-100 shadow-sm" style="--module-accent: {{ $mod['accent'] ?? '#4059E8' }};">
                            <div class="standalone-module-accent" aria-hidden="true"></div>

                            <div class="d-flex align-items-start justify-content-between gap-3 mb-3 pt-1">
                                <div class="d-flex align-items-center gap-3 min-width-0">
                                    <span class="standalone-module-num">{{ $mod['number'] }}</span>
                                    <div class="min-width-0">
                                        <span class="d-block extra-small font-monospace text-secondary fw-semibold">{{ $mod['brandTitle'] }}</span>
                                        <h2 class="h5 fw-black text-dark mb-0 text-truncate">{{ $mod['name'] }}</h2>
                                    </div>
                                </div>
                                <span class="badge rounded-pill bg-secondary bg-opacity-10 text-dark border border-secondary border-opacity-15 px-2.5 py-1 extra-small font-monospace flex-shrink-0">
                                    {{ (int) ($mod['pagesCount'] ?? 0) }} views
                                </span>
                            </div>

                            <p class="small text-secondary mb-3">{{ $mod['tagline'] }}</p>

                            <div class="standalone-routes-box mb-3" aria-label="Quick entry routes for {{ $mod['name'] }}">
                                <span class="d-block extra-small font-monospace text-uppercase text-muted fw-bold mb-2">Key Entry Points</span>
                                <div class="d-flex flex-wrap gap-1.5">
                                    @foreach($mod['quickLinks'] ?? [] as $ql)
                                        <a class="standalone-route-chip"
                                           href="{{ url('/standalone-dashboards/' . $folder . '/' . ltrim($ql['path'], '/')) }}"
                                           target="_blank"
                                           rel="noopener noreferrer">
                                            {{ $ql['label'] }}
                                        </a>
                                    @endforeach
                                </div>
                            </div>

                            <div class="d-flex align-items-center justify-content-between gap-2 pt-3 border-top border-secondary border-opacity-15">
                                <div class="d-inline-flex align-items-center gap-2 extra-small font-monospace text-secondary text-truncate">
                                    <span class="rounded-circle bg-success flex-shrink-0" style="width: 8px; height: 8px;" aria-hidden="true"></span>
                                    <code class="text-truncate">./{{ $folder }}/</code>
                                </div>
                                <a class="btn btn-sm btn-primary rounded-pill px-3 fw-bold d-inline-flex align-items-center gap-1.5 flex-shrink-0"
                                   href="{{ $mod['launchUrl'] }}"
                                   target="_blank"
                                   rel="noopener noreferrer">
                                    <span>Launch App</span>
                                    <i class="bi bi-arrow-right" aria-hidden="true"></i>
                                </a>
                            </div>
                        </article>
                    </div>
                @endforeach
            </div>

            <div class="row g-3 mt-4">
                <div class="col-md-4">
                    <div class="glass-card p-3 p-md-4 h-100">
                        <h3 class="h6 fw-bold text-dark mb-1">Isolated Storage Scopes</h3>
                        <p class="small text-secondary mb-0">Each app injects a unique <code>XIVIG_APP_ID</code> so favorites, recent history, and custom sidebars stay separate.</p>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="glass-card p-3 p-md-4 h-100">
                        <h3 class="h6 fw-bold text-dark mb-1">Self-Contained Packages</h3>
                        <p class="small text-secondary mb-0">Every folder ships its own assets, JSON datasets, icon sprites, and responsive layout shell under <code>/standalone-dashboards/</code>.</p>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="glass-card p-3 p-md-4 h-100">
                        <h3 class="h6 fw-bold text-dark mb-1">Common UI &amp; Form Suite Included</h3>
                        <p class="small text-secondary mb-0">All 7 applications include the 25-component Design System, Component Playground, Form Builder, and Error/Auth views.</p>
                    </div>
                </div>
            </div>
        </div>
    </section>
</main>
@endsection

@section('scripts')
<script>
    (function () {
        const searchInput = document.getElementById('launcherSearch');
        const countEl = document.getElementById('launcherVisibleCount');
        const cards = Array.from(document.querySelectorAll('.standalone-module-col'));
        const pills = Array.from(document.querySelectorAll('.standalone-filter-pill'));
        let activeCat = 'all';

        function applyFilters() {
            const q = (searchInput && searchInput.value || '').trim().toLowerCase();
            let shown = 0;

            cards.forEach(function (card) {
                const catOk = activeCat === 'all' || card.getAttribute('data-category') === activeCat;
                const qOk = !q || (card.getAttribute('data-search') || '').indexOf(q) !== -1;
                const visible = catOk && qOk;
                card.style.display = visible ? '' : 'none';
                if (visible) shown += 1;
            });

            if (countEl) {
                countEl.textContent = 'Showing ' + shown + ' of ' + cards.length + ' modules';
            }
        }

        pills.forEach(function (pill) {
            pill.addEventListener('click', function () {
                activeCat = pill.getAttribute('data-cat') || 'all';
                pills.forEach(function (p) {
                    const on = p === pill;
                    p.classList.toggle('active', on);
                    p.setAttribute('aria-pressed', on ? 'true' : 'false');
                });
                applyFilters();
            });
        });

        if (searchInput) {
            searchInput.addEventListener('input', applyFilters);
        }

        document.addEventListener('keydown', function (e) {
            if (e.key === '/' && document.activeElement !== searchInput && !/input|textarea/i.test((document.activeElement || {}).tagName || '')) {
                e.preventDefault();
                if (searchInput) searchInput.focus();
            }
        });
    })();
</script>
@endsection
