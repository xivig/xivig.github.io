/**
 * XIVIG Lazy Chart & Reduced-Motion Helper
 * Prevents redundant initialization and defers offscreen chart rendering via IntersectionObserver.
 */
import { isReducedMotionPreferred } from '../core/accessibility.js';

export { isReducedMotionPreferred };

/**
 * Mounts a chart once the host element enters or approaches the viewport.
 * Avoids duplicate initialization unless `force` is explicitly requested (e.g., filter or theme change).
 */
export function observeLazyMount(el, mountFn, { force = false, rootMargin = '180px 0px' } = {}) {
    if (!el || typeof mountFn !== 'function') return null;

    if (force) {
        if (el.__xvChartObserver) {
            el.__xvChartObserver.disconnect();
            el.__xvChartObserver = null;
        }
        el.dataset.xvChartMounted = '1';
        return mountFn();
    }

    if (el.dataset.xvChartMounted === '1') {
        return null;
    }

    const rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
    const vh = typeof window !== 'undefined' ? (window.innerHeight || 900) : 900;
    const nearViewport = !rect || (rect.top < vh + 240 && rect.bottom > -240);

    if (nearViewport || typeof IntersectionObserver !== 'function') {
        el.dataset.xvChartMounted = '1';
        return mountFn();
    }

    if (el.__xvChartObserver) return null;

    const observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting || entry.intersectionRatio > 0) {
                    observer.disconnect();
                    el.__xvChartObserver = null;
                    if (el.dataset.xvChartMounted !== '1') {
                        el.dataset.xvChartMounted = '1';
                        mountFn();
                    }
                    break;
                }
            }
        },
        { rootMargin, threshold: 0.01 }
    );

    el.__xvChartObserver = observer;
    observer.observe(el);
    return null;
}
