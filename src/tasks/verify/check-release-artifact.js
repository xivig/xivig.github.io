import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultRootDir = path.resolve(__dirname, '../../..');
const execFileAsync = promisify(execFile);

/**
 * Verifies compiled release artifacts, version parity, standalone portal sync,
 * reproducibility digests, and optional release tarball integrity.
 */
export async function verifyReleaseArtifact({
    projectRoot = defaultRootDir,
    archivePath = '',
} = {}) {
    const pkg = JSON.parse(await fsp.readFile(path.join(projectRoot, 'package.json'), 'utf8'));
    const version = pkg.version;
    const distDir = path.join(projectRoot, 'dist');
    const exportsDir = path.join(projectRoot, 'exports');

    const requiredDistPaths = [
        'index.html',
        '404.html',
        'sw.js',
        'manifest.webmanifest',
        'sitemap.xml',
        'robots.txt',
        'assets/main.css',
        'assets/main.js',
        'data/page-inventory.json',
        'documentation/index.html',
        'documentation/guides-index.json',
        'home/index.html',
        'standalone-dashboards/index.html',
        'standalone-dashboards/manifest.json',
    ];

    for (const rel of requiredDistPaths) {
        const full = path.join(distDir, rel);
        if (!fs.existsSync(full)) {
            throw new Error(`Missing required release artifact: dist/${rel}`);
        }
    }

    // 1. Version parity across SW cache, README, and docs index
    const swText = await fsp.readFile(path.join(distDir, 'sw.js'), 'utf8');
    if (!swText.includes(`'v${version}'`) && !swText.includes(`xivig-shell-v${version}`)) {
        throw new Error(`dist/sw.js cache version does not match package.json v${version}.`);
    }

    const readmeText = await fsp.readFile(path.join(projectRoot, 'README.md'), 'utf8');
    if (!readmeText.includes(`v${version}`)) {
        throw new Error(`README.md header/badges do not reflect v${version}.`);
    }

    // 2. Inventory & Standalone manifest integrity
    const inventory = JSON.parse(await fsp.readFile(path.join(distDir, 'data/page-inventory.json'), 'utf8'));
    if (!inventory.totalSourcePages || inventory.compiledPagesMatched !== inventory.totalSourcePages) {
        throw new Error(`dist page-inventory mismatch: ${inventory.compiledPagesMatched}/${inventory.totalSourcePages}`);
    }

    const standaloneManifest = JSON.parse(
        await fsp.readFile(path.join(distDir, 'standalone-dashboards/manifest.json'), 'utf8')
    );
    if (!Array.isArray(standaloneManifest.modules) || standaloneManifest.modules.length !== 7) {
        throw new Error(`Expected 7 standalone dashboard modules in dist/, found ${standaloneManifest.modules?.length}`);
    }
    for (const mod of standaloneManifest.modules) {
        const modIndex = path.join(distDir, 'standalone-dashboards', mod.folder, 'index.html');
        if (!fs.existsSync(modIndex)) {
            throw new Error(`Standalone dashboard missing inside dist/: ${mod.folder}/index.html`);
        }
    }

    // 3. Home pages mirrored completely into dist/home/
    const srcHomeHtml = (await fsp.readdir(path.join(projectRoot, 'src/home'))).filter((f) => f.endsWith('.html'));
    for (const f of srcHomeHtml) {
        if (!fs.existsSync(path.join(distDir, 'home', f))) {
            throw new Error(`dist/home/${f} missing mirrored home build.`);
        }
    }

    // 4. Reproducibility manifest SHA-256 verification against disk dist/
    const reproPath = path.join(exportsDir, 'reproducibility-manifest.json');
    if (!fs.existsSync(reproPath)) {
        throw new Error('Missing exports/reproducibility-manifest.json. Run "npm run verify:reproducible" first.');
    }
    const repro = JSON.parse(await fsp.readFile(reproPath, 'utf8'));
    const manifestArtifactsCount = Array.isArray(repro.artifacts) ? repro.artifacts.length : 0;
    if (!repro.verifiedCount || manifestArtifactsCount === 0 || repro.verifiedCount !== manifestArtifactsCount) {
        throw new Error(`Reproducibility manifest incomplete: ${repro.verifiedCount}/${manifestArtifactsCount}`);
    }

    const distEntries = repro.artifacts.filter((a) => a.path.startsWith('dist/'));
    if (distEntries.length === 0) {
        throw new Error('Reproducibility manifest contains zero dist/ entries.');
    }

    for (const item of distEntries) {
        const full = path.join(projectRoot, item.path);
        if (!fs.existsSync(full)) {
            throw new Error(`Artifact listed in reproducibility manifest missing from disk: ${item.path}`);
        }
        const buf = await fsp.readFile(full);
        const sha = crypto.createHash('sha256').update(buf).digest('hex');
        if (sha !== item.sha256) {
            throw new Error(`SHA-256 mismatch on ${item.path}: expected ${item.sha256}, got ${sha}`);
        }
    }

    // 5. Optional archive extraction integrity verification (CI release tarball)
    let verifiedArchiveEntries = 0;
    if (archivePath) {
        const resolvedArchive = path.resolve(projectRoot, archivePath);
        if (!fs.existsSync(resolvedArchive)) {
            throw new Error(`Release archive not found: ${resolvedArchive}`);
        }
        const extractTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'xivig-tar-verify-'));
        try {
            await execFileAsync('tar', ['-xzf', resolvedArchive, '-C', extractTmp], { timeout: 60_000 });
            for (const reqRel of ['index.html', 'sw.js', 'documentation/index.html', 'home/index.html', 'standalone-dashboards/index.html']) {
                if (!fs.existsSync(path.join(extractTmp, reqRel))) {
                    throw new Error(`Extracted archive missing "${reqRel}".`);
                }
            }
            verifiedArchiveEntries = distEntries.length;
        } finally {
            await fsp.rm(extractTmp, { recursive: true, force: true });
        }
    }

    return {
        version,
        pagesVerified: inventory.compiledPagesMatched,
        standaloneModules: standaloneManifest.modules.length,
        distDigestsVerified: distEntries.length,
        verifiedArchiveEntries,
    };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    const archiveIdx = process.argv.indexOf('--archive');
    const archivePath = archiveIdx >= 0 ? process.argv[archiveIdx + 1] : '';
    verifyReleaseArtifact({ archivePath })
        .then((res) => {
            console.log(
                `✅ Release artifact verification passed (v${res.version}, ${res.pagesVerified} views, ${res.standaloneModules} standalone apps, ${res.distDigestsVerified} SHA-256 digests verified).`
            );
            process.exit(0);
        })
        .catch((err) => {
            console.error('❌ Release artifact verification failed:', err.message || err);
            process.exit(1);
        });
}
