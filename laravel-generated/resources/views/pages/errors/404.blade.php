@extends('layouts.home')
@section('title', '404 Page Not Found | XIVIG')
@section('meta_description', 'The page you requested could not be located. Search workspace routes or return home.')
@section('main_attrs', 'id="main-content" tabindex="-1"')

@section('content')
<script>
            // GitHub Pages Smart Auto-Redirect for nested legacy URLs (e.g. /pages/users/user-list.html or /pages/...)
            (function() {
                try {
                    var path = window.location.pathname;
                    var filename = path.split('/').pop();
                    if (filename && filename.endsWith('.html') && filename !== '404.html') {
                        var isNested = path.includes('/pages/') || path.includes('/app/');
                        if (isNested) {
                            var segments = path.split('/').filter(Boolean);
                            var repoBase = '/';
                            if (segments.length > 0 && segments[0] !== 'pages' && segments[0] !== 'app' && !segments[0].endsWith('.html')) {
                                repoBase = '/' + segments[0] + '/';
                            }
                            var target = repoBase + filename + window.location.search + window.location.hash;
                            window.location.replace(target);
                        }
                    }
                } catch (e) {}
            })();
        </script> <style>.error-page-404{background:var(--xv-canvas,#f6f8fc);min-height:100vh;color:var(--text-main,#0f172a);justify-content:center;align-items:center;margin:0;padding:1.5rem;display:flex}.error-card{background:var(--card-bg,#fff);border:1px solid var(--card-border,#e6ebf3);box-shadow:var(--card-shadow,0 20px 50px #0f172a14);border-radius:24px;width:100%;max-width:640px;padding:2.5rem 2rem}.error-code{letter-spacing:-.05em;color:var(--xv-brand,#4059e8);font-size:clamp(4.2rem,11vw,6.5rem);font-weight:900;line-height:.95}.error-route-pill{background:var(--bg-subtle,#f1f5f9);border:1px solid var(--card-border,#e2e8f0);font-family:var(--bs-font-monospace);color:var(--text-muted,#64748b);border-radius:999px;font-size:.78rem}.error-suggestion-item{background:var(--bg-subtle,#f8fafc);border:1px solid var(--card-border,#e2e8f0);border-radius:14px;transition:border-color .15s,transform .15s}.error-suggestion-item:hover{border-color:var(--xv-brand,#4059e8);transform:translateY(-1px)}[data-bs-theme=dark] .error-page-404{color:#f3f4f6;background:#0a0b0f}[data-bs-theme=dark] .error-card{background:#14161d;border-color:#252834;box-shadow:0 24px 60px #0000008c}[data-bs-theme=dark] .error-route-pill,[data-bs-theme=dark] .error-suggestion-item{background:#1a1d26;border-color:#252834}</style> <main class="error-card" id="main-content"><div class="d-flex justify-content-between align-items-start gap-3 mb-3"><div><span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1 extra-small fw-bold mb-2">SMART ROUTE RECOVERY</span><h1 class="error-code mb-1">404</h1></div><button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3 extra-small fw-semibold" id="error404ThemeToggle" aria-label="Toggle Light or Dark mode"><i class="bi bi-moon-stars me-1" aria-hidden="true"></i> Theme </button></div><h2 class="h4 fw-bold text-main mb-2">Destination Not Found</h2><p class="small text-muted mb-3"> The requested route does not match an active page in the application shell. Search below or pick one of the closest destinations. </p><div class="error-route-pill px-3 py-2 mb-4 d-flex align-items-center justify-content-between gap-2 overflow-hidden"><span class="text-truncate" id="invalidRouteDisplay">/404.html</span><span class="badge bg-danger-subtle text-danger rounded-pill extra-small flex-shrink-0">Unresolved</span></div><div class="mb-3"><label class="visually-hidden" for="error404SearchInput">Search valid application routes</label><div class="input-group"><span class="input-group-text"><i class="bi bi-search text-primary" aria-hidden="true"></i></span><input type="search" class="form-control" id="error404SearchInput" placeholder="Search valid destinations (e.g. invoice, analytics, kanban, settings)..."></div></div><div class="mb-4"><div class="extra-small text-uppercase fw-bold text-muted mb-2">Suggested Destinations</div><div class="d-grid gap-2" id="error404Suggestions"><a href="{{ url('/') }}" class="error-suggestion-item p-2.5 px-3 d-flex align-items-center justify-content-between text-decoration-none text-main"><span class="small fw-semibold"><i class="bi bi-house me-2 text-primary" aria-hidden="true"></i>Executive Dashboard</span><span class="extra-small text-muted font-monospace">index.html</span></a></div></div><div id="error404QuickHistory" class="d-none mb-4"><div class="extra-small text-uppercase fw-bold text-muted mb-2">Recently Visited</div><div class="d-flex flex-wrap gap-2" id="error404RecentPills"></div></div><div class="d-flex flex-wrap gap-2 pt-2 border-top"><a href="{{ url('/') }}" class="btn btn-primary rounded-pill px-4 fw-bold extra-small"><i class="bi bi-house-door me-1" aria-hidden="true"></i> Back To Dashboard </a><button type="button" class="btn btn-outline-secondary rounded-pill px-4 fw-bold extra-small" id="error404BackBtn"><i class="bi bi-arrow-left me-1" aria-hidden="true"></i> Go Back </button></div>
@endsection
