<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head> <meta charset="UTF-8">
    <meta name="csrf-token" content="{{ csrf_token() }}"><title>@yield('title', 'Dashboard') | XIVIG</title><meta name="description" content="@yield('meta_description', 'XIVIG Enterprise Admin Template')"><link rel="apple-touch-icon" sizes="180x180" href="{{ asset('assets/apple-touch-icon.png') }}" /><link rel="icon" type="image/png" sizes="32x32" href="{{ asset('assets/favicon-32x32.png') }}" /><link rel="icon" type="image/png" sizes="16x16" href="{{ asset('assets/favicon-16x16.png') }}" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><meta name="theme-color" content="#4059E8" /><link rel="manifest" href="./manifest.webmanifest" /> <script>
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
    
                const direction = (studio && studio.direction) === 'rtl' ? 'rtl' : 'ltr';
                root.setAttribute('dir', direction);
    
                const cardShadow = (studio && studio.cardShadow) || 'subtle';
                root.setAttribute('data-card-shadow', cardShadow);
    
                const componentStyle = (studio && studio.componentStyle) || 'elevated';
                root.setAttribute('data-component-style', componentStyle);
    
                const savedAccent = (studio && studio.accentColor) || localStorage.getItem(k('xivig-accent-color')) || '#4059E8';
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
    </script> <link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><link rel="preconnect" href="https://cdnjs.cloudflare.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" media="print" onload="this.media='all'"><link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" crossorigin="anonymous" referrerpolicy="no-referrer" media="print" onload="this.media='all'"><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" crossorigin="anonymous" media="print" onload="this.media='all'"><noscript><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet"><link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" crossorigin="anonymous" referrerpolicy="no-referrer"><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" crossorigin="anonymous"></noscript><link rel="stylesheet" href="{{ asset('assets/main.css') }}">
    <script>window.XIVIG_ROOT = "{{ url('/') }}/";</script>
    @stack('styles')
</head>
<body class="d-flex flex-column min-vh-100">
<a class="skip-link" href="#main-content">Skip to main content</a>
@include('partials.header')
@include('partials.sidebar')
@include('partials.right-sidebar')

<main class="main" id="main-content" tabindex="-1">
    @yield('content')
</main>

