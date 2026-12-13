/**
 * XIVIG ARCHITECT BUILD ENGINE v3.0 (NEXT-GEN STATIC PIPELINE)
 * Canonical single-target output (`docs/`) with ephemeral staging (zero duplicate dist/),
 * bounded-concurrency WebP/HTML processing, gzip bundle telemetry, and sitemap/docs indexing.
 */

import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { build as viteBuild } from 'vite';
import { fixLinks } from './replace-links.js';
import { validateDirectory } from '../verify/check-links.js';
import { optimizeImagesTo } from './optimize-images.js';
import { generateStandaloneDashboards } from '../standalone/generate.js';
import { generateHomeSite } from '../home/generate.js';
import { generatePageInventory } from '../verify/page-inventory.js';
import { getPackageMeta, resolveBuildTimestamp, resolveFileLastUpdated } from '../lib/build-meta.js';
import { scanSourcePages } from '../lib/page-router.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../..');
const srcDir = path.join(rootDir, 'src');
const stageDir = path.join(rootDir, '.build-stage');
const distDir = path.join(rootDir, 'dist');
const docsDir = path.join(rootDir, 'docs');
const homeDir = path.join(rootDir, 'home');
const standaloneDir = path.join(rootDir, 'standalone-dashboards');

async function runBatched(items, limit, worker) {
    for (let i = 0; i < items.length; i += limit) {
        await Promise.all(items.slice(i, i + limit).map(worker));
    }
}

async function cleanDirectories() {
    console.log('🧹 [1/8] Cleaning ephemeral staging and legacy build directories...');
    await Promise.all([
        fsp.rm(stageDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 }),
        fsp.rm(path.join(rootDir, 'dist'), { recursive: true, force: true, maxRetries: 5, retryDelay: 120 }),
        fsp.rm(path.join(rootDir, 'exports'), { recursive: true, force: true, maxRetries: 5, retryDelay: 120 }),
    ]);
    await fsp.mkdir(stageDir, { recursive: true });
}

async function compileVite() {
    console.log('⚡ [2/8] Compiling Vite 8 ES2022 production bundle...');
    await viteBuild({
        configFile: path.join(rootDir, 'vite.config.js'),
        logLevel: 'warn',
        build: {
            outDir: stageDir,
            emptyOutDir: false,
        },
    });
    if (!fs.existsSync(path.join(stageDir, 'index.html'))) {
        throw new Error(`Vite build did not emit expected index.html in "${stageDir}".`);
    }
}

