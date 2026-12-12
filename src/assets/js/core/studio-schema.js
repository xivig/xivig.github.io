/**
 * XIVIG Studio — Versioned Configuration Schema & Security Validator
 * Enforces strict key allowlists, enum checks, hex validation, migration from v2,
 * individual section resets, layout presets, and safe JSON import/export.
 */

import { sanitizeHexColor } from './security.js';

export const STUDIO_SCHEMA_VERSION = 3;
export const STUDIO_STORAGE_KEY = 'xivig_studio_config_v3';
export const LEGACY_STUDIO_STORAGE_KEY = 'xivig_studio_config_v2';
export const STUDIO_SYNC_CHANNEL = 'xivig-studio-preferences-v3';
export const MAX_IMPORT_BYTES = 16 * 1024;

export const ENUMS = Object.freeze({
    atmosphere: ['light', 'dark', 'auto'],
    sidebarMode: ['auto', 'light', 'dark'],
    sidebarLayout: ['compact', 'expanded', 'icon-only'],
    sidebarPosition: ['fixed', 'static'],
    headerStyle: ['glass', 'solid', 'compact'],
    headerPosition: ['fixed', 'static'],
    direction: ['ltr', 'rtl'],
    density: ['compact', 'comfortable', 'spacious'],
    fontFamily: ['inter', 'jakarta', 'dmsans', 'ibmplex'],
    typographyScale: ['92', '100', '108'],
    radius: ['sharp', 'balanced', 'soft'],
    cardShadow: ['none', 'subtle', 'elevated'],
    surface: ['subtle', 'crisp'],
    componentStyle: ['elevated', 'bordered', 'flat'],
    menuIcon: ['menu-icon-1', 'menu-icon-2', 'menu-icon-3'],
    layoutPreset: [
        'custom',
        'porcelain-executive',
        'obsidian-focus',
        'compact-analyst',
        'editorial-spacious',
    ],
});

export const DEFAULT_STUDIO_SETTINGS = Object.freeze({
    atmosphere: 'light',
    sidebarMode: 'auto',
    sidebarLayout: 'expanded',
    sidebarPosition: 'fixed',
    headerStyle: 'glass',
    headerPosition: 'fixed',
    direction: 'ltr',
    density: 'comfortable',
    fontFamily: 'inter',
    typographyScale: '100',
    accentColor: '#4059E8',
    accentName: 'Luminous Indigo',
    radius: 'balanced',
    cardShadow: 'subtle',
    surface: 'subtle',
    componentStyle: 'elevated',
    menuIcon: 'menu-icon-1',
    layoutPreset: 'porcelain-executive',
});

export const LAYOUT_PRESETS = Object.freeze({
    'porcelain-executive': {
        label: 'Porcelain Executive',
        settings: {
            atmosphere: 'light',
            sidebarMode: 'auto',
            sidebarLayout: 'expanded',
            sidebarPosition: 'fixed',
            headerStyle: 'glass',
            headerPosition: 'fixed',
            density: 'comfortable',
            fontFamily: 'inter',
            typographyScale: '100',
            accentColor: '#4059E8',
            accentName: 'Luminous Indigo',
            radius: 'balanced',
            cardShadow: 'subtle',
            surface: 'subtle',
            componentStyle: 'elevated',
        },
    },
    'obsidian-focus': {
        label: 'Obsidian Focus',
        settings: {
            atmosphere: 'dark',
            sidebarMode: 'auto',
            sidebarLayout: 'expanded',
            sidebarPosition: 'fixed',
            headerStyle: 'glass',
            headerPosition: 'fixed',
            density: 'comfortable',
            fontFamily: 'jakarta',
            typographyScale: '100',
            accentColor: '#7C3AED',
            accentName: 'Amethyst Atelier',
            radius: 'balanced',
            cardShadow: 'elevated',
            surface: 'subtle',
            componentStyle: 'elevated',
        },
    },
    'compact-analyst': {
        label: 'Compact Analyst',
        settings: {
            atmosphere: 'light',
            sidebarMode: 'light',
            sidebarLayout: 'compact',
            sidebarPosition: 'fixed',
            headerStyle: 'compact',
            headerPosition: 'fixed',
            density: 'compact',
            fontFamily: 'ibmplex',
            typographyScale: '92',
            accentColor: '#0284C7',
            accentName: 'Ocean Cyan',
            radius: 'sharp',
            cardShadow: 'none',
            surface: 'crisp',
            componentStyle: 'bordered',
        },
    },
    'editorial-spacious': {
        label: 'Editorial Spacious',
        settings: {
            atmosphere: 'light',
            sidebarMode: 'auto',
            sidebarLayout: 'expanded',
            sidebarPosition: 'static',
            headerStyle: 'solid',
            headerPosition: 'static',
            density: 'spacious',
            fontFamily: 'dmsans',
            typographyScale: '108',
            accentColor: '#0D9488',
            accentName: 'Emerald Teal',
            radius: 'soft',
            cardShadow: 'elevated',
            surface: 'subtle',
            componentStyle: 'elevated',
        },
    },
});

