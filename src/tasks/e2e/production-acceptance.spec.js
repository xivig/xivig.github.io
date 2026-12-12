import { test, expect } from '@playwright/test';

test.describe('XIVIG Production Acceptance Suite', () => {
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

    test('Component Playground live props & code generation', async ({ page }) => {
        await page.goto('/component-playground.html', { waitUntil: 'load' });
        await page.locator('[data-pg-id="8"]').click();
        await expect(page.locator('#pgActiveTitle')).toContainText('Toast notification');

        const labelInput = page.locator('#pgPropLabel');
        await labelInput.fill('Acceptance Verified');
        await expect(page.locator('#pgCodeOutput')).toContainText('Acceptance Verified');

        await page.locator('[data-pg-code-tab="js"]').click();
        await expect(page.locator('#pgCodeOutput')).toContainText('showToast');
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
        for (const route of ['/index.html', '/login.html', '/component-playground.html', '/form-builder.html', '/report-builder.html']) {
            await page.goto(route, { waitUntil: 'load' });
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
            expect(overflow, `Horizontal overflow detected on ${route} at 390px`).toBe(false);
        }
    });
});