async function compileViteClassic() {
    console.log('📜 [2b/8] Compiling split classic IIFE offline fallback bundles (file:// double-click)...');
    const classicStage = path.join(stageDir, '_classic');
    await fsp.rm(classicStage, { recursive: true, force: true });

    const lazyClassicModules = [
        { spec: './pages/dashboard.js', key: 'classic-dashboard', input: path.join(srcDir, 'assets/js/pages/dashboard.js'), globalName: 'XivigClassicMod_dashboard' },
        { spec: './pages/dashboard-v2.js', key: 'classic-dashboard-v2', input: path.join(srcDir, 'assets/js/pages/dashboard-v2.js'), globalName: 'XivigClassicMod_dashboardV2' },
        { spec: './charts/echart.js', key: 'classic-echarts', input: path.join(srcDir, 'assets/js/charts/echart.js'), globalName: 'XivigClassicMod_echarts' },
        { spec: './charts/highchart-manager.js', key: 'classic-highcharts', input: path.join(srcDir, 'assets/js/charts/highchart-manager.js'), globalName: 'XivigClassicMod_highcharts' },
        { spec: './charts/apexchart-manager.js', key: 'classic-apexcharts', input: path.join(srcDir, 'assets/js/charts/apexchart-manager.js'), globalName: 'XivigClassicMod_apexcharts' },
        { spec: './charts/chart-manager.js', key: 'classic-chartjs', input: path.join(srcDir, 'assets/js/charts/chart-manager.js'), globalName: 'XivigClassicMod_chartjs' },
        { spec: './pages/analytics.js', key: 'classic-analytics', input: path.join(srcDir, 'assets/js/pages/analytics.js'), globalName: 'XivigClassicMod_analytics' },
        { spec: './pages/system-metrics.js', key: 'classic-system-metrics', input: path.join(srcDir, 'assets/js/pages/system-metrics.js'), globalName: 'XivigClassicMod_systemMetrics' },
        { spec: './apps/calendar.js', key: 'classic-calendar', input: path.join(srcDir, 'assets/js/apps/calendar.js'), globalName: 'XivigClassicMod_calendar' },
        { spec: './components/video-player.js', key: 'classic-video', input: path.join(srcDir, 'assets/js/components/video-player.js'), globalName: 'XivigClassicMod_video' },
        { spec: './components/lightbox.js', key: 'classic-lightbox', input: path.join(srcDir, 'assets/js/components/lightbox.js'), globalName: 'XivigClassicMod_lightbox' },
        { spec: './pages/lms-ui.js', key: 'classic-lms', input: path.join(srcDir, 'assets/js/pages/lms-ui.js'), globalName: 'XivigClassicMod_lms' },
        { spec: './pages/cms-ui.js', key: 'classic-cms', input: path.join(srcDir, 'assets/js/pages/cms-ui.js'), globalName: 'XivigClassicMod_cms' },
        { spec: './pages/commerce-ui.js', key: 'classic-commerce', input: path.join(srcDir, 'assets/js/pages/commerce-ui.js'), globalName: 'XivigClassicMod_commerce' },
        { spec: './pages/component-playground.js', key: 'classic-playground', input: path.join(srcDir, 'assets/js/pages/component-playground.js'), globalName: 'XivigClassicMod_playground' },
        { spec: './pages/form-builder.js', key: 'classic-form-builder', input: path.join(srcDir, 'assets/js/pages/form-builder.js'), globalName: 'XivigClassicMod_formBuilder' },
        { spec: './pages/report-builder.js', key: 'classic-report-builder', input: path.join(srcDir, 'assets/js/pages/report-builder.js'), globalName: 'XivigClassicMod_reportBuilder' },
    ];

    const classicLoaderPrelude = `
window.__xivigResolveClassic = window.__xivigResolveClassic || function(mod) {
    if (!mod) return {};
    if (typeof mod === 'object' && ('default' in mod)) return mod;
    if (typeof mod === 'object') return Object.assign({ default: mod }, mod);
    return { default: mod };
};
window.__xivigLoadClassic = window.__xivigLoadClassic || function(src, globalName) {
    if (window[globalName]) return Promise.resolve(window.__xivigResolveClassic(window[globalName]));
    window.__xivigClassicQueue = window.__xivigClassicQueue || {};
    if (window.__xivigClassicQueue[src]) return window.__xivigClassicQueue[src];
    window.__xivigClassicQueue[src] = new Promise(function(resolve, reject) {
        var s = document.createElement('script');
        s.src = src;
        s.async = false;
        s.onload = function() { resolve(window.__xivigResolveClassic(window[globalName])); };
        s.onerror = function() { reject(new Error('Failed to load classic chunk: ' + src)); };
        document.head.appendChild(s);
    });
    return window.__xivigClassicQueue[src];
};
`;

    const classicMainSplitPlugin = () => ({
        name: 'xivig-classic-split',
        transform(code, id) {
            if (!id.replace(/\\/g, '/').endsWith('/assets/js/main.js')) return null;
            let out = classicLoaderPrelude + code;
            for (const mod of lazyClassicModules) {
                const escaped = mod.spec.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                out = out.replace(
                    new RegExp(`import\\((['"])${escaped}\\1\\)`, 'g'),
                    `window.__xivigLoadClassic('./assets/${mod.key}.classic.js', '${mod.globalName}')`
                );
            }
            return { code: out, map: null };
        },
    });

    const classicEntries = [
        { key: 'main', input: path.join(srcDir, 'assets/js/main.js'), globalName: 'XivigClassicMain', plugins: [classicMainSplitPlugin()] },
        { key: 'auth', input: path.join(srcDir, 'assets/js/auth.js'), globalName: 'XivigClassicAuth', plugins: [] },
        { key: 'home', input: path.join(srcDir, 'assets/js/home.js'), globalName: 'XivigClassicHome', plugins: [] },
        ...lazyClassicModules.map((m) => ({ key: m.key, input: m.input, globalName: m.globalName, plugins: [] })),
    ];

    for (const entry of classicEntries) {
        await viteBuild({
            root: srcDir,
            configFile: false,
            base: './',
            logLevel: 'warn',
            plugins: entry.plugins,
            // IIFE fallback bundles inline dynamic imports via __vitePreload(..., import.meta.url);
            // define import.meta as {} so Rolldown does not emit EMPTY_IMPORT_META warnings.
            define: {
                'import.meta': {},
            },
            resolve: {
                alias: {
                    '~bootstrap': path.resolve(rootDir, 'node_modules/bootstrap'),
                    '@': path.join(srcDir, 'assets'),
                },
            },
            css: {
                preprocessorOptions: {
                    scss: {
                        quietDeps: true,
                        silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function'],
                    },
                },
            },
            build: {
                target: 'es2022',
                outDir: classicStage,
                emptyOutDir: false,
                cssMinify: 'lightningcss',
                chunkSizeWarningLimit: 6000,
                cssCodeSplit: false,
                rollupOptions: {
                    input: entry.input,
                    preserveEntrySignatures: 'strict',
                    output: {
                        format: 'iife',
                        exports: 'named',
                        name: entry.globalName,
                        entryFileNames: `assets/${entry.key}.classic.js`,
                        assetFileNames: 'assets/[name].[ext]',
                        codeSplitting: false,
                    },
                },
            },
        });
    }

    const stageAssets = path.join(stageDir, 'assets');
    await fsp.mkdir(stageAssets, { recursive: true });
    for (const entry of classicEntries) {
        const srcClassic = path.join(classicStage, 'assets', `${entry.key}.classic.js`);
        if (fs.existsSync(srcClassic)) {
            await fsp.copyFile(srcClassic, path.join(stageAssets, `${entry.key}.classic.js`));
        }
    }
    await fsp.rm(classicStage, { recursive: true, force: true });
}

