import { sanitizeHexColor } from './security.js';
import { announce } from './accessibility.js';
import { getAppStorageKey } from './navigation-state.js';
import {
    STUDIO_STORAGE_KEY,
    LEGACY_STUDIO_STORAGE_KEY,
    STUDIO_SYNC_CHANNEL,
    MAX_IMPORT_BYTES,
    ENUMS,
    DEFAULT_STUDIO_SETTINGS,
    LAYOUT_PRESETS,
    normalizeStudioSettings,
    createStudioEnvelope,
    resetStudioSection,
    validateImportedStudioConfig,
} from './studio-schema.js';

const FONT_LABELS = {
    inter: 'Inter',
    jakarta: 'Jakarta Sans',
    dmsans: 'DM Sans',
    ibmplex: 'IBM Plex Sans',
};

let studioExtraFontsLoaded = false;
function ensureStudioExtraFonts(fontFamily) {
    if (studioExtraFontsLoaded || !fontFamily || fontFamily === 'inter' || typeof document === 'undefined') return;
    if (window.location.protocol === 'file:' && !navigator.onLine) return;
    studioExtraFontsLoaded = true;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap';
    document.head.appendChild(link);
}

/**
 * Xivig Studio Unified Visual Configuration System
 * Manages versioned schema persistence (v3), cross-tab sync, presets, RTL,
 * sidebar/header geometry, typography, density, shadows, section resets, and validated import/export.
 */
