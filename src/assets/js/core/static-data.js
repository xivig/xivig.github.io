/**
 * Dual-mode JSON feed loader supporting HTTP(S) fetch() and file:// double-click
 * offline execution via generated static-data JS bundles.
 */
const LAZY_STATIC_BUNDLES = {
    'bootstrap-icons.json': 'data/static-bs-icons.js',
    'fa-icons.json': 'data/static-fa-icons.js',
};

function loadStaticBundleScript(src) {
    return new Promise((resolve) => {
        if (typeof document === 'undefined') return resolve(false);
        const existing = document.querySelector(`script[data-xivig-static="${src}"]`);
        if (existing) {
            if (existing.dataset.loaded === '1') return resolve(true);
            existing.addEventListener('load', () => resolve(true), { once: true });
            existing.addEventListener('error', () => resolve(false), { once: true });
            return;
        }
        const script = document.createElement('script');
        script.src = src;
        script.async = false;
        script.dataset.xivigStatic = src;
        script.addEventListener(
            'load',
            () => {
                script.dataset.loaded = '1';
                resolve(true);
            },
            { once: true }
        );
        script.addEventListener('error', () => resolve(false), { once: true });
        document.head.appendChild(script);
    });
}

export async function loadStaticJson(filename, fetchCandidates = []) {
    if (typeof window !== 'undefined' && window.XIVIG_STATIC_DATA?.[filename]) {
        return window.XIVIG_STATIC_DATA[filename];
    }

    const isFileProtocol = typeof window !== 'undefined' && window.location?.protocol === 'file:';
    const root = (typeof window !== 'undefined' && window.XIVIG_ROOT) || './';

    if (isFileProtocol) {
        const bundleRel = LAZY_STATIC_BUNDLES[filename] || 'data/static-data.js';
        await loadStaticBundleScript(`${root}${bundleRel}`);
        if (window.XIVIG_STATIC_DATA?.[filename]) {
            return window.XIVIG_STATIC_DATA[filename];
        }
    }

    for (const url of fetchCandidates) {
        try {
            const res = await fetch(url, { cache: 'no-store' });
            if (res.ok) {
                const ct = res.headers.get('content-type') || '';
                if (!ct || ct.includes('application/json') || ct.includes('text/plain')) {
                    return await res.json();
                }
            }
        } catch {
            // Try next candidate
        }
    }

    if (typeof window !== 'undefined' && window.XIVIG_STATIC_DATA?.[filename]) {
        return window.XIVIG_STATIC_DATA[filename];
    }
    return null;
}
