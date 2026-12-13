import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Release Accessibility: WCAG 2.2 AA runtime, semantic shell headings, touch targets, focus-not-obscured & reduced motion', () => {
    const a11yJs = fs.readFileSync(path.resolve('src/assets/js/core/accessibility.js'), 'utf8');
    const resetScss = fs.readFileSync(path.resolve('src/assets/scss/base/_reset.scss'), 'utf8');
    const sidebarHtml = fs.readFileSync(path.resolve('src/partials/sidebar.html'), 'utf8');
    const headerHtml = fs.readFileSync(path.resolve('src/partials/header.html'), 'utf8');
    const rightSidebarHtml = fs.readFileSync(path.resolve('src/partials/right-sidebar.html'), 'utf8');

    assert.match(a11yJs, /xv-a11y-announcer/);
    assert.match(a11yJs, /aria-live/);
    assert.match(a11yJs, /aria-describedby/);
    assert.match(a11yJs, /aria-invalid/);
    assert.match(a11yJs, /hidden\.bs\.modal/);
    assert.match(a11yJs, /enhanceAccessibleCharts/);

    assert.match(resetScss, /scroll-padding-top:\s*84px/);
    assert.match(resetScss, /min-width:\s*24px/);
    assert.match(resetScss, /min-width:\s*44px/);
    assert.match(resetScss, /prefers-reduced-motion:\s*reduce/);

    // Shell partials must not violate document heading hierarchy before main <h1>
    assert.ok(!/<h[2-6]\b[^>]*sidebar__title/i.test(sidebarHtml), 'Sidebar brand title should not emit a heading before main h1');
    assert.ok(!/<h6\b[^>]*dropdown-header/i.test(headerHtml), 'Header dropdown dividers should not use h6');
    assert.match(rightSidebarHtml, /<h2\b[^>]*id="xivigStudioLabel"/i, 'Xivig Studio drawer heading should use h2');
});

test('Release Performance: tree-shaken ECharts, lazy IntersectionObserver charts, optimized fonts, WebP/AVIF & zero unused deps', () => {
    const echartJs = fs.readFileSync(path.resolve('src/assets/js/charts/echart.js'), 'utf8');
    const lazyChartJs = fs.readFileSync(path.resolve('src/assets/js/charts/lazy-chart.js'), 'utf8');
    const headHtml = fs.readFileSync(path.resolve('src/partials/head.html'), 'utf8');
    const settingsJs = fs.readFileSync(path.resolve('src/assets/js/core/settings.js'), 'utf8');
    const optImgJs = fs.readFileSync(path.resolve('src/tasks/build/optimize-images.js'), 'utf8');
    const viteCfg = fs.readFileSync(path.resolve('vite.config.js'), 'utf8');
    const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));

    // ECharts tree-shaken core import (no full wildcard import)
    assert.match(echartJs, /echarts\/core/);
    assert.ok(!/from\s+['"]echarts['"]/.test(echartJs), 'echart.js must use tree-shaken echarts/core instead of full echarts bundle');

    // Viewport-gated chart mounting
    assert.match(lazyChartJs, /IntersectionObserver/);

    // Critical Google Font payload trimmed to Inter + JetBrains Mono; extra studio fonts deferred on demand
    assert.ok(!headHtml.includes('Plus+Jakarta+Sans'), 'head.html must defer non-default Studio fonts');
    assert.match(settingsJs, /ensureStudioExtraFonts/);

    // Sharp WebP + AVIF optimization and optional hidden source maps
    assert.match(optImgJs, /\.avif\(/);
    assert.match(optImgJs, /\.webp\(/);
    assert.match(viteCfg, /sourcemap:/);

    // Every runtime dependency in package.json must be referenced inside src/
    const srcCorpus = [];
    function collectSrc(dir) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) collectSrc(full);
            else if (/\.(js|scss|html)$/i.test(entry.name)) {
                srcCorpus.push(fs.readFileSync(full, 'utf8'));
            }
        }
    }
    collectSrc(path.resolve('src'));
    const joined = srcCorpus.join('\n');

    for (const dep of Object.keys(pkg.dependencies || {})) {
        assert.ok(joined.includes(dep), `Unused runtime dependency detected in package.json: ${dep}`);
    }
});

