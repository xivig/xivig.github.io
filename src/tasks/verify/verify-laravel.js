import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { generateLaravelFromDist } from '../laravel/generate.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultRootDir = path.resolve(__dirname, '../../..');
const execFileAsync = promisify(execFile);

async function collectFilesByExt(dir, extList) {
    const out = [];
    if (!fs.existsSync(dir)) return out;
    const entries = await fsp.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            out.push(...await collectFilesByExt(full, extList));
        } else if (entry.isFile() && extList.some((ext) => entry.name.endsWith(ext))) {
            out.push(full);
        }
    }
    return out;
}

async function detectPhpBinary() {
    try {
        const { stdout } = await execFileAsync('php', ['-r', 'echo PHP_VERSION;'], { timeout: 10_000 });
        return { available: true, version: stdout.trim() };
    } catch {
        return { available: false, version: null };
    }
}

/**
 * Generates and audits Laravel Blade + PHP scaffold integrity:
 * - php -l syntax validation on all generated PHP files
 * - php -r execution check of config/xivig_views.php
 * - Blade @extends / @include / @section / @push balance & public/ asset verification
 */
export async function verifyLaravelIntegration({
    projectRoot = defaultRootDir,
    sourceDir = 'dist',
    outputDir = 'laravel-generated',
    requirePhp = false,
} = {}) {
    const manifest = await generateLaravelFromDist({ sourceDir, outputDir });
    const outAbs = path.resolve(projectRoot, outputDir);
    const viewsDir = path.join(outAbs, 'resources/views');
    const publicDir = path.join(outAbs, 'public');

    const phpInfo = await detectPhpBinary();
    if (!phpInfo.available && requirePhp) {
        throw new Error('PHP CLI binary is required for --require-php verification but was not found on PATH.');
    }

    const phpFiles = (await collectFilesByExt(outAbs, ['.php'])).filter((f) => !f.endsWith('.blade.php'));
    let phpLintedCount = 0;

    if (phpInfo.available) {
        for (const phpFile of phpFiles) {
            const { stdout, stderr } = await execFileAsync('php', ['-l', phpFile], { timeout: 15_000 });
            if (!String(stdout + stderr).includes('No syntax errors detected')) {
                throw new Error(`php -l failed on ${path.relative(outAbs, phpFile)}: ${stdout} ${stderr}`);
            }
            phpLintedCount += 1;
        }

        // Execute config/xivig_views.php directly via PHP CLI to validate map keys and values
        const configPathPhp = path.join(outAbs, 'config/xivig_views.php').replace(/\\/g, '/');
        const { stdout: viewsJson } = await execFileAsync(
            'php',
            ['-r', `$map = require '${configPathPhp}'; echo json_encode($map, JSON_THROW_ON_ERROR);`],
            { timeout: 15_000, maxBuffer: 4 * 1024 * 1024 }
        );
        const phpMap = JSON.parse(viewsJson);
        for (const [slug, viewDotName] of Object.entries(phpMap)) {
            const relBlade = `${viewDotName.replace(/\./g, '/')}.blade.php`;
            if (!fs.existsSync(path.join(viewsDir, relBlade))) {
                throw new Error(`config/xivig_views.php route "${slug}" -> "${viewDotName}" missing view ${relBlade}`);
            }
        }
    }

    // Validate all generated Blade templates for @extends, @include, block balance & asset() existence
    const bladeFiles = await collectFilesByExt(viewsDir, ['.blade.php']);
    const assetPathsChecked = new Set();

    for (const bladeFile of bladeFiles) {
        const rel = path.relative(viewsDir, bladeFile).replace(/\\/g, '/');
        const text = await fsp.readFile(bladeFile, 'utf8');

        for (const m of text.matchAll(/@extends\(\s*['"]([^'"]+)['"]\s*\)/g)) {
            const target = path.join(viewsDir, `${m[1].replace(/\./g, '/')}.blade.php`);
            if (!fs.existsSync(target)) {
                throw new Error(`${rel}: @extends('${m[1]}') missing target template`);
            }
        }

        for (const m of text.matchAll(/@include\(\s*['"]([^'"]+)['"]\s*\)/g)) {
            const target = path.join(viewsDir, `${m[1].replace(/\./g, '/')}.blade.php`);
            if (!fs.existsSync(target)) {
                throw new Error(`${rel}: @include('${m[1]}') missing partial template`);
            }
        }

        // Count multiline @section('name') blocks (exclude inline @section('name', 'val'))
        const blockSections = [...text.matchAll(/@section\(\s*['"][^'"]+['"]\s*\)/g)].length;
        const endSections = [...text.matchAll(/@endsection\b/g)].length;
        if (blockSections !== endSections) {
            throw new Error(`${rel}: Unbalanced @section (${blockSections}) vs @endsection (${endSections})`);
        }

        const pushes = [...text.matchAll(/@push\(/g)].length;
        const endPushes = [...text.matchAll(/@endpush\b/g)].length;
        if (pushes !== endPushes) {
            throw new Error(`${rel}: Unbalanced @push (${pushes}) vs @endpush (${endPushes})`);
        }

        for (const m of text.matchAll(/\{\{\s*asset\(\s*['"]([^'"]+)['"]\s*\)\s*\}\}/g)) {
            const assetRel = m[1].replace(/^\/+/, '');
            if (!fs.existsSync(path.join(publicDir, assetRel))) {
                throw new Error(`${rel}: asset('${assetRel}') missing in ${outputDir}/public/`);
            }
            assetPathsChecked.add(assetRel);
        }
    }

    return {
        viewsCount: manifest.viewsCount,
        bladeFilesChecked: bladeFiles.length,
        phpVersion: phpInfo.version,
        phpFilesLinted: phpLintedCount,
        uniqueAssetsVerified: assetPathsChecked.size,
    };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    const requirePhp = process.argv.includes('--require-php');
    verifyLaravelIntegration({ requirePhp })
        .then((res) => {
            console.log(
                `✅ Laravel integration gate passed (${res.viewsCount} views, ${res.bladeFilesChecked} Blade templates, ${res.phpFilesLinted} PHP files linted${res.phpVersion ? ` via PHP ${res.phpVersion}` : ''}, ${res.uniqueAssetsVerified} public assets verified).`
            );
            process.exit(0);
        })
        .catch((err) => {
            console.error('❌ Laravel integration gate failed:', err.message || err);
            process.exit(1);
        });
}
