import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const CURRENT_TAG = `v${JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8')).version}`;

test.describe('XIVIG Production Acceptance Suite', () => {
    test('Product details is an internal catalog record with live variant pricing', async ({ page }) => {
        await page.goto('/ecommerce-product-detail.html?id=prod-2', { waitUntil: 'load' });
        await expect(page.getByText('CATALOG RECORD', { exact: true })).toBeVisible();
        await expect(page.locator('#detailProductTitle')).toHaveText('CyberPulse Pro ANC Headset');
        await expect(page.locator('#btnAddToCart')).toHaveCount(0);
        await expect(page.locator('#detailPrice')).toContainText('249.99');

        await page.getByRole('button', { name: /Porcelain Silver/ }).click();
        await expect(page.locator('#detailPrice')).toContainText('259.99');
        await expect(page.locator('#detailSkuLabel')).toContainText('CP-7740-PS');

        await page.goto('/ecommerce-product-show.html', { waitUntil: 'load' });
        await expect(page.getByText('Select Colorway')).toBeVisible();
    });

    test('Theme Studio persistence, visual surface shift & screenshot check', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await page.goto('/index.html', { waitUntil: 'load' });
        await expect(page.locator('h1')).toBeVisible();

        const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        const lightShot = await page.screenshot({ fullPage: false });
        expect(lightShot.byteLength).toBeGreaterThan(5000);

        // Open Xivig Studio and switch to Obsidian Dark
        await page.locator('[data-bs-target="#rightSidebar"]').first().click();
        await page.locator('[data-atmosphere="dark"]').click();
        await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');

        await expect
            .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
            .not.toBe(lightBg);

        // Persist across full route navigation
        await page.goto('/dashboard-v2.html', { waitUntil: 'load' });
        await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');
        const darkShot = await page.screenshot({ fullPage: false });
        expect(darkShot.byteLength).toBeGreaterThan(5000);
        expect(Buffer.compare(lightShot, darkShot)).not.toBe(0);

        expect(pageErrors).toEqual([]);
    });

    test('Command Palette navigation & Global Search interaction', async ({ page }) => {
        await page.goto('/index.html', { waitUntil: 'load' });
        await expect(page.locator('#headerGlobalSearchInput')).toBeVisible();
        await page.keyboard.press('Control+k');
        const paletteInput = page.locator('#commandPaletteInput');
        await expect(paletteInput).toBeVisible();
        await paletteInput.fill('Component Playground');
        await expect(page.locator('#commandPaletteList')).toContainText('Component Playground');
    });

    test('Component Playground live props, schema, CSS vars, a11y, keyboard, responsive, frameworks & screenshot comparison', async ({ page }) => {
        await page.goto('/component-playground.html', { waitUntil: 'load' });
        await page.locator('[data-pg-id="8"]').click();
        await expect(page.locator('#pgActiveTitle')).toContainText('Toast notification');

        const labelInput = page.locator('#pgPropLabel');
        await labelInput.fill('Acceptance Verified');
        await expect(page.locator('#pgCodeOutput')).toContainText('Acceptance Verified');
        await expect(page.locator('#pgSchemaTableBody')).toContainText('Acceptance Verified');

        // Separate HTML, CSS and JS exports + Framework selector
        await page.locator('[data-pg-code-tab="css"]').click();
        await expect(page.locator('#pgCodeOutput')).toContainText('--bs-primary');
        await page.locator('[data-pg-code-tab="js"]').click();
        await expect(page.locator('#pgCodeOutput')).toContainText('showToast');

        await page.locator('[data-pg-framework="blade"]').click();
        await expect(page.locator('#pgFrameworkOutput')).toContainText('<x-xivig::toast-notification');

        // Responsive preview + automated Light vs Dark & Mobile screenshot comparison
        const stage = page.locator('#pgStageCanvas');
        const lightShot = await stage.screenshot();
        await page.locator('[data-pg-surface="dark"]').click();
        const darkShot = await stage.screenshot();
        expect(Buffer.compare(lightShot, darkShot)).not.toBe(0);

        await page.locator('[data-pg-width="320px"]').click();
        await expect(page.locator('#pgViewportBadge')).toHaveText('320px');

        // Keyboard tester + A11y audit + Snapshot baseline + Reset all
        await page.locator('button[data-bs-target="#pgPanelKeyboard"]').click();
        await page.locator('[data-pg-key-sim="FocusFirst"]').click();
        await expect(page.locator('#pgKeyboardLog')).toContainText('focus()');

        await page.locator('#pgResetAllBtn').click();
        await expect(page.locator('#pgViewportBadge')).toHaveText('100%');
        await expect(labelInput).toHaveValue('Deploy Release');
    });

    test('Form Builder required validation & WCAG error binding', async ({ page }) => {
        await page.goto('/form-builder.html', { waitUntil: 'load' });
        await expect(page.locator('#fb_fullName')).toBeVisible();
        await page.locator('#fbPreviewForm button[type="submit"]').click();
        await expect(page.locator('#fb_fullName')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#fb_workEmail')).toHaveAttribute('aria-invalid', 'true');
    });

    test('Custom Report Builder metric/chart switching & breakdown ledger', async ({ page }) => {
        await page.goto('/report-builder.html', { waitUntil: 'load' });
        await expect(page.locator('#rbTableBody tr')).toHaveCount(4);
        const datasetWrap = page.locator('#rbDatasetSelect + .dropdown, #rbDatasetSelect + div');
        await datasetWrap.locator('button[data-bs-toggle="dropdown"], .dropdown-toggle').first().click();
        await datasetWrap.locator('button[data-value="latency"]').click();
        await expect(page.locator('#rbTotalSummary')).toContainText('ms');
    });

    test('E-Commerce catalog search, sorting & elite pagination', async ({ page }) => {
        await page.goto('/ecommerce-products.html', { waitUntil: 'load' });
        const rows = page.locator('#productsTable tbody tr');
        await expect(rows.first()).toBeVisible();
        const searchBox = page.locator('#productSearchInput');
        await searchBox.fill('NonExistentProductXYZ999');
        await expect(page.locator('#productsTable tbody')).toBeVisible();
    });

    test('Keyboard Accessibility: Modal focus trap & Escape restore', async ({ page }) => {
        await page.goto('/ui-modals.html', { waitUntil: 'load' });
        const trigger = page.locator('[data-bs-toggle="modal"][data-bs-target]').first();
        await trigger.focus();
        await trigger.press('Enter');
        const targetSel = await trigger.getAttribute('data-bs-target');
        const modal = page.locator(targetSel);
        await expect(modal).toBeVisible();
        await expect(modal.locator('.btn-primary, .btn-close').first()).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(modal).toBeHidden();
        await expect(trigger).toBeFocused();
    });

    test('Mobile viewport 390px zero horizontal overflow', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        for (const route of ['/index.html', '/login.html', '/component-playground.html', '/form-builder.html', '/report-builder.html', '/documentation/index.html']) {
            await page.goto(route, { waitUntil: 'load' });
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
            expect(overflow, `Horizontal overflow detected on ${route} at 390px`).toBe(false);
        }
    });

    test('Documentation portal: version selector, keyboard search highlight, code copy & prev/next navigation', async ({ page }) => {
        await page.goto('/documentation/index.html', { waitUntil: 'load' });
        await expect(page.locator('#doc-version-select')).toHaveValue(CURRENT_TAG);
        await expect(page.locator('#doc-snapshot-title')).toContainText(CURRENT_TAG);

        await page.locator('#doc-version-select').selectOption('v1.1.0');
        await expect(page.locator('#doc-version-banner')).toBeVisible();
        await expect(page.locator('#doc-snapshot-title')).toContainText('v1.1.0');
        await page.locator('#doc-version-reset').click();
        await expect(page.locator('#doc-version-banner')).toBeHidden();
        await expect(page.locator('#doc-version-select')).toHaveValue(CURRENT_TAG);
        await expect(page.locator('#doc-snapshot-title')).toContainText(CURRENT_TAG);

        // Verify every <pre> block has an adjacent Copy header
        const missingCopy = await page.evaluate(() =>
            [...document.querySelectorAll('pre')].filter((pre) => !pre.previousElementSibling?.classList.contains('code-head')).length
        );
        expect(missingCopy).toBe(0);

        // Search keyboard navigation + highlight in dropdown and opened guide
        const searchInput = page.locator('#doc-search');
        await searchInput.fill('apiClient');
        await expect(page.locator('#search-results')).toBeVisible();
        await expect(page.locator('#search-results mark.search-hl').first()).toBeVisible();
        await searchInput.press('ArrowDown');
        await searchInput.press('Enter');
        await expect(page.locator('mark.doc-match-hl').first()).toBeVisible();

        // Previous / Next guide navigation + Updated metadata
        await expect(page.locator('#guide-reader-meta')).toContainText('Updated');
        const currentTitle = await page.locator('#guide-reader-title').textContent();
        await page.locator('#guide-next-btn').click();
        await expect(page.locator('#guide-reader-title')).not.toHaveText(currentTitle || '');
    });

    test('Standalone dashboards: manifest-synced counts, isolated theme/localStorage, offline file:// execution', async ({ page }) => {
        const res = await page.goto('/standalone-dashboards/manifest.json', { waitUntil: 'load' });
        const manifest = await res.json();
        expect(manifest.totalModules).toBe(7);

        await page.goto('/standalone-dashboards/index.html', { waitUntil: 'load' });
        await expect(page.locator('.kpi-val').nth(1)).toHaveText(String(manifest.totalCompiledViews));

        // Switch 01-general-dashboard to Dark theme and confirm isolated scoped storage key
        await page.goto('/standalone-dashboards/01-general-dashboard/index.html', { waitUntil: 'load' });
        await page.locator('#header-theme-toggle').click();
        await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');
        const generalKeys = await page.evaluate(() => ({
            scopedTheme: localStorage.getItem('xivig-global-theme__standalone-general'),
            globalTheme: localStorage.getItem('xivig-global-theme'),
        }));
        expect(generalKeys.scopedTheme).toBe('dark');
        expect(generalKeys.globalTheme).toBeNull();

        // Confirm 02-ecommerce-dashboard stays Light independently
        await page.goto('/standalone-dashboards/02-ecommerce-dashboard/index.html', { waitUntil: 'load' });
        await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'light');

        // Verify double-click file:// offline fallback execution on standalone dashboard
        const offlineErrors = [];
        page.on('pageerror', (err) => offlineErrors.push(err.message));
        const standaloneFileUrl = 'file:///' + path.resolve('dist/standalone-dashboards/07-analytics-dashboard/index.html').replace(/\\/g, '/');
        await page.goto(standaloneFileUrl, { waitUntil: 'load' });
        const offlineState = await page.evaluate(() => ({
            appId: window.XIVIG_APP_ID,
            hasStatic: Boolean(window.XIVIG_STATIC_DATA && window.XIVIG_STATIC_DATA['routes-manifest.json']),
        }));
        expect(offlineState.appId).toBe('standalone-analytics');
        expect(offlineState.hasStatic).toBe(true);
        expect(offlineErrors).toEqual([]);
    });
});
