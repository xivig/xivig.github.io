@php
    $menuItems = $menuItems ?? collect();
    $categories = $categories ?? collect();
    if ($menuItems->isEmpty()) {
        try {
            if (\Illuminate\Support\Facades\Schema::hasTable('menus')) {
                $headerMenuModel = \Modules\Menu\Models\Menu::with(['items.children.page', 'items.children.post', 'items.page', 'items.post'])
                    ->where('slug', 'header-navigation')
                    ->first();
                $menuItems = $headerMenuModel ? $headerMenuModel->items : collect();
            }
        } catch (\Throwable $e) {
            $menuItems = collect();
        }
    }
    if ($categories->isEmpty()) {
        try {
            if (\Illuminate\Support\Facades\Schema::hasTable('categories')) {
                $categories = \Modules\Blog\Models\Category::where('status', 'active')
                    ->orderBy('name')
                    ->get();
            }
        } catch (\Throwable $e) {
            $categories = collect();
        }
    }
    $hasContactErrors = $errors->hasAny(['name', 'email', 'subject', 'message', 'captcha']) && !request()->is('contact', 'contact-us');

    $footerMenuItems = collect();
    try {
        if (\Illuminate\Support\Facades\Schema::hasTable('menus')) {
            $footerMenuModel = \Modules\Menu\Models\Menu::with('items')->where('slug', 'footer-links')->first();
            $footerMenuItems = $footerMenuModel ? $footerMenuModel->items : collect();
        }
    } catch (\Throwable $e) {
        $footerMenuItems = collect();
    }

    $footerCopyrightHtml = \App\Models\Setting::getValue('footer_copyright_html');
    $footerSocialLinks = collect(\Modules\Menu\Controllers\MenuController::resolveFooterSocialLinks(true));

    $globalSeoTitle = \Illuminate\Support\Facades\Schema::hasTable('settings')
        ? \App\Models\Setting::getValue('seo_meta_title')
        : null;
    $globalSeoDescription = \Illuminate\Support\Facades\Schema::hasTable('settings')
        ? \App\Models\Setting::getValue('seo_meta_description')
        : null;
    $globalSeoKeywords = \Illuminate\Support\Facades\Schema::hasTable('settings')
        ? \App\Models\Setting::getValue('seo_meta_keywords')
        : null;
    $googleSiteVerify = \Illuminate\Support\Facades\Schema::hasTable('settings')
        ? \App\Models\Setting::getValue('google_site_verification')
        : null;
    $bingSiteVerify = \Illuminate\Support\Facades\Schema::hasTable('settings')
        ? \App\Models\Setting::getValue('bing_site_verification')
        : null;
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <script>window.XIVIG_ROOT = "{{ asset('') }}";</script>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="theme-color" content="#101B33" />
    @php
        $resolvedTitle = $globalSeoTitle ?: config('app.name', 'Enterprise Laravel Blog CMS');
        $resolvedDescription = $globalSeoDescription ?: 'Modern multi-author publishing platform and editorial blog CMS.';
        $customMeta = trim($__env->yieldContent('meta'));
    @endphp
    @if($customMeta !== '')
        {!! $customMeta !!}
        @if(!str_contains($customMeta, 'rel="canonical"'))
            <link rel="canonical" href="{{ url()->current() }}">
        @endif
        @if(!str_contains($customMeta, 'property="og:title"'))
            <meta property="og:type" content="website">
            <meta property="og:site_name" content="{{ $resolvedTitle }}">
            <meta property="og:title" content="{{ $resolvedTitle }}">
            <meta property="og:description" content="{{ $resolvedDescription }}">
            <meta property="og:url" content="{{ url()->current() }}">
            <meta name="twitter:card" content="summary_large_image">
        @endif
    @else
        <title>{{ $resolvedTitle }}</title>
        <meta name="description" content="{{ $resolvedDescription }}">
        @if($globalSeoKeywords)
            <meta name="keywords" content="{{ $globalSeoKeywords }}">
        @endif
        <link rel="canonical" href="{{ url()->current() }}">
        <meta property="og:type" content="website">
        <meta property="og:site_name" content="{{ $resolvedTitle }}">
        <meta property="og:title" content="{{ $resolvedTitle }}">
        <meta property="og:description" content="{{ $resolvedDescription }}">
        <meta property="og:url" content="{{ url()->current() }}">
        <meta name="twitter:card" content="summary_large_image">
    @endif
    @if(!empty($googleSiteVerify))
        <meta name="google-site-verification" content="{{ $googleSiteVerify }}">
    @endif
    @if(!empty($bingSiteVerify))
        <meta name="msvalidate.01" content="{{ $bingSiteVerify }}">
    @endif
    <link rel="apple-touch-icon" sizes="180x180" href="{{ asset('assets/apple-touch-icon.png') }}" />
    <link rel="icon" type="image/png" sizes="32x32" href="{{ asset('assets/favicon-32x32.png') }}" />
    <link rel="icon" type="image/png" sizes="16x16" href="{{ asset('assets/favicon-16x16.png') }}" />
    <script>
        (function() {
            var root = document.documentElement;
            root.classList.add('xv-no-transitions');
            setTimeout(function() { root.classList.remove('xv-no-transitions'); }, 300);
            try {
                var appScope = window.XIVIG_APP_ID ? String(window.XIVIG_APP_ID).replace(/[^a-zA-Z0-9_-]/g, '') : '';
                var k = function(base) { return appScope ? base + '__' + appScope : base; };
                const rawV3 = localStorage.getItem(k('xivig_studio_config_v3'));
                const parsedV3 = rawV3 ? JSON.parse(rawV3) : null;
                const rawV2 = !parsedV3 ? localStorage.getItem(k('xivig_studio_config_v2')) : null;
                const parsedV2 = rawV2 ? JSON.parse(rawV2) : null;
                const studio = (parsedV3 && parsedV3.settings) || parsedV2 || null;

                const savedTheme = (studio && studio.atmosphere) || localStorage.getItem(k('xivig-global-theme')) || 'light';
                const effectiveTheme = savedTheme === 'auto'
                    ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
                    : savedTheme;
                document.documentElement.setAttribute('data-bs-theme', effectiveTheme);
                document.documentElement.style.colorScheme = effectiveTheme;
                document.documentElement.style.backgroundColor = effectiveTheme === 'dark' ? '#080b0e' : '#ffffff';
                document.documentElement.setAttribute('dir', (studio && studio.direction) === 'rtl' ? 'rtl' : 'ltr');
                document.documentElement.setAttribute('data-radius', (studio && studio.radius) || localStorage.getItem(k('xivig-radius-preset')) || 'balanced');
                document.documentElement.setAttribute('data-surface', (studio && studio.surface) || localStorage.getItem(k('xivig-surface-contrast')) || 'subtle');
                document.documentElement.setAttribute('data-font', (studio && studio.fontFamily) || 'inter');
                document.documentElement.setAttribute('data-density', (studio && studio.density) || 'comfortable');
                document.documentElement.setAttribute('data-card-shadow', (studio && studio.cardShadow) || 'subtle');
                document.documentElement.setAttribute('data-component-style', (studio && studio.componentStyle) || 'elevated');

                const savedAccent = (studio && studio.accentColor) || localStorage.getItem(k('xivig-accent-color')) || '#4059E8';
                if (savedAccent && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(savedAccent)) {
                    var hex = savedAccent.slice(1);
                    if (hex.length === 3) hex = hex.split('').map(function(x) { return x + x; }).join('');
                    var num = parseInt(hex, 16);
                    var rgb = ((num >> 16) & 255) + ', ' + ((num >> 8) & 255) + ', ' + (num & 255);
                    document.documentElement.style.setProperty('--xv-brand', savedAccent);
                    document.documentElement.style.setProperty('--xv-brand-rgb', rgb);
                    document.documentElement.style.setProperty('--elite-primary-rgb', rgb);
                    document.documentElement.style.setProperty('--bs-primary-rgb', rgb);
                    document.documentElement.style.setProperty('--elite-primary', savedAccent);
                    document.documentElement.style.setProperty('--xivig-primary', savedAccent);
                    document.documentElement.style.setProperty('--primary-accent', savedAccent);
                    document.documentElement.style.setProperty('--primary-hover', savedAccent);
                    document.documentElement.style.setProperty('--bs-primary', savedAccent);
                }

                const savedScale = (studio && studio.typographyScale) || localStorage.getItem('xivig-typography-scale');
                if (savedScale && savedScale !== '100') {
                    document.documentElement.style.fontSize = savedScale + '%';
                }
            } catch (e) {}
        })();
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" crossorigin="anonymous">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=optional" rel="stylesheet" media="print" onload="this.media='all'">
    <noscript><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=optional" rel="stylesheet"></noscript>
    <link rel="stylesheet" href="{{ asset('assets/home.css') }}">
    <style>
        .xv-flash-banner {
            border-radius: 1rem;
            padding: 1rem 1.25rem;
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 1rem;
        }
        .xv-flash-banner--success {
            background: rgba(16, 185, 129, 0.12);
            border: 1px solid rgba(16, 185, 129, 0.28);
            color: #065f46;
        }
        .xv-flash-banner--danger {
            background: rgba(239, 68, 68, 0.12);
            border: 1px solid rgba(239, 68, 68, 0.28);
            color: #991b1b;
        }
        [data-bs-theme="dark"] .xv-flash-banner--success {
            color: #6ee7b7;
        }
        [data-bs-theme="dark"] .xv-flash-banner--danger {
            color: #fca5a5;
        }
        .tech-stack-ribbon {
            background: rgba(255, 255, 255, 0.45);
        }
        [data-bs-theme="dark"] .tech-stack-ribbon {
            background: rgba(15, 23, 42, 0.45);
        }
        .xv-btn-fit-row {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            align-items: center;
            gap: 1rem;
        }
        .btn-icon-circle,
        .btn-icon-circle--sm {
            display: inline-flex !important;
            align-items: center;
            justify-content: center;
            padding: 0 !important;
            border-radius: 50% !important;
            aspect-ratio: 1 / 1;
            flex-shrink: 0;
            line-height: 1;
        }
        .btn-icon-circle {
            width: 38px;
            height: 38px;
        }
        .btn-icon-circle--sm {
            width: 32px;
            height: 32px;
        }
        .btn.rounded-circle,
        button.rounded-circle,
        a.btn.rounded-circle,
        label.btn.rounded-circle {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            aspect-ratio: 1 / 1;
            flex-shrink: 0;
            border-radius: 50% !important;
        }
        @media (max-width: 767.98px) {
            .xv-pagination .page-link.xv-page-nav {
                width: 36px;
                height: 36px;
                padding: 0;
                border-radius: 50% !important;
            }
        }
        /* Keep focus rings on the outer pill wrapper rather than inner inputs across light/dark modes */
        .landing-footer__input-group input:focus,
        .landing-footer__input-group input:focus-visible,
        .contact-input-pill-wrap input:focus,
        .contact-input-pill-wrap input:focus-visible,
        .contact-input-pill-wrap select:focus,
        .contact-input-pill-wrap select:focus-visible,
        .input-group.rounded-pill .form-control:focus,
        .input-group.rounded-pill .form-control:focus-visible {
            outline: none !important;
            box-shadow: none !important;
            border-color: transparent !important;
        }
        .input-group.rounded-pill:focus-within {
            border-color: var(--xv-brand, #4059E8) !important;
            box-shadow: 0 0 0 3px rgba(var(--xv-brand-rgb, 64, 89, 232), 0.18) !important;
        }
        /* Consistent single-row desktop header & hover dropdowns across all frontend pages */
        .glass-nav .navbar-brand {
            flex-shrink: 0;
        }
        .glass-nav .nav-link {
            white-space: nowrap;
        }
        @media (min-width: 992px) {
            .glass-nav .navbar-nav {
                flex-wrap: nowrap;
            }
            .glass-nav .navbar-nav > .nav-item > .nav-link,
            .glass-nav .home-academy-nav-item > .home-academy-link {
                padding-left: 0.45rem !important;
                padding-right: 0.45rem !important;
                font-size: 0.83rem;
            }
            .glass-nav .home-academy-menu {
                max-height: min(78vh, 560px);
                overflow-y: auto;
            }
            .glass-nav .frontend-nav-dropdown > .dropdown-menu {
                margin-top: 0.4rem;
                border-radius: 1rem;
                border: 1px solid rgba(15, 23, 42, 0.08);
                box-shadow: 0 18px 36px -10px rgba(15, 23, 42, 0.16);
                padding: 0.45rem;
                min-width: 210px;
            }
            .glass-nav .frontend-nav-dropdown:hover > .dropdown-menu,
            .glass-nav .frontend-nav-dropdown:focus-within > .dropdown-menu {
                display: block;
            }
        }
        @media (min-width: 1200px) {
            .glass-nav .navbar-nav > .nav-item > .nav-link,
            .glass-nav .home-academy-nav-item > .home-academy-link {
                padding-left: 0.65rem !important;
                padding-right: 0.65rem !important;
                font-size: 0.88rem;
            }
        }
        [data-bs-theme="dark"] .glass-nav .frontend-nav-dropdown > .dropdown-menu {
            background: #0f1420;
            border-color: rgba(255, 255, 255, 0.12);
        }
        [data-bs-theme="dark"] .glass-nav .frontend-nav-dropdown > .dropdown-menu .dropdown-item {
            color: #e2e8f0;
            border-radius: 0.6rem;
        }
        [data-bs-theme="dark"] .glass-nav .frontend-nav-dropdown > .dropdown-menu .dropdown-item:hover {
            background: rgba(129, 140, 248, 0.18);
            color: #c7d2fe;
        }
        .article-body img {
            max-width: 100%;
            height: auto;
            border-radius: 0.75rem;
            margin: 1.5rem 0;
        }
        .article-body pre {
            background: #0f172a;
            color: #f8fafc;
            padding: 1rem 1.25rem;
            border-radius: 0.75rem;
            overflow-x: auto;
        }
        .journal-pagination-bar {
            margin-top: 2.5rem;
            padding-top: 1.5rem;
            border-top: 1px solid rgba(148, 163, 184, 0.22);
        }
        .xv-pagination-wrap {
            width: 100%;
        }
        .xv-pagination {
            display: flex;
            flex-direction: row;
            flex-wrap: wrap;
            align-items: center;
            justify-content: center;
            list-style: none;
            padding-left: 0;
            margin: 0;
            gap: 0.45rem;
        }
        .xv-pagination .page-item {
            list-style: none;
            margin: 0;
        }
        .xv-pagination .page-link {
            border-radius: 999px !important;
            min-width: 38px;
            height: 38px;
            padding: 0 0.78rem;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 0.85rem;
            font-weight: 600;
            line-height: 1;
            text-decoration: none !important;
            cursor: pointer;
            color: var(--text-main, #1e293b);
            background-color: rgba(255, 255, 255, 0.92);
            border: 1px solid rgba(148, 163, 184, 0.28);
            box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
            transition: transform 0.15s ease, border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
        }
        .xv-pagination .page-link:hover:not(.xv-page-ellipsis) {
            color: var(--xv-brand, #4059E8);
            border-color: rgba(64, 89, 232, 0.45);
            background-color: rgba(64, 89, 232, 0.08);
            transform: translateY(-1px);
            text-decoration: none !important;
        }
        .xv-pagination .page-item.active .page-link {
            color: #ffffff !important;
            background-color: var(--xv-brand, #4059E8);
            border-color: var(--xv-brand, #4059E8);
            box-shadow: 0 8px 18px -6px rgba(64, 89, 232, 0.5);
            font-weight: 700;
            cursor: default;
        }
        .xv-pagination .page-item.disabled .page-link {
            color: #94a3b8;
            background-color: rgba(148, 163, 184, 0.08);
            border-color: rgba(148, 163, 184, 0.18);
            box-shadow: none;
            opacity: 0.65;
            pointer-events: none;
            cursor: not-allowed;
        }
        .xv-pagination .xv-page-nav {
            padding: 0 0.95rem;
            gap: 0.25rem;
            white-space: nowrap;
        }
        .xv-pagination .xv-page-ellipsis {
            border-color: transparent;
            background: transparent;
            box-shadow: none;
            min-width: 28px;
            padding: 0 0.35rem;
            cursor: default;
        }
        [data-bs-theme="dark"] .xv-pagination .page-link {
            color: #e2e8f0;
            background-color: rgba(30, 41, 59, 0.8);
            border-color: rgba(148, 163, 184, 0.24);
        }
        [data-bs-theme="dark"] .xv-pagination .page-item.disabled .page-link {
            color: #64748b;
            background-color: rgba(30, 41, 59, 0.45);
            border-color: rgba(148, 163, 184, 0.14);
        }
    </style>
    @yield('styles')
    @php
        $gaMeasurementId = \App\Models\Setting::getValue('google_analytics_id');
    @endphp
    @if(!empty($gaMeasurementId))
        <script async src="https://www.googletagmanager.com/gtag/js?id={{ urlencode($gaMeasurementId) }}"></script>
        <script>
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', @json($gaMeasurementId));
        </script>
    @endif
</head>
<body class="@yield('body_class', 'home-layout home-brand-page')" data-home-site="true" data-home-base="" data-portal-base="/">
    <a class="skip-link" href="#main-content">Skip to main content</a>

    <div class="landing-page-wrap">
        <div class="container">
            <div class="landing-content__shell">
    <nav id="mainNav" class="navbar navbar-expand-lg glass-nav glass-nav--merged sticky-top" aria-label="Primary Brand Navigation">
        <div class="container-fluid px-0">
            <a class="navbar-brand d-flex align-items-center gap-2" href="{{ url('/') }}">
                <img decoding="async" src="{{ asset('assets/logo.png') }}" alt="XIVIG" width="34" height="34" style="object-fit: contain; filter: drop-shadow(0 2px 8px rgba(99, 102, 241, 0.45));">
                <span class="fw-black tracking-wider text-dark fs-4 mb-0">XIVIG<span class="text-primary">.</span></span>
                <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary border border-primary border-opacity-20 px-2 py-0.5 extra-small fw-bold ms-1">PRO</span>
            </a>

            <button class="navbar-toggler xv-hamburger-btn border-0 shadow-none" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav" aria-controls="navbarNav" aria-expanded="false" aria-label="Toggle navigation">
                <span class="xv-hamburger" aria-hidden="true">
                    <span></span>
                    <span></span>
                    <span></span>
                </span>
            </button>

            @php
                $navUrlMatcher = static function (?string $targetUrl): bool {
                    $resolved = trim((string) $targetUrl);
                    if ($resolved === '' || str_starts_with($resolved, '#')) {
                        return false;
                    }
                    $parsedHost = parse_url($resolved, PHP_URL_HOST);
                    $appHost = parse_url(url('/'), PHP_URL_HOST);
                    if ($parsedHost && $appHost && strcasecmp($parsedHost, $appHost) !== 0) {
                        return false;
                    }
                    $hasFragment = str_contains($resolved, '#');
                    $path = trim((string) parse_url($resolved, PHP_URL_PATH), '/');
                    if ($path === '') {
                        return !$hasFragment && request()->is('/');
                    }
                    return request()->is($path) || request()->is($path . '/*');
                };
            @endphp

            <div class="collapse navbar-collapse" id="navbarNav">
                <ul class="navbar-nav ms-auto align-items-lg-center gap-1">
                    @if($menuItems->count() > 0)
                        @foreach($menuItems as $item)
                            @php
                                $itemUrl = $item->computed_url;
                                $itemHasChildren = $item->children && $item->children->count() > 0;
                                $itemIsActive = $navUrlMatcher($itemUrl)
                                    || ($itemHasChildren && $item->children->contains(fn ($child) => $navUrlMatcher($child->computed_url)));
                            @endphp
                            @if($itemHasChildren)
                                <li class="nav-item dropdown frontend-nav-dropdown">
                                    <a class="nav-link dropdown-toggle px-lg-2 px-xl-3 {{ $itemIsActive ? 'active' : '' }}" href="{{ $itemUrl }}" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                                        {{ $item->title }}
                                    </a>
                                    <ul class="dropdown-menu">
                                        <li><a class="dropdown-item rounded-2 fw-semibold" href="{{ $itemUrl }}">{{ $item->title }}</a></li>
                                        <li><hr class="dropdown-divider my-1"></li>
                                        @foreach($item->children as $child)
                                            <li>
                                                <a class="dropdown-item rounded-2 {{ $navUrlMatcher($child->computed_url) ? 'active' : '' }}" href="{{ $child->computed_url }}" target="{{ $child->target ?? '_self' }}" @if(($child->target ?? '_self') === '_blank') rel="noopener noreferrer" @endif>
                                                    {{ $child->title }}
                                                </a>
                                            </li>
                                        @endforeach
                                    </ul>
                                </li>
                            @else
                                <li class="nav-item">
                                    <a class="nav-link px-lg-2 px-xl-3 {{ $itemIsActive ? 'active' : '' }}" href="{{ $itemUrl }}" target="{{ $item->target ?? '_self' }}" @if(($item->target ?? '_self') === '_blank') rel="noopener noreferrer" @endif>
                                        {{ $item->title }}
                                    </a>
                                </li>
                            @endif
                        @endforeach
                    @else
                        <li class="nav-item"><a class="nav-link px-lg-2 px-xl-3 {{ request()->is('/') ? 'active' : '' }}" href="{{ url('/') }}">Home</a></li>
                    @endif
                    @php
                        $menuTitlesLower = $menuItems->map(fn ($mi) => strtolower(trim((string) $mi->title)))->all();
                        $menuPathsLower = $menuItems->map(fn ($mi) => strtolower(trim((string) parse_url($mi->computed_url, PHP_URL_PATH), '/')))->all();
                    @endphp
                    @if(!in_array('showcase', $menuTitlesLower, true) && !in_array('showcase', $menuPathsLower, true))
                        @php
                            $showcaseNavModules = \App\Http\Controllers\ShowcaseController::modules();
                            $showcaseIconTones = ['indigo', 'cyan', 'violet', 'emerald', 'indigo', 'violet', 'cyan'];
                            $showcaseIcons = ['bi-grid-1x2', 'bi-bag-check', 'bi-journal-richtext', 'bi-mortarboard', 'bi-kanban', 'bi-rocket-takeoff', 'bi-graph-up-arrow'];
                        @endphp
                        <li class="nav-item dropdown home-academy-nav-item">
                            <a class="nav-link home-academy-link px-lg-2 px-xl-3 {{ request()->is('showcase*', 'standalone-dashboards*', 'features*') ? 'active' : '' }}" href="{{ route('frontend.showcase') }}">Showcase</a>
                            <button type="button" class="nav-link home-academy-toggle dropdown-toggle dropdown-toggle-split border-0 bg-transparent" id="showcaseNavDropdown" data-bs-toggle="dropdown" data-bs-display="static" aria-expanded="false" aria-label="Showcase submenu">
                                <svg class="home-academy-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                                    <path d="M2.75 4.5L6 7.75L9.25 4.5" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>
                                </svg>
                            </button>
                            <ul class="dropdown-menu dropdown-menu-start home-academy-menu" aria-labelledby="showcaseNavDropdown">
                                <li class="home-academy-menu__header" role="presentation">
                                    <span class="home-academy-menu__eyebrow">XIVIG Showcase</span>
                                    <span class="home-academy-menu__badge">Suite &amp; 7 Apps</span>
                                </li>
                                <li>
                                    <a class="dropdown-item home-academy-menu__item" href="{{ route('frontend.showcase') }}">
                                        <span class="home-academy-menu__icon home-academy-menu__icon--indigo" aria-hidden="true"><i class="bi bi-window-stack"></i></span>
                                        <span class="home-academy-menu__copy">
                                            <span class="home-academy-menu__title">Standalone Dashboards Hub</span>
                                            <span class="home-academy-menu__desc">Browse all 7 portable suite apps</span>
                                        </span>
                                        <i class="bi bi-arrow-right-short home-academy-menu__arrow" aria-hidden="true"></i>
                                    </a>
                                </li>
                                <li>
                                    <a class="dropdown-item home-academy-menu__item" href="{{ route('frontend.features') }}">
                                        <span class="home-academy-menu__icon home-academy-menu__icon--violet" aria-hidden="true"><i class="bi bi-stars"></i></span>
                                        <span class="home-academy-menu__copy">
                                            <span class="home-academy-menu__title">Platform Features</span>
                                            <span class="home-academy-menu__desc">Modular architecture &amp; design tokens</span>
                                        </span>
                                        <i class="bi bi-arrow-right-short home-academy-menu__arrow" aria-hidden="true"></i>
                                    </a>
                                </li>
                                @foreach($showcaseNavModules as $idx => $sMod)
                                    @php
                                        $sTone = $showcaseIconTones[$idx % count($showcaseIconTones)];
                                        $sIcon = $showcaseIcons[$idx % count($showcaseIcons)];
                                    @endphp
                                    <li>
                                        <a class="dropdown-item home-academy-menu__item" href="{{ $sMod['launchUrl'] }}" target="_blank" rel="noopener noreferrer">
                                            <span class="home-academy-menu__icon home-academy-menu__icon--{{ $sTone }}" aria-hidden="true"><i class="bi {{ $sIcon }}"></i></span>
                                            <span class="home-academy-menu__copy">
                                                <span class="home-academy-menu__title">{{ $sMod['number'] }} &middot; {{ $sMod['name'] }}</span>
                                                <span class="home-academy-menu__desc">{{ $sMod['brandTitle'] }} &bull; {{ (int) ($sMod['pagesCount'] ?? 0) }} views</span>
                                            </span>
                                            <i class="bi bi-arrow-right-short home-academy-menu__arrow" aria-hidden="true"></i>
                                        </a>
                                    </li>
                                @endforeach
                            </ul>
                        </li>
                    @endif
                    @if(!in_array('academy', $menuTitlesLower, true) && !in_array('learning-paths', $menuPathsLower, true))
                        <li class="nav-item dropdown home-academy-nav-item">
                            <a class="nav-link home-academy-link px-lg-2 px-xl-3 {{ request()->is('learning-paths*', 'instructors*') ? 'active' : '' }}" href="{{ route('frontend.learning_paths') }}">Academy</a>
                            <button type="button" class="nav-link home-academy-toggle dropdown-toggle dropdown-toggle-split border-0 bg-transparent" id="academyNavDropdown" data-bs-toggle="dropdown" data-bs-display="static" aria-expanded="false" aria-label="Academy submenu">
                                <svg class="home-academy-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                                    <path d="M2.75 4.5L6 7.75L9.25 4.5" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>
                                </svg>
                            </button>
                            <ul class="dropdown-menu dropdown-menu-start home-academy-menu" aria-labelledby="academyNavDropdown">
                                <li class="home-academy-menu__header" role="presentation">
                                    <span class="home-academy-menu__eyebrow">XIVIG Academy</span>
                                    <span class="home-academy-menu__badge">4 Tracks</span>
                                </li>
                                <li>
                                    <a class="dropdown-item home-academy-menu__item" href="{{ route('frontend.learning_paths') }}">
                                        <span class="home-academy-menu__icon home-academy-menu__icon--indigo" aria-hidden="true"><i class="bi bi-compass"></i></span>
                                        <span class="home-academy-menu__copy">
                                            <span class="home-academy-menu__title">Learning paths</span>
                                            <span class="home-academy-menu__desc">Structured role &amp; architecture tracks</span>
                                        </span>
                                        <i class="bi bi-arrow-right-short home-academy-menu__arrow" aria-hidden="true"></i>
                                    </a>
                                </li>
                                <li>
                                    <a class="dropdown-item home-academy-menu__item" href="{{ route('frontend.instructors') }}">
                                        <span class="home-academy-menu__icon home-academy-menu__icon--cyan" aria-hidden="true"><i class="bi bi-people"></i></span>
                                        <span class="home-academy-menu__copy">
                                            <span class="home-academy-menu__title">Meet instructors</span>
                                            <span class="home-academy-menu__desc">Learn from principal systems architects</span>
                                        </span>
                                        <i class="bi bi-arrow-right-short home-academy-menu__arrow" aria-hidden="true"></i>
                                    </a>
                                </li>
                                <li class="home-academy-menu__footer" role="presentation">
                                    <span class="home-academy-menu__footer-label">Quick tracks</span>
                                    <div class="home-academy-menu__tracks">
                                        <a class="home-academy-menu__track" href="{{ route('frontend.learning_paths', ['track' => 'Design & UI Systems']) }}">UI/UX</a>
                                        <a class="home-academy-menu__track" href="{{ route('frontend.learning_paths', ['track' => 'Cloud & DevOps']) }}">Cloud</a>
                                        <a class="home-academy-menu__track" href="{{ route('frontend.learning_paths', ['track' => 'Frontend & Visualization']) }}">Vanilla JS</a>
                                    </div>
                                </li>
                            </ul>
                        </li>
                    @endif
                    @if(!in_array('blog', $menuTitlesLower, true) && !in_array('blog', $menuPathsLower, true))
                        <li class="nav-item dropdown home-academy-nav-item">
                            <a class="nav-link home-academy-link px-lg-2 px-xl-3 {{ request()->is('blog', 'posts/*', 'galleries*', 'docs*') ? 'active' : '' }}" href="{{ route('frontend.blog.index') }}">Blog</a>
                            <button type="button" class="nav-link home-academy-toggle dropdown-toggle dropdown-toggle-split border-0 bg-transparent" id="resourcesNavDropdown" data-bs-toggle="dropdown" data-bs-display="static" aria-expanded="false" aria-label="Blog and resources submenu">
                                <svg class="home-academy-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                                    <path d="M2.75 4.5L6 7.75L9.25 4.5" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>
                                </svg>
                            </button>
                            <ul class="dropdown-menu dropdown-menu-start home-academy-menu" aria-labelledby="resourcesNavDropdown">
                                <li class="home-academy-menu__header" role="presentation">
                                    <span class="home-academy-menu__eyebrow">Journal &amp; Docs</span>
                                    <span class="home-academy-menu__badge">Resources</span>
                                </li>
                                <li>
                                    <a class="dropdown-item home-academy-menu__item" href="{{ route('frontend.blog.index') }}">
                                        <span class="home-academy-menu__icon home-academy-menu__icon--indigo" aria-hidden="true"><i class="bi bi-journal-richtext"></i></span>
                                        <span class="home-academy-menu__copy">
                                            <span class="home-academy-menu__title">All Blog Articles</span>
                                            <span class="home-academy-menu__desc">Editorial stories, tutorials &amp; updates</span>
                                        </span>
                                        <i class="bi bi-arrow-right-short home-academy-menu__arrow" aria-hidden="true"></i>
                                    </a>
                                </li>
                                <li>
                                    <a class="dropdown-item home-academy-menu__item" href="{{ route('frontend.blog.index', ['category' => 'documentation']) }}#journal-archive">
                                        <span class="home-academy-menu__icon home-academy-menu__icon--violet" aria-hidden="true"><i class="bi bi-book"></i></span>
                                        <span class="home-academy-menu__copy">
                                            <span class="home-academy-menu__title">Documentation Series</span>
                                            <span class="home-academy-menu__desc">24 XIVIG architecture guides as articles</span>
                                        </span>
                                        <i class="bi bi-arrow-right-short home-academy-menu__arrow" aria-hidden="true"></i>
                                    </a>
                                </li>
                                <li>
                                    <a class="dropdown-item home-academy-menu__item" href="{{ route('frontend.docs') }}">
                                        <span class="home-academy-menu__icon home-academy-menu__icon--cyan" aria-hidden="true"><i class="bi bi-file-earmark-code"></i></span>
                                        <span class="home-academy-menu__copy">
                                            <span class="home-academy-menu__title">Developer Docs</span>
                                            <span class="home-academy-menu__desc">Quick start, tokens, CLI &amp; migration guide</span>
                                        </span>
                                        <i class="bi bi-arrow-right-short home-academy-menu__arrow" aria-hidden="true"></i>
                                    </a>
                                </li>
                                <li>
                                    <a class="dropdown-item home-academy-menu__item" href="{{ route('frontend.galleries.index') }}">
                                        <span class="home-academy-menu__icon home-academy-menu__icon--emerald" aria-hidden="true"><i class="bi bi-images"></i></span>
                                        <span class="home-academy-menu__copy">
                                            <span class="home-academy-menu__title">Visual Galleries</span>
                                            <span class="home-academy-menu__desc">Curated albums &amp; lightbox showcase</span>
                                        </span>
                                        <i class="bi bi-arrow-right-short home-academy-menu__arrow" aria-hidden="true"></i>
                                    </a>
                                </li>
                            </ul>
                        </li>
                    @endif
                    @if(!in_array('support', $menuTitlesLower, true))
                        <li class="nav-item dropdown home-academy-nav-item">
                            <a class="nav-link home-academy-link px-lg-2 px-xl-3 {{ request()->is('contact*', 'about*') ? 'active' : '' }}" href="{{ url('/contact-us') }}">Support</a>
                            <button type="button" class="nav-link home-academy-toggle dropdown-toggle dropdown-toggle-split border-0 bg-transparent" id="supportNavDropdown" data-bs-toggle="dropdown" data-bs-display="static" aria-expanded="false" aria-label="Support and company submenu">
                                <svg class="home-academy-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                                    <path d="M2.75 4.5L6 7.75L9.25 4.5" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>
                                </svg>
                            </button>
                            <ul class="dropdown-menu dropdown-menu-end home-academy-menu" aria-labelledby="supportNavDropdown">
                                <li class="home-academy-menu__header" role="presentation">
                                    <span class="home-academy-menu__eyebrow">Company &amp; Support</span>
                                    <span class="home-academy-menu__badge">Help Desk</span>
                                </li>
                                <li>
                                    <a class="dropdown-item home-academy-menu__item" href="{{ url('/about-us') }}">
                                        <span class="home-academy-menu__icon home-academy-menu__icon--indigo" aria-hidden="true"><i class="bi bi-info-circle"></i></span>
                                        <span class="home-academy-menu__copy">
                                            <span class="home-academy-menu__title">About XIVIG</span>
                                            <span class="home-academy-menu__desc">Engineering principles &amp; leadership</span>
                                        </span>
                                        <i class="bi bi-arrow-right-short home-academy-menu__arrow" aria-hidden="true"></i>
                                    </a>
                                </li>
                                <li>
                                    <a class="dropdown-item home-academy-menu__item" href="{{ url('/contact-us') }}">
                                        <span class="home-academy-menu__icon home-academy-menu__icon--cyan" aria-hidden="true"><i class="bi bi-envelope-paper"></i></span>
                                        <span class="home-academy-menu__copy">
                                            <span class="home-academy-menu__title">Contact Us</span>
                                            <span class="home-academy-menu__desc">Send an inquiry to our engineering team</span>
                                        </span>
                                        <i class="bi bi-arrow-right-short home-academy-menu__arrow" aria-hidden="true"></i>
                                    </a>
                                </li>
                                <li>
                                    <a class="dropdown-item home-academy-menu__item" href="#contactModal" data-bs-toggle="modal" data-bs-target="#contactModal">
                                        <span class="home-academy-menu__icon home-academy-menu__icon--emerald" aria-hidden="true"><i class="bi bi-chat-dots"></i></span>
                                        <span class="home-academy-menu__copy">
                                            <span class="home-academy-menu__title">Quick Support Modal</span>
                                            <span class="home-academy-menu__desc">Instant message without leaving this page</span>
                                        </span>
                                        <i class="bi bi-arrow-right-short home-academy-menu__arrow" aria-hidden="true"></i>
                                    </a>
                                </li>
                            </ul>
                        </li>
                    @endif
                    <li class="nav-item ms-lg-2 ms-xl-3 home-mobile-actions d-flex align-items-center gap-2 pt-2 pt-lg-0">
                        <button type="button" id="themeToggleLanding" class="theme-toggle-eye shadow-sm border-0" title="Toggle Light/Dark Mode" aria-label="Toggle Light/Dark Mode">
                            <svg class="theme-icon-dark" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                                <path d="M6 .278a.77.77 0 0 1 .08.858 7.2 7.2 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277q.792-.001 1.533-.16a.79.79 0 0 1 .81.316.73.73 0 0 1-.031.893A8.35 8.35 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.75.75 0 0 1 6 .278"/>
                                <path d="M10.794 3.148a.217.217 0 0 1 .412 0l.387 1.162c.173.518.579.924 1.097 1.097l1.162.387a.217.217 0 0 1 0 .412l-1.162.387a1.73 1.73 0 0 0-1.097 1.097l-.387 1.162a.217.217 0 0 1-.412 0l-.387-1.162A1.73 1.73 0 0 0 9.31 6.593l-1.162-.387a.217.217 0 0 1 0-.412l1.162-.387a1.73 1.73 0 0 0 1.097-1.097zM13.863.099a.145.145 0 0 1 .274 0l.258.774c.115.346.386.617.732.732l.774.258a.145.145 0 0 1 0 .274l-.774.258a1.16 1.16 0 0 0-.732.732l-.258.774a.145.145 0 0 1-.274 0l-.258-.774a1.16 1.16 0 0 0-.732-.732l-.774-.258a.145.145 0 0 1 0-.274l.774-.258c.346-.115.617-.386.732-.732z"/>
                            </svg>
                            <svg class="theme-icon-light d-none" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                                <path d="M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0m0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13m8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5M3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8m10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0m-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0m9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707M4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708"/>
                            </svg>
                        </button>
                        @auth
                            <a href="{{ route('admin.dashboard') }}" class="btn btn-primary rounded-pill px-lg-3 px-xl-4 py-2 fw-bold shadow-primary d-inline-flex align-items-center gap-2 hover-up text-nowrap">
                                <i class="bi bi-speedometer2" aria-hidden="true"></i>
                                <span>Dashboard</span>
                            </a>
                        @else
                            <a href="{{ route('login') }}" class="btn btn-outline-primary rounded-pill px-3 py-2 fw-bold d-inline-flex align-items-center gap-1 text-nowrap">
                                <i class="bi bi-box-arrow-in-right" aria-hidden="true"></i>
                                <span>Log In</span>
                            </a>
                            <a href="{{ route('register') }}" class="btn btn-primary rounded-pill px-lg-3 px-xl-4 py-2 fw-bold shadow-primary d-inline-flex align-items-center gap-2 hover-up text-nowrap">
                                <i class="bi bi-check-circle" aria-hidden="true"></i>
                                <span>Register</span>
                            </a>
                        @endauth
                    </li>
                </ul>
            </div>
        </div>
    </nav>

    <main id="main-content" class="landing-body__inner" tabindex="-1">
        @if (session('success') || session('error') || ($errors->any() && !request()->is('contact', 'contact-us')))
            <div class="px-3 px-md-4 pt-3">
                @if (session('success'))
                    <div class="xv-flash-banner xv-flash-banner--success mb-2 shadow-sm" role="alert">
                        <div><i class="bi bi-check-circle-fill me-2"></i>{{ session('success') }}</div>
                        <button type="button" class="btn-close" onclick="this.closest('[role=alert]').remove()" aria-label="Close"></button>
                    </div>
                @endif
                @if (session('error'))
                    <div class="xv-flash-banner xv-flash-banner--danger mb-2 shadow-sm" role="alert">
                        <div><i class="bi bi-exclamation-triangle-fill me-2"></i>{{ session('error') }}</div>
                        <button type="button" class="btn-close" onclick="this.closest('[role=alert]').remove()" aria-label="Close"></button>
                    </div>
                @endif
                @if ($errors->any() && !request()->is('contact', 'contact-us'))
                    <div class="xv-flash-banner xv-flash-banner--danger mb-2 shadow-sm" role="alert">
                        <div>
                            <div class="fw-bold mb-1"><i class="bi bi-exclamation-circle-fill me-2"></i>Please check the form and try again:</div>
                            <ul class="mb-0 ps-3 small">
                                @foreach ($errors->all() as $error)
                                    <li>{{ $error }}</li>
                                @endforeach
                            </ul>
                        </div>
                        <button type="button" class="btn-close" onclick="this.closest('[role=alert]').remove()" aria-label="Close"></button>
                    </div>
                @endif
            </div>
        @endif

        @yield('content')
    </main>

    <footer class="landing-footer">
            <div class="landing-footer__newsletter-box">
                <div class="row align-items-center g-4">
                    <div class="col-xl-4 col-lg-5">
                        <a class="d-inline-flex align-items-center gap-2 mb-2 text-decoration-none" href="{{ url('/') }}">
                            <img decoding="async" src="{{ asset('assets/logo.png') }}" alt="XIVIG" width="28" height="28" style="object-fit: contain;">
                            <span class="fw-black tracking-wider text-dark fs-5 mb-0">XIVIG<span class="text-primary">.</span></span>
                            <span class="landing-footer__badge landing-footer__badge--primary">CMS</span>
                        </a>
                        <h3 class="h4 fw-black text-dark mb-1">Stay Ahead of <span class="text-primary">Modern</span> Web Architecture.</h3>
                        <p class="text-secondary mb-0 small" style="line-height: 1.55;">
                            Subscribe to get notified about our latest published tutorials, Laravel CMS updates, and Glassmorphic component drops.
                        </p>
                    </div>
                    <div class="col-xl-5 col-lg-7">
                        <form id="laravelNewsletterForm" action="{{ route('newsletter.subscribe') }}" method="POST">
                            @csrf
                            <div class="landing-footer__input-group">
                                <span class="landing-footer__input-icon" aria-hidden="true">
                                    <i class="bi bi-envelope"></i>
                                </span>
                                <label class="visually-hidden" for="newsletterEmailInput">Email address</label>
                                <input type="email" class="form-control landing-footer__input" id="newsletterEmailInput" name="email" value="{{ old('email') }}" placeholder="Enter your email address" maxlength="255" required autocomplete="email">
                                <button class="btn landing-footer__submit-btn d-inline-flex align-items-center justify-content-center gap-2" type="submit">
                                    <i class="bi bi-send-fill" aria-hidden="true"></i>
                                    <span>Subscribe</span>
                                </button>
                            </div>
                        </form>
                        <div class="landing-footer__trust-row">
                            <span><i class="bi bi-shield-check text-success" aria-hidden="true"></i> 100% Privacy</span>
                            <span><i class="bi bi-lightning-charge-fill text-warning" aria-hidden="true"></i> Instant Unsubscribe</span>
                            <span><i class="bi bi-people text-primary" aria-hidden="true"></i> Enterprise Laravel CMS</span>
                        </div>
                    </div>
                    <div class="col-xl-3 d-none d-xl-block">
                        <div class="landing-footer__mini-window" aria-hidden="true">
                            <div class="landing-footer__mini-window-bar">
                                <span></span><span></span><span></span>
                                <span class="ms-auto text-secondary fw-semibold" style="font-size: 0.65rem;">laravel.cms.tokens</span>
                            </div>
                            <div class="landing-footer__mini-window-code">
                                <div><span class="text-primary">--xv-surface:</span> #ffffff;</div>
                                <div><span class="text-success">--xv-engine:</span> Laravel 13;</div>
                                <div><span class="text-info">--xv-stack:</span> Vite 8 + BS5;</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="landing-footer__main-box">
                <div class="row g-4 g-lg-5 align-items-start">
                    <div class="col-lg-4 col-md-12 landing-footer__brand-col">
                        <a class="d-inline-flex align-items-center gap-2 mb-3 text-decoration-none" href="{{ url('/') }}">
                            <img decoding="async" src="{{ asset('assets/logo.png') }}" alt="XIVIG" width="36" height="36" style="object-fit: contain;">
                            <span class="fw-black tracking-wider text-dark fs-4 mb-0">XIVIG<span class="text-primary">.</span></span>
                            <span class="landing-footer__badge landing-footer__badge--primary ms-1">CMS</span>
                        </a>
                        <p class="landing-footer__desc mb-3" style="max-width: 340px;">
                            A production-ready Enterprise Laravel Blog CMS combining XIVIG Bootstrap 5.3 glassmorphic design tokens with modular publishing architecture.
                        </p>
                        <div class="d-flex flex-wrap align-items-center gap-2.5 mb-3">
                            @auth
                                <a href="{{ route('admin.dashboard') }}" class="landing-footer__cta-primary">
                                    <i class="bi bi-speedometer2" aria-hidden="true"></i>
                                    <span>Open Dashboard</span>
                                </a>
                            @else
                                <a href="{{ route('login') }}" class="landing-footer__cta-primary">
                                    <i class="bi bi-box-arrow-in-right" aria-hidden="true"></i>
                                    <span>Admin Sign In</span>
                                </a>
                            @endauth
                            <a href="{{ route('frontend.blog.index') }}" class="landing-footer__cta-secondary">
                                <i class="bi bi-journal-richtext" aria-hidden="true"></i>
                                <span>Blog Archive</span>
                            </a>
                        </div>
                        @if($footerSocialLinks->isNotEmpty())
                            <div class="d-flex align-items-center flex-wrap gap-2" aria-label="Social Links">
                                @foreach($footerSocialLinks as $social)
                                    <a href="{{ $social['url'] }}" target="_blank" rel="noopener noreferrer" class="footer-social-pill" aria-label="{{ $social['label'] }}" title="{{ $social['label'] }}">
                                        <i class="bi {{ $social['icon'] }}" aria-hidden="true"></i>
                                    </a>
                                @endforeach
                            </div>
                        @endif
                    </div>

                    <div class="col-lg-2 col-md-3 col-6">
                        <h6 class="landing-footer__heading">
                            <i class="bi bi-layers-fill text-primary" aria-hidden="true"></i>
                            <span>Platform</span>
                        </h6>
                        <ul class="landing-footer__list">
                            @auth
                                <li><a href="{{ route('admin.dashboard') }}" class="landing-footer__link">Admin Dashboard</a></li>
                            @else
                                <li><a href="{{ route('login') }}" class="landing-footer__link">Log In</a></li>
                                <li><a href="{{ route('register') }}" class="landing-footer__link">Register</a></li>
                            @endauth
                            <li><a href="{{ route('frontend.features') }}" class="landing-footer__link">Platform Pillars</a></li>
                            <li><a href="{{ route('frontend.showcase') }}" class="landing-footer__link"><span>7 Standalone Apps</span><span class="landing-footer__badge landing-footer__badge--primary">SUITE</span></a></li>
                            <li><a href="{{ route('frontend.docs') }}" class="landing-footer__link">Developer Docs</a></li>
                            <li><a href="{{ route('frontend.learning_paths') }}" class="landing-footer__link"><span>Learning Tracks</span><span class="landing-footer__badge landing-footer__badge--primary">NEW</span></a></li>
                        </ul>
                    </div>

                    <div class="col-lg-2 col-md-3 col-6">
                        <h6 class="landing-footer__heading">
                            <i class="bi bi-journal-text text-info" aria-hidden="true"></i>
                            <span>Content</span>
                        </h6>
                        <ul class="landing-footer__list">
                            <li><a href="{{ route('frontend.blog.index') }}" class="landing-footer__link"><span>Blog Archive</span><span class="landing-footer__badge landing-footer__badge--warning">LIVE</span></a></li>
                            @foreach($categories->take(5) as $cat)
                                <li><a href="{{ route('frontend.blog.index', ['category' => $cat->slug]) }}" class="landing-footer__link">{{ $cat->name }}</a></li>
                            @endforeach
                        </ul>
                    </div>

                    <div class="col-lg-2 col-md-3 col-6">
                        <h6 class="landing-footer__heading">
                            <i class="bi bi-gear-fill text-primary" aria-hidden="true"></i>
                            <span>Pages</span>
                        </h6>
                        <ul class="landing-footer__list">
                            @forelse($menuItems as $item)
                                <li><a href="{{ $item->computed_url }}" class="landing-footer__link">{{ $item->title }}</a></li>
                            @empty
                                <li><a href="{{ url('/') }}" class="landing-footer__link">Home</a></li>
                            @endforelse
                            <li><a href="{{ url('/') }}#stats" class="landing-footer__link"><span>Telemetry</span><span class="landing-footer__badge landing-footer__badge--success">v1.1.4</span></a></li>
                        </ul>
                    </div>

                    <div class="col-lg-2 col-md-3 col-6">
                        <h6 class="landing-footer__heading">
                            <i class="bi bi-life-preserver text-warning" aria-hidden="true"></i>
                            <span>Support</span>
                        </h6>
                        <ul class="landing-footer__list">
                            <li><a href="{{ url('/') }}#testimonials" class="landing-footer__link">Reviews</a></li>
                            <li><a href="{{ url('/') }}#contact-cta" class="landing-footer__link">Get Started</a></li>
                            <li><a href="#contactModal" data-bs-toggle="modal" data-bs-target="#contactModal" class="landing-footer__link">Contact Support</a></li>
                        </ul>
                    </div>
                </div>
            </div>

            <div class="landing-footer__bottom-bar d-flex flex-column flex-lg-row align-items-center justify-content-between gap-3 text-center text-lg-start">
                <div>
                    @if(!empty($footerCopyrightHtml))
                        {!! \Modules\Menu\Controllers\MenuController::sanitizeCopyrightHtml($footerCopyrightHtml) !!}
                    @else
                        &copy; {{ date('Y') }} <strong class="text-dark">Enterprise CMS</strong> &amp; <strong class="text-dark">XIVIG</strong>. All rights reserved.
                    @endif
                </div>
                <div class="landing-footer__bottom-nav">
                    @if($footerMenuItems->count() > 0)
                        @foreach($footerMenuItems as $fItem)
                            <a href="{{ $fItem->computed_url }}" target="{{ $fItem->target ?? '_self' }}" class="text-secondary text-decoration-none extra-small">{{ $fItem->title }}</a>
                            <span class="text-secondary opacity-30" aria-hidden="true">|</span>
                        @endforeach
                    @else
                        <a href="{{ route('frontend.blog.index') }}" class="text-secondary text-decoration-none extra-small">Blog</a>
                        <span class="text-secondary opacity-30" aria-hidden="true">|</span>
                        <a href="#contactModal" data-bs-toggle="modal" data-bs-target="#contactModal" class="text-secondary text-decoration-none extra-small">Support</a>
                        <span class="text-secondary opacity-30" aria-hidden="true">|</span>
                    @endif
                    @if($footerSocialLinks->isNotEmpty())
                        <div class="d-inline-flex align-items-center gap-1.5 ms-1" aria-label="Footer Social Links">
                            @foreach($footerSocialLinks as $social)
                                <a href="{{ $social['url'] }}" target="_blank" rel="noopener noreferrer" class="landing-footer__social-mini" aria-label="{{ $social['label'] }}" title="{{ $social['label'] }}">
                                    <i class="bi {{ $social['icon'] }}" aria-hidden="true"></i>
                                </a>
                            @endforeach
                        </div>
                    @endif
                    <a href="#main-content" class="footer-back-to-top btn btn-sm rounded-pill px-3 py-1 extra-small fw-bold d-inline-flex align-items-center gap-1 text-decoration-none ms-1">
                        <i class="bi bi-arrow-up" aria-hidden="true"></i><span>Top</span>
                    </a>
                </div>
            </div>
    </footer>
            </div>
        </div>
    </div>

    <!-- Contact Modal -->
    <div class="modal fade" id="contactModal" tabindex="-1" aria-labelledby="contactModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <form id="laravelContactForm" action="{{ route('contact.store') }}" method="POST" class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
                @csrf
                <div class="modal-header border-bottom px-4 py-3">
                    <div class="d-flex align-items-center gap-2">
                        <span class="badge bg-primary-subtle text-primary rounded-pill p-2">
                            <i class="bi bi-envelope-at fs-6" aria-hidden="true"></i>
                        </span>
                        <div>
                            <h5 class="modal-title fw-bold mb-0" id="contactModalLabel">Send Inquiry</h5>
                            <div class="extra-small text-muted">We typically respond within one business day.</div>
                        </div>
                    </div>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body p-4">
                    <div class="row g-3 mb-3">
                        <div class="col-md-6">
                            <label class="form-label extra-small fw-bold text-uppercase text-muted" for="contactName">Full Name</label>
                            <input id="contactName" type="text" class="form-control rounded-pill px-3" name="name" value="{{ old('name') }}" required placeholder="John Doe" />
                        </div>
                        <div class="col-md-6">
                            <label class="form-label extra-small fw-bold text-uppercase text-muted" for="contactEmail">Email Address</label>
                            <input id="contactEmail" type="email" class="form-control rounded-pill px-3" name="email" value="{{ old('email') }}" required placeholder="john@company.com" />
                        </div>
                    </div>
                    <div class="mb-3">
                        <label class="form-label extra-small fw-bold text-uppercase text-muted" for="contactSubject">Subject</label>
                        <input id="contactSubject" type="text" class="form-control rounded-pill px-3" name="subject" value="{{ old('subject') }}" placeholder="Inquiry topic" />
                    </div>
                    <div class="mb-3">
                        <label class="form-label extra-small fw-bold text-uppercase text-muted" for="contactMessage">Message</label>
                        <textarea id="contactMessage" class="form-control rounded-4 px-3 py-2" name="message" rows="4" required placeholder="Write your message here...">{{ old('message') }}</textarea>
                    </div>
                    <div>
                        <label class="form-label extra-small fw-bold text-uppercase text-muted" for="contactCaptcha">Security Verification</label>
                        <div class="d-flex align-items-stretch gap-2 flex-nowrap">
                            <div class="welcome-captcha-img d-flex align-items-center justify-content-center border rounded-pill bg-white px-3 flex-shrink-0" style="height: 44px;">
                                <img src="{{ captcha_src('flat') }}" alt="captcha" class="rounded-2" style="height: 36px; width: auto;" />
                            </div>
                            <button type="button" class="btn btn-outline-secondary rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0 p-0" style="width: 44px; height: 44px;" onclick="refreshWelcomeCaptcha()" title="Refresh Captcha" aria-label="Refresh Captcha">
                                <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
                            </button>
                            <div class="input-group flex-grow-1 rounded-pill overflow-hidden border" style="min-width: 0; height: 44px;">
                                <span class="input-group-text border-0 bg-transparent ps-3 pe-2"><i class="bi bi-shield-check" aria-hidden="true"></i></span>
                                <input id="contactCaptcha" type="text" name="captcha" class="form-control border-0 bg-transparent px-2" style="border-radius: 0 !important; box-shadow: none;" required autocomplete="off" placeholder="Enter code" />
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer border-top px-4 py-3 justify-content-center gap-2">
                    <button type="button" class="btn btn-outline-secondary rounded-pill px-4 py-2" data-bs-dismiss="modal">Cancel</button>
                    <button type="submit" class="btn btn-primary rounded-pill px-4 py-2 fw-semibold shadow-sm d-inline-flex align-items-center">
                        Send Message <i class="bi bi-send ms-1.5" aria-hidden="true"></i>
                    </button>
                </div>
            </form>
        </div>
    </div>

    <script>
        function refreshWelcomeCaptcha() {
            const img = document.querySelector('.welcome-captcha-img img') || document.querySelector('img[src*="captcha"]');
            if (img) {
                img.src = img.src.split('?')[0] + '?' + Math.random();
            }
        }
        @if($hasContactErrors)
        window.addEventListener('load', function () {
            if (window.bootstrap && window.bootstrap.Modal) {
                const modalEl = document.getElementById('contactModal');
                if (modalEl) {
                    window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
                }
            }
        });
        @endif
    </script>

    @include('partials.sweetalert-bridge')
    @yield('scripts')

    <script>
        (function () {
            var list = [
                "{{ asset('assets/preload-helper.js') }}",
                "{{ asset('assets/rolldown-runtime.js') }}",
                "{{ asset('assets/vendor-core.js') }}",
                "{{ asset('assets/pricing.js') }}",
                "{{ asset('assets/home.js') }}?v={{ @filemtime(public_path('assets/home.js')) ?: '1' }}"
            ];
            var target = document.body || document.head;
            for (var i = 0; i < list.length; i++) {
                var s = document.createElement("script");
                s.type = "module";
                s.crossOrigin = "";
                s.src = list[i];
                s.async = false;
                s.defer = true;
                target.appendChild(s);
            }
        })();
    </script>
</body>
</html>
