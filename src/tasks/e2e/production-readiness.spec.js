import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { build as viteBuild } from 'vite';

const FULL_RESPONSIVE_MATRIX = [
    { name: 'small-mobile-320', width: 320, height: 568 },
    { name: 'small-mobile-360', width: 360, height: 740 },
    { name: 'mobile-390', width: 390, height: 844 },
    { name: 'mobile-430', width: 430, height: 932 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'tablet-1024', width: 1024, height: 768 },
    { name: 'laptop-1280', width: 1280, height: 800 },
    { name: 'laptop-1440', width: 1440, height: 900 },
    { name: 'desktop-1600', width: 1600, height: 900 },
    { name: 'desktop-1920', width: 1920, height: 1080 },
];

const MATRIX_ROUTES = [
    '/index.html',
    '/datatable.html',
    '/ecommerce-products.html',
    '/component-playground.html',
    '/form-builder.html',
    '/login.html',
    '/home/index.html',
    '/documentation/index.html',
    '/standalone-dashboards/index.html',
];

const MIME_MAP = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
};

function getFreePort() {
    return new Promise((resolve, reject) => {
        const srv = net.createServer();
        srv.once('error', reject);
        srv.listen(0, '127.0.0.1', () => {
            const { port } = srv.address();
            srv.close((err) => (err ? reject(err) : resolve(port)));
        });
    });
}

function startApiProcess(port, dbPath) {
    const proc = spawn(process.execPath, [path.resolve('starters/rest-api-admin/server.mjs')], {
        env: {
            ...process.env,
            API_PORT: String(port),
            XIVIG_ORDERS_DB: dbPath,
            XIVIG_API_REQUIRE_AUTH: '1',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
    });

    const ready = new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('REST starter API startup timeout')), 6000);
        proc.stdout.on('data', (chunk) => {
            if (String(chunk).includes('listening')) {
                clearTimeout(timer);
                resolve();
            }
        });
    });

    return { proc, ready };
}

function startStarterProxyServer(staticDir, apiPort) {
    return new Promise((resolve) => {
        const server = http.createServer(async (req, res) => {
            const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
            if (urlObj.pathname.startsWith('/api/')) {
                const chunks = [];
                req.on('data', (c) => chunks.push(c));
                req.on('end', async () => {
                    try {
                        const headers = { ...req.headers };
                        delete headers.host;
                        const upstream = await fetch(`http://127.0.0.1:${apiPort}${req.url}`, {
                            method: req.method,
                            headers,
                            body: ['GET', 'HEAD'].includes(req.method || 'GET') ? undefined : Buffer.concat(chunks),
                        });
                        const buf = Buffer.from(await upstream.arrayBuffer());
                        const outHeaders = { 'Content-Type': upstream.headers.get('content-type') || 'application/json' };
                        const setCookie = upstream.headers.get('set-cookie');
                        if (setCookie) outHeaders['Set-Cookie'] = setCookie;
                        res.writeHead(upstream.status, outHeaders);
                        res.end(buf);
                    } catch (err) {
                        res.writeHead(502, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({ message: err.message }));
                    }
                });
                return;
            }

            const rel = decodeURIComponent(urlObj.pathname === '/' ? 'index.html' : urlObj.pathname.replace(/^\/+/, ''));
            const target = path.resolve(staticDir, rel);
            if (!target.startsWith(path.resolve(staticDir)) || !fs.existsSync(target)) {
                res.writeHead(404);
                res.end('Not Found');
                return;
            }
            const ext = path.extname(target).toLowerCase();
            res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
            fs.createReadStream(target).pipe(res);
        });

        server.listen(0, '127.0.0.1', () => {
            resolve({ server, port: server.address().port });
        });
    });
}

