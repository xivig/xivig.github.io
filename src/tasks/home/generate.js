/**
 * XIVIG Dedicated Brand Website Generator
 * Exports the compiled `dist/home/` multi-page brand website into a self-contained,
 * portable, HTTP + `file://` ready `home/` directory at the repository root.
 */

import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { validateDirectory } from '../verify/check-links.js';
import { getPackageMeta, resolveBuildTimestamp } from '../lib/build-meta.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../..');
const defaultDistDir = path.join(rootDir, 'dist');
const defaultOutDir = path.join(rootDir, 'home');
const CANONICAL_PORTAL_ORIGIN = 'https://xivig.github.io/';

const SHARED_HOME_IMAGE_ASSETS = [
    'logo.png',
    'favicon.ico',
    'favicon-16x16.png',
    'favicon-32x32.png',
    'apple-touch-icon.png',
    'xivig-dashboard-preview.png',
    'dashboard-banner.png',
    'gallery-item-01.jpg',
    'gallery-item-02.jpg',
    'hero-background.jpg',
    'avatar-01.jpg',
    'avatar-02.jpg',
    'avatar-03.jpg',
    'avatar-07.jpg',
    'avatar-jane.jpg',
    'avatar-john.jpg',
    'blog-cover-themes.svg',
    'blog-cover-architecture.svg',
    'blog-cover-security.svg',
    'blog-cover-devops.svg',
];

