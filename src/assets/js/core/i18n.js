import { getAppStorageKey } from './navigation-state.js';
import { announce } from './accessibility.js';

const LOCALE_STORAGE_KEY = 'xivig_locale_v1';

export const XIVIG_LOCALES = [
    { code: 'en', label: 'English (EN)', native: 'English', dir: 'ltr' },
    { code: 'es', label: 'Español (ES)', native: 'Español', dir: 'ltr' },
    { code: 'fr', label: 'Français (FR)', native: 'Français', dir: 'ltr' },
    { code: 'ar', label: 'العربية (AR • RTL)', native: 'العربية', dir: 'rtl' },
];

export const XIVIG_DICTIONARIES = {
    en: {
        'nav.dashboard': 'Dashboard',
        'nav.analytics': 'Analytics',
        'nav.forms': 'Forms',
        'nav.tables': 'Tables',
        'nav.ui': 'UI Elements',
        'nav.searchPlaceholder': 'Search workspace... (Ctrl+K)',
        'studio.title': 'Xivig Studio',
        'studio.language': 'Language & Localization',
        'playground.title': 'Component Playground',
        'playground.subtitle': 'Explore all 25 XIVIG design system components, tweak props live, and copy production HTML/JS snippets.',
        'playground.copyCode': 'Copy Snippet',
        'playground.resetProps': 'Reset Props',
        'formBuilder.title': 'Configurable Form Builder',
        'reportBuilder.title': 'Custom Report Builder',
    },
    es: {
        'nav.dashboard': 'Panel',
        'nav.analytics': 'Analítica',
        'nav.forms': 'Formularios',
        'nav.tables': 'Tablas',
        'nav.ui': 'Componentes UI',
        'nav.searchPlaceholder': 'Buscar en el espacio... (Ctrl+K)',
        'studio.title': 'Estudio Xivig',
        'studio.language': 'Idioma y Localización',
        'playground.title': 'Laboratorio de Componentes',
        'playground.subtitle': 'Explora los 25 componentes XIVIG, ajusta propiedades en vivo y copia código HTML/JS listo para producción.',
        'playground.copyCode': 'Copiar Código',
        'playground.resetProps': 'Restablecer Props',
        'formBuilder.title': 'Constructor de Formularios',
        'reportBuilder.title': 'Constructor de Reportes',
    },
    fr: {
        'nav.dashboard': 'Tableau de bord',
        'nav.analytics': 'Analytique',
        'nav.forms': 'Formulaires',
        'nav.tables': 'Tableaux',
        'nav.ui': 'Éléments UI',
        'nav.searchPlaceholder': 'Rechercher... (Ctrl+K)',
        'studio.title': 'Studio Xivig',
        'studio.language': 'Langue et Localisation',
        'playground.title': 'Terrain de Composants',
        'playground.subtitle': 'Explorez les 25 composants XIVIG, modifiez les propriétés en direct et copiez les extraits HTML/JS.',
        'playground.copyCode': 'Copier le code',
        'playground.resetProps': 'Réinitialiser',
        'formBuilder.title': 'Générateur de Formulaires',
        'reportBuilder.title': 'Générateur de Rapports',
    },
    ar: {
        'nav.dashboard': 'لوحة التحكم',
        'nav.analytics': 'التحليلات',
        'nav.forms': 'النماذج',
        'nav.tables': 'الجداول',
        'nav.ui': 'عناصر الواجهة',
        'nav.searchPlaceholder': 'البحث في مساحة العمل... (Ctrl+K)',
        'studio.title': 'استوديو زيفج',
        'studio.language': 'اللغة والتوطين',
        'playground.title': 'مختبر المكونات التفاعلي',
        'playground.subtitle': 'استكشف جميع مكونات XIVIG الـ 25، وعدّل الخصائص مباشرة، وانسخ شيفرة HTML و JS الجاهزة.',
        'playground.copyCode': 'نسخ الكود',
        'playground.resetProps': 'إعادة ضبط الخصائص',
        'formBuilder.title': 'منشئ النماذج القابل للتخصيص',
        'reportBuilder.title': 'منشئ التقارير المخصصة',
    },
};

export function normalizeLocale(code) {
    const clean = String(code || 'en').trim().toLowerCase().slice(0, 2);
    return XIVIG_LOCALES.some((l) => l.code === clean) ? clean : 'en';
}

export function getLocale() {
    if (typeof localStorage === 'undefined') return 'en';
    const stored = localStorage.getItem(getAppStorageKey(LOCALE_STORAGE_KEY));
    return normalizeLocale(stored || document.documentElement?.lang || 'en');
}

export function t(key, fallback = '') {
    const locale = getLocale();
    const dict = XIVIG_DICTIONARIES[locale] || XIVIG_DICTIONARIES.en;
    return dict[key] || XIVIG_DICTIONARIES.en[key] || fallback || key;
}

export function applyTranslations(root = document) {
    if (!root) return;
    const locale = getLocale();
    const dict = XIVIG_DICTIONARIES[locale] || XIVIG_DICTIONARIES.en;

    root.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        if (!key) return;
        const translated = dict[key] || XIVIG_DICTIONARIES.en[key];
        if (!translated) return;
        if (el.hasAttribute('data-i18n-placeholder')) {
            el.setAttribute('placeholder', translated);
        } else {
            el.textContent = translated;
        }
    });

    document.querySelectorAll('#studio-locale-select, #admin-locale-select').forEach((sel) => {
        if (sel.value !== locale) sel.value = locale;
    });
}

export function setLocale(code, { syncDirection = true } = {}) {
    const next = normalizeLocale(code);
    const meta = XIVIG_LOCALES.find((l) => l.code === next) || XIVIG_LOCALES[0];
    if (typeof localStorage !== 'undefined') {
        localStorage.setItem(getAppStorageKey(LOCALE_STORAGE_KEY), next);
    }
    if (typeof document !== 'undefined') {
        document.documentElement.lang = next;
        if (syncDirection) {
            const targetDir = meta.dir === 'rtl' ? 'rtl' : 'ltr';
            document.documentElement.dir = targetDir;
            const rtlRadio = document.getElementById(targetDir === 'rtl' ? 'dir-rtl-btn' : 'dir-ltr-btn');
            if (rtlRadio && !rtlRadio.checked) {
                rtlRadio.checked = true;
                rtlRadio.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }
        applyTranslations(document);
        window.dispatchEvent(new CustomEvent('xivig:locale-changed', { detail: { locale: next, dir: meta.dir } }));
        announce(`Language switched to ${meta.label}`);
    }
    return next;
}

export function initI18n() {
    if (typeof document === 'undefined') return;
    const active = getLocale();
    const meta = XIVIG_LOCALES.find((l) => l.code === active);
    document.documentElement.lang = active;
    if (meta?.dir === 'rtl') {
        document.documentElement.dir = 'rtl';
    }
    applyTranslations(document);

    document.querySelectorAll('#studio-locale-select, #admin-locale-select').forEach((sel) => {
        if (sel.dataset.i18nBound) return;
        sel.dataset.i18nBound = '1';
        sel.value = active;
        sel.addEventListener('change', (e) => {
            setLocale(e.target.value, { syncDirection: true });
        });
    });
}

export const XivigI18n = {
    locales: XIVIG_LOCALES,
    getLocale,
    setLocale,
    t,
    applyTranslations,
    initI18n,
};

if (typeof window !== 'undefined') {
    window.XivigI18n = XivigI18n;
}

export default XivigI18n;
