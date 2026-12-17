@extends('layouts.admin')

@section('title', 'SEO Settings & Indexing')

@section('styles')
<style>
    .seo-pill-input {
        background-color: var(--bg-subtle, #f8fafc);
        border: 1px solid rgba(148, 163, 184, 0.28);
        padding: 0.68rem 1.1rem;
        font-size: 0.9rem;
        color: var(--text-main, #0f172a);
        transition: border-color 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease;
    }
    .seo-pill-input:focus {
        background-color: var(--card-bg, #ffffff);
        border-color: var(--xv-brand, #4059E8);
        box-shadow: 0 0 0 3px rgba(var(--xv-brand-rgb, 64, 89, 232), 0.14);
    }
    [data-bs-theme="dark"] .seo-pill-input {
        background-color: rgba(15, 23, 42, 0.55);
        border-color: rgba(148, 163, 184, 0.22);
        color: #f8fafc;
    }
    .seo-serp-preview {
        background: var(--bg-subtle, #f8fafc);
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 1rem;
        padding: 1.1rem 1.25rem;
    }
    .seo-serp-url {
        font-size: 0.78rem;
        color: #16a34a;
    }
    .seo-serp-title {
        font-size: 1.05rem;
        font-weight: 700;
        color: #1a0dab;
        line-height: 1.3;
    }
    [data-bs-theme="dark"] .seo-serp-title {
        color: #8ab4f8;
    }
    .seo-feed-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.8rem 0;
        border-bottom: 1px solid rgba(148, 163, 184, 0.16);
    }
    .seo-feed-row:last-child {
        border-bottom: 0;
        padding-bottom: 0;
    }
</style>
@endsection

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><span>Marketing</span></li>
                        <li class="breadcrumb-item active" aria-current="page">SEO Manager</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">SEO Settings &amp; Indexing</h1>
                    <span class="badge bg-success-subtle text-success rounded-pill px-2.5 py-1 extra-small fw-bold">Live Meta &amp; Crawler Sync</span>
                </div>
                <p class="page-header__subtitle mb-0">Configure global meta tags, search engine verification tokens, robots.txt rules, sitemaps, and redirects.</p>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2 flex-wrap">
                <a href="{{ route('sitemap.index') }}" target="_blank" class="btn btn-outline-secondary btn-sm rounded-pill px-3 py-2 fw-semibold extra-small">
                    <i class="bi bi-diagram-3 me-1" aria-hidden="true"></i>Sitemap XML
                </a>
                <a href="{{ route('admin.seo.redirects.index') }}" class="btn btn-primary btn-sm rounded-pill px-3.5 py-2 fw-bold shadow-sm extra-small">
                    <i class="bi bi-shuffle me-1" aria-hidden="true"></i>Redirects Manager
                    @if(($seoStats['redirects_count'] ?? 0) > 0)
                        <span class="badge bg-white text-primary rounded-pill ms-1">{{ $seoStats['redirects_count'] }}</span>
                    @endif
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
@if ($errors->any())
    <div class="alert alert-danger alert-dismissible fade show border-0 shadow-sm rounded-4 mb-4" role="alert">
        <div class="fw-bold mb-1"><i class="bi bi-exclamation-circle-fill me-2"></i>Please check your SEO settings:</div>
        <ul class="mb-0 ps-3 small">
            @foreach ($errors->all() as $error)
                <li>{{ $error }}</li>
            @endforeach
        </ul>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
@endif

<div class="row g-4 align-items-start pb-4">
    <!-- Left Column: Elite SEO Settings Form -->
    <div class="col-12 col-lg-8">
        <div class="card card-box border-0 shadow-sm rounded-4 p-4 p-md-5">
            <form action="{{ route('admin.seo.settings.save') }}" method="POST" id="seoSettingsForm">
                @csrf

                <!-- Section 1: Default Meta Tags -->
                <div class="mb-4">
                    <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
                        <h2 class="h5 fw-black text-main mb-0">Default Meta Tags</h2>
                        <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 extra-small fw-semibold">Global Fallback</span>
                    </div>

                    <div class="mb-3">
                        <div class="d-flex align-items-center justify-content-between ms-1 mb-1">
                            <label for="seo_meta_title" class="form-label extra-small fw-bold text-uppercase text-muted mb-0">Default Meta Title</label>
                            <span class="extra-small text-muted font-monospace" id="seoTitleCount">0 / 60 recommended</span>
                        </div>
                        <input
                            type="text"
                            id="seo_meta_title"
                            name="seo_meta_title"
                            class="form-control rounded-pill seo-pill-input"
                            value="{{ old('seo_meta_title', $seoSettings['seo_meta_title']) }}"
                            maxlength="160"
                            required
                            placeholder="XivigApp - Architect OS"
                        >
                        <div class="form-text ms-2 extra-small">Used if a specific page doesn't specify its own title.</div>
                    </div>

                    <div class="mb-3">
                        <div class="d-flex align-items-center justify-content-between ms-1 mb-1">
                            <label for="seo_meta_description" class="form-label extra-small fw-bold text-uppercase text-muted mb-0">Default Meta Description</label>
                            <span class="extra-small text-muted font-monospace" id="seoDescCount">0 / 160 recommended</span>
                        </div>
                        <textarea
                            id="seo_meta_description"
                            name="seo_meta_description"
                            class="form-control rounded-4 seo-pill-input"
                            rows="3"
                            maxlength="500"
                            placeholder="The most advanced Laravel Admin Dashboard."
                        >{{ old('seo_meta_description', $seoSettings['seo_meta_description']) }}</textarea>
                    </div>

                    <div>
                        <label for="seo_meta_keywords" class="form-label extra-small fw-bold text-uppercase text-muted ms-1">Default Meta Keywords</label>
                        <input
                            type="text"
                            id="seo_meta_keywords"
                            name="seo_meta_keywords"
                            class="form-control rounded-pill seo-pill-input"
                            value="{{ old('seo_meta_keywords', $seoSettings['seo_meta_keywords']) }}"
                            maxlength="500"
                            placeholder="laravel, admin, dashboard, xivig"
                        >
                    </div>
                </div>

                <hr class="border-secondary border-opacity-15 my-4">

                <!-- Section 2: Site Verification -->
                <div class="mb-4">
                    <h2 class="h5 fw-black text-main mb-3">Site Verification</h2>

                    <div class="mb-3">
                        <label for="google_site_verification" class="form-label extra-small fw-bold text-uppercase text-muted ms-1">Google Site Verification</label>
                        <input
                            type="text"
                            id="google_site_verification"
                            name="google_site_verification"
                            class="form-control rounded-pill seo-pill-input font-monospace"
                            value="{{ old('google_site_verification', $seoSettings['google_site_verification']) }}"
                            maxlength="180"
                            placeholder="e.g. string-from-google"
                        >
                    </div>

                    <div>
                        <label for="bing_site_verification" class="form-label extra-small fw-bold text-uppercase text-muted ms-1">Bing Site Verification</label>
                        <input
                            type="text"
                            id="bing_site_verification"
                            name="bing_site_verification"
                            class="form-control rounded-pill seo-pill-input font-monospace"
                            value="{{ old('bing_site_verification', $seoSettings['bing_site_verification']) }}"
                            maxlength="180"
                            placeholder="e.g. string-from-bing"
                        >
                    </div>
                </div>

                <hr class="border-secondary border-opacity-15 my-4">

                <!-- Section 3: Advanced (robots.txt) -->
                <div class="mb-4">
                    <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
                        <h2 class="h5 fw-black text-main mb-0">Advanced</h2>
                        <button type="button" id="resetRobotsBtn" class="btn btn-link btn-sm p-0 text-decoration-none extra-small fw-semibold">
                            <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i>Reset default rules
                        </button>
                    </div>

                    <div>
                        <label for="seo_robots_txt" class="form-label extra-small fw-bold text-uppercase text-muted ms-1">Robots.txt Content</label>
                        <textarea
                            id="seo_robots_txt"
                            name="seo_robots_txt"
                            class="form-control rounded-4 seo-pill-input font-monospace small"
                            rows="4"
                            maxlength="5000"
                            placeholder="User-agent: *&#10;Disallow: /admin&#10;Allow: /"
                        >{{ old('seo_robots_txt', $seoSettings['seo_robots_txt']) }}</textarea>
                        <div class="form-text ms-2 extra-small">Served live at <a href="{{ route('robots.txt') }}" target="_blank" class="text-decoration-none">/robots.txt</a>.</div>
                    </div>
                </div>

                <div class="d-flex justify-content-end pt-2">
                    <button type="submit" id="saveSeoSettingsBtn" class="btn btn-primary rounded-pill px-4 py-2 fw-bold shadow-sm">
                        Save Settings
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Right Column: Live SERP Preview, Indexing Feeds & Redirects -->
    <div class="col-12 col-lg-4">
        <div class="card card-box border-0 shadow-sm rounded-4 p-4 mb-4">
            <div class="d-flex align-items-center gap-2 mb-3">
                <i class="bi bi-google text-primary" aria-hidden="true"></i>
                <h3 class="h6 fw-black text-main mb-0">Search Snippet Preview</h3>
            </div>
            <div class="seo-serp-preview">
                <div class="seo-serp-url text-truncate mb-1">{{ url('/') }}</div>
                <div class="seo-serp-title mb-1" id="seoSerpPreviewTitle">{{ $seoSettings['seo_meta_title'] }}</div>
                <div class="small text-muted text-wrap" id="seoSerpPreviewDesc">{{ $seoSettings['seo_meta_description'] }}</div>
            </div>
        </div>

        <div class="card card-box border-0 shadow-sm rounded-4 p-4 mb-4">
            <div class="d-flex align-items-center gap-2 mb-2">
                <i class="bi bi-file-earmark-code text-primary" aria-hidden="true"></i>
                <h3 class="h6 fw-black text-main mb-0">Indexing Feeds</h3>
            </div>
            <p class="extra-small text-muted mb-2">Crawler endpoints generated automatically from published content:</p>

            <div class="seo-feed-row">
                <div class="min-width-0">
                    <div class="fw-bold small text-main">XML Sitemap</div>
                    <div class="extra-small text-muted">{{ ($seoStats['published_posts'] ?? 0) }} posts &bull; {{ ($seoStats['published_pages'] ?? 0) }} pages</div>
                </div>
                <a href="{{ route('sitemap.index') }}" target="_blank" class="btn btn-sm btn-outline-secondary rounded-pill px-3">
                    Open <i class="bi bi-box-arrow-up-right ms-1" aria-hidden="true"></i>
                </a>
            </div>
            <div class="seo-feed-row">
                <div class="min-width-0">
                    <div class="fw-bold small text-main">RSS 2.0 Feed</div>
                    <div class="extra-small text-muted">Latest published articles feed</div>
                </div>
                <a href="{{ route('rss.feed') }}" target="_blank" class="btn btn-sm btn-outline-secondary rounded-pill px-3">
                    Open <i class="bi bi-box-arrow-up-right ms-1" aria-hidden="true"></i>
                </a>
            </div>
            <div class="seo-feed-row">
                <div class="min-width-0">
                    <div class="fw-bold small text-main">Robots.txt</div>
                    <div class="extra-small text-muted">Search crawler directives</div>
                </div>
                <a href="{{ route('robots.txt') }}" target="_blank" class="btn btn-sm btn-outline-secondary rounded-pill px-3">
                    Open <i class="bi bi-box-arrow-up-right ms-1" aria-hidden="true"></i>
                </a>
            </div>
        </div>

        <div class="card card-box border-0 shadow-sm rounded-4 p-4 mb-4">
            <div class="d-flex align-items-center justify-content-between mb-2">
                <div class="d-flex align-items-center gap-2">
                    <i class="bi bi-shuffle text-danger" aria-hidden="true"></i>
                    <h3 class="h6 fw-black text-main mb-0">Redirects Mapping</h3>
                </div>
                <span class="badge bg-secondary-subtle text-main rounded-pill">{{ $seoStats['redirects_count'] ?? 0 }} rules</span>
            </div>
            <p class="extra-small text-muted mb-3">Manage 301 and 302 redirections to preserve organic search rankings and fix broken 404 paths.</p>
            <a href="{{ route('admin.seo.redirects.index') }}" class="btn btn-outline-primary btn-sm w-100 rounded-pill py-2 fw-bold">
                <i class="bi bi-gear me-1" aria-hidden="true"></i>Open Redirects Manager
            </a>
        </div>

        <div class="card card-box border-0 shadow-sm rounded-4 p-4">
            <div class="d-flex align-items-center justify-content-between mb-2">
                <div class="d-flex align-items-center gap-2">
                    <i class="bi bi-shield-check text-success" aria-hidden="true"></i>
                    <h3 class="h6 fw-black text-main mb-0">Site Link Diagnostics</h3>
                </div>
            </div>
            <p class="extra-small text-muted mb-3">Scan published posts &amp; pages for broken internal article links or chained redirect loops.</p>
            <button type="button" id="runSeoDiagnosticsBtn" class="btn btn-primary btn-sm w-100 rounded-pill py-2 fw-bold">
                <i class="bi bi-search me-1" aria-hidden="true"></i>Run Diagnostic Scan
            </button>
            <div id="seoDiagnosticsResult" class="mt-3 d-none"></div>
        </div>
    </div>
</div>
@endsection

@section('scripts')
<script>
    (function () {
        var titleInput = document.getElementById('seo_meta_title');
        var descInput = document.getElementById('seo_meta_description');
        var titleCount = document.getElementById('seoTitleCount');
        var descCount = document.getElementById('seoDescCount');
        var serpTitle = document.getElementById('seoSerpPreviewTitle');
        var serpDesc = document.getElementById('seoSerpPreviewDesc');
        var robotsInput = document.getElementById('seo_robots_txt');
        var resetRobotsBtn = document.getElementById('resetRobotsBtn');
        var defaultRobots = @json($defaultRobots);

        function syncPreview() {
            if (titleInput && serpTitle && titleCount) {
                var tVal = titleInput.value.trim();
                titleCount.textContent = titleInput.value.length + ' / 60 recommended';
                serpTitle.textContent = tVal || 'XivigApp - Architect OS';
            }
            if (descInput && serpDesc && descCount) {
                var dVal = descInput.value.trim();
                descCount.textContent = descInput.value.length + ' / 160 recommended';
                serpDesc.textContent = dVal || 'The most advanced Laravel Admin Dashboard.';
            }
        }

        titleInput?.addEventListener('input', syncPreview);
        descInput?.addEventListener('input', syncPreview);
        resetRobotsBtn?.addEventListener('click', function () {
            if (robotsInput) robotsInput.value = defaultRobots;
        });
        syncPreview();

        var form = document.getElementById('seoSettingsForm');
        var saveBtn = document.getElementById('saveSeoSettingsBtn');
        form?.addEventListener('submit', async function (e) {
            e.preventDefault();
            var csrfMeta = document.querySelector('meta[name="csrf-token"]');
            var csrf = csrfMeta ? csrfMeta.getAttribute('content') : '';
            var originalText = saveBtn ? saveBtn.textContent : 'Save Settings';
            if (saveBtn) {
                saveBtn.disabled = true;
                saveBtn.textContent = 'Saving...';
            }
            try {
                var res = await fetch(form.action, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrf,
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify({
                        seo_meta_title: titleInput?.value ?? '',
                        seo_meta_description: descInput?.value ?? '',
                        seo_meta_keywords: document.getElementById('seo_meta_keywords')?.value ?? '',
                        google_site_verification: document.getElementById('google_site_verification')?.value ?? '',
                        bing_site_verification: document.getElementById('bing_site_verification')?.value ?? '',
                        seo_robots_txt: robotsInput?.value ?? ''
                    })
                });
                var data = await res.json().catch(function () { return {}; });
                if (!res.ok) {
                    throw new Error(data.message || 'Unable to save SEO settings.');
                }
                if (typeof window.cmsToast === 'function') {
                    window.cmsToast(data.message || 'SEO settings saved successfully.', 'success', 2400);
                }
            } catch (err) {
                if (typeof window.cmsToast === 'function') {
                    window.cmsToast(err.message || 'Failed to save SEO settings.', 'error', 3400);
                }
            } finally {
                if (saveBtn) {
                    saveBtn.disabled = false;
                    saveBtn.textContent = originalText;
                }
            }
        });

        var diagBtn = document.getElementById('runSeoDiagnosticsBtn');
        var diagOut = document.getElementById('seoDiagnosticsResult');
        diagBtn?.addEventListener('click', async function () {
            diagBtn.disabled = true;
            var orig = diagBtn.innerHTML;
            diagBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Scanning...';
            try {
                var res = await fetch(@json(route('admin.seo.diagnostics')), {
                    headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
                });
                var data = await res.json();
                diagOut.classList.remove('d-none');
                var totalIssues = (data.broken_links_count || 0) + (data.redirect_anomalies_count || 0);
                if (totalIssues === 0) {
                    diagOut.innerHTML = '<div class="alert alert-success rounded-3 py-2 px-3 extra-small mb-0"><strong>All clear!</strong> Scanned ' + (data.scanned_sources || 0) + ' sources — zero broken links or redirect loops found.</div>';
                } else {
                    var html = '<div class="alert alert-warning rounded-3 py-2 px-3 extra-small mb-2">Found <strong>' + data.broken_links_count + '</strong> broken internal links and <strong>' + data.redirect_anomalies_count + '</strong> redirect anomalies across ' + data.scanned_sources + ' sources.</div><ul class="list-unstyled extra-small mb-0 d-flex flex-column gap-1">';
                    (data.broken_links || []).slice(0, 8).forEach(function (item) {
                        html += '<li class="p-2 rounded bg-body-secondary"><strong>' + item.source_type + ':</strong> <a href="' + item.edit_url + '">' + item.source_title + '</a> &rarr; <code>' + item.href + '</code> (' + item.reason + ')</li>';
                    });
                    (data.redirect_anomalies || []).slice(0, 5).forEach(function (r) {
                        html += '<li class="p-2 rounded bg-danger-subtle text-danger"><code>' + r.old_url + '</code> &rarr; <code>' + r.new_url + '</code> (' + r.reason + ')</li>';
                    });
                    html += '</ul>';
                    diagOut.innerHTML = html;
                }
            } catch (e) {
                diagOut.classList.remove('d-none');
                diagOut.innerHTML = '<div class="alert alert-danger rounded-3 py-2 px-3 extra-small mb-0">Unable to run SEO diagnostics.</div>';
            } finally {
                diagBtn.disabled = false;
                diagBtn.innerHTML = orig;
            }
        });
    })();
</script>
@endsection