async function optimizeImages() {
    console.log('🖼️  [3/8] Synchronizing & optimizing WebP assets...');
    await optimizeImagesTo(path.join(stageDir, 'assets'), path.join(srcDir, 'assets/images'));
}

async function flattenHtmlPages() {
    console.log('📄 [4/8] Flattening HTML views concurrently...');
    const pagesDir = path.join(stageDir, 'pages');
    if (!fs.existsSync(pagesDir)) return;

    const filesToCopy = scanSourcePages(stageDir)
        .filter((page) => page.relativePath.startsWith('pages/'))
        .map((page) => ({ src: page.fullPath, name: page.basename }));

    await runBatched(filesToCopy, 24, (item) => fsp.copyFile(item.src, path.join(stageDir, item.name)));
    await fsp.rm(pagesDir, { recursive: true, force: true });
}

async function refineAndExport() {
    console.log('🔗 [6/8] Normalizing paths & publishing Admin App build to dist/...');
    await fixLinks(stageDir);

    // Keep one flat alias redirect for summernote-editor.html -> quill-editor.html without nested subdirs
    const legacyShimHtml = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Redirecting...</title><meta http-equiv="refresh" content="0; url=quill-editor.html"><link rel="canonical" href="quill-editor.html"><script>window.location.replace("quill-editor.html" + window.location.search + window.location.hash);</script></head><body style="font-family:sans-serif;text-align:center;padding:50px;">Redirecting to <a href="quill-editor.html">quill-editor.html</a>...</body></html>';
    await fsp.writeFile(path.join(stageDir, 'summernote-editor.html'), legacyShimHtml, 'utf8');
    await fsp.writeFile(path.join(stageDir, '.nojekyll'), '');

    // Strip Laravel-only public/ exports from static app distribution
    await Promise.all([
        fsp.rm(path.join(stageDir, 'assets/admin'), { recursive: true, force: true }),
        fsp.rm(path.join(stageDir, 'assets/auth'), { recursive: true, force: true }),
        fsp.rm(path.join(stageDir, 'assets/home'), { recursive: true, force: true }),
        fsp.rm(path.join(stageDir, 'laravel-asset-manifest.json'), { force: true }),
    ]);

    await fsp.rm(distDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 });
    try {
        await fsp.rename(stageDir, distDir);
    } catch {
        await fsp.cp(stageDir, distDir, { recursive: true, force: true });
        await fsp.rm(stageDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 });
    }
}

async function resolveGuideLastUpdated(relRepoPath, fallbackStat) {
    return resolveFileLastUpdated(relRepoPath, fallbackStat, rootDir);
}

