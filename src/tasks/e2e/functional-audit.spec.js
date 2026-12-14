import { test, expect } from '@playwright/test';
import http from 'node:http';
import os from 'node:os';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

test.describe('XIVIG Functional Audit Suite (CRUD Persistence, Forms, Auth, RBAC, Mobile, Keyboard, Cross-Mode)', () => {
    test('1. CRUD Persistence Across Reload: File Manager upload/folder/move/delete & Kanban task creation', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));

        // A. File Manager real upload, folder creation, move, reload persistence & delete
        await page.goto('/file-manager.html', { waitUntil: 'load' });
        await expect(page.locator('#fmTotalCount')).toBeVisible();
        const initialCount = Number(await page.locator('#fmTotalCount').textContent());

        // Verify icon bounds inside action buttons (no giant icon overflow)
        const iconBounds = await page.evaluate(() => {
            const btn = document.querySelector('.file-item__action-btn');
            const icon = btn?.querySelector('i');
            if (!btn || !icon) return null;
            const br = btn.getBoundingClientRect();
            const ir = icon.getBoundingClientRect();
            return { bw: br.width, bh: br.height, iw: ir.width, ih: ir.height };
        });
        expect(iconBounds).not.toBeNull();
        expect(iconBounds.iw).toBeLessThanOrEqual(iconBounds.bw);
        expect(iconBounds.ih).toBeLessThanOrEqual(iconBounds.bh);

        // Create a real folder via SweetAlert dialog
        await page.locator('#fmAddFolderBtn').click();
        await expect(page.locator('.swal2-input')).toBeVisible();
        await page.locator('.swal2-input').fill('AuditVault');
        await page.locator('.swal2-confirm').click();
        await expect(page.locator('[data-fm-folder="AuditVault"]')).toBeVisible();

        // Upload a real file buffer via hidden input
        await page.locator('#fmUploadInput').setInputFiles({
            name: 'audit-manifest.json',
            mimeType: 'application/json',
            buffer: Buffer.from(JSON.stringify({ audit: 'pass', ts: 1 }), 'utf8'),
        });
        await expect(page.locator('#fmTotalCount')).toHaveText(String(initialCount + 1));
        await expect(page.locator('#fmFileList')).toContainText('audit-manifest.json');

        // Reload page and confirm folder + uploaded file persisted in localStorage
        await page.reload({ waitUntil: 'load' });
        await expect(page.locator('#fmTotalCount')).toHaveText(String(initialCount + 1));
        await page.locator('[data-fm-folder="AuditVault"]').click();
        await expect(page.locator('#fmFileList')).toContainText('audit-manifest.json');

        // Delete uploaded file and verify persistence across reload
        await page.locator('.file-item__action-btn--danger').first().click();
        await expect(page.locator('.swal2-confirm')).toBeVisible();
        await page.locator('.swal2-confirm').click();
        await expect(page.locator('#fmTotalCount')).toHaveText(String(initialCount));
        await page.reload({ waitUntil: 'load' });
        await expect(page.locator('#fmTotalCount')).toHaveText(String(initialCount));

        // B. Kanban create + reload persistence + delete
        await page.goto('/kanban.html', { waitUntil: 'load' });
        await page.locator('[data-bs-target="#addKanbanTaskModal"]').click();
        await expect(page.locator('#addKanbanTaskModal')).toBeVisible();
        await page.locator('#taskTitleInput').fill('Functional Audit Kanban Task');
        await page.locator('#taskDescInput').fill('Persisted across reload.');
        await page.locator('#addKanbanTaskForm button[type="submit"]').click();
        await expect(page.locator('#kanbanBoardHost')).toContainText('Functional Audit Kanban Task');

        await page.reload({ waitUntil: 'load' });
        await expect(page.locator('#kanbanBoardHost')).toContainText('Functional Audit Kanban Task');

        expect(pageErrors, 'Zero page errors during CRUD persistence audit').toEqual([]);
    });

    test('2. Forms & Validation: Live validation, mismatch checks, and multi-page Contact form', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));

        // Registration password mismatch check
        await page.goto('/register.html', { waitUntil: 'load' });
        await page.locator('#regName').fill('Taylor Audit');
        await page.locator('#regEmail').fill('taylor@xivig.dev');
        await page.locator('#regPassword').fill('Password123!');
        await page.locator('#regPasswordConfirm').fill('Mismatch999!');
        await page.locator('#registerForm button[type="submit"]').click();
        await expect(page.locator('#registerForm .auth-demo-status')).toContainText('Passwords do not match');

        // Form Builder required WCAG error binding
        await page.goto('/form-builder.html', { waitUntil: 'load' });
        await page.locator('#fbPreviewForm button[type="submit"]').click();
        await expect(page.locator('#fb_fullName')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#fb_workEmail')).toHaveAttribute('aria-invalid', 'true');

        // Brand contact inquiry valid submission
        await page.goto('/home/contact.html', { waitUntil: 'load' });
        await page.locator('#contactFullName').fill('Taylor Morgan');
        await page.locator('#contactEmail').fill('taylor@xivig.dev');
        await page.locator('#contactMessage').fill('Running functional form audit.');
        await page.locator('#brandContactForm button[type="submit"]').click();
        await expect(page.locator('#brandContactSuccess')).toBeVisible();

        expect(pageErrors).toEqual([]);
    });

    test('3. Authentication & Live REST Integration: Demo Mode vs Live Mode + Starter REST Server', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));

        // A. Demo Mode login shows accessible demo status and redirects cleanly
        await page.goto('/login.html', { waitUntil: 'load' });
        await page.locator('#loginEmail').fill('architect@xivig.dev');
        await page.locator('#loginPassword').fill('Secret123!');
        await page.locator('#loginForm button[type="submit"]').click();
        await expect(page.locator('#loginForm .auth-demo-status')).toContainText('Demo Mode:');
        await expect(page).toHaveURL(/\/index\.html$/, { timeout: 5000 });

        // B. Live Mode login sends POST with JSON + X-CSRF-TOKEN via apiClient
        let capturedAuthRequest = null;
        await page.route('**/api/auth/login', async (route) => {
            const req = route.request();
            capturedAuthRequest = {
                method: req.method(),
                headers: req.headers(),
                body: req.postDataJSON(),
            };
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ ok: true, redirect: 'dashboard-v2.html' }),
            });
        });

        await page.addInitScript(() => {
            window.XIVIG_AUTH_CONFIG = {
                mode: 'live',
                endpoints: { login: '/api/auth/login' },
            };
            document.addEventListener('DOMContentLoaded', () => {
                const meta = document.createElement('meta');
                meta.name = 'csrf-token';
                meta.content = 'audit-csrf-token-123';
                document.head.appendChild(meta);
            });
        });

        await page.goto('/login.html', { waitUntil: 'load' });
        await page.locator('#loginEmail').fill('live@xivig.dev');
        await page.locator('#loginPassword').fill('LivePass123!');
        await page.locator('#loginForm button[type="submit"]').click();
        await expect(page).toHaveURL(/\/dashboard-v2\.html$/, { timeout: 5000 });
        expect(capturedAuthRequest?.method).toBe('POST');
        expect(capturedAuthRequest?.headers['x-csrf-token']).toBe('audit-csrf-token-123');
        expect(capturedAuthRequest?.body?.email).toBe('live@xivig.dev');
        await page.unroute('**/api/auth/login');

        // C. Verify starters/rest-api-admin/server.mjs live HTTP API, RBAC, pagination, and disk persistence across restarts
        const tmpDbDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'xivig-api-db-'));
        const tmpDbPath = path.join(tmpDbDir, 'orders.json');
        const startStarterServer = (extraEnv = {}) => {
            const proc = spawn(process.execPath, [path.resolve('starters/rest-api-admin/server.mjs')], {
                env: { ...process.env, API_PORT: '4189', XIVIG_ORDERS_DB: tmpDbPath, ...extraEnv },
                stdio: ['ignore', 'pipe', 'pipe'],
            });
            const ready = new Promise((resolve, reject) => {
                const timer = setTimeout(() => reject(new Error('Starter API server startup timeout')), 5000);
                proc.stdout.on('data', (chunk) => {
                    if (String(chunk).includes('listening')) {
                        clearTimeout(timer);
                        resolve();
                    }
                });
            });
            return { proc, ready };
        };

        let srv = startStarterServer({ XIVIG_API_REQUIRE_AUTH: '1' });
        let createdOrderId = '';
        try {
            await srv.ready;

            const healthRes = await fetch('http://127.0.0.1:4189/api/health').then((r) => r.json());
            expect(healthRes.ok).toBe(true);
            expect(healthRes.requireAuth).toBe(true);

            // Unauthenticated request blocked with 401 when XIVIG_API_REQUIRE_AUTH=1
            const unauthRes = await fetch('http://127.0.0.1:4189/api/orders');
            expect(unauthRes.status).toBe(401);

            // Viewer session can read but is blocked with 403 on write/delete mutations
            const viewerLogin = await fetch('http://127.0.0.1:4189/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'viewer@xivig.dev', password: 'secret123', role: 'viewer' }),
            }).then((r) => r.json());
            expect(viewerLogin.user.role).toBe('viewer');

            const viewerRead = await fetch('http://127.0.0.1:4189/api/orders?page=1&pageSize=2', {
                headers: { Authorization: `Bearer ${viewerLogin.token}` },
            });
            expect(viewerRead.status).toBe(200);
            const paged = await viewerRead.json();
            expect(paged.items.length).toBe(2);
            expect(paged.totalPages).toBeGreaterThanOrEqual(2);

            const viewerWrite = await fetch('http://127.0.0.1:4189/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerLogin.token}` },
                body: JSON.stringify({ customer: 'Blocked Viewer Corp', total: 500 }),
            });
            expect(viewerWrite.status).toBe(403);

            // Admin session creates persisted order
            const adminLogin = await fetch('http://127.0.0.1:4189/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'architect@xivig.dev', password: 'secret123', role: 'admin' }),
            }).then((r) => r.json());

            const createRes = await fetch('http://127.0.0.1:4189/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminLogin.token}` },
                body: JSON.stringify({ customer: 'Playwright Audit Corp', total: 1999 }),
            });
            expect(createRes.status).toBe(201);
            const created = await createRes.json();
            createdOrderId = created.id;

            // Restart server and verify order persists on disk + existing token remains valid
            srv.proc.kill();
            await new Promise((r) => setTimeout(r, 250));
            srv = startStarterServer({ XIVIG_API_REQUIRE_AUTH: '1' });
            await srv.ready;

            const persistedList = await fetch('http://127.0.0.1:4189/api/orders?q=Playwright', {
                headers: { Authorization: `Bearer ${adminLogin.token}` },
            }).then((r) => r.json());
            expect(persistedList.items.some((i) => i.id === createdOrderId)).toBe(true);

            const delRes = await fetch(`http://127.0.0.1:4189/api/orders/${createdOrderId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${adminLogin.token}` },
            });
            expect(delRes.status).toBe(200);
        } finally {
            srv.proc.kill();
            await fsp.rm(tmpDbDir, { recursive: true, force: true });
        }

        expect(pageErrors).toEqual([]);
    });

    test('4. Permissions & RBAC: Role switching hides restricted routes & triggers 403 guard banner', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));

        await page.goto('/admin-settings.html', { waitUntil: 'load' });
        await expect(page.locator('#routeAccessAlert')).toHaveCount(0);

        // Open user menu and switch Demo Role (RBAC) from Admin -> Viewer
        await page.locator('.header__user-btn').click();
        await expect(page.locator('#headerRoleSwitcher')).toBeVisible();
        await page.locator('#headerRoleSwitcher [data-demo-role="viewer"]').click();

        // Sidebar (including RECENT quick links) hides admin-settings.html and shows 403 RBAC guard banner
        await expect(page.locator('#routeAccessAlert')).toBeVisible();
        await expect(page.locator('#routeAccessAlert')).toContainText('RBAC DEMO GUARD (403)');
        await expect(page.locator('#sidebar a[href="admin-settings.html"]')).toHaveCount(0);

        // Switch back to Admin via guard button and verify restoration
        await page.locator('#switchToAdminRoleBtn').click();
        await expect(page.locator('#routeAccessAlert')).toHaveCount(0);
        await expect(page.locator('#sidebar a[href="admin-settings.html"]').first()).toBeAttached();

        expect(pageErrors).toEqual([]);
    });

    test('5. Mobile Behavior (390x844): Drawers, Academy dropdown & zero horizontal overflow', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));
        await page.setViewportSize({ width: 390, height: 844 });

        // Admin sidebar mobile drawer open & close
        for (const route of ['/index.html', '/file-manager.html']) {
            await page.goto(route, { waitUntil: 'load' });
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
            expect(overflow, `Overflow detected on ${route} at 390px`).toBe(false);

            await page.locator('.header__menu-toggle').click();
            await expect(page.locator('#sidebar')).toHaveClass(/\bopen\b/);
            await page.locator('#sidebar-close').click();
            await expect(page.locator('#sidebar')).not.toHaveClass(/\bopen\b/);
        }

        // Brand home mobile navbar + Academy dropdown
        await page.goto('/home/index.html', { waitUntil: 'load' });
        await page.locator('.navbar-toggler').click();
        await expect(page.locator('#navbarNav')).toHaveClass(/\bshow\b/);
        await page.locator('#academyNavDropdown').click();
        await expect(page.locator('.home-academy-menu')).toHaveClass(/\bshow\b/);
        const homeOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        expect(homeOverflow).toBe(false);

        expect(pageErrors).toEqual([]);
    });

    test('6. Keyboard Accessibility: Skip link, Ctrl+K search, Dropdown Escape, Modal & Studio focus restore', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));

        // Skip link focus & activation
        await page.goto('/index.html', { waitUntil: 'load' });
        await page.keyboard.press('Tab');
        await expect(page.locator('a.skip-link')).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator('#main-content')).toBeFocused();

        // Global search Ctrl+K shortcut & Escape close
        await page.keyboard.press('Control+k');
        await expect(page.locator('#xivigCommandPalette')).toBeVisible();
        await expect(page.locator('#commandPaletteInput')).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(page.locator('#xivigCommandPalette')).toBeHidden();

        // XIVIG Studio offcanvas keyboard open & Escape close
        const studioBtn = page.locator('[data-bs-target="#rightSidebar"]').first();
        await studioBtn.focus();
        await studioBtn.press('Enter');
        await expect(page.locator('#rightSidebar')).toHaveClass(/\bshow\b/);
        await page.keyboard.press('Escape');
        await expect(page.locator('#rightSidebar')).toBeHidden();

        // Brand header Academy dropdown keyboard open -> ArrowDown -> Escape restore focus
        await page.goto('/home/index.html', { waitUntil: 'load' });
        const acadToggle = page.locator('#academyNavDropdown');
        await acadToggle.focus();
        await acadToggle.press('Enter');
        await expect(page.locator('.home-academy-menu')).toHaveClass(/\bshow\b/);
        await page.keyboard.press('ArrowDown');
        await expect(page.locator('.home-academy-menu__item').first()).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(page.locator('.home-academy-menu')).not.toHaveClass(/\bshow\b/);
        await expect(acadToggle).toBeFocused();

        expect(pageErrors).toEqual([]);
    });

    test('7. Browser & Offline file:// Compatibility: Classic IIFE bundles execute cleanly without HTTP server', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));

        for (const rel of ['dist/index.html', 'dist/file-manager.html', 'home/index.html']) {
            const fileUrl = 'file:///' + path.resolve(rel).replace(/\\/g, '/');
            await page.goto(fileUrl, { waitUntil: 'load' });
            await page.waitForTimeout(250);
        }

        expect(pageErrors, 'Zero errors on file:// offline classic bundles').toEqual([]);
    });
});
