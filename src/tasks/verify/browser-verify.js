import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import os from 'node:os';

const BROWSER_PATHS = [
    process.env.CHROME_PATH,
    process.env.EDGE_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
].filter(Boolean);

async function resolveBrowserBinary() {
    for (const envVar of [process.env.CHROME_PATH, process.env.EDGE_PATH].filter(Boolean)) {
        if (fs.existsSync(envVar)) return envVar;
    }
    if (process.platform === 'linux') {
        try {
            const { chromium } = await import('playwright');
            const pwPath = chromium.executablePath();
            if (pwPath && fs.existsSync(pwPath)) return pwPath;
        } catch {
            // Fall through to system binary paths
        }
    }
    for (const p of BROWSER_PATHS) {
        if (fs.existsSync(p)) return p;
    }
    try {
        const { chromium } = await import('playwright');
        const pwPath = chromium.executablePath();
        if (pwPath && fs.existsSync(pwPath)) return pwPath;
    } catch {
        // Ignore if playwright browser binaries are not installed
    }
    return null;
}

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
    '.ico': 'image/x-icon',
    '.webmanifest': 'application/manifest+json',
};

function startStaticServer(rootDir) {
    return new Promise((resolve) => {
        const server = http.createServer(async (req, res) => {
            const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
            let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
            if (!filePath.startsWith(rootDir)) {
                res.writeHead(403);
                res.end('Forbidden');
                return;
            }
            try {
                const stat = await fsp.stat(filePath);
                if (stat.isDirectory()) filePath = path.join(filePath, 'index.html');
                const ext = path.extname(filePath).toLowerCase();
                res.writeHead(200, {
                    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
                    'Cache-Control': urlPath.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
                });
                fs.createReadStream(filePath).pipe(res);
            } catch {
                res.writeHead(404);
                res.end('Not Found');
            }
        });
        server.listen(0, '127.0.0.1', () => {
            const addr = server.address();
            resolve({ server, port: addr.port });
        });
    });
}

class CdpClient {
    constructor(wsUrl) {
        this.ws = new WebSocket(wsUrl);
        this.id = 1;
        this.pending = new Map();
        this.listeners = new Map();
    }

    connect() {
        return new Promise((resolve, reject) => {
            this.ws.addEventListener('open', resolve, { once: true });
            this.ws.addEventListener('error', reject, { once: true });
            this.ws.addEventListener('close', () => {
                for (const { reject: rej } of this.pending.values()) {
                    rej(new Error('CDP WebSocket closed unexpectedly.'));
                }
                this.pending.clear();
            });
            this.ws.addEventListener('message', (event) => {
                const msg = JSON.parse(event.data);
                if (msg.id && this.pending.has(msg.id)) {
                    const { resolve: res, reject: rej } = this.pending.get(msg.id);
                    this.pending.delete(msg.id);
                    if (msg.error) rej(new Error(msg.error.message));
                    else res(msg.result);
                } else if (msg.method && this.listeners.has(msg.method)) {
                    for (const cb of this.listeners.get(msg.method)) cb(msg.params);
                }
            });
        });
    }

    on(method, cb) {
        if (!this.listeners.has(method)) this.listeners.set(method, []);
        this.listeners.get(method).push(cb);
    }

    off(method, cb) {
        const list = this.listeners.get(method);
        if (!list) return;
        const idx = list.indexOf(cb);
        if (idx >= 0) list.splice(idx, 1);
    }

    send(method, params = {}, timeoutMs = 15000) {
        const id = this.id++;
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                if (this.pending.has(id)) {
                    this.pending.delete(id);
                    reject(new Error(`CDP timeout after ${timeoutMs}ms calling ${method}`));
                }
            }, timeoutMs);
            this.pending.set(id, {
                resolve: (val) => {
                    clearTimeout(timer);
                    resolve(val);
                },
                reject: (err) => {
                    clearTimeout(timer);
                    reject(err);
                },
            });
            this.ws.send(JSON.stringify({ id, method, params }));
        });
    }

    close() {
        this.ws.close();
    }
}

