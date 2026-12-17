<!DOCTYPE html>
<html lang="en">
<head>
    <script>window.XIVIG_ROOT = "{{ asset('') }}";</script>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('title', 'Authentication') | Enterprise CMS</title>
    <link rel="apple-touch-icon" sizes="180x180" href="{{ asset('assets/apple-touch-icon.png') }}" />
    <link rel="icon" type="image/png" sizes="32x32" href="{{ asset('assets/favicon-32x32.png') }}" />
    <link rel="icon" type="image/png" sizes="16x16" href="{{ asset('assets/favicon-16x16.png') }}" />
    <meta name="theme-color" content="#101B33" />
    <script>
        (function() {
            var root = document.documentElement;
            root.classList.add('xv-no-transitions');
            setTimeout(function() { root.classList.remove('xv-no-transitions'); }, 300);
            try {
                const rawV3 = localStorage.getItem('xivig_studio_config_v3');
                const parsedV3 = rawV3 ? JSON.parse(rawV3) : null;
                const rawV2 = !parsedV3 ? localStorage.getItem('xivig_studio_config_v2') : null;
                const parsedV2 = rawV2 ? JSON.parse(rawV2) : null;
                const studio = (parsedV3 && parsedV3.settings) || parsedV2 || null;

                const savedTheme = (studio && studio.atmosphere) || localStorage.getItem('xivig-global-theme') || 'light';
                const effectiveTheme = savedTheme === 'auto'
                    ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
                    : savedTheme;
                document.documentElement.setAttribute('data-bs-theme', effectiveTheme);
                document.documentElement.style.colorScheme = effectiveTheme;
                document.documentElement.setAttribute('dir', (studio && studio.direction) === 'rtl' ? 'rtl' : 'ltr');
                document.documentElement.setAttribute('data-radius', (studio && studio.radius) || localStorage.getItem('xivig-radius-preset') || 'balanced');
                document.documentElement.setAttribute('data-surface', (studio && studio.surface) || localStorage.getItem('xivig-surface-contrast') || 'subtle');
                document.documentElement.setAttribute('data-font', (studio && studio.fontFamily) || 'inter');
                document.documentElement.setAttribute('data-density', (studio && studio.density) || 'comfortable');
                document.documentElement.setAttribute('data-card-shadow', (studio && studio.cardShadow) || 'subtle');
                document.documentElement.setAttribute('data-component-style', (studio && studio.componentStyle) || 'elevated');

                const savedAccent = (studio && studio.accentColor) || localStorage.getItem('xivig-accent-color') || '#4059E8';
                if (savedAccent && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(savedAccent)) {
                    document.documentElement.style.setProperty('--xv-brand', savedAccent);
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
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" crossorigin="anonymous">
    <link rel="stylesheet" href="{{ asset('assets/auth.css') }}">
    <style>
        .auth-input-group {
            border-radius: 999px !important;
            overflow: hidden !important;
            align-items: stretch;
        }
        .auth-input-group > .input-group-text {
            border: 0 !important;
            border-right: 1px solid rgba(148, 163, 184, 0.22) !important;
            border-radius: 999px 0 0 999px !important;
            background: transparent !important;
            padding-left: 1.15rem !important;
            padding-right: 0.85rem !important;
        }
        .auth-input-group > .form-control {
            border: 0 !important;
            border-radius: 0 999px 999px 0 !important;
            padding: 0.72rem 1.1rem 0.72rem 0.85rem !important;
            background: transparent !important;
            box-shadow: none !important;
        }
        .auth-input-group > .form-control:-webkit-autofill,
        .auth-input-group > .form-control:-webkit-autofill:hover,
        .auth-input-group > .form-control:-webkit-autofill:focus {
            -webkit-text-fill-color: var(--auth-text-main, #1e293b) !important;
            caret-color: var(--auth-text-main, #1e293b);
            transition: background-color 99999s ease-in-out 0s;
            box-shadow: none !important;
        }
        .auth-captcha-pill {
            border-radius: 999px !important;
        }
        .auth-eye-btn {
            border: 0 !important;
            background: transparent !important;
            color: var(--auth-text-muted, #64748b);
            padding: 0 1.05rem 0 0.5rem !important;
            display: inline-flex;
            align-items: center;
            cursor: pointer;
        }
        .auth-eye-btn:hover {
            color: var(--bs-primary, #4059E8);
        }
        .otp-input,
        .otp-digit-box {
            width: 48px !important;
            height: 54px !important;
            flex: 1 1 0;
            max-width: 56px;
            border: 1.5px solid var(--auth-input-border, rgba(148, 163, 184, 0.42)) !important;
            background: var(--auth-input-bg, #ffffff) !important;
            color: var(--auth-text-main, #1e293b) !important;
            border-radius: 14px !important;
            font-size: 1.45rem !important;
            font-weight: 800 !important;
            padding: 0 !important;
            box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04) !important;
            transition: border-color 0.18s ease, box-shadow 0.18s ease, transform 0.15s ease;
        }
        .otp-input.is-filled,
        .otp-digit-box.is-filled {
            border-color: rgba(var(--bs-primary-rgb, 64, 89, 232), 0.65) !important;
        }
        .otp-input:focus,
        .otp-digit-box:focus {
            border-color: var(--bs-primary, #4059E8) !important;
            box-shadow: 0 0 0 4px rgba(var(--bs-primary-rgb, 64, 89, 232), 0.16) !important;
            background: var(--auth-input-bg, #ffffff) !important;
            transform: translateY(-1px);
        }
    </style>
</head>
<body class="auth-page">
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <main id="main-content" tabindex="-1" class="auth-card">
        <div class="text-center mb-4">
            <a href="{{ url('/') }}" class="d-inline-flex align-items-center gap-2 text-decoration-none mb-3">
                <img decoding="async" src="{{ asset('assets/logo.png') }}" alt="XIVIG" width="36" height="36" style="object-fit: contain;">
                <span class="fw-black tracking-wider text-dark fs-4 mb-0">XIVIG<span class="text-primary">.</span></span>
                <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary border border-primary border-opacity-20 px-2 py-0.5 extra-small fw-bold">CMS</span>
            </a>
            @hasSection('hero_icon')
                <div class="mb-3">
                    @yield('hero_icon')
                </div>
            @endif
            <h1 class="auth-card__title h2 mb-1">@yield('heading', 'Welcome Back')</h1>
            <p class="auth-card__subtitle mb-0">@yield('subheading', 'Enterprise Laravel Blog CMS')</p>
        </div>

        @if (session('status'))
            <div class="alert alert-success border-0 small rounded-3 mb-3 d-flex align-items-center gap-2" role="status">
                <i class="bi bi-check-circle-fill flex-shrink-0" aria-hidden="true"></i>
                <span>{{ session('status') }}</span>
            </div>
        @endif

        @if (session('error'))
            <div class="alert alert-danger border-0 small rounded-3 mb-3 d-flex align-items-center gap-2" role="alert">
                <i class="bi bi-exclamation-triangle-fill flex-shrink-0" aria-hidden="true"></i>
                <span>{{ session('error') }}</span>
            </div>
        @endif

        @yield('content')

        <div class="text-center mt-4 pt-3 border-top border-secondary border-opacity-10">
            <a href="{{ url('/') }}" class="auth-link small text-decoration-none">
                <i class="bi bi-arrow-left me-1" aria-hidden="true"></i> Back to Home
            </a>
        </div>
    </main>
    @yield('scripts')
</body>
</html>
