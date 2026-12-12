import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../..');
const execFileAsync = promisify(execFile);

const TRACKED_EXTS = new Set(['.html', '.json', '.xml', '.txt', '.js', '.css', '.webmanifest']);

async function hashDirectory(baseDir, relPrefix = '') {
    const map = new Map();
    if (!fs.existsSync(baseDir)) return map;
    const entries = await fsp.readdir(baseDir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
        const fullPath = path.join(baseDir, entry.name);
        const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
            const sub = await hashDirectory(fullPath, relPath);
            for (const [k, v] of sub.entries()) map.set(k, v);
        } else if (entry.isFile() && TRACKED_EXTS.has(path.extname(entry.name).toLowerCase())) {
            const buf = await fsp.readFile(fullPath);
            const sha = crypto.createHash('sha256').update(buf).digest('hex');
            map.set(relPath, sha);
        }
    }
    return map;
}

async function runBuildWithEpoch(epochSec) {
    const buildEntry = path.join(rootDir, 'src/tasks/build/index.js');
    await execFileAsync(process.execPath, [buildEntry], {
        cwd: rootDir,
        env: { ...process.env, SOURCE_DATE_EPOCH: String(epochSec) },
        timeout: 180_000,
        maxBuffer: 16 * 1024 * 1024,
    });
}

export async function verifyReproducibleBuilds(epochSec = 1797100000) {
    console.log(`🔁 Reproducibility Audit [1/2]: Building dist/, docs/ & standalone-dashboards/ (SOURCE_DATE_EPOCH=${epochSec})...`);
    await runBuildWithEpoch(epochSec);

    const targets = ['dist', 'docs', 'standalone-dashboards'];
    const firstPass = new Map();
    for (const t of targets) {
        firstPass.set(t, await hashDirectory(path.join(rootDir, t)));
    }

    console.log('🔁 Reproducibility Audit [2/2]: Re-running clean build and comparing SHA-256 digests...');
    await runBuildWithEpoch(epochSec);

    const mismatches = [];
    let verifiedCount = 0;

    for (const t of targets) {
        const m1 = firstPass.get(t);
        const m2 = await hashDirectory(path.join(rootDir, t));
        const allKeys = Array.from(new Set([...m1.keys(), ...m2.keys()])).sort();
        for (const k of allKeys) {
            verifiedCount += 1;
            if (m1.get(k) !== m2.get(k)) {
                mismatches.push({ dir: t, file: k, first: m1.get(k) || 'missing', second: m2.get(k) || 'missing' });
            }
        }
    }

    return {
        verifiedCount,
        mismatches,
        epochSec,
    };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    verifyReproducibleBuilds()
        .then((res) => {
            if (res.mismatches.length > 0) {
                console.error(`❌ Reproducibility check failed (${res.mismatches.length} mismatch(es) across ${res.verifiedCount} artifacts):`);
                res.mismatches.slice(0, 15).forEach((m) => console.error(`   - ${m.dir}/${m.file}: ${m.first} !== ${m.second}`));
                process.exit(1);
            }
            console.log(`✅ Reproducible build verified: ${res.verifiedCount} artifacts across dist/, docs/, and standalone-dashboards/ are SHA-256 identical.`);
            process.exit(0);
        })
        .catch((err) => {
            console.error('❌ Reproducibility verification failed:', err);
            process.exit(1);
        });
}
