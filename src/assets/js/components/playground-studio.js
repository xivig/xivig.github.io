import { escapeHtml } from '../core/security.js';

export const DEFAULT_CSS_VARS = Object.freeze({
    '--bs-primary': '#4059e8',
    '--xv-radius-md': '10px',
    '--xv-bg-surface': '#ffffff',
    '--xv-border-color': '#cbd5e1',
    '--bs-body-font-size': '14px',
});

export const COMPONENT_PROPERTY_SCHEMA = Object.freeze([
    { name: 'variant', type: 'enum', defaultValue: 'primary', description: 'Semantic visual intent (primary, secondary, success, warning, danger, info, outline-primary, ghost).' },
    { name: 'size', type: 'enum', defaultValue: 'md', description: 'Density scale token controlling padding and typography height (sm, md, lg).' },
    { name: 'state', type: 'enum', defaultValue: 'default', description: 'Interactive override state (default, active, disabled, loading, error).' },
    { name: 'borderRadius', type: 'token', defaultValue: '10px', description: 'Corner radius token synced with Design System scales (6px, 10px, 14px, 999px).' },
    { name: 'label', type: 'string', defaultValue: 'Deploy Release', description: 'Primary display text, heading, or control caption (HTML-escaped before render).' },
    { name: 'showIcon', type: 'boolean', defaultValue: 'true', description: 'Shows a decorative Bootstrap Icon (marked aria-hidden="true") alongside the label.' },
    { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Attaches live demo event listeners, tooltips, modals, or live-region feedback.' },
]);

const COMPONENT_CHANGELOG = Object.freeze({
    default: [
        { version: 'v1.2.0', date: '2026-12-17', notes: 'Shipped full-stack Laravel 13 Blog CMS (laravel-blog-cms/), single-shell bento card layout, 3-tier solid footer, animated centered mobile drawer, and interactive contributor/section cards.' },
        { version: 'v1.1.4', date: '2026-12-15', notes: 'Upgraded glassmorphic hero-metrics dock across Home, Showcase, Blog & Academy, tightened vertical section spacing, full-width compact CTA banner, and solid brand-token footer submit CTA.' },
        { version: 'v1.1.3', date: '2026-12-14', notes: 'Playwright functional audit fixes, RBAC quick-link filtering, mobile sidebar Porcelain opacity, starter templates, REST data adapter, and clean-checkout CI hardening.' },
        { version: 'v1.1.2', date: '2026-12-14', notes: 'Unified multi-page home/ brand site, Course Admin & Instructor CRUD, Full Projects Dashboard, and rounded hover/selected UI grammar.' },
        { version: 'v1.1.1', date: '2026-12-12', notes: 'Verified all 25 interactive components in E2E, hardened Extension permission boundaries, PWA cache recovery, and RTL accessibility.' },
        { version: 'v1.1.0', date: '2026-12-12', notes: 'Hardened reproducible build determinism, full 134-page WCAG 2.2 AA E2E verification, and cross-component regression parity.' },
        { version: 'v1.0.2', date: '2026-12-12', notes: 'Aligned Indigo/Slate tokens, 4px spacing rhythm, WCAG 2.2 AA focus rings, and RTL compatibility.' },
        { version: 'v1.0.1', date: '2026-12-11', notes: 'Removed preloader blockages, enabled dual-mode offline classic bundle execution, and refined dark surface borders.' },
        { version: 'v1.0.0', date: '2026-12-09', notes: 'Initial Bootstrap 5.3 + Sass 7-1 component implementation.' },
    ],
    1: [
        { version: 'v1.0.2', date: '2026-12-12', notes: 'Added .btn-ghost variant, high-contrast outline focus ring, and loading spinner aria-hidden parity.' },
        { version: 'v1.0.1', date: '2026-12-11', notes: 'Unified rounded-pill spacing and sm/md/lg touch targets.' },
    ],
    8: [
        { version: 'v1.0.2', date: '2026-12-12', notes: 'Added XivigUI.toast() stacked container with role="alert"/role="status" live announcements.' },
    ],
    17: [
        { version: 'v1.0.2', date: '2026-12-12', notes: 'Added XIVIG Elite Pagination (mountPagination) with ellipsis windowing and pill/soft/grouped variants.' },
    ],
});

export function getComponentVersionHistory(specId) {
    const specific = COMPONENT_CHANGELOG[specId] || [];
    const base = COMPONENT_CHANGELOG.default;
    const seen = new Set(specific.map((item) => item.version));
    return [...specific, ...base.filter((item) => !seen.has(item.version))];
}

export function buildCssExportSnippet(spec, props, cssVars = DEFAULT_CSS_VARS) {
    const merged = { ...DEFAULT_CSS_VARS, ...(cssVars || {}) };
    const safeName = (spec?.name || 'component').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return `/* XIVIG Design Tokens — ${spec?.name || 'Component'} (.xv-${safeName}) */
:root,
.xv-playground-scope {
  --bs-primary: ${merged['--bs-primary']};
  --xv-radius-md: ${props?.radius || merged['--xv-radius-md']};
  --xv-bg-surface: ${merged['--xv-bg-surface']};
  --xv-border-color: ${merged['--xv-border-color']};
  --bs-body-font-size: ${merged['--bs-body-font-size']};
}

.xv-${safeName} {
  border-radius: var(--xv-radius-md);
  background-color: var(--xv-bg-surface);
  border-color: var(--xv-border-color);
  font-size: var(--bs-body-font-size);
}

.xv-${safeName}:focus-visible {
  outline: 2px solid var(--bs-primary);
  outline-offset: 2px;
}`;
}

export function buildFrameworkExample(spec, props, framework = 'vanilla') {
    const label = escapeHtml(props?.label || 'Deploy Release');
    const variant = props?.variant || 'primary';
    const size = props?.size || 'md';
    const radius = props?.radius || '10px';
    const slug = (spec?.name || 'component').toLowerCase().replace(/[^a-z0-9]+/g, '-');

    if (framework === 'blade') {
        return `{{-- Laravel Blade Component (${spec?.name || 'UI Component'}) --}}
@props([
    'variant' => '${variant}',
    'size' => '${size}',
    'label' => '${props?.label || 'Deploy Release'}',
])

<x-xivig::${slug}
    :variant="$variant"
    :size="$size"
    style="border-radius: ${radius};"
>
    {{ $label }}
</x-xivig::${slug}>`;
    }

    if (framework === 'handlebars') {
        return `{{!-- Handlebars Partial Integration (${spec?.page || 'component.html'}) --}}
{{#> xv-${slug}
  variant="${variant}"
  size="${size}"
  radius="${radius}"
  label="${label}"
}}
  ${props?.showIcon ? '<i class="bi bi-lightning-charge me-1" aria-hidden="true"></i>' : ''}${label}
{{/xv-${slug}}}`;
    }

    return `// Vanilla ES2022 + Bootstrap 5.3 Initialization
import { announce } from './core/accessibility.js';
import { XivigUI } from './components/ui-kit.js';

export function mount${slug.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase())}(targetEl) {
  if (!targetEl) return;
  targetEl.style.setProperty('--xv-radius-md', '${radius}');
  announce('Mounted ${spec?.name || 'component'} (${variant}) cleanly.');
  return XivigUI;
}`;
}

function parseRgbColor(colorStr) {
    const m = String(colorStr || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (!m) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function relativeLuminance([r, g, b]) {
    const norm = [r, g, b].map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * norm[0] + 0.7152 * norm[1] + 0.0722 * norm[2];
}

export function computeContrastRatio(fgRgb, bgRgb) {
    if (!fgRgb || !bgRgb) return null;
    const l1 = relativeLuminance(fgRgb);
    const l2 = relativeLuminance(bgRgb);
    const bright = Math.max(l1, l2);
    const dark = Math.min(l1, l2);
    return Number(((bright + 0.05) / (dark + 0.05)).toFixed(2));
}

export function auditStageAccessibility(previewRoot, stageCanvas) {
    if (!previewRoot) return { score: '0/0', passed: 0, total: 0, checks: [] };

    const checks = [];
    const focusables = previewRoot.querySelectorAll(
        'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]'
    );
    const buttons = [...previewRoot.querySelectorAll('button')];
    const imgs = [...previewRoot.querySelectorAll('img')];
    const inputs = [...previewRoot.querySelectorAll('input, select, textarea')];

    // 1. Focusability & semantic controls
    const divClickHandlers = previewRoot.querySelectorAll('div[onclick], span[onclick]').length;
    checks.push({
        rule: 'Native Interactive Controls',
        status: divClickHandlers === 0 ? 'pass' : 'warn',
        detail: divClickHandlers === 0
            ? `Clean semantic markup (${focusables.length} keyboard-focusable node${focusables.length === 1 ? '' : 's'}).`
            : `${divClickHandlers} non-semantic clickable elements detected.`,
    });

    // 2. Accessible names on buttons & links
    const unnamedButtons = buttons.filter((b) => {
        const text = (b.textContent || '').trim();
        const aria = (b.getAttribute('aria-label') || b.getAttribute('aria-labelledby') || b.getAttribute('title') || '').trim();
        return !text && !aria;
    });
    checks.push({
        rule: 'Accessible Button Labels',
        status: unnamedButtons.length === 0 ? 'pass' : 'warn',
        detail: unnamedButtons.length === 0
            ? `All ${buttons.length} button control(s) have visible text or ARIA labels.`
            : `${unnamedButtons.length} button(s) missing accessible name.`,
    });

    // 3. Form inputs label association
    const unlabelledInputs = inputs.filter((inp) => {
        if (inp.type === 'file' && inp.closest('label')) return false;
        const id = inp.id;
        const hasFor = id && previewRoot.querySelector(`label[for="${CSS.escape ? CSS.escape(id) : id}"]`);
        const aria = inp.getAttribute('aria-label') || inp.getAttribute('aria-labelledby');
        return !hasFor && !aria;
    });
    checks.push({
        rule: 'Form Label Association',
        status: unlabelledInputs.length === 0 ? 'pass' : 'warn',
        detail: inputs.length === 0
            ? 'No form inputs in current stage.'
            : unlabelledInputs.length === 0
                ? `All ${inputs.length} input(s) bound via <label for> or ARIA.`
                : `${unlabelledInputs.length} input(s) lack explicit labels.`,
    });

    // 4. Image alt attributes & decorative icons
    const missingAlt = imgs.filter((img) => !img.hasAttribute('alt'));
    const iconsWithoutAria = [...previewRoot.querySelectorAll('i.bi')].filter((i) => !i.getAttribute('aria-hidden') && !i.getAttribute('aria-label')).length;
    checks.push({
        rule: 'Media Alt & Icon Semantics',
        status: missingAlt.length === 0 ? 'pass' : 'warn',
        detail: missingAlt.length === 0
            ? `${imgs.length} image(s) verified with alt; ${iconsWithoutAria === 0 ? 'decorative icons use aria-hidden' : `${iconsWithoutAria} icon(s) could add aria-hidden="true"`}.`
            : `${missingAlt.length} <img> missing alt attribute.`,
    });

    // 5. Contrast probe (best-effort computed styles)
    let contrastDetail = 'Computed contrast active.';
    let contrastStatus = 'pass';
    if (typeof window !== 'undefined' && typeof getComputedStyle === 'function') {
        const probeEl = previewRoot.querySelector('button:not(:disabled), input, strong, p, td, span') || previewRoot;
        const fg = parseRgbColor(getComputedStyle(probeEl).color);
        let bg = parseRgbColor(getComputedStyle(probeEl).backgroundColor);
        const rawBg = getComputedStyle(probeEl).backgroundColor;
        if (!bg || rawBg === 'rgba(0, 0, 0, 0)' || rawBg === 'transparent') {
            bg = parseRgbColor(stageCanvas ? getComputedStyle(stageCanvas).backgroundColor : 'rgb(248, 250, 252)');
        }
        const ratio = computeContrastRatio(fg, bg);
        if (ratio !== null) {
            contrastStatus = ratio >= 3.0 ? 'pass' : 'warn';
            contrastDetail = `Sample computed ratio ${ratio}:1 (${contrastStatus === 'pass' ? 'meets threshold' : 'check background surface'}).`;
        }
    }
    checks.push({ rule: 'Luminance Contrast Probe', status: contrastStatus, detail: contrastDetail });

    const passed = checks.filter((c) => c.status === 'pass').length;
    return {
        score: `${passed}/${checks.length} Passed`,
        passed,
        total: checks.length,
        checks,
    };
}

export function buildSnapshotFingerprint(spec, previewRoot, responsiveWidth, surfaceMode) {
    const rect = previewRoot?.getBoundingClientRect ? previewRoot.getBoundingClientRect() : { width: 0, height: 0 };
    const htmlLen = (previewRoot?.innerHTML || '').length;
    const nodeCount = previewRoot ? previewRoot.querySelectorAll('*').length : 0;
    return {
        specId: spec?.id || 1,
        name: spec?.name || 'Component',
        surface: surfaceMode || 'light',
        viewport: responsiveWidth || '100%',
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        nodeCount,
        htmlLen,
        timestamp: new Date().toISOString().slice(11, 19),
    };
}
