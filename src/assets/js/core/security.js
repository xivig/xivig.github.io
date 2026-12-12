/**
 * XIVIG Security & Sanitization Utilities
 * Protects against DOM XSS, unsafe URL schemes, malicious file uploads,
 * and malformed JSON configuration imports.
 */

const SAFE_IMAGE_MIME_TYPES = new Set([
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/gif',
]);

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_CLASS_RE = /^[a-zA-Z0-9\s_-]+$/;
const SAFE_HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/**
 * Escapes HTML special characters for safe text rendering.
 */
export function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/**
 * Validates and normalizes navigation/asset URLs.
 * Rejects javascript:, vbscript:, protocol-relative //, and unsafe data: URIs.
 */
export function sanitizeUrl(rawUrl, options = {}) {
    const {
        fallback = '#',
        allowExternal = true,
        allowDataImage = false,
        allowHash = true,
    } = options;

    if (typeof rawUrl !== 'string') return fallback;

    // Strip ASCII control characters and surrounding whitespace
    const trimmed = rawUrl.replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (!trimmed) return fallback;

    if (trimmed === '#') {
        return allowHash ? '#' : fallback;
    }

    if (trimmed.startsWith('#')) {
        return allowHash && /^#[A-Za-z0-9_.:-]+$/.test(trimmed) ? trimmed : fallback;
    }

    if (allowDataImage && SAFE_DATA_IMAGE_RE.test(trimmed)) {
        return trimmed;
    }

    // Reject protocol-relative URLs (//evil.com)
    if (trimmed.startsWith('//')) {
        return fallback;
    }

    // Check explicit schemes
    const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
    if (schemeMatch) {
        const scheme = schemeMatch[1].toLowerCase();
        if (scheme === 'http' || scheme === 'https') {
            if (!allowExternal) return fallback;
            try {
                const parsed = new URL(trimmed);
                return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : fallback;
            } catch {
                return fallback;
            }
        }
        return fallback;
    }

    // Allow safe relative paths (e.g. index.html, documentation/index.html, ./images/logo.png)
    if (/^[a-zA-Z0-9_./~-][a-zA-Z0-9_./~?#=&-]*$/.test(trimmed) && !trimmed.includes('..')) {
        return trimmed;
    }

    return fallback;
}

/**
 * Sanitizes CSS class lists (e.g., icon classes like "bi bi-grid").
 */
export function sanitizeCssClass(rawClass, fallback = 'bi bi-circle') {
    if (typeof rawClass !== 'string') return fallback;
    const cleaned = rawClass.trim().replace(/\s+/g, ' ');
    if (!cleaned || cleaned.length > 80 || !SAFE_CLASS_RE.test(cleaned)) {
        return fallback;
    }
    return cleaned;
}

/**
 * Sanitizes HEX color values for CSS custom properties.
 */
export function sanitizeHexColor(rawHex, fallback = '#4059E8') {
    if (typeof rawHex !== 'string') return fallback;
    const trimmed = rawHex.trim();
    return SAFE_HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

/**
 * Validates an uploaded image file before reading into memory or previewing.
 * Explicitly blocks SVG uploads to prevent embedded script payloads.
 */
export function validateImageFile(file, options = {}) {
    const { maxSizeBytes = 2 * 1024 * 1024 } = options;

    if (!file || typeof file !== 'object') {
        return { valid: false, error: 'No file selected.' };
    }

    const mime = (file.type || '').toLowerCase();
    if (!SAFE_IMAGE_MIME_TYPES.has(mime)) {
        return {
            valid: false,
            error: 'Unsupported file type. Please upload a PNG, JPG, WEBP, or GIF image (SVG is disallowed for security).'
        };
    }

    if (typeof file.size === 'number' && file.size > maxSizeBytes) {
        const maxMb = (maxSizeBytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '');
        return {
            valid: false,
            error: `File exceeds the ${maxMb}MB maximum allowed size.`
        };
    }

    return { valid: true, error: null };
}

/**
 * Recursively validates and sanitizes a sidebar configuration tree.
 * Protects against oversized imports, runaway recursion, and unsafe links/classes,
 * while supporting deep practical hierarchy and optional RBAC metadata.
 */
export function validateSidebarConfig(rawConfig, options = {}) {
    const { maxItems = 120, maxDepth = 10 } = options;

    if (!Array.isArray(rawConfig)) {
        return { valid: false, error: 'Sidebar configuration must be an array.', items: [] };
    }

    if (rawConfig.length > maxItems) {
        return { valid: false, error: `Sidebar configuration exceeds maximum of ${maxItems} top-level items.`, items: [] };
    }

    const ALLOWED_ROLES = new Set(['admin', 'editor', 'viewer', 'guest']);

    const sanitizeNode = (node, depth, index) => {
        if (!node || typeof node !== 'object' || Array.isArray(node)) {
            throw new Error('Each sidebar item must be an object.');
        }
        if (depth > maxDepth) {
            throw new Error(`Sidebar nesting exceeds maximum depth of ${maxDepth}.`);
        }

        const label = String(node.label ?? '').trim().slice(0, 64);
        if (!label) {
            throw new Error(`Sidebar item at index ${index} is missing a label.`);
        }

        const hasSubmenuArray = Array.isArray(node.submenu);
        const hasSubmenu = Boolean(node.hasSubmenu) || (hasSubmenuArray && node.submenu.length > 0);
        const path = hasSubmenu
            ? '#'
            : sanitizeUrl(node.path, { fallback: '#', allowExternal: true, allowHash: true });
        const icon = sanitizeCssClass(node.icon || 'bi bi-grid', 'bi bi-grid');

        let submenu = null;
        if (hasSubmenuArray) {
            if (node.submenu.length > maxItems) {
                throw new Error('Submenu item count exceeds limit.');
            }
            submenu = node.submenu.map((child, childIdx) => sanitizeNode(child, depth + 1, childIdx));
        }

        const roles = Array.isArray(node.roles)
            ? Array.from(new Set(node.roles.map((r) => String(r).toLowerCase().trim()).filter((r) => ALLOWED_ROLES.has(r))))
            : undefined;

        const out = {
            id: typeof node.id === 'number' || typeof node.id === 'string' ? node.id : Date.now() + index,
            label,
            icon,
            path,
            hasSubmenu: hasSubmenu && Boolean(submenu && submenu.length > 0),
            submenu: submenu && submenu.length > 0 ? submenu : null,
        };

        if (roles && roles.length > 0) {
            out.roles = roles;
        }
        if (typeof node.badge === 'string' && node.badge.trim()) {
            out.badge = node.badge.trim().slice(0, 16);
        }

        return out;
    };

    try {
        const items = rawConfig.map((item, idx) => sanitizeNode(item, 1, idx));
        return { valid: true, error: null, items };
    } catch (err) {
        return { valid: false, error: err.message || 'Invalid sidebar configuration structure.', items: [] };
    }
}
