import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validateDirectory } from '../verify/check-links.js';

test('1. Architecture: HTML Page Basename Uniqueness', () => {
    const pageMap = new Map();
    const duplicates = [];

    function scan(dir) {
        if (!fs.existsSync(dir)) return;
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist' || entry.name === 'docs') continue;
                scan(full);
            } else if (entry.name.endsWith('.html')) {
                const name = entry.name.toLowerCase();
                if (pageMap.has(name) && pageMap.get(name) !== full) {
                    duplicates.push({ name, first: pageMap.get(name), second: full });
                } else {
                    pageMap.set(name, full);
                }
            }
        }
    }

    scan(path.resolve('src/pages'));
    assert.equal(duplicates.length, 0, `Duplicate HTML basenames detected: ${JSON.stringify(duplicates)}`);
    assert.ok(pageMap.size >= 105, `Expected at least 105 unique HTML pages, found ${pageMap.size}`);
});

test('2. Design System: Contrast & Token Integrity', () => {
    const tokensPath = path.resolve('src/assets/scss/base/_tokens.scss');
    const tokensContent = fs.readFileSync(tokensPath, 'utf8');

    // Assert primary brand is WCAG AA compliant #4059E8 (5.51:1 contrast)
    assert.match(tokensContent, /--xv-brand:\s*#4059E8/i, 'Primary brand token must be #4059E8 for WCAG AA');
    assert.match(tokensContent, /--bs-primary-rgb:\s*64,\s*89,\s*232/, 'Primary RGB must match 64, 89, 232');

    // Ensure deprecated non-compliant hex is not present in authored SCSS
    function checkScssDir(dir) {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const e of entries) {
            const full = path.join(dir, e.name);
            if (e.isDirectory()) {
                checkScssDir(full);
            } else if (e.name.endsWith('.scss')) {
                const text = fs.readFileSync(full, 'utf8');
                assert.ok(!text.includes('#4F6BFF'), `Found deprecated token #4F6BFF in ${full}`);
            }
        }
    }
    checkScssDir(path.resolve('src/assets/scss'));
});

test('3. Accessibility: Mobile Zoom Unrestricted', () => {
    const headPartials = [
        'src/partials/head.html',
        'src/partials/auth-head.html',
        'src/partials/home-head.html',
        'laravel-generated/resources/views/layouts/admin.blade.php',
        'laravel-generated/resources/views/layouts/auth.blade.php',
        'laravel-generated/resources/views/layouts/home.blade.php'
    ];

    for (const rel of headPartials) {
        const full = path.resolve(rel);
        if (fs.existsSync(full)) {
            const content = fs.readFileSync(full, 'utf8');
            assert.ok(!content.includes('maximum-scale'), `Forbidden zoom restriction 'maximum-scale' found in ${rel}`);
            assert.match(content, /<meta\s+name=["']viewport["'][^>]*content=["'][^"']*width=device-width[^"']*["']/i, `Valid viewport meta required in ${rel}`);
        }
    }
});

test('4. Security: No External Mock Destinations or DOM Eval', () => {
    const dropzoneHtml = fs.readFileSync(path.resolve('src/pages/forms/image-dropzone.html'), 'utf8');
    assert.ok(!dropzoneHtml.includes('httpbin.org'), 'External mock httpbin.org upload target must be eliminated');

    function checkScripts(dir) {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const e of entries) {
            const full = path.join(dir, e.name);
            if (e.isDirectory()) {
                checkScripts(full);
            } else if (e.name.endsWith('.js')) {
                const code = fs.readFileSync(full, 'utf8');
                assert.ok(!/\beval\s*\(/.test(code), `Dangerous eval() usage detected in ${full}`);
            }
        }
    }
    checkScripts(path.resolve('src/assets/js'));
});

test('5. Laravel Generation Architecture: Generated Blade Layouts & Routes Integrity', () => {
    const routesFile = path.resolve('laravel-generated/routes/web.php');
    if (fs.existsSync(routesFile)) {
        const routes = fs.readFileSync(routesFile, 'utf8');
        assert.ok(routes.includes('XivigPageController'), 'Generated routes/web.php must reference XivigPageController');
    }
});

