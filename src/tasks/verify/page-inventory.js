import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../..');

function extractTitleAndLayout(rawHtml) {
    const titleMatch = rawHtml.match(/\btitle=["']([^"']+)["']/i) || rawHtml.match(/<title>([^<]+)<\/title>/i);
    const layoutMatch = rawHtml.match(/\{\{#>\s*([a-z0-9_-]+)/i);
    const parentMatch = rawHtml.match(/\bparentTitle=["']([^"']+)["']/i);
    return {
        title: titleMatch ? titleMatch[1].trim() : 'Untitled',
        layout: layoutMatch ? layoutMatch[1].trim() : 'standalone',
        parentCategory: parentMatch ? parentMatch[1].trim() : 'Core',
    };
}

export async function generatePageInventory(options = {}) {
    const srcRoot = path.resolve(options.srcDir || path.join(rootDir, 'src'));
    const distRoot = path.resolve(options.distDir || path.join(rootDir, 'dist'));
    const pagesRoot = path.join(srcRoot, 'pages');

    const sourceFiles = [];
    const indexSrc = path.join(srcRoot, 'index.html');
    if (fs.existsSync(indexSrc)) {
        sourceFiles.push({ file: indexSrc, rel: 'index.html', domain: 'dashboard' });
    }

    async function walk(dir) {
        if (!fs.existsSync(dir)) return;
        const entries = await fsp.readdir(dir, { withFileTypes: true });
        for (const entry of entries) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                await walk(full);
            } else if (entry.name.endsWith('.html')) {
                const relFromPages = path.relative(pagesRoot, full).replace(/\\/g, '/');
                const domain = relFromPages.includes('/') ? relFromPages.split('/')[0] : 'root';
                sourceFiles.push({ file: full, rel: relFromPages, domain });
            }
        }
    }

    await walk(pagesRoot);

    const inventory = [];
    for (const item of sourceFiles) {
        const raw = await fsp.readFile(item.file, 'utf8');
        const meta = extractTitleAndLayout(raw);
        const compiledName = path.basename(item.file);
        const compiledExists = fs.existsSync(path.join(distRoot, compiledName));
        inventory.push({
            route: compiledName,
            sourcePath: path.relative(rootDir, item.file).replace(/\\/g, '/'),
            domain: item.domain,
            title: meta.title,
            layout: meta.layout,
            parentCategory: meta.parentCategory,
            compiledInDist: compiledExists,
        });
    }

    inventory.sort((a, b) => a.route.localeCompare(b.route));

    const payload = {
        generatedAt: new Date().toISOString(),
        totalSourcePages: inventory.length,
        compiledPagesMatched: inventory.filter((p) => p.compiledInDist).length,
        domains: Array.from(new Set(inventory.map((p) => p.domain))).sort(),
        pages: inventory,
    };

    const publicOut = path.join(srcRoot, 'public/data/page-inventory.json');
    await fsp.mkdir(path.dirname(publicOut), { recursive: true });
    await fsp.writeFile(publicOut, JSON.stringify(payload, null, 2), 'utf8');

    const distDataDir = path.join(distRoot, 'data');
    if (fs.existsSync(distDataDir)) {
        await fsp.writeFile(path.join(distDataDir, 'page-inventory.json'), JSON.stringify(payload, null, 2), 'utf8');
    }

    return payload;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    generatePageInventory()
        .then((res) => {
            console.log(`📋 Verified Page Inventory: ${res.totalSourcePages} source pages indexed (${res.compiledPagesMatched} matched in dist/).`);
            process.exit(0);
        })
        .catch((err) => {
            console.error('Inventory generation failed:', err);
            process.exit(1);
        });
}
