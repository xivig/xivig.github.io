import test from 'node:test';
import assert from 'node:assert/strict';
import {
    STUDIO_SCHEMA_VERSION,
    DEFAULT_STUDIO_SETTINGS,
    LAYOUT_PRESETS,
    createStudioEnvelope,
    normalizeStudioSettings,
    resetStudioSection,
    validateImportedStudioConfig,
} from '../../assets/js/core/studio-schema.js';

test('Studio Schema: versioned envelope serializes with schemaVersion 3 and defaults', () => {
    const env = createStudioEnvelope({ atmosphere: 'dark', direction: 'rtl' });
    assert.equal(env.schemaVersion, STUDIO_SCHEMA_VERSION);
    assert.equal(typeof env.updatedAt, 'string');
    assert.equal(env.settings.atmosphere, 'dark');
    assert.equal(env.settings.direction, 'rtl');
    assert.equal(env.settings.sidebarPosition, DEFAULT_STUDIO_SETTINGS.sidebarPosition);
});

test('Studio Schema: validateImportedStudioConfig accepts valid v3 payload and rejects unsupported keys', () => {
    const validPayload = JSON.stringify(
        createStudioEnvelope({
            atmosphere: 'dark',
            sidebarLayout: 'icon-only',
            sidebarPosition: 'static',
            headerPosition: 'static',
            direction: 'rtl',
            cardShadow: 'elevated',
            density: 'compact',
            fontFamily: 'jakarta',
            accentColor: '#0D9488',
        })
    );
    const ok = validateImportedStudioConfig(validPayload);
    assert.equal(ok.valid, true);
    assert.equal(ok.config.settings.direction, 'rtl');
    assert.equal(ok.config.settings.sidebarLayout, 'icon-only');

    // Reject unsupported top-level key
    const badTop = JSON.stringify({
        schemaVersion: 3,
        customCss: 'body{display:none}',
        settings: { atmosphere: 'dark' },
    });
    const topRes = validateImportedStudioConfig(badTop);
    assert.equal(topRes.valid, false);
    assert.match(topRes.errors[0], /Unsupported top-level property/);

    // Reject unsupported settings property
    const badSetting = JSON.stringify({
        schemaVersion: 3,
        settings: { atmosphere: 'dark', injectHtml: '<img src=x onerror=alert(1)>' },
    });
    const settingRes = validateImportedStudioConfig(badSetting);
    assert.equal(settingRes.valid, false);
    assert.match(settingRes.errors[0], /Unsupported setting property/);

    // Reject prototype pollution payload
    const protoPayload = '{"schemaVersion":3,"__proto__":{"admin":true},"settings":{"atmosphere":"dark"}}';
    const protoRes = validateImportedStudioConfig(protoPayload);
    assert.equal(protoRes.valid, false);

    // Reject unsupported schemaVersion
    const badVer = JSON.stringify({ schemaVersion: 99, settings: { atmosphere: 'dark' } });
    const verRes = validateImportedStudioConfig(badVer);
    assert.equal(verRes.valid, false);
    assert.match(verRes.errors[0], /Unsupported schemaVersion/);

    // Reject CSS/HTML injection in accentColor or accentName
    const badCssHex = JSON.stringify({
        schemaVersion: 3,
        settings: { accentColor: '#000; background:url(javascript:alert(1))' },
    });
    assert.equal(validateImportedStudioConfig(badCssHex).valid, false);

    const badName = JSON.stringify({
        schemaVersion: 3,
        settings: { accentName: '<script>alert(1)</script>' },
    });
    assert.equal(validateImportedStudioConfig(badName).valid, false);
});

test('Studio Schema: resetStudioSection resets only target category keys cleanly', () => {
    const modified = normalizeStudioSettings({
        atmosphere: 'dark',
        fontFamily: 'jakarta',
        typographyScale: '92',
        direction: 'rtl',
        density: 'spacious',
    });

    const resetTypo = resetStudioSection(modified, 'typography');
    assert.equal(resetTypo.fontFamily, DEFAULT_STUDIO_SETTINGS.fontFamily);
    assert.equal(resetTypo.typographyScale, DEFAULT_STUDIO_SETTINGS.typographyScale);
    assert.equal(resetTypo.atmosphere, 'dark');
    assert.equal(resetTypo.direction, 'rtl');
    assert.equal(resetTypo.density, 'spacious');
});

test('Studio Schema: layout presets define valid schema-compliant configurations', () => {
    for (const [presetKey, preset] of Object.entries(LAYOUT_PRESETS)) {
        const envelope = createStudioEnvelope({ ...preset.settings, layoutPreset: presetKey });
        const check = validateImportedStudioConfig(JSON.stringify(envelope));
        assert.equal(check.valid, true, `Preset ${presetKey} must pass strict validation`);
    }
});
