import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
    XivigExtensions,
    EXTENSION_PERMISSIONS,
    HOOK_PERMISSION_MAP,
} from '../../assets/js/core/extensions.js';
import {
    XIVIG_LOCALES,
    XIVIG_DICTIONARIES,
} from '../../assets/js/core/i18n.js';
import {
    STUDIO_SCHEMA_VERSION,
    DEFAULT_STUDIO_SETTINGS,
    MAX_IMPORT_BYTES,
    normalizeStudioSettings,
    validateImportedStudioConfig,
} from '../../assets/js/core/studio-schema.js';

test('Extensions: enforces permission scopes, isolated context, error containment & policy revocation', () => {
    assert.ok(EXTENSION_PERMISSIONS['hooks:status']);
    assert.equal(HOOK_PERMISSION_MAP.onStatusCheck, 'hooks:status');

    // Reject unknown permission scope
    assert.throws(
        () =>
            XivigExtensions.register({
                id: 'test-untrusted-ext',
                name: 'Untrusted',
                permissions: ['root:shell'],
                hooks: {},
            }),
        /Invalid or unknown extension permission scope/
    );

    // Reject invalid identifier
    assert.throws(
        () =>
            XivigExtensions.register({
                id: '../bad id!',
                name: 'BadId',
                permissions: ['hooks:status'],
            }),
        /valid alphanumeric/
    );

    const leakedContexts = [];
    const safeExt = XivigExtensions.register({
        id: 'test-isolated-good',
        name: 'Isolated Good',
        permissions: ['hooks:status'],
        hooks: {
            onStatusCheck(ctx) {
                leakedContexts.push(ctx);
                return { ok: true, id: ctx.id };
            },
            onLocaleChange() {
                return 'should-not-run-without-i18n-permission';
            },
        },
    });
    assert.equal(Object.isFrozen(safeExt), true);

    const faultyExt = XivigExtensions.register({
        id: 'test-isolated-faulty',
        name: 'Isolated Faulty',
        permissions: ['hooks:status'],
        hooks: {
            onStatusCheck() {
                throw new Error('Simulated extension exception');
            },
        },
    });
    assert.equal(Object.isFrozen(faultyExt), true);

    try {
        // Exception in one extension must be isolated; sibling still runs
        const statusResults = XivigExtensions.runHook('onStatusCheck', { ping: 1 });
        const goodRes = statusResults.find((r) => r.id === 'test-isolated-good');
        const faultyRes = statusResults.find((r) => r.id === 'test-isolated-faulty');
        assert.equal(goodRes?.status, 'ok');
        assert.deepEqual(goodRes?.result, { ok: true, id: 'test-isolated-good' });
        assert.equal(faultyRes?.status, 'error');
        assert.match(faultyRes?.error || '', /Simulated extension exception/);

        // Frozen context must NOT expose registry instance
        const ctx = leakedContexts[0];
        assert.ok(ctx && Object.isFrozen(ctx));
        assert.equal('registry' in ctx, false);
        assert.equal(ctx.hasPermission('hooks:status'), true);
        assert.equal(ctx.hasPermission('ui:shortcuts'), false);

        // Unauthorized hook is blocked by capability boundary
        const blockedLocaleResults = XivigExtensions.runHook('onLocaleChange', { locale: 'ar' });
        const blockedEntry = blockedLocaleResults.find((r) => r.id === 'test-isolated-good');
        assert.equal(blockedEntry?.status, 'blocked');
        assert.match(blockedEntry?.reason || '', /Missing permission "i18n:direction"/);

        // Revoking permission at runtime enforces boundary immediately
        assert.equal(XivigExtensions.revokePermission('test-isolated-good', 'hooks:status'), true);
        assert.equal(XivigExtensions.hasPermission('test-isolated-good', 'hooks:status'), false);
        const afterRevoke = XivigExtensions.runHook('onStatusCheck');
        assert.equal(afterRevoke.find((r) => r.id === 'test-isolated-good')?.status, 'blocked');

        // Granting permission restores access cleanly
        assert.equal(XivigExtensions.grantPermission('test-isolated-good', 'hooks:status'), true);
        assert.equal(XivigExtensions.hasPermission('test-isolated-good', 'hooks:status'), true);
    } finally {
        XivigExtensions.unregister('test-isolated-good');
        XivigExtensions.unregister('test-isolated-faulty');
    }
});

