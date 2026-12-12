// 1. PROJECT STYLES
import '../scss/auth-bundle.scss';

// 2. CORE & UTILITIES
import { releaseInitialTransitionLock } from './core/xivig-core.js';
import { initAccessibility } from './core/accessibility.js';
import { initMobileController } from './core/mobile-controller.js';
import { initDemoAuth } from './core/auth-demo.js';
import { initRoundedSelects } from './core/rounded-select.js';
import NotificationService from './components/sweet-alert.js';

window.NotificationService = NotificationService;

async function startAuth() {
    initAccessibility();
    initMobileController();
    initDemoAuth();
    initRoundedSelects();

    if (document.querySelector('.onboarding-module')) {
        try {
            const { initAccountOnboarding } = await import('./pages/account-onboarding.js');
            initAccountOnboarding();
        } catch (err) {
            console.error('Onboarding init error:', err);
        }
    }
    releaseInitialTransitionLock();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startAuth);
} else {
    startAuth();
}
