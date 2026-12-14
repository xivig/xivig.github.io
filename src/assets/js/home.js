
// 1. PROJECT STYLES
import '../scss/home-bundle.scss';

// 2. VENDOR JS (Tree-shaken Bootstrap components only)
import { Collapse, Dropdown, Modal } from 'bootstrap';

window.bootstrap = { Collapse, Dropdown, Modal };

// 3. CORE & CRITICAL HOME CONTROLLERS
import { initXivig, releaseInitialTransitionLock } from './core/xivig-core.js';
import { initMobileController } from './core/mobile-controller.js';
import { initLandingPage } from './pages/landing.js';
import { initPricingToggle } from './components/pricing.js';

function initAcademyNavigationDropdown() {
    const trigger = document.getElementById('academyNavDropdown');
    if (!trigger || trigger.dataset.dropdownInitialized === 'true') return;
    trigger.dataset.dropdownInitialized = 'true';

    const navItem = trigger.closest('.home-academy-nav-item');
    const menu = navItem?.querySelector('.home-academy-menu');
    const dropdown = Dropdown.getOrCreateInstance(trigger, { display: 'static' });
    if (!navItem || !menu) return;

    const currentPage = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    menu.querySelectorAll('.home-academy-menu__item').forEach((item) => {
        const href = item.getAttribute('href') || '';
        const targetPage = href.split('#')[0].split('?')[0].split('/').pop().toLowerCase();
        const isCurrent = Boolean(targetPage && targetPage === currentPage);
        item.classList.toggle('is-active', isCurrent);
        if (isCurrent) {
            item.setAttribute('aria-current', 'page');
        }
    });

    const hoverMedia = window.matchMedia('(min-width: 992px) and (hover: hover) and (pointer: fine)');
    let openTimer = null;
    let closeTimer = null;

    const clearTimers = () => {
        if (openTimer) {
            window.clearTimeout(openTimer);
            openTimer = null;
        }
        if (closeTimer) {
            window.clearTimeout(closeTimer);
            closeTimer = null;
        }
    };

    const isBootstrapShown = () => menu.classList.contains('show');
    const isMenuOpen = () => isBootstrapShown() || navItem.classList.contains('is-hover-open');

    const closeHover = ({ suppress = false } = {}) => {
        clearTimers();
        navItem.classList.remove('is-hover-open');
        if (suppress && navItem.matches(':hover')) {
            navItem.classList.add('is-hover-suppressed');
        }
        if (!isBootstrapShown()) {
            trigger.setAttribute('aria-expanded', 'false');
        }
    };

    const closeAll = ({ suppress = false } = {}) => {
        closeHover({ suppress });
        if (isBootstrapShown()) {
            dropdown.hide();
        }
    };

    trigger.addEventListener('shown.bs.dropdown', () => {
        clearTimers();
        navItem.classList.add('is-open');
        navItem.classList.remove('is-hover-suppressed', 'is-hover-open');
    });

    trigger.addEventListener('hidden.bs.dropdown', () => {
        closeHover({ suppress: true });
        navItem.classList.remove('is-open');
    });

    trigger.addEventListener('pointerdown', () => {
        clearTimers();
    });

    trigger.addEventListener('click', (event) => {
        if (!isBootstrapShown() && navItem.classList.contains('is-hover-open')) {
            event.preventDefault();
            event.stopPropagation();
            closeHover({ suppress: true });
        }
    });

    navItem.addEventListener('mouseenter', () => {
        if (closeTimer) {
            window.clearTimeout(closeTimer);
            closeTimer = null;
        }
        if (!hoverMedia.matches || navItem.classList.contains('is-hover-suppressed')) return;
        if (openTimer) window.clearTimeout(openTimer);
        openTimer = window.setTimeout(() => {
            openTimer = null;
            if (!navItem.matches(':hover') || navItem.classList.contains('is-hover-suppressed')) return;
            navItem.classList.add('is-hover-open');
            if (!isBootstrapShown()) {
                trigger.setAttribute('aria-expanded', 'true');
            }
        }, 55);
    });

    navItem.addEventListener('mouseleave', () => {
        clearTimers();
        navItem.classList.remove('is-hover-suppressed');
        if (!hoverMedia.matches) return;
        closeTimer = window.setTimeout(() => {
            closeTimer = null;
            if (!navItem.matches(':hover') && !navItem.contains(document.activeElement)) {
                closeHover();
            }
        }, 190);
    });

    navItem.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isMenuOpen()) {
            event.preventDefault();
            const shouldRefocus = navItem.contains(document.activeElement);
            closeAll({ suppress: true });
            if (shouldRefocus) trigger.focus();
            return;
        }
        if (event.key === 'ArrowDown' && document.activeElement === trigger && navItem.classList.contains('is-hover-open') && !isBootstrapShown()) {
            const firstItem = menu.querySelector('.home-academy-menu__item');
            if (firstItem) {
                event.preventDefault();
                firstItem.focus();
            }
        }
    });

    navItem.addEventListener('focusout', () => {
        window.setTimeout(() => {
            if (!navItem.contains(document.activeElement) && !navItem.matches(':hover')) {
                closeHover();
            }
        }, 0);
    });

    window.addEventListener('scroll', () => {
        if (isMenuOpen()) {
            closeAll({ suppress: true });
        }
    }, { passive: true });

    window.addEventListener('resize', () => {
        if (!hoverMedia.matches) {
            navItem.classList.remove('is-hover-open', 'is-hover-suppressed');
        }
    }, { passive: true });
}

