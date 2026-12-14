import path from 'node:path';
import { test, expect } from '@playwright/test';

const RESPONSIVE_VIEWPORTS = [
    { name: 'small-mobile-320', width: 320, height: 568 },
    { name: 'mobile-390', width: 390, height: 844 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'laptop-1280', width: 1280, height: 800 },
    { name: 'desktop-1440', width: 1440, height: 900 },
];

const CORE_ROUTES = [
    '/index.html',
    '/dashboard-v2.html',
    '/ecommerce-products.html',
    '/component-playground.html',
    '/form-builder.html',
    '/report-builder.html',
    '/login.html',
    '/home/index.html',
    '/home/features.html',
    '/home/about.html',
    '/home/pricing.html',
    '/home/contact.html',
    '/home/docs.html',
    '/home/learning-paths.html',
    '/home/instructors.html',
    '/standalone-dashboards/index.html',
    '/documentation/index.html',
];

function parseRgba(str) {
    const m = String(str || '').match(/[\d.]+/g);
    if (!m || m.length < 3) return null;
    return [Number(m[0]), Number(m[1]), Number(m[2]), m.length >= 4 ? Number(m[3]) : 1];
}

function blendRgba(fg, bg) {
    const a = fg[3];
    return [
        fg[0] * a + bg[0] * (1 - a),
        fg[1] * a + bg[1] * (1 - a),
        fg[2] * a + bg[2] * (1 - a),
        1,
    ];
}

function luminance(rgba) {
    if (!rgba) return null;
    const [r, g, b] = [rgba[0], rgba[1], rgba[2]].map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgArr, bgArr) {
    const l1 = luminance(fgArr);
    const l2 = luminance(bgArr);
    if (l1 === null || l2 === null) return null;
    const hi = Math.max(l1, l2);
    const lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
}