@include('partials.footer')
<nav class="mobile-bottom-nav d-md-none" aria-label="Mobile quick navigation"><a href="{{ url('/') }}" class="mobile-bottom-nav__item"><i class="bi bi-house" aria-hidden="true"></i><span>Home</span></a><a href="{{ url('/dashboard-v2') }}" class="mobile-bottom-nav__item"><i class="bi bi-speedometer2" aria-hidden="true"></i><span>Stats</span></a><a href="{{ url('/chat') }}" class="mobile-bottom-nav__item"><i class="bi bi-chat-dots" aria-hidden="true"></i><span>Chat</span></a><a href="{{ url('/profile') }}" class="mobile-bottom-nav__item"><i class="bi bi-person" aria-hidden="true"></i><span>Profile</span></a><button type="button" class="mobile-bottom-nav__item border-0 bg-transparent" id="sidebar-toggle" aria-label="Toggle navigation menu" aria-controls="sidebar"><i class="bi bi-list" aria-hidden="true"></i><span>Menu</span></button></nav> <script>
    (function() {
        const titleEl = document.getElementById('pageHeaderTitle');
        const actionBtn = document.getElementById('pagePrimaryActionBtn');
        if (!titleEl || !actionBtn) return;

        const title = titleEl.textContent.trim();
        const blueprintActions = {
            'Dashboard': 'View analytics',
            'Dashboard v1': 'View analytics',
            'Dashboard v2': 'Create report',
            'Product List': 'Add product',
            'Product Listing': 'Add product',
            'Add Product': 'Save product',
            'Product Show': 'Edit product',
            'Product Details': 'Edit product',
            'Order List': 'Create order',
            'Order Tracking': 'Create order',
            'Create Order': 'Place order',
            'Shopping Cart': 'Proceed to checkout',
            'Store Settings': 'Save changes',
            'Blog List': 'Write article',
            'Blog Details': 'Edit article',
            'Blog Detail': 'Edit article',
            'Course Dashboard': 'Continue learning',
            'Course Interface': 'Mark complete',
            'Calendar': 'Create event',
            'Chat': 'New message',
            'Chat 3': 'New message',
            'Video Player': 'Play video',
            'Kanban': 'Add task',
            'Kanban Board': 'Add task',
            'Task': 'Create task',
            'Task Manager': 'Create task',
            'File Manager': 'Upload files',
            'Mailbox': 'Compose',
            'Mailbox 12': 'Compose',
            'Inbox': 'Compose',
            'Project List': 'Add project',
            'Add Project': 'Create project',
            'User List': 'Add user',
            'Contact List': 'Add user',
            'Contact Directory': 'Add user',
            'Add User': 'Invite user',
            'Profile': 'Edit profile',
            'User Profile': 'Edit profile',
            'Account Settings': 'Save settings',
            'Deployments': 'Deploy now',
            'Build History': 'Run build',
            'Releases': 'Create release',
            'Overview': 'Export report',
            'System Metrics': 'Configure alert',
            'Form Basic': 'Submit form',
            'HTML Editor': 'Save content',
            'Advanced Components': 'Save example',
            'Form Pickers': 'Apply selection',
            'Form Extras': 'Save form',
            'Form Grid': 'Submit layout',
            'Form Wizard': 'Continue',
            'Image Cropper': 'Apply crop',
            'Image Dropzone': 'Upload files',
            'Basic Table': 'Add record',
            'Datatables': 'Export data',
            'Buttons': 'Copy component',
            'Cards': 'Explore variants',
            'Cards Hover': 'Preview card',
            'Modals': 'Open modal',
            'Tabs': 'Switch tab',
            'Sweet Alert': 'Show alert',
            'Notification': 'Trigger notification',
            'Timeline': 'View activity',
            'Progressbar': 'Run progress demo',
            'Typography': 'Copy text style',
            'List group': 'Select item',
            'Range slider': 'Apply range',
            'Carousel': 'Next slide',
            'Collapsible Toggle': 'Expand section',
            'Offcanvas': 'Open panel',
            'Bootstrap Icons': 'Copy icon name',
            'FontAwesome Icons': 'Copy class name',
            'Apexcharts': 'Change period',
            'Chart.js': 'Switch chart type',
            'E-Charts': 'Open options',
            'Highcharts': 'Drill into series',
            'Vector Map': 'Select region',
            'Invoice': 'Download invoice',
            'FAQ': 'Search help',
            'Gallery': 'Upload media',
            'Pricing Table': 'Choose plan',
            'Sitemap': 'Expand all',
            'Blank Page': 'Create content',
            'Search Result': 'Open result',
            'Admin Settings': 'Save preferences',
            'Settings': 'Save preferences',
            'Documentation': 'Search docs',
            'Online Docs': 'Open documentation',
            'Help & Support': 'Create ticket',
            'Account Onboarding': 'Complete setup'
        };

        if (blueprintActions[title]) {
            actionBtn.textContent = blueprintActions[title];
        }
    })();
    </script> <script>(function(){var list=window.location.protocol==="file:"?["./data/static-data.js","./assets/main.classic.js"]:["./assets/preload-helper.js","./assets/rolldown-runtime.js","./assets/vendor-core.js","./assets/api-client.js","./assets/sweet-alert.js","./assets/static-data.js","./assets/security.js","./assets/cms-assets.js","./assets/navigation-state.js","./assets/main.js"];var target=document.body||document.head;for(var i=0;i<list.length;i++){var s=document.createElement("script");if(window.location.protocol!=="file:"){s.type="module";s.crossOrigin="";}s.src=list[i];s.async=false;s.defer=true;target.appendChild(s);}})();</script>
@stack('scripts')
<script type="module" src="{{ asset('assets/main.js') }}"></script>
</body>
</html>