test.describe('XIVIG v1.2.0 Production Readiness Gates (E2E)', () => {
    test('Gate 2 — CRUD Persistence Across Reload: Projects, Course Instructors & Store Settings', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));

        // A. Projects CRUD + Milestone persistence across reload
        await page.goto('/project-add.html', { waitUntil: 'load' });
        await page.locator('#prjNameInput').fill('Production Gate Alpha');
        await page.locator('#prjClientInput').fill('Horizon Reliability');
        await page.locator('#prjBudgetInput').fill('$95,000');
        await page.locator('#prjSpentInput').fill('32000');
        await page.locator('#projectEditorForm button[type="submit"]').click();
        await expect(page).toHaveURL(/\/project-details\.html\?id=/);
        await expect(page.locator('#projectDetailsRoot h1')).toContainText('Production Gate Alpha');

        await page.locator('#prjNewMilestoneInput').fill('Release Candidate Freeze');
        await page.locator('#prjAddMilestoneForm button[type="submit"]').click();
        await expect(page.locator('#prjMilestonesList')).toContainText('Release Candidate Freeze');

        await page.reload({ waitUntil: 'load' });
        await expect(page.locator('#projectDetailsRoot h1')).toContainText('Production Gate Alpha');
        await expect(page.locator('#prjMilestonesList')).toContainText('Release Candidate Freeze');

        // B. Course Instructors CRUD + Edit persistence across reload
        await page.goto('/course-instructors.html', { waitUntil: 'load' });
        await page.locator('#instCrudName').fill('Dr. Elena Gate');
        await page.locator('#instCrudTitle').fill('Staff Architect');
        await page.locator('#instCrudSpecInput').fill('Distributed Systems');
        await page.locator('#instCrudEmail').fill('elena@xivig.dev');
        await page.locator('#lmsInstructorAddForm button[type="submit"]').click();
        await expect(page.locator('#courseInstructorsRoot')).toContainText('Dr. Elena Gate');

        await page.locator('#instCrudSearch').fill('Elena Gate');
        await page.locator('[data-instructor-edit]').first().click();
        await page.locator('#instCrudTitle').fill('Principal Reliability Lead');
        await page.locator('#lmsInstructorAddForm button[type="submit"]').click();

        await page.reload({ waitUntil: 'load' });
        await expect(page.locator('#courseInstructorsRoot')).toContainText('Dr. Elena Gate');
        await expect(page.locator('#courseInstructorsRoot')).toContainText('Principal Reliability Lead');

        // C. Store Settings form persistence across reload
        await page.goto('/store-settings.html', { waitUntil: 'load' });
        await page.locator('#storeNameInput').fill('Xivig Verified Flagship');
        await page.locator('#storeSettingsForm button[type="submit"], #pagePrimaryActionBtn').first().click();
        await expect(page.locator('.swal2-popup')).toBeVisible();

        await page.reload({ waitUntil: 'load' });
        await expect(page.locator('#storeNameInput')).toHaveValue('Xivig Verified Flagship');

        expect(pageErrors, 'Zero runtime errors across CRUD persistence modules').toEqual([]);
    });

    test('Gate 3 & 4 — Live Starter UI + Server Restart Persistence + XSS Escape + Browser RBAC', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));

        const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'xivig-rest-ui-e2e-'));
        const tmpDistDir = path.join(tmpDir, 'dist');
        const tmpDbPath = path.join(tmpDir, 'orders.json');

        await viteBuild({
            configFile: path.resolve('starters/rest-api-admin/vite.config.js'),
            logLevel: 'silent',
            build: {
                outDir: tmpDistDir,
                emptyOutDir: true,
            },
        });

        const apiPort = await getFreePort();
        let apiSrv = startApiProcess(apiPort, tmpDbPath);
        await apiSrv.ready;
        const { server: webSrv, port: webPort } = await startStarterProxyServer(tmpDistDir, apiPort);
        const starterUrl = `http://127.0.0.1:${webPort}`;

        try {
            // 1. Unauthenticated access blocked by 401 message in UI
            await page.goto(`${starterUrl}/index.html`, { waitUntil: 'load' });
            await expect(page.locator('#ordersState')).toContainText('Authentication required');

            // 2. Sign in via live login.html as Admin
            await page.goto(`${starterUrl}/login.html`, { waitUntil: 'load' });
            await page.locator('#loginEmail').fill('architect@xivig.dev');
            await page.locator('#loginPassword').fill('secret123');
            await page.locator('#loginRole').selectOption('admin');
            await page.locator('#liveLoginForm button[type="submit"]').click();
            await expect(page).toHaveURL(/\/index\.html$/, { timeout: 6000 });
            await expect(page.locator('#sessionRoleBadge')).toContainText('(admin)');
            await expect(page.locator('#ordersState table tbody tr')).toHaveCount(3);

            // 3. Create order with XSS payload via real UI form -> confirm literal escaping
            const xssPayload = '<img src=x onerror="window.__xss=1"> Acme Verified';
            await page.locator('#customerInput').fill(xssPayload);
            await page.locator('#totalInput').fill('3100');
            await page.locator('#createOrderForm button[type="submit"]').click();
            await expect(page.locator('#ordersState')).toContainText('Acme Verified');
            const xssChecks = await page.evaluate(() => ({
                triggered: Boolean(window.__xss),
                injectedImgs: document.querySelectorAll('#ordersState img[onerror]').length,
            }));
            expect(xssChecks.triggered).toBe(false);
            expect(xssChecks.injectedImgs).toBe(0);

            // 4. Restart REST server and reload page -> verify disk persistence & token continuity
            apiSrv.proc.kill();
            await new Promise((r) => setTimeout(r, 250));
            apiSrv = startApiProcess(apiPort, tmpDbPath);
            await apiSrv.ready;

            await page.reload({ waitUntil: 'load' });
            await expect(page.locator('#ordersState')).toContainText('Acme Verified');

            // 5. Log out -> verify unauthenticated guard triggers
            await page.locator('#logoutBtn').click();
            await expect(page.locator('#ordersState')).toContainText('Authentication required');

            // 6. Sign in as Viewer -> verify server enforces 403 Forbidden on mutation UI
            await page.goto(`${starterUrl}/login.html`, { waitUntil: 'load' });
            await page.locator('#loginEmail').fill('viewer@xivig.dev');
            await page.locator('#loginPassword').fill('secret123');
            await page.locator('#loginRole').selectOption('viewer');
            await page.locator('#liveLoginForm button[type="submit"]').click();
            await expect(page).toHaveURL(/\/index\.html$/, { timeout: 6000 });
            await expect(page.locator('#sessionRoleBadge')).toContainText('(viewer)');

            await page.locator('#customerInput').fill('Blocked Viewer Mutation');
            await page.locator('#totalInput').fill('400');
            await page.locator('#createOrderForm button[type="submit"]').click();
            await expect(page.locator('#formFeedback')).toContainText('Forbidden');
        } finally {
            await new Promise((r) => webSrv.close(r));
            apiSrv.proc.kill();
            await fsp.rm(tmpDir, { recursive: true, force: true });
        }

        expect(pageErrors).toEqual([]);
    });

    test('Gate 5 — Full 10-Viewport Responsive & Modal Focus Regression Matrix (320px-1920px)', async ({ page }) => {
        test.setTimeout(120_000);
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));

        for (const vp of FULL_RESPONSIVE_MATRIX) {
            await page.setViewportSize({ width: vp.width, height: vp.height });
            for (const route of MATRIX_ROUTES) {
                const failedRequests = [];
                const onResponse = (res) => {
                    if (res.status() >= 400 && !res.url().includes('favicon')) {
                        failedRequests.push(`${res.status()} ${res.url()}`);
                    }
                };
                page.on('response', onResponse);
                await page.goto(route, { waitUntil: 'load' });
                await page.waitForTimeout(80);
                const check = await page.evaluate(() => ({
                    scrollWidth: document.documentElement.scrollWidth,
                    innerWidth: window.innerWidth,
                    brokenImgs: [...document.querySelectorAll('img')]
                        .filter((img) => img.offsetParent !== null && img.complete && img.naturalWidth === 0)
                        .map((img) => img.getAttribute('src')),
                }));
                page.off('response', onResponse);
                expect(failedRequests, `HTTP >=400 requests on ${route} @ ${vp.name}`).toEqual([]);
                expect(
                    check.scrollWidth <= check.innerWidth + 2,
                    `Overflow on ${route} @ ${vp.name} (${check.scrollWidth} > ${check.innerWidth})`
                ).toBe(true);
                expect(check.brokenImgs, `Broken visible images on ${route} @ ${vp.name}`).toEqual([]);
            }
        }

        // Modal keyboard accessibility + focus trap / Escape dismissal on /ui-modals.html
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto('/ui-modals.html', { waitUntil: 'load' });
        const modalTrigger = page.locator('[data-bs-toggle="modal"]').first();
        const visibleModal = page.locator('#standardModal');
        const shownPromise = page.evaluate(() => new Promise((resolve) => {
            const el = document.getElementById('standardModal');
            if (!el) return resolve(false);
            el.addEventListener('shown.bs.modal', () => resolve(true), { once: true });
        }));
        await modalTrigger.focus();
        await modalTrigger.press('Enter');
        await expect(visibleModal).toHaveClass(/\bshow\b/);
        expect(await shownPromise).toBe(true);
        await page.keyboard.press('Escape');
        await expect(visibleModal).not.toHaveClass(/\bshow\b/);
        await expect(modalTrigger).toBeFocused();

        expect(pageErrors).toEqual([]);
    });
});