async function copyDocumentationSite() {
    console.log('📚 [6.5/8] Indexing canonical docs/ (GitHub Pages) & mirroring to dist/documentation/...');
    if (!fs.existsSync(docsDir)) return;
    const pkgMeta = getPackageMeta(rootDir);

    const guidesDir = path.join(docsDir, 'guides');
    await fsp.mkdir(guidesDir, { recursive: true });

    const rootReadme = path.join(rootDir, 'README.md');
    if (fs.existsSync(rootReadme)) {
        let readmeText = await fsp.readFile(rootReadme, 'utf8');
        // Adjust root-relative guide paths so links inside docs/guides/README.md & docs/index.html resolve identically
        readmeText = readmeText.replace(/\]\(\.\/docs\/guides\/([^)]+)\)/g, '](./$1)');
        readmeText = readmeText.replace(/\]\(docs\/guides\/([^)]+)\)/g, '](./$1)');
        await fsp.writeFile(path.join(guidesDir, 'README.md'), readmeText, 'utf8');
    }

    const mdFiles = (await fsp.readdir(guidesDir)).filter((f) => f.endsWith('.md')).sort();
    const sortedNames = mdFiles.includes('README.md')
        ? ['README.md', ...mdFiles.filter((f) => f !== 'README.md')]
        : mdFiles;

    const loadedDocs = await Promise.all(sortedNames.map(async (file) => {
        const fullPath = path.join(guidesDir, file);
        const [raw, stat] = await Promise.all([fsp.readFile(fullPath, 'utf8'), fsp.stat(fullPath)]);
        const gitSourcePath = file === 'README.md' ? 'README.md' : `docs/guides/${file}`;
        const lastUpdated = await resolveGuideLastUpdated(gitSourcePath, stat);
        const headingMatch = raw.match(/^#\s+(.+)$/m);
        const title = file === 'README.md'
            ? 'Project Overview (README)'
            : (headingMatch ? headingMatch[1].trim() : file.replace(/\.md$/, ''));
        return {
            meta: { file, path: `./guides/${file}`, title, sizeBytes: stat.size, lastUpdated, version: pkgMeta.tag },
            full: { file, path: `./guides/${file}`, title, lastUpdated, version: pkgMeta.tag, content: raw },
        };
    }));

    const guidesIndex = loadedDocs.map((x) => x.meta);
    const guidesPayload = loadedDocs.map((x) => x.full);

    await fsp.writeFile(path.join(docsDir, '.nojekyll'), '');
    await fsp.writeFile(path.join(docsDir, 'guides-index.json'), JSON.stringify(guidesIndex, null, 2), 'utf8');
    await fsp.writeFile(path.join(docsDir, 'guides-data.js'), `window.XIVIG_GUIDES_DATA = ${JSON.stringify(guidesPayload)};\n`, 'utf8');

    // Mirror docs/ into dist/documentation/ for in-app Admin sidebar links inside dist/
    const distDocsDest = path.join(distDir, 'documentation');
    await fsp.rm(distDocsDest, { recursive: true, force: true });
    await fsp.cp(docsDir, distDocsDest, { recursive: true, force: true });
    await Promise.all([
        fsp.rm(path.join(distDocsDest, '.nojekyll'), { force: true }),
        fsp.rm(path.join(distDocsDest, 'sitemap.xml'), { force: true }),
        fsp.rm(path.join(distDocsDest, 'robots.txt'), { force: true }),
    ]);
}

async function copyStandaloneDashboards() {
    console.log('🧩 [7.5/8] Generating 7 Standalone Dashboards & mirroring to dist/standalone-dashboards/...');
    await generateStandaloneDashboards({ distDir, outDir: standaloneDir });
    const distStandaloneDest = path.join(distDir, 'standalone-dashboards');
    await fsp.rm(distStandaloneDest, { recursive: true, force: true });
    await fsp.mkdir(distStandaloneDest, { recursive: true });
    for (const entry of fs.readdirSync(standaloneDir)) {
        fs.cpSync(path.join(standaloneDir, entry), path.join(distStandaloneDest, entry), {
            recursive: true,
            force: true,
        });
    }
}

async function copyHomeBrandSite() {
    console.log('🏠 [7.6/8] Exporting standalone Multi-Page Brand Website to home/...');
    await generateHomeSite({ distDir, outDir: homeDir });
}

