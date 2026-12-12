import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { scanSourcePages } from '../lib/page-router.js';
import { getPackageMeta, resolveBuildTimestamp } from '../lib/build-meta.js';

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

export function formatPageInventoryReadmeLine(payload) {
    return `- **Automated Quality, A11y & Inventory Matrix**: Verified \`${payload.compiledPagesMatched}/${payload.totalSourcePages}\` compiled HTML views across \`${payload.domains.length}\` domains (\`page-inventory.json\`), Playwright E2E/responsive/WCAG/visual-regression/standalone gates (\`npm run test:e2e\`), unit & license checks (\`npm test\`, \`npm run audit:license\`), and GitHub Actions CI/CD (\`.github/workflows/deploy.yml\`, \`.github/workflows/security.yml\`).`;
}

export async function syncReadmePageInventory(payload, targetReadmePath = path.join(rootDir, 'README.md')) {
    if (!fs.existsSync(targetReadmePath)) return false;
    const raw = await fsp.readFile(targetReadmePath, 'utf8');
    const startMarker = '<!-- PAGE_INVENTORY:START -->';
    const endMarker = '<!-- PAGE_INVENTORY:END -->';
    const startIdx = raw.indexOf(startMarker);
    const endIdx = raw.indexOf(endMarker);
    if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) return false;
    const generated = `${startMarker}\n${formatPageInventoryReadmeLine(payload)}\n${endMarker}`;
    const next = raw.slice(0, startIdx) + generated + raw.slice(endIdx + endMarker.length);
    if (next !== raw) {
        await fsp.writeFile(targetReadmePath, next, 'utf8');
    }
    return true;
}

export async function generatePageInventory(options = {}) {
    const srcRoot = path.resolve(options.srcDir || path.join(rootDir, 'src'));
    const distRoot = path.resolve(options.distDir || path.join(rootDir, 'dist'));
    const sourceFiles = scanSourcePages(srcRoot);

    const inventory = [];
    for (const item of sourceFiles) {
        const raw = await fsp.readFile(item.fullPath, 'utf8');
        const meta = extractTitleAndLayout(raw);
        const compiledExists = fs.existsSync(path.join(distRoot, item.basename));
        inventory.push({
            route: item.basename,
            sourcePath: path.relative(rootDir, item.fullPath).replace(/\\/g, '/'),
            domain: item.domain,
            title: meta.title,
            layout: meta.layout,
            parentCategory: meta.parentCategory,
            compiledInDist: compiledExists,
        });
    }

    inventory.sort((a, b) => a.route.localeCompare(b.route));
    const pkgMeta = getPackageMeta(rootDir);
    const generatedAt = await resolveBuildTimestamp(rootDir);

    const payload = {
        version: pkgMeta.version,
        generatedAt,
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

    if (options.syncReadme !== false && srcRoot === path.resolve(path.join(rootDir, 'src'))) {
        await syncReadmePageInventory(payload);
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