export function initSettings() {
    const html = document.documentElement;
    const body = document.body;

    const hexToRgb = (hex) => {
        let c = hex.replace('#', '');
        if (c.length === 3) c = c.split('').map((x) => x + x).join('');
        const num = parseInt(c, 16);
        return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
    };

    const scopedStudioKey = getAppStorageKey(STUDIO_STORAGE_KEY);
    const scopedLegacyStudioKey = getAppStorageKey(LEGACY_STUDIO_STORAGE_KEY);
    const scopedSyncChannel = getAppStorageKey(STUDIO_SYNC_CHANNEL);

    const loadConfig = () => {
        // 1. Versioned v3 envelope
        try {
            const rawV3 = localStorage.getItem(scopedStudioKey);
            if (rawV3) {
                const validation = validateImportedStudioConfig(rawV3);
                if (validation.valid) {
                    return validation.config.settings;
                }
            }
        } catch {
            // Ignore malformed storage and try v2 migration
        }

        // 2. Migrate v2 flat object cleanly
        try {
            const rawV2 = localStorage.getItem(scopedLegacyStudioKey);
            if (rawV2) {
                const parsedV2 = JSON.parse(rawV2);
                const migrated = normalizeStudioSettings(parsedV2, DEFAULT_STUDIO_SETTINGS);
                localStorage.setItem(scopedStudioKey, JSON.stringify(createStudioEnvelope(migrated)));
                return migrated;
            }
        } catch {
            // Fall through to legacy individual keys
        }

        // 3. Migrate legacy flat keys (scoped per standalone app when XIVIG_APP_ID is active)
        return normalizeStudioSettings({
            atmosphere: localStorage.getItem(getAppStorageKey('xivig-global-theme')),
            sidebarMode: localStorage.getItem(getAppStorageKey('xivig-sidebar-mode')),
            accentColor: localStorage.getItem(getAppStorageKey('xivig-accent-color')),
            accentName: localStorage.getItem(getAppStorageKey('xivig-accent-name')),
            radius: localStorage.getItem(getAppStorageKey('xivig-radius-preset')),
            surface: localStorage.getItem(getAppStorageKey('xivig-surface-contrast')),
            menuIcon: localStorage.getItem(getAppStorageKey('xivig-menu-icon')),
            typographyScale: localStorage.getItem(getAppStorageKey('xivig-typography-scale')),
        }, DEFAULT_STUDIO_SETTINGS);
    };

    let config = loadConfig();

    const syncChannel = typeof BroadcastChannel !== 'undefined'
        ? new BroadcastChannel(scopedSyncChannel)
        : null;

    const atmosphereTiles = document.querySelectorAll('.atelier-atmosphere-tile');
    const atmosphereLabel = document.getElementById('atelier-atmosphere-label');
    const headerThemeToggle = document.getElementById('header-theme-toggle');
    const presetButtons = document.querySelectorAll('[data-layout-preset]');
    const presetLabel = document.getElementById('studio-preset-label');
    const swatches = document.querySelectorAll('.atelier-swatch[data-accent]');
    const customAccentInput = document.getElementById('studio-custom-accent');
    const accentLabel = document.getElementById('atelier-accent-label');
    const fontCards = document.querySelectorAll('.studio-font-card');
    const fontLabel = document.getElementById('studio-font-label');
    const typeButtons = document.querySelectorAll('.atelier-type-btn');
    const sidebarRadios = document.querySelectorAll('input[name="sidebar-style-toggle"]');
    const sidebarLayoutRadios = document.querySelectorAll('input[name="studio-sidebar-layout"]');
    const sidebarPositionRadios = document.querySelectorAll('input[name="studio-sidebar-position"]');
    const densityRadios = document.querySelectorAll('input[name="studio-density-toggle"]');
    const headerRadios = document.querySelectorAll('input[name="studio-header-toggle"]');
    const headerPositionRadios = document.querySelectorAll('input[name="studio-header-position"]');
    const directionRadios = document.querySelectorAll('input[name="studio-direction-toggle"]');
    const radiusRadios = document.querySelectorAll('input[name="studio-radius-toggle"]');
    const shadowRadios = document.querySelectorAll('input[name="studio-shadow-toggle"]');
    const componentRadios = document.querySelectorAll('input[name="studio-component-toggle"]');
    const surfaceRadios = document.querySelectorAll('input[name="studio-surface-toggle"]');
    const iconRadios = document.querySelectorAll('input[name="menu-dropdown-icon"]');
    const sectionResetButtons = document.querySelectorAll('[data-reset-section]');

    const atmosphereNames = {
        light: 'Porcelain Couture',
        dark: 'Noir Velvet',
        auto: 'Horizon System',
    };

    const resolveEffectiveTheme = (mode) => {
        if (mode === 'auto') {
            return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }
        return mode;
    };

    const updateHeaderThemeIcon = (effectiveTheme) => {
        if (!headerThemeToggle) return;
        const darkIcon = headerThemeToggle.querySelector('.theme-icon-dark');
        const lightIcon = headerThemeToggle.querySelector('.theme-icon-light');
        if (effectiveTheme === 'dark') {
            darkIcon?.classList.add('d-none');
            lightIcon?.classList.remove('d-none');
        } else {
            darkIcon?.classList.remove('d-none');
            lightIcon?.classList.add('d-none');
        }
    };

    const persistConfig = (broadcast = true) => {
        const envelope = createStudioEnvelope(config);
        localStorage.setItem(scopedStudioKey, JSON.stringify(envelope));
        // Mirror keys for zero-FOUC bootstrap helpers (scoped per standalone app)
        localStorage.setItem(getAppStorageKey('xivig-global-theme'), config.atmosphere);
        localStorage.setItem(getAppStorageKey('xivig-sidebar-mode'), config.sidebarMode);
        localStorage.setItem(getAppStorageKey('xivig-accent-color'), config.accentColor);
        localStorage.setItem(getAppStorageKey('xivig-accent-name'), config.accentName);
        localStorage.setItem(getAppStorageKey('xivig-radius-preset'), config.radius);
        localStorage.setItem(getAppStorageKey('xivig-surface-contrast'), config.surface);
        localStorage.setItem(getAppStorageKey('xivig-menu-icon'), config.menuIcon);
        localStorage.setItem(getAppStorageKey('xivig-typography-scale'), config.typographyScale);
        if (broadcast && syncChannel) {
            try {
                syncChannel.postMessage(envelope);
            } catch {
                // Ignore cross-tab channel delivery issues
            }
        }
    };

    const applyConfig = (save = true, emitEvent = true, broadcast = true) => {
        config = normalizeStudioSettings(config, DEFAULT_STUDIO_SETTINGS);
        const effectiveTheme = resolveEffectiveTheme(config.atmosphere);
        const effectiveSidebar = config.sidebarMode === 'auto' ? effectiveTheme : config.sidebarMode;

        // 0. Layout Preset active UI
        presetButtons.forEach((btn) => {
            const isMatch = btn.getAttribute('data-layout-preset') === config.layoutPreset;
            btn.classList.toggle('active', isMatch);
            btn.setAttribute('aria-pressed', String(isMatch));
        });
        if (presetLabel) {
            presetLabel.textContent = LAYOUT_PRESETS[config.layoutPreset]?.label || 'Custom Studio';
        }

        // 1. Theme & Atmosphere
        html.setAttribute('data-bs-theme', effectiveTheme);
        updateHeaderThemeIcon(effectiveTheme);

        atmosphereTiles.forEach((tile) => {
            const isMatch = tile.getAttribute('data-atmosphere') === config.atmosphere;
            tile.classList.toggle('active', isMatch);
            tile.setAttribute('aria-pressed', String(isMatch));
        });
        if (atmosphereLabel) {
            atmosphereLabel.textContent = atmosphereNames[config.atmosphere] || 'Porcelain Couture';
        }

        // 2. Sidebar Surface, Width & Position
        body.setAttribute('data-sidebar', effectiveSidebar);
        html.setAttribute('data-sidebar', effectiveSidebar);
        const sidebarRadio = document.getElementById(`sidebar-${config.sidebarMode}-btn`);
        if (sidebarRadio) sidebarRadio.checked = true;

        html.setAttribute('data-sidebar-layout', config.sidebarLayout);
        if (window.innerWidth >= 1200) {
            body.classList.toggle('sidebar--collapsed', config.sidebarLayout === 'icon-only');
        }
        const sidebarLayoutRadio = document.getElementById(`sidebar-layout-${config.sidebarLayout}`);
        if (sidebarLayoutRadio) sidebarLayoutRadio.checked = true;

        html.setAttribute('data-sidebar-position', config.sidebarPosition);
        const sidebarPosRadio = document.getElementById(`sidebar-pos-${config.sidebarPosition}`);
        if (sidebarPosRadio) sidebarPosRadio.checked = true;

        // 3. Accent Hue (Swatches + Custom Picker)
        const safeColor = sanitizeHexColor(config.accentColor, '#4059E8');
        const rgb = hexToRgb(safeColor);
        html.style.setProperty('--xv-brand', safeColor);
        html.style.setProperty('--xv-brand-rgb', rgb);
        html.style.setProperty('--elite-primary', safeColor);
        html.style.setProperty('--elite-primary-rgb', rgb);
        html.style.setProperty('--xivig-primary', safeColor);
        html.style.setProperty('--primary-accent', safeColor);
        html.style.setProperty('--primary-hover', safeColor);
        html.style.setProperty('--bs-primary', safeColor);
        html.style.setProperty('--bs-primary-rgb', rgb);

        if (customAccentInput) {
            customAccentInput.value = safeColor;
        }

        swatches.forEach((swatch) => {
            const isMatch = swatch.getAttribute('data-accent')?.toLowerCase() === safeColor.toLowerCase();
            swatch.classList.toggle('active', isMatch);
            swatch.setAttribute('aria-pressed', String(isMatch));
            let checkIcon = swatch.querySelector('i');
            if (isMatch) {
                if (!checkIcon) {
                    checkIcon = document.createElement('i');
                    checkIcon.className = 'bi bi-check-lg';
                    checkIcon.setAttribute('aria-hidden', 'true');
                    swatch.appendChild(checkIcon);
                }
            } else if (checkIcon) {
                checkIcon.remove();
            }
        });
        if (accentLabel) accentLabel.textContent = config.accentName;

        // 4. Typography Family, Scale & Layout Density
        ensureStudioExtraFonts(config.fontFamily);
        html.setAttribute('data-font', config.fontFamily);
        fontCards.forEach((card) => {
            const isMatch = card.getAttribute('data-font-choice') === config.fontFamily;
            card.classList.toggle('active', isMatch);
            card.setAttribute('aria-pressed', String(isMatch));
        });
        if (fontLabel) {
            fontLabel.textContent = FONT_LABELS[config.fontFamily] || 'Inter';
        }

        html.setAttribute('data-density', config.density);
        const densityRadio = document.getElementById(`density-${config.density}-btn`);
        if (densityRadio) densityRadio.checked = true;

        // 5. Header Chrome, Header Position & RTL Direction
        html.setAttribute('data-header', config.headerStyle);
        const headerRadio = document.getElementById(`header-${config.headerStyle}-btn`);
        if (headerRadio) headerRadio.checked = true;

        html.setAttribute('data-header-position', config.headerPosition);
        const headerPosRadio = document.getElementById(`header-pos-${config.headerPosition}`);
        if (headerPosRadio) headerPosRadio.checked = true;

        html.setAttribute('dir', config.direction);
        const dirRadio = document.getElementById(`dir-${config.direction}-btn`);
        if (dirRadio) dirRadio.checked = true;

        // 6. Component Elevation: Radius, Card Shadow, Surface Contrast & Style
        html.setAttribute('data-radius', config.radius);
        html.setAttribute('data-card-shadow', config.cardShadow);
        html.setAttribute('data-surface', config.surface);
        html.setAttribute('data-component-style', config.componentStyle);
        const radBtn = document.getElementById(`radius-${config.radius}-btn`);
        if (radBtn) radBtn.checked = true;
        const shadowBtn = document.getElementById(`shadow-${config.cardShadow}-btn`);
        if (shadowBtn) shadowBtn.checked = true;
        const surfBtn = document.getElementById(`surface-${config.surface}-btn`);
        if (surfBtn) surfBtn.checked = true;
        const compBtn = document.getElementById(`component-${config.componentStyle}-btn`);
        if (compBtn) compBtn.checked = true;

        // 7. Menu Dropdown Icons
        body.setAttribute('data-menu-icon', config.menuIcon);
        html.setAttribute('data-menu-icon', config.menuIcon);
        document.querySelectorAll('.sidebar__item--has-dropdown, .sidebar__sub-item--has-dropdown').forEach((item) => {
            item.classList.remove('icon-style-1', 'icon-style-2', 'icon-style-3');
            if (config.menuIcon === 'menu-icon-1') item.classList.add('icon-style-1');
            if (config.menuIcon === 'menu-icon-2') item.classList.add('icon-style-2');
            if (config.menuIcon === 'menu-icon-3') item.classList.add('icon-style-3');
        });
        const iconRadio = document.getElementById(config.menuIcon);
        if (iconRadio) iconRadio.checked = true;

        // 8. Typography Scale & Live Workspace Preview Stage
        typeButtons.forEach((btn) => {
            const isMatch = btn.getAttribute('data-scale') === String(config.typographyScale);
            btn.classList.toggle('active', isMatch);
            btn.setAttribute('aria-pressed', String(isMatch));
        });
        html.style.fontSize = config.typographyScale === '100' ? '' : `${config.typographyScale}%`;

        const previewSummary = document.getElementById('studio-preview-summary');
        const previewMeta = document.getElementById('studio-preview-meta');
        const previewSidebar = document.getElementById('studio-preview-sidebar');
        const previewHeader = document.getElementById('studio-preview-header');
        const previewContent = document.getElementById('studio-preview-content');

        const cap = (str) => (str ? str.charAt(0).toUpperCase() + str.slice(1) : '');
        if (previewSummary) {
            previewSummary.textContent = `${effectiveTheme === 'dark' ? 'Dark' : 'Light'} • ${FONT_LABELS[config.fontFamily] || 'Inter'} • ${config.direction.toUpperCase()}`;
        }
        if (previewMeta) {
            previewMeta.textContent = `${cap(config.density)} • ${cap(config.cardShadow)} Shadow`;
        }
        if (previewSidebar) {
            previewSidebar.setAttribute('data-preview-rail', String(config.sidebarLayout === 'icon-only'));
            previewSidebar.setAttribute('data-preview-wide', String(config.sidebarLayout === 'expanded'));
        }
        if (previewHeader) {
            previewHeader.setAttribute('data-preview-compact', String(config.headerStyle === 'compact'));
        }
        if (previewContent) {
            previewContent.setAttribute('data-preview-density', config.density);
        }

        if (save) persistConfig(broadcast);
        if (emitEvent) {
            announce(`Appearance updated: ${effectiveTheme} theme, ${FONT_LABELS[config.fontFamily] || 'Inter'} font.`);
            window.dispatchEvent(new CustomEvent('xivig:theme-change', { detail: { ...config, effectiveTheme, effectiveSidebar } }));
        }
    };

    const updateField = (patch) => {
        config = normalizeStudioSettings({ ...config, ...patch, layoutPreset: 'custom' }, config);
        applyConfig(true, true, true);
    };

    // --- Event Bindings ---
    presetButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-layout-preset');
            const preset = LAYOUT_PRESETS[key];
            if (!preset) return;
            config = normalizeStudioSettings({
                ...DEFAULT_STUDIO_SETTINGS,
                ...preset.settings,
                layoutPreset: key,
            });
            applyConfig(true, true, true);
        });
    });

    sectionResetButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const section = btn.getAttribute('data-reset-section');
            config = resetStudioSection(config, section);
            applyConfig(true, true, true);
        });
    });

    atmosphereTiles.forEach((tile) => {
        const activate = () => {
            updateField({ atmosphere: tile.getAttribute('data-atmosphere') || 'light' });
        };
        tile.addEventListener('click', activate);
        tile.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                activate();
            }
        });
    });

    headerThemeToggle?.addEventListener('click', () => {
        const currentEffective = resolveEffectiveTheme(config.atmosphere);
        updateField({ atmosphere: currentEffective === 'dark' ? 'light' : 'dark' });
    });

    if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
            if (config.atmosphere === 'auto') {
                applyConfig(false, true, false);
            }
        });
    }

    sidebarRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) updateField({ sidebarMode: e.target.value });
        });
    });

    sidebarLayoutRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) updateField({ sidebarLayout: e.target.value });
        });
    });

    sidebarPositionRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) updateField({ sidebarPosition: e.target.value });
        });
    });

    densityRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) updateField({ density: e.target.value });
        });
    });

    headerRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) updateField({ headerStyle: e.target.value });
        });
    });

    headerPositionRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) updateField({ headerPosition: e.target.value });
        });
    });

    directionRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) updateField({ direction: e.target.value });
        });
    });

    swatches.forEach((swatch) => {
        swatch.addEventListener('click', () => {
            const color = swatch.getAttribute('data-accent');
            const name = swatch.getAttribute('data-name');
            if (color && name) {
                updateField({ accentColor: color, accentName: name });
            }
        });
    });

    customAccentInput?.addEventListener('input', (e) => {
        const hex = sanitizeHexColor(e.target.value, config.accentColor);
        updateField({ accentColor: hex, accentName: `Custom (${hex.toUpperCase()})` });
    });

    fontCards.forEach((card) => {
        card.addEventListener('click', () => {
            const fontChoice = card.getAttribute('data-font-choice');
            if (ENUMS.fontFamily.includes(fontChoice)) {
                updateField({ fontFamily: fontChoice });
            }
        });
    });

    radiusRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) updateField({ radius: e.target.value });
        });
    });

    shadowRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) updateField({ cardShadow: e.target.value });
        });
    });

    componentRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) updateField({ componentStyle: e.target.value });
        });
    });

    surfaceRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) updateField({ surface: e.target.value });
        });
    });

    iconRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) updateField({ menuIcon: e.target.value });
        });
    });

    typeButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            updateField({ typographyScale: btn.getAttribute('data-scale') || '100' });
        });
    });

    // Versioned Theme Profile Export (Schema v3)
    document.getElementById('studio-export-theme')?.addEventListener('click', () => {
        const envelope = createStudioEnvelope(config);
        const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'xivig-studio-profile-v3.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    // Strictly Validated Theme Profile Import (rejects unsupported properties & unsafe strings)
    const importTrigger = document.getElementById('studio-import-trigger');
    const importInput = document.getElementById('studio-import-input');
    importTrigger?.addEventListener('click', () => importInput?.click());
    importInput?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file || file.size > MAX_IMPORT_BYTES) {
            if (file && window.NotificationService) {
                window.NotificationService.error('Invalid Theme Profile', 'Profile exceeds 16 KB limit.');
            }
            e.target.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onload = (re) => {
            const rawText = String(re.target?.result || '');
            const validation = validateImportedStudioConfig(rawText);
            if (!validation.valid) {
                if (window.NotificationService) {
                    window.NotificationService.error(
                        'Invalid Theme Profile',
                        validation.errors.slice(0, 2).join(' ')
                    );
                }
                window.dispatchEvent(new CustomEvent('xivig:studio-import-error', { detail: validation.errors }));
                e.target.value = '';
                return;
            }
            config = validation.config.settings;
            applyConfig(true, true, true);
            if (window.NotificationService) {
                window.NotificationService.success('Theme Applied', 'Validated schema v3 profile imported.');
            }
            e.target.value = '';
        };
        reader.readAsText(file);
    });

    // Reset All Preferences
    document.getElementById('reset-settings')?.addEventListener('click', () => {
        config = { ...DEFAULT_STUDIO_SETTINGS };
        localStorage.removeItem(scopedLegacyStudioKey);
        localStorage.removeItem(getAppStorageKey('xivig-sidebar-style'));
        applyConfig(true, true, true);
    });

    // Cross-Tab Preference Synchronization (storage event + BroadcastChannel)
    const handleExternalSync = (rawPayload) => {
        const validation = validateImportedStudioConfig(rawPayload);
        if (!validation.valid) return;
        config = validation.config.settings;
        applyConfig(false, true, false);
    };

    window.addEventListener('storage', (event) => {
        if (event.key === scopedStudioKey && event.newValue) {
            handleExternalSync(event.newValue);
        }
    });

    syncChannel?.addEventListener('message', (event) => {
        if (event.data) {
            handleExternalSync(event.data);
        }
    });

    // Initial synchronous application without broadcasting redundant startup events
    applyConfig(true, false, false);
}
