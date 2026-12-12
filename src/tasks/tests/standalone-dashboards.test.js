import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { STANDALONE_DASHBOARDS, generateStandaloneDashboards } from '../standalone/generate.js';
import { validateDirectory } from '../verify/check-links.js';

test('Standalone Dashboards Generator: creates 7 verified self-contained dashboard apps from dist/', async () => {
    const summaries = await generateStandaloneDashboards();
    assert.equal(summaries.length, 7, 'Must generate all 7 standalone dashboard packages');
    assert.equal(fs.existsSync(path.resolve('standalone-dashboards/index.html')), true, 'Launcher hub index.html must exist');

    for (const spec of STANDALONE_DASHBOARDS) {
        const dir = path.resolve('standalone-dashboards', spec.folder);
        assert.equal(fs.existsSync(path.join(dir, 'index.html')), true, `${spec.folder}/index.html missing`);
        assert.equal(fs.existsSync(path.join(dir, '.nojekyll')), true, `${spec.folder}/.nojekyll missing`);
        assert.equal(fs.existsSync(path.join(dir, 'package.json')), true, `${spec.folder}/package.json missing`);
        assert.equal(fs.existsSync(path.join(dir, 'data/sidebar-config.json')), false, `${spec.folder}/data/sidebar-config.json should not be generated`);

        const indexHtml = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
        assert.ok(
            indexHtml.includes(`"standalone-${spec.id}"`),
            `${spec.folder}/index.html must inject scoped XIVIG_APP_ID`
        );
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
