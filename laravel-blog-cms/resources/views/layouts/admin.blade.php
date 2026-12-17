@php
    use Illuminate\Support\Facades\Schema;
    use Modules\Blog\Models\Post;
    use Modules\Comment\Models\Comment;
    use App\Models\Contact;
    use Modules\Newsletter\Models\NewsletterSubscriber;

    $navTotalPosts = Schema::hasTable('posts') ? Post::count() : 0;
    $navPublishedCount = Schema::hasTable('posts') ? Post::where('status', 'published')->count() : 0;
    $navPendingComments = Schema::hasTable('comments') ? Comment::where('status', 'pending')->count() : 0;
    $navUnreadContacts = Schema::hasTable('contacts') ? Contact::where('status', 'unread')->count() : 0;
    $navSubscribersCount = Schema::hasTable('newsletter_subscribers') ? NewsletterSubscriber::where('status', 'subscribed')->count() : 0;

    $currentUser = Auth::user();
    $userName = $currentUser?->name ?? 'Admin User';
    $userInitials = strtoupper(substr($userName, 0, 2));
    $userAvatarUrl = $currentUser?->avatar
        ? preg_replace('#^https?://localhost(?::\d+)?(/(?:storage|media-storage)/)#i', '$1', $currentUser->avatar)
        : null;
    if ($userAvatarUrl && !preg_match('#^(https?://|data:|/)#i', $userAvatarUrl)) {
        $userAvatarUrl = '/' . ltrim($userAvatarUrl, '/');
    }
    $navUnreadWorkspaceNotifications = ($currentUser && Schema::hasTable('workspace_notifications'))
        ? \App\Models\WorkspaceNotification::where('user_id', $currentUser->id)->whereNull('read_at')->count()
        : 0;
    $navRecentNotifications = ($currentUser && Schema::hasTable('workspace_notifications'))
        ? \App\Models\WorkspaceNotification::where('user_id', $currentUser->id)
            ->orderByRaw('CASE WHEN read_at IS NULL THEN 0 ELSE 1 END')
            ->latest()
            ->limit(6)
            ->get()
        : collect();
    $navUnreadMail = ($currentUser && Schema::hasTable('mail_messages'))
        ? \App\Models\MailMessage::where('owner_id', $currentUser->id)->where('folder', 'inbox')->where('is_unread', true)->count()
        : 0;
    $navUnreadChats = ($currentUser && Schema::hasTable('chat_participants') && Schema::hasTable('chat_messages'))
        ? \App\Models\ChatParticipant::where('user_id', $currentUser->id)
            ->where(function ($q) use ($currentUser) {
                $q->where('marked_unread', true)
                    ->orWhereHas('conversation.messages', function ($mq) use ($currentUser) {
                        $mq->where('sender_id', '!=', $currentUser->id)
                            ->whereRaw('chat_messages.created_at > COALESCE(chat_participants.last_read_at, "1970-01-01 00:00:00")');
                    });
            })
            ->count()
        : 0;
    $totalBadgeAlerts = $navPendingComments + $navUnreadContacts + $navUnreadWorkspaceNotifications;

    $isContentActive = Request::is('admin/posts*') || Request::is('admin/categories*') || Request::is('admin/tags*') || Request::is('admin/pages*') || Request::is('admin/comments*') || Request::is('admin/contacts*');
    $isAppearanceActive = Request::is('admin/menus*') || Request::is('admin/widgets*');
    $isAppsActive = Request::is('admin/chat*') || Request::is('admin/mail*') || Request::is('admin/notifications*');
    $isMarketingActive = Request::is('admin/seo*') || Request::is('admin/newsletter*') || Request::is('admin/monetization*');
    $isAdminGroupActive = Request::is('admin/settings*') || Request::is('admin/system*') || Request::is('admin/backups*') || Request::is('admin/audit-logs*');

    $adminTimezone = config('app.timezone', 'UTC');
    $adminDateFormat = config('app.cms_date_format', 'M d, Y');
    $adminTimeFormat = config('app.cms_time_format', 'h:i A');
    $adminInitialClock = now()->format($adminDateFormat . ' • ' . $adminTimeFormat);

    $adminHasSettingsTable = Schema::hasTable('settings');
    $adminSiteName = $adminHasSettingsTable ? (\App\Models\Setting::getValue('site_name') ?: 'Enterprise CMS') : 'Enterprise CMS';
    $adminBrandName = $adminHasSettingsTable ? (\App\Models\Setting::getValue('brand_name') ?: 'XIVIG ELITE OS') : 'XIVIG ELITE OS';
    $adminBrandLogo = $adminHasSettingsTable ? (\App\Models\Setting::getValue('brand_logo') ?: asset('assets/logo.png')) : asset('assets/logo.png');
    $adminAccentColor = $adminHasSettingsTable ? (\App\Models\Setting::getValue('accent_color') ?: '#4059E8') : '#4059E8';
    $adminLocale = $adminHasSettingsTable ? (\App\Models\Setting::getValue('app_locale') ?: 'en') : 'en';
    $adminDemoRole = $adminHasSettingsTable ? (\App\Models\Setting::getValue('shell_demo_role') ?: 'admin') : 'admin';
    $adminPermissionPolicy = $adminHasSettingsTable ? (\App\Models\Setting::getValue('shell_permission_policy') ?: 'hide') : 'hide';
    $adminUnsavedGuard = $adminHasSettingsTable ? (\App\Models\Setting::getValue('unsaved_guard_enabled', '1') === '1') : true;