async function writeStaticFeedsAndManifest(targetDir, routes, buildManifest) {
    const dataDir = path.join(targetDir, 'data');
    await fsp.mkdir(dataDir, { recursive: true });
    await fsp.writeFile(path.join(dataDir, 'routes-manifest.json'), JSON.stringify(routes, null, 2), 'utf8');

    const coreFeedFiles = ['routes-manifest.json', 'dashboard-v1.json', 'dashboard-v2.json'];
    const corePayloads = {};
    for (const feedName of coreFeedFiles) {
        const feedPath = path.join(dataDir, feedName);
        if (fs.existsSync(feedPath)) {
            try {
                corePayloads[feedName] = JSON.parse(await fsp.readFile(feedPath, 'utf8'));
            } catch {
                // Skip invalid feed
            }
        }
    }
    await fsp.writeFile(
        path.join(dataDir, 'static-data.js'),
        `window.XIVIG_STATIC_DATA = Object.assign(window.XIVIG_STATIC_DATA || {}, ${JSON.stringify(corePayloads)});\n`,
        'utf8'
    );

    const lazyFeeds = [
        { json: 'bootstrap-icons.json', out: 'static-bs-icons.js' },
        { json: 'fa-icons.json', out: 'static-fa-icons.js' },
    ];
    for (const feed of lazyFeeds) {
        const feedPath = path.join(dataDir, feed.json);
        if (fs.existsSync(feedPath)) {
            const rawJson = await fsp.readFile(feedPath, 'utf8');
            await fsp.writeFile(
                path.join(dataDir, feed.out),
                `window.XIVIG_STATIC_DATA = Object.assign(window.XIVIG_STATIC_DATA || {}, { ${JSON.stringify(feed.json)}: ${rawJson} });\n`,
                'utf8'
            );
        }
    }
    await fsp.writeFile(path.join(dataDir, 'build-manifest.json'), JSON.stringify(buildManifest, null, 2), 'utf8');
}

