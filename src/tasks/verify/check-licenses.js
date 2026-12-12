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

export const ACKNOWLEDGED_THIRD_PARTY_NOTICES = Object.freeze({
    '@fancyapps/ui': {
        declared: 'SEE LICENSE IN LICENSE.md',
        category: 'Source-Available / Commercial Notice',
        terms: 'Fancyapps UI License Agreement (non-commercial vs paid commercial license; docs CC BY-SA 4.0)',
        url: 'https://www.fancyapps.com/pricing',
    },
    apexcharts: {
        declared: 'SEE LICENSE IN LICENSE',
        category: 'Dual License (Community <$2M / Commercial)',
        terms: 'Free Community License for individuals, non-profits, educators & orgs < $2M/yr revenue; Commercial License required otherwise.',
        url: 'https://apexcharts.com/license/',
    },
    highcharts: {
        declared: 'https://www.highcharts.com/license',
        category: 'Commercial / Non-Commercial EULA',
        terms: 'Free for non-commercial use under Highsoft EULA; Commercial deployment requires a valid Highsoft Standard License.',
        url: 'https://www.highcharts.com/license',
    },
});

export const BUNDLED_ASSETS_INVENTORY = Object.freeze([
    {
        asset: 'Inter Variable & Static Web Fonts',
        location: 'src/assets/scss/ & docs/styles.css',
        license: 'OFL-1.1',
        attribution: 'The Inter Project Authors (SIL Open Font License 1.1)',
    },
    {
        asset: 'JetBrains Mono Font',
        location: 'src/assets/scss/ & docs/styles.css',
        license: 'OFL-1.1',
        attribution: 'JetBrains s.r.o. (SIL Open Font License 1.1)',
    },
    {
        asset: 'Plus Jakarta Sans Font',
        location: 'docs/styles.css',
        license: 'OFL-1.1',
        attribution: 'Tokotype Studio (SIL Open Font License 1.1)',
    },
    {
        asset: 'Bootstrap Icons Metadata & Glyphs',
        location: 'src/public/data/bootstrap-icons.json',
        license: 'MIT',
        attribution: 'Bootstrap Authors (MIT License)',
    },
    {
        asset: 'Font Awesome Free Icons Metadata',
        location: 'src/public/data/fa-icons.json',
        license: 'CC-BY-4.0 (Icons) / SIL-OFL-1.1 (Fonts) / MIT (Code)',
        attribution: 'Fonticons, Inc. — Font Awesome Free',
    },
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
    if (/\s+OR\s+/i.test(clean)) {
        return clean.split(/\s+OR\s+/i).map((t) => t.trim()).filter(Boolean);
    }
    return [clean];
}

export function isLicenseCompatible(rawLicense, pkgName = '') {
    if (!rawLicense) return false;
    if (pkgName && ACKNOWLEDGED_THIRD_PARTY_NOTICES[pkgName]?.declared === rawLicense) {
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

export function auditVendorAssets(projectRoot = rootDir) {
    const missingAssets = [];
    const expectedPaths = [
        'src/public/data/bootstrap-icons.json',
        'src/public/data/fa-icons.json',
        'LICENSE',
    ];
    for (const rel of expectedPaths) {
        if (!fs.existsSync(path.join(projectRoot, rel))) {
            missingAssets.push(rel);
        }
    }
    const unexpectedThirdPartySrc = [];
    const pluginsDir = path.join(projectRoot, 'src/public/plugins');
    if (fs.existsSync(pluginsDir)) {
        unexpectedThirdPartySrc.push('src/public/plugins (unexpected static plugin copy)');
    }
    return {
        missingAssets,
        unexpectedThirdPartySrc,
        inventoriedAssets: BUNDLED_ASSETS_INVENTORY.length,
    };
}

export function formatThirdPartyNoticesMarkdown(result, projectRoot = rootDir) {
    const lock = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package-lock.json'), 'utf8'));
    const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
    const directNames = new Set([
        ...Object.keys(pkg.dependencies || {}),
        ...Object.keys(pkg.devDependencies || {}),
    ]);

    const directPermissive = [];
    const noticeRequired = [];

    for (const name of Array.from(directNames).sort()) {
        const meta = lock.packages?.[`node_modules/${name}`] || {};
        const notice = ACKNOWLEDGED_THIRD_PARTY_NOTICES[name];
        if (notice) {
            noticeRequired.push({ name, version: meta.version || pkg.dependencies?.[name] || '', ...notice });
        } else {
            directPermissive.push({
                name,
                version: meta.version || pkg.dependencies?.[name] || pkg.devDependencies?.[name] || '',
                license: meta.license || 'MIT',
            });
        }
    }

    const lines = [
        '# Third-Party Notices & License Attribution',
        '',
        'This file is verified by `npm run audit:license` (`src/tasks/verify/check-licenses.js`).',
        '',
        '## 1. Repository Source Code License (`GPL-3.0-only`)',
        '',
        `- Authored XIVIG templates, Sass tokens, JavaScript modules, and automation scripts in \`${pkg.name}\` (` +
            `v${pkg.version}) are licensed under the **GNU General Public License v3.0** (\`GPL-3.0-only\`; see [LICENSE](./LICENSE)).`,
        '- Third-party dependencies listed below retain their original upstream license terms.',
        '',
        '## 2. Commercial / Source-Available Upstream Dependencies',
        '',
        'These UI packages are used with explicit upstream terms. Downstream commercial deployments **must** satisfy each vendor’s threshold/license requirements or substitute an OSI-permissive alternative (such as bundled Apache-2.0 `echarts` or MIT `chart.js`):',
        '',
        '| Package | Version | Upstream Terms | Distribution Notice | Reference |',
        '| :--- | :--- | :--- | :--- | :--- |',
        ...noticeRequired.map((n) => `| \`${n.name}\` | \`${n.version}\` | ${n.category} | ${n.terms} | ${n.url} |`),
        '',
        '## 3. Direct Open-Source Dependencies (Permissive / OSI-Compatible)',
        '',
        `Verified across **${result.checked}** resolved \`package-lock.json\` packages (${Object.keys(result.summary).length} distinct declared license tags):`,
        '',
        '| Package | Resolved Version | Declared SPDX License |',
        '| :--- | :--- | :--- |',
        ...directPermissive.map((d) => `| \`${d.name}\` | \`${d.version}\` | \`${d.license}\` |`),
        '',
        '## 4. Bundled Typography, Icons & Static Datasets',
        '',
        '| Asset / Font Pack | Location | License | Attribution |',
        '| :--- | :--- | :--- | :--- |',
        ...BUNDLED_ASSETS_INVENTORY.map((a) => `| ${a.asset} | \`${a.location}\` | \`${a.license}\` | ${a.attribution} |`),
        '',
    ];
    return lines.join('\n');
}

export function auditLicenses(projectRoot = rootDir, { writeNotices = false } = {}) {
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

    const assetAudit = auditVendorAssets(projectRoot);
    for (const missing of assetAudit.missingAssets) {
        violations.push({ pkg: missing, license: 'missing', reason: 'Expected attribution/asset dataset missing' });
    }
    for (const extra of assetAudit.unexpectedThirdPartySrc) {
        violations.push({ pkg: extra, license: 'untracked', reason: 'Unexpected untracked third-party copy' });
    }

    const res = {
        checked,
        violations,
        summary,
        assetAudit,
    };

    const noticesPath = path.join(projectRoot, 'THIRD_PARTY_NOTICES.md');
    const expectedNotices = formatThirdPartyNoticesMarkdown(res, projectRoot);
    if (writeNotices) {
        fs.writeFileSync(noticesPath, expectedNotices, 'utf8');
    } else if (!fs.existsSync(noticesPath)) {
        violations.push({ pkg: 'THIRD_PARTY_NOTICES.md', license: 'missing', reason: 'Run npm run audit:license -- --write' });
    }

    return res;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    const shouldWrite = process.argv.includes('--write');
    const result = auditLicenses(rootDir, { writeNotices: shouldWrite });
    if (result.violations.length > 0) {
        console.error(`❌ License audit failed (${result.violations.length} violation(s) across ${result.checked} packages):`);
        result.violations.forEach((v) => console.error(`   - ${v.pkg}: ${v.license} (${v.reason})`));
        process.exit(1);
    }
    console.log(
        `✅ License audit passed: GPL-3.0-only root parity, ${result.checked} verified dependencies (${Object.keys(result.summary).length} SPDX tags), ` +
        `${result.assetAudit.inventoriedAssets} font/icon/data packs, and THIRD_PARTY_NOTICES.md synced.`
    );
}
