<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('code') &mdash; @yield('title') | {{ config('app.name', 'Enterprise CMS') }}</title>
    <link rel="icon" type="image/png" sizes="32x32" href="{{ asset('assets/favicon-32x32.png') }}">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" crossorigin="anonymous">
    <link rel="stylesheet" href="{{ asset('assets/auth.css') }}">
    <script>
        (function() {
            try {
                const rawV3 = localStorage.getItem('xivig_studio_config_v3');
                const parsed = rawV3 ? JSON.parse(rawV3) : null;
                const savedTheme = (parsed && parsed.settings && parsed.settings.atmosphere) || localStorage.getItem('xivig-global-theme') || 'light';
                const theme = savedTheme === 'auto'
                    ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
                    : savedTheme;
                document.documentElement.setAttribute('data-bs-theme', theme);
            } catch (e) {}
        })();
    </script>
</head>
<body class="auth-page">
    <main class="auth-card text-center">
        <div class="mb-3">
            <a href="{{ url('/') }}" class="d-inline-flex align-items-center gap-2 text-decoration-none">
                <img decoding="async" src="{{ asset('assets/logo.png') }}" alt="{{ config('app.name', 'CMS') }}" width="34" height="34" style="object-fit: contain;">
                <span class="fw-black tracking-wider text-dark fs-4 mb-0">XIVIG<span class="text-primary">.</span></span>
            </a>
        </div>

        <div class="d-inline-flex align-items-center justify-content-center rounded-circle mb-3" style="width: 68px; height: 68px; background: @yield('icon_bg', 'rgba(64, 89, 232, 0.12)'); color: @yield('icon_color', '#4059E8');">
            <i class="bi @yield('icon', 'bi-exclamation-circle') fs-2" aria-hidden="true"></i>
        </div>

        <div class="mb-2">
            <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1 extra-small fw-bold">
                HTTP @yield('code')
            </span>
        </div>

        <h1 class="auth-card__title h3 mb-2">@yield('heading')</h1>
        <p class="auth-card__subtitle small mb-4">@yield('message')</p>

        <div class="d-flex flex-wrap justify-content-center gap-2">
            <a href="{{ url('/') }}" class="btn btn-primary rounded-pill px-4 py-2 fw-bold shadow-sm">
                <i class="bi bi-house me-1" aria-hidden="true"></i> Return Home
            </a>
            <a href="{{ url('/blog') }}" class="btn btn-outline-secondary rounded-pill px-4 py-2 fw-semibold">
                <i class="bi bi-journal-text me-1" aria-hidden="true"></i> Browse Blog
            </a>
        </div>
    </main>
</body>
</html>
