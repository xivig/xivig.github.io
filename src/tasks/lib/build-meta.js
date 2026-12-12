import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultRootDir = path.resolve(__dirname, '../../..');
const execFileAsync = promisify(execFile);

const FALLBACK_ISO = '2026-12-12T00:00:00.000Z';

export function getPackageMeta(projectRoot = defaultRootDir) {
    try {
        const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
        const version = String(pkg.version || '1.1.0').trim();
        return {
            name: pkg.name || 'xivig-admin-panel',
            version,
            tag: `v${version}`,
            license: pkg.license || 'GPL-3.0-only',
        };
    } catch {
        return {
            name: 'xivig-admin-panel',
            version: '1.1.0',
            tag: 'v1.1.0',
            license: 'GPL-3.0-only',
        };
    }
}

export function resolveBuildTimestampSync(projectRoot = defaultRootDir) {
    const epochEnv = process.env.SOURCE_DATE_EPOCH;
    if (epochEnv && /^\d+$/.test(String(epochEnv).trim())) {
        return new Date(Number(epochEnv) * 1000).toISOString();
    }
    try {
        const iso = execFileSync('git', ['log', '-1', '--format=%cI'], {
            cwd: projectRoot,
            encoding: 'utf8',
            timeout: 4000,
        }).trim();
        if (iso) {
            return new Date(iso).toISOString();
        }
    } catch {
        // Fallback when git CLI or repo metadata is unavailable
    }
    return FALLBACK_ISO;
}

export async function resolveBuildTimestamp(projectRoot = defaultRootDir) {
    const epochEnv = process.env.SOURCE_DATE_EPOCH;
    if (epochEnv && /^\d+$/.test(String(epochEnv).trim())) {
        return new Date(Number(epochEnv) * 1000).toISOString();
    }
    try {
        const { stdout } = await execFileAsync('git', ['log', '-1', '--format=%cI'], {
            cwd: projectRoot,
            timeout: 4000,
        });
        const iso = stdout.trim();
        if (iso) {
            return new Date(iso).toISOString();
        }
    } catch {
        // Fallback when git CLI or repo metadata is unavailable
    }
    return FALLBACK_ISO;
}

export async function resolveFileLastUpdated(relRepoPath, fallbackStat, projectRoot = defaultRootDir) {
    const epochEnv = process.env.SOURCE_DATE_EPOCH;
    if (epochEnv && /^\d+$/.test(String(epochEnv).trim())) {
        return new Date(Number(epochEnv) * 1000).toISOString();
    }
    try {
        const { stdout } = await execFileAsync(
            'git',
            ['log', '-1', '--format=%cI', '--', relRepoPath],
            { cwd: projectRoot, timeout: 4000 }
        );
        const iso = stdout.trim();
        if (iso) return new Date(iso).toISOString();
    } catch {
        // Fallback cleanly
    }
    if (fallbackStat?.mtime) return fallbackStat.mtime.toISOString();
    return FALLBACK_ISO;
}