@endphp
<!DOCTYPE html>
<html lang="{{ $adminLocale }}" dir="{{ $adminLocale === 'ar' ? 'rtl' : 'ltr' }}">
<head>
    <script>
        window.XIVIG_ROOT = "{{ asset('') }}";
        window.XIVIG_STATIC_DATA = { "routes-manifest.json": [] };
    </script>
    @yield('head_scripts')
    <meta charset="UTF-8">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', 'Admin Dashboard') | {{ $adminSiteName }}</title>
    <meta name="description" content="Enterprise Laravel Blog CMS powered by XIVIG modular admin UI.">
    <link rel="apple-touch-icon" sizes="180x180" href="{{ asset('assets/apple-touch-icon.png') }}" />
    <link rel="icon" type="image/png" sizes="32x32" href="{{ asset('assets/favicon-32x32.png') }}" />
    <link rel="icon" type="image/png" sizes="16x16" href="{{ asset('assets/favicon-16x16.png') }}" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#4059E8" />
    <script>
        (function() {
            var root = document.documentElement;
            root.classList.add('xv-no-transitions');
            setTimeout(function() { root.classList.remove('xv-no-transitions'); }, 1500);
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
                root.setAttribute('data-bs-theme', effectiveTheme);
                root.style.colorScheme = effectiveTheme;

                const sidebarMode = (studio && studio.sidebarMode) || localStorage.getItem(k('xivig-sidebar-mode')) || 'auto';
                const effectiveSidebar = sidebarMode === 'auto' ? effectiveTheme : sidebarMode;
                root.setAttribute('data-sidebar', effectiveSidebar);

                const radius = (studio && studio.radius) || localStorage.getItem(k('xivig-radius-preset')) || 'balanced';
                root.setAttribute('data-radius', radius);

                const surface = (studio && studio.surface) || localStorage.getItem(k('xivig-surface-contrast')) || 'subtle';
                root.setAttribute('data-surface', surface);

                const font = (studio && studio.fontFamily) || 'inter';
                root.setAttribute('data-font', font);

                const density = (studio && studio.density) || 'comfortable';
                root.setAttribute('data-density', density);

                const rawSidebarLayout = (studio && studio.sidebarLayout) || 'expanded';
                const sidebarLayout = rawSidebarLayout === 'collapsed' ? 'icon-only' : rawSidebarLayout === 'wide' ? 'expanded' : rawSidebarLayout;
                root.setAttribute('data-sidebar-layout', sidebarLayout);

                const collapsedKey = k('xivig_sidebar_collapsed_v1');
                if (window.innerWidth >= 1200 && sidebarLayout !== 'icon-only' && localStorage.getItem(collapsedKey) === 'true') {
                    root.classList.add('sidebar--collapsed');
                }

                const menuIcon = (studio && studio.menuIcon) || localStorage.getItem(k('xivig-menu-icon')) || 'menu-icon-1';
                root.setAttribute('data-menu-icon', menuIcon);

                const sidebarPosition = (studio && studio.sidebarPosition) || 'fixed';
                root.setAttribute('data-sidebar-position', sidebarPosition);

                const headerStyle = (studio && studio.headerStyle) || 'glass';
                root.setAttribute('data-header', headerStyle);

                const headerPosition = (studio && studio.headerPosition) || 'fixed';
                root.setAttribute('data-header-position', headerPosition);

                const direction = @json($adminLocale === 'ar' ? 'rtl' : 'ltr') || ((studio && studio.direction) === 'rtl' ? 'rtl' : 'ltr');
                root.setAttribute('dir', direction);

                const cardShadow = (studio && studio.cardShadow) || 'subtle';
                root.setAttribute('data-card-shadow', cardShadow);

                const componentStyle = (studio && studio.componentStyle) || 'elevated';
                root.setAttribute('data-component-style', componentStyle);

                const serverAccent = @json($adminAccentColor);
                const savedAccent = (serverAccent && serverAccent !== '#4059E8')
                    ? serverAccent
                    : ((studio && studio.accentColor) || localStorage.getItem(k('xivig-accent-color')) || '#4059E8');
                if (savedAccent && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(savedAccent)) {
                    var hex = savedAccent.slice(1);
                    if (hex.length === 3) hex = hex.split('').map(function(x) { return x + x; }).join('');
                    var num = parseInt(hex, 16);
                    var rgb = ((num >> 16) & 255) + ', ' + ((num >> 8) & 255) + ', ' + (num & 255);
                    root.style.setProperty('--xv-brand', savedAccent);
                    root.style.setProperty('--xv-brand-rgb', rgb);
                    root.style.setProperty('--elite-primary-rgb', rgb);
                    root.style.setProperty('--elite-primary', savedAccent);
                    root.style.setProperty('--xivig-primary', savedAccent);
                    root.style.setProperty('--primary-accent', savedAccent);
                    root.style.setProperty('--primary-hover', savedAccent);
                    root.style.setProperty('--bs-primary', savedAccent);
                }

                const savedScale = (studio && studio.typographyScale) || localStorage.getItem('xivig-typography-scale');
                if (savedScale && savedScale !== '100' && ['92', '100', '108'].includes(String(savedScale))) {
                    root.style.fontSize = savedScale + '%';
                }
            } catch (e) {}
        })();
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" crossorigin="anonymous" media="print" onload="this.media='all'">
    <noscript>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" crossorigin="anonymous">
    </noscript>
    <link rel="stylesheet" href="{{ asset('assets/main.css') }}">
    <style>
        /* Ensure existing admin subpage cards & tables harmonize with XIVIG light/dark themes */
        .main .card {
            border-radius: var(--xv-radius-lg, 1rem);
            border: 1px solid var(--border-color, rgba(148, 163, 184, 0.18));
        }
        [data-bs-theme="dark"] .main .bg-white,
        [data-bs-theme="dark"] .main .card.bg-white {
            background-color: var(--card-bg, #14161D) !important;
            color: var(--text-main, #F3F4F6);
        }
        [data-bs-theme="dark"] .main .bg-light,
        [data-bs-theme="dark"] .main .bg-light-subtle {
            background-color: var(--bg-subtle, rgba(255, 255, 255, 0.04)) !important;
            color: var(--text-main, #F3F4F6);
        }
        [data-bs-theme="dark"] .main .text-dark {
            color: var(--text-main, #F3F4F6) !important;
        }
        [data-bs-theme="dark"] .main .table-light {
            --bs-table-bg: rgba(255, 255, 255, 0.04);
            --bs-table-color: #CBD5E1;
            border-color: rgba(255, 255, 255, 0.08);
        }
        [data-bs-theme="dark"] .main .list-group-item {
            background-color: transparent;
            color: var(--text-main, #F3F4F6);
            border-color: rgba(255, 255, 255, 0.08);
        }
        [data-bs-theme="dark"] .main .media-card,
        [data-bs-theme="dark"] .main .folder-card,
        [data-bs-theme="dark"] .main .menu-item-card {
            background-color: var(--card-bg, #14161D);
            border-color: rgba(255, 255, 255, 0.08);
            color: var(--text-main, #F3F4F6);
        }
        /* Elite Edit Action Pill */
        .btn-elite-edit {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 0.38rem;
            padding: 0.36rem 0.85rem;
            border-radius: 999px;
            font-size: 0.76rem;
            font-weight: 700;
            line-height: 1.25;
            letter-spacing: 0.01em;
            text-decoration: none;
            white-space: nowrap;
            color: var(--xv-brand, #4059E8);
            background: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.10);
            border: 1px solid rgba(var(--xv-brand-rgb, 64, 89, 232), 0.28);
            transition: transform 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
        }
        .btn-elite-edit:hover,
        .btn-elite-edit:focus-visible {
            color: #ffffff !important;
            background: var(--xv-brand, #4059E8);
            border-color: var(--xv-brand, #4059E8);
            box-shadow: 0 6px 14px rgba(var(--xv-brand-rgb, 64, 89, 232), 0.28);
            transform: translateY(-1px);
        }
        .btn-elite-edit:active {
            transform: translateY(0);
        }
        [data-bs-theme="dark"] .btn-elite-edit {
            color: #c7d2fe;
            background: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.18);
            border-color: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.42);
        }
        .btn-elite-icon {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 30px;
            height: 30px;
            padding: 0;
            flex-shrink: 0;
            aspect-ratio: 1 / 1;
            border-radius: 50%;
            font-size: 0.8rem;
            color: var(--xv-muted, #64748b);
            background: rgba(148, 163, 184, 0.10);
            border: 1px solid rgba(148, 163, 184, 0.22);
            text-decoration: none;
            transition: all 0.16s ease;
        }
        .btn-elite-icon:hover {
            color: var(--xv-brand, #4059E8);
            background: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.12);
            border-color: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.35);
            transform: translateY(-1px);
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
            width: 36px;
            height: 36px;
        }
        .btn-icon-circle--sm {
            width: 30px;
            height: 30px;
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
        .page-header__fav-btn {
            width: 32px;
            height: 32px;
            padding: 0 !important;
        }
        @media (max-width: 767.98px) {
            .xv-pagination .page-link.xv-page-nav {
                width: 36px;
                height: 36px;
                padding: 0;
                border-radius: 50% !important;
            }
        }
        .xv-pagination {
            gap: 0.38rem;
            flex-wrap: wrap;
            align-items: center;
        }
        .xv-pagination .page-link {
            border-radius: 999px !important;
            min-width: 36px;
            height: 36px;
            padding: 0 0.72rem;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 0.82rem;
            font-weight: 600;
            color: var(--text-main, #334155);
            background-color: var(--card-bg, #ffffff);
            border: 1px solid rgba(148, 163, 184, 0.28);
            box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
            transition: transform 0.14s ease, border-color 0.14s ease, background-color 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;
        }
        .xv-pagination .page-link:hover:not(.xv-page-ellipsis) {
            color: var(--xv-brand, #4059E8);
            border-color: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.45);
            background-color: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.08);
            transform: translateY(-1px);
        }
        .xv-pagination .page-item.active .page-link {
            color: #ffffff;
            background-color: var(--xv-brand, #4059E8);
            border-color: var(--xv-brand, #4059E8);
            box-shadow: 0 6px 14px -4px rgba(var(--xv-brand-rgb, 64, 89, 232), 0.45);
            font-weight: 700;
        }
        .xv-pagination .page-item.disabled .page-link {
            color: #94a3b8;
            background-color: rgba(148, 163, 184, 0.08);
            border-color: rgba(148, 163, 184, 0.18);
            box-shadow: none;
            opacity: 0.65;
        }
        .xv-pagination .xv-page-nav {
            padding: 0 0.9rem;
        }
        .xv-pagination .xv-page-ellipsis {
            border-color: transparent;
            background: transparent;
            box-shadow: none;
            min-width: 28px;
            padding: 0 0.35rem;
        }
        [data-bs-theme="dark"] .xv-pagination .page-link {
            color: #cbd5e1;
            background-color: rgba(30, 41, 59, 0.72);
            border-color: rgba(148, 163, 184, 0.2);
        }
        [data-bs-theme="dark"] .xv-pagination .page-item.disabled .page-link {
            color: #64748b;
            background-color: rgba(15, 23, 42, 0.45);
        }
        /* Balanced 3-zone header & desktop hover menus */
        .header__container {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
        }
        @media (min-width: 768px) {
            .header__container {
                display: grid !important;
                grid-template-columns: 1fr auto 1fr;
                align-items: center;
                gap: 1rem;
            }
            .header__left {
                justify-self: start;
                min-width: 0;
            }
            .header__center {
                justify-self: center;
            }
            .header__right {
                justify-self: end;
                flex-shrink: 0;
            }
        }
        .header__menu-toggle,
        .header__action-btn {
            flex-shrink: 0 !important;
            width: 38px !important;
            height: 38px !important;
            border-radius: 50% !important;
        }
        .header__search-wrapper {
            max-width: 240px;
        }
        .header__user-btn--icon-only {
            width: 38px !important;
            height: 38px !important;
            padding: 0 !important;
            border-radius: 50% !important;
            justify-content: center;
            gap: 0 !important;
        }
        .header__hover-dropdown > .dropdown-menu {
            margin-top: 0.35rem;
        }
        @media (min-width: 992px) and (hover: hover) {
            .header__hover-dropdown::after {
                content: '';
                position: absolute;
                left: 0;
                right: 0;
                top: 100%;
                height: 10px;
            }
            .sidebar__item--has-dropdown:hover > .sidebar__submenu-wrapper {
                grid-template-rows: 1fr;
                margin-bottom: 4px;
            }
            .sidebar__item--has-dropdown:hover > .sidebar__link::after {
                transform: translateY(-50%) rotate(180deg);
            }
        }
        /* Keep modals & alerts above fixed header (z: 1500) and sidebar (z: 2000/3000) */
        .modal-backdrop {
            z-index: 3040 !important;
        }
        .modal {
            z-index: 3050 !important;
        }
        .swal2-container {
            z-index: 3060 !important;
        }
    </style>
    @yield('styles')
</head>
<body class="d-flex flex-column min-vh-100">
    <a class="skip-link" href="#main-content">Skip to main content</a>

    <header class="header">
        <div class="header__container">
            <div class="header__left">
                <button type="button" class="header__menu-toggle menu-icon" aria-label="Toggle Sidebar" aria-controls="sidebar" aria-expanded="false">
                    <i class="bi bi-list" aria-hidden="true"></i>
                </button>
                <div class="header__search d-none d-lg-block">
                    <div class="header__search-wrapper">
                        <i class="bi bi-search header__search-icon" aria-hidden="true"></i>
                        <input type="text" class="header__search-input" id="headerGlobalSearchInput" data-i18n="nav.searchPlaceholder" data-i18n-placeholder placeholder="Search... (Ctrl+K)" aria-label="Search pages and commands" autocomplete="off">
                        <kbd class="header__kbd d-none d-xl-inline-block">⌘K</kbd>
                    </div>
                </div>
                <button type="button" class="header__action-btn d-lg-none" id="mobileSearchTrigger" aria-label="Search pages" title="Search pages (Ctrl+K)">
                    <i class="bi bi-search" aria-hidden="true"></i>
                </button>
            </div>

            <div class="header__center d-none d-md-flex align-items-center justify-content-center">
                <a href="{{ url('/') }}" target="_blank" rel="noopener noreferrer" class="header__showcase-btn btn btn-sm rounded-pill px-3.5 py-1.5 extra-small fw-bold d-inline-flex align-items-center gap-2 text-white shadow-sm text-nowrap" title="View Live Site">
                    <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                    <span>View Live Site</span>
                    <span class="badge bg-white text-primary rounded-pill px-1.5 py-0.5 fw-bold" style="font-size: 9px; letter-spacing: 0.5px;">LIVE</span>
                </a>
            </div>

            <div class="header__right">
                <div class="header__actions d-flex align-items-center gap-2 flex-nowrap flex-shrink-0">
                    <button type="button" class="header__action-btn header__theme-toggle flex-shrink-0" id="header-theme-toggle" aria-label="Toggle Theme" title="Toggle Dark/Light Mode">
                        <i class="bi bi-moon-stars theme-icon-dark" aria-hidden="true"></i>
                        <i class="bi bi-sun theme-icon-light d-none" aria-hidden="true"></i>
                    </button>

                    <button type="button" class="header__action-btn" data-bs-toggle="offcanvas" data-bs-target="#rightSidebar" aria-label="Open Layout Settings" title="Layout Settings">
                        <i class="bi bi-gear" aria-hidden="true"></i>
                    </button>

                    <div class="dropdown header__dropdown header__hover-dropdown position-relative">
                        <button type="button" class="header__action-btn header__action-btn--badge" data-bs-toggle="dropdown" aria-label="Notifications" aria-expanded="false">
                            <i class="bi bi-bell" aria-hidden="true"></i>
                            <span id="header-notification-badge" class="badge rounded-pill bg-danger position-absolute top-0 start-100 translate-middle {{ $totalBadgeAlerts > 0 ? '' : 'd-none' }}">
                                {{ $totalBadgeAlerts }}
                                <span class="visually-hidden">notifications</span>
                            </span>
                        </button>

                        <div class="dropdown-menu dropdown-menu-end header__dropdown-menu shadow p-0" style="min-width: 340px; max-width: 380px;">
                            <div class="d-flex align-items-center justify-content-between px-3 py-2 border-bottom">
                                <div class="d-flex align-items-center gap-2">
                                    <span class="fw-semibold small text-body">Notifications</span>
                                    <span id="headerBellUnreadSummary" class="badge rounded-pill {{ $totalBadgeAlerts > 0 ? 'bg-danger-subtle text-danger' : 'bg-secondary-subtle text-secondary' }}">
                                        {{ $totalBadgeAlerts }} unread
                                    </span>
                                </div>
                                <div class="d-flex align-items-center gap-2">
                                    <button type="button" id="headerBellMarkAllReadBtn" class="btn btn-link btn-sm p-0 text-decoration-none small {{ $navUnreadWorkspaceNotifications > 0 ? '' : 'd-none' }}">Mark all read</button>
                                    <a href="{{ route('admin.notifications.index') }}" class="small text-decoration-none fw-medium">View all</a>
                                </div>
                            </div>

                            <div id="headerNotificationItems" style="max-height: 280px; overflow-y: auto;">
                                @forelse($navRecentNotifications as $notif)
                                    @php
                                        $notifTone = match($notif->severity) {
                                            'danger' => 'danger',
                                            'warning' => 'warning',
                                            'success' => 'success',
                                            'info' => 'info',
                                            default => 'primary',
                                        };
                                        $notifIsUnread = $notif->read_at === null;
                                    @endphp
                                    <a class="dropdown-item header__dropdown-item align-items-start gap-2 px-3 py-2 border-bottom {{ $notifIsUnread ? 'bg-primary bg-opacity-10' : '' }}" href="{{ $notif->action_url ?: route('admin.notifications.index') }}" style="white-space: normal;">
                                        <div class="header__dropdown-icon rounded-circle bg-{{ $notifTone }} bg-opacity-15 text-{{ $notifTone }} d-flex align-items-center justify-content-center flex-shrink-0 mt-1" style="width: 34px; height: 34px;">
                                            <i class="bi {{ $notif->icon ?: 'bi-bell-fill' }}" aria-hidden="true"></i>
                                        </div>
                                        <div class="header__dropdown-info flex-grow-1 min-w-0">
                                            <div class="d-flex align-items-center justify-content-between gap-2">
                                                <span class="header__dropdown-title text-truncate fw-semibold">{{ $notif->title }}</span>
                                                @if($notifIsUnread)
                                                    <span class="badge rounded-pill bg-primary flex-shrink-0" style="font-size: 0.65rem;">New</span>
                                                @endif
                                            </div>
                                            <div class="header__dropdown-text text-muted small text-wrap">{{ \Illuminate\Support\Str::limit($notif->message, 90) }}</div>
                                            <div class="text-muted" style="font-size: 0.72rem;">{{ $notif->category }} &bull; {{ $notif->created_at?->diffForHumans() ?? 'Just now' }}</div>
                                        </div>
                                    </a>
                                @empty
                                    <div class="px-3 py-3 text-center text-muted small border-bottom">
                                        <i class="bi bi-check2-circle d-block fs-5 mb-1"></i>
                                        No workspace alerts yet.
                                    </div>
                                @endforelse
                            </div>

                            <div class="dropdown-header py-1 small text-uppercase">CMS Queue Summary</div>
                            <a class="dropdown-item header__dropdown-item py-2" href="{{ url('/admin/comments') }}">
                                <div class="header__dropdown-icon rounded-circle bg-warning bg-opacity-15 text-warning d-flex align-items-center justify-content-center flex-shrink-0" style="width: 32px; height: 32px;">
                                    <i class="bi bi-chat-left-text-fill" aria-hidden="true"></i>
                                </div>
                                <div class="header__dropdown-info">
                                    <span class="header__dropdown-title"><span id="headerBellPendingComments">{{ $navPendingComments }}</span> Pending Comments</span>
                                    <small class="header__dropdown-text text-muted">Awaiting moderation review</small>
                                </div>
                            </a>
                            <a class="dropdown-item header__dropdown-item py-2" href="{{ route('admin.contacts.index') }}">
                                <div class="header__dropdown-icon rounded-circle bg-primary bg-opacity-15 text-primary d-flex align-items-center justify-content-center flex-shrink-0" style="width: 32px; height: 32px;">
                                    <i class="bi bi-envelope-open-fill" aria-hidden="true"></i>
                                </div>
                                <div class="header__dropdown-info">
                                    <span class="header__dropdown-title"><span id="headerBellUnreadContacts">{{ $navUnreadContacts }}</span> Unread Messages</span>
                                    <small class="header__dropdown-text text-muted">Public contact inquiries</small>
                                </div>
                            </a>
                            <a class="dropdown-item header__dropdown-item py-2" href="{{ route('admin.notifications.index') }}">
                                <div class="header__dropdown-icon rounded-circle bg-info bg-opacity-15 text-info d-flex align-items-center justify-content-center flex-shrink-0" style="width: 32px; height: 32px;">
                                    <i class="bi bi-bell-fill" aria-hidden="true"></i>
                                </div>
                                <div class="header__dropdown-info">
                                    <span class="header__dropdown-title"><span id="headerBellWorkspaceCount">{{ $navUnreadWorkspaceNotifications }}</span> Workspace Alerts</span>
                                    <small class="header__dropdown-text text-muted">Open Notifications Center</small>
                                </div>
                            </a>
                            <a class="dropdown-item header__dropdown-item py-2" href="{{ url('/admin/newsletter') }}">
                                <div class="header__dropdown-icon rounded-circle bg-success bg-opacity-15 text-success d-flex align-items-center justify-content-center flex-shrink-0" style="width: 32px; height: 32px;">
                                    <i class="bi bi-people-fill" aria-hidden="true"></i>
                                </div>
                                <div class="header__dropdown-info">
                                    <span class="header__dropdown-title">{{ $navSubscribersCount }} Subscribers</span>
                                    <small class="header__dropdown-text text-muted">Active newsletter audience</small>
                                </div>
                            </a>
                        </div>
                    </div>
                </div>

                <div class="dropdown header__user header__hover-dropdown position-relative">
                    <button type="button" class="header__user-btn header__user-btn--icon-only" data-bs-toggle="dropdown" aria-label="User account menu" title="{{ $userName }}" aria-expanded="false">
                        @if($userAvatarUrl)
                            <img src="{{ $userAvatarUrl }}" alt="{{ $userName }}" class="rounded-circle object-fit-cover flex-shrink-0" width="34" height="34" style="width: 34px; height: 34px;">
                        @else
                            <div class="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold flex-shrink-0" style="width: 34px; height: 34px; font-size: 0.8rem;">
                                {{ $userInitials }}
                            </div>
                        @endif
                    </button>
                    <ul class="dropdown-menu dropdown-menu-end header__dropdown-menu shadow">
                        <li class="px-3 py-2 border-bottom">
                            <div class="fw-bold small text-main">{{ $userName }}</div>
                            <div class="extra-small text-muted text-truncate">{{ $currentUser?->email }}</div>
                        </li>
                        <li><a class="dropdown-item" href="{{ route('admin.profile.index') }}"><i class="bi bi-person-circle me-2"></i> My Profile</a></li>
                        <li><a class="dropdown-item" href="{{ route('admin.chat.index') }}"><i class="bi bi-chat-dots me-2"></i> Team Chat</a></li>
                        <li><a class="dropdown-item" href="{{ route('admin.mail.inbox') }}"><i class="bi bi-envelope me-2"></i> Mail Inbox @if($navUnreadMail > 0)<span class="badge bg-primary rounded-pill ms-auto">{{ $navUnreadMail }}</span>@endif</a></li>
                        <li><a class="dropdown-item" href="{{ route('admin.notifications.index') }}"><i class="bi bi-bell me-2"></i> Notifications @if($navUnreadWorkspaceNotifications > 0)<span class="badge bg-danger rounded-pill ms-auto">{{ $navUnreadWorkspaceNotifications }}</span>@endif</a></li>
                        <li><a class="dropdown-item" href="{{ url('/admin/users') }}"><i class="bi bi-people me-2"></i> Users &amp; Roles</a></li>
                        <li><a class="dropdown-item" href="{{ url('/admin/settings') }}"><i class="bi bi-gear me-2"></i> Global Settings</a></li>
                        <li><a class="dropdown-item" href="{{ route('admin.backups.index') }}"><i class="bi bi-database-check me-2"></i> Database Backups</a></li>
                        <li><a class="dropdown-item" href="{{ route('admin.audit_logs.index') }}"><i class="bi bi-journal-check me-2"></i> Audit Logs</a></li>
                        <li><a class="dropdown-item" href="{{ url('/admin/system') }}"><i class="bi bi-cpu me-2"></i> System Health</a></li>
                        <li><button type="button" class="dropdown-item" id="headerShortcutsHelpBtn"><i class="bi bi-keyboard me-2"></i> Keyboard Shortcuts</button></li>
                        <li><hr class="dropdown-divider my-1"></li>
                        <li>
                            <form method="POST" action="{{ route('logout') }}">
                                @csrf
                                <button type="submit" class="dropdown-item text-danger">
                                    <i class="bi bi-box-arrow-right me-2"></i> Log Out
                                </button>
                            </form>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    </header>

    <aside class="sidebar" id="sidebar" aria-label="Primary navigation">
        <div class="sidebar__brand">
            <a href="{{ route('admin.dashboard') }}" class="sidebar__brand-wrapper text-decoration-none">
                <img decoding="async" src="{{ $adminBrandLogo }}" alt="{{ $adminBrandName }}" width="32" height="32" class="sidebar__logo" id="sidebarBrandLogo" />
                <div class="sidebar__brand-info d-flex align-items-center gap-2">
                    <span class="sidebar__title mb-0" id="sidebarBrandTitle">{{ $adminBrandName }}</span>
                    <span class="sidebar__version-tag">XIVIG UI</span>
                </div>
            </a>
            <button type="button" class="sidebar__close d-xl-none" id="sidebar-close" aria-label="Close navigation">
                <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
        </div>

        <nav class="sidebar__nav custom-scroll">
            <div class="sidebar__quick-links d-none" id="sidebar-quick-links" aria-label="Pinned and recent pages"></div>
            <div class="sidebar__section-header d-flex align-items-center justify-content-between">
                <span>WORKSPACE</span>
                <div class="d-flex align-items-center gap-1">
                    <span class="badge rounded-pill extra-small fw-semibold d-none" id="sidebarRoleBadge"></span>
                    <button type="button" class="btn btn-link p-0 text-muted text-decoration-none sidebar__collapse-all-btn" id="sidebarCollapseAllBtn" title="Expand / Collapse All Groups" aria-label="Toggle expand or collapse all navigation groups">
                        <i class="bi bi-arrows-collapse" aria-hidden="true"></i>
                    </button>
                </div>
            </div>

            <ul class="sidebar__menu" id="accordion-menu">
                <li class="sidebar__item {{ Request::is('admin') ? 'active' : '' }}" @if(Request::is('admin')) data-laravel-active="true" @endif>
                    <a href="{{ route('admin.dashboard') }}" class="sidebar__link {{ Request::is('admin') ? 'active' : '' }}" @if(Request::is('admin')) data-laravel-active="true" aria-current="page" @endif>
                        <span class="sidebar__icon bi bi-speedometer2"></span>
                        <span class="sidebar__text">Dashboard</span>
                    </a>
                </li>

                <li class="sidebar__item sidebar__item--has-dropdown {{ $isContentActive ? 'show is-ancestor-active' : '' }}" @if($isContentActive) data-laravel-active="true" @endif>
                    <a href="#" class="sidebar__link" aria-expanded="{{ $isContentActive ? 'true' : 'false' }}">
                        <span class="sidebar__icon bi bi-journal-text"></span>
                        <span class="sidebar__text">Content</span>
                    </a>
                    <div class="sidebar__submenu-wrapper">
                        <ul class="sidebar__submenu">
                            <li class="sidebar__sub-item {{ Request::is('admin/posts*') && !Request::is('admin/posts/create') ? 'active' : '' }}"><a href="{{ url('/admin/posts') }}" class="sidebar__sub-link {{ Request::is('admin/posts*') && !Request::is('admin/posts/create') ? 'active' : '' }}" @if(Request::is('admin/posts*') && !Request::is('admin/posts/create')) data-laravel-active="true" @endif>Posts</a></li>
                            <li class="sidebar__sub-item {{ Request::is('admin/posts/create') ? 'active' : '' }}"><a href="{{ route('admin.posts.create') }}" class="sidebar__sub-link {{ Request::is('admin/posts/create') ? 'active' : '' }}" @if(Request::is('admin/posts/create')) data-laravel-active="true" @endif>New Post</a></li>
                            <li class="sidebar__sub-item {{ Request::is('admin/categories*') ? 'active' : '' }}"><a href="{{ url('/admin/categories') }}" class="sidebar__sub-link {{ Request::is('admin/categories*') ? 'active' : '' }}" @if(Request::is('admin/categories*')) data-laravel-active="true" @endif>Categories</a></li>
                            <li class="sidebar__sub-item {{ Request::is('admin/tags*') ? 'active' : '' }}"><a href="{{ url('/admin/tags') }}" class="sidebar__sub-link {{ Request::is('admin/tags*') ? 'active' : '' }}" @if(Request::is('admin/tags*')) data-laravel-active="true" @endif>Tags</a></li>
                            <li class="sidebar__sub-item {{ Request::is('admin/pages*') ? 'active' : '' }}"><a href="{{ url('/admin/pages') }}" class="sidebar__sub-link {{ Request::is('admin/pages*') ? 'active' : '' }}" @if(Request::is('admin/pages*')) data-laravel-active="true" @endif>Pages</a></li>
                            <li class="sidebar__sub-item {{ Request::is('admin/comments*') ? 'active' : '' }}"><a href="{{ url('/admin/comments') }}" class="sidebar__sub-link {{ Request::is('admin/comments*') ? 'active' : '' }}" @if(Request::is('admin/comments*')) data-laravel-active="true" @endif>Comments @if($navPendingComments > 0)<span class="badge rounded-pill bg-warning text-dark ms-auto">{{ $navPendingComments }}</span>@endif</a></li>
                            <li class="sidebar__sub-item {{ Request::is('admin/contacts*') ? 'active' : '' }}"><a href="{{ route('admin.contacts.index') }}" class="sidebar__sub-link {{ Request::is('admin/contacts*') ? 'active' : '' }}" @if(Request::is('admin/contacts*')) data-laravel-active="true" @endif>Contact Messages @if($navUnreadContacts > 0)<span class="badge rounded-pill bg-primary ms-auto">{{ $navUnreadContacts }}</span>@endif</a></li>
                        </ul>
                    </div>
                </li>

                <li class="sidebar__item {{ Request::is('admin/analytics*') ? 'active' : '' }}" @if(Request::is('admin/analytics*')) data-laravel-active="true" @endif>
                    <a href="{{ route('admin.analytics.index') }}" class="sidebar__link {{ Request::is('admin/analytics*') ? 'active' : '' }}" @if(Request::is('admin/analytics*')) data-laravel-active="true" aria-current="page" @endif>
                        <span class="sidebar__icon bi bi-bar-chart-line"></span>
                        <span class="sidebar__text">Post Analytics</span>
                    </a>
                </li>

                <li class="sidebar__item sidebar__item--has-dropdown {{ $isAppsActive ? 'show is-ancestor-active' : '' }}" @if($isAppsActive) data-laravel-active="true" @endif>
                    <a href="#" class="sidebar__link" aria-expanded="{{ $isAppsActive ? 'true' : 'false' }}">
                        <span class="sidebar__icon bi bi-grid"></span>
                        <span class="sidebar__text">Communications</span>
                    </a>
                    <div class="sidebar__submenu-wrapper">
                        <ul class="sidebar__submenu">
                            <li class="sidebar__sub-item {{ Request::is('admin/chat*') ? 'active' : '' }}">
                                <a href="{{ route('admin.chat.index') }}" class="sidebar__sub-link {{ Request::is('admin/chat*') ? 'active' : '' }}" @if(Request::is('admin/chat*')) data-laravel-active="true" @endif>
                                    Team Chat
                                    <span id="sidebarChatBadge" class="badge rounded-pill bg-primary ms-auto {{ $navUnreadChats > 0 ? '' : 'd-none' }}">{{ $navUnreadChats }}</span>
                                </a>
                            </li>
                            <li class="sidebar__sub-item {{ Request::is('admin/mail*') ? 'active' : '' }}">
                                <a href="{{ route('admin.mail.inbox') }}" class="sidebar__sub-link {{ Request::is('admin/mail*') ? 'active' : '' }}" @if(Request::is('admin/mail*')) data-laravel-active="true" @endif>
                                    Mail Inbox
                                    <span id="sidebarMailBadge" class="badge rounded-pill bg-primary ms-auto {{ $navUnreadMail > 0 ? '' : 'd-none' }}">{{ $navUnreadMail }}</span>
                                </a>
                            </li>
                            <li class="sidebar__sub-item {{ Request::is('admin/notifications*') ? 'active' : '' }}">
                                <a href="{{ route('admin.notifications.index') }}" class="sidebar__sub-link {{ Request::is('admin/notifications*') ? 'active' : '' }}" @if(Request::is('admin/notifications*')) data-laravel-active="true" @endif>
                                    Notifications
                                    <span id="sidebarNotifBadge" class="badge rounded-pill bg-danger ms-auto {{ $navUnreadWorkspaceNotifications > 0 ? '' : 'd-none' }}">{{ $navUnreadWorkspaceNotifications }}</span>
                                </a>
                            </li>
                        </ul>
                    </div>
                </li>

                <li class="sidebar__item sidebar__item--has-dropdown {{ Request::is('admin/media*') || Request::is('admin/galleries*') ? 'show is-ancestor-active' : '' }}" @if(Request::is('admin/media*') || Request::is('admin/galleries*')) data-laravel-active="true" @endif>
                    <a href="#" class="sidebar__link" aria-expanded="{{ Request::is('admin/media*') || Request::is('admin/galleries*') ? 'true' : 'false' }}">
                        <span class="sidebar__icon bi bi-images"></span>
                        <span class="sidebar__text">Media &amp; Studio</span>
                    </a>
                    <div class="sidebar__submenu-wrapper">
                        <ul class="sidebar__submenu">
                            <li class="sidebar__sub-item {{ Request::is('admin/media') || Request::is('admin/media/gallery*') ? 'active' : '' }}">
                                <a href="{{ route('admin.media.index') }}" class="sidebar__sub-link {{ Request::is('admin/media') ? 'active' : '' }}" @if(Request::is('admin/media')) data-laravel-active="true" @endif>Media Library</a>
                            </li>
                            <li class="sidebar__sub-item {{ Request::is('admin/galleries*') ? 'active' : '' }}">
                                <a href="{{ route('admin.galleries.index') }}" class="sidebar__sub-link {{ Request::is('admin/galleries*') ? 'active' : '' }}" @if(Request::is('admin/galleries*')) data-laravel-active="true" @endif>Galleries</a>
                            </li>
                            <li class="sidebar__sub-item {{ Request::is('admin/media/cropper*') ? 'active' : '' }}">
                                <a href="{{ route('admin.media.cropper') }}" class="sidebar__sub-link {{ Request::is('admin/media/cropper*') ? 'active' : '' }}" @if(Request::is('admin/media/cropper*')) data-laravel-active="true" @endif>Image Cropper</a>
                            </li>
                        </ul>
                    </div>
                </li>

                <li class="sidebar__item sidebar__item--has-dropdown {{ $isAppearanceActive ? 'show is-ancestor-active' : '' }}" data-demo-roles="admin,editor" @if($isAppearanceActive) data-laravel-active="true" @endif>
                    <a href="#" class="sidebar__link" aria-expanded="{{ $isAppearanceActive ? 'true' : 'false' }}">
                        <span class="sidebar__icon bi bi-palette2"></span>
                        <span class="sidebar__text">Appearance</span>
                    </a>
                    <div class="sidebar__submenu-wrapper">
                        <ul class="sidebar__submenu">
                            <li class="sidebar__sub-item {{ Request::is('admin/menus*') ? 'active' : '' }}"><a href="{{ url('/admin/menus') }}" class="sidebar__sub-link {{ Request::is('admin/menus*') ? 'active' : '' }}" @if(Request::is('admin/menus*')) data-laravel-active="true" @endif>Menus</a></li>
                            <li class="sidebar__sub-item {{ Request::is('admin/widgets*') ? 'active' : '' }}"><a href="{{ url('/admin/widgets') }}" class="sidebar__sub-link {{ Request::is('admin/widgets*') ? 'active' : '' }}" @if(Request::is('admin/widgets*')) data-laravel-active="true" @endif>Widgets</a></li>
                        </ul>
                    </div>
                </li>

                <li class="sidebar__item {{ Request::is('admin/users*') ? 'active' : '' }}" data-demo-roles="admin" @if(Request::is('admin/users*')) data-laravel-active="true" @endif>
                    <a href="{{ url('/admin/users') }}" class="sidebar__link {{ Request::is('admin/users*') ? 'active' : '' }}" @if(Request::is('admin/users*')) data-laravel-active="true" @endif>
                        <span class="sidebar__icon bi bi-people"></span>
                        <span class="sidebar__text">Users &amp; Roles</span>
                    </a>
                </li>

                <li class="sidebar__item {{ Request::is('admin/profile*') ? 'active' : '' }}" @if(Request::is('admin/profile*')) data-laravel-active="true" @endif>
                    <a href="{{ route('admin.profile.index') }}" class="sidebar__link {{ Request::is('admin/profile*') ? 'active' : '' }}" @if(Request::is('admin/profile*')) data-laravel-active="true" @endif>
                        <span class="sidebar__icon bi bi-person-circle"></span>
                        <span class="sidebar__text">My Profile</span>
                    </a>
                </li>

                <li class="sidebar__item sidebar__item--has-dropdown {{ $isMarketingActive ? 'show is-ancestor-active' : '' }}" data-demo-roles="admin,editor" @if($isMarketingActive) data-laravel-active="true" @endif>
                    <a href="#" class="sidebar__link" aria-expanded="{{ $isMarketingActive ? 'true' : 'false' }}">
                        <span class="sidebar__icon bi bi-megaphone"></span>
                        <span class="sidebar__text">Marketing</span>
                    </a>
                    <div class="sidebar__submenu-wrapper">
                        <ul class="sidebar__submenu">
                            <li class="sidebar__sub-item {{ Request::is('admin/seo') ? 'active' : '' }}"><a href="{{ url('/admin/seo') }}" class="sidebar__sub-link {{ Request::is('admin/seo') ? 'active' : '' }}" @if(Request::is('admin/seo')) data-laravel-active="true" @endif>SEO Manager</a></li>
                            <li class="sidebar__sub-item {{ Request::is('admin/seo/redirects*') ? 'active' : '' }}"><a href="{{ url('/admin/seo/redirects') }}" class="sidebar__sub-link {{ Request::is('admin/seo/redirects*') ? 'active' : '' }}" @if(Request::is('admin/seo/redirects*')) data-laravel-active="true" @endif>SEO Redirects</a></li>
                            <li class="sidebar__sub-item {{ Request::is('admin/newsletter*') ? 'active' : '' }}"><a href="{{ url('/admin/newsletter') }}" class="sidebar__sub-link {{ Request::is('admin/newsletter*') ? 'active' : '' }}" @if(Request::is('admin/newsletter*')) data-laravel-active="true" @endif>Newsletter</a></li>
                            <li class="sidebar__sub-item {{ Request::is('admin/monetization*') ? 'active' : '' }}"><a href="{{ route('admin.monetization.index') }}" class="sidebar__sub-link {{ Request::is('admin/monetization*') ? 'active' : '' }}" @if(Request::is('admin/monetization*')) data-laravel-active="true" @endif>Monetization</a></li>
                        </ul>
                    </div>
                </li>

                <li class="sidebar__item sidebar__item--has-dropdown {{ $isAdminGroupActive ? 'show is-ancestor-active' : '' }}" data-demo-roles="admin" @if($isAdminGroupActive) data-laravel-active="true" @endif>
                    <a href="#" class="sidebar__link" aria-expanded="{{ $isAdminGroupActive ? 'true' : 'false' }}">
                        <span class="sidebar__icon bi bi-gear"></span>
                        <span class="sidebar__text">Administration</span>
                    </a>
                    <div class="sidebar__submenu-wrapper">
                        <ul class="sidebar__submenu">
                            <li class="sidebar__sub-item {{ Request::is('admin/settings*') ? 'active' : '' }}"><a href="{{ url('/admin/settings') }}" class="sidebar__sub-link {{ Request::is('admin/settings*') ? 'active' : '' }}" @if(Request::is('admin/settings*')) data-laravel-active="true" @endif>Settings &amp; Time</a></li>
                            <li class="sidebar__sub-item {{ Request::is('admin/backups*') ? 'active' : '' }}"><a href="{{ route('admin.backups.index') }}" class="sidebar__sub-link {{ Request::is('admin/backups*') ? 'active' : '' }}" @if(Request::is('admin/backups*')) data-laravel-active="true" @endif>DB Backups</a></li>
                            <li class="sidebar__sub-item {{ Request::is('admin/audit-logs*') ? 'active' : '' }}"><a href="{{ route('admin.audit_logs.index') }}" class="sidebar__sub-link {{ Request::is('admin/audit-logs*') ? 'active' : '' }}" @if(Request::is('admin/audit-logs*')) data-laravel-active="true" @endif>Audit Logs</a></li>
                            <li class="sidebar__sub-item {{ Request::is('admin/system*') ? 'active' : '' }}"><a href="{{ url('/admin/system') }}" class="sidebar__sub-link {{ Request::is('admin/system*') ? 'active' : '' }}" @if(Request::is('admin/system*')) data-laravel-active="true" @endif>System Health</a></li>
                        </ul>
                    </div>
                </li>

                <li class="sidebar__item">
                    <a href="{{ url('/') }}" target="_blank" class="sidebar__link">
                        <span class="sidebar__icon bi bi-globe2"></span>
                        <span class="sidebar__text">Public Home</span>
                    </a>
                </li>

                <li class="sidebar__item mt-auto">
                    <a href="#" class="sidebar__link sidebar__link--logout text-danger" onclick="event.preventDefault(); document.getElementById('sidebarLogoutForm').submit();">
                        <span class="sidebar__icon bi bi-box-arrow-right"></span>
                        <span class="sidebar__text">Log Out</span>
                    </a>
                </li>
            </ul>
            <form id="sidebarLogoutForm" method="POST" action="{{ route('logout') }}" class="d-none">
                @csrf
            </form>
        </nav>

        <div class="sidebar__footer p-3 m-3 rounded-4">
            <div class="d-flex align-items-center justify-content-between mb-2">
                <div class="d-flex align-items-center gap-2">
                    <span class="pulse-beacon-emerald" aria-hidden="true"></span>
                    <span class="fw-bold sidebar__footer-title">CMS ENGINE</span>
                </div>
                <span class="badge rounded-pill fw-bold sidebar__footer-badge">LARAVEL 13</span>
            </div>
            <div class="d-flex justify-content-between mb-2 sidebar__footer-meta">
                <span>Published Articles</span>
                <strong>{{ $navPublishedCount }} / {{ $navTotalPosts }}</strong>
            </div>
            <div class="progress mb-3 sidebar__footer-progress">
                @php
                    $pubPct = $navTotalPosts > 0 ? min(100, round(($navPublishedCount / $navTotalPosts) * 100)) : 100;
                @endphp
                <div class="progress-bar rounded-pill" role="progressbar" aria-label="Published content ratio" aria-valuenow="{{ $pubPct }}" aria-valuemin="0" aria-valuemax="100" style="width: {{ $pubPct }}%;"></div>
            </div>
            <a href="{{ url('/') }}" class="btn btn-sm w-100 rounded-pill fw-semibold py-2 d-flex align-items-center justify-content-center gap-2 sidebar__footer-cta">
                <i class="bi bi-stars" aria-hidden="true"></i> Open Public Site
            </a>
        </div>
    </aside>

    <!-- Xivig Studio Theme Configurator Offcanvas -->
    <div class="settings-panel atelier-studio offcanvas offcanvas-end shadow" tabindex="-1" id="rightSidebar" aria-labelledby="xivigStudioLabel">
        <div class="atelier-header offcanvas-header">
            <div class="d-flex align-items-center gap-3">
                <span class="atelier-emblem">
                    <img decoding="async" src="{{ asset('assets/logo.png') }}" alt="XIVIG" width="26" height="26">
                </span>
                <div>
                    <h2 class="atelier-title h5 mb-1" id="xivigStudioLabel" data-i18n="studio.title">Xivig Studio</h2>
                    <div class="d-flex align-items-center gap-2">
                        <span class="atelier-live-pill"><span class="atelier-live-dot" aria-hidden="true"></span> Visual System</span>
                        <span class="atelier-subtitle mb-0">THEME CONFIGURATOR</span>
                    </div>
                </div>
            </div>
            <button type="button" class="atelier-close-btn" data-bs-dismiss="offcanvas" aria-label="Close">
                <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
        </div>

        <div class="atelier-body offcanvas-body custom-scroll">
            <div class="atelier-section mb-4">
                <div class="d-flex align-items-center justify-content-between mb-2">
                    <div class="atelier-section-title"><i class="bi bi-display me-1 text-primary" aria-hidden="true"></i> LIVE WORKSPACE PREVIEW</div>
                    <span class="atelier-active-label" id="studio-preview-summary">Light • Inter • Balanced</span>
                </div>
                <div class="studio-preview-card" id="studio-live-preview" aria-label="Live configuration preview">
                    <div class="studio-preview-shell">
                        <div class="studio-preview-shell__sidebar" id="studio-preview-sidebar">
                            <div class="studio-preview-shell__brand-dot"></div>
                            <div class="studio-preview-shell__nav-item active"><span class="studio-preview-nav-label"></span></div>
                            <div class="studio-preview-shell__nav-item"><span class="studio-preview-nav-label"></span></div>
                            <div class="studio-preview-shell__nav-item"><span class="studio-preview-nav-label"></span></div>
                        </div>
                        <div class="studio-preview-shell__main">
                            <div class="studio-preview-shell__header" id="studio-preview-header">
                                <span class="extra-small fw-semibold text-muted" style="font-size: 0.62rem;">Search ⌘K</span>
                                <span class="badge rounded-pill" style="background: var(--elite-primary-soft); color: var(--xv-brand); font-size: 0.58rem;">LIVE</span>
                            </div>
                            <div class="studio-preview-shell__content" id="studio-preview-content">
                                <div class="studio-preview-shell__card">
                                    <div>
                                        <div class="fw-bold text-main" id="studio-preview-specimen" style="font-size: 0.82rem; line-height: 1.1;">Aa 0123</div>
                                        <div class="text-muted" id="studio-preview-meta" style="font-size: 0.58rem;">Comfortable • Elevated</div>
                                    </div>
                                    <span class="studio-preview-btn">Action</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="atelier-section mb-4">
                <div class="d-flex align-items-center justify-content-between mb-2">
                    <div class="atelier-section-title"><i class="bi bi-grid-1x2 me-1 text-primary" aria-hidden="true"></i> LAYOUT PRESETS</div>
                    <span class="atelier-active-label" id="studio-preset-label">Porcelain Executive</span>
                </div>
                <div class="studio-preset-grid" role="group" aria-label="Layout Presets">
                    <button type="button" class="studio-preset-btn active" data-layout-preset="porcelain-executive" aria-pressed="true"><span class="preset-name">Porcelain Exec</span><span class="preset-meta">Light • Balanced • Subtle</span></button>
                    <button type="button" class="studio-preset-btn" data-layout-preset="obsidian-focus" aria-pressed="false"><span class="preset-name">Obsidian Focus</span><span class="preset-meta">Dark • Jakarta • Elevated</span></button>
                    <button type="button" class="studio-preset-btn" data-layout-preset="compact-analyst" aria-pressed="false"><span class="preset-name">Compact Analyst</span><span class="preset-meta">Compact • Sharp • Bordered</span></button>
                    <button type="button" class="studio-preset-btn" data-layout-preset="editorial-spacious" aria-pressed="false"><span class="preset-name">Editorial Airy</span><span class="preset-meta">Spacious • Static • Soft</span></button>
                </div>
            </div>

            <div class="atelier-section mb-4">
                <div class="d-flex align-items-center justify-content-between mb-2">
                    <div class="atelier-section-title"><i class="bi bi-sun me-1 text-primary" aria-hidden="true"></i> THEME ATMOSPHERE</div>
                    <div class="d-flex align-items-center gap-2">
                        <div class="atelier-active-label" id="atelier-atmosphere-label">Porcelain Couture</div>
                        <button type="button" class="studio-section-reset" data-reset-section="atmosphere" title="Reset theme mode" aria-label="Reset theme mode"><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i></button>
                    </div>
                </div>
                <div class="atelier-atmosphere-grid" role="group" aria-label="Theme Atmosphere">
                    <div class="atelier-atmosphere-tile active" data-atmosphere="light" role="button" tabindex="0" aria-pressed="true">
                        <div class="atelier-preview-mockup mockup-porcelain"><div class="mockup-header-bar"></div><div class="mockup-sidebar"></div><div class="mockup-body-lines"><span></span><span></span></div></div>
                        <div class="atelier-atmosphere-meta"><span class="atelier-atmosphere-name">Porcelain</span><span class="atelier-atmosphere-sub">Light Mode</span></div>
                    </div>
                    <div class="atelier-atmosphere-tile" data-atmosphere="dark" role="button" tabindex="0" aria-pressed="false">
                        <div class="atelier-preview-mockup mockup-noir"><div class="mockup-header-bar"></div><div class="mockup-body-lines"><span></span><span></span></div></div>
                        <div class="atelier-atmosphere-meta"><span class="atelier-atmosphere-name">Noir</span><span class="atelier-atmosphere-sub">Dark Mode</span></div>
                    </div>
                    <div class="atelier-atmosphere-tile" data-atmosphere="auto" role="button" tabindex="0" aria-pressed="false">
                        <div class="atelier-preview-mockup mockup-horizon"><div class="mockup-horizon-split"></div><div class="mockup-horizon-line"></div></div>
                        <div class="atelier-atmosphere-meta"><span class="atelier-atmosphere-name">Horizon</span><span class="atelier-atmosphere-sub">System Sync</span></div>
                    </div>
                </div>
            </div>

            <div class="atelier-section mb-4">
                <h6 class="atelier-section-heading">Sidebar Surface</h6>
                <div class="atelier-toggle-group btn-group w-100" role="group" aria-label="Sidebar Surface Mode">
                    <input type="radio" class="btn-check" name="sidebar-style-toggle" id="sidebar-auto-btn" value="auto" checked><label class="atelier-toggle-btn btn" for="sidebar-auto-btn">Match Theme</label>
                    <input type="radio" class="btn-check" name="sidebar-style-toggle" id="sidebar-light-btn" value="light"><label class="atelier-toggle-btn btn" for="sidebar-light-btn">Porcelain</label>
                    <input type="radio" class="btn-check" name="sidebar-style-toggle" id="sidebar-dark-btn" value="dark"><label class="atelier-toggle-btn btn" for="sidebar-dark-btn">Midnight</label>
                </div>
            </div>

            <div class="atelier-section mb-4">
                <div class="d-flex align-items-center justify-content-between mb-2">
                    <div class="atelier-section-title"><i class="bi bi-palette me-1 text-primary" aria-hidden="true"></i> SIGNATURE ACCENT HUE</div>
                    <div class="d-flex align-items-center gap-2">
                        <div class="atelier-active-label" id="atelier-accent-label">Luminous Indigo</div>
                        <button type="button" class="studio-section-reset" data-reset-section="accent" title="Reset accent color" aria-label="Reset accent color"><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i></button>
                    </div>
                </div>
                <div class="atelier-swatches-row">
                    <button type="button" class="atelier-swatch active" data-accent="#4059E8" data-name="Luminous Indigo" style="--swatch-color: #4059E8;" title="Luminous Indigo" aria-label="Luminous Indigo" aria-pressed="true"><i class="bi bi-check-lg" aria-hidden="true"></i></button>
                    <button type="button" class="atelier-swatch" data-accent="#0D9488" data-name="Emerald Teal" style="--swatch-color: #0D9488;" title="Emerald Teal" aria-label="Emerald Teal" aria-pressed="false"></button>
                    <button type="button" class="atelier-swatch" data-accent="#B45309" data-name="Amber Sovereign" style="--swatch-color: #B45309;" title="Amber Sovereign" aria-label="Amber Sovereign" aria-pressed="false"></button>
                    <button type="button" class="atelier-swatch" data-accent="#E11D48" data-name="Crimson Core" style="--swatch-color: #E11D48;" title="Crimson Core" aria-label="Crimson Core" aria-pressed="false"></button>
                    <button type="button" class="atelier-swatch" data-accent="#0284C7" data-name="Ocean Cyan" style="--swatch-color: #0284C7;" title="Ocean Cyan" aria-label="Ocean Cyan" aria-pressed="false"></button>
                    <button type="button" class="atelier-swatch" data-accent="#7C3AED" data-name="Amethyst Atelier" style="--swatch-color: #7C3AED;" title="Amethyst Atelier" aria-label="Amethyst Atelier" aria-pressed="false"></button>
                    <label class="atelier-swatch studio-custom-swatch" title="Custom Brand Color" aria-label="Custom Brand Accent Color"><input type="color" id="studio-custom-accent" value="#4059E8" aria-label="Pick custom accent hex color"></label>
                </div>
            </div>

            <div class="atelier-section mb-4">
                <div class="d-flex align-items-center justify-content-between mb-2">
                    <div class="atelier-section-title"><i class="bi bi-fonts me-1 text-primary" aria-hidden="true"></i> TYPEFACE &amp; SCALE</div>
                    <div class="d-flex align-items-center gap-2">
                        <span class="atelier-active-label" id="studio-font-label">Inter</span>
                        <button type="button" class="studio-section-reset" data-reset-section="typography" title="Reset typography settings" aria-label="Reset typography settings"><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i></button>
                    </div>
                </div>
                <div class="studio-font-grid mb-3" role="group" aria-label="Interface Typeface">
                    <button type="button" class="studio-font-card active" data-font-choice="inter" data-font-label="Inter" aria-pressed="true" style="font-family: 'Inter', sans-serif;"><span class="studio-font-specimen">Aa <span class="specimen-num">0123</span></span><span class="studio-font-name">Inter</span><span class="studio-font-desc">Balanced UI default</span></button>
                    <button type="button" class="studio-font-card" data-font-choice="jakarta" data-font-label="Plus Jakarta" aria-pressed="false" style="font-family: 'Plus Jakarta Sans', sans-serif;"><span class="studio-font-specimen">Aa <span class="specimen-num">0123</span></span><span class="studio-font-name">Jakarta Sans</span><span class="studio-font-desc">Crisp geometric display</span></button>
                    <button type="button" class="studio-font-card" data-font-choice="dmsans" data-font-label="DM Sans" aria-pressed="false" style="font-family: 'DM Sans', sans-serif;"><span class="studio-font-specimen">Aa <span class="specimen-num">0123</span></span><span class="studio-font-name">DM Sans</span><span class="studio-font-desc">Friendly modern grotesque</span></button>
                    <button type="button" class="studio-font-card" data-font-choice="ibmplex" data-font-label="IBM Plex Sans" aria-pressed="false" style="font-family: 'IBM Plex Sans', sans-serif;"><span class="studio-font-specimen">Aa <span class="specimen-num">0123</span></span><span class="studio-font-name">IBM Plex Sans</span><span class="studio-font-desc">Structured editorial</span></button>
                </div>
                <div class="atelier-type-segmented">
                    <button type="button" class="atelier-type-btn" data-scale="92" aria-pressed="false"><span class="type-name">Compact</span><span class="type-pct">(92%)</span></button>
                    <button type="button" class="atelier-type-btn active" data-scale="100" aria-pressed="true"><span class="type-name">Default</span><span class="type-pct">(100%)</span></button>
                    <button type="button" class="atelier-type-btn" data-scale="108" aria-pressed="false"><span class="type-name">Generous</span><span class="type-pct">(108%)</span></button>
                </div>
            </div>

            <div class="atelier-section mb-4">
                <div class="d-flex align-items-center justify-content-between mb-2">
                    <h6 class="atelier-section-heading mb-0">Layout Density</h6>
                    <button type="button" class="studio-section-reset" data-reset-section="density" title="Reset layout density" aria-label="Reset layout density"><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i> Reset</button>
                </div>
                <div class="atelier-toggle-group btn-group w-100 mb-3" role="group" aria-label="Interface Density">
                    <input type="radio" class="btn-check" name="studio-density-toggle" id="density-compact-btn" value="compact"><label class="atelier-toggle-btn btn" for="density-compact-btn">Compact</label>
                    <input type="radio" class="btn-check" name="studio-density-toggle" id="density-comfortable-btn" value="comfortable" checked><label class="atelier-toggle-btn btn" for="density-comfortable-btn">Comfortable</label>
                    <input type="radio" class="btn-check" name="studio-density-toggle" id="density-spacious-btn" value="spacious"><label class="atelier-toggle-btn btn" for="density-spacious-btn">Spacious</label>
                </div>

                <div class="d-flex align-items-center justify-content-between mb-2">
                    <h6 class="atelier-section-heading mb-0">Sidebar Customization</h6>
                    <button type="button" class="studio-section-reset" data-reset-section="sidebar" title="Reset sidebar settings" aria-label="Reset sidebar settings"><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i> Reset</button>
                </div>
                <div class="atelier-toggle-group btn-group w-100 mb-2" role="group" aria-label="Sidebar Layout Mode">
                    <input type="radio" class="btn-check" name="studio-sidebar-layout" id="sidebar-layout-compact" value="compact"><label class="atelier-toggle-btn btn" for="sidebar-layout-compact">Compact</label>
                    <input type="radio" class="btn-check" name="studio-sidebar-layout" id="sidebar-layout-expanded" value="expanded" checked><label class="atelier-toggle-btn btn" for="sidebar-layout-expanded">Expanded</label>
                    <input type="radio" class="btn-check" name="studio-sidebar-layout" id="sidebar-layout-icon-only" value="icon-only"><label class="atelier-toggle-btn btn" for="sidebar-layout-icon-only">Icon-Only</label>
                </div>
                <div class="atelier-toggle-group btn-group w-100 mb-3" role="group" aria-label="Sidebar Position">
                    <input type="radio" class="btn-check" name="studio-sidebar-position" id="sidebar-pos-fixed" value="fixed" checked><label class="atelier-toggle-btn btn" for="sidebar-pos-fixed">Fixed Sidebar</label>
                    <input type="radio" class="btn-check" name="studio-sidebar-position" id="sidebar-pos-static" value="static"><label class="atelier-toggle-btn btn" for="sidebar-pos-static">Static Sidebar</label>
                </div>

                <div class="d-flex align-items-center justify-content-between mb-2">
                    <h6 class="atelier-section-heading mb-0">Header &amp; Direction</h6>
                    <button type="button" class="studio-section-reset" data-reset-section="header" title="Reset header and RTL settings" aria-label="Reset header and RTL settings"><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i> Reset</button>
                </div>
                <div class="atelier-toggle-group btn-group w-100 mb-2" role="group" aria-label="Header Bar Style">
                    <input type="radio" class="btn-check" name="studio-header-toggle" id="header-glass-btn" value="glass" checked><label class="atelier-toggle-btn btn" for="header-glass-btn">Glass</label>
                    <input type="radio" class="btn-check" name="studio-header-toggle" id="header-solid-btn" value="solid"><label class="atelier-toggle-btn btn" for="header-solid-btn">Solid</label>
                    <input type="radio" class="btn-check" name="studio-header-toggle" id="header-compact-btn" value="compact"><label class="atelier-toggle-btn btn" for="header-compact-btn">Compact</label>
                </div>
                <div class="row g-2 mb-3">
                    <div class="col-6">
                        <div class="atelier-toggle-group btn-group w-100" role="group" aria-label="Header Position">
                            <input type="radio" class="btn-check" name="studio-header-position" id="header-pos-fixed" value="fixed" checked><label class="atelier-toggle-btn btn" for="header-pos-fixed">Fixed</label>
                            <input type="radio" class="btn-check" name="studio-header-position" id="header-pos-static" value="static"><label class="atelier-toggle-btn btn" for="header-pos-static">Static</label>
                        </div>
                    </div>
                    <div class="col-6">
                        <div class="atelier-toggle-group btn-group w-100" role="group" aria-label="Layout Direction">
                            <input type="radio" class="btn-check" name="studio-direction-toggle" id="dir-ltr-btn" value="ltr" checked><label class="atelier-toggle-btn btn" for="dir-ltr-btn">LTR</label>
                            <input type="radio" class="btn-check" name="studio-direction-toggle" id="dir-rtl-btn" value="rtl"><label class="atelier-toggle-btn btn" for="dir-rtl-btn">RTL</label>
                        </div>
                    </div>
                </div>

                <div class="d-flex align-items-center justify-content-between mb-1">
                    <label class="atelier-section-heading mb-0" for="studio-locale-select" data-i18n="studio.language">Language &amp; Localization</label>
                </div>
                <select class="form-select form-select-sm" id="studio-locale-select" aria-label="Select interface language">
                    <option value="en">English (EN)</option>
                    <option value="es">Espa&ntilde;ol (ES)</option>
                    <option value="fr">Fran&ccedil;ais (FR)</option>
                    <option value="ar">&#1575;&#1604;&#1593;&#1585;&#1576;&#1610;&#1577; (AR &bull; RTL)</option>
                </select>
            </div>

            <div class="atelier-section mb-4">
                <div class="d-flex align-items-center justify-content-between mb-2">
                    <h6 class="atelier-section-heading mb-0">Components &amp; Elevation</h6>
                    <button type="button" class="studio-section-reset" data-reset-section="components" title="Reset component styles" aria-label="Reset component styles"><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i> Reset</button>
                </div>
                <div class="atelier-toggle-group btn-group w-100 mb-2" role="group" aria-label="Card Corner Radius">
                    <input type="radio" class="btn-check" name="studio-radius-toggle" id="radius-sharp-btn" value="sharp"><label class="atelier-toggle-btn btn" for="radius-sharp-btn">Sharp (8px)</label>
                    <input type="radio" class="btn-check" name="studio-radius-toggle" id="radius-balanced-btn" value="balanced" checked><label class="atelier-toggle-btn btn" for="radius-balanced-btn">Balanced</label>
                    <input type="radio" class="btn-check" name="studio-radius-toggle" id="radius-soft-btn" value="soft"><label class="atelier-toggle-btn btn" for="radius-soft-btn">Soft (22px)</label>
                </div>
                <div class="atelier-toggle-group btn-group w-100 mb-2" role="group" aria-label="Card Shadow Configuration">
                    <input type="radio" class="btn-check" name="studio-shadow-toggle" id="shadow-none-btn" value="none"><label class="atelier-toggle-btn btn" for="shadow-none-btn">Flat Shadow</label>
                    <input type="radio" class="btn-check" name="studio-shadow-toggle" id="shadow-subtle-btn" value="subtle" checked><label class="atelier-toggle-btn btn" for="shadow-subtle-btn">Subtle Shadow</label>
                    <input type="radio" class="btn-check" name="studio-shadow-toggle" id="shadow-elevated-btn" value="elevated"><label class="atelier-toggle-btn btn" for="shadow-elevated-btn">Elevated</label>
                </div>
                <div class="atelier-toggle-group btn-group w-100 mb-2" role="group" aria-label="Component Surface Style">
                    <input type="radio" class="btn-check" name="studio-component-toggle" id="component-elevated-btn" value="elevated" checked><label class="atelier-toggle-btn btn" for="component-elevated-btn">Elevated</label>
                    <input type="radio" class="btn-check" name="studio-component-toggle" id="component-bordered-btn" value="bordered"><label class="atelier-toggle-btn btn" for="component-bordered-btn">Bordered</label>
                    <input type="radio" class="btn-check" name="studio-component-toggle" id="component-flat-btn" value="flat"><label class="atelier-toggle-btn btn" for="component-flat-btn">Flat Matte</label>
                </div>
                <div class="atelier-toggle-group btn-group w-100" role="group" aria-label="Surface Border Contrast">
                    <input type="radio" class="btn-check" name="studio-surface-toggle" id="surface-subtle-btn" value="subtle" checked><label class="atelier-toggle-btn btn" for="surface-subtle-btn">Subtle Border</label>
                    <input type="radio" class="btn-check" name="studio-surface-toggle" id="surface-crisp-btn" value="crisp"><label class="atelier-toggle-btn btn" for="surface-crisp-btn">High Contrast</label>
                </div>
            </div>

            <div class="atelier-section mb-4">
                <h6 class="atelier-section-heading">Menu Dropdown Icon</h6>
                <div class="atelier-icon-grid">
                    <input type="radio" class="btn-check" name="menu-dropdown-icon" id="menu-icon-1" value="menu-icon-1" checked><label class="atelier-icon-tile btn" for="menu-icon-1" title="Chevron" aria-label="Chevron icon"><i class="bi bi-chevron-down" aria-hidden="true"></i></label>
                    <input type="radio" class="btn-check" name="menu-dropdown-icon" id="menu-icon-2" value="menu-icon-2"><label class="atelier-icon-tile btn" for="menu-icon-2" title="Plus / Minus" aria-label="Plus icon"><i class="bi bi-plus-lg" aria-hidden="true"></i></label>
                    <input type="radio" class="btn-check" name="menu-dropdown-icon" id="menu-icon-3" value="menu-icon-3"><label class="atelier-icon-tile btn" for="menu-icon-3" title="Double Chevron" aria-label="Right chevron icon"><i class="bi bi-chevron-double-right" aria-hidden="true"></i></label>
                </div>
            </div>

            <div class="atelier-actions pt-2 pb-2">
                <button type="button" class="btn atelier-btn-restore w-100 mb-2" id="reset-settings">
                    <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i> Restore Porcelain Defaults
                </button>
                <button type="button" class="btn atelier-btn-close w-100" data-bs-dismiss="offcanvas">Done &amp; Close Studio</button>
            </div>
        </div>
    </div>

    <main class="main" id="main-content" tabindex="-1">
        <div class="main__container container-fluid">
            @hasSection('page_header')
                @yield('page_header')
            @endif

            @if (session('success'))
                <div class="alert alert-success alert-dismissible fade show border-0 shadow-sm rounded-4 mb-4" role="alert">
                    <i class="bi bi-check-circle-fill me-2 text-success"></i> {{ session('success') }}
                    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                </div>
            @endif
            @if (session('error'))
                <div class="alert alert-danger alert-dismissible fade show border-0 shadow-sm rounded-4 mb-4" role="alert">
                    <i class="bi bi-exclamation-triangle-fill me-2 text-danger"></i> {{ session('error') }}
                    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                </div>
            @endif

            @yield('content')
        </div>
    </main>

    <footer class="footer">
        <div class="footer__container">
            <div class="footer__box">
                <p class="footer__text">
                    &copy; {{ date('Y') }} <span class="footer__brand">{{ $adminSiteName }}</span> &amp; <span class="footer__brand">{{ $adminBrandName }}</span>.
                    <span class="footer__template-info">Laravel 13 Modular Publishing Engine.</span>
                    <br class="footer__break">
                    <a href="{{ url('/') }}" class="footer__link">Public Home</a> &bull;
                    <a href="{{ url('/admin/posts') }}" class="footer__link">Posts</a> &bull;
                    <a href="{{ route('admin.backups.index') }}" class="footer__link">DB Backups</a> &bull;
                    <a href="{{ route('admin.audit_logs.index') }}" class="footer__link">Audit Logs</a> &bull;
                    <a href="{{ url('/admin/settings') }}" class="footer__link">Settings</a>
                </p>
            </div>
        </div>
    </footer>

    <nav class="mobile-bottom-nav d-md-none" aria-label="Mobile quick navigation">
        <a href="{{ route('admin.dashboard') }}" class="mobile-bottom-nav__item {{ Request::is('admin') ? 'active' : '' }}"><i class="bi bi-speedometer2" aria-hidden="true"></i><span>Dashboard</span></a>
        <a href="{{ url('/admin/posts') }}" class="mobile-bottom-nav__item {{ Request::is('admin/posts*') ? 'active' : '' }}"><i class="bi bi-file-earmark-post" aria-hidden="true"></i><span>Posts</span></a>
        <a href="{{ url('/admin/comments') }}" class="mobile-bottom-nav__item {{ Request::is('admin/comments*') ? 'active' : '' }}"><i class="bi bi-chat-left-text" aria-hidden="true"></i><span>Comments</span></a>
        <a href="{{ url('/admin/settings') }}" class="mobile-bottom-nav__item {{ Request::is('admin/settings*') ? 'active' : '' }}"><i class="bi bi-gear" aria-hidden="true"></i><span>Settings</span></a>
        <button type="button" class="mobile-bottom-nav__item border-0 bg-transparent" id="sidebar-toggle" aria-label="Toggle navigation menu" aria-controls="sidebar"><i class="bi bi-list" aria-hidden="true"></i><span>Menu</span></button>
    </nav>

    @include('partials.sweetalert-bridge')
    @include('admin.partials.image-cropper')
    @yield('scripts')

    <script>
        window.addEventListener('load', function () {
            document.querySelectorAll('#accordion-menu [data-laravel-active="true"]').forEach(function (el) {
                el.classList.add('active');
                if (el.classList.contains('sidebar__item--has-dropdown')) {
                    el.classList.add('show', 'is-ancestor-active');
                    var trigger = el.querySelector(':scope > a[aria-expanded]');
                    if (trigger) trigger.setAttribute('aria-expanded', 'true');
                }
                var subItem = el.closest('.sidebar__sub-item');
                if (subItem) subItem.classList.add('active');
            });
        });

        (function () {
            if (window.matchMedia && window.matchMedia('(min-width: 992px) and (hover: hover)').matches) {
                document.querySelectorAll('.header__hover-dropdown').forEach(function (dropdownWrap) {
                    var toggleBtn = dropdownWrap.querySelector('[data-bs-toggle="dropdown"]');
                    if (!toggleBtn) return;
                    var closeTimer = null;

                    dropdownWrap.addEventListener('mouseenter', function () {
                        clearTimeout(closeTimer);
                        if (window.bootstrap && window.bootstrap.Dropdown) {
                            window.bootstrap.Dropdown.getOrCreateInstance(toggleBtn).show();
                        } else {
                            dropdownWrap.classList.add('show');
                            var menu = dropdownWrap.querySelector('.dropdown-menu');
                            if (menu) menu.classList.add('show');
                            toggleBtn.setAttribute('aria-expanded', 'true');
                        }
                    });

                    dropdownWrap.addEventListener('mouseleave', function () {
                        closeTimer = setTimeout(function () {
                            if (window.bootstrap && window.bootstrap.Dropdown) {
                                window.bootstrap.Dropdown.getOrCreateInstance(toggleBtn).hide();
                            } else {
                                dropdownWrap.classList.remove('show');
                                var menu = dropdownWrap.querySelector('.dropdown-menu');
                                if (menu) menu.classList.remove('show');
                                toggleBtn.setAttribute('aria-expanded', 'false');
                            }
                        }, 160);
                    });
                });
            }

            var shortcutsBtn = document.getElementById('headerShortcutsHelpBtn');
            if (shortcutsBtn) {
                shortcutsBtn.addEventListener('click', function () {
                    setTimeout(function () {
                        if (document.querySelector('.modal.show')) return;
                        var modalEl = document.getElementById('cmsKeyboardShortcutsModal');
                        if (!modalEl) {
                            modalEl = document.createElement('div');
                            modalEl.id = 'cmsKeyboardShortcutsModal';
                            modalEl.className = 'modal fade';
                            modalEl.tabIndex = -1;
                            modalEl.setAttribute('aria-hidden', 'true');
                            modalEl.innerHTML = '<div class="modal-dialog modal-dialog-centered"><div class="modal-content border-0 shadow-lg rounded-4"><div class="modal-header border-bottom"><h5 class="modal-title fw-bold"><i class="bi bi-keyboard me-2 text-primary"></i>Keyboard Shortcuts</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div><div class="modal-body p-4"><div class="vstack gap-2 small"><div class="d-flex justify-content-between align-items-center py-1 border-bottom"><span>Global Search &amp; Commands</span><kbd>Ctrl + K</kbd></div><div class="d-flex justify-content-between align-items-center py-1 border-bottom"><span>Toggle Sidebar</span><kbd>Alt + S</kbd></div><div class="d-flex justify-content-between align-items-center py-1 border-bottom"><span>Toggle Dark / Light Theme</span><kbd>Alt + D</kbd></div><div class="d-flex justify-content-between align-items-center py-1"><span>Pin Current Page</span><kbd>Alt + P</kbd></div></div></div></div></div>';
                            document.body.appendChild(modalEl);
                        }
                        if (window.bootstrap && window.bootstrap.Modal) {
                            window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
                        }
                    }, 50);
                });
            }
        })();

        (function () {
            var badgeEndpoint = @json(route('admin.live.badges'));
            var markAllReadEndpoint = @json(route('admin.notifications.mark_all_read'));
            var notificationsIndexUrl = @json(route('admin.notifications.index'));
            var badgeSyncInFlight = false;

            function escapeHtml(value) {
                return String(value ?? '')
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');
            }

            function renderHeaderNotifications(items) {
                var listEl = document.getElementById('headerNotificationItems');
                if (!listEl || !Array.isArray(items)) return;
                if (!items.length) {
                    listEl.innerHTML = '<div class="px-3 py-3 text-center text-muted small border-bottom"><i class="bi bi-check2-circle d-block fs-5 mb-1"></i>No workspace alerts yet.</div>';
                    return;
                }
                var allowedTones = ['danger', 'warning', 'success', 'info', 'primary'];
                listEl.innerHTML = items.map(function (item) {
                    var tone = allowedTones.indexOf(item.severity) !== -1 ? item.severity : 'primary';
                    var unread = !!item.unread;
                    var icon = /^bi-[a-z0-9-]+$/i.test(item.icon || '') ? item.icon : 'bi-bell-fill';
                    var href = item.action_url || notificationsIndexUrl;
                    var rawMsg = String(item.message || '');
                    var snippet = rawMsg.length > 90 ? rawMsg.slice(0, 87) + '...' : rawMsg;
                    return '<a class="dropdown-item header__dropdown-item align-items-start gap-2 px-3 py-2 border-bottom ' + (unread ? 'bg-primary bg-opacity-10' : '') + '" href="' + escapeHtml(href) + '" style="white-space: normal;">' +
                        '<div class="header__dropdown-icon rounded-circle bg-' + tone + ' bg-opacity-15 text-' + tone + ' d-flex align-items-center justify-content-center flex-shrink-0 mt-1" style="width: 34px; height: 34px;">' +
                            '<i class="bi ' + escapeHtml(icon) + '" aria-hidden="true"></i>' +
                        '</div>' +
                        '<div class="header__dropdown-info flex-grow-1 min-w-0">' +
                            '<div class="d-flex align-items-center justify-content-between gap-2">' +
                                '<span class="header__dropdown-title text-truncate fw-semibold">' + escapeHtml(item.title || 'Notification') + '</span>' +
                                (unread ? '<span class="badge rounded-pill bg-primary flex-shrink-0" style="font-size: 0.65rem;">New</span>' : '') +
                            '</div>' +
                            '<div class="header__dropdown-text text-muted small text-wrap">' + escapeHtml(snippet) + '</div>' +
                            '<div class="text-muted" style="font-size: 0.72rem;">' + escapeHtml(item.category || 'Workspace') + ' &bull; ' + escapeHtml(item.time || 'Just now') + '</div>' +
                        '</div>' +
                    '</a>';
                }).join('');
            }

            function setPillCount(el, count) {
                if (!el) return;
                el.textContent = String(count);
                el.classList.toggle('d-none', count <= 0);
            }

            function setHeaderBellCount(count) {
                var numeric = Math.max(0, Number(count || 0));
                var badgeEl = document.getElementById('header-notification-badge');
                if (badgeEl) {
                    var srEl = badgeEl.querySelector('.visually-hidden');
                    badgeEl.textContent = String(numeric);
                    if (srEl) {
                        badgeEl.appendChild(document.createTextNode(' '));
                        badgeEl.appendChild(srEl);
                    }
                    badgeEl.classList.toggle('d-none', numeric <= 0);
                }
                var summaryEl = document.getElementById('headerBellUnreadSummary');
                if (summaryEl) {
                    summaryEl.textContent = String(numeric) + ' unread';
                    summaryEl.className = 'badge rounded-pill ' + (numeric > 0 ? 'bg-danger-subtle text-danger' : 'bg-secondary-subtle text-secondary');
                }
                if (window.headerBadge && typeof window.headerBadge.setCount === 'function') {
                    window.headerBadge.setCount(numeric);
                }
            }

            function applyBadgeCounts(data) {
                if (!data || typeof data !== 'object') return;
                if (Object.prototype.hasOwnProperty.call(data, 'chat_unread')) {
                    setPillCount(document.getElementById('sidebarChatBadge'), Number(data.chat_unread || 0));
                }
                if (Object.prototype.hasOwnProperty.call(data, 'mail_inbox')) {
                    setPillCount(document.getElementById('sidebarMailBadge'), Number(data.mail_inbox || 0));
                }
                if (Object.prototype.hasOwnProperty.call(data, 'workspace_notifications')) {
                    var workspaceCount = Number(data.workspace_notifications || 0);
                    setPillCount(document.getElementById('sidebarNotifBadge'), workspaceCount);
                    var bellWorkspaceEl = document.getElementById('headerBellWorkspaceCount');
                    if (bellWorkspaceEl) bellWorkspaceEl.textContent = String(workspaceCount);
                    var markAllBtn = document.getElementById('headerBellMarkAllReadBtn');
                    if (markAllBtn) markAllBtn.classList.toggle('d-none', workspaceCount <= 0);
                }
                if (Object.prototype.hasOwnProperty.call(data, 'pending_comments')) {
                    var commentsEl = document.getElementById('headerBellPendingComments');
                    if (commentsEl) commentsEl.textContent = String(Number(data.pending_comments || 0));
                }
                if (Object.prototype.hasOwnProperty.call(data, 'unread_contacts')) {
                    var contactsEl = document.getElementById('headerBellUnreadContacts');
                    if (contactsEl) contactsEl.textContent = String(Number(data.unread_contacts || 0));
                }
                if (Object.prototype.hasOwnProperty.call(data, 'header_bell')) {
                    setHeaderBellCount(Number(data.header_bell || 0));
                }
                if (Array.isArray(data.recent_notifications)) {
                    renderHeaderNotifications(data.recent_notifications);
                }
            }

            window.syncAdminBadges = applyBadgeCounts;

            async function refreshLiveBadges() {
                if (badgeSyncInFlight || document.visibilityState !== 'visible') return;
                badgeSyncInFlight = true;
                try {
                    var res = await fetch(badgeEndpoint, {
                        headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
                    });
                    if (!res.ok) return;
                    var data = await res.json();
                    applyBadgeCounts(data);
                } catch (e) {} finally {
                    badgeSyncInFlight = false;
                }
            }

            var headerMarkAllBtn = document.getElementById('headerBellMarkAllReadBtn');
            if (headerMarkAllBtn) {
                headerMarkAllBtn.addEventListener('click', async function (e) {
                    e.preventDefault();
                    e.stopPropagation();
                    var csrfMeta = document.querySelector('meta[name="csrf-token"]');
                    var csrf = csrfMeta ? csrfMeta.getAttribute('content') : '';
                    try {
                        var res = await fetch(markAllReadEndpoint, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Accept': 'application/json',
                                'X-CSRF-TOKEN': csrf,
                                'X-Requested-With': 'XMLHttpRequest'
                            },
                            body: JSON.stringify({})
                        });
                        if (res.ok) {
                            await refreshLiveBadges();
                            window.dispatchEvent(new CustomEvent('cms:realtime-sync'));
                        }
                    } catch (err) {}
                });
            }

            window.addEventListener('cms:realtime-sync', refreshLiveBadges);
            document.addEventListener('visibilitychange', function () {
                if (document.visibilityState === 'visible') refreshLiveBadges();
            });
            setInterval(refreshLiveBadges, 4000);
        })();

        (function () {
            function hexToRgbTuple(hexColor) {
                if (!hexColor || !/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hexColor)) return null;
                var h = hexColor.slice(1);
                if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
                var n = parseInt(h, 16);
                return ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255);
            }

            window.applyCmsBranding = function (payload) {
                if (!payload || typeof payload !== 'object') return;
                if (payload.brand_name) {
                    var titleEl = document.getElementById('sidebarBrandTitle');
                    if (titleEl) titleEl.textContent = String(payload.brand_name);
                }
                if (payload.brand_logo_url) {
                    var logoEl = document.getElementById('sidebarBrandLogo');
                    if (logoEl) logoEl.src = payload.brand_logo_url;
                }
                if (payload.accent_color) {
                    var root = document.documentElement;
                    var rgb = hexToRgbTuple(payload.accent_color);
                    root.style.setProperty('--xv-brand', payload.accent_color);
                    if (rgb) {
                        root.style.setProperty('--xv-brand-rgb', rgb);
                        root.style.setProperty('--elite-primary-rgb', rgb);
                    }
                    root.style.setProperty('--elite-primary', payload.accent_color);
                    root.style.setProperty('--xivig-primary', payload.accent_color);
                    root.style.setProperty('--primary-accent', payload.accent_color);
                    root.style.setProperty('--primary-hover', payload.accent_color);
                    root.style.setProperty('--bs-primary', payload.accent_color);
                    try {
                        localStorage.setItem('xivig-accent-color', payload.accent_color);
                    } catch (e) {}
                }
            };

            window.applyCmsShellPermissions = function (role, policy) {
                var activeRole = role || 'admin';
                var activePolicy = policy || 'hide';
                var roleBadge = document.getElementById('sidebarRoleBadge');
                if (roleBadge) {
                    if (activeRole === 'admin') {
                        roleBadge.className = 'badge rounded-pill extra-small fw-semibold d-none';
                        roleBadge.textContent = '';
                    } else {
                        roleBadge.className = 'badge rounded-pill bg-info-subtle text-info extra-small fw-bold';
                        roleBadge.textContent = activeRole.toUpperCase();
                    }
                }

                document.querySelectorAll('#accordion-menu > li[data-demo-roles]').forEach(function (item) {
                    var allowed = (item.getAttribute('data-demo-roles') || 'admin').split(',').map(function (r) { return r.trim(); });
                    var isAllowed = activeRole === 'admin' || allowed.indexOf(activeRole) !== -1;
                    var link = item.querySelector(':scope > .sidebar__link');
                    var existingLock = link ? link.querySelector('.js-demo-lock-badge') : null;
                    if (existingLock) existingLock.remove();

                    if (isAllowed) {
                        item.classList.remove('d-none', 'opacity-50');
                        if (link) link.removeAttribute('aria-disabled');
                    } else if (activePolicy === 'lock') {
                        item.classList.remove('d-none');
                        item.classList.add('opacity-50');
                        if (link) {
                            link.setAttribute('aria-disabled', 'true');
                            var lockSpan = document.createElement('span');
                            lockSpan.className = 'badge bg-secondary-subtle text-secondary ms-auto js-demo-lock-badge';
                            lockSpan.innerHTML = '<i class="bi bi-lock-fill" aria-hidden="true"></i>';
                            link.appendChild(lockSpan);
                        }
                    } else {
                        item.classList.add('d-none');
                    }
                });
            };

            window.setCmsLocaleAndDirection = function (locale) {
                var code = locale || 'en';
                document.documentElement.lang = code;
                var rtlEnabled = !(window.XivigExtensions && typeof window.XivigExtensions.isEnabled === 'function')
                    || window.XivigExtensions.isEnabled('rtl-auto-locale');
                document.documentElement.setAttribute('dir', (code === 'ar' && rtlEnabled) ? 'rtl' : 'ltr');
                var studioLocale = document.getElementById('studio-locale-select');
                if (studioLocale && studioLocale.value !== code) {
                    studioLocale.value = code;
                }
            };

            var unsavedDirty = false;
            var unsavedEnabled = @json($adminUnsavedGuard);
            var unsavedBound = false;

            window.setupUnsavedChangesGuard = function (enabled) {
                unsavedEnabled = Boolean(enabled);
                if (!unsavedEnabled) unsavedDirty = false;
                if (unsavedBound) return;
                unsavedBound = true;

                document.addEventListener('input', function (e) {
                    if (!unsavedEnabled) return;
                    if (e.target && e.target.closest('form[data-unsaved-guard="true"]')) {
                        unsavedDirty = true;
                    }
                });
                document.addEventListener('submit', function () {
                    unsavedDirty = false;
                });
                window.addEventListener('beforeunload', function (e) {
                    if (unsavedEnabled && unsavedDirty) {
                        e.preventDefault();
                        e.returnValue = '';
                    }
                });
            };

            window.setupUnsavedChangesGuard(unsavedEnabled);
            window.applyCmsShellPermissions(@json($adminDemoRole), @json($adminPermissionPolicy));
            window.setCmsLocaleAndDirection(@json($adminLocale));
        })();
    </script>

    <script>
        (function () {
            var list = [
                "{{ asset('assets/preload-helper.js') }}",
                "{{ asset('assets/rolldown-runtime.js') }}",
                "{{ asset('assets/vendor-core.js') }}",
                "{{ asset('assets/api-client.js') }}",
                "{{ asset('assets/sweet-alert.js') }}",
                "{{ asset('assets/static-data.js') }}",
                "{{ asset('assets/security.js') }}",
                "{{ asset('assets/cms-assets.js') }}",
                "{{ asset('assets/navigation-state.js') }}",
                "{{ asset('assets/main.js') }}"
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