test('Competitive Capabilities: PWA, i18n, Extensions Registry, Component Playground, Form Builder & Report Builder', () => {
    const manifest = JSON.parse(fs.readFileSync(path.resolve('src/public/manifest.webmanifest'), 'utf8'));
    const swJs = fs.readFileSync(path.resolve('src/public/sw.js'), 'utf8');
    const i18nJs = fs.readFileSync(path.resolve('src/assets/js/core/i18n.js'), 'utf8');
    const extJs = fs.readFileSync(path.resolve('src/assets/js/core/extensions.js'), 'utf8');
    const playgroundHtml = fs.readFileSync(path.resolve('src/pages/ui-elements/component-playground.html'), 'utf8');
    const formBuilderHtml = fs.readFileSync(path.resolve('src/pages/forms/form-builder.html'), 'utf8');
    const reportBuilderHtml = fs.readFileSync(path.resolve('src/pages/analytics/report-builder.html'), 'utf8');
    const sidebarHtml = fs.readFileSync(path.resolve('src/partials/sidebar.html'), 'utf8');

    assert.equal(manifest.display, 'standalone');
    assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
    assert.match(swJs, /self\.addEventListener\(['"]fetch['"]/);

    assert.match(i18nJs, /setLocale/);
    assert.match(i18nJs, /ar/);
    assert.match(extJs, /class ExtensionRegistry/);
    assert.match(extJs, /runHook/);

    assert.match(playgroundHtml, /id="componentPlaygroundRoot"/);
    assert.match(formBuilderHtml, /id="formBuilderRoot"/);
    assert.match(reportBuilderHtml, /id="reportBuilderRoot"/);

    assert.match(sidebarHtml, /component-playground\.html/);
    assert.match(sidebarHtml, /form-builder\.html/);
    assert.match(sidebarHtml, /report-builder\.html/);

    // Component Playground Storybook Studio capabilities (schema, CSS vars, a11y, keyboard, responsive, frameworks, reset, snapshot)
    for (const marker of [
        'id="pgSchemaTable"',
        'id="pgCssVarsPanel"',
        'id="pgA11yResultsList"',
        'id="pgKeyboardLog"',
        'id="pgViewportGroup"',
        'data-pg-code-tab="css"',
        'id="pgFrameworkPills"',
        'id="pgVersionHistoryList"',
        'id="pgResetAllBtn"',
        'id="pgCaptureBaselineBtn"',
    ]) {
        assert.ok(playgroundHtml.includes(marker), `Component Playground missing expected studio control: ${marker}`);
    }
});

test('Component Playground Studio helpers: schema, CSS export, framework snippets & contrast probe', async () => {
    const studio = await import('../../assets/js/components/playground-studio.js');
    assert.ok(Array.isArray(studio.COMPONENT_PROPERTY_SCHEMA) && studio.COMPONENT_PROPERTY_SCHEMA.length >= 7);

    const sampleSpec = { id: 1, name: 'Button system', page: 'ui-buttons.html' };
    const sampleProps = { variant: 'primary', size: 'md', state: 'default', radius: '10px', label: 'Save', showIcon: true };

    const cssOut = studio.buildCssExportSnippet(sampleSpec, sampleProps);
    assert.match(cssOut, /--bs-primary:\s*#4059e8/);
    assert.match(cssOut, /\.xv-button-system/);

    assert.match(studio.buildFrameworkExample(sampleSpec, sampleProps, 'blade'), /<x-xivig::button-system/);
    assert.match(studio.buildFrameworkExample(sampleSpec, sampleProps, 'handlebars'), /\{\{#> xv-button-system/);
    assert.match(studio.buildFrameworkExample(sampleSpec, sampleProps, 'vanilla'), /XivigUI/);

    assert.ok(studio.getComponentVersionHistory(1).some((v) => v.version === 'v1.1.2'));
    assert.equal(studio.computeContrastRatio([0, 0, 0], [255, 255, 255]), 21);
});
