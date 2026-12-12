/**
 * Elite Mobile Controller
 * Handles mobile bottom navigation active state.
 * Sidebar drawer toggling and overlay management are unified in core/sidebar.js.
 */

export const initMobileController = () => {
    const setupBottomNav = () => {
        const bottomLinks = document.querySelectorAll('.mobile-bottom-nav__item');
        const currentPath = window.location.pathname;
        const currentPage = currentPath.split('/').pop().split('?')[0] || 'index.html';

        bottomLinks.forEach((link) => {
            const href = link.getAttribute('href');
            if (!href || href === '#' || href.startsWith('javascript:')) return;
            const linkPage = href.split('/').pop().split('?')[0] || 'index.html';
            if (currentPage === linkPage) {
                link.classList.add('active');
                link.setAttribute('aria-current', 'page');
            }
        });
    };

    setupBottomNav();
};

export default initMobileController;
