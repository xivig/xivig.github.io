import { apiClient } from './api-client.js';
import { sanitizeUrl } from './security.js';

/**
 * XIVIG Auth Mode Controller
 * Explicitly separates static Demo Mode interactions from live backend authentication.
 *
 * Production apps can configure:
 *   window.XIVIG_AUTH_CONFIG = {
 *     mode: 'live',
 *     endpoints: {
 *       login: '/api/auth/login',
 *       register: '/api/auth/register',
 *       forgotPassword: '/api/auth/forgot-password',
 *       resetPassword: '/api/auth/reset-password',
 *       verifyOtp: '/api/auth/2fa',
 *       lockscreen: '/api/auth/unlock'
 *     }
 *   };
 */
export function getAuthConfig() {
    const userCfg = (typeof window !== 'undefined' && window.XIVIG_AUTH_CONFIG) || {};
    return {
        mode: userCfg.mode === 'live' ? 'live' : 'demo',
        endpoints: userCfg.endpoints || {},
    };
}

function showInlineStatus(form, message, variant = 'info') {
    if (!form) return;
    let statusEl = form.querySelector('.auth-demo-status');
    if (!statusEl) {
        statusEl = document.createElement('div');
        statusEl.className = 'auth-demo-status alert py-2 px-3 small border-0 rounded-3 mb-3';
        statusEl.setAttribute('role', 'status');
        statusEl.setAttribute('aria-live', 'polite');
        form.prepend(statusEl);
    }
    statusEl.className = `auth-demo-status alert alert-${variant} py-2 px-3 small border-0 rounded-3 mb-3`;
    statusEl.textContent = message;
}

async function handleAuthSubmission(form, actionKey, payload, demoMessage, fallbackTarget) {
    const cfg = getAuthConfig();
    const endpoint = cfg.endpoints[actionKey];

    if (cfg.mode === 'live' && endpoint) {
        try {
            const res = await apiClient.post(endpoint, payload);
            const nextUrl = sanitizeUrl(res?.data?.redirect || fallbackTarget, {
                fallback: fallbackTarget,
                allowExternal: false,
                allowHash: false,
            });
            window.location.href = nextUrl;
        } catch (err) {
            showInlineStatus(form, err?.message || 'Authentication request failed.', 'danger');
        }
        return;
    }

    // Explicit Demo Mode: never POST to static HTML files and never store credentials
    showInlineStatus(form, `Demo Mode: ${demoMessage}`, 'success');
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    const safeTarget = sanitizeUrl(fallbackTarget, {
        fallback: 'index.html',
        allowExternal: false,
        allowHash: false,
    });

    setTimeout(() => {
        window.location.href = safeTarget;
    }, 650);
}