async function init404Recovery() {
    const suggestionsEl = document.getElementById('error404Suggestions');
    if (!suggestionsEl) return;

    const [
        { escapeHtml, sanitizeUrl, validateSidebarConfig },
        { getAppStorageKey, getRecentPages, suggestClosestRoutes },
        { loadStaticJson },
    ] = await Promise.all([
        import('./core/security.js'),
        import('./core/navigation-state.js'),
        import('./core/static-data.js'),
    ]);

    const searchInput = document.getElementById('error404SearchInput');
    const routeDisplay = document.getElementById('invalidRouteDisplay');
    const historyWrap = document.getElementById('error404QuickHistory');
    const recentPills = document.getElementById('error404RecentPills');
    const backBtn = document.getElementById('error404BackBtn');
    const themeBtn = document.getElementById('error404ThemeToggle');

    const params = new URLSearchParams(window.location.search);
    const missingFromQuery = params.get('from') || params.get('route') || '';
    const displayedPath = missingFromQuery || `${window.location.pathname}${window.location.search}`;
    if (routeDisplay) {
        routeDisplay.textContent = displayedPath;
    }

    backBtn?.addEventListener('click', () => {
        if (window.history.length > 1) window.history.back();
        else window.location.href = 'index.html';
    });

    themeBtn?.addEventListener('click', () => {
        const html = document.documentElement;
        const current = html.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        html.setAttribute('data-bs-theme', next);
        html.style.colorScheme = next;
        try {
            localStorage.setItem('xivig-global-theme', next);
            const rawV3 = localStorage.getItem('xivig_studio_config_v3');
            if (rawV3) {
                const parsedV3 = JSON.parse(rawV3);
                if (parsedV3?.settings) {
                    parsedV3.settings.atmosphere = next;
                    parsedV3.settings.layoutPreset = 'custom';
                    localStorage.setItem('xivig_studio_config_v3', JSON.stringify(parsedV3));
                }
            }
        } catch {
            // Ignore storage errors
        }
    });

    let navItems = [];
    try {
        const isCustomized = localStorage.getItem(getAppStorageKey('xivig_sidebar_customized_v1')) === '1';
        const stored = isCustomized ? localStorage.getItem(getAppStorageKey('xivig_sidebar_config_v2')) : null;
        if (stored) {
            const val = validateSidebarConfig(JSON.parse(stored));
            if (val.valid) navItems = val.items;
        }
        if (navItems.length === 0) {
            const routes = await loadStaticJson('routes-manifest.json', ['./data/routes-manifest.json']);
            if (Array.isArray(routes)) {
                navItems = routes
                    .filter((route) => typeof route === 'string' && route.endsWith('.html'))
                    .map((route, idx) => ({
                        id: idx + 1,
                        label: route
                            .replace(/\.html$/i, '')
                            .split(/[-/]+/)
                            .filter(Boolean)
                            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                            .join(' '),
                        icon: 'bi bi-file-earmark',
                        path: route,
                        hasSubmenu: false,
                        submenu: null,
                    }));
            }
        }
    } catch {
        navItems = [];
    }

    const renderSuggestions = (query) => {
        const matches = suggestClosestRoutes(navItems, query || missingFromQuery || window.location.pathname.split('/').pop(), 5);
        if (matches.length === 0) return;

        suggestionsEl.innerHTML = matches.map((item) => `
            <a href="${escapeHtml(sanitizeUrl(item.path, { fallback: 'index.html', allowExternal: false, allowHash: false }))}" class="error-suggestion-item p-2.5 px-3 d-flex align-items-center justify-content-between text-decoration-none text-main">
                <div class="min-width-0">
                    <span class="small fw-semibold d-block text-truncate"><i class="${escapeHtml(item.icon)} me-2 text-primary" aria-hidden="true"></i>${escapeHtml(item.label)}</span>
                    <span class="extra-small text-muted d-block text-truncate">${escapeHtml(item.breadcrumb)}</span>
                </div>
                <span class="extra-small text-muted font-monospace ms-2 flex-shrink-0">${escapeHtml(item.path)}</span>
            </a>
        `).join('');
    };

    renderSuggestions('');
    searchInput?.addEventListener('input', (e) => renderSuggestions(e.target.value));

    const recents = getRecentPages().slice(0, 5);
    if (recents.length > 0 && historyWrap && recentPills) {
        historyWrap.classList.remove('d-none');
        recentPills.innerHTML = recents.map((r) => `
            <a href="${escapeHtml(sanitizeUrl(r.path, { fallback: 'index.html', allowExternal: false, allowHash: false }))}" class="btn btn-sm btn-outline-secondary rounded-pill px-3 extra-small fw-semibold">
                <i class="bi bi-clock-history me-1" aria-hidden="true"></i>${escapeHtml(r.title)}
            </a>
        `).join('');
    }
}

