/**
 * Landing Page Controller
 * Handles Theme Toggling (Dark/Light mode), Glass Navbar scroll transitions,
 * Telemetry counters, and Contact Sales inquiry modal workflows.
 */
export function initLandingPage() {
    const html = document.documentElement;
    const themeToggle = document.getElementById('themeToggleLanding') || document.querySelector('.theme-toggle-eye');

    const updateToggleUI = (theme) => {
        if (!themeToggle) return;
        const darkIcon = themeToggle.querySelector('.theme-icon-dark');
        const lightIcon = themeToggle.querySelector('.theme-icon-light');

        if (theme === 'dark') {
            darkIcon?.classList.add('d-none');
            lightIcon?.classList.remove('d-none');
            themeToggle.setAttribute('title', 'Switch to Light Mode');
            themeToggle.setAttribute('aria-label', 'Switch to Light Mode');
        } else {
            darkIcon?.classList.remove('d-none');
            lightIcon?.classList.add('d-none');
            themeToggle.setAttribute('title', 'Switch to Dark Mode');
            themeToggle.setAttribute('aria-label', 'Switch to Dark Mode');
        }
    };

    if (themeToggle) {
        // Synchronize with existing theme from html attribute or localStorage
        const activeTheme = html.getAttribute('data-bs-theme') || localStorage.getItem('xivig-global-theme') || 'light';
        html.setAttribute('data-bs-theme', activeTheme);
        updateToggleUI(activeTheme);

        themeToggle.addEventListener('click', (e) => {
            e.preventDefault();
            const currentTheme = html.getAttribute('data-bs-theme') || 'light';
            const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';

            html.setAttribute('data-bs-theme', nextTheme);
            localStorage.setItem('xivig-global-theme', nextTheme);
            updateToggleUI(nextTheme);
        });

        // Cross-tab synchronization
        window.addEventListener('storage', (e) => {
            if (e.key === 'xivig-global-theme' && e.newValue) {
                html.setAttribute('data-bs-theme', e.newValue);
                updateToggleUI(e.newValue);
            }
        });
    }

    // 2. Smooth In-Page Navigation & Mobile Menu Collapse
    const nav = document.querySelector('.glass-nav');
    const navCollapse = document.getElementById('navbarNav');

    // Smooth in-page hash scrolling + initial hash alignment + auto-close mobile nav collapse
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFixedNav = Boolean(nav && ['fixed', 'sticky'].includes(window.getComputedStyle(nav).position));
    const scrollToHashTarget = (hash, smooth = true) => {
        if (!hash || hash === '#') return false;
        const targetEl = document.getElementById(hash.replace(/^#/, ''));
        if (!targetEl) return false;
        const navOffset = isFixedNav ? nav.getBoundingClientRect().height + 16 : 20;
        const top = targetEl.getBoundingClientRect().top + window.scrollY - navOffset;
        window.scrollTo({
            top: Math.max(0, top),
            behavior: (!smooth || prefersReducedMotion) ? 'auto' : 'smooth',
        });
        return true;
    };

    if (window.location.hash) {
        window.setTimeout(() => scrollToHashTarget(window.location.hash, true), 60);
    }
    window.addEventListener('hashchange', () => scrollToHashTarget(window.location.hash, true));

    document.querySelectorAll('a[href*="#"]').forEach((link) => {
        link.addEventListener('click', (event) => {
            const rawHref = link.getAttribute('href') || '';
            if (!rawHref || rawHref === '#' || link.hasAttribute('data-bs-toggle')) return;
            let targetUrl;
            try {
                targetUrl = new URL(link.href, window.location.href);
            } catch {
                return;
            }
            if (targetUrl.pathname !== window.location.pathname || !targetUrl.hash) return;
            if (!scrollToHashTarget(targetUrl.hash, true)) return;

            event.preventDefault();
            if (window.history?.replaceState) {
                window.history.replaceState(null, '', targetUrl.hash);
            }
            if (navCollapse && navCollapse.classList.contains('show') && window.bootstrap?.Collapse) {
                window.bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
            }
        });
    });

    if (navCollapse) {
        navCollapse.querySelectorAll('a.nav-link:not(.dropdown-toggle), a.dropdown-item').forEach((item) => {
            item.addEventListener('click', () => {
                if (navCollapse.classList.contains('show') && window.bootstrap?.Collapse) {
                    window.bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
                }
            });
        });
    }

    // 2b. Dedicated Home Docs Filtering, Scroll-Spy & Copy Buttons
    const docFilterInput = document.getElementById('homeDocFilter');
    const docSections = [...document.querySelectorAll('.home-doc-section')];
    const docNavLinks = [...document.querySelectorAll('#homeDocNav .nav-link')];
    const docFilterEmpty = document.getElementById('homeDocFilterEmpty');

    if (docFilterInput && docSections.length > 0) {
        const applyDocFilter = (rawQuery) => {
            const q = String(rawQuery || '').trim().toLowerCase();
            let visibleCount = 0;
            docSections.forEach((sec) => {
                const hay = `${sec.dataset.docTopic || ''} ${sec.textContent || ''}`.toLowerCase();
                const match = !q || hay.includes(q);
                sec.classList.toggle('d-none', !match);
                if (match) visibleCount += 1;
            });
            docNavLinks.forEach((link) => {
                const targetId = (link.getAttribute('href') || '').replace(/^#/, '');
                const targetSec = targetId ? document.getElementById(targetId) : null;
                link.classList.toggle('d-none', Boolean(targetSec && targetSec.classList.contains('d-none')));
            });
            if (docFilterEmpty) {
                docFilterEmpty.classList.toggle('d-none', visibleCount > 0);
            }
        };

        docFilterInput.addEventListener('input', (e) => applyDocFilter(e.target.value));
        if (docFilterInput.value) applyDocFilter(docFilterInput.value);
        document.addEventListener('keydown', (e) => {
            if (
                e.key === '/'
                && document.activeElement !== docFilterInput
                && !/input|textarea|select/i.test(document.activeElement?.tagName || '')
            ) {
                e.preventDefault();
                docFilterInput.focus();
            }
        });
    }

    if (docSections.length > 0 && docNavLinks.length > 0 && 'IntersectionObserver' in window) {
        const setActiveDocLink = (id) => {
            docNavLinks.forEach((link) => {
                link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
            });
        };
        const docObserver = new IntersectionObserver((entries) => {
            const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
            if (visible[0]?.target?.id) {
                setActiveDocLink(visible[0].target.id);
            }
        }, { rootMargin: '-18% 0px -68% 0px', threshold: 0.05 });
        docSections.forEach((sec) => docObserver.observe(sec));
    }

    document.querySelectorAll('.home-doc-copy').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const codeEl = btn.closest('.home-doc-code')?.querySelector('pre code');
            const text = codeEl ? codeEl.textContent : '';
            if (!text) return;
            try {
                await navigator.clipboard.writeText(text);
                const prev = btn.innerHTML;
                btn.innerHTML = '<i class="bi bi-check2 me-1" aria-hidden="true"></i>Copied';
                window.setTimeout(() => { btn.innerHTML = prev; }, 1600);
            } catch {
                // Clipboard unavailable in restricted contexts
            }
        });
    });

    // 3. Counter Animation Logic
    const counters = document.querySelectorAll('.counter');
    if (counters.length > 0) {
        const counterObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const counter = entry.target;
                    const target = parseFloat(counter.getAttribute('data-target'));
                    const duration = 1800; // 1.8s duration
                    const stepTime = 20;
                    const steps = duration / stepTime;
                    const increment = target / steps;
                    let current = 0;

                    const timer = setInterval(() => {
                        current += increment;
                        if (current >= target) {
                            counter.innerText = target % 1 === 0 ? target : target.toFixed(1);
                            clearInterval(timer);
                        } else {
                            counter.innerText = target % 1 === 0 ? Math.floor(current) : current.toFixed(1);
                        }
                    }, stepTime);

                    observer.unobserve(counter);
                }
            });
        }, { threshold: 0.35 });

        counters.forEach(counter => counterObserver.observe(counter));
    }

    // 4. Contact Modal & Dedicated Contact Page Form Interactivity
    const contactForm = document.getElementById('contactForm');
    const formSuccess = document.getElementById('formSuccess');
    if (contactForm && formSuccess) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            contactForm.classList.add('d-none');
            formSuccess.classList.remove('d-none');

            setTimeout(() => {
                contactForm.reset();
                contactForm.classList.remove('d-none');
                formSuccess.classList.add('d-none');
                if (window.bootstrap) {
                    const modalEl = document.getElementById('contactModal');
                    const modal = window.bootstrap.Modal.getInstance(modalEl);
                    if (modal) modal.hide();
                }
            }, 3000);
        });
    }

    const brandContactForm = document.getElementById('brandContactForm');
    const brandContactSuccess = document.getElementById('brandContactSuccess');
    const brandContactReset = document.getElementById('brandContactReset');
    if (brandContactForm && brandContactSuccess) {
        brandContactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!brandContactForm.reportValidity()) return;
            brandContactForm.classList.add('d-none');
            brandContactSuccess.classList.remove('d-none');
        });
        brandContactReset?.addEventListener('click', () => {
            brandContactForm.reset();
            brandContactSuccess.classList.add('d-none');
            brandContactForm.classList.remove('d-none');
        });
    }
}