test('Localization: 100% key parity across en/es/fr/ar dictionaries and all HTML data-i18n tokens', () => {
    const baseKeys = Object.keys(XIVIG_DICTIONARIES.en).sort();
    assert.ok(baseKeys.length >= 10);

    for (const locale of XIVIG_LOCALES) {
        const dict = XIVIG_DICTIONARIES[locale.code];
        assert.ok(dict, `Missing dictionary for ${locale.code}`);
        assert.deepEqual(Object.keys(dict).sort(), baseKeys, `Key mismatch in locale "${locale.code}"`);
        for (const k of baseKeys) {
            assert.equal(typeof dict[k], 'string');
            assert.ok(dict[k].trim().length > 0, `Empty translation for "${locale.code}.${k}"`);
        }
    }

    const arMeta = XIVIG_LOCALES.find((l) => l.code === 'ar');
    assert.equal(arMeta?.dir, 'rtl');
    XIVIG_LOCALES.filter((l) => l.code !== 'ar').forEach((l) => assert.equal(l.dir, 'ltr'));

    // Every data-i18n key referenced inside src/ HTML files must exist in every locale
    const htmlKeys = new Set();
    function scanHtml(dir) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) scanHtml(full);
            else if (entry.name.endsWith('.html')) {
                const raw = fs.readFileSync(full, 'utf8');
                for (const m of raw.matchAll(/data-i18n=["']([^"']+)["']/g)) {
                    htmlKeys.add(m[1]);
                }
            }
        }
    }
    scanHtml(path.resolve('src'));
    assert.ok(htmlKeys.size >= 6);

    for (const key of htmlKeys) {
        for (const locale of XIVIG_LOCALES) {
            assert.ok(
                XIVIG_DICTIONARIES[locale.code][key],
                `Missing data-i18n key "${key}" in locale "${locale.code}"`
            );
        }
    }
});

test('Theme Studio Schema: handles legacy v2 migrations, oversize payloads, invalid enums & corrupt JSON', () => {
    // Legacy v2 sidebarLayout aliases ('collapsed' -> 'icon-only', 'wide' -> 'expanded')
    const migratedCollapsed = normalizeStudioSettings({
        atmosphere: 'dark',
        sidebarLayout: 'collapsed',
        typographyScale: 108,
        accentColor: '#abc',
        direction: 'rtl',
    });
    assert.equal(migratedCollapsed.sidebarLayout, 'icon-only');
    assert.equal(migratedCollapsed.typographyScale, '108');
    assert.equal(migratedCollapsed.direction, 'rtl');

    const migratedWide = normalizeStudioSettings({ sidebarLayout: 'wide', density: 'invalid-density' });
    assert.equal(migratedWide.sidebarLayout, 'expanded');
    assert.equal(migratedWide.density, DEFAULT_STUDIO_SETTINGS.density);

    // Oversized JSON (>16KB) must be rejected
    const oversized = JSON.stringify({
        schemaVersion: STUDIO_SCHEMA_VERSION,
        settings: { accentName: 'A'.repeat(MAX_IMPORT_BYTES + 32) },
    });
    const oversizeRes = validateImportedStudioConfig(oversized);
    assert.equal(oversizeRes.valid, false);
    assert.match(oversizeRes.errors[0], /exceeds maximum allowed size/);

    // Invalid JSON, array root, missing settings, invalid enum, and bad hex
    assert.equal(validateImportedStudioConfig('{bad-json').valid, false);
    assert.equal(validateImportedStudioConfig('[]').valid, false);
    assert.equal(validateImportedStudioConfig(JSON.stringify({ schemaVersion: 3 })).valid, false);
    assert.equal(validateImportedStudioConfig(JSON.stringify({ schemaVersion: 3, settings: { density: 'huge' } })).valid, false);
    assert.equal(validateImportedStudioConfig(JSON.stringify({ schemaVersion: 3, settings: { accentColor: 'red' } })).valid, false);
});

test('PWA & Docs Versioning: versioned sw.js cache recovery handlers and release-specific docs exist', () => {
    const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));
    const versionTag = `v${pkg.version}`;
    const sw = fs.readFileSync(path.resolve('src/public/sw.js'), 'utf8');
    assert.match(sw, /const CACHE_PREFIX = 'xivig-shell-'/);
    assert.ok(sw.includes(`const CACHE_VERSION = '${versionTag}'`), `Expected sw.js to match ${versionTag}`);
    assert.match(sw, /SKIP_WAITING/);
    assert.match(sw, /PURGE_STALE_CACHES/);
    assert.match(sw, /isCacheableResponse/);
    assert.match(sw, /status:\s*503/);

    const docsHtml = fs.readFileSync(path.resolve('docs/index.html'), 'utf8');
    const docsApp = fs.readFileSync(path.resolve('docs/app.js'), 'utf8');
    assert.ok(docsHtml.includes(`value="${versionTag}"`), `Expected docs/index.html to include ${versionTag}`);
    assert.match(docsHtml, /id="doc-version-snapshot"/);
    assert.match(docsHtml, /id="release-versions"/);
    assert.match(docsHtml, /ACCESSIBILITY_VERIFICATION\.md/);
    assert.ok(docsApp.includes(versionTag), `Expected docs/app.js to include ${versionTag}`);
    assert.ok(fs.existsSync(path.resolve('docs/guides/RELEASES.md')));
    assert.ok(fs.existsSync(path.resolve('docs/guides/ACCESSIBILITY_VERIFICATION.md')));
});