function startHome() {
    initXivig();
    initAcademyNavigationDropdown();
    initLandingPage();
    initMobileController();

    if (document.querySelector('[data-fancybox], .filter-btn')) {
        import('./components/lightbox.js').then(({ initLightbox, initGalleryFilter }) => {
            initLightbox();
            initGalleryFilter();
        }).catch((error) => console.error('Lightbox initialization failed:', error));
    }
    if (document.querySelector('.pricing-toggle-btn')) {
        initPricingToggle();
    }
    if (document.getElementById('maintenance-card')) {
        import('./pages/maintenance.js').then(({ initMaintenance }) => initMaintenance())
            .catch((error) => console.error('Maintenance controller initialization failed:', error));
    }
    if (document.getElementById('error404Suggestions')) {
        init404Recovery();
    }
    if (document.querySelector('#blogHomeRoot, #publicBlogListRoot, #publicBlogArticleRoot, #blogNewsletterForm')) {
        import('./pages/public-blog.js').then((blog) => {
            blog.initBlogHomeTeasers();
            blog.initPublicBlogPage();
            blog.initPublicBlogArticlePage();
            blog.initPublicNewsletterForm();
        }).catch((error) => console.error('Public journal initialization failed:', error));
    }
    if (document.querySelector('#academyHomeRoot, #publicAcademyRoot, #publicCourseDetailRoot, #courseLearnerDashboardRoot, #learningPathsRoot, #instructorsDirectoryRoot')) {
        import('./pages/public-academy.js').then((academy) => {
            academy.initAcademyHomeSection();
            academy.initPublicAcademyCatalog();
            academy.initPublicCourseDetail();
            academy.initLearnerCourseDashboardPage();
            academy.initLearningPathsPage();
            academy.initInstructorsDirectoryPage();
        }).catch((error) => console.error('Public Academy initialization failed:', error));
    }
    if (document.getElementById('courseInterfaceRoot')) {
        import('./pages/lms-ui.js').then((learning) => learning.initCourseInterfacePage())
            .catch((error) => console.error('Course player initialization failed:', error));
    }
    releaseInitialTransitionLock();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startHome);
} else {
    startHome();
}