test('6. Production Dist & Docs Quality Gate: Link & Asset Integrity', async () => {
    const distResult = await validateDirectory('./dist', { checkAssets: true });
    assert.ok(distResult.totalHtml >= 105, `Expected >= 105 compiled pages in ./dist, found ${distResult.totalHtml}`);
    assert.equal(distResult.brokenLinks.length, 0, `Found broken internal links in ./dist: ${JSON.stringify(distResult.brokenLinks)}`);
    assert.equal(distResult.brokenAssets.length, 0, `Found broken asset references in ./dist: ${JSON.stringify(distResult.brokenAssets)}`);
    assert.equal(distResult.missingAlt.length, 0, `Found missing img alt attributes in ./dist: ${JSON.stringify(distResult.missingAlt)}`);
    assert.equal(distResult.unsecuredLinks.length, 0, `Found unsecured target=_blank links in ./dist: ${JSON.stringify(distResult.unsecuredLinks)}`);

    const docsResult = await validateDirectory('./docs', { checkAssets: true });
    assert.ok(docsResult.totalHtml >= 1, 'Expected GitHub Pages documentation index.html in ./docs');
    assert.equal(docsResult.brokenLinks.length, 0, `Found broken internal links in ./docs: ${JSON.stringify(docsResult.brokenLinks)}`);
    assert.equal(docsResult.brokenAssets.length, 0, `Found broken asset references in ./docs: ${JSON.stringify(docsResult.brokenAssets)}`);
    assert.equal(docsResult.missingAlt.length, 0, `Found missing img alt attributes in ./docs: ${JSON.stringify(docsResult.missingAlt)}`);
    assert.equal(docsResult.unsecuredLinks.length, 0, `Found unsecured target=_blank links in ./docs: ${JSON.stringify(docsResult.unsecuredLinks)}`);

    const homeResult = await validateDirectory('./home', { checkAssets: true });
    assert.equal(homeResult.totalHtml, 8, `Expected 8 multi-page brand views in ./home, found ${homeResult.totalHtml}`);
    assert.equal(homeResult.brokenLinks.length, 0, `Found broken internal links in ./home: ${JSON.stringify(homeResult.brokenLinks)}`);
    assert.equal(homeResult.brokenAssets.length, 0, `Found broken asset references in ./home: ${JSON.stringify(homeResult.brokenAssets)}`);
    assert.equal(homeResult.missingAlt.length, 0, `Found missing img alt attributes in ./home: ${JSON.stringify(homeResult.missingAlt)}`);
    assert.equal(homeResult.unsecuredLinks.length, 0, `Found unsecured target=_blank links in ./home: ${JSON.stringify(homeResult.unsecuredLinks)}`);
});

