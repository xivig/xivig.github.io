<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head> <meta charset="UTF-8">
    <meta name="csrf-token" content="{{ csrf_token() }}"><title>@yield('title', 'XIVIG Showcase') | XIVIG</title><meta name="description" content="@yield('meta_description', 'XIVIG UI Framework')"><link rel="apple-touch-icon" sizes="180x180" href="{{ asset('assets/apple-touch-icon.png') }}" /><link rel="icon" type="image/png" sizes="32x32" href="{{ asset('assets/favicon-32x32.png') }}" /><link rel="icon" type="image/png" sizes="16x16" href="{{ asset('assets/favicon-16x16.png') }}" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><meta name="theme-color" content="#101B33" /> <script>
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
    </script> <link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" crossorigin="anonymous"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=optional" rel="stylesheet" media="print" onload="this.media='all'"><noscript><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=optional" rel="stylesheet"></noscript><link rel="stylesheet" href="{{ asset('assets/home.css') }}">
    <script>window.XIVIG_ROOT = "{{ url('/') }}/";</script>
    @stack('styles')
</head>
<body class="home-layout error-page-400" data-bs-spy="scroll" data-bs-target="#mainNav">
<a class="skip-link" href="#main-content">Skip to main content</a>
<main @yield('main_attrs', 'id="main-content" tabindex="-1"')>
    @yield('content')
</main>
<script>(function(){var list=window.location.protocol==="file:"?["./data/static-data.js","./assets/home.classic.js"]:["./assets/preload-helper.js","./assets/rolldown-runtime.js","./assets/vendor-core.js","./assets/pricing.js","./assets/home.js"];var target=document.body||document.head;for(var i=0;i<list.length;i++){var s=document.createElement("script");if(window.location.protocol!=="file:"){s.type="module";s.crossOrigin="";}s.src=list[i];s.async=false;s.defer=true;target.appendChild(s);}})();</script>
@stack('scripts')
<script type="module" src="{{ asset('assets/home.js') }}"></script>
</body>
</html>
