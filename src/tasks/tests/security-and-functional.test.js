import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
    escapeHtml,
    sanitizeUrl,
    sanitizeCssClass,
    sanitizeHexColor,
    validateImageFile,
    validateSidebarConfig,
} from '../../assets/js/core/security.js';
import {
    canAccessNavItem,
    filterSidebarTreeByRole,
    findRouteRestriction,
    findRouteTrail,
    recordRecentVisit,
    getRecentPages,
    toggleFavoritePage,
    getFavoritePages,
    suggestClosestRoutes,
} from '../../assets/js/core/navigation-state.js';
import { STANDALONE_DASHBOARDS } from '../standalone/generate.js';

test('Security: escapeHtml escapes all HTML special characters', () => {
    assert.equal(
        escapeHtml('<script>alert("xss" & \'1\')</script>'),
        '&lt;script&gt;alert(&quot;xss&quot; &amp; &#039;1&#039;)&lt;/script&gt;'
    );
    assert.equal(escapeHtml(null), '');
    assert.equal(escapeHtml(undefined), '');
});

test('Security: sanitizeUrl blocks dangerous schemes and traversal while allowing safe routes', () => {
    assert.equal(sanitizeUrl('javascript:alert(1)'), '#');
    assert.equal(sanitizeUrl('  JaVaScRiPt:alert(1)'), '#');
    assert.equal(sanitizeUrl('\u0000javascript:alert(1)'), '#');
    assert.equal(sanitizeUrl('vbscript:msgbox(1)'), '#');
    assert.equal(sanitizeUrl('//evil.example/steal'), '#');
    assert.equal(sanitizeUrl('../../etc/passwd'), '#');
    assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), '#');
    assert.equal(sanitizeUrl('data:image/svg+xml;base64,PHN2Zz4='), '#');

    assert.equal(sanitizeUrl('index.html'), 'index.html');
    assert.equal(sanitizeUrl('documentation/index.html'), 'documentation/index.html');
    assert.equal(sanitizeUrl('#section-1'), '#section-1');
    assert.equal(sanitizeUrl('https://github.com/xivig/xivig.github.io'), 'https://github.com/xivig/xivig.github.io');
    assert.equal(
        sanitizeUrl('data:image/png;base64,iVBORw0KGgo=', { allowDataImage: true }),
        'data:image/png;base64,iVBORw0KGgo='
    );
});

test('Security: sanitizeCssClass and sanitizeHexColor reject injection payloads', () => {
    assert.equal(sanitizeCssClass('bi bi-grid'), 'bi bi-grid');
    assert.equal(sanitizeCssClass('bi" onclick="alert(1)'), 'bi bi-circle');
    assert.equal(sanitizeHexColor('#4059E8'), '#4059E8');
    assert.equal(sanitizeHexColor('#fff'), '#fff');
    assert.equal(sanitizeHexColor('red; background:url(x)'), '#4059E8');
});

test('Security: validateImageFile enforces raster MIME allowlist and size cap', () => {
    assert.equal(validateImageFile({ type: 'image/png', size: 1024 }).valid, true);
    assert.equal(validateImageFile({ type: 'image/jpeg', size: 1024 }).valid, true);
    assert.equal(validateImageFile({ type: 'image/webp', size: 1024 }).valid, true);
    assert.equal(validateImageFile({ type: 'image/svg+xml', size: 512 }).valid, false);
    assert.equal(validateImageFile({ type: 'text/html', size: 512 }).valid, false);
    assert.equal(validateImageFile({ type: 'image/png', size: 5 * 1024 * 1024 }).valid, false);
});