export const SECTION_RESET_KEYS = Object.freeze({
    preset: ['layoutPreset'],
    atmosphere: ['atmosphere'],
    accent: ['accentColor', 'accentName'],
    typography: ['fontFamily', 'typographyScale'],
    density: ['density'],
    sidebar: ['sidebarMode', 'sidebarLayout', 'sidebarPosition', 'menuIcon'],
    header: ['headerStyle', 'headerPosition', 'direction'],
    components: ['radius', 'cardShadow', 'surface', 'componentStyle'],
});

const ALLOWED_TOP_LEVEL_KEYS = new Set(['schemaVersion', 'updatedAt', 'settings']);
const ALLOWED_SETTING_KEYS = new Set(Object.keys(DEFAULT_STUDIO_SETTINGS));
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const UNSAFE_CSS_OR_HTML_RE = /[<>;"`{}]|url\s*\(|expression\s*\(|javascript\s*:/i;

function isPlainObject(value) {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        return false;
    }
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
}

function isSafeLabelString(value) {
    return (
        typeof value === 'string' &&
        value.trim().length > 0 &&
        value.trim().length <= 40 &&
        !UNSAFE_CSS_OR_HTML_RE.test(value)
    );
}

/**
 * Normalize legacy or partial settings into a complete allowlisted settings object.
 */
export function normalizeStudioSettings(raw = {}, fallback = DEFAULT_STUDIO_SETTINGS) {
    const src = isPlainObject(raw) ? raw : {};

    let sidebarLayout = src.sidebarLayout;
    if (sidebarLayout === 'collapsed') sidebarLayout = 'icon-only';
    if (sidebarLayout === 'wide') sidebarLayout = 'expanded';

    const scaleStr = src.typographyScale !== undefined ? String(src.typographyScale) : undefined;
    const rawHex = typeof src.accentColor === 'string' ? src.accentColor.trim() : '';
    const validHex = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(rawHex)
        ? sanitizeHexColor(rawHex, fallback.accentColor)
        : fallback.accentColor;

    return {
        atmosphere: ENUMS.atmosphere.includes(src.atmosphere) ? src.atmosphere : fallback.atmosphere,
        sidebarMode: ENUMS.sidebarMode.includes(src.sidebarMode) ? src.sidebarMode : fallback.sidebarMode,
        sidebarLayout: ENUMS.sidebarLayout.includes(sidebarLayout) ? sidebarLayout : fallback.sidebarLayout,
        sidebarPosition: ENUMS.sidebarPosition.includes(src.sidebarPosition) ? src.sidebarPosition : fallback.sidebarPosition,
        headerStyle: ENUMS.headerStyle.includes(src.headerStyle) ? src.headerStyle : fallback.headerStyle,
        headerPosition: ENUMS.headerPosition.includes(src.headerPosition) ? src.headerPosition : fallback.headerPosition,
        direction: ENUMS.direction.includes(src.direction) ? src.direction : fallback.direction,
        density: ENUMS.density.includes(src.density) ? src.density : fallback.density,
        fontFamily: ENUMS.fontFamily.includes(src.fontFamily) ? src.fontFamily : fallback.fontFamily,
        typographyScale: ENUMS.typographyScale.includes(scaleStr) ? scaleStr : fallback.typographyScale,
        accentColor: validHex,
        accentName: isSafeLabelString(src.accentName) ? src.accentName.trim() : fallback.accentName,
        radius: ENUMS.radius.includes(src.radius) ? src.radius : fallback.radius,
        cardShadow: ENUMS.cardShadow.includes(src.cardShadow) ? src.cardShadow : fallback.cardShadow,
        surface: ENUMS.surface.includes(src.surface) ? src.surface : fallback.surface,
        componentStyle: ENUMS.componentStyle.includes(src.componentStyle) ? src.componentStyle : fallback.componentStyle,
        menuIcon: ENUMS.menuIcon.includes(src.menuIcon) ? src.menuIcon : fallback.menuIcon,
        layoutPreset: ENUMS.layoutPreset.includes(src.layoutPreset) ? src.layoutPreset : fallback.layoutPreset,
    };
}

