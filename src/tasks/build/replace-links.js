import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

/**
 * Reliable async write with retry for transient Windows file locks.
 */
async function safeWriteFile(filePath, data) {
    for (let i = 0; i < 6; i += 1) {
        try {
            await fsp.writeFile(filePath, data, 'utf8');
            return;
        } catch (err) {
            if (i === 5) {
                fs.writeFileSync(filePath, data, 'utf8');
                return;
            }
            await new Promise((r) => setTimeout(r, 150 * (i + 1)));
        }
    }
}

/**
 * Computes a short SHA-256 content hash for cache-busting compiled assets.
 */
function getContentDigest(filePath) {
    try {
        if (!fs.existsSync(filePath)) return 'v3';
        const buf = fs.readFileSync(filePath);
        return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);
    } catch {
        return 'v3';
    }
}

/**
 * Fast recursive scan for authored HTML files, skipping compiled vendor/assets/shim dirs.
 */
async function getHtmlFiles(dir) {
    const results = [];
    if (!fs.existsSync(dir)) return results;
    const items = await fsp.readdir(dir, { withFileTypes: true });
    for (const item of items) {
        const filepath = path.join(dir, item.name);
        if (item.isDirectory()) {
            if (['plugins', 'node_modules', '.git', 'assets', 'pages', 'app', 'guides'].includes(item.name)) {
                continue;
            }
            results.push(...await getHtmlFiles(filepath));
        } else if (item.name.endsWith('.html')) {
            results.push(filepath);
        }
    }
    return results;
}

/**
 * Runs async worker tasks with bounded concurrency.
 */
async function runBatched(items, limit, worker) {
    for (let i = 0; i < items.length; i += limit) {
        await Promise.all(items.slice(i, i + limit).map(worker));
    }
}

/**
 * Normalizes links, relative asset paths, and content-hashed stylesheet URLs in parallel.
 * @param {string} folder Root folder to process (e.g. './.build-stage' or './docs')
 */