test('Security & Navigation: validateSidebarConfig validates schema and sanitizes navigation items', () => {
    const sampleConfig = [
        { id: 1, label: 'Dashboard', icon: 'bi bi-speedometer2', path: 'index.html', hasSubmenu: false, submenu: null },
        {
            id: 2,
            label: 'Settings',
            icon: 'bi bi-gear',
            path: 'admin-settings.html',
            hasSubmenu: false,
            submenu: null,
            roles: ['admin'],
        },
    ];
    const validation = validateSidebarConfig(sampleConfig);
    assert.equal(validation.valid, true, `Sample sidebar config failed schema validation: ${validation.error}`);
    assert.equal(validation.items.length, 2);

    // Ensure malicious import payloads are neutralized or rejected
    const malicious = [
        { label: '<img src=x>', icon: 'bi" onerror="x', path: 'javascript:alert(1)', hasSubmenu: false }
    ];
    const sanitized = validateSidebarConfig(malicious);
    assert.equal(sanitized.valid, true);
    assert.equal(sanitized.items[0].path, '#');
    assert.equal(sanitized.items[0].icon, 'bi bi-grid');

    // Multi-level practical nesting (5 levels) succeeds while runaway depth (> 10) fails
    const fiveLevels = [{
        label: 'L1',
        hasSubmenu: true,
        roles: ['admin', 'editor'],
        submenu: [{
            label: 'L2',
            hasSubmenu: true,
            submenu: [{
                label: 'L3',
                hasSubmenu: true,
                submenu: [{
                    label: 'L4',
                    hasSubmenu: true,
                    submenu: [{ label: 'L5', path: 'index.html' }],
                }],
            }],
        }],
    }];
    const l5Validation = validateSidebarConfig(fiveLevels);
    assert.equal(l5Validation.valid, true);
    assert.deepEqual(l5Validation.items[0].roles, ['admin', 'editor']);

    let excessive = { label: 'Leaf', path: 'index.html' };
    for (let i = 11; i >= 1; i -= 1) {
        excessive = { label: `Level-${i}`, hasSubmenu: true, submenu: [excessive] };
    }
    assert.equal(validateSidebarConfig([excessive]).valid, false);
});

test('Navigation State: RBAC filtering, deep breadcrumbs, recents, favorites, and 404 fuzzy suggestions', () => {
    const sampleTree = [
        {
            id: 1,
            label: 'Commerce',
            icon: 'bi bi-shop',
            hasSubmenu: true,
            submenu: [
                {
                    label: 'Catalog',
                    hasSubmenu: true,
                    submenu: [
                        { label: 'Product List', path: 'ecommerce-products.html' },
                    ],
                },
            ],
        },
        {
            id: 2,
            label: 'Admin Settings',
            icon: 'bi bi-gear',
            path: 'admin-settings.html',
            hasSubmenu: false,
            roles: ['admin'],
        },
    ];

    assert.equal(canAccessNavItem(sampleTree[1], 'admin'), true);
    assert.equal(canAccessNavItem(sampleTree[1], 'viewer'), false);

    const hiddenForViewer = filterSidebarTreeByRole(sampleTree, 'viewer', 'hide');
    assert.equal(hiddenForViewer.length, 1);

    const lockedForViewer = filterSidebarTreeByRole(sampleTree, 'viewer', 'lock');
    assert.equal(lockedForViewer.length, 2);
    assert.equal(lockedForViewer[1]._restricted, true);

    assert.equal(findRouteRestriction(sampleTree, 'admin-settings.html', 'viewer').restricted, true);
    assert.equal(findRouteRestriction(sampleTree, 'admin-settings.html', 'admin').restricted, false);

    const trail = findRouteTrail(sampleTree, 'ecommerce-products.html');
    assert.deepEqual(trail.map((n) => n.label), ['Commerce', 'Catalog', 'Product List']);

    const memStore = new Map();
    const fakeStorage = {
        getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
        setItem: (k, v) => memStore.set(k, String(v)),
        removeItem: (k) => memStore.delete(k),
    };

    recordRecentVisit({ path: 'ecommerce-products.html', title: 'Product List' }, fakeStorage);
    recordRecentVisit({ path: 'overview.html', title: 'Analytics' }, fakeStorage);
    assert.equal(getRecentPages(fakeStorage)[0].path, 'overview.html');

    const favOn = toggleFavoritePage({ path: 'overview.html', title: 'Analytics' }, fakeStorage);
    assert.equal(favOn.added, true);
    assert.equal(getFavoritePages(fakeStorage).length, 1);
    const favOff = toggleFavoritePage({ path: 'overview.html', title: 'Analytics' }, fakeStorage);
    assert.equal(favOff.added, false);
    assert.equal(getFavoritePages(fakeStorage).length, 0);

    const suggestions = suggestClosestRoutes(sampleTree, 'ecomerce-product.html', 2);
    assert.equal(suggestions[0].path, 'ecommerce-products.html');
});

