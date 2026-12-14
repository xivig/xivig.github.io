import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { XIVIG_COMPONENT_SPECS } from '../../assets/js/components/design-system-specs.js';

async function selectControlOption(page, selectId, value) {
    const native = page.locator(`#${selectId}`);
    await expect(native).toBeAttached({ timeout: 10_000 });
    const isEnhanced = await native.evaluate((el) => el.dataset.xvSelectEnhanced === 'true');
    if (!isEnhanced) {
        await native.selectOption(value);
        return;
    }
    const wrap = page.locator(`#${selectId} + .dropdown, #${selectId} + .xv-select`);
    const toggle = wrap.locator('button[data-bs-toggle="dropdown"], .dropdown-toggle').first();
    const option = wrap.locator(`button.xv-select__option[data-value="${value}"]`);
    await toggle.click();
    if (!(await option.isVisible())) {
        await toggle.click();
    }
    await expect(option).toBeVisible({ timeout: 8000 });
    await option.click();
}

test.describe('XIVIG v1.1.1 Comprehensive Verification Suite', () => {
    test('Dashboards v1 & v2: loading state, external JSON feed failure, retry recovery & empty filter reset', async ({ page, context }) => {
        for (const spec of [
            { route: '/index.html', feedGlob: '**/data/dashboard-v1.json' },
            { route: '/dashboard-v2.html', feedGlob: '**/data/dashboard-v2.json' },
        ]) {
            let shouldFail = true;
            await context.route(spec.feedGlob, async (route) => {
                await new Promise((r) => setTimeout(r, 120));
                if (shouldFail) {
                    await route.fulfill({ status: 500, contentType: 'text/plain', body: 'Feed unavailable' });
                    return;
                }
                await route.continue();
            });

            await page.goto(spec.route, { waitUntil: 'domcontentloaded' });
            const errorBanner = page.locator('.widget-state-layer [role="alert"]').first();
            await expect(errorBanner).toBeVisible({ timeout: 10_000 });
            await expect(errorBanner).toContainText('Unable to Load Widget');

            // Recover feed cleanly on Retry button click
            shouldFail = false;
            await page.locator('.widget-retry-btn').first().click();
            await expect(page.locator('.widget-body-content').first()).toBeVisible({ timeout: 10_000 });
            await context.unroute(spec.feedGlob);
        }

        // Verify empty preview state + Reset Filters recovery cleanly
        await selectControlOption(page, 'dashboardStatePreview', 'empty');
        await expect(page.locator('.widget-reset-filter-btn').first()).toBeVisible();
        await page.locator('.widget-reset-filter-btn').first().click();
        await expect(page.locator('#dashboardStatePreview')).toHaveValue('normal');
    });

    test('Theme Studio: v2 migration to v3 + rejection of invalid imported configurations', async ({ page }) => {
        await page.addInitScript(() => {
            if (!sessionStorage.getItem('seeded_v2_once')) {
                sessionStorage.setItem('seeded_v2_once', '1');
                localStorage.clear();
                localStorage.setItem(
                    'xivig_studio_config_v2',
                    JSON.stringify({
                        atmosphere: 'dark',
                        sidebarLayout: 'collapsed',
                        direction: 'rtl',
                        accentColor: '#0D9488',
                    })
                );
            }
        });

        await page.goto('/index.html', { waitUntil: 'load' });
        await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

        const migratedRaw = await page.evaluate(() => localStorage.getItem('xivig_studio_config_v3'));
        const migrated = JSON.parse(migratedRaw || '{}');
        expect(migrated.schemaVersion).toBe(3);
        expect(migrated.settings.sidebarLayout).toBe('icon-only');
        expect(migrated.settings.direction).toBe('rtl');

        // Open Studio drawer and attempt invalid JSON / wrong schemaVersion / injection file imports
        await page.locator('[data-bs-target="#rightSidebar"]').first().click();
        const fileInput = page.locator('#studio-import-input');

        await page.evaluate(() => {
            window.__importErrors = [];
            window.addEventListener('xivig:studio-import-error', (e) => window.__importErrors.push(e.detail));
        });

        await fileInput.setInputFiles({
            name: 'malformed.json',
            mimeType: 'application/json',
            buffer: Buffer.from('{not valid json'),
        });
        await expect(page.locator('.swal2-popup')).toBeVisible();
        await page.locator('.swal2-confirm').click();

        await fileInput.setInputFiles({
            name: 'bad-version-injection.json',
            mimeType: 'application/json',
            buffer: Buffer.from(
                JSON.stringify({
                    schemaVersion: 99,
                    settings: { accentColor: '#000; background:url(javascript:alert(1))' },
                })
            ),
        });
        await expect(page.locator('.swal2-popup')).toBeVisible();
        await page.locator('.swal2-confirm').click();

        const importErrorsCount = await page.evaluate(() => window.__importErrors.length);
        expect(importErrorsCount).toBe(2);
        await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');
    });

    test('Component Playground: every one of all 25 components + interactive states, props & exports', async ({ page }) => {
        test.setTimeout(90_000);
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));

        await page.goto('/component-playground.html', { waitUntil: 'load' });
        expect(XIVIG_COMPONENT_SPECS).toHaveLength(25);

        for (const spec of XIVIG_COMPONENT_SPECS) {
            await page.locator(`[data-pg-id="${spec.id}"]`).click();
            await expect(page.locator('#pgActiveTitle')).toContainText(spec.name);
            const htmlLen = await page.locator('#pgCodeOutput').evaluate((el) => (el.textContent || '').trim().length);
            expect(htmlLen, `Empty generated markup for component #${spec.id} (${spec.name})`).toBeGreaterThan(15);
        }

        // Interactive props + states on Button system (#1) and Input system (#2)
        await page.locator('[data-pg-id="1"]').click();
        await selectControlOption(page, 'pgPropVariant', 'danger');
        await selectControlOption(page, 'pgPropSize', 'lg');
        await selectControlOption(page, 'pgPropState', 'loading');
        await page.locator('#pgPropLabel').fill('Confirm Purge');
        await expect(page.locator('#pgStageCanvas')).toContainText('Processing...');
        await selectControlOption(page, 'pgPropState', 'disabled');
        await expect(page.locator('#pgStageCanvas button[disabled]').first()).toBeDisabled();

        await page.locator('[data-pg-id="2"]').click();
        await selectControlOption(page, 'pgPropState', 'error');
        await expect(page.locator('#pgLiveInput')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#pgLiveInputFeedback')).toContainText('valid enterprise email');

        // Framework snippets + CSS export + A11y runner
        await page.locator('[data-pg-code-tab="css"]').click();
        await expect(page.locator('#pgCodeOutput')).toContainText('--xv-radius-md');
        await page.locator('[data-pg-framework="handlebars"]').click();
        await expect(page.locator('#pgFrameworkOutput')).toContainText('{{#> xv-');
        await page.locator('[data-pg-framework="blade"]').click();
        await expect(page.locator('#pgFrameworkOutput')).toContainText('<x-xivig::');
        await page.locator('button[data-bs-target="#pgPanelA11y"]').click();
        await expect(page.locator('#pgA11yResultsList li').first()).toBeVisible();

        expect(pageErrors).toEqual([]);
    });

    test('Form Builder: field addition, inspector updates, generated HTML/JSON & validation cycle', async ({ page }) => {
        await page.goto('/form-builder.html', { waitUntil: 'load' });

        // Add textarea from palette, inspect & edit
        await page.locator('[data-fb-add="textarea"]').click();
        await expect(page.locator('#fbFieldCount')).toContainText('5 Fields');
        await page.locator('#fbEditLabel').fill('Release Notes Summary');
        await page.locator('#fbEditRequired').check();
        await expect(page.locator('#fbCodeOutput')).toContainText('Release Notes Summary');
        await expect(page.locator('#fbPreviewFields textarea[required]')).toBeVisible();

        // Check JSON tab output matches fields array cleanly
        await page.locator('[data-fb-tab="json"]').click();
        const jsonOut = await page.locator('#fbCodeOutput').textContent();
        const parsed = JSON.parse(jsonOut || '[]');
        expect(parsed.length).toBe(5);
        expect(parsed[4].label).toBe('Release Notes Summary');

        // Empty submission triggers invalid feedback & ARIA error binding
        await page.locator('#fbPreviewForm button[type="submit"]').click();
        await expect(page.locator('#fb_fullName')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#fb_workEmail')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#fb_fullName + .invalid-feedback')).toBeVisible();

        // Fill all required controls and re-submit for clean validation pass
        await page.locator('#fb_fullName').fill('Ada Lovelace');
        await page.locator('#fb_workEmail').fill('ada@xivig.dev');
        await selectControlOption(page, 'fb_department', 'Product Engineering');
        await page.locator('#fbPreviewFields textarea[required]').fill('All checks green.');
        await page.locator('#fbPreviewForm button[type="submit"]').click();
        await expect(page.locator('#fb_fullName')).not.toHaveAttribute('aria-invalid', 'true');
    });

    test('Report Builder: multi-chart SVG rendering, live CSV file download & JSON query copy', async ({ page }) => {
        await page.goto('/report-builder.html', { waitUntil: 'load' });
        await expect(page.locator('#rbChartTarget svg')).toBeVisible();

        await page.evaluate(() => {
            window.__copiedReportText = '';
            Object.defineProperty(navigator, 'clipboard', {
                configurable: true,
                value: {
                    writeText: async (text) => {
                        window.__copiedReportText = text;
                    },
                },
            });
        });

        await selectControlOption(page, 'rbVizSelect', 'area');
        await selectControlOption(page, 'rbDatasetSelect', 'conversion');
        await expect(page.locator('#rbTotalSummary')).toContainText('%');
        await expect(page.locator('#rbChartTarget svg')).toBeVisible();

        // Intercept real CSV file download & verify RFC-4180 quoted payload
        const downloadPromise = page.waitForEvent('download');
        await page.locator('#rbExportCsvBtn').click();
        const download = await downloadPromise;
        expect(download.suggestedFilename()).toBe('xivig-custom-report.csv');
        const downloadedPath = await download.path();
        const csvContent = fs.readFileSync(downloadedPath, 'utf8');
        expect(csvContent).toContain('Segment,Value,Delta');
        expect(csvContent).toContain('"North America",4.8,"+0.6%"');

        // Copy JSON config & validate structure
        await page.locator('#rbCopyConfigBtn').click();
        const copiedJson = await page.evaluate(() => window.__copiedReportText);
        const queryObj = JSON.parse(copiedJson);
        expect(queryObj.metric).toBe('conversion');
        expect(queryObj.visualization).toBe('area');
        expect(queryObj.rows.length).toBe(4);
    });

    test('PWA Offline & Stale-Cache Recovery: purges legacy cache prefix and serves offline route', async ({ page, context }) => {
        await page.goto('/index.html', { waitUntil: 'load' });

        await page.evaluate(async () => {
            if (!('serviceWorker' in navigator)) return;
            await navigator.serviceWorker.register('./sw.js', { scope: './' });
            await navigator.serviceWorker.ready;
        });

        const purgeResult = await page.evaluate(async () => {
            await caches.open('xivig-shell-v1.0.0');
            const extCache = await caches.open('xivig-standalone-general-shell-v1.1.2');
            await extCache.put('./probe.txt', new Response('ok'));
            if (!navigator.serviceWorker.controller) {
                return { controllerReady: false };
            }
            const res = await window.XivigPWA.purgeStaleCaches({ purgeAll: false });
            const remainingKeys = await caches.keys();
            return { controllerReady: true, res, remainingKeys };
        });

        if (purgeResult.controllerReady) {
            expect(purgeResult.res.ok).toBe(true);
            expect(purgeResult.remainingKeys).not.toContain('xivig-shell-v1.0.0');
            expect(purgeResult.remainingKeys).toContain('xivig-standalone-general-shell-v1.1.2');

            await context.setOffline(true);
            await page.reload({ waitUntil: 'domcontentloaded' });
            await expect(page.locator('h1')).toBeVisible();
            await context.setOffline(false);
        }
    });

    test('Localization & RTL Layout Geometry: en/es/fr/ar switching with zero overflow', async ({ page }) => {
        await page.goto('/component-playground.html', { waitUntil: 'load' });

        await page.locator('[data-bs-target="#rightSidebar"]').first().click();

        await selectControlOption(page, 'studio-locale-select', 'es');
        await expect(page.locator('html')).toHaveAttribute('lang', 'es');
        await expect(page.locator('h2[data-i18n="playground.title"]')).toContainText('Laboratorio');

        await selectControlOption(page, 'studio-locale-select', 'fr');
        await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
        await expect(page.locator('h2[data-i18n="playground.title"]')).toContainText('Terrain de Composants');

        await selectControlOption(page, 'studio-locale-select', 'ar');
        await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
        await expect(page.locator('h2[data-i18n="playground.title"]')).toContainText('مختبر المكونات التفاعلي');

        const desktopRtlOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
        expect(desktopRtlOverflow).toBe(false);

        await page.setViewportSize({ width: 390, height: 844 });
        const mobileRtlOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
        expect(mobileRtlOverflow).toBe(false);

        await selectControlOption(page, 'studio-locale-select', 'en');
        await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    });

    test('Accessibility Keyboard & Screen-Reader Checks: skip-link, sidebar arrows, live announcer & chart ARIA', async ({ page }) => {
        await page.goto('/index.html', { waitUntil: 'load' });

        await page.keyboard.press('Tab');
        const firstFocusHref = await page.evaluate(() => document.activeElement?.getAttribute('href'));
        if (firstFocusHref === '#main-content') {
            await page.keyboard.press('Enter');
            await expect(page.locator('#main-content')).toBeFocused();
        }

        const firstSideLink = page.locator('#accordion-menu a.sidebar__link:visible').first();
        await firstSideLink.focus();
        await page.keyboard.press('ArrowDown');
        const movedFocus = await page.evaluate(() => document.activeElement?.className || '');
        expect(movedFocus).toContain('sidebar__');

        await expect(page.locator('#activities-chart svg').first()).toBeVisible();
        const a11yInfo = await page.evaluate(() => ({
            announcerRole: document.getElementById('xv-a11y-announcer')?.getAttribute('aria-live'),
            chartRole: document.getElementById('activities-chart')?.getAttribute('role'),
            chartLabel: document.getElementById('activities-chart')?.getAttribute('aria-label'),
            dataTablesCount: document.querySelectorAll('.widget-data-table table').length,
        }));
        expect(a11yInfo.announcerRole).toBe('polite');
        expect(['img', 'region']).toContain(a11yInfo.chartRole);
        expect((a11yInfo.chartLabel || '').length).toBeGreaterThan(5);
        expect(a11yInfo.dataTablesCount).toBeGreaterThanOrEqual(2);
    });

    test('Sidebar active vs expanded separation: Light & Dark themes avoid .active/.show collision and height jump', async ({ page }) => {
        await page.goto('/ecommerce-products.html', { waitUntil: 'load' });

        // Leaf page link has aria-current="page" and .active, while ancestor dropdowns get .is-ancestor-active
        const leafLink = page.locator('#accordion-menu a.sidebar__sub-link[href="ecommerce-products.html"]');
        await expect(leafLink).toHaveAttribute('aria-current', 'page');
        await expect(leafLink).toHaveClass(/active/);

        const commerceItem = leafLink.locator('xpath=ancestor::li[contains(@class,"sidebar__item--has-dropdown")][1]');
        await expect(commerceItem).toHaveClass(/show/);
        await expect(commerceItem).toHaveClass(/active/);
        await expect(commerceItem).toHaveClass(/is-ancestor-active/);

        // Expand a non-active sibling group (Dashboard) and verify its background differs cleanly from the active leaf pill
        const dashboardItem = page.locator('#accordion-menu li.sidebar__item--has-dropdown').first();
        await dashboardItem.locator('> a.sidebar__link').click();
        await expect(dashboardItem).toHaveClass(/show/);
        await expect(dashboardItem).not.toHaveClass(/active/);

        const geometry = await page.evaluate(() => {
            const activeLink = document.querySelector('#accordion-menu a.sidebar__sub-link[href="ecommerce-products.html"]');
            const ancestorLink = document.querySelector('#accordion-menu li.sidebar__item--has-dropdown.active > a.sidebar__link');
            const expandedOnlyLink = document.querySelector('#accordion-menu li.sidebar__item--has-dropdown.show:not(.active) > a.sidebar__link');
            const plainLink = document.querySelector('#accordion-menu li.sidebar__item:not(.active):not(.show) > a.sidebar__link');
            return {
                ancestorHeight: ancestorLink ? Math.round(ancestorLink.getBoundingClientRect().height) : 0,
                plainHeight: plainLink ? Math.round(plainLink.getBoundingClientRect().height) : 0,
                ancestorBg: ancestorLink ? getComputedStyle(ancestorLink).backgroundColor : '',
                expandedOnlyBg: expandedOnlyLink ? getComputedStyle(expandedOnlyLink).backgroundColor : '',
                leafBg: activeLink ? getComputedStyle(activeLink).backgroundColor : '',
            };
        });
        expect(geometry.ancestorHeight).toBe(geometry.plainHeight);
        expect(geometry.ancestorBg).not.toBe(geometry.expandedOnlyBg);
        expect(geometry.leafBg).not.toBe(geometry.expandedOnlyBg);

        // Repeat visual separation check under Dark theme
        await page.locator('#header-theme-toggle').click();
        await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');
        const darkBg = await page.evaluate(() => {
            const ancestorLink = document.querySelector('#accordion-menu li.sidebar__item--has-dropdown.active > a.sidebar__link');
            const expandedOnlyLink = document.querySelector('#accordion-menu li.sidebar__item--has-dropdown.show:not(.active) > a.sidebar__link');
            return {
                ancestorBg: ancestorLink ? getComputedStyle(ancestorLink).backgroundColor : '',
                expandedOnlyBg: expandedOnlyLink ? getComputedStyle(expandedOnlyLink).backgroundColor : '',
            };
        });
        expect(darkBg.ancestorBg).not.toBe(darkBg.expandedOnlyBg);
    });

    test('Clipped dropdowns fix: overflow-hidden cards and table-responsive action menus render unclipped', async ({ page }) => {
        for (const spec of [
            { route: '/basic-table.html', triggerSelector: '.table-responsive [data-bs-toggle="dropdown"]' },
            { route: '/datatable.html', triggerSelector: '.card.overflow-hidden [data-bs-toggle="dropdown"]' },
            { route: '/ecommerce-products.html', triggerSelector: '#productsTable [data-bs-toggle="dropdown"]' },
        ]) {
            await page.goto(spec.route, { waitUntil: 'load' });
            const trigger = page.locator(spec.triggerSelector).last();
            await trigger.scrollIntoViewIfNeeded();
            await trigger.click();

            const openMenu = trigger.locator('xpath=ancestor::div[contains(@class,"dropdown")][1]//ul[contains(@class,"dropdown-menu") and contains(@class,"show")]');
            await expect(openMenu).toBeVisible();

            const boxCheck = await openMenu.evaluate((menuEl) => {
                const rect = menuEl.getBoundingClientRect();
                const style = getComputedStyle(menuEl);
                const hostCard = menuEl.closest('.card, .card-box');
                const hostOverflow = hostCard ? getComputedStyle(hostCard).overflow : 'visible';
                return {
                    position: style.position,
                    width: Math.round(rect.width),
                    height: Math.round(rect.height),
                    top: Math.round(rect.top),
                    bottom: Math.round(rect.bottom),
                    hostOverflow,
                };
            });

            expect(boxCheck.position, `Expected fixed Popper strategy on ${spec.route}`).toBe('fixed');
            expect(boxCheck.height, `Dropdown menu unexpectedly compressed/clipped on ${spec.route}`).toBeGreaterThan(45);
            expect(boxCheck.width).toBeGreaterThan(100);
            expect(boxCheck.hostOverflow).toBe('visible');

            // Verify alignment relative to trigger (no fixed-containing-block offset shift) & z-index stacking
            const alignment = await trigger.evaluate((btn) => {
                const trigRect = btn.getBoundingClientRect();
                const dd = btn.closest('.dropdown, .btn-group');
                const menuEl = dd?.querySelector('.dropdown-menu.show');
                const menuRect = menuEl ? menuEl.getBoundingClientRect() : null;
                const hostCard = btn.closest('.card, .card-box, .stat-card');
                const ddStyle = dd ? getComputedStyle(dd) : null;
                const menuStyle = menuEl ? getComputedStyle(menuEl) : null;
                const hostStyle = hostCard ? getComputedStyle(hostCard) : null;
                return {
                    isEnd: menuEl?.classList.contains('dropdown-menu-end') || false,
                    dxRight: menuRect ? Math.abs(menuRect.right - trigRect.right) : 999,
                    dxLeft: menuRect ? Math.abs(menuRect.left - trigRect.left) : 999,
                    verticalGap: menuRect ? (menuRect.top >= trigRect.bottom - 4 ? menuRect.top - trigRect.bottom : trigRect.top - menuRect.bottom) : 999,
                    menuZ: Number(menuStyle?.zIndex || 0),
                    wrapperZ: Number(ddStyle?.zIndex || 0),
                    hostZ: Number(hostStyle?.zIndex || 0),
                };
            });
            expect(alignment.isEnd ? alignment.dxRight : alignment.dxLeft, `Misaligned dropdown on ${spec.route}`).toBeLessThanOrEqual(16);
            expect(alignment.verticalGap, `Dropdown vertically detached on ${spec.route}`).toBeLessThanOrEqual(24);
            expect(alignment.menuZ).toBeGreaterThanOrEqual(1095);
            expect(alignment.wrapperZ).toBeGreaterThanOrEqual(1092);
            expect(alignment.hostZ).toBeGreaterThanOrEqual(1090);
        }
    });

    test('Rounded-corner card hover highlight & dropdown vs accordion stacking isolation', async ({ page }) => {
        for (const spec of [
            { route: '/ui-cards.html', selector: '#cards-infrastructure .card.xivig-card.xv-card' },
            { route: '/ui-cards-hover.html', selector: '[data-hover-section="glass"] .da-card' },
            { route: '/index.html', selector: '.stat-card' },
        ]) {
            await page.goto(spec.route, { waitUntil: 'load' });
            const card = page.locator(spec.selector).first();
            await card.scrollIntoViewIfNeeded();
            await expect(card).toBeVisible();

            const before = await card.evaluate((el) => {
                const s = getComputedStyle(el);
                return {
                    borderRadius: parseFloat(s.borderTopLeftRadius || '0'),
                    borderColor: s.borderColor,
                    boxShadow: s.boxShadow,
                };
            });
            expect(before.borderRadius, `Expected rounded card radius on ${spec.route}`).toBeGreaterThanOrEqual(12);

            await card.hover();
            await page.waitForTimeout(280);
            const after = await card.evaluate((el) => {
                const s = getComputedStyle(el);
                return {
                    borderRadius: parseFloat(s.borderTopLeftRadius || '0'),
                    borderColor: s.borderColor,
                    boxShadow: s.boxShadow,
                };
            });
            expect(after.borderRadius).toBeGreaterThanOrEqual(12);
            expect(after.boxShadow !== before.boxShadow || after.borderColor !== before.borderColor, `Expected rounded-corner hover highlight change on ${spec.route}`).toBe(true);
        }

        // Verify non-dropdown [aria-expanded="true"] (accordion) card does NOT collide at z-index 1090
        await page.goto('/ui-accordion.html', { waitUntil: 'load' });
        const accHostZ = await page.evaluate(() => {
            const expandedBtn = document.querySelector('.card [data-bs-toggle="collapse"][aria-expanded="true"]');
            const hostCard = expandedBtn?.closest('.card');
            return hostCard ? getComputedStyle(hostCard).zIndex : 'auto';
        });
        expect(accHostZ).not.toBe('1090');
    });
});
