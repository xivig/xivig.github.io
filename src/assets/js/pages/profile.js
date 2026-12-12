import * as bootstrap from 'bootstrap';
import NotificationService from '../components/sweet-alert.js';
import { sanitizeUrl, validateImageFile } from '../core/security.js';
import { getAppStorageKey } from '../core/navigation-state.js';

/**
 * Profile Module
 * Handles avatar uploading (validated), personal details update, 2FA toggle,
 * session management demo, and demo API keys.
 */
export const initProfile = () => {
    const avatarUpload = document.getElementById('avatar-upload');
    const avatarImg = document.getElementById('user-avatar-img');
    const profileForm = document.getElementById('profile-form');
    const securityForm = document.getElementById('security-form');
    const twoFactorSwitch = document.getElementById('twoFactorSwitch');
    const revokeSessionsBtn = document.getElementById('revoke-sessions-btn');

    // 1. Restore persisted avatar if exists and passes URL sanitization
    const savedAvatar = localStorage.getItem(getAppStorageKey('xivig_user_avatar'));
    if (savedAvatar && avatarImg) {
        const safeSrc = sanitizeUrl(savedAvatar, {
            fallback: '',
            allowExternal: false,
            allowDataImage: true,
            allowHash: false,
        });
        if (safeSrc) {
            avatarImg.src = safeSrc;
        }
    }

    // 2. Avatar live upload with MIME & size validation
    avatarUpload?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const check = validateImageFile(file, { maxSizeBytes: 2 * 1024 * 1024 });
        if (!check.valid) {
            NotificationService.error('Invalid Avatar File', check.error);
            e.target.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (re) => {
            const safeDataUrl = sanitizeUrl(String(re.target?.result || ''), {
                fallback: '',
                allowExternal: false,
                allowDataImage: true,
                allowHash: false,
            });
            if (!safeDataUrl) {
                NotificationService.error('Upload Rejected', 'Image payload could not be verified.');
                return;
            }
            if (avatarImg) avatarImg.src = safeDataUrl;
            localStorage.setItem(getAppStorageKey('xivig_user_avatar'), safeDataUrl);

            const headerAvatar = document.querySelector('.header__user-img, .header__user-avatar, .header__profile-img');
            if (headerAvatar) headerAvatar.src = safeDataUrl;

            NotificationService.success('Avatar Updated', 'Profile photo updated in local browser preview.');
        };
        reader.readAsDataURL(file);
    });

    // 3. Profile Form Save (Demo Preview)
    profileForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        NotificationService.success('Demo Profile Saved', 'Personal information validated locally (connect a backend API for persistence).');
    });

    // 4. Security Form Save (Demo Preview)
    securityForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        NotificationService.success('Demo Password Flow', 'Password validation succeeded in demo mode. Connect an auth backend to persist credentials.');
        securityForm.reset();
    });

    // 5. 2FA Toggle
    twoFactorSwitch?.addEventListener('change', (e) => {
        if (e.target.checked) {
            NotificationService.success('2FA Demo Enabled', 'Two-Factor Authentication UI state enabled.');
        } else {
            NotificationService.basic('2FA Demo Disabled', 'Two-Factor Authentication UI state disabled.');
        }
    });

    // 6. Revoke Other Sessions
    revokeSessionsBtn?.addEventListener('click', () => {
        NotificationService.confirm('Revoke Demo Sessions?', 'Simulate signing out of 2 remote demo devices?')
            .then((res) => {
                if (res.isConfirmed) {
                    const secondarySessions = document.querySelectorAll('.remote-session-item');
                    secondarySessions.forEach((el) => el.remove());
                    NotificationService.success('Demo Sessions Cleared', 'Secondary demo session rows removed from view.');
                }
            });
    });

    // 7. Copy API Keys
    document.querySelectorAll('.copy-api-key-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const keyText = btn.getAttribute('data-key') || '';
            if (navigator.clipboard && keyText) {
                navigator.clipboard.writeText(keyText).then(() => {
                    NotificationService.success('Copied to Clipboard', 'Sample API key copied.');
                });
            } else {
                NotificationService.success('Copied', 'Sample API key ready to paste.');
            }
        });
    });

    // 8. Generate Demo Key Modal Form
    const newKeyForm = document.getElementById('new-key-form');
    newKeyForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const keyName = (document.getElementById('key-name')?.value || 'Sample Key').trim();
        const modalEl = document.getElementById('newKeyModal');
        const modal = modalEl ? bootstrap.Modal.getInstance(modalEl) : null;
        modal?.hide();

        const demoToken = `demo_preview_${Math.random().toString(36).substring(2, 10)}`;
        NotificationService.success(
            'Demo Key Generated',
            `Sample placeholder key "${keyName}" (${demoToken}) created for UI preview only.`
        );
        newKeyForm.reset();
    });
};