/**
 * Wrap normalized settings inside a versioned schema envelope.
 */
export function createStudioEnvelope(settings) {
    return {
        schemaVersion: STUDIO_SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
        settings: normalizeStudioSettings(settings, DEFAULT_STUDIO_SETTINGS),
    };
}

/**
 * Reset a single Studio section cleanly while preserving all unrelated preferences.
 */
export function resetStudioSection(currentSettings, sectionName) {
    const keys = SECTION_RESET_KEYS[sectionName];
    if (!keys) return normalizeStudioSettings(currentSettings);
    const next = { ...normalizeStudioSettings(currentSettings) };
    keys.forEach((key) => {
        next[key] = DEFAULT_STUDIO_SETTINGS[key];
    });
    next.layoutPreset = 'custom';
    return next;
}

/**
 * Strictly validate an imported configuration payload (JSON string or parsed object).
 * Rejects unsupported properties, invalid schema versions, prototype pollution,
 * invalid enums/colors, and arbitrary CSS/HTML injection payloads.
 */
export function validateImportedStudioConfig(input) {
    const errors = [];
    let parsed = input;

    if (typeof input === 'string') {
        if (input.length > MAX_IMPORT_BYTES) {
            return { valid: false, errors: ['Imported configuration exceeds maximum allowed size (16 KB).'] };
        }
        try {
            parsed = JSON.parse(input);
        } catch {
            return { valid: false, errors: ['Invalid JSON syntax.'] };
        }
    }

    if (!isPlainObject(parsed)) {
        return { valid: false, errors: ['Configuration root must be a plain JSON object.'] };
    }

    const topKeys = Object.getOwnPropertyNames(parsed);
    for (const key of topKeys) {
        if (FORBIDDEN_KEYS.has(key) || !ALLOWED_TOP_LEVEL_KEYS.has(key)) {
            errors.push(`Unsupported top-level property: "${key}".`);
        }
    }

    if (parsed.schemaVersion !== STUDIO_SCHEMA_VERSION) {
        errors.push(`Unsupported schemaVersion: expected ${STUDIO_SCHEMA_VERSION}, got ${String(parsed.schemaVersion)}.`);
    }

    if (parsed.updatedAt !== undefined && (typeof parsed.updatedAt !== 'string' || UNSAFE_CSS_OR_HTML_RE.test(parsed.updatedAt) || parsed.updatedAt.length > 64)) {
        errors.push('Invalid updatedAt timestamp.');
    }

    if (!isPlainObject(parsed.settings)) {
        errors.push('Missing or invalid "settings" object.');
        return { valid: false, errors };
    }

    const settingKeys = Object.getOwnPropertyNames(parsed.settings);
    for (const key of settingKeys) {
        if (FORBIDDEN_KEYS.has(key) || !ALLOWED_SETTING_KEYS.has(key)) {
            errors.push(`Unsupported setting property: "${key}".`);
        }
    }

    if (errors.length > 0) {
        return { valid: false, errors };
    }

    const s = parsed.settings;

    Object.entries(ENUMS).forEach(([field, allowed]) => {
        if (s[field] !== undefined) {
            const candidate = field === 'typographyScale' ? String(s[field]) : s[field];
            if (!allowed.includes(candidate)) {
                errors.push(`Invalid value for "${field}".`);
            }
        }
    });

    if (s.accentColor !== undefined) {
        if (typeof s.accentColor !== 'string' || !/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(s.accentColor.trim())) {
            errors.push('Invalid "accentColor": expected #RGB or #RRGGBB hex color.');
        }
    }

    if (s.accentName !== undefined && !isSafeLabelString(s.accentName)) {
        errors.push('Invalid "accentName": must be safe plain text (1-40 chars).');
    }

    if (errors.length > 0) {
        return { valid: false, errors };
    }

    return {
        valid: true,
        config: createStudioEnvelope(s),
    };
}
