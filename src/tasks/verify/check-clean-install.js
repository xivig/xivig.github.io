import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { runFullBuild } from '../build/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultRootDir = path.resolve(__dirname, '../../..');
const execFileAsync = promisify(execFile);

function parseSemverMajor(raw) {
    const m = String(raw || '').trim().replace(/^v/, '').match(/^(\d+)\.(\d+)\.(\d+)/);
    return m ? { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) } : null;
}

async function runNpmVersion(projectRoot) {
    const ua = String(process.env.npm_config_user_agent || '');
    const uaMatch = ua.match(/\bnpm\/(\d+\.\d+\.\d+)/);
    if (uaMatch) return uaMatch[1];
    if (process.env.npm_execpath && fs.existsSync(process.env.npm_execpath)) {
        const { stdout } = await execFileAsync(process.execPath, [process.env.npm_execpath, '--version'], {
            cwd: projectRoot,
            timeout: 15_000,
        });
        return stdout.trim();
    }
    if (process.platform === 'win32') {
        const { stdout } = await execFileAsync('cmd.exe', ['/d', '/s', '/c', 'npm --version'], {
            cwd: projectRoot,
            timeout: 15_000,
        });
        return stdout.trim();
    }
    const { stdout } = await execFileAsync('npm', ['--version'], {
        cwd: projectRoot,
        timeout: 15_000,
    });
    return stdout.trim();
}

/**
 * Validates package.json / package-lock.json integrity, Node/npm engines,
 * and clean-state build execution without stale artifact residue.
 */
export async function verifyCleanInstall({
    projectRoot = defaultRootDir,
    checkOnly = false,
} = {}) {
    const pkgPath = path.join(projectRoot, 'package.json');
    const lockPath = path.join(projectRoot, 'package-lock.json');

    if (!fs.existsSync(pkgPath)) {
        throw new Error(`Missing package.json at ${pkgPath}`);
    }
    if (!fs.existsSync(lockPath)) {
        throw new Error(`Missing package-lock.json at ${lockPath}`);
    }

    const pkg = JSON.parse(await fsp.readFile(pkgPath, 'utf8'));
    const lock = JSON.parse(await fsp.readFile(lockPath, 'utf8'));

    if (lock.version !== pkg.version) {
        throw new Error(`Version mismatch: package.json=${pkg.version} !== package-lock.json=${lock.version}`);
    }
    if (lock.lockfileVersion !== 3) {
        throw new Error(`Expected lockfileVersion=3, found ${lock.lockfileVersion}`);
    }

    const rootPkg = lock.packages?.[''];
    if (!rootPkg || rootPkg.version !== pkg.version || rootPkg.license !== pkg.license) {
        throw new Error('package-lock.json root entry does not match package.json metadata.');
    }

    for (const section of ['dependencies', 'devDependencies']) {
        const expected = pkg[section] || {};
        const lockedRoot = rootPkg[section] || {};
        for (const [dep, range] of Object.entries(expected)) {
            if (lockedRoot[dep] !== range) {
                throw new Error(`Lockfile mismatch in ${section}.${dep}: ${lockedRoot[dep]} !== ${range}`);
            }
            const moduleEntry = lock.packages?.[`node_modules/${dep}`];
            if (!moduleEntry?.version || !moduleEntry?.integrity) {
                throw new Error(`Lockfile missing resolved version or integrity digest for "${dep}".`);
            }
        }
    }

    const nodeVer = parseSemverMajor(process.version);
    if (!nodeVer || nodeVer.major < 22) {
        throw new Error(`Node >=22.0.0 required by package engines; running ${process.version}`);
    }

    const npmOut = await runNpmVersion(projectRoot);
    const npmVer = parseSemverMajor(npmOut);
    if (!npmVer || npmVer.major < 10) {
        throw new Error(`npm >=10.0.0 required by package engines; running ${npmOut}`);
    }

    if (!fs.existsSync(path.join(projectRoot, 'node_modules/vite/package.json'))) {
        throw new Error('Root dependencies are not installed in node_modules/. Run "npm ci" first.');
    }

    if (!checkOnly) {
        const cleanTargets = ['.build-stage', 'dist', 'exports', 'laravel-generated', 'standalone-dashboards'];
        await Promise.all(
            cleanTargets.map((dir) =>
                fsp.rm(path.join(projectRoot, dir), { recursive: true, force: true, maxRetries: 4, retryDelay: 120 })
            )
        );
        for (const dir of cleanTargets) {
            if (fs.existsSync(path.join(projectRoot, dir))) {
                throw new Error(`Failed to remove "${dir}" before clean build.`);
            }
        }

        await runFullBuild();
    }

    const distDir = path.join(projectRoot, 'dist');
    const stageDir = path.join(projectRoot, '.build-stage');
    if (fs.existsSync(stageDir)) {
        throw new Error('Ephemeral .build-stage directory leaked after build completion.');
    }

    const invPath = path.join(distDir, 'data/page-inventory.json');
    if (!fs.existsSync(invPath)) {
        throw new Error('Clean build did not emit dist/data/page-inventory.json.');
    }
    const inventory = JSON.parse(await fsp.readFile(invPath, 'utf8'));
    if (!inventory.totalSourcePages || inventory.compiledPagesMatched !== inventory.totalSourcePages) {
        throw new Error(
            `Inventory mismatch after clean build: ${inventory.compiledPagesMatched}/${inventory.totalSourcePages}`
        );
    }

    return {
        version: pkg.version,
        nodeVersion: process.version,
        npmVersion: npmOut,
        cleanRebuilt: !checkOnly,
        totalPages: inventory.totalSourcePages,
    };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    const checkOnly = process.argv.includes('--check-only');
    verifyCleanInstall({ checkOnly })
        .then((res) => {
            console.log(
                `✅ Clean-install verification passed (v${res.version}, Node ${res.nodeVersion}, npm ${res.npmVersion}, ${res.totalPages} views, cleanRebuilt=${res.cleanRebuilt}).`
            );
            process.exit(0);
        })
        .catch((err) => {
            console.error('❌ Clean-install verification failed:', err.message || err);
            process.exit(1);
        });
}