function collectReferencedAssetsFromHtml(html) {
    const assets = new Set();
    const patterns = [
        /(?:href|src|data-src|poster)=["'](?:\.\.\/|\.\/)?assets\/([^"'?#]+)["']/gi,
        /["'](?:\.\.\/|\.\/)?assets\/([A-Za-z0-9._-]+\.(?:js|css|png|jpg|jpeg|webp|avif|svg|ico|woff2?))["']/gi,
    ];
    for (const re of patterns) {
        let match;
        while ((match = re.exec(html)) !== null) {
            assets.add(match[1]);
        }
    }
    return assets;
}

async function collectTransitiveAssetFiles(distAssetsDir, initialFiles) {
    const queue = [...initialFiles];
    const visited = new Set();

    while (queue.length > 0) {
        const fileName = queue.shift();
        if (!fileName || visited.has(fileName)) continue;
        visited.add(fileName);

        const fullPath = path.join(distAssetsDir, fileName);
        if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) continue;

        const ext = path.extname(fileName).toLowerCase();
        if (ext === '.js') {
            const code = await fsp.readFile(fullPath, 'utf8');
            const importPatterns = [
                /(?:from|import)\s*\(?\s*["']\.\/([^"']+\.js)["']/g,
                /["']\.\/([A-Za-z0-9._-]+\.(?:js|css|png|jpg|jpeg|webp|avif|svg))["']/g,
            ];
            for (const re of importPatterns) {
                let m;
                while ((m = re.exec(code)) !== null) {
                    const dep = m[1].split('/').pop();
                    if (dep && !visited.has(dep)) queue.push(dep);
                }
            }
        } else if (ext === '.css') {
            const css = await fsp.readFile(fullPath, 'utf8');
            const urlRe = /url\(["']?\.\/([^"')?#]+)["']?\)/g;
            let m;
            while ((m = urlRe.exec(css)) !== null) {
                const dep = m[1].split('/').pop();
                if (dep && !visited.has(dep)) queue.push(dep);
            }
        }
    }

    // Add WebP/AVIF variants and shared CMS fallback images
    for (const baseImg of SHARED_HOME_IMAGE_ASSETS) {
        visited.add(baseImg);
    }
    for (const item of [...visited]) {
        const ext = path.extname(item).toLowerCase();
        if (['.png', '.jpg', '.jpeg'].includes(ext)) {
            const stem = item.slice(0, -ext.length);
            visited.add(`${stem}.webp`);
            visited.add(`${stem}.avif`);
        }
    }

    return visited;
}

function adaptHtmlForStandaloneHome(rawHtml) {
    let out = rawHtml;
    out = out.replace(/window\.XIVIG_ROOT\s*=\s*["']\.\.\/["'];/g, 'window.XIVIG_ROOT = "./";');
    out = out.replace(/data-portal-base=["']\.\.\/["']/g, `data-portal-base="${CANONICAL_PORTAL_ORIGIN}"`);
    out = out.replace(/(["'])\.\.\/assets\//g, '$1./assets/');
    out = out.replace(/(["'])\.\.\/data\//g, '$1./data/');
    out = out.replace(/href=(["'])\.\.\/documentation\/index\.html(#[^"']*)?(["'])/gi, `href=$1${CANONICAL_PORTAL_ORIGIN}documentation/$2$3`);
    out = out.replace(/href=(["'])\.\.\/([A-Za-z0-9_-]+\.html(?:[?#][^"']*)?)(["'])/gi, `href=$1${CANONICAL_PORTAL_ORIGIN}$2$3`);
    return out;
}

export async function generateHomeSite({ distDir = defaultDistDir, outDir = defaultOutDir } = {}) {
    const distHomeDir = path.join(distDir, 'home');
    const distAssetsDir = path.join(distDir, 'assets');
    const distDataDir = path.join(distDir, 'data');

    if (!fs.existsSync(path.join(distHomeDir, 'index.html'))) {
        throw new Error(`Compiled dist/home/ directory not found at "${distHomeDir}". Run "npm run build" first.`);
    }

    const htmlFiles = (await fsp.readdir(distHomeDir))
        .filter((name) => name.endsWith('.html'))
        .sort();

    if (htmlFiles.length === 0) {
        throw new Error(`No compiled HTML pages found in "${distHomeDir}".`);
    }

    await fsp.rm(outDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 });
    await Promise.all([
        fsp.mkdir(path.join(outDir, 'assets'), { recursive: true }),
        fsp.mkdir(path.join(outDir, 'data'), { recursive: true }),
    ]);

    const initialAssets = new Set(['home.classic.js', 'static-data.js']);
    const rawHtmlByFile = new Map();

    for (const fileName of htmlFiles) {
        const rawHtml = await fsp.readFile(path.join(distHomeDir, fileName), 'utf8');
        rawHtmlByFile.set(fileName, rawHtml);
        for (const asset of collectReferencedAssetsFromHtml(rawHtml)) {
            initialAssets.add(asset);
        }
    }

    const requiredAssets = await collectTransitiveAssetFiles(distAssetsDir, initialAssets);
    for (const assetName of requiredAssets) {
        const srcAsset = path.join(distAssetsDir, assetName);
        if (fs.existsSync(srcAsset) && fs.statSync(srcAsset).isFile()) {
            await fsp.copyFile(srcAsset, path.join(outDir, 'assets', assetName));
        }
    }

    if (fs.existsSync(path.join(distDataDir, 'static-data.js'))) {
        await fsp.copyFile(path.join(distDataDir, 'static-data.js'), path.join(outDir, 'data', 'static-data.js'));
    }
    await fsp.writeFile(path.join(outDir, 'data', 'routes-manifest.json'), JSON.stringify(htmlFiles, null, 2), 'utf8');

    for (const [fileName, rawHtml] of rawHtmlByFile.entries()) {
        const adapted = adaptHtmlForStandaloneHome(rawHtml);
        await fsp.writeFile(path.join(outDir, fileName), adapted, 'utf8');
    }

    const pkgMeta = getPackageMeta(rootDir);
    const builtAt = await resolveBuildTimestamp(rootDir);
    const today = builtAt.slice(0, 10);
    const sitemapEntries = htmlFiles
        .map((page) => `  <url><loc>${CANONICAL_PORTAL_ORIGIN}home/${page}</loc><lastmod>${today}</lastmod></url>`)
        .join('\n');
    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries}\n</urlset>\n`;

    const manifest = {
        name: 'xivig-brand-home',
        version: pkgMeta.version,
        generatedAt: builtAt,
        pagesCount: htmlFiles.length,
        pages: htmlFiles,
    };

    await Promise.all([
        fsp.writeFile(path.join(outDir, '.nojekyll'), '', 'utf8'),
        fsp.writeFile(path.join(outDir, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${CANONICAL_PORTAL_ORIGIN}home/sitemap.xml\n`, 'utf8'),
        fsp.writeFile(path.join(outDir, 'sitemap.xml'), sitemapXml, 'utf8'),
        fsp.writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8'),
    ]);

    const check = await validateDirectory(outDir, { checkAssets: true });
    if (check.brokenLinks.length > 0 || check.brokenAssets.length > 0 || check.missingAlt.length > 0 || check.unsecuredLinks.length > 0) {
        throw new Error(
            `Quality gate failed for home/: brokenLinks=${check.brokenLinks.length}, brokenAssets=${check.brokenAssets.length}, missingAlt=${check.missingAlt.length}, unsecuredLinks=${check.unsecuredLinks.length}`
        );
    }

    return manifest;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    generateHomeSite()
        .then((manifest) => {
            console.log(`🏠 Generated standalone XIVIG multi-page brand site in home/ (${manifest.pagesCount} pages).`);
            process.exit(0);
        })
        .catch((err) => {
            console.error('❌ Home brand site generation failed:', err);
            process.exit(1);
        });
}