test('Navigation: all routes in src/partials/sidebar.html exist in source pages', () => {
    assert.equal(fs.existsSync(path.resolve('src/public/data/sidebar-config.json')), false, 'src/public/data/sidebar-config.json must remain removed');
    const sidebarHtml = fs.readFileSync(path.resolve('src/partials/sidebar.html'), 'utf8');
    const existingHtml = new Set(['index.html', 'documentation/index.html']);

    function scanPages(dir) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) scanPages(full);
            else if (entry.name.endsWith('.html')) existingHtml.add(entry.name);
        }
    }
    scanPages(path.resolve('src/pages'));

    const standaloneRoutes = new Set([
        'standalone-dashboards/index.html',
        ...STANDALONE_DASHBOARDS.map((d) => `standalone-dashboards/${d.folder}/index.html`),
    ]);

    const homeDir = path.resolve('src/home');
    if (fs.existsSync(homeDir)) {
        for (const entry of fs.readdirSync(homeDir, { withFileTypes: true })) {
            if (entry.isFile() && entry.name.endsWith('.html')) {
                existingHtml.add(`home/${entry.name}`);
            }
        }
    }

    const missing = [];
    const hrefMatches = sidebarHtml.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi);
    for (const m of hrefMatches) {
        const target = m[1].trim();
        if (!target || target === '#' || target.startsWith('javascript:')) continue;
        if (target.startsWith('standalone-dashboards/')) {
            if (!standaloneRoutes.has(target)) {
                missing.push(target);
            }
        } else if (!existingHtml.has(target)) {
            missing.push(target);
        }
    }
    assert.equal(missing.length, 0, `Unresolved sidebar routes: ${JSON.stringify(missing)}`);
});