test('7. Clean Repository Structure: Single src/ Root, dist/ Admin App & docs/ Dedicated Documentation GitHub Page', () => {
    assert.equal(fs.existsSync(path.resolve('dist/index.html')), true, 'Generated dist/ build folder must contain compiled Admin index.html');
    assert.equal(fs.existsSync(path.resolve('dist/calendar.html')), true, 'Generated dist/ build folder must contain Admin app views');
    assert.equal(fs.existsSync(path.resolve('src/assets/images')), true, 'src/assets/images/ must hold image assets');
    assert.equal(fs.existsSync(path.resolve('src/assets/js')), true, 'src/assets/js/ must hold JS modules');
    assert.equal(fs.existsSync(path.resolve('src/assets/scss')), true, 'src/assets/scss/ must hold SCSS styles');
    assert.equal(fs.existsSync(path.resolve('developer-docs')), false, 'Legacy developer-docs/ should remain consolidated under docs/guides/');
    assert.equal(fs.existsSync(path.resolve('app')), false, 'Legacy app/ should remain consolidated inside src/');
    assert.equal(fs.existsSync(path.resolve('public')), false, 'public/ should remain consolidated inside src/public/');
    assert.equal(fs.existsSync(path.resolve('resources')), false, 'Legacy resources/ should not exist at root');
    assert.equal(fs.existsSync(path.resolve('src/resources')), false, 'Legacy src/resources/ should be removed in favor of generated laravel-generated/');
    assert.equal(fs.existsSync(path.resolve('documentation')), false, 'documentation/ should not exist at root');
    assert.equal(fs.existsSync(path.resolve('src/documentation')), false, 'Documentation lives exclusively in docs/ (removed from src/)');
    assert.equal(fs.existsSync(path.resolve('tasks')), false, 'tasks/ should remain consolidated inside src/tasks/');
    assert.equal(fs.existsSync(path.resolve('src/public/assets')), false, 'Compiled/Laravel exports should not pollute Vite src/public/');
    assert.equal(fs.existsSync(path.resolve('src/public/laravel-asset-manifest.json')), false, 'Laravel manifest should not pollute Vite src/public/');

    // docs/ solely renders documentation for GitHub Pages
    assert.equal(fs.existsSync(path.resolve('docs/index.html')), true, 'docs/index.html must be the GitHub Pages documentation portal root');
    assert.equal(fs.existsSync(path.resolve('docs/guides-data.js')), true, 'docs/guides-data.js must bundle Markdown docs for offline/HTTP rendering');
    assert.equal(fs.existsSync(path.resolve('docs/guides/README.md')), true, 'docs/guides/README.md must be published');
    assert.equal(fs.existsSync(path.resolve('docs/guides/BUILD_SYSTEM_GUIDE.md')), true, 'Markdown architecture guides must be published to docs/guides/');
    assert.equal(fs.existsSync(path.resolve('docs/.nojekyll')), true, 'docs/.nojekyll required for GitHub Pages');
    assert.equal(fs.existsSync(path.resolve('dist/.nojekyll')), true, 'dist/.nojekyll required for gh-pages deployment');
    assert.equal(fs.existsSync(path.resolve('dist/sitemap.xml')), true, 'dist/sitemap.xml required for gh-pages deployment');
    assert.equal(fs.existsSync(path.resolve('dist/robots.txt')), true, 'dist/robots.txt required for gh-pages deployment');

    const deployWorkflow = fs.readFileSync(path.resolve('.github/workflows/deploy.yml'), 'utf8');
    assert.ok(deployWorkflow.includes('publish_dir: ./dist'), 'CI workflow must deploy ./dist compiled from src/');
    assert.ok(deployWorkflow.includes('publish_branch: gh-pages'), 'CI workflow must target gh-pages branch');
    assert.equal(fs.existsSync(path.resolve('docs/calendar.html')), false, 'docs/ must contain solely Documentation; Admin App belongs in dist/');
    assert.equal(fs.existsSync(path.resolve('docs/assets')), false, 'docs/ must not contain Admin App assets/');
    assert.equal(fs.existsSync(path.resolve('docs/documentation')), false, 'docs/ should serve documentation directly at root, not nested docs/documentation/');

    // Dedicated multi-page brand website: src/home/ -> dist/home/ & standalone home/
    for (const page of ['index.html', 'features.html', 'about.html', 'pricing.html', 'contact.html', 'docs.html', 'learning-paths.html', 'instructors.html']) {
        assert.equal(fs.existsSync(path.resolve('src/home', page)), true, `src/home/${page} must exist`);
        assert.equal(fs.existsSync(path.resolve('dist/home', page)), true, `dist/home/${page} must exist`);
        assert.equal(fs.existsSync(path.resolve('home', page)), true, `home/${page} must exist`);
    }
    assert.equal(fs.existsSync(path.resolve('home/.nojekyll')), true, 'home/.nojekyll required for GitHub Pages');
    assert.equal(fs.existsSync(path.resolve('home/sitemap.xml')), true, 'home/sitemap.xml required');
    assert.equal(fs.existsSync(path.resolve('home/robots.txt')), true, 'home/robots.txt required');
    assert.equal(fs.existsSync(path.resolve('home/assets/home.css')), true, 'home/assets/home.css required');
    assert.equal(fs.existsSync(path.resolve('home/assets/home.classic.js')), true, 'home/assets/home.classic.js required for file://');
    assert.equal(fs.existsSync(path.resolve('home/data/static-data.js')), true, 'home/data/static-data.js required for file://');
});

