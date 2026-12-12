
// 1. PROJECT STYLES
import '../scss/home-bundle.scss';

// 2. VENDOR JS (Tree-shaken Bootstrap components only)
import { Collapse, Modal } from 'bootstrap';

window.bootstrap = { Collapse, Modal };

// 3. CORE & UTILITIES
import { initXivig, releaseInitialTransitionLock } from './core/xivig-core.js';
import { initLightbox, initGalleryFilter } from './components/lightbox.js';
import { initPricingToggle } from './components/pricing.js';
import { initMaintenance } from './pages/maintenance.js';
import { initMobileController } from './core/mobile-controller.js';
import { initLandingPage } from './pages/landing.js';
import { escapeHtml, sanitizeUrl, validateSidebarConfig } from './core/security.js';
import { getAppStorageKey, getRecentPages, suggestClosestRoutes } from './core/navigation-state.js';
import { loadStaticJson } from './core/static-data.js';

async function init404Recovery() {
    const suggestionsEl = document.getElementById('error404Suggestions');
    if (!suggestionsEl) return;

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
    initLandingPage();
    initLightbox();
    initGalleryFilter();
    initPricingToggle();
    initMaintenance();
    initMobileController();
    init404Recovery();
    releaseInitialTransitionLock();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startHome);
} else {
    startHome();
}