test('Authentication Separation: auth forms use explicit demo mode without static POST to .html', () => {
    const authPages = [
        'src/pages/auth/login.html',
        'src/pages/auth/register.html',
        'src/pages/auth/forgot-password.html',
        'src/pages/auth/reset-password.html',
        'src/pages/auth/two-factor-authentication.html',
        'src/pages/auth/lockscreen.html',
    ];

    for (const rel of authPages) {
        const html = fs.readFileSync(path.resolve(rel), 'utf8');
        assert.match(html, /data-auth-mode=["']demo["']/, `${rel} must declare data-auth-mode="demo"`);
        assert.ok(!/method=["']post["']/i.test(html), `${rel} must not POST to static HTML`);
        assert.match(html, /Demo/i, `${rel} must visibly indicate Demo mode`);
    }

    const authJs = fs.readFileSync(path.resolve('src/assets/js/auth.js'), 'utf8');
    assert.match(authJs, /initDemoAuth/);
    assert.match(authJs, /initAccountOnboarding/);
});

test('Accessibility & Responsive Architecture: layouts have skip-link, focus-visible, reduced-motion, and tablet drawer CSS', () => {
    const layouts = [
        'src/partials/admin-layout.html',
        'src/partials/auth-layout.html',
        'src/partials/blank-layout.html',
        'src/partials/home-layout.html',
    ];
    for (const rel of layouts) {
        const html = fs.readFileSync(path.resolve(rel), 'utf8');
        assert.match(html, /class=["']skip-link["']/, `${rel} missing skip-link`);
        assert.match(html, /id=["']main-content["']/, `${rel} missing #main-content landmark target`);
    }

    const resetScss = fs.readFileSync(path.resolve('src/assets/scss/base/_reset.scss'), 'utf8');
    assert.match(resetScss, /:focus-visible/, '_reset.scss missing global :focus-visible outline');
    assert.match(resetScss, /prefers-reduced-motion/, '_reset.scss missing prefers-reduced-motion');

    const sidebarScss = fs.readFileSync(path.resolve('src/assets/scss/layout/_sidebar.scss'), 'utf8');
    assert.match(sidebarScss, /@media\s*\(max-width:\s*1199\.98px\)/, '_sidebar.scss missing <1200px off-canvas tablet/mobile drawer rules');
});

test('Demo Data Honesty: core shell and main dashboard remove unsupported live-system claims', () => {
    const headerHtml = fs.readFileSync(path.resolve('src/partials/header.html'), 'utf8');
    const sidebarHtml = fs.readFileSync(path.resolve('src/partials/sidebar.html'), 'utf8');
    const indexHtml = fs.readFileSync(path.resolve('src/index.html'), 'utf8');

    assert.ok(!headerHtml.includes('CLUSTER 99.99%'), 'header.html should not claim CLUSTER 99.99%');
    assert.ok(!headerHtml.includes('Zero vulnerabilities found'), 'header.html should not claim Zero vulnerabilities found');
    assert.ok(!sidebarHtml.includes('docs.xivig.com'), 'sidebar.html should link to local documentation');
    assert.ok(!indexHtml.includes('No jQuery'), 'index.html should not claim No jQuery when jQuery is bundled for DataTables/VectorMap');
});

test('XIVIG Studio & Porcelain Light Theme: unified visual config and light sidebar defaults', () => {
    const settingsJs = fs.readFileSync(path.resolve('src/assets/js/core/settings.js'), 'utf8');
    const schemaJs = fs.readFileSync(path.resolve('src/assets/js/core/studio-schema.js'), 'utf8');
    const studioHtml = fs.readFileSync(path.resolve('src/partials/right-sidebar.html'), 'utf8');
    const sidebarScss = fs.readFileSync(path.resolve('src/assets/scss/layout/_sidebar.scss'), 'utf8');

    assert.match(schemaJs, /xivig_studio_config_v3/);
    assert.match(settingsJs, /xivig:theme-change/);
    assert.match(studioHtml, /id=["']sidebar-auto-btn["']/);
    assert.match(studioHtml, /name=["']studio-radius-toggle["']/);
    assert.match(studioHtml, /name=["']studio-surface-toggle["']/);
    assert.match(studioHtml, /id=["']studio-export-theme["']/);
    assert.match(sidebarScss, /html\[data-bs-theme="light"\]:not\(\[data-sidebar="dark"\]\)\s+\.sidebar/);
});

test('Rounded Select Enhancer: wired globally, XSS-safe, and rounded SCSS rules exist', () => {
    const roundedSelectJs = fs.readFileSync(path.resolve('src/assets/js/core/rounded-select.js'), 'utf8');
    const mainJs = fs.readFileSync(path.resolve('src/assets/js/main.js'), 'utf8');
    const authJs = fs.readFileSync(path.resolve('src/assets/js/auth.js'), 'utf8');
    const modularUiScss = fs.readFileSync(path.resolve('src/assets/scss/base/_modular-ui.scss'), 'utf8');
    const tokensScss = fs.readFileSync(path.resolve('src/assets/scss/base/_tokens.scss'), 'utf8');

    assert.match(roundedSelectJs, /export function initRoundedSelects/);
    assert.match(roundedSelectJs, /role',\s*'listbox'|setAttribute\(['"]role['"],\s*['"]listbox['"]\)/);
    assert.ok(!roundedSelectJs.includes('.innerHTML'), 'rounded-select.js must not use innerHTML');
    assert.match(roundedSelectJs, /select2-hidden-accessible/);
    assert.match(mainJs, /rounded-select\.js/);
    assert.match(authJs, /initRoundedSelects/);
    assert.match(modularUiScss, /\.xv-select/);
    assert.match(modularUiScss, /&__menu/);
    assert.match(modularUiScss, /--xv-radius-menu/);
    assert.match(tokensScss, /--xv-radius-menu:\s*(var\(--xv-radius-lg\)|14px|16px)/);
});

test('Dark Theme: deep neutral surfaces, clear elevation shadows, and restrained accent tokens', () => {
    const tokensScss = fs.readFileSync(path.resolve('src/assets/scss/base/_tokens.scss'), 'utf8');
    const themeFixesScss = fs.readFileSync(path.resolve('src/assets/scss/utilities/_theme-fixes.scss'), 'utf8');

    assert.match(tokensScss, /--xv-canvas:\s*#0A0B0F/);
    assert.match(tokensScss, /--xv-surface:\s*#14161D/);
    assert.match(tokensScss, /--xv-sidebar:\s*#0E0F14/);
    assert.match(tokensScss, /--xv-border:\s*#252834/);
    assert.match(tokensScss, /--bg-subtle:\s*#1A1D26/);
    assert.ok(!tokensScss.includes('#0B1220'), 'Dark theme should not use blue-tinted navy canvas #0B1220');
    assert.ok(!tokensScss.includes('#111C2E'), 'Dark theme should not use blue-tinted navy surface #111C2E');
    assert.match(tokensScss, /inset 0 1px 0 rgba\(255,\s*255,\s*255,\s*0\.04\)/);
    assert.match(themeFixesScss, /--bg-subtle/);
});

test('Customization Studio: live preview, typography, density, sidebar, header, RTL, shadows, and v3 sync', () => {
    const studioHtml = fs.readFileSync(path.resolve('src/partials/right-sidebar.html'), 'utf8');
    const settingsJs = fs.readFileSync(path.resolve('src/assets/js/core/settings.js'), 'utf8');
    const schemaJs = fs.readFileSync(path.resolve('src/assets/js/core/studio-schema.js'), 'utf8');
    const tokensScss = fs.readFileSync(path.resolve('src/assets/scss/base/_tokens.scss'), 'utf8');
    const headHtml = fs.readFileSync(path.resolve('src/partials/head.html'), 'utf8');

    assert.match(studioHtml, /id=["']studio-live-preview["']/);
    assert.match(studioHtml, /data-layout-preset=["']obsidian-focus["']/);
    assert.match(studioHtml, /data-font-choice=["']jakarta["']/);
    assert.match(studioHtml, /name=["']studio-density-toggle["']/);
    assert.match(studioHtml, /name=["']studio-sidebar-layout["']/);
    assert.match(studioHtml, /name=["']studio-sidebar-position["']/);
    assert.match(studioHtml, /name=["']studio-header-toggle["']/);
    assert.match(studioHtml, /name=["']studio-header-position["']/);
    assert.match(studioHtml, /name=["']studio-direction-toggle["']/);
    assert.match(studioHtml, /name=["']studio-shadow-toggle["']/);
    assert.match(studioHtml, /name=["']studio-component-toggle["']/);
    assert.match(studioHtml, /data-reset-section=["']typography["']/);
    assert.match(studioHtml, /id=["']studio-custom-accent["']/);

    assert.match(schemaJs, /fontFamily:\s*'inter'/);
    assert.match(schemaJs, /density:\s*'comfortable'/);
    assert.match(schemaJs, /sidebarLayout:\s*'expanded'/);
    assert.match(schemaJs, /sidebarPosition:\s*'fixed'/);
    assert.match(schemaJs, /headerStyle:\s*'glass'/);
    assert.match(schemaJs, /headerPosition:\s*'fixed'/);
    assert.match(schemaJs, /direction:\s*'ltr'/);
    assert.match(schemaJs, /cardShadow:\s*'subtle'/);
    assert.match(settingsJs, /BroadcastChannel/);
    assert.match(settingsJs, /window\.addEventListener\('storage'/);
    assert.match(settingsJs, /validateImportedStudioConfig/);

    assert.match(tokensScss, /\[data-font="jakarta"\]/);
    assert.match(tokensScss, /\[data-density="compact"\]/);
    assert.match(tokensScss, /\[data-sidebar-layout="icon-only"\]/);
    assert.match(tokensScss, /\[data-card-shadow="elevated"\]/);
    assert.match(tokensScss, /\[data-header="compact"\]/);
    assert.match(tokensScss, /\[data-component-style="bordered"\]/);

    assert.match(headHtml, /setAttribute\('data-font'/);
    assert.match(headHtml, /setAttribute\('data-density'/);
    assert.match(headHtml, /setAttribute\('dir'/);
    assert.match(headHtml, /setAttribute\('data-sidebar-position'/);
    assert.match(headHtml, /setAttribute\('data-header-position'/);
    assert.match(headHtml, /setAttribute\('data-card-shadow'/);
});