async function generateManifestsAndSeo(durationMs) {
    console.log('📊 [7/8] Generating manifests, bundle gzip telemetry & SEO sitemap...');
    const distHtmlFiles = fs.existsSync(distDir)
        ? fs.readdirSync(distDir).filter((n) => n.endsWith('.html')).sort()
        : [];
    const distHomeFiles = fs.existsSync(path.join(distDir, 'home'))
        ? fs.readdirSync(path.join(distDir, 'home')).filter((n) => n.endsWith('.html')).sort().map((n) => `home/${n}`)
        : [];
    const distRoutes = Array.from(new Set([...distHtmlFiles, ...distHomeFiles, 'documentation/index.html'])).sort();

    // Bundle size & gzip telemetry for JS/CSS assets
    const assetsDir = path.join(distDir, 'assets');
    const chunks = [];
    if (fs.existsSync(assetsDir)) {
        const entries = fs.readdirSync(assetsDir, { withFileTypes: true });
        for (const e of entries) {
            if (!e.isFile() || !/\.(js|css)$/i.test(e.name)) continue;
            const buf = fs.readFileSync(path.join(assetsDir, e.name));
            const gz = zlib.gzipSync(buf, { level: 6 });
            chunks.push({
                file: e.name,
                rawKb: Number((buf.length / 1024).toFixed(2)),
                gzipKb: Number((gz.length / 1024).toFixed(2)),
            });
        }
        chunks.sort((a, b) => (b.rawKb - a.rawKb) || a.file.localeCompare(b.file));
    }

    const totalRawKb = Number(chunks.reduce((s, c) => s + c.rawKb, 0).toFixed(2));
    const totalGzipKb = Number(chunks.reduce((s, c) => s + c.gzipKb, 0).toFixed(2));
    const pkgMeta = getPackageMeta(rootDir);
    const builtAt = await resolveBuildTimestamp(rootDir);

    const buildManifest = {
        builder: 'xivig-architect-v3',
        version: pkgMeta.version,
        nodeVersion: process.version,
        builtAt,
        htmlViewsCount: distRoutes.length,
        bundleChunksCount: chunks.length,
        totalRawKb,
        totalGzipKb,
        topChunks: chunks.slice(0, 12),
    };

    await writeStaticFeedsAndManifest(distDir, distRoutes, buildManifest);
    await generatePageInventory({ srcDir, distDir });

    if (process.env.BUILD_ANALYZE === '1' || process.argv.includes('--analyze')) {
        console.log('\n   📦 Top Bundle Chunks (Raw vs Gzip):');
        chunks.slice(0, 12).forEach((c) => {
            console.log(`      - ${c.file.padEnd(32)} ${String(c.rawKb).padStart(8)} KB raw  | ${String(c.gzipKb).padStart(7)} KB gzip`);
        });
    }

    // Sitemap, Robots.txt & .nojekyll for both dist/ (gh-pages deploy) and docs/
    const today = builtAt.slice(0, 10);
    const distSitemapEntries = distRoutes
        .map((r) => `  <url><loc>https://xivig.github.io/${r}</loc><lastmod>${today}</lastmod></url>`)
        .join('\n');
    const distSitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${distSitemapEntries}\n</urlset>\n`;

    const guideFiles = fs.existsSync(path.join(docsDir, 'guides'))
        ? fs.readdirSync(path.join(docsDir, 'guides')).filter((f) => f.endsWith('.md')).sort().map((f) => `guides/${f}`)
        : [];
    const ghPagesRoutes = ['index.html', ...guideFiles];
    const sitemapEntries = ghPagesRoutes
        .map((r) => `  <url><loc>https://xivig.github.io/${r}</loc><lastmod>${today}</lastmod></url>`)
        .join('\n');
    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries}\n</urlset>\n`;
    await Promise.all([
        fsp.writeFile(path.join(distDir, '.nojekyll'), ''),
        fsp.writeFile(path.join(distDir, 'sitemap.xml'), distSitemapXml, 'utf8'),
        fsp.writeFile(path.join(distDir, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: https://xivig.github.io/sitemap.xml\n', 'utf8'),
        fsp.writeFile(path.join(docsDir, 'sitemap.xml'), sitemapXml, 'utf8'),
        fsp.writeFile(path.join(docsDir, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: https://xivig.github.io/sitemap.xml\n', 'utf8'),
    ]);

    return buildManifest;
}

async function runQualityGate() {
    console.log('🛡️  [8/8] Running Quality Gate on dist/, docs/, and home/...');
    const [distResult, docsResult, homeResult] = await Promise.all([
        validateDirectory(distDir, { checkAssets: true }),
        validateDirectory(docsDir, { checkAssets: true }),
        validateDirectory(homeDir, { checkAssets: true }),
    ]);

    let failed = false;
    for (const [label, res] of [['dist', distResult], ['docs', docsResult], ['home', homeResult]]) {
        if (res.brokenLinks.length > 0) {
            failed = true;
            console.error(`   ❌ ${res.brokenLinks.length} broken links found in ${label}:`);
            res.brokenLinks.forEach((b) => console.error(`      [${b.file}] => ${b.target}`));
        }
        if (res.brokenAssets.length > 0) {
            failed = true;
            console.error(`   ❌ ${res.brokenAssets.length} broken assets found in ${label}:`);
            res.brokenAssets.forEach((b) => console.error(`      [${b.file}] => ${b.asset}`));
        }
    }

    if (failed) {
        throw new Error('Quality gate failed due to broken references.');
    }

    console.log(`   ✅ 100% Validated: ${distResult.totalHtml} views in dist/, ${docsResult.totalHtml} views in docs/, and ${homeResult.totalHtml} views in home/. Zero broken references.`);
    return { htmlCount: docsResult.totalHtml };
}

export async function runFullBuild() {
    const startTime = Date.now();
    console.log('\n======================================================');
    console.log('   🚀 XIVIG ARCHITECT BUILD ENGINE v3.0 (NEXT-GEN)');
    console.log('======================================================\n');

    try {
        await cleanDirectories();
        await compileVite();
        await compileViteClassic();
        await optimizeImages();
        await flattenHtmlPages();
        await refineAndExport();
        await generatePageInventory({ srcDir, distDir });
        await copyStandaloneDashboards();
        await copyDocumentationSite();
        const telemetry = await generateManifestsAndSeo(Date.now() - startTime);
        await copyHomeBrandSite();
        const { htmlCount } = await runQualityGate();

        const duration = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log('\n======================================================');
        console.log(`   🎉 BUILD SUCCEEDED IN ${duration}s!`);
        console.log(`   • HTML Views: ${htmlCount} Flattened & Validated`);
        console.log(`   • Bundle Telemetry: ${telemetry.bundleChunksCount} chunks (${telemetry.totalGzipKb} KB gzip)`);
        console.log('   • Canonical Output: docs/ (sitemap.xml + manifests)');
        console.log('   • Quality Gate: 0 Broken Links / 0 Broken Assets');
        console.log('======================================================\n');
        return true;
    } catch (err) {
        console.error('\n❌ BUILD FAILED:', err);
        throw err;
    }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    runFullBuild()
        .then(() => {
            console.log('🏁 Process exiting cleanly with code 0.');
            process.exit(0);
        })
        .catch((err) => {
            console.error('Fatal build failure:', err);
            process.exit(1);
        });
}
