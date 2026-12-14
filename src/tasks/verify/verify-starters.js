import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createStarter, STARTER_CATALOG } from '../starter/create.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultRootDir = path.resolve(__dirname, '../../..');
const execFileAsync = promisify(execFile);

async function runNpm(cwd, args, timeout = 180_000) {
    const execOpts = {
        cwd,
        timeout,
        maxBuffer: 16 * 1024 * 1024,
        env: { ...process.env, NODE_ENV: 'development' },
    };
    if (process.env.npm_execpath && fs.existsSync(process.env.npm_execpath)) {
        return execFileAsync(process.execPath, [process.env.npm_execpath, ...args], execOpts);
    }
    if (process.platform === 'win32') {
        return execFileAsync('cmd.exe', ['/d', '/s', '/c', `npm ${args.join(' ')}`], execOpts);
    }
    return execFileAsync('npm', args, execOpts);
}

async function assertStarterDistValid(starterDir, starterId) {
    const distDir = path.join(starterDir, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    if (!fs.existsSync(indexHtml)) {
        throw new Error(`Starter "${starterId}" build did not emit dist/index.html.`);
    }

    const assetsDir = path.join(distDir, 'assets');
    if (!fs.existsSync(assetsDir)) {
        throw new Error(`Starter "${starterId}" build did not emit dist/assets/.`);
    }
    const assets = await fsp.readdir(assetsDir);
    if (!assets.some((f) => f.endsWith('.js')) || !assets.some((f) => f.endsWith('.css'))) {
        throw new Error(`Starter "${starterId}" dist/assets/ must include both .js and .css bundles.`);
    }

    const htmlFiles = (await fsp.readdir(distDir)).filter((f) => f.endsWith('.html'));
    const refRegex = /\b(?:src|href)=["'](\.\/assets\/[^"'?#]+|assets\/[^"'?#]+)["']/gi;

    for (const file of htmlFiles) {
        const html = await fsp.readFile(path.join(distDir, file), 'utf8');
        let match;
        refRegex.lastIndex = 0;
        while ((match = refRegex.exec(html)) !== null) {
            const relAsset = match[1].replace(/^\.\//, '');
            const resolvedAsset = path.join(distDir, relAsset);
            if (!fs.existsSync(resolvedAsset)) {
                throw new Error(`Starter "${starterId}" ${file} references missing built asset: ${relAsset}`);
            }
        }
        if (html.includes('../../src') || html.includes('../src/')) {
            throw new Error(`Starter "${starterId}" ${file} leaked parent repository relative path.`);
        }
    }

    return {
        starterId,
        htmlCount: htmlFiles.length,
        assetCount: assets.length,
    };
}

/**
 * Verifies every starter template scaffolds cleanly into an isolated temp directory,
 * installs dependencies independently (`npm install`), and passes `npm run build`.
 */
export async function verifyAllStarters({ projectRoot = defaultRootDir } = {}) {
    const tmpRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'xivig-starter-e2e-install-'));
    const results = [];

    try {
        for (const meta of STARTER_CATALOG) {
            const targetDir = path.join(tmpRoot, `isolated-${meta.id}`);
            console.log(`🌱 Starter Gate [${meta.id}]: Scaffolding into isolated directory...`);
            await createStarter({
                template: meta.id,
                targetDir,
                rootDir: projectRoot,
            });

            console.log(`📦 Starter Gate [${meta.id}]: Installing isolated npm dependencies...`);
            await runNpm(targetDir, ['install', '--prefer-offline', '--no-audit', '--no-fund']);

            console.log(`⚡ Starter Gate [${meta.id}]: Running starter production build...`);
            await runNpm(targetDir, ['run', 'build']);

            const check = await assertStarterDistValid(targetDir, meta.id);
            results.push(check);
            console.log(`   ✔ ${meta.id}: ${check.htmlCount} HTML file(s), ${check.assetCount} asset(s) built cleanly.`);
        }
    } finally {
        await fsp.rm(tmpRoot, { recursive: true, force: true, maxRetries: 4, retryDelay: 120 });
    }

    return results;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    verifyAllStarters()
        .then((results) => {
            console.log(`✅ Starter installation gate passed for all ${results.length} templates.`);
            process.exit(0);
        })
        .catch((err) => {
            console.error('❌ Starter installation gate failed:', err.message || err);
            process.exit(1);
        });
}