export function initDemoAuth() {
    // 1. Login Form
    const loginForm = document.getElementById('loginForm');
    loginForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!loginForm.checkValidity()) {
            loginForm.reportValidity();
            return;
        }
        const email = document.getElementById('loginEmail')?.value?.trim() || '';
        const password = document.getElementById('loginPassword')?.value || '';
        const remember = Boolean(document.getElementById('rememberMe')?.checked);

        handleAuthSubmission(
            loginForm,
            'login',
            { email, password, remember },
            'Simulated sign-in validated locally (no session token issued). Redirecting to demo dashboard...',
            'index.html'
        );
    });

    // 2. Register Form
    const registerForm = document.getElementById('registerForm');
    registerForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const pw = document.getElementById('regPassword')?.value || '';
        const pwConfirm = document.getElementById('regPasswordConfirm')?.value || '';
        if (pw !== pwConfirm) {
            showInlineStatus(registerForm, 'Passwords do not match. Please verify both password fields.', 'danger');
            document.getElementById('regPasswordConfirm')?.focus();
            return;
        }
        if (!registerForm.checkValidity()) {
            registerForm.reportValidity();
            return;
        }
        const name = document.getElementById('regName')?.value?.trim() || '';
        const email = document.getElementById('regEmail')?.value?.trim() || '';

        handleAuthSubmission(
            registerForm,
            'register',
            { name, email, password: pw },
            'Registration form validated in demo mode (no account created). Proceeding to demo login...',
            'login.html'
        );
    });

    // 3. Forgot Password Form
    const forgotForm = document.getElementById('forgotPasswordForm');
    forgotForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!forgotForm.checkValidity()) {
            forgotForm.reportValidity();
            return;
        }
        const email = forgotForm.querySelector('input[type="email"]')?.value?.trim() || '';
        handleAuthSubmission(
            forgotForm,
            'forgotPassword',
            { email },
            'Password reset preview triggered (no email sent in static demo). Opening reset preview...',
            'reset-password.html'
        );
    });

    // 4. Reset Password Form
    const resetForm = document.getElementById('resetPasswordForm');
    resetForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const pw = document.getElementById('resetNewPassword')?.value || '';
        const pwConfirm = document.getElementById('resetConfirmPassword')?.value || '';
        if (pw !== pwConfirm) {
            showInlineStatus(resetForm, 'New passwords do not match.', 'danger');
            document.getElementById('resetConfirmPassword')?.focus();
            return;
        }
        if (!resetForm.checkValidity()) {
            resetForm.reportValidity();
            return;
        }
        handleAuthSubmission(
            resetForm,
            'resetPassword',
            { password: pw },
            'Password reset UI validated in demo mode. Returning to demo login...',
            'login.html'
        );
    });

    // 5. Two-Factor Authentication Form & OTP Auto-Advance
    const twoFactorForm = document.getElementById('twoFactorForm');
    if (twoFactorForm) {
        const otpInputs = Array.from(twoFactorForm.querySelectorAll('.otp-input'));
        otpInputs.forEach((input, idx) => {
            input.addEventListener('input', () => {
                input.value = input.value.replace(/[^0-9]/g, '').slice(0, 1);
                if (input.value && idx < otpInputs.length - 1) {
                    otpInputs[idx + 1].focus();
                }
            });
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Backspace' && !input.value && idx > 0) {
                    otpInputs[idx - 1].focus();
                }
            });
        });

        twoFactorForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const code = otpInputs.map((i) => i.value.trim()).join('');
            if (code.length !== otpInputs.length) {
                showInlineStatus(twoFactorForm, `Please enter all ${otpInputs.length} demo verification digits.`, 'warning');
                otpInputs.find((i) => !i.value)?.focus();
                return;
            }
            handleAuthSubmission(
                twoFactorForm,
                'verifyOtp',
                { code },
                'Demo OTP format accepted (no server verification performed). Entering demo dashboard...',
                'index.html'
            );
        });

        const resendBtn = document.getElementById('resendOtpLink');
        resendBtn?.addEventListener('click', (e) => {
            e.preventDefault();
            showInlineStatus(twoFactorForm, 'Demo Mode: No SMS/OTP was dispatched. Enter any 6 digits to preview the flow.', 'info');
        });
    }

    // 6. Lockscreen Form
    const lockForm = document.getElementById('lockscreenForm');
    lockForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!lockForm.checkValidity()) {
            lockForm.reportValidity();
            return;
        }
        const password = document.getElementById('lockInput')?.value || '';
        handleAuthSubmission(
            lockForm,
            'lockscreen',
            { password },
            'Screen unlocked in demo preview mode (no password verification performed).',
            'index.html'
        );
    });

    // 7. Social OAuth Demo Buttons
    document.querySelectorAll('.social-auth .social-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const form = document.querySelector('#loginForm, #registerForm');
            const provider = btn.getAttribute('aria-label') || 'OAuth Provider';
            if (form) {
                showInlineStatus(
                    form,
                    `Demo Mode: ${provider} sign-in requires connecting a live OAuth backend via XIVIG_AUTH_CONFIG.`,
                    'info'
                );
            }
        });
    });
}
