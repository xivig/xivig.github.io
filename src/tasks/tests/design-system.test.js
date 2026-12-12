import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { XIVIG_COMPONENT_SPECS } from '../../assets/js/components/design-system-specs.js';

test('Design System: unified tokens enforce Inter, Indigo, Slate, 4px spacing, 6/10/14px radii, and Ghost/Card/State primitives', () => {
    const tokens = fs.readFileSync(path.resolve('src/assets/scss/base/_tokens.scss'), 'utf8');
    const dsScss = fs.readFileSync(path.resolve('src/assets/scss/components/_design-system.scss'), 'utf8');

    assert.match(tokens, /--xv-font-sans:\s*'Inter'/);
    assert.match(tokens, /--xv-indigo-500:\s*#4059E8/i);
    assert.match(tokens, /--xv-slate-50:/);
    assert.match(tokens, /--xv-space-1:\s*4px/);
    assert.match(tokens, /--xv-radius-sm:\s*6px/);
    assert.match(tokens, /--xv-radius-md:\s*10px/);
    assert.match(tokens, /--xv-radius-lg:\s*14px/);
    assert.match(tokens, /--xv-shadow-lg:/);
    assert.match(tokens, /--xv-border-subtle:/);
    assert.match(tokens, /--xv-icon-md:/);

    assert.match(dsScss, /\.btn-ghost/);
    assert.match(dsScss, /\.xv-card/);
    assert.match(dsScss, /(&--elevated|\.xv-card--elevated)/);
    assert.match(dsScss, /(&--interactive|\.xv-card--interactive)/);
    assert.match(dsScss, /\.xv-multiselect/);
    assert.match(dsScss, /\.xv-toast/);
    assert.match(dsScss, /\.xv-avatar/);
    assert.match(dsScss, /\.xv-skeleton/);
    assert.match(dsScss, /\.xv-empty-state/);
    assert.match(dsScss, /\.xv-error-state/);
    assert.match(dsScss, /\.pagination/);
    assert.match(dsScss, /\.xv-pagination--pill/);
});

test('Design System: all 25 reusable components have documented variants, states, accessibility requirements, and examples', () => {
    assert.equal(XIVIG_COMPONENT_SPECS.length, 25, 'Expected exactly 25 documented components');
    const ids = new Set();
    for (const spec of XIVIG_COMPONENT_SPECS) {
        ids.add(spec.id);
        assert.ok(spec.name && spec.name.length > 2, `Component ${spec.id} missing name`);
        assert.ok(spec.variants && spec.variants.length > 3, `${spec.name} missing variants`);
        assert.ok(spec.states && spec.states.length > 3, `${spec.name} missing states`);
        assert.ok(spec.accessibility && spec.accessibility.length > 10, `${spec.name} missing accessibility requirements`);
        assert.ok(spec.example && spec.example.length > 10, `${spec.name} missing code example`);
    }
    assert.equal(ids.size, 25, 'Component IDs 1-25 must be unique');
});