export async function fixLinks(folder) {
    const rootDir = path.resolve(folder);
    console.log(`🛠️  Refining links in: ${path.basename(rootDir)}/`);

    const cssDigest = getContentDigest(path.join(rootDir, 'assets', 'main.css'));
    const htmlFiles = await getHtmlFiles(rootDir);

    await runBatched(htmlFiles, 16, async (file) => {
        let content = await fsp.readFile(file, 'utf8');
        const origContent = content;

        content = content.replace(/<script>\s*window\.XIVIG_ROOT\s*=\s*["'][^"']*["'];\s*<\/script>\s*/g, '');
        const relDir = path.relative(rootDir, path.dirname(file)).replace(/\\/g, '/');
        const isNestedDoc = relDir.startsWith('documentation');
        const isHomeSubdir = relDir === 'home' || relDir.startsWith('home/');
        const rootVar = (isNestedDoc || isHomeSubdir) ? '../' : './';
        const rootScript = `<script>window.XIVIG_ROOT = "${rootVar}";</script>`;
        if (content.includes('<head>')) {
            content = content.replace('<head>', `<head>\n    ${rootScript}`);
        } else {
            content = `${rootScript}\n${content}`;
        }

        content = content.replace(/ecommerce-order-edit\.html/g, 'edit-order.html');
        content = content.replace(/summernote-editor\.html/g, 'quill-editor.html');
        content = content.replace(/ecommerce-ecommerce-product-detail\.html/g, 'ecommerce-product-detail.html');
        content = content.replace(/(?<!ecommerce-)product-detail\.html/g, 'ecommerce-product-detail.html');
        content = content.replace(/pipeline\.html/g, 'build-history.html');
        content = content.replace(/(?<!releases\.)release\.html/g, 'releases.html');
        content = content.replace(/(['"])\/?(?:app\/src\/images|src\/assets\/images|assets\/images|assets)\/product\.jpg\1/g, `$1${rootVar}assets/product-01.jpg$1`);

        content = content.replace(/(href|src|data-src|poster)=(['"])(?:\.\.\/)+assets\/([^'"]*)(['"])/g, `$1=$2${rootVar}assets/$3$4`);
        content = content.replace(/(href|src|data-src|poster)=(['"])(?:\/app\/src\/images\/|\/src\/assets\/images\/|\/assets\/images\/|(?:\.\.\/)+images\/|\/images\/|app\/src\/images\/|src\/assets\/images\/|assets\/images\/)([^'"]*)(['"])/g, `$1=$2${rootVar}assets/$3$4`);
        content = content.replace(/(href|src|data-src|poster)=(['"])\/assets\/([^'"]*)(['"])/g, `$1=$2${rootVar}assets/$3$4`);
        content = content.replace(/(href|src|data-src|poster)=(['"])(?:(?:\.\.\/)+plugins\/|\/plugins\/)([^'"]*)(['"])/g, `$1=$2${rootVar}plugins/$3$4`);
        content = content.replace(/(href|src|data-src|poster)=(['"])(?:(?:\.\.\/)+data\/|\/data\/)([^'"]*)(['"])/g, `$1=$2${rootVar}data/$3$4`);

        content = content.replace(/href=(['"])(?:(?:\.\.\/)*(?:app\/)?pages\/.*\/|(?:\.\.\/)*(?:app\/)?pages\/|\/(?:app\/)?pages\/.*\/|\/(?:app\/)?pages\/)([^/'"]+\.html)(#[^'"]*)?(['"])/g, `href=$1${rootVar}$2$3$4`);
        content = content.replace(/href=(['"])\/index\.html(#[^'"]*)?(['"])/g, `href=$1${rootVar}index.html$2$3`);

        content = content.replace(/\/\.\//g, '/');
        content = content.replace(/\.\/\.\//g, './');
        content = content.replace(/(href)=(['"])(?:\.\/|\.\.\/)?assets\/main\.css(?:\?[^'"]*)?(['"])/g, `$1=$2${rootVar}assets/main.css?v=${cssDigest}$3`);

        // 1. Strip crossorigin from local stylesheet links so file:// double-click loads CSS cleanly
        content = content.replace(/<link\b[^>]*\bhref=["'](?:\.\/|\.\.\/)assets\/[^"']+\.css(?:\?[^"']*)?["'][^>]*>/gi, (tag) =>
            tag.replace(/\s+crossorigin(?:=["'][^"']*["'])?/gi, '')
        );

        // Ensure video-player.html links vendor-plyr.css cleanly for file:// and HTTP
        if (path.basename(file) === 'video-player.html' && !content.includes('vendor-plyr.css')) {
            content = content.replace('</head>', `    <link rel="stylesheet" href="./assets/vendor-plyr.css">\n</head>`);
        }

        // 2. Preserve modulepreload hints (with normalized path & no crossorigin) and replace ES module script tags with dual-mode loader
        const moduleSrcs = [];
        content = content.replace(/<link\b([^>]*\brel=["']modulepreload["'][^>]*)>/gi, (match, attrs) => {
            const hrefMatch = attrs.match(/\bhref=["']([^"']+)["']/i);
            if (!hrefMatch) return match;
            const rawHref = hrefMatch[1];
            const normalizedHref = rawHref.startsWith('/assets/')
                ? rawHref.replace(/^\/assets\//, `${rootVar}assets/`)
                : rawHref;
            const cleanedAttrs = attrs
                .replace(/\s+crossorigin(?:=["'][^"']*["'])?/gi, '')
                .replace(/\bhref=["'][^"']+["']/i, `href="${normalizedHref}"`);
            return `<link${cleanedAttrs}>`;
        });
        content = content.replace(/<script\b[^>]*\btype=["']module["'][^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>\s*/gi, (match, src) => {
            if (src.startsWith('./assets/') || src.startsWith('../assets/') || src.startsWith('/assets/')) {
                moduleSrcs.push(src.replace(/^\/assets\//, `${rootVar}assets/`));
                return '';
            }
            return match;
        });

        if (moduleSrcs.length > 0) {
            let classicEntry = `${rootVar}assets/main.classic.js`;
            if (moduleSrcs.some((s) => /\/auth\.js(?:$|\?)/.test(s))) {
                classicEntry = `${rootVar}assets/auth.classic.js`;
            } else if (moduleSrcs.some((s) => /\/home\.js(?:$|\?)/.test(s))) {
                classicEntry = `${rootVar}assets/home.classic.js`;
            }

            const dualLoader =
                `<script>(function(){` +
                `var list=window.location.protocol==="file:"?[${JSON.stringify(`${rootVar}data/static-data.js`)},${JSON.stringify(classicEntry)}]:${JSON.stringify(moduleSrcs)};` +
                `var target=document.body||document.head;` +
                `for(var i=0;i<list.length;i++){` +
                `var s=document.createElement("script");` +
                `if(window.location.protocol!=="file:"){s.type="module";s.crossOrigin="";}` +
                `s.src=list[i];s.async=false;s.defer=true;target.appendChild(s);` +
                `}` +
                `})();</script>`;

            if (content.includes('</body>')) {
                content = content.replace('</body>', `    ${dualLoader}\n</body>`);
            } else if (content.includes('</head>')) {
                content = content.replace('</head>', `    ${dualLoader}\n</head>`);
            } else {
                content = `${content}\n${dualLoader}`;
            }
        }

        // Lazy loading & async decoding for non-shell/non-logo content images (reduces initial LCP bandwidth)
        content = content.replace(/<img\b([^>]*)>/gi, (full, attrs) => {
            if (/\bloading\s*=/i.test(attrs) || /(?:logo\.png|sidebar__logo|header__user-img|favicon|apple-touch-icon)/i.test(attrs)) {
                return /\bdecoding\s*=/i.test(attrs) ? full : `<img decoding="async"${attrs}>`;
            }
            const nextAttrs = /\bdecoding\s*=/i.test(attrs) ? attrs : ` decoding="async"${attrs}`;
            return `<img loading="lazy"${nextAttrs}>`;
        });

        // Safe HTML minification: preserves <pre>, <code>, <textarea>, <script>, <style> verbatim
        const preserved = [];
        content = content.replace(/<(pre|code|textarea|script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, (m) => {
            const idx = preserved.length;
            preserved.push(m);
            return `\u0000XV_PRESERVE_${idx}\u0000`;
        });
        content = content
            .replace(/<!--(?!\[if)[\s\S]*?-->/g, '')
            .replace(/>\s+</g, '><')
            .replace(/\s{2,}/g, ' ')
            .trim();
        content = content.replace(/\u0000XV_PRESERVE_(\d+)\u0000/g, (_m, i) => preserved[Number(i)]);

        if (content !== origContent) {
            await safeWriteFile(file, content);
        }
    });

    console.log(`✅ Links refined across ${htmlFiles.length} HTML views (cache tag: ${cssDigest}).`);
}

const isMain = process.argv[1] && (process.argv[1].endsWith('replace-links.js') || process.argv[1].includes('replace-links.js'));
if (isMain) {
    fixLinks('./docs').catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
