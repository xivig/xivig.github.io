export function initXivig() {
    // console.log("Xivig Architect OS Initialized...");

    // 1. High-Performance Scroll Reveal
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("active");
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1
    });

    document.querySelectorAll(".reveal").forEach(el => observer.observe(el));

    // 2. Sticky Navbar Glass Effect
    const nav = document.querySelector('.navbar-xivig');

    // FIX: Check if nav exists BEFORE adding the event listener
    if (nav) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                nav.classList.add('shadow-sm');
            } else {
                nav.classList.remove('shadow-sm');
            }
        }, {
            passive: true
        }); // Optimized for scrolling performance
    }
}

/**
 * Releases the initial `xv-no-transitions` lock after first hydrated paint
 * so theme, sidebar collapse, and active menu state never splash on refresh.
 */
export function releaseInitialTransitionLock() {
    const root = document.documentElement;
    if (!root.classList.contains('xv-no-transitions')) return;
    if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                root.classList.remove('xv-no-transitions');
            });
        });
    } else {
        root.classList.remove('xv-no-transitions');
    }
}