import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
    STANDALONE_DASHBOARDS,
    formatStandaloneReadmeSection,
    generateStandaloneDashboards,
} from '../standalone/generate.js';
import { validateDirectory } from '../verify/check-links.js';
import { getAppStorageKey } from '../../assets/js/core/navigation-state.js';

test('Standalone Dashboards Generator: creates 7 verified self-contained dashboard apps from dist/', async () => {
    const summaries = await generateStandaloneDashboards();
    assert.equal(summaries.length, 7, 'Must generate all 7 standalone dashboard packages');
    assert.equal(fs.existsSync(path.resolve('standalone-dashboards/index.html')), true, 'Launcher hub index.html must exist');
    assert.equal(fs.existsSync(path.resolve('standalone-dashboards/manifest.json')), true, 'standalone-dashboards/manifest.json must exist');

    const manifest = JSON.parse(fs.readFileSync(path.resolve('standalone-dashboards/manifest.json'), 'utf8'));
    const launcherHtml = fs.readFileSync(path.resolve('standalone-dashboards/index.html'), 'utf8');
    const readmeMd = fs.readFileSync(path.resolve('README.md'), 'utf8');

    assert.equal(manifest.totalModules, 7);
    assert.equal(
        manifest.totalCompiledViews,
        manifest.modules.reduce((acc, m) => acc + m.pagesCount, 0),
        'manifest.totalCompiledViews must match exact sum of modules'
    );
    assert.ok(
        launcherHtml.includes(`<span class="kpi-val">${manifest.totalCompiledViews}</span>`),
        `Launcher total views must match manifest (${manifest.totalCompiledViews})`
    );
    assert.ok(
        readmeMd.includes(formatStandaloneReadmeSection(manifest)),
        'README.md standalone inventory must match generated standalone-dashboards/manifest.json verbatim'
    );

    for (const spec of STANDALONE_DASHBOARDS) {
        const dir = path.resolve('standalone-dashboards', spec.folder);
        assert.equal(fs.existsSync(path.join(dir, 'index.html')), true, `${spec.folder}/index.html missing`);
        assert.equal(fs.existsSync(path.join(dir, '.nojekyll')), true, `${spec.folder}/.nojekyll missing`);
        assert.equal(fs.existsSync(path.join(dir, 'package.json')), true, `${spec.folder}/package.json missing`);
        assert.equal(fs.existsSync(path.join(dir, 'data/sidebar-config.json')), false, `${spec.folder}/data/sidebar-config.json should not be generated`);

        const indexHtml = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
        const modEntry = manifest.modules.find((m) => m.id === spec.id);
        assert.ok(modEntry, `Missing manifest module for ${spec.id}`);
        assert.ok(launcherHtml.includes(`${modEntry.pagesCount} views`), `Launcher card for ${spec.folder} missing view count ${modEntry.pagesCount}`);

        const scopePos = indexHtml.indexOf(`"standalone-${spec.id}"`);
        const themeInitPos = indexHtml.indexOf("xivig_studio_config_v3");
        assert.ok(scopePos !== -1 && scopePos < themeInitPos, `${spec.folder}/index.html must define XIVIG_APP_ID BEFORE head theme hydration`);
        assert.ok(indexHtml.includes('./data/static-data.js') && indexHtml.includes('./assets/main.classic.js'), `${spec.folder}/index.html must include file:// classic fallback scripts`);
        assert.ok(!/href=["'](?:\.\.\/|standalone-dashboards\/|documentation\/)/i.test(indexHtml), `${spec.folder}/index.html must not contain cross-dashboard or external docs href leaks`);

        const webManifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.webmanifest'), 'utf8'));
        assert.equal(webManifest.scope, './');
        assert.equal(webManifest.start_url, './index.html');
        assert.equal(webManifest.short_name, spec.brandTitle);

        const swSource = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
        assert.ok(swSource.includes(`xivig-standalone-${spec.id}-shell-v1`), `${spec.folder}/sw.js must isolate cache namespace`);
        assert.ok(swSource.includes(`key.startsWith('xivig-standalone-${spec.id}-shell-')`), `${spec.folder}/sw.js must only prune its own cache prefix`);
        assert.equal(fs.existsSync(path.join(dir, 'data/static-data.js')), true);
        assert.equal(fs.existsSync(path.join(dir, 'data/routes-manifest.json')), true);

        assert.ok(
            indexHtml.includes(spec.brandTitle),
            `${spec.folder}/index.html must contain branded sidebar title`
        );

        const topLevelLabels = [...indexHtml.matchAll(/<li class="sidebar__item[^"]*"[^>]*>\s*<a[^>]*>\s*<span class="sidebar__icon[^"]*"[^>]*><\/span>\s*<span class="sidebar__text">([^<]+)<\/span>/g)]
            .map((m) => m[1].trim());
        for (const expectedLabel of ['Form', 'Table', 'UI Elements', 'Icons', 'Extras', 'Errors', 'Additional Pages', 'Settings', 'Documentation']) {
            assert.ok(topLevelLabels.includes(expectedLabel), `${spec.folder} sidebar missing common group "${expectedLabel}"`);
        }
        assert.equal(topLevelLabels.includes('Charts'), false, `${spec.folder} sidebar must not include common "Charts" group`);

        const extrasMatch = indexHtml.match(/<span class="sidebar__text">Extras<\/span>\s*<\/a>\s*<div class="sidebar__submenu-wrapper">\s*<ul class="sidebar__submenu">([\s\S]*?)<\/ul>/);
        assert.ok(extrasMatch, `${spec.folder} sidebar missing Extras submenu`);
        const extrasHrefs = [...extrasMatch[1].matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
        assert.deepEqual(
            extrasHrefs,
            ['sitemap.html', 'blank.html', 'search.html'],
            `${spec.folder} Extras submenu must only contain sitemap, blank page, and search`
        );

        const linkAudit = await validateDirectory(dir, { checkAssets: true });
        assert.equal(linkAudit.brokenLinks.length, 0, `${spec.folder} broken links: ${JSON.stringify(linkAudit.brokenLinks)}`);
        assert.equal(linkAudit.brokenAssets.length, 0, `${spec.folder} broken assets: ${JSON.stringify(linkAudit.brokenAssets)}`);
        assert.equal(linkAudit.missingAlt.length, 0, `${spec.folder} missing alt: ${JSON.stringify(linkAudit.missingAlt)}`);
        assert.equal(linkAudit.unsecuredLinks.length, 0, `${spec.folder} unsecured target=_blank: ${JSON.stringify(linkAudit.unsecuredLinks)}`);
    }

    const sidebarPartial = fs.readFileSync(path.resolve('src/partials/sidebar.html'), 'utf8');
    assert.ok(sidebarPartial.includes('standalone-dashboards/index.html'), 'src/partials/sidebar.html missing standalone launcher link');
    for (const spec of STANDALONE_DASHBOARDS) {
        assert.ok(
            sidebarPartial.includes(`standalone-dashboards/${spec.folder}/index.html`),
            `src/partials/sidebar.html missing standalone link for ${spec.folder}`
        );
    }
});

test('Standalone Storage & Theme Isolation: getAppStorageKey scopes preferences, stores, and head.html hydration cleanly', () => {
    const prevGlobal = globalThis.window;
    try {
        globalThis.window = { XIVIG_APP_ID: 'standalone-general' };
        assert.equal(getAppStorageKey('xivig_studio_config_v3'), 'xivig_studio_config_v3__standalone-general');
        globalThis.window = { XIVIG_APP_ID: 'standalone-ecommerce' };
        assert.equal(getAppStorageKey('xivig_studio_config_v3'), 'xivig_studio_config_v3__standalone-ecommerce');
    } finally {
        globalThis.window = prevGlobal;
    }

    const headHtml = fs.readFileSync(path.resolve('src/partials/head.html'), 'utf8');
    const settingsJs = fs.readFileSync(path.resolve('src/assets/js/core/settings.js'), 'utf8');
    const appsStoreJs = fs.readFileSync(path.resolve('src/assets/js/core/apps-store.js'), 'utf8');
    const cmsStoreJs = fs.readFileSync(path.resolve('src/assets/js/core/cms-store.js'), 'utf8');
    const commerceStoreJs = fs.readFileSync(path.resolve('src/assets/js/core/commerce-store.js'), 'utf8');

    assert.match(headHtml, /localStorage\.getItem\(k\('xivig-global-theme'\)\)/);
    assert.match(settingsJs, /getAppStorageKey\(STUDIO_STORAGE_KEY\)/);
    assert.match(settingsJs, /getAppStorageKey\('xivig-global-theme'\)/);
    assert.match(appsStoreJs, /getAppStorageKey\(APPS_STORAGE_KEY\)/);
    assert.match(cmsStoreJs, /getAppStorageKey\(CMS_STORAGE_KEY\)/);
    assert.match(commerceStoreJs, /getAppStorageKey\(COMMERCE_STORAGE_KEY\)/);
});