test.describe('XIVIG CI Quality Gates (Responsive, WCAG 2.2 AA, Visual & All 7 Standalone Apps)', () => {
    test('Responsive Browser Matrix: 5 viewports (320px-1440px) zero overflow & layout sanity', async ({ page }) => {
        test.setTimeout(90_000);
        for (const vp of RESPONSIVE_VIEWPORTS) {
            await page.setViewportSize({ width: vp.width, height: vp.height });
            for (const route of CORE_ROUTES) {
                const pageErrors = [];
                const failedRequests = [];
                const onErr = (err) => pageErrors.push(err.message);
                const onRes = (res) => {
                    if (res.status() >= 400 && !res.url().includes('favicon')) {
                        failedRequests.push(`${res.status()} ${res.url()}`);
                    }
                };
                page.on('pageerror', onErr);
                page.on('response', onRes);

                await page.goto(route, { waitUntil: 'domcontentloaded' });
                await page.waitForTimeout(180);

                const metrics = await page.evaluate(() => ({
                    scrollWidth: document.documentElement.scrollWidth,
                    innerWidth: window.innerWidth,
                    hasHorizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 2,
                    h1Count: document.querySelectorAll('h1').length,
                }));

                page.off('pageerror', onErr);
                page.off('response', onRes);

                expect(pageErrors, `JS error on ${route} @ ${vp.name}`).toEqual([]);
                expect(failedRequests, `HTTP >=400 on ${route} @ ${vp.name}`).toEqual([]);
                expect(
                    metrics.hasHorizontalOverflow,
                    `Horizontal overflow on ${route} @ ${vp.name}: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
                ).toBe(false);
                expect(metrics.h1Count, `Expected <h1> on ${route}`).toBeGreaterThanOrEqual(1);
            }
        }
    });

    test('WCAG 2.2 AA Accessibility Automation: landmarks, headings, labels, contrast & reduced motion', async ({ page }) => {
        const auditRoutes = [
            '/index.html',
            '/login.html',
            '/home/index.html',
            '/home/features.html',
            '/home/about.html',
            '/home/pricing.html',
            '/home/contact.html',
            '/home/docs.html',
            '/home/learning-paths.html',
            '/home/instructors.html',
            '/component-playground.html',
            '/form-builder.html',
            '/ui-modals.html',
            '/documentation/index.html',
            '/standalone-dashboards/index.html',
        ];

        for (const route of auditRoutes) {
            await page.goto(route, { waitUntil: 'load' });
            const audit = await page.evaluate(() => {
                const htmlLang = document.documentElement.getAttribute('lang') || '';
                const title = (document.title || '').trim();
                const imgsMissingAlt = [...document.querySelectorAll('img')].filter((img) => img.getAttribute('alt') === null).length;

                const headingLevels = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
                    .filter((el) => el.offsetParent !== null)
                    .map((el) => Number(el.tagName.slice(1)));

                let headingSkips = 0;
                for (let i = 1; i < headingLevels.length; i++) {
                    if (headingLevels[i] - headingLevels[i - 1] > 1) {
                        headingSkips += 1;
                    }
                }

                const unlabelledControls = [...document.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea')]
                    .filter((el) => {
                        if (el.offsetParent === null) return false;
                        // Ignore third-party injected decorative helpers with aria-hidden or presentation
                        if (el.getAttribute('aria-hidden') === 'true' || el.closest('[aria-hidden="true"]')) return false;
                        const imgAlt = [...el.querySelectorAll('img[alt]')]
                            .map((i) => (i.getAttribute('alt') || '').trim())
                            .filter(Boolean)
                            .join(' ');
                        const label =
                            (el.innerText || el.textContent || '').trim() ||
                            (el.getAttribute('aria-label') || '').trim() ||
                            (el.getAttribute('aria-labelledby') || '').trim() ||
                            (el.getAttribute('title') || '').trim() ||
                            (el.getAttribute('placeholder') || '').trim() ||
                            imgAlt;
                        if (label) return false;
                        if (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) return false;
                        if (el.closest('label')) return false;
                        return true;
                    })
                    .slice(0, 5)
                    .map((el) => `${el.tagName}#${el.id || ''}.${el.className || ''}`);

                const sampleEl = document.querySelector('main p, main h1, h1, body');
                const sampleStyle = getComputedStyle(sampleEl);
                const bgLayers = [];
                let cur = sampleEl;
                while (cur) {
                    bgLayers.push(getComputedStyle(cur).backgroundColor);
                    cur = cur.parentElement;
                }
                const theme = document.documentElement.getAttribute('data-bs-theme') || 'light';
                return {
                    htmlLang,
                    title,
                    theme,
                    hasMainLandmark: Boolean(document.querySelector('main, [role="main"]')),
                    imgsMissingAlt,
                    headingSkips,
                    unlabelledControls,
                    sampleFg: sampleStyle.color,
                    bgLayers,
                };
            });

            expect(audit.htmlLang.length, `Missing <html lang> on ${route}`).toBeGreaterThanOrEqual(2);
            expect(audit.title.length, `Missing <title> on ${route}`).toBeGreaterThan(2);
            expect(audit.imgsMissingAlt, `Images without alt on ${route}`).toBe(0);
            expect(audit.hasMainLandmark, `Missing <main> landmark on ${route}`).toBe(true);
            expect(audit.unlabelledControls, `Unlabelled interactive controls on ${route}`).toEqual([]);

            let effectiveBg = audit.theme === 'dark' ? [10, 11, 15, 1] : [248, 250, 252, 1];
            for (const layerStr of [...audit.bgLayers].reverse()) {
                const parsed = parseRgba(layerStr);
                if (parsed && parsed[3] > 0) effectiveBg = blendRgba(parsed, effectiveBg);
            }
            const fgParsed = parseRgba(audit.sampleFg);
            const ratio = contrastRatio(fgParsed, effectiveBg);
            if (ratio !== null) {
                expect(ratio, `Text contrast too low (${ratio.toFixed(2)}) on ${route}`).toBeGreaterThanOrEqual(4.5);
            }
        }

        // Verify dark surface contrast + prefers-reduced-motion behavior on main Admin shell
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto('/index.html', { waitUntil: 'load' });
        await page.locator('#header-theme-toggle').click();
        await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');
        await page.waitForTimeout(100);

        const darkAudit = await page.evaluate(() => {
            const bodyStyle = getComputedStyle(document.body);
            const card = document.querySelector('.card, .xv-card');
            const transitionDuration = card ? getComputedStyle(card).transitionDuration : '0s';
            return {
                fg: bodyStyle.color,
                bg: bodyStyle.backgroundColor,
                transitionDuration,
            };
        });
        const darkRatio = contrastRatio(parseRgba(darkAudit.fg), parseRgba(darkAudit.bg));
        if (darkRatio !== null) {
            expect(darkRatio, `Dark mode body contrast too low (${darkRatio.toFixed(2)})`).toBeGreaterThanOrEqual(4.5);
        }
        const durationSeconds = Number.parseFloat(darkAudit.transitionDuration || '0');
        expect(durationSeconds, `Expected reduced motion transitionDuration <= 2ms, got ${darkAudit.transitionDuration}`).toBeLessThanOrEqual(0.002);
    });

    test('Visual Regression & Component Matrix: broken-media=0, theme delta & 6 component categories', async ({ page }) => {
        for (const route of ['/index.html', '/dashboard-v2.html', '/login.html', '/standalone-dashboards/index.html']) {
            await page.goto(route, { waitUntil: 'load' });
            await page.waitForTimeout(200);
            const brokenImages = await page.evaluate(() =>
                [...document.querySelectorAll('img')]
                    .filter((img) => img.offsetParent !== null && (!img.complete || img.naturalWidth === 0))
                    .map((img) => img.getAttribute('src'))
            );
            expect(brokenImages, `Broken visible images on ${route}`).toEqual([]);
        }

        // Component Regression Sweep across 6 representative categories in Component Playground
        await page.goto('/component-playground.html', { waitUntil: 'load' });
        for (const compId of ['1', '3', '6', '9', '17', '24']) {
            await page.locator(`[data-pg-id="${compId}"]`).click();
            await expect(page.locator('#pgSchemaTableBody tr').first()).toBeVisible();
            const codeLen = await page.locator('#pgCodeOutput').evaluate((el) => (el.textContent || '').trim().length);
            expect(codeLen, `Empty generated code for playground component #${compId}`).toBeGreaterThan(20);
        }

        // Visual baseline Light vs Dark buffer sanity check
        const desktopShot = await page.screenshot({ fullPage: false });
        await page.locator('[data-pg-surface="dark"]').click();
        const darkShot = await page.screenshot({ fullPage: false });
        expect(desktopShot.byteLength).toBeGreaterThan(8000);
        expect(darkShot.byteLength).toBeGreaterThan(8000);
        expect(Buffer.compare(desktopShot, darkShot)).not.toBe(0);

        // Chart Suites Verification (HTTP & offline file://): ApexCharts, Chart.js, ECharts, Highcharts
        for (const chartSpec of [
            { route: '/apexcharts.html', selectors: ['#apexSpline svg', '#apexColumn svg', '#apexDonut svg', '#apexRadar svg'] },
            { route: '/chartjs.html', selectors: ['canvas'] },
            { route: '/e-chart.html', selectors: ['#barChart canvas', '#miniPie canvas', '#trafficPie canvas', '#deviceArea canvas'] },
            { route: '/highchart.html', selectors: ['#highchartLine svg.highcharts-root', '#highchartArea svg.highcharts-root'] },
        ]) {
            const chartErrs = [];
            page.on('pageerror', (e) => chartErrs.push(e.message));
            await page.goto(chartSpec.route, { waitUntil: 'load' });
            await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
            await page.waitForTimeout(350);
            for (const sel of chartSpec.selectors) {
                await expect(page.locator(sel).first(), `Missing rendered chart ${sel} on ${chartSpec.route}`).toBeVisible();
            }
            expect(chartErrs, `Chart JS errors on ${chartSpec.route}`).toEqual([]);
        }

        // Verify ApexCharts specifically executes cleanly over double-clicked file:// classic bundle
        const apexFileErrs = [];
        page.on('pageerror', (e) => apexFileErrs.push(e.message));
        await page.goto('file:///' + path.resolve('dist/apexcharts.html').replace(/\\/g, '/'), { waitUntil: 'load' });
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(350);
        for (const sel of ['#apexSpline svg', '#apexColumn svg', '#apexDonut svg', '#apexRadar svg']) {
            await expect(page.locator(sel).first(), `Missing offline file:// ${sel}`).toBeVisible();
        }
        expect(apexFileErrs, 'ApexCharts offline file:// errors').toEqual([]);
    });

    test('Independent Standalone Builds Verification: all 7 apps (manifest, SW scope, storage & file://)', async ({ page }) => {
        const manifestRes = await page.goto('/standalone-dashboards/manifest.json', { waitUntil: 'load' });
        const manifest = await manifestRes.json();
        expect(manifest.modules).toHaveLength(7);

        for (const mod of manifest.modules) {
            const pageErrors = [];
            const failedReqs = [];
            const onErr = (err) => pageErrors.push(err.message);
            const onRes = (res) => {
                if (res.status() >= 400 && !res.url().includes('favicon')) {
                    failedReqs.push(`${res.status()} ${res.url()}`);
                }
            };
            page.on('pageerror', onErr);
            page.on('response', onRes);

            await page.goto(`/standalone-dashboards/${mod.folder}/index.html`, { waitUntil: 'load' });

            const appState = await page.evaluate(() => ({
                appId: window.XIVIG_APP_ID,
                root: window.XIVIG_ROOT,
                crossLinks: [...document.querySelectorAll('a[href]')]
                    .map((a) => a.getAttribute('href') || '')
                    .filter((h) => h.includes('standalone-dashboards/') || h.startsWith('../')),
            }));
            expect(appState.appId).toBe(`standalone-${mod.id}`);
            expect(appState.root).toBe('./');
            expect(appState.crossLinks, `Cross-dashboard link leak inside ${mod.folder}`).toEqual([]);

            // Toggle dark theme in this standalone app and confirm key isolation
            await page.locator('#header-theme-toggle').click();
            await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');
            const storageKeyVal = await page.evaluate((id) => localStorage.getItem(`xivig-global-theme__standalone-${id}`), mod.id);
            expect(storageKeyVal).toBe('dark');

            // Verify secondary route inside this standalone build loads cleanly
            const secondary = (mod.quickLinks || []).find((q) => q.path && q.path !== 'index.html');
            if (secondary) {
                await page.goto(`/standalone-dashboards/${mod.folder}/${secondary.path}`, { waitUntil: 'load' });
                await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');
            }

            // Verify scoped manifest.webmanifest and sw.js
            const pwaCheck = await page.evaluate(async (id) => {
                const mRes = await fetch('./manifest.webmanifest');
                const mJson = await mRes.json();
                const swRes = await fetch('./sw.js');
                const swText = await swRes.text();
                return {
                    startUrl: mJson.start_url,
                    scope: mJson.scope,
                    hasCacheName: swText.includes(`xivig-standalone-${id}-shell-v1`),
                };
            }, mod.id);

            expect(pwaCheck.startUrl).toBe('./index.html');
            expect(pwaCheck.scope).toBe('./');
            expect(pwaCheck.hasCacheName).toBe(true);

            // Offline file:// execution check per standalone package
            const offlineUrl = 'file:///' + path.resolve(`dist/standalone-dashboards/${mod.folder}/index.html`).replace(/\\/g, '/');
            await page.goto(offlineUrl, { waitUntil: 'load' });
            const hasStatic = await page.evaluate(() => Boolean(window.XIVIG_STATIC_DATA && window.XIVIG_STATIC_DATA['routes-manifest.json']));
            expect(hasStatic, `Missing offline XIVIG_STATIC_DATA on file:// for ${mod.folder}`).toBe(true);

            page.off('pageerror', onErr);
            page.off('response', onRes);
            expect(pageErrors, `JS pageerrors in standalone ${mod.folder}`).toEqual([]);
            expect(failedReqs, `HTTP >=400 requests in standalone ${mod.folder}`).toEqual([]);
        }
    });

    test('Full Source Page Inventory Audit: UI consistency, WCAG landmarks/alt/headings & zero JS/404 errors', async ({ page }) => {
        test.setTimeout(120_000);
        const invRes = await page.goto('/data/page-inventory.json', { waitUntil: 'load' });
        const inventory = await invRes.json();
        expect(inventory.totalSourcePages).toBeGreaterThan(0);
        expect(inventory.compiledPagesMatched).toBe(inventory.totalSourcePages);

        await page.setViewportSize({ width: 1280, height: 800 });

        for (const entry of inventory.pages) {
            const pageErrors = [];
            const failedReqs = [];
            const onErr = (err) => pageErrors.push(err.message);
            const onRes = (res) => {
                if (res.status() >= 400 && !res.url().includes('favicon')) {
                    failedReqs.push(`${res.status()} ${res.url()}`);
                }
            };
            page.on('pageerror', onErr);
            page.on('response', onRes);

            await page.goto(`/${entry.route}`, { waitUntil: 'domcontentloaded' });

            const diag = await page.evaluate(() => ({
                lang: document.documentElement.getAttribute('lang') || '',
                title: (document.title || '').trim(),
                hasMainOrWrapper: Boolean(document.querySelector('main, [role="main"], .error-card, .auth-card, .hero-section')),
                headingCount: document.querySelectorAll('h1, h2').length,
                imgsMissingAlt: [...document.querySelectorAll('img')].filter((i) => i.getAttribute('alt') === null).length,
                overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
            }));

            page.off('pageerror', onErr);
            page.off('response', onRes);

            expect(pageErrors, `JS error on /${entry.route}`).toEqual([]);
            expect(failedReqs, `HTTP >=400 asset/route failure on /${entry.route}`).toEqual([]);
            expect(diag.lang.length, `Missing <html lang> on /${entry.route}`).toBeGreaterThanOrEqual(2);
            expect(diag.title.length, `Empty <title> on /${entry.route}`).toBeGreaterThan(1);
            expect(diag.hasMainOrWrapper, `Missing main landmark/container on /${entry.route}`).toBe(true);
            expect(diag.headingCount, `Missing top-level heading on /${entry.route}`).toBeGreaterThanOrEqual(1);
            expect(diag.imgsMissingAlt, `Images without alt on /${entry.route}`).toBe(0);
            expect(diag.overflow, `Desktop horizontal overflow on /${entry.route}`).toBe(false);
        }
    });

    test('Multi-Page Brand Website (home/): navigation, pricing toggle, contact form & offline file:// execution', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await page.goto('/home/index.html', { waitUntil: 'load' });
        await expect(page.locator('h1')).toContainText('Next Generation');
        const navNonBlocking = await page.evaluate(() => {
            const navRect = document.getElementById('mainNav')?.getBoundingClientRect();
            const mainRect = document.getElementById('main-content')?.getBoundingClientRect();
            const heroImg = document.querySelector('header#home img');
            const stylesheets = [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.getAttribute('href') || '');
            return {
                navBottom: navRect?.bottom || 0,
                mainTop: mainRect?.top || 0,
                heroLoading: heroImg?.getAttribute('loading'),
                hasFancyboxCss: stylesheets.some((s) => s.includes('fancybox')),
                hasFontAwesomeCss: stylesheets.some((s) => s.includes('font-awesome')),
            };
        });
        expect(navNonBlocking.navBottom).toBeLessThanOrEqual(navNonBlocking.mainTop + 1);
        expect(navNonBlocking.heroLoading).toBe('eager');
        expect(navNonBlocking.hasFancyboxCss).toBe(false);
        expect(navNonBlocking.hasFontAwesomeCss).toBe(false);
        await expect(page.locator('#academyHomeRoot a[href^="../academy-course.html"]').first()).toBeVisible();
        await expect(page.locator('#blogHomeRoot a[href^="../blog-detail.html"]').first()).toBeVisible();

        // Navigate across dedicated brand pages
        await page.locator('#navbarNav a[href="features.html"]').click();
        await expect(page).toHaveURL(/\/home\/features\.html$/);
        await expect(page.locator('h1')).toContainText('Ship Faster');

        await page.locator('#navbarNav a[href="about.html"]').click();
        await expect(page).toHaveURL(/\/home\/about\.html$/);
        await expect(page.locator('h1')).toContainText('Engineered for Velocity');

        await page.locator('#navbarNav a[href="pricing.html"]').click();
        await expect(page).toHaveURL(/\/home\/pricing\.html$/);
        await page.waitForLoadState('load');
        await expect(page.locator('#price-pro')).toHaveText('29');
        await page.locator('.pricing-toggle-btn[data-type="annual"]').click();
        await expect(page.locator('#price-pro')).toHaveText('22');

        await page.locator('#navbarNav a[href="contact.html"]').click();
        await expect(page).toHaveURL(/\/home\/contact\.html$/);
        await page.locator('#contactFullName').fill('Taylor Morgan');
        await page.locator('#contactEmail').fill('taylor@xivig.dev');
        await page.locator('#contactMessage').fill('Testing multi-page brand contact inquiry flow.');
        await page.locator('#brandContactForm button[type="submit"]').click();
        await expect(page.locator('#brandContactSuccess')).toBeVisible();

        await page.locator('#navbarNav a[href="docs.html"]').click();
        await expect(page).toHaveURL(/\/home\/docs\.html$/);
        await page.waitForLoadState('load');
        await expect(page.locator('h1')).toContainText('XIVIG Architecture');
        await page.locator('#homeDocFilter').fill('Porcelain');
        await expect(page.locator('#design-tokens')).toBeVisible();
        await expect(page.locator('#quick-start')).toHaveClass(/d-none/);

        // Verify Blog and Academy share the exact same brand header grammar + rich content + hash scrolling
        await page.locator('#navbarNav a[href="../blog.html"]').click();
        await expect(page).toHaveURL(/\/blog\.html$/);
        await expect(page.locator('#navbarNav a[href="home/docs.html"]')).toBeVisible();
        await expect(page.locator('#publicBlogResults article')).toHaveCount(6);

        await page.locator('#publicBlogResults article a').first().click();
        await expect(page).toHaveURL(/\/blog-detail\.html\?slug=/);
        await expect(page.locator('.journal-article-sidebar nav a').first()).toBeVisible();
        await expect(page.locator('.journal-comments')).toBeVisible();

        await page.goto('/academy.html#instructors', { waitUntil: 'load' });
        await expect(page.locator('#navbarNav a[href="home/index.html"]')).toBeVisible();
        await expect(page.locator('#navbarNav a[href="home/docs.html"]')).toBeVisible();
        await expect(page.locator('#instructors')).toBeInViewport();

        await page.goto('/home/index.html#academy', { waitUntil: 'load' });
        await expect(page.locator('#academy')).toBeInViewport();

        // Academy dropdown opens smoothly on hover, stays open over menu, and supports click/Escape
        const academyItem = page.locator('.home-academy-nav-item');
        const academyMenu = academyItem.locator('.home-academy-menu');
        await academyItem.locator('.home-academy-link').hover();
        await expect(academyMenu).toBeVisible();
        await expect(academyMenu).toHaveCSS('opacity', '1');
        await academyMenu.locator('.home-academy-menu__item').first().hover();
        await expect(academyMenu).toBeVisible();
        await page.mouse.move(20, 20);
        await expect(academyMenu).toHaveCSS('visibility', 'hidden');
        await page.locator('#academyNavDropdown').click();
        await expect(academyMenu).toHaveClass(/\bshow\b/);
        await page.keyboard.press('Escape');
        await expect(academyMenu).not.toHaveClass(/\bshow\b/);

        await page.goto('/home/learning-paths.html', { waitUntil: 'load' });
        await expect(page.locator('h1')).toContainText('Learning Paths');
        await expect(page.locator('#learningPathsRoot article')).toHaveCount(4);
        await page.locator('[data-path-track="Cloud & DevOps"]').click();
        await expect(page.locator('#learningPathsRoot article')).toHaveCount(1);

        await page.goto('/home/instructors.html', { waitUntil: 'load' });
        await expect(page.locator('h1')).toContainText('Systems Architects');
        await expect(page.locator('#instructorsDirectoryRoot article')).toHaveCount(6);
        await page.locator('#instructorSearchInput').fill('Marcus Vance');
        await expect(page.locator('#instructorsDirectoryRoot article')).toHaveCount(1);

        // Offline file:// execution check on standalone root home/
        const offlineHomeUrl = 'file:///' + path.resolve('home/index.html').replace(/\\/g, '/');
        await page.goto(offlineHomeUrl, { waitUntil: 'load' });
        await expect(page.locator('h1')).toContainText('Next Generation');
        await expect(page.locator('#academyHomeRoot')).toContainText('View course');
        await expect(page.locator('#blogHomeRoot article')).toHaveCount(3);

        expect(pageErrors, 'JS errors on multi-page brand site').toEqual([]);
    });

    test('Course Admin Backend: Dashboard, Catalog, Studio Draft Preservation, Students & Full Instructor CRUD', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (err) => pageErrors.push(String(err)));

        // 1. Course Admin Dashboard
        await page.goto('/course-dashboard.html', { waitUntil: 'load' });
        await expect(page.locator('#courseAdminDashboardRoot')).toContainText('Learning operations');
        await expect(page.locator('a[href="course-catalog.html"]').first()).toBeVisible();

        // 2. Course Catalog (filter + duplicate course)
        await page.goto('/course-catalog.html', { waitUntil: 'load' });
        await expect(page.locator('#courseCatalogRoot')).toContainText('Course portfolio');
        const initialCards = await page.locator('[data-cat-duplicate]').count();
        await page.locator('[data-cat-duplicate]').first().click();
        await expect(page.locator('[data-cat-duplicate]')).toHaveCount(initialCards + 1);

        // 3. Course Studio ?id= opens Builder and preserves unsaved fields when adding a module
        await page.goto('/course-studio.html?id=crs-1', { waitUntil: 'load' });
        await expect(page.locator('#lmsStudioBuilder')).not.toHaveClass(/d-none/);
        await page.locator('#lmsCourseTitle').fill('Preserved Course Draft Title');
        await page.locator('#lmsAddModule').click();
        await expect(page.locator('#lmsCourseTitle')).toHaveValue('Preserved Course Draft Title');

        // 4. Learners & Enrollments page
        await page.goto('/course-students.html', { waitUntil: 'load' });
        await expect(page.locator('#courseStudentsRoot')).toContainText('Enrollment registry');
        await expect(page.locator('#exportEnrollmentsCsv')).toBeVisible();

        // 5. Full Instructor CRUD (Create, Edit, Search, and sync with Course Studio Instructors tab)
        await page.goto('/course-instructors.html', { waitUntil: 'load' });
        await page.locator('#instCrudName').fill('Dr. Maya Lin');
        await page.locator('#instCrudTitle').fill('Staff Systems Architect');
        await page.locator('#instCrudSpecInput').fill('Cloud Security');
        await page.locator('#instCrudEmail').fill('maya@xivig.dev');
        await page.locator('#lmsInstructorAddForm button[type="submit"]').click();
        await expect(page.locator('#courseInstructorsRoot')).toContainText('Dr. Maya Lin');

        await page.locator('#instCrudSearch').fill('Maya Lin');
        await expect(page.locator('#courseInstructorsRoot article')).toHaveCount(1);
        await page.locator('[data-instructor-edit]').first().click();
        await page.locator('#instCrudTitle').fill('Chief Security Architect');
        await page.locator('#lmsInstructorAddForm button[type="submit"]').click();
        await expect(page.locator('#courseInstructorsRoot')).toContainText('Chief Security Architect');

        await page.goto('/course-studio.html?tab=instructors', { waitUntil: 'load' });
        await expect(page.locator('#lmsStudioInstructors')).toContainText('Dr. Maya Lin');

        expect(pageErrors, 'JS errors across Course Admin pages').toEqual([]);
    });

    test('Projects Dashboard: Full List, Details, Create/Edit, Timeline & Live Budget Reports', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (err) => pageErrors.push(String(err)));

        // 1. Project List (KPIs, Grid/Table toggle, filters, clone)
        await page.goto('/project-list.html', { waitUntil: 'load' });
        await expect(page.locator('#prjKpiTotal')).toHaveText('6');
        await page.locator('[data-prj-view="table"]').click();
        await expect(page.locator('#projectListRoot table tbody tr')).toHaveCount(6);
        await page.locator('[data-prj-view="grid"]').click();

        // 2. Project Add & redirect to Project Details
        await page.goto('/project-add.html', { waitUntil: 'load' });
        await page.locator('#prjNameInput').fill('Quantum Edge Observability');
        await page.locator('#prjClientInput').fill('HyperScale Corp');
        await page.locator('#prjPrioritySelect').selectOption('Critical', { force: true });
        await page.locator('#prjBudgetInput').fill('$120,000');
        await page.locator('#prjSpentInput').fill('45000');
        await page.locator('#projectEditorForm button[type="submit"]').click();
        await expect(page).toHaveURL(/\/project-details\.html\?id=/);
        await expect(page.locator('#projectDetailsRoot h1')).toContainText('Quantum Edge Observability');

        // 3. Project Details milestone toggle & activity note
        await page.locator('#prjNewMilestoneInput').fill('Canary SLA Sign-off');
        await page.locator('#prjAddMilestoneForm button[type="submit"]').click();
        await expect(page.locator('#prjMilestonesList')).toContainText('Canary SLA Sign-off');
        await page.locator('#prjActivityInput').fill('Deployment readiness approved.');
        await page.locator('#prjActivityForm button[type="submit"]').click();
        await expect(page.locator('#projectDetailsRoot')).toContainText('Deployment readiness approved.');

        // 4. Project Edit preserves and updates fields
        await page.goto('/project-edit.html?id=prj-1', { waitUntil: 'load' });
        await expect(page.locator('#prjNameInput')).toHaveValue('XIVIG Unified Design System v3');

        // 5. Project Timeline renders live roadmaps and checkpoints
        await page.goto('/project-timeline.html', { waitUntil: 'load' });
        await expect(page.locator('#projectTimelineRoot')).toContainText('Quantum Edge Observability');
        await expect(page.locator('#projectTimelineRoot')).toContainText('Upcoming Checkpoints');

        // 6. Project Budget & Reports computes live financials and renders charts
        await page.goto('/project-reports.html', { waitUntil: 'load' });
        await expect(page.locator('#projectReportsRoot')).toContainText('Quantum Edge Observability');
        await expect(page.locator('#projectBudgetChart')).toBeVisible();
        await expect(page.locator('#projectStatusChart')).toBeVisible();

        expect(pageErrors, 'JS errors across Project Dashboard pages').toEqual([]);
    });
});
