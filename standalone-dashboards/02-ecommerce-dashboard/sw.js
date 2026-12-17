const CACHE_PREFIX = 'xivig-standalone-ecommerce-shell-';
const CACHE_VERSION = 'v1.2.0';
const CACHE_NAME = 'xivig-standalone-ecommerce-shell-v1.2.0';
const PRECACHE_URLS = [
    './index.html',
    './404.html',
    './assets/main.css',
    './manifest.webmanifest',
    './assets/logo.png',
    './assets/apple-touch-icon.png',
];

function isCacheableResponse(res) {
    return Boolean(res && res.ok && (res.type === 'basic' || res.type === 'default'));
}

async function purgeStaleCaches({ includeActive = false } = {}) {
    const keys = await caches.keys();
    const deleted = [];
    for (const key of keys) {
        if (!key.startsWith('xivig-standalone-ecommerce-shell-')) continue;
        if (includeActive || key !== CACHE_NAME) {
            const removed = await caches.delete(key);
            if (removed) deleted.push(key);
        }
    }
    return deleted;
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        purgeStaleCaches({ includeActive: false }).then(() => self.clients.claim())
    );
});

self.addEventListener('message', (event) => {
    const data = event.data && typeof event.data === 'object' ? event.data : {};
    if (data.type === 'SKIP_WAITING') {
        self.skipWaiting();
        return;
    }

    if (data.type === 'PURGE_STALE_CACHES') {
        event.waitUntil(
            purgeStaleCaches({ includeActive: Boolean(data.purgeAll) })
                .then(async (deleted) => {
                    if (data.purgeAll) {
                        const cache = await caches.open(CACHE_NAME);
                        await cache.addAll(PRECACHE_URLS).catch(() => undefined);
                    }
                    if (event.ports && event.ports[0]) {
                        event.ports[0].postMessage({ ok: true, activeCache: CACHE_NAME, deleted });
                    }
                })
                .catch((err) => {
                    if (event.ports && event.ports[0]) {
                        event.ports[0].postMessage({ ok: false, error: err?.message || 'Cache purge failed' });
                    }
                })
        );
    }
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // Network-first for HTML navigation so fresh deploys appear immediately when online, with resilient offline recovery
    if (req.mode === 'navigate' || url.pathname.endsWith('.html')) {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (isCacheableResponse(res)) {
                        const clone = res.clone();
                        caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
                    }
                    return res;
                })
                .catch(async () => {
                    const cached = await caches.match(req);
                    if (cached) return cached;
                    const shellFallback = await caches.match('./index.html');
                    if (shellFallback) return shellFallback;
                    return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Offline | XIVIG</title></head><body><main><h1>Offline Mode</h1><p>This route is unavailable offline without a cached snapshot.</p></main></body></html>', {
                        status: 503,
                        headers: { 'Content-Type': 'text/html; charset=utf-8' },
                    });
                })
        );
        return;
    }

    // Stale-while-revalidate for local CSS/JS/JSON/images
    event.respondWith(
        caches.match(req).then((cached) => {
            const networkFetch = fetch(req)
                .then((res) => {
                    if (isCacheableResponse(res)) {
                        const clone = res.clone();
                        caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
                    }
                    return res;
                })
                .catch(() => cached || new Response('', { status: 503, statusText: 'Offline' }));
            return cached || networkFetch;
        })
    );
});
