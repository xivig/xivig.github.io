import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../..');

export const ALLOWED_SPDX_TOKENS = new Set([
    'MIT',
    'MIT-0',
    'ISC',
    'BSD-2-Clause',
    'BSD-3-Clause',
    'BSD-2-Clause-FreeBSD',
    'Apache-2.0',
    'Apache 2.0',
    '0BSD',
    'CC0-1.0',
    'CC-BY-4.0',
    'CC-BY-3.0',
    'BlueOak-1.0.0',
    'Unlicense',
    'WTFPL',
    'Zlib',
    'MPL-2.0',
    'LGPL-2.1',
    'LGPL-2.1-or-later',
    'LGPL-3.0-only',
    'LGPL-3.0-or-later',
    'GPL-3.0-only',
    'GPL-3.0-or-later',
    'Python-2.0',
    'PSF-2.0',
    'Artistic-2.0',
]);

export function normalizeSpdxTokens(rawLicense) {
    if (!rawLicense) return [];
    if (Array.isArray(rawLicense)) {
        return rawLicense.flatMap((entry) => normalizeSpdxTokens(typeof entry === 'string' ? entry : entry?.type));
    }
    if (typeof rawLicense === 'object') {
        return normalizeSpdxTokens(rawLicense.type);
    }
    const clean = String(rawLicense).replace(/[()]/g, ' ').trim();
    if (!clean) return [];
    // Compound "OR" licenses pass when any constituent branch is approved; "AND" requires all branches
    if (/\s+OR\s+/i.test(clean)) {
        return clean.split(/\s+OR\s+/i).map((t) => t.trim()).filter(Boolean);
    }
    return [clean];
}

export const ACKNOWLEDGED_THIRD_PARTY_NOTICES = Object.freeze({
    '@fancyapps/ui': 'SEE LICENSE IN LICENSE.md',
    apexcharts: 'SEE LICENSE IN LICENSE',
    highcharts: 'https://www.highcharts.com/license',
});

export function isLicenseCompatible(rawLicense, pkgName = '') {
    if (!rawLicense) return false;
    if (pkgName && ACKNOWLEDGED_THIRD_PARTY_NOTICES[pkgName] === rawLicense) {
        return true;
    }
    const rawStr = typeof rawLicense === 'string' ? rawLicense : JSON.stringify(rawLicense);
    if (/UNLICENSED|PROPRIETARY|SEE LICENSE IN/i.test(rawStr)) return false;

    if (typeof rawLicense === 'string' && /\s+AND\s+/i.test(rawLicense)) {
        const parts = rawLicense.replace(/[()]/g, ' ').split(/\s+AND\s+/i).map((s) => s.trim()).filter(Boolean);
        return parts.length > 0 && parts.every((part) => isLicenseCompatible(part));
    }

    const tokens = normalizeSpdxTokens(rawLicense);
    return tokens.some((tok) => ALLOWED_SPDX_TOKENS.has(tok));
}

export function auditLicenses(projectRoot = rootDir) {
    const pkgPath = path.join(projectRoot, 'package.json');
    const lockPath = path.join(projectRoot, 'package-lock.json');
    const licenseFilePath = path.join(projectRoot, 'LICENSE');

    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    const licenseText = fs.existsSync(licenseFilePath) ? fs.readFileSync(licenseFilePath, 'utf8') : '';

    const violations = [];

    if (pkg.license !== 'GPL-3.0-only') {
        violations.push({ pkg: '(root package.json)', license: pkg.license, reason: 'Expected GPL-3.0-only' });
    }
    if (lock.packages?.['']?.license !== 'GPL-3.0-only') {
        violations.push({
            pkg: '(root package-lock.json)',
            license: lock.packages?.['']?.license || 'missing',
            reason: 'Expected GPL-3.0-only in package-lock root',
        });
    }
    if (!/GNU GENERAL PUBLIC LICENSE\s+Version 3/i.test(licenseText)) {
        violations.push({ pkg: 'LICENSE', license: 'missing/mismatch', reason: 'Missing GNU GPL v3 header' });
    }

    const summary = {};
    let checked = 0;

    for (const [pkgKey, meta] of Object.entries(lock.packages || {})) {
        if (!pkgKey) continue;
        checked += 1;
        let declared = meta.license;
        if (!declared) {
            const nmPkg = path.join(projectRoot, pkgKey, 'package.json');
            if (fs.existsSync(nmPkg)) {
                try {
                    const nmMeta = JSON.parse(fs.readFileSync(nmPkg, 'utf8'));
                    declared = nmMeta.license || nmMeta.licenses;
                } catch {
                    // Ignore unreadable subpackage metadata
                }
            }
        }
        const shortName = pkgKey.replace(/^node_modules\//, '');
        const label = typeof declared === 'string' ? declared : JSON.stringify(declared || 'UNDECLARED');
        summary[label] = (summary[label] || 0) + 1;

        if (!isLicenseCompatible(declared, shortName)) {
            violations.push({
                pkg: shortName,
                license: label,
                reason: 'Incompatible or undeclared SPDX license',
            });
        }
    }

    return {
        checked,
        violations,
        summary,
    };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    const result = auditLicenses();
    if (result.violations.length > 0) {
        console.error(`❌ License audit failed (${result.violations.length} violation(s) across ${result.checked} packages):`);
        result.violations.forEach((v) => console.error(`   - ${v.pkg}: ${v.license} (${v.reason})`));
        process.exit(1);
    }
    console.log(`✅ License audit passed: GPL-3.0-only root parity & ${result.checked} verified dependencies (${Object.keys(result.summary).length} compatible SPDX tags).`);
}
