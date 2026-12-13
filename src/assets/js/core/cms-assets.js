/**
 * Vite-bundled CMS, Commerce, Apps & Brand image assets so thumbnails resolve reliably across
 * Vite dev (/pages/*.html), production dist/, GitHub Pages subpath builds, and classic file:// bundles.
 */
import { sanitizeUrl } from './security.js';

import avatar01 from '../../images/avatar-01.jpg';
import avatar02 from '../../images/avatar-02.jpg';
import avatar03 from '../../images/avatar-03.jpg';
import avatar04 from '../../images/avatar-04.jpg';
import avatar05 from '../../images/avatar-05.jpg';
import avatar06 from '../../images/avatar-06.jpg';
import avatar07 from '../../images/avatar-07.jpg';
import avatar08 from '../../images/avatar-08.jpg';
import avatar09 from '../../images/avatar-09.jpg';
import avatar10 from '../../images/avatar-10.jpg';
import avatarJane from '../../images/avatar-jane.jpg';
import avatarJohn from '../../images/avatar-john.jpg';
import chatAttachment01 from '../../images/chat-attachment-01.jpg';
import dashboardBanner from '../../images/dashboard-banner.png';
import heroBackground from '../../images/hero-background.jpg';
import galleryItem01 from '../../images/gallery-item-01.jpg';
import galleryItem02 from '../../images/gallery-item-02.jpg';
import product01 from '../../images/product-01.jpg';
import product02 from '../../images/product-02.jpg';
import product03 from '../../images/product-03.jpg';
import product04 from '../../images/product-04.jpg';
import product05 from '../../images/product-05.jpg';
import cyberPulseHeadset from '../../images/cyberpulse-headset.svg';
import cyberPulseHeadsetSilver from '../../images/cyberpulse-headset-silver.svg';
import cyberPulseHeadsetDetails from '../../images/cyberpulse-headset-details.svg';
import brandLogo from '../../images/logo.png';
import dashboardPreview from '../../images/xivig-dashboard-preview.png';
import blogCoverThemes from '../../images/blog-cover-themes.svg';
import blogCoverArchitecture from '../../images/blog-cover-architecture.svg';
import blogCoverSecurity from '../../images/blog-cover-security.svg';
import blogCoverDevops from '../../images/blog-cover-devops.svg';

const RAW_ASSET_MAP = Object.freeze({
    'avatar-01.jpg': avatar01,
    'avatar-02.jpg': avatar02,
    'avatar-03.jpg': avatar03,
    'avatar-04.jpg': avatar04,
    'avatar-05.jpg': avatar05,
    'avatar-06.jpg': avatar06,
    'avatar-07.jpg': avatar07,
    'avatar-08.jpg': avatar08,
    'avatar-09.jpg': avatar09,
    'avatar-10.jpg': avatar10,
    'avatar-jane.jpg': avatarJane,
    'avatar-john.jpg': avatarJohn,
    'chat-attachment-01.jpg': chatAttachment01,
    'dashboard-banner.png': dashboardBanner,
    'hero-background.jpg': heroBackground,
    'gallery-item-01.jpg': galleryItem01,
    'gallery-item-02.jpg': galleryItem02,
    'product-01.jpg': product01,
    'product-02.jpg': product02,
    'product-03.jpg': product03,
    'product-04.jpg': product04,
    'product-05.jpg': product05,
    'cyberpulse-headset.svg': cyberPulseHeadset,
    'cyberpulse-headset-silver.svg': cyberPulseHeadsetSilver,
    'cyberpulse-headset-details.svg': cyberPulseHeadsetDetails,
    'logo.png': brandLogo,
    'xivig-dashboard-preview.png': dashboardPreview,
    'blog-cover-themes.svg': blogCoverThemes,
    'blog-cover-architecture.svg': blogCoverArchitecture,
    'blog-cover-security.svg': blogCoverSecurity,
    'blog-cover-devops.svg': blogCoverDevops,
});

function resolveRuntimeAssetUrl(fileName) {
    const mapped = RAW_ASSET_MAP[fileName];
    if (typeof mapped === 'string' && mapped.trim() !== '') {
        return mapped;
    }
    // Classic IIFE bundle (used on file:// in dist/) defines import.meta as {},
    // leaving Rolldown's asset URL expression undefined. Built HTML sits beside ./assets/.
    const isBuiltFlatPage = typeof document !== 'undefined' && Boolean(
        document.querySelector('link[href*="assets/main.css"], link[href*="assets/home.css"], link[href*="assets/auth.css"], script[src*="assets/"]')
    );
    const rootPrefix = (typeof window !== 'undefined' && typeof window.XIVIG_ROOT === 'string' && window.XIVIG_ROOT)
        ? window.XIVIG_ROOT
        : './';
    return isBuiltFlatPage ? `${rootPrefix}assets/${fileName}` : `/assets/images/${fileName}`;
}

export const CMS_AVATAR_OPTIONS = Object.freeze([
    'images/avatar-01.jpg',
    'images/avatar-02.jpg',
    'images/avatar-03.jpg',
    'images/avatar-05.jpg',
    'images/avatar-jane.jpg',
    'images/avatar-john.jpg',
]);

export const CMS_COURSE_COVER_OPTIONS = Object.freeze([
    { label: 'Design Systems Cover (SVG)', path: 'images/blog-cover-themes.svg' },
    { label: 'Frontend Architecture Cover (SVG)', path: 'images/blog-cover-architecture.svg' },
    { label: 'Application Security Cover (SVG)', path: 'images/blog-cover-security.svg' },
    { label: 'Cloud & CI/CD Cover (SVG)', path: 'images/blog-cover-devops.svg' },
    { label: 'XIVIG Dashboard Preview', path: 'images/xivig-dashboard-preview.png' },
    { label: 'Dashboard Banner', path: 'images/dashboard-banner.png' },
    { label: 'Course Studio Gallery 01', path: 'images/gallery-item-01.jpg' },
    { label: 'Course Studio Gallery 02', path: 'images/gallery-item-02.jpg' },
]);

export function resolveCmsAsset(url, fallbackFile = 'dashboard-banner.png') {
    const raw = String(url || '').trim();
    const safeFallback = resolveRuntimeAssetUrl(fallbackFile);
    if (raw.startsWith('data:image/')) {
        return sanitizeUrl(raw, {
            fallback: safeFallback,
            allowExternal: false,
            allowDataImage: true,
            allowHash: false,
        });
    }
    const cleanName = raw.split('?')[0].split('#')[0].split('/').pop();
    if (cleanName && Object.prototype.hasOwnProperty.call(RAW_ASSET_MAP, cleanName)) {
        return resolveRuntimeAssetUrl(cleanName);
    }
    return sanitizeUrl(raw || safeFallback, {
        fallback: safeFallback,
        allowExternal: false,
        allowDataImage: true,
        allowHash: false,
    });
}