async function run() {
    const edgeBin = await resolveBrowserBinary();
    if (!edgeBin) {
        throw new Error('No Chromium or Microsoft Edge binary found for browser verification.');
    }

    const distDir = path.resolve('dist');
    const docsDir = path.resolve('docs');
    const { server, port } = await startStaticServer(distDir);
    const baseUrl = `http://127.0.0.1:${port}`;
    const userDataDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'xivig-edge-'));
    const debugPort = 9222 + Math.floor(Math.random() * 500);

    const stderrChunks = [];
    const edgeProc = spawn(edgeBin, [
        '--headless=new',
        '--disable-gpu',
        '--disable-extensions',
        '--no-first-run',
        '--no-default-browser-check',
        ...(process.platform === 'linux' ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--disable-backgrounding-occluded-windows',
        `--remote-debugging-port=${debugPort}`,
        `--user-data-dir=${userDataDir}`,
        'about:blank',
    ], { stdio: ['ignore', 'ignore', 'pipe'] });
    edgeProc.stderr?.on('data', (chunk) => {
        if (stderrChunks.length < 12) stderrChunks.push(chunk.toString('utf8'));
    });

    const cleanup = async () => {
        try { edgeProc.kill(); } catch {}
        try { server.close(); } catch {}
        try { await fsp.rm(userDataDir, { recursive: true, force: true }); } catch {}
    };

    try {
        // Wait for CDP endpoint (allow up to 20s for cold CI container launches)
        let targets = null;
        for (let i = 0; i < 100; i++) {
            try {
                const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
                if (res.ok) {
                    const list = await res.json();
                    const pageTarget = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
                    if (pageTarget) {
                        targets = pageTarget;
                        break;
                    }
                }
            } catch {}
            await new Promise((r) => setTimeout(r, 200));
        }

        if (!targets) {
            const errTail = stderrChunks.join('').trim().slice(0, 400);
            throw new Error(`Timed out waiting for CDP endpoint (${edgeBin} on port ${debugPort})${errTail ? `: ${errTail}` : ''}`);
        }

        const cdp = new CdpClient(targets.webSocketDebuggerUrl);
        await cdp.connect();
        await cdp.send('Page.enable');
        await cdp.send('Runtime.enable');

        const pageErrors = [];
        cdp.on('Runtime.exceptionThrown', (params) => {
            pageErrors.push(params?.exceptionDetails?.exception?.description || params?.exceptionDetails?.text || 'Uncaught exception');
        });

        const pagesToTest = [
            'index.html',
            'dashboard-v2.html',
            'login.html',
            'register.html',
            'admin-settings.html',
            'ecommerce-products.html',
            'ecommerce-orders.html',
            'ecommerce-operations.html',
            'quill-editor.html',
            'faq.html',
            'gallery.html',
            'help-support.html',
            'multi-step-account-onboarding.html',
            'profile.html',
            'store-settings.html',
            'blog-list.html',
            'blog-detail.html',
            'blog-studio.html',
            'course-dashboard.html',
            'course-interface.html',
            'course-studio.html',
            'video-player.html',
            'kanban.html',
            'calendar.html',
            'chat.html',
            'task-manager.html',
            'file-manager.html',
            'inbox.html',
            'compose.html',
            'project-list.html',
            'project-details.html',
            'project-add.html',
            'user-list.html',
            'user-details.html',
            'user-add.html',
            'deployment-list.html',
            'deployment-details.html',
            'deployment-add.html',
            'releases.html',
            'overview.html',
            'system-metrics.html',
            'invoice.html',
            'account-onboarding.html',
            'form-pickers.html',
            'search.html',
            'xivig.html',
            'documentation/index.html',
        ];

        const viewports = [
            { name: 'desktop', width: 1440, height: 900 },
            { name: 'tablet', width: 768, height: 1024 },
            { name: 'mobile', width: 375, height: 812 },
        ];

        const failures = [];

        const navigateFast = (client, url, timeoutMs = 4000) => {
            let mainFrameId = null;
            let timer = null;
            return new Promise((resolve, reject) => {
                let settled = false;
                const finish = () => {
                    if (settled) return;
                    settled = true;
                    if (timer) clearTimeout(timer);
                    client.off('Page.loadEventFired', onLoad);
                    client.off('Page.frameStoppedLoading', onStop);
                    resolve();
                };
                const onLoad = () => finish();
                const onStop = (params) => {
                    if (mainFrameId && params?.frameId === mainFrameId) finish();
                };
                client.on('Page.loadEventFired', onLoad);
                client.on('Page.frameStoppedLoading', onStop);
                timer = setTimeout(finish, timeoutMs);
                client.send('Page.navigate', { url })
                    .then((res) => { mainFrameId = res?.frameId || null; })
                    .catch((err) => {
                        settled = true;
                        if (timer) clearTimeout(timer);
                        client.off('Page.loadEventFired', onLoad);
                        client.off('Page.frameStoppedLoading', onStop);
                        reject(err);
                    });
            });
        };

        for (const page of pagesToTest) {
            for (const vp of viewports) {
                const errCountBefore = pageErrors.length;
                await cdp.send('Emulation.setDeviceMetricsOverride', {
                    width: vp.width,
                    height: vp.height,
                    deviceScaleFactor: 1,
                    mobile: vp.width < 768,
                });

                await navigateFast(cdp, `${baseUrl}/${page}`, 3500);
                await new Promise((r) => setTimeout(r, 150));

                const evalRes = await cdp.send('Runtime.evaluate', {
                    expression: `(() => {
                        const docEl = document.documentElement;
                        const sidebar = document.getElementById('sidebar');
                        const sidebarRect = sidebar ? sidebar.getBoundingClientRect() : null;
                        return {
                            scrollWidth: docEl.scrollWidth,
                            innerWidth: window.innerWidth,
                            hasMain: Boolean(document.getElementById('main-content') || document.querySelector('main')),
                            hasSkipLink: Boolean(document.querySelector('.skip-link')),
                            sidebarVisibleOffCanvasBug: sidebarRect ? (window.innerWidth < 1200 && sidebarRect.right > 0 && !sidebar.classList.contains('open')) : false,
                        };
                    })()`,
                    returnByValue: true,
                });

                const metrics = evalRes?.result?.value;
                const newErrors = pageErrors.slice(errCountBefore);
                console.log(`   Checked ${page} [${vp.name}]: width=${metrics?.scrollWidth}/${metrics?.innerWidth}, sidebarBug=${metrics?.sidebarVisibleOffCanvasBug}, errors=${newErrors.length}`);

                if (!metrics) {
                    failures.push(`${page} [${vp.name}]: failed DOM evaluation`);
                } else {
                    if (metrics.scrollWidth > metrics.innerWidth + 2) {
                        failures.push(`${page} [${vp.name}]: horizontal overflow (${metrics.scrollWidth}px > ${metrics.innerWidth}px)`);
                    }
                    if (metrics.sidebarVisibleOffCanvasBug) {
                        failures.push(`${page} [${vp.name}]: sidebar visible while closed at width < 1200px`);
                    }
                    if (newErrors.length > 0) {
                        failures.push(`${page} [${vp.name}]: JS errors: ${newErrors.join('; ')}`);
                    }
                }
            }
        }

        const releaseWidths = [
            { label: 'small-mobile-320', width: 320, height: 640 },
            { label: 'small-mobile-360', width: 360, height: 740 },
            { label: 'mobile-390', width: 390, height: 844 },
            { label: 'mobile-430', width: 430, height: 932 },
            { label: 'tablet-768', width: 768, height: 1024 },
            { label: 'tablet-1024', width: 1024, height: 768 },
            { label: 'laptop-1280', width: 1280, height: 800 },
            { label: 'laptop-1440', width: 1440, height: 900 },
            { label: 'desktop-1600', width: 1600, height: 900 },
            { label: 'desktop-1920', width: 1920, height: 1080 },
        ];
        const matrixPages = [
            'index.html',
            'login.html',
            'register.html',
            'dashboard-v2.html',
            'apexcharts.html',
            'e-chart.html',
            'datatable.html',
            'ecommerce-orders.html',
            'ecommerce-product-detail.html',
            'form-basic.html',
            'form-wizard.html',
            'ui-modals.html',
            'ui-cards.html',
            'ui-cards-hover.html',
            'notification.html',
            'design-system.html',
            'component-playground.html',
            'form-builder.html',
            'report-builder.html',
        ];

        for (const page of matrixPages) {
            await cdp.send('Page.navigate', { url: `${baseUrl}/${page}` });
            await new Promise((r) => setTimeout(r, 380));
            for (const vp of releaseWidths) {
                const errCountBefore = pageErrors.length;
                await cdp.send('Emulation.setDeviceMetricsOverride', {
                    width: vp.width,
                    height: vp.height,
                    deviceScaleFactor: 1,
                    mobile: vp.width < 768,
                });
                await new Promise((r) => setTimeout(r, 90));
                const checkStudio = page === 'index.html' && [320, 768, 1440].includes(vp.width);
                const mRes = await cdp.send('Runtime.evaluate', {
                    expression: `(async () => {
                        const docEl = document.documentElement;
                        let studioOverflow = false;
                        if (${checkStudio ? 'true' : 'false'}) {
                            const ocEl = document.getElementById('rightSidebar');
                            if (ocEl && window.bootstrap) {
                                window.bootstrap.Offcanvas.getOrCreateInstance(ocEl).show();
                                await new Promise(r => setTimeout(r, 140));
                                studioOverflow = docEl.scrollWidth > window.innerWidth + 2 || ocEl.scrollWidth > ocEl.clientWidth + 2;
                                window.bootstrap.Offcanvas.getOrCreateInstance(ocEl).hide();
                                await new Promise(r => setTimeout(r, 100));
                            }
                        }
                        const hEls = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))
                            .filter((el) => el.offsetParent !== null && !el.closest('.offcanvas, .modal'));
                        let prevLevel = 0;
                        let skippedHeading = null;
                        for (const h of hEls) {
                            const lvl = Number(h.tagName.slice(1));
                            if (prevLevel > 0 && lvl > prevLevel + 1) {
                                skippedHeading = prevLevel + '->' + lvl;
                                break;
                            }
                            prevLevel = lvl;
                        }
                        return {
                            scrollWidth: docEl.scrollWidth,
                            innerWidth: window.innerWidth,
                            studioOverflow,
                            hasH1: hEls.some((el) => el.tagName === 'H1'),
                            skippedHeading,
                            hasAnnouncer: Boolean(document.getElementById('xv-a11y-announcer')),
                        };
                    })()`,
                    awaitPromise: true,
                    returnByValue: true,
                });
                const m = mRes?.result?.value;
                const newErrs = pageErrors.slice(errCountBefore);
                if (!m) {
                    failures.push(`10-width matrix ${page} [${vp.label}]: eval failed`);
                } else {
                    if (m.scrollWidth > m.innerWidth + 2) {
                        failures.push(`10-width matrix ${page} [${vp.label}]: overflow (${m.scrollWidth}px > ${m.innerWidth}px)`);
                    }
                    if (m.studioOverflow) {
                        failures.push(`Theme Studio overflow on ${page} [${vp.label}]`);
                    }
                    if (!m.hasAnnouncer || !m.hasH1) {
                        failures.push(`WCAG structure on ${page} [${vp.label}]: ${JSON.stringify(m)}`);
                    }
                    if (newErrs.length > 0) {
                        failures.push(`10-width matrix ${page} [${vp.label}] JS errors: ${newErrs.join('; ')}`);
                    }
                }
            }
        }
        console.log(`   Verified 10-width Responsive Matrix (${matrixPages.length} surfaces x ${releaseWidths.length} widths = ${matrixPages.length * releaseWidths.length} checks).`);

        // Open two clean tabs BEFORE closing initial tab so headless Chromium never exits on 0 tabs
        const { targetId: tab1Id } = await cdp.send('Target.createTarget', { url: 'about:blank' });
        const { targetId: tab2Id } = await cdp.send('Target.createTarget', { url: 'about:blank' });
        const listRes = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
        const newTab1 = listRes.find((t) => t.id === tab1Id) || listRes.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        const newTab2 = listRes.find((t) => t.id === tab2Id);
        const cdp1 = new CdpClient(newTab1.webSocketDebuggerUrl);
        const cdp2 = new CdpClient(newTab2.webSocketDebuggerUrl);
        await cdp1.connect();
        await cdp2.connect();
        cdp.close();
        await cdp1.send('Page.enable');
        await cdp1.send('Runtime.enable');
        await cdp2.send('Page.enable');
        await cdp2.send('Runtime.enable');

        await cdp1.send('Page.bringToFront');
        await cdp1.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
        await cdp2.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

        const navWait = (client, url) => navigateFast(client, url, 4000);

        await navWait(cdp1, `${baseUrl}/index.html`);
        await navWait(cdp2, `${baseUrl}/dashboard-v2.html`);

        await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                const deadline = Date.now() + 4000;
                while (Date.now() < deadline) {
                    const rev = document.getElementById('kpiRevenueValue')?.textContent || '';
                    if (rev && rev !== '--') return true;
                    await new Promise((r) => setTimeout(r, 100));
                }
                return false;
            })()`,
            awaitPromise: true,
        });

        const interactiveRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                const waitUntil = async (fn, ms = 1800) => {
                    const end = Date.now() + ms;
                    while (Date.now() < end) {
                        void document.documentElement.offsetHeight;
                        if (fn()) return true;
                        await new Promise((r) => {
                            let done = false;
                            const finish = () => { if (!done) { done = true; r(); } };
                            requestAnimationFrame(() => setTimeout(finish, 16));
                            setTimeout(finish, 60);
                        });
                    }
                    return Boolean(fn());
                };
                const lightSidebar = document.documentElement.getAttribute('data-sidebar') === 'light';
                const sidebarBg = getComputedStyle(document.getElementById('sidebar')).backgroundImage || getComputedStyle(document.getElementById('sidebar')).backgroundColor;
                const isPorcelainSidebar = lightSidebar && !sidebarBg.includes('rgb(16, 27, 51)');

                document.getElementById('header-theme-toggle')?.click();
                const darkApplied = document.documentElement.getAttribute('data-bs-theme') === 'dark' && document.documentElement.getAttribute('data-sidebar') === 'dark';
                document.getElementById('header-theme-toggle')?.click();

                const radiusSoft = document.getElementById('radius-soft-btn');
                if (radiusSoft) {
                    radiusSoft.checked = true;
                    radiusSoft.dispatchEvent(new Event('change'));
                }
                const radiusApplied = document.documentElement.getAttribute('data-radius') === 'soft';

                // Test Studio customization capabilities: Preset, Custom Color, Font, Density, Sidebar Compact/IconOnly/Static, Header Static, RTL, Shadow, Section Reset, Cross-Tab Sync, Strict Import Rejection
                document.querySelector('[data-layout-preset="obsidian-focus"]')?.click();
                const presetApplied = document.documentElement.getAttribute('data-bs-theme') === 'dark' && document.documentElement.getAttribute('data-font') === 'jakarta';

                const customAccent = document.getElementById('studio-custom-accent');
                if (customAccent) {
                    customAccent.value = '#0D9488';
                    customAccent.dispatchEvent(new Event('input', { bubbles: true }));
                }
                const customColorApplied = getComputedStyle(document.documentElement).getPropertyValue('--xv-brand').trim().toLowerCase() === '#0d9488';

                const sbCompact = document.getElementById('sidebar-layout-compact');
                if (sbCompact) { sbCompact.checked = true; sbCompact.dispatchEvent(new Event('change')); }
                await waitUntil(() => getComputedStyle(document.getElementById('sidebar')).width === '216px');
                const compactAttr = document.documentElement.getAttribute('data-sidebar-layout');
                const compactVarRightNow = getComputedStyle(document.documentElement).getPropertyValue('--xv-sidebar-width').trim();
                const compactTrans = getComputedStyle(document.getElementById('sidebar')).transition;
                let rafTicks = 0;
                await new Promise((res) => {
                    const step = () => { rafTicks++; if (rafTicks >= 4) res(); else requestAnimationFrame(step); };
                    requestAnimationFrame(step);
                    setTimeout(res, 200);
                });
                const compactSidebarWidth = getComputedStyle(document.getElementById('sidebar')).width;

                const sbIconOnly = document.getElementById('sidebar-layout-icon-only');
                if (sbIconOnly) { sbIconOnly.checked = true; sbIconOnly.dispatchEvent(new Event('change')); }
                await waitUntil(() => getComputedStyle(document.getElementById('sidebar')).width === '76px');
                const iconAttr = document.documentElement.getAttribute('data-sidebar-layout');
                const iconCollapsedClass = document.body.classList.contains('sidebar--collapsed');
                const iconSidebarWidth = getComputedStyle(document.getElementById('sidebar')).width;
                const iconOnlyApplied = iconCollapsedClass && iconSidebarWidth === '76px';

                const sbStatic = document.getElementById('sidebar-pos-static');
                if (sbStatic) { sbStatic.checked = true; sbStatic.dispatchEvent(new Event('change')); }
                const sidebarStaticApplied = getComputedStyle(document.getElementById('sidebar')).position === 'absolute';

                const hdStatic = document.getElementById('header-pos-static');
                if (hdStatic) { hdStatic.checked = true; hdStatic.dispatchEvent(new Event('change')); }
                const headerStaticApplied = getComputedStyle(document.querySelector('.header')).position === 'relative';

                const dirRtl = document.getElementById('dir-rtl-btn');
                if (dirRtl) { dirRtl.checked = true; dirRtl.dispatchEvent(new Event('change')); }
                await waitUntil(() => Number.parseFloat(getComputedStyle(document.querySelector('.main')).marginRight) >= 70);
                const rtlAttr = document.documentElement.getAttribute('dir');
                const rtlMarginRight = getComputedStyle(document.querySelector('.main')).marginRight;
                const rtlApplied = rtlAttr === 'rtl' && Number.parseFloat(rtlMarginRight) >= 70;

                const shadowNone = document.getElementById('shadow-none-btn');
                if (shadowNone) { shadowNone.checked = true; shadowNone.dispatchEvent(new Event('change')); }
                const shadowApplied = document.documentElement.getAttribute('data-card-shadow') === 'none';

                // Individual section reset (reset typography only, keep atmosphere dark & RTL)
                document.querySelector('[data-reset-section="typography"]')?.click();
                const sectionResetWorked = document.documentElement.getAttribute('data-font') === 'inter' && document.documentElement.getAttribute('dir') === 'rtl';

                // Versioned v3 persistence schema check
                const rawV3 = JSON.parse(localStorage.getItem('xivig_studio_config_v3') || '{}');
                const schemaV3Valid = rawV3.schemaVersion === 3 && rawV3.settings?.direction === 'rtl';

                // Cross-tab preference sync via StorageEvent AND BroadcastChannel
                const syncPayload = JSON.stringify({
                    schemaVersion: 3,
                    updatedAt: new Date().toISOString(),
                    settings: { ...rawV3.settings, direction: 'ltr', density: 'compact', atmosphere: 'light' },
                });
                window.dispatchEvent(new StorageEvent('storage', { key: 'xivig_studio_config_v3', newValue: syncPayload }));
                const crossTabStorageSynced = document.documentElement.getAttribute('dir') === 'ltr' && document.documentElement.getAttribute('data-density') === 'compact';

                const peerChannel = new BroadcastChannel('xivig-studio-preferences-v3');
                peerChannel.postMessage({
                    schemaVersion: 3,
                    updatedAt: new Date().toISOString(),
                    settings: { ...rawV3.settings, direction: 'ltr', density: 'spacious', atmosphere: 'light' },
                });
                await new Promise((r) => setTimeout(r, 80));
                const crossTabSynced = crossTabStorageSynced && document.documentElement.getAttribute('data-density') === 'spacious';
                peerChannel.close();

                // Import JSON strict rejection test (unsupported property + CSS payload must not apply)
                let importRejected = false;
                window.addEventListener('xivig:studio-import-error', () => { importRejected = true; }, { once: true });
                const fileInput = document.getElementById('studio-import-input');
                if (fileInput) {
                    const dt = new DataTransfer();
                    dt.items.add(new File([JSON.stringify({ schemaVersion: 3, unsupportedKey: true, settings: { atmosphere: 'dark' } })], 'bad.json', { type: 'application/json' }));
                    fileInput.files = dt.files;
                    fileInput.dispatchEvent(new Event('change'));
                    await new Promise((r) => setTimeout(r, 100));
                }
                const unsupportedNotApplied = document.documentElement.getAttribute('data-bs-theme') === 'light';

                // Reset all settings cleanly before layout/dashboard tests
                document.getElementById('reset-settings')?.click();
                const resetAllWorked = document.documentElement.getAttribute('data-bs-theme') === 'light' && document.documentElement.getAttribute('dir') === 'ltr';

                const clippedQuickBtns = Array.from(document.querySelectorAll('[data-widget-id="quick-actions"] .btn')).filter(
                    (b) => b.scrollHeight > b.clientHeight + 2
                ).length;
                const toolbarZ = Number(getComputedStyle(document.querySelector('.dashboard-toolbar')).zIndex || 0);

                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
                const paletteExists = Boolean(document.getElementById('xivigCommandPalette'));

                const revBefore = document.getElementById('kpiRevenueValue')?.textContent;
                const rangeSel = document.getElementById('dashboardDateRange');
                if (rangeSel) {
                    rangeSel.value = '7d';
                    rangeSel.dispatchEvent(new Event('change'));
                }
                await new Promise(r => setTimeout(r, 300));
                const revAfter = document.getElementById('kpiRevenueValue')?.textContent;

                // Test accessible table toggle without stretching sibling panel + circular move arrows + pill buttons/inputs vs textarea
                const healthCard = document.querySelector('[data-widget-id="system-health"] .dashboard-widget-card');
                const healthBeforeH = healthCard ? Math.round(healthCard.getBoundingClientRect().height) : 0;
                const tblBtn = document.querySelector('#dashboardV1Grid .widget-table-toggle');
                tblBtn?.click();
                const tableExpanded = tblBtn?.getAttribute('aria-expanded') === 'true';
                const healthAfterH = healthCard ? Math.round(healthCard.getBoundingClientRect().height) : 0;
                const noSiblingStretch = healthBeforeH > 0 && healthAfterH === healthBeforeH;
                tblBtn?.click();

                const upBtn = document.querySelector('#dashboardV1Grid .widget-move-up');
                const upRect = upBtn ? upBtn.getBoundingClientRect() : null;
                const arrowIsCircle = upRect ? Math.abs(upRect.width - upRect.height) < 1.5 : false;

                const testTextarea = document.createElement('textarea');
                testTextarea.className = 'form-control';
                document.body.appendChild(testTextarea);
                const taRadius = Number.parseFloat(getComputedStyle(testTextarea).borderTopLeftRadius);
                testTextarea.remove();

                const sampleBtnRadius = Number.parseFloat(getComputedStyle(document.getElementById('dashboardRefreshBtn')).borderTopLeftRadius);
                const controlsRoundedExceptTextarea = sampleBtnRadius >= 20 && taRadius <= 16;

                // Test Empty and Error states + recovery
                const stateSel = document.getElementById('dashboardStatePreview');
                if (stateSel) {
                    stateSel.value = 'empty';
                    stateSel.dispatchEvent(new Event('change'));
                }
                await new Promise(r => setTimeout(r, 200));
                const emptyVisible = Boolean(document.querySelector('#dashboardV1Grid .widget-reset-filter-btn'));
                document.querySelector('#dashboardV1Grid .widget-reset-filter-btn')?.click();
                await new Promise(r => setTimeout(r, 250));
                const recovered = Boolean(document.getElementById('kpiRevenueValue')?.textContent);

                return {
                    winW: window.innerWidth,
                    varW: getComputedStyle(document.documentElement).getPropertyValue('--xv-sidebar-width').trim(),
                    mq1200: window.matchMedia('(min-width: 1200px)').matches,
                    sheetCount: document.styleSheets.length,
                    isPorcelainSidebar, darkApplied, radiusApplied,
                    presetApplied, customColorApplied,
                    compactAttr, compactVarRightNow, compactTrans, rafTicks, compactSidebarWidth, iconAttr, iconCollapsedClass, iconSidebarWidth, iconOnlyApplied,
                    sidebarStaticApplied, headerStaticApplied,
                    rtlAttr, rtlMarginRight, rtlApplied, shadowApplied, sectionResetWorked,
                    schemaV3Valid, crossTabSynced,
                    importRejected, unsupportedNotApplied, resetAllWorked,
                    clippedQuickBtns, toolbarZ, paletteExists,
                    revChanged: revBefore !== revAfter, tableExpanded, noSiblingStretch, arrowIsCircle, controlsRoundedExceptTextarea, emptyVisible, recovered,
                };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });

        const interactive = interactiveRes?.result?.value;
        if (!interactive?.isPorcelainSidebar) failures.push('Interactive check: Porcelain light sidebar not active in light mode');
        if (!interactive?.darkApplied) failures.push('Interactive check: theme toggle failed to sync theme + sidebar');
        if (!interactive?.radiusApplied) failures.push('Interactive check: Studio corner radius preset failed');
        if (!interactive?.presetApplied) failures.push('Studio check: layout preset application failed');
        if (!interactive?.customColorApplied) failures.push('Studio check: custom brand accent picker failed');
        if (interactive?.compactSidebarWidth !== '216px') failures.push(`Studio check: compact sidebar width expected 216px, got ${interactive?.compactSidebarWidth} (attr=${interactive?.compactAttr}, varRightNow=${interactive?.compactVarRightNow}, raf=${interactive?.rafTicks}, winW=${interactive?.winW}, mq1200=${interactive?.mq1200})`);
        if (!interactive?.iconOnlyApplied) failures.push(`Studio check: icon-only sidebar failed (attr=${interactive?.iconAttr}, collapsed=${interactive?.iconCollapsedClass}, width=${interactive?.iconSidebarWidth})`);
        if (!interactive?.sidebarStaticApplied) failures.push('Studio check: static sidebar mode failed');
        if (!interactive?.headerStaticApplied) failures.push('Studio check: static header mode failed');
        if (!interactive?.rtlApplied) failures.push(`Studio check: RTL direction or main margin mirroring failed (dir=${interactive?.rtlAttr}, mr=${interactive?.rtlMarginRight})`);
        if (!interactive?.shadowApplied) failures.push('Studio check: card shadow configuration failed');
        if (!interactive?.sectionResetWorked) failures.push('Studio check: individual section reset failed');
        if (!interactive?.schemaV3Valid) failures.push('Studio check: versioned v3 storage schema check failed');
        if (!interactive?.crossTabSynced) failures.push('Studio check: cross-tab storage synchronization failed');
        if (!interactive?.importRejected || !interactive?.unsupportedNotApplied) failures.push('Studio check: invalid JSON import with unsupported keys was not rejected cleanly');
        if (!interactive?.resetAllWorked) failures.push('Studio check: reset all preferences failed');
        if ((interactive?.clippedQuickBtns || 0) > 0) failures.push(`Interactive check: ${interactive.clippedQuickBtns} Quick Actions buttons clipped vertically`);
        if ((interactive?.toolbarZ || 0) < 1060) failures.push(`Interactive check: dashboard-toolbar z-index too low (${interactive?.toolbarZ})`);
        if (!interactive?.paletteExists) failures.push('Interactive check: Ctrl+K command palette missing');
        if (!interactive?.revChanged) failures.push('Interactive check: Dashboard v1 date range did not update KPI');
        if (!interactive?.tableExpanded) failures.push('Interactive check: Accessible data table toggle failed');
        if (!interactive?.noSiblingStretch) failures.push('Interactive check: Toggling Table stretched sibling panel height');
        if (!interactive?.arrowIsCircle) failures.push('Interactive check: Dashboard arrow move button is not a perfect circle');
        if (!interactive?.controlsRoundedExceptTextarea) failures.push('Interactive check: Pill button/input rounding or textarea exception failed');
        if (!interactive?.emptyVisible || !interactive?.recovered) failures.push('Interactive check: Empty state or recovery failed');

        // Reload Persistence Check: apply obsidian-focus + RTL, reload page, verify FOUC + hydrated persistence, then reset
        await cdp1.send('Runtime.evaluate', {
            expression: `(() => {
                document.querySelector('[data-layout-preset="obsidian-focus"]')?.click();
                const d = document.getElementById('dir-rtl-btn');
                if (d) { d.checked = true; d.dispatchEvent(new Event('change')); }
            })()`,
        });
        await navWait(cdp1, `${baseUrl}/index.html`);
        const reloadRes = await cdp1.send('Runtime.evaluate', {
            expression: `(() => ({
                theme: document.documentElement.getAttribute('data-bs-theme'),
                font: document.documentElement.getAttribute('data-font'),
                dir: document.documentElement.getAttribute('dir'),
            }))()`,
            returnByValue: true,
        });
        const reloaded = reloadRes?.result?.value;
        if (reloaded?.theme !== 'dark' || reloaded?.dir !== 'rtl' || reloaded?.font !== 'jakarta') {
            failures.push(`Studio check: persistence across reload failed (theme=${reloaded?.theme}, font=${reloaded?.font}, dir=${reloaded?.dir})`);
        }
        await cdp1.send('Runtime.evaluate', { expression: `document.getElementById('reset-settings')?.click();` });

        // Check cohesive pill .input-group styling on form-pickers.html
        await navWait(cdp1, `${baseUrl}/form-pickers.html`);
        const pickersRes = await cdp1.send('Runtime.evaluate', {
            expression: `(() => {
                const ig = document.querySelector('.form-pickers-module .input-group');
                const addon = ig?.querySelector('.input-group-text');
                const input = ig?.querySelector('.form-control');
                if (!ig || !addon || !input) return { ok: false };
                const igStyle = getComputedStyle(ig);
                const addonStyle = getComputedStyle(addon);
                const inputStyle = getComputedStyle(input);
                return {
                    ok: true,
                    igRadius: Number.parseFloat(igStyle.borderTopLeftRadius),
                    igBorder: Number.parseFloat(igStyle.borderTopWidth),
                    addonTopBorder: Number.parseFloat(addonStyle.borderTopWidth),
                    inputTopBorder: Number.parseFloat(inputStyle.borderTopWidth),
                };
            })()`,
            returnByValue: true,
        });
        const pk = pickersRes?.result?.value;
        if (!pk?.ok || pk.igRadius < 20 || pk.igBorder < 1 || pk.addonTopBorder !== 0 || pk.inputTopBorder !== 0) {
            failures.push(`Form Pickers check: expected unified pill .input-group shell (got ${JSON.stringify(pk)})`);
        }

        // Check compact Live Shell Preview height on admin-settings.html
        await navWait(cdp1, `${baseUrl}/admin-settings.html`);
        await new Promise((r) => setTimeout(r, 400));
        const adminPreviewRes = await cdp1.send('Runtime.evaluate', {
            expression: `(() => {
                const el = document.getElementById('sidebar-live-preview');
                const rect = el ? el.getBoundingClientRect() : null;
                return { exists: Boolean(el?.querySelector('.admin-mini-shell')), height: rect ? Math.round(rect.height) : 0 };
            })()`,
            returnByValue: true,
        });
        const ap = adminPreviewRes?.result?.value;
        if (!ap?.exists || ap.height > 320 || ap.height < 200) {
            failures.push(`Admin Settings check: compact live preview failed (got ${JSON.stringify(ap)})`);
        }

        // Check redesigned Invoice Light + Dark mode and ledger selection
        await navWait(cdp1, `${baseUrl}/invoice.html`);
        const invoiceRes = await cdp1.send('Runtime.evaluate', {
            expression: `(() => {
                const secondItem = document.querySelectorAll('#invoiceList .invoice-item')[1];
                secondItem?.click();
                const docNum = document.getElementById('docInvoiceNum')?.textContent?.trim();
                document.getElementById('header-theme-toggle')?.click();
                const sheetDarkBg = getComputedStyle(document.querySelector('.invoice-sheet')).backgroundColor;
                document.getElementById('header-theme-toggle')?.click();
                return { docNum, sheetDarkBg };
            })()`,
            returnByValue: true,
        });
        const invCheck = invoiceRes?.result?.value;
        if (invCheck?.docNum !== '#XIV-8920' || !invCheck?.sheetDarkBg?.includes('20, 22, 29')) {
            failures.push(`Invoice check: expected #XIV-8920 and dark obsidian sheet surface (got ${JSON.stringify(invCheck)})`);
        }

        // Check redesigned System Metrics in Dark + Light mode (4 gauges + realtime chart)
        await navWait(cdp1, `${baseUrl}/system-metrics.html`);
        const sysRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise((r) => setTimeout(r, 450));
                const gauges = document.querySelectorAll('#cpuChart .apexcharts-canvas, #ramChart .apexcharts-canvas, #netChart .apexcharts-canvas, #diskChart .apexcharts-canvas').length;
                const stream = Boolean(document.querySelector('#realtimeChart .apexcharts-canvas'));
                document.getElementById('header-theme-toggle')?.click();
                await new Promise((r) => setTimeout(r, 450));
                const darkCardBg = getComputedStyle(document.querySelector('.system-metrics-container .card')).backgroundColor;
                document.getElementById('header-theme-toggle')?.click();
                return { gauges, stream, darkCardBg };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const sys = sysRes?.result?.value;
        if ((sys?.gauges || 0) < 4 || !sys?.stream || !sys?.darkCardBg?.includes('20, 22, 29')) {
            failures.push(`System Metrics check: failed telemetry or dark theme check (got ${JSON.stringify(sys)})`);
        }

        // Interactive functional smoke check on Dashboard v2 (all 7 charts + date filter)
        await navWait(cdp1, `${baseUrl}/dashboard-v2.html`);
        const v2Res = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                const deadline = Date.now() + 5000;
                while (Date.now() < deadline) {
                    const canvases = document.querySelectorAll('#dashboardV2Grid canvas').length;
                    const gauges = document.querySelectorAll('#dashboardV2Gauges .apexcharts-canvas').length;
                    const updated = document.getElementById('dashboardLastUpdated')?.textContent || '';
                    if (canvases >= 7 && gauges >= 4 && updated && updated !== '--:--:--') {
                        return { canvases, gauges, hasTimestamp: true };
                    }
                    await new Promise(r => setTimeout(r, 150));
                }
                const canvases = document.querySelectorAll('#dashboardV2Grid canvas').length;
                const gauges = document.querySelectorAll('#dashboardV2Gauges .apexcharts-canvas').length;
                const updated = document.getElementById('dashboardLastUpdated')?.textContent || '';
                return { canvases, gauges, hasTimestamp: Boolean(updated && updated !== '--:--:--') };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const v2Check = v2Res?.result?.value;
        if ((v2Check?.canvases || 0) < 7) failures.push(`Dashboard v2 check: expected 7 Chart.js canvases, got ${v2Check?.canvases}`);
        if ((v2Check?.gauges || 0) < 4) failures.push(`Dashboard v2 check: expected 4 Apex gauges, got ${v2Check?.gauges}`);
        if (!v2Check?.hasTimestamp) failures.push('Dashboard v2 check: missing Last Updated timestamp');

        // Navigation Shell check: multi-level breadcrumbs, Favorites/Recent quick-links, Command Palette, RBAC & Smart 404
        await navWait(cdp1, `${baseUrl}/ecommerce-products.html`);
        const navRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 350));
                const crumbs = Array.from(document.querySelectorAll('#pageBreadcrumbList .breadcrumb-item')).map(el => el.textContent.trim());
                document.getElementById('pageFavoriteBtn')?.click();
                await new Promise(r => setTimeout(r, 150));
                const pinnedCount = document.querySelectorAll('#sidebar-quick-links .sidebar__quick-item').length;
                document.getElementById('pageFavoriteBtn')?.click();
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
                await new Promise(r => setTimeout(r, 350));
                const paletteOpen = Boolean(document.querySelector('#xivigCommandPalette.show'));
                const paletteItems = document.querySelectorAll('#commandPaletteList [role="option"]').length;
                return { crumbs, pinnedCount, paletteOpen, paletteItems };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const navCheck = navRes?.result?.value;
        if ((navCheck?.crumbs?.length || 0) < 3 || navCheck?.pinnedCount < 1 || !navCheck?.paletteOpen || (navCheck?.paletteItems || 0) < 5) {
            failures.push(`Navigation Shell check failed: ${JSON.stringify(navCheck)}`);
        }

        await navWait(cdp1, `${baseUrl}/404.html?from=ecomerce-products.html`);
        const err404Res = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 350));
                const routeText = document.getElementById('invalidRouteDisplay')?.textContent?.trim() || '';
                const suggestions = document.querySelectorAll('#error404Suggestions .error-suggestion-item').length;
                return { routeText, suggestions };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const err404 = err404Res?.result?.value;
        if (!err404?.routeText?.includes('ecomerce-products') || (err404?.suggestions || 0) < 1) {
            failures.push(`Smart 404 check failed: ${JSON.stringify(err404)}`);
        }

        // Commerce Management interactive check + Custom Select Dropdown alignment verification
        await navWait(cdp1, `${baseUrl}/ecommerce-products.html`);
        const prodPageRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 350));
                const rows = document.querySelectorAll('#productsTable tbody tr').length;
                const footer = document.getElementById('productsPaginationFooter')?.textContent || '';
                const toggle = document.querySelector('#productCategoryFilter + .xv-select .xv-select__toggle');
                const menu = document.querySelector('#productCategoryFilter + .xv-select .xv-select__menu');
                toggle?.click();
                await new Promise(r => setTimeout(r, 150));
                const tr = toggle?.getBoundingClientRect();
                const mr = menu?.getBoundingClientRect();
                const alignedX = tr && mr ? Math.abs(Math.round(tr.left) - Math.round(mr.left)) <= 4 : false;
                toggle?.click();
                return { rows, hasPagination: footer.includes('server-paginated'), alignedX, trLeft: tr ? Math.round(tr.left) : -1, mrLeft: mr ? Math.round(mr.left) : -1 };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const prodCheck = prodPageRes?.result?.value;
        if ((prodCheck?.rows || 0) < 5 || !prodCheck?.hasPagination || !prodCheck?.alignedX) {
            failures.push(`Commerce Products / Dropdown alignment check failed: ${JSON.stringify(prodCheck)}`);
        }

        await navWait(cdp1, `${baseUrl}/blog-list.html`);
        const blogListImgsRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 400));
                const imgs = [...document.querySelectorAll('#blogListRoot img')];
                const broken = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src'));
                return { total: imgs.length, broken };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const blogImgCheck = blogListImgsRes?.result?.value;
        if (!blogImgCheck?.total || blogImgCheck.broken.length > 0) {
            failures.push(`Blog List image loading check failed: ${JSON.stringify(blogImgCheck)}`);
        }

        // Blog CMS & Learning Management interactive smoke checks
        await navWait(cdp1, `${baseUrl}/blog-studio.html`);
        const cmsStudioRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 350));
                const titleInput = document.getElementById('cmsTitle');
                const slugInput = document.getElementById('cmsSlug');
                const mdInput = document.getElementById('cmsContentMarkdown');
                const preview = document.getElementById('cmsLivePreviewBox');
                if (titleInput && slugInput) {
                    titleInput.value = 'Edge Verification Post';
                    titleInput.dispatchEvent(new Event('input', { bubbles: true }));
                }
                if (mdInput) {
                    mdInput.value = '## Verified Heading\\n\\n**Bold Check** <script>alert(9)</script>';
                    mdInput.dispatchEvent(new Event('input', { bubbles: true }));
                }
                return {
                    slugVal: slugInput?.value || '',
                    hasHeading: Boolean(preview?.querySelector('h4')),
                    escapedScript: !(preview?.innerHTML || '').includes('<script>'),
                };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const cmsCheck = cmsStudioRes?.result?.value;
        if (cmsCheck?.slugVal !== 'edge-verification-post' || !cmsCheck?.hasHeading || !cmsCheck?.escapedScript) {
            failures.push(`Blog Studio interactive check failed: ${JSON.stringify(cmsCheck)}`);
        }

        await navWait(cdp1, `${baseUrl}/course-interface.html?id=crs-1`);
        const lmsPlayerRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 350));
                const lessonsCount = document.querySelectorAll('[data-select-lesson]').length;
                const badgeBefore = document.getElementById('lmsPlayerProgressBadge')?.textContent || '';
                const firstChk = document.querySelector('[data-toggle-lesson]');
                if (firstChk && !firstChk.checked) {
                    firstChk.click();
                    await new Promise(r => setTimeout(r, 150));
                }
                const quizBtn = [...document.querySelectorAll('[data-select-lesson]')].find((b) => b.textContent.toLowerCase().includes('quiz'));
                quizBtn?.click();
                await new Promise(r => setTimeout(r, 200));
                const hasQuizForm = Boolean(document.getElementById('lmsAssessmentForm'));
                return { lessonsCount, badgeBefore, hasQuizForm };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const lmsCheck = lmsPlayerRes?.result?.value;
        if ((lmsCheck?.lessonsCount || 0) < 2 || !lmsCheck?.hasQuizForm) {
            failures.push(`Course Interface interactive check failed: ${JSON.stringify(lmsCheck)}`);
        }

        await navWait(cdp1, `${baseUrl}/course-studio.html`);
        const lmsStudioRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 400));
                const c1 = document.getElementById('lmsEnrollmentChart')?.getBoundingClientRect();
                const c2 = document.getElementById('lmsCategoryDistChart')?.getBoundingClientRect();
                return { c1W: c1 ? Math.round(c1.width) : 0, c2W: c2 ? Math.round(c2.width) : 0 };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const lmsStudioCheck = lmsStudioRes?.result?.value;
        if ((lmsStudioCheck?.c1W || 0) < 100 || (lmsStudioCheck?.c2W || 0) < 100) {
            failures.push(`Course Studio Analytics charts failed: ${JSON.stringify(lmsStudioCheck)}`);
        }

        await navWait(cdp1, `${baseUrl}/video-player.html`);
        const videoStudioRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 500));
                const plyrs = [...document.querySelectorAll('.plyr')];
                const videoPlyr = document.querySelector('.plyr--video');
                const audioPlyr = document.querySelector('.plyr--audio');
                const chapters = document.querySelectorAll('#mediaChapterList [data-chapter-id]').length;
                const badgeOverflow = [...document.querySelectorAll('#mediaChapterList .xv-media-chapter')].some((btn) => {
                    const b = btn.getBoundingClientRect();
                    const d = btn.querySelector('.xv-chapter-duration')?.getBoundingClientRect();
                    return !d || d.right > b.right + 1;
                });
                return {
                    plyrCount: plyrs.length,
                    chapters,
                    badgeOverflow,
                    videoHeight: videoPlyr ? Math.round(videoPlyr.getBoundingClientRect().height) : 0,
                    audioHeight: audioPlyr ? Math.round(audioPlyr.getBoundingClientRect().height) : 0,
                };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const videoCheck = videoStudioRes?.result?.value;
        if ((videoCheck?.plyrCount || 0) < 2 || (videoCheck?.chapters || 0) < 3 || videoCheck?.badgeOverflow || (videoCheck?.videoHeight || 0) > 650 || (videoCheck?.audioHeight || 0) > 120) {
            failures.push(`Video Player Studio check failed: ${JSON.stringify(videoCheck)}`);
        }

        // Section F interactive modules check (Calendar, Chat, Kanban swimlanes, Tasks, File Manager, Mailbox, Projects, Users, Deployments)
        await navWait(cdp1, `${baseUrl}/calendar.html`);
        const calRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 400));
                return { events: document.querySelectorAll('#calendar .fc-event').length };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        if ((calRes?.result?.value?.events || 0) < 2) {
            failures.push(`Calendar events check failed: ${JSON.stringify(calRes?.result?.value)}`);
        }

        await navWait(cdp1, `${baseUrl}/kanban.html`);
        const kanbanRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 350));
                document.getElementById('kanbanSwimlaneToggleBtn')?.click();
                await new Promise(r => setTimeout(r, 150));
                const columns = document.querySelectorAll('#kanbanBoardHost .kanban-column').length;
                return { columns };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        if ((kanbanRes?.result?.value?.columns || 0) < 8) {
            failures.push(`Kanban swimlanes toggle failed: ${JSON.stringify(kanbanRes?.result?.value)}`);
        }

        await navWait(cdp1, `${baseUrl}/deployment-details.html?id=dep-240`);
        const depRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 350));
                return { logsLen: document.getElementById('depConsoleLogs')?.textContent?.length || 0 };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        if ((depRes?.result?.value?.logsLen || 0) < 40) {
            failures.push(`Deployment console logs check failed: ${JSON.stringify(depRes?.result?.value)}`);
        }

        // Verify documentation portal includes return navigation to dashboard & guides
        await navWait(cdp1, `${baseUrl}/documentation/index.html`);
        const docsPortalRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 200));
                return {
                    hasDashboardReturn: Boolean(document.querySelector('a[href="../index.html"]')),
                    hasGuidesLink: Boolean(document.querySelector('a[href="./guides/BUILD_SYSTEM_GUIDE.md"]')),
                    pillsCount: document.querySelectorAll('#guide-pills-bar .guide-pill').length,
                };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const docsCheck = docsPortalRes?.result?.value;
        if (!docsCheck?.hasDashboardReturn || !docsCheck?.hasGuidesLink || (docsCheck?.pillsCount || 0) < 12) {
            failures.push(`Documentation portal navigation check failed: ${JSON.stringify(docsCheck)}`);
        }

        await navWait(cdp1, `${baseUrl}/ecommerce-operations.html?tab=coupons`);
        const opsRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 350));
                const rows = document.querySelectorAll('#opsTableBody tr').length;
                const kpiCoupons = document.getElementById('opsKpiCoupons')?.textContent?.trim();
                return { rows, kpiCoupons };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const opsCheck = opsRes?.result?.value;
        if ((opsCheck?.rows || 0) < 1 || !opsCheck?.kpiCoupons) {
            failures.push(`Commerce Operations check failed: ${JSON.stringify(opsCheck)}`);
        }

        // Quill Toolbar, Compact Inline Select Width, Z-Index Elevation & Outline Button Integrity Check
        await navWait(cdp1, `${baseUrl}/quill-editor.html`);
        const quillRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 450));
                const toolbar = document.querySelector('.ql-toolbar');
                const rect = toolbar ? toolbar.getBoundingClientRect() : null;
                const hijackedSelects = toolbar ? toolbar.querySelectorAll('.xv-select-wrapper').length : 0;
                const clearBtn = document.getElementById('btnClearEditor');
                const rawTabBtn = document.getElementById('tabSource');
                const bpToggle = document.getElementById('quillTemplateSelect__toggle');
                bpToggle?.click();
                await new Promise(r => setTimeout(r, 120));
                const bpRect = bpToggle ? bpToggle.getBoundingClientRect() : null;
                const bpCardZ = bpToggle ? getComputedStyle(bpToggle.closest('.card')).zIndex : 'auto';
                return {
                    toolbarHeight: rect ? Math.round(rect.height) : 0,
                    hijackedSelects,
                    clearBtnBorder: clearBtn ? getComputedStyle(clearBtn).borderTopWidth : '0px',
                    rawTabBorder: rawTabBtn ? getComputedStyle(rawTabBtn).borderTopWidth : '0px',
                    bpWidth: bpRect ? Math.round(bpRect.width) : 0,
                    bpCardZ,
                };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const qCheck = quillRes?.result?.value;
        if (qCheck?.hijackedSelects > 0 || qCheck?.toolbarHeight > 95 || qCheck?.clearBtnBorder === '0px' || qCheck?.rawTabBorder === '0px' || qCheck?.bpWidth > 220 || Number(qCheck?.bpCardZ) < 1050) {
            failures.push(`Quill / Button Outline check failed: ${JSON.stringify(qCheck)}`);
        }

        // Verify Quick Actions card spacing & Light Mode Porcelain Sidebar RECENT link contrast
        await navWait(cdp1, `${baseUrl}/index.html`);
        const uiFixRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 350));
                const activeRecent = document.querySelector('.sidebar__quick-item.active > .sidebar__quick-link');
                return {
                    theme: document.documentElement.getAttribute('data-bs-theme') || 'light',
                    hasActiveRecent: Boolean(activeRecent),
                    activeRecentColor: activeRecent ? getComputedStyle(activeRecent).color : null,
                };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const uCheck = uiFixRes?.result?.value;
        if (!uCheck?.hasActiveRecent || uCheck?.activeRecentColor === 'rgb(255, 255, 255)') {
            failures.push(`Light mode sidebar RECENT contrast check failed: ${JSON.stringify(uCheck)}`);
        }

        // Verify double-click file:// offline rendering across dist/ Admin App AND docs/ Documentation GitHub Page
        const toFileUrl = (rel) => `file:///${path.join(distDir, rel).replace(/\\/g, '/')}`;
        await navWait(cdp1, toFileUrl('index.html'));
        const fileIndexRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 450));
                const qaBtns = Array.from(document.querySelectorAll('[data-widget-id="quick-actions"] a.btn'));
                const r0 = qaBtns[0]?.getBoundingClientRect();
                const r1 = qaBtns[1]?.getBoundingClientRect();
                const r2 = qaBtns[2]?.getBoundingClientRect();
                const activeQuickLink = document.querySelector('.sidebar__quick-item.active > .sidebar__quick-link') || document.querySelector('.sidebar__quick-link');
                return {
                    protocol: location.protocol,
                    sidebarItems: document.querySelectorAll('#sidebar .sidebar__item').length,
                    widgets: document.querySelectorAll('#dashboardV1Grid .dashboard-widget-card').length,
                    cssCount: document.styleSheets.length,
                    qaColGap: r0 && r1 ? Math.round(r1.left - r0.right) : 0,
                    qaRowGap: r0 && r2 ? Math.round(r2.top - r0.bottom) : 0,
                    quickLinkColor: activeQuickLink ? getComputedStyle(activeQuickLink).color : null,
                };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const fIdx = fileIndexRes?.result?.value;
        if (fIdx?.protocol !== 'file:' || (fIdx?.sidebarItems || 0) < 10 || (fIdx?.widgets || 0) < 5 || (fIdx?.cssCount || 0) < 2 || (fIdx?.qaColGap || 0) < 12 || (fIdx?.qaRowGap || 0) < 12 || fIdx?.quickLinkColor === 'rgb(255, 255, 255)') {
            failures.push(`file:// double-click docs/index.html check failed: ${JSON.stringify(fIdx)}`);
        }

        await navWait(cdp1, toFileUrl('dashboard-v2.html'));
        const fileOvRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 450));
                return {
                    widgets: document.querySelectorAll('#dashboardV2Grid .dashboard-widget-card').length,
                    cssCount: document.styleSheets.length,
                };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const fOv = fileOvRes?.result?.value;
        if ((fOv?.widgets || 0) < 5 || (fOv?.cssCount || 0) < 2) {
            failures.push(`file:// double-click docs/dashboard-v2.html check failed: ${JSON.stringify(fOv)}`);
        }

        await navWait(cdp1, toFileUrl('bootstrap-icon.html'));
        const fileIconsRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 550));
                return {
                    iconsRendered: document.querySelectorAll('#bsIconContainer > *').length,
                    cssCount: document.styleSheets.length,
                };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const fIcons = fileIconsRes?.result?.value;
        if ((fIcons?.iconsRendered || 0) < 20) {
            failures.push(`file:// double-click docs/bootstrap-icon.html lazy icon check failed: ${JSON.stringify(fIcons)}`);
        }

        await navWait(cdp1, toFileUrl('login.html'));
        const fileAuthRes = await cdp1.send('Runtime.evaluate', {
            expression: `(() => ({
                cssCount: document.styleSheets.length,
                hasForm: Boolean(document.querySelector('form')),
            }))()`,
            returnByValue: true,
        });
        const fAuth = fileAuthRes?.result?.value;
        if (!fAuth?.hasForm || (fAuth?.cssCount || 0) < 2) {
            failures.push(`file:// double-click docs/login.html check failed: ${JSON.stringify(fAuth)}`);
        }

        await navWait(cdp1, toFileUrl('400.html'));
        const fileHomeRes = await cdp1.send('Runtime.evaluate', {
            expression: `(() => ({
                cssCount: document.styleSheets.length,
                textLen: (document.body?.innerText || '').trim().length,
            }))()`,
            returnByValue: true,
        });
        const fHome = fileHomeRes?.result?.value;
        if ((fHome?.textLen || 0) < 20 || (fHome?.cssCount || 0) < 2) {
            failures.push(`file:// double-click docs/400.html check failed: ${JSON.stringify(fHome)}`);
        }

        await navWait(cdp1, toFileUrl('video-player.html'));
        const fileVideoRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 500));
                return {
                    plyrMounted: document.querySelectorAll('.plyr').length,
                    chapterBtns: document.querySelectorAll('#mediaChapterList .xv-media-chapter').length,
                    cssCount: document.styleSheets.length,
                };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const fVid = fileVideoRes?.result?.value;
        if ((fVid?.plyrMounted || 0) < 1 || (fVid?.chapterBtns || 0) < 1) {
            failures.push(`file:// double-click docs/video-player.html check failed: ${JSON.stringify(fVid)}`);
        }

        await navWait(cdp1, `file:///${path.join(docsDir, 'index.html').replace(/\\/g, '/')}`);
        const fileDocsRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 250));
                const pills = document.querySelectorAll('#guide-pills-bar .guide-pill');
                const cards = document.querySelectorAll('#architecture-guides-grid article').length;
                const sideGuides = document.querySelectorAll('#sidebar-guides-nav a').length;
                pills[1]?.click();
                await new Promise(r => setTimeout(r, 150));
                const reader = document.getElementById('guide-reader-panel');
                return {
                    pillsCount: pills.length,
                    cards,
                    sideGuides,
                    readerVisible: Boolean(reader && !reader.hidden),
                    renderedLen: (document.getElementById('guide-reader-body')?.innerText || '').trim().length,
                };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const fDocs = fileDocsRes?.result?.value;
        if ((fDocs?.pillsCount || 0) < 12 || (fDocs?.cards || 0) < 12 || (fDocs?.sideGuides || 0) < 12 || !fDocs?.readerVisible || (fDocs?.renderedLen || 0) < 50) {
            failures.push(`file:// double-click docs/index.html documentation portal failed: ${JSON.stringify(fDocs)}`);
        }

        // Web Vitals & WCAG 2.2 AA Runtime Gate (LCP <= 2.5s, CLS <= 0.1, Interaction <= 200ms, Form Error ARIA, Modal Focus Restore)
        await cdp1.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
        await navWait(cdp1, `${baseUrl}/login.html`);
        const authSpanRes = await cdp1.send('Runtime.evaluate', {
            expression: `(() => {
                const card = document.querySelector('.auth-card');
                const rect = card?.getBoundingClientRect();
                return { width: rect ? Math.round(rect.width) : 0, h1Count: document.querySelectorAll('h1').length };
            })()`,
            returnByValue: true,
        });
        const authSpan = authSpanRes?.result?.value;
        if (!authSpan || authSpan.width < 520 || authSpan.h1Count !== 1) {
            failures.push(`Auth card span / h1 check failed on login.html: ${JSON.stringify(authSpan)}`);
        }

        await navWait(cdp1, `${baseUrl}/index.html`);
        const vitalsRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                await new Promise(r => setTimeout(r, 500));
                const navTiming = performance.getEntriesByType('navigation')[0];
                const fcpEntry = performance.getEntriesByName('first-contentful-paint')[0];
                const lcpEntries = performance.getEntriesByType('largest-contentful-paint');
                const clsEntries = performance.getEntriesByType('layout-shift');
                const lcp = lcpEntries.length ? lcpEntries[lcpEntries.length - 1].startTime : (fcpEntry ? fcpEntry.startTime : navTiming?.domContentLoadedEventEnd || 0);
                const cls = clsEntries.reduce((acc, e) => (!e.hadRecentInput ? acc + e.value : acc), 0);

                // Measure real UI interaction latency (sidebar toggle + theme toggle)
                const t0 = performance.now();
                document.querySelector('.menu-icon')?.click();
                await new Promise(r => requestAnimationFrame(r));
                const toggleMs = performance.now() - t0;
                document.querySelector('.menu-icon')?.click();

                const hasChartAria = Array.from(document.querySelectorAll('.apexcharts-canvas, #activities-chart'))
                    .every((el) => Boolean(el.getAttribute('aria-label')));
                return { lcp, cls, toggleMs, hasChartAria };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const vMetrics = vitalsRes?.result?.value;
        console.log(`   Web Vitals [index.html]: LCP=${Math.round(vMetrics?.lcp || 0)}ms, CLS=${(vMetrics?.cls || 0).toFixed(4)}, Interaction=${Math.round(vMetrics?.toggleMs || 0)}ms, ChartARIA=${vMetrics?.hasChartAria}`);
        if (!vMetrics || vMetrics.lcp > 2500 || vMetrics.cls > 0.1 || vMetrics.toggleMs > 200 || !vMetrics.hasChartAria) {
            failures.push(`Web Vitals / Chart ARIA gate failed on index.html: ${JSON.stringify(vMetrics)}`);
        }

        await navWait(cdp1, `${baseUrl}/form-basic.html`);
        const a11yFormRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                const deadline = Date.now() + 3000;
                while (!window.XivigA11y && Date.now() < deadline) {
                    await new Promise(r => setTimeout(r, 100));
                }
                const input = document.querySelector('main .form-control, main input:not([type="hidden"])');
                if (!input) return { ok: false, reason: 'no input' };
                let fb = input.parentElement?.querySelector('.invalid-feedback');
                if (!fb) {
                    fb = document.createElement('div');
                    fb.className = 'invalid-feedback';
                    fb.textContent = 'Sample error feedback';
                    input.parentElement?.appendChild(fb);
                }
                input.classList.add('is-invalid');
                window.XivigA11y?.syncFormErrors(document);
                const describedBy = input.getAttribute('aria-describedby') || '';
                const ariaInvalid = input.getAttribute('aria-invalid');
                return {
                    ok: ariaInvalid === 'true' && describedBy.includes(fb.id) && fb.id.length > 0,
                    ariaInvalid,
                    describedBy,
                    fbId: fb.id,
                };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const a11yForm = a11yFormRes?.result?.value;
        if (!a11yForm?.ok) {
            failures.push(`WCAG form error association gate failed: ${JSON.stringify(a11yForm)}`);
        }

        await navWait(cdp1, `${baseUrl}/ui-modals.html`);
        const a11yModalRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                const deadline = Date.now() + 3000;
                while ((!window.bootstrap || !window.XivigA11y) && Date.now() < deadline) {
                    await new Promise(r => setTimeout(r, 100));
                }
                const trigger = document.querySelector('[data-bs-toggle="modal"][data-bs-target]');
                const targetSel = trigger?.getAttribute('data-bs-target');
                const modalEl = targetSel ? document.querySelector(targetSel) : null;
                if (!trigger || !modalEl) return { ok: false, reason: 'no modal trigger' };
                trigger.focus();
                trigger.click();
                await new Promise(r => setTimeout(r, 550));
                const focusedInside = modalEl.contains(document.activeElement);
                const closeBtn = modalEl.querySelector('.btn-close');
                closeBtn?.click();
                await new Promise(r => setTimeout(r, 550));
                const restoredToTrigger = document.activeElement === trigger;
                return { ok: focusedInside && restoredToTrigger, focusedInside, restoredToTrigger };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const a11yModal = a11yModalRes?.result?.value;
        if (!a11yModal?.ok) {
            failures.push(`WCAG modal focus management gate failed: ${JSON.stringify(a11yModal)}`);
        }

        // Interactive Component Playground & Localization / Extensions Smoke Check
        await navWait(cdp1, `${baseUrl}/component-playground.html`);
        const pgSmokeRes = await cdp1.send('Runtime.evaluate', {
            expression: `(async () => {
                const deadline = Date.now() + 3000;
                while ((!document.querySelector('[data-pg-id="8"]') || !window.XivigI18n || !window.XivigExtensions) && Date.now() < deadline) {
                    await new Promise(r => setTimeout(r, 100));
                }
                const listBtn = document.querySelector('[data-pg-id="8"]');
                const labelInput = document.getElementById('pgPropLabel');
                if (!listBtn || !labelInput) return { ok: false, reason: 'missing playground controls' };
                listBtn.click();
                labelInput.value = 'Release Synced';
                labelInput.dispatchEvent(new Event('input', { bubbles: true }));
                await new Promise(r => setTimeout(r, 100));
                const activeTitle = document.getElementById('pgActiveTitle')?.textContent || '';
                const codeText = document.getElementById('pgCodeOutput')?.textContent || '';
                return {
                    ok: activeTitle.includes('Toast') && codeText.includes('Release Synced') && window.XivigExtensions.list().length >= 4,
                    activeTitle,
                    hasSnippet: codeText.includes('Release Synced'),
                    extCount: window.XivigExtensions?.list()?.length || 0,
                };
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        const pgSmoke = pgSmokeRes?.result?.value;
        if (!pgSmoke?.ok) {
            failures.push(`Component Playground smoke gate failed: ${JSON.stringify(pgSmoke)}`);
        }

        // Full Compiled Inventory Sweep: verify every remaining dist/*.html page loads cleanly at Desktop 1440px
        const testedSet = new Set(pagesToTest);
        const remainingDistPages = fs
            .readdirSync(distDir)
            .filter((name) => name.endsWith('.html') && name !== 'summernote-editor.html' && !testedSet.has(name))
            .sort();
        const sweepExceptions = [];
        cdp1.on('Runtime.exceptionThrown', (params) => {
            sweepExceptions.push(params?.exceptionDetails?.exception?.description || params?.exceptionDetails?.text || 'Uncaught exception');
        });
        await cdp1.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
        for (const page of remainingDistPages) {
            const errIdx = sweepExceptions.length;
            await navWait(cdp1, `${baseUrl}/${page}`);
            const sweepRes = await cdp1.send('Runtime.evaluate', {
                expression: `(() => ({
                    scrollWidth: document.documentElement.scrollWidth,
                    innerWidth: window.innerWidth,
                    hasTitle: Boolean(document.title && document.title.trim().length > 0),
                }))()`,
                returnByValue: true,
            });
            const s = sweepRes?.result?.value;
            const newErrs = sweepExceptions.slice(errIdx);
            if (!s || !s.hasTitle || s.scrollWidth > s.innerWidth + 2 || newErrs.length > 0) {
                failures.push(`Full sweep ${page}: ${JSON.stringify(s)} errs=${newErrs.join('; ')}`);
            }
        }
        console.log(`   Verified Full Page Inventory Sweep (${pagesToTest.length + remainingDistPages.length} total compiled routes covered).`);

        cdp1.close();
        try { cdp2.close(); } catch {}

        if (failures.length > 0) {
            console.error('❌ Browser verification failed:\n - ' + failures.join('\n - '));
            process.exitCode = 1;
        } else {
            console.log(`✅ Headless Edge verification passed across ${pagesToTest.length} pages × ${viewports.length} viewports (desktop/tablet/mobile) + interactive smoke checks.`);
        }
    } finally {
        await cleanup();
    }
}

run().catch((err) => {
    console.error('Browser verification error:', err);
    process.exit(1);
});