test('8. Next-Gen Build Artifacts: Telemetry Manifest, Complete Guides Index, Sitemap & Robots', () => {
    const manifest = JSON.parse(fs.readFileSync(path.resolve('dist/data/build-manifest.json'), 'utf8'));
    assert.equal(manifest.builder, 'xivig-architect-v3');
    assert.ok(manifest.htmlViewsCount >= 105);
    assert.ok(manifest.totalGzipKb > 0);

    const guidesIndex = JSON.parse(fs.readFileSync(path.resolve('docs/guides-index.json'), 'utf8'));
    assert.ok(Array.isArray(guidesIndex) && guidesIndex.length >= 12, `Expected >= 12 documentation guides (README + 11 guides), found ${guidesIndex.length}`);

    const sitemap = fs.readFileSync(path.resolve('docs/sitemap.xml'), 'utf8');
    assert.ok(sitemap.includes('https://xivig.github.io/index.html'));
    assert.ok(sitemap.includes('https://xivig.github.io/guides/BUILD_SYSTEM_GUIDE.md'));
    assert.ok(fs.existsSync(path.resolve('docs/robots.txt')));

    const inventory = JSON.parse(fs.readFileSync(path.resolve('dist/data/page-inventory.json'), 'utf8'));
    assert.ok(inventory.totalSourcePages >= 133, `Expected >= 133 source pages inventoried, found ${inventory.totalSourcePages}`);
    assert.equal(inventory.compiledPagesMatched, inventory.totalSourcePages, 'Every inventoried source page must compile cleanly to dist/');
});

test('9. Documentation Portal Capabilities: Version Selector, Search Highlight, Code Copy, Prev/Next, API/Component/Browser/FAQ Manuals & Last-Updated Metadata', () => {
    const docsHtml = fs.readFileSync(path.resolve('docs/index.html'), 'utf8');
    const docsJs = fs.readFileSync(path.resolve('docs/app.js'), 'utf8');
    const guidesIndex = JSON.parse(fs.readFileSync(path.resolve('docs/guides-index.json'), 'utf8'));

    // Version selector, keyboard combobox search, prev/next cards, API/Component/Browser/FAQ sections
    assert.match(docsHtml, /id="doc-version-select"/);
    assert.match(docsHtml, /aria-controls="search-results"/);
    assert.match(docsHtml, /id="guide-prev-btn"/);
    assert.match(docsHtml, /id="guide-next-btn"/);
    assert.match(docsHtml, /id="api-reference"/);
    assert.match(docsHtml, /id="component-api"/);
    assert.match(docsHtml, /id="browser-compatibility"/);
    assert.match(docsHtml, /id="troubleshooting"/);

    // Search highlighting, keyboard navigation, and automatic code block copy buttons
    assert.match(docsJs, /ensureCodeCopyButtons/);
    assert.match(docsJs, /makeHighlightedFragment/);
    assert.match(docsJs, /applyDocumentHighlight/);
    assert.match(docsJs, /aria-activedescendant/);
    assert.match(docsJs, /ArrowDown/);

    // Required reference manuals & real lastUpdated metadata
    for (const file of ['API_REFERENCE.md', 'COMPONENT_API.md', 'BROWSER_COMPATIBILITY.md', 'TROUBLESHOOTING.md']) {
        assert.ok(fs.existsSync(path.resolve('docs/guides', file)), `Missing required guide: ${file}`);
        const entry = guidesIndex.find((g) => g.file === file);
        assert.ok(entry && entry.lastUpdated, `Missing lastUpdated metadata for ${file}`);
    }
});
