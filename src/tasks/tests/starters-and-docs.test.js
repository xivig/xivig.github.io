import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createStarter, listStarters, parseStarterArgs } from '../starter/create.js';

test('Starters Catalog: all 3 starter projects exist with valid Vite config and safe source files', () => {
  const starters = listStarters();
  assert.equal(starters.length, 3);

  for (const s of starters) {
    assert.equal(s.exists, true, `Starter ${s.id} package.json missing`);
    const pkg = JSON.parse(fs.readFileSync(path.join(s.path, 'package.json'), 'utf8'));
    assert.ok(pkg.scripts?.dev, `${s.id} must define dev script`);
    assert.ok(pkg.scripts?.build, `${s.id} must define build script`);
    assert.equal(fs.existsSync(path.join(s.path, 'vite.config.js')), true, `${s.id} must include vite.config.js`);
    assert.equal(fs.existsSync(path.join(s.path, 'README.md')), true, `${s.id} must include README.md`);
    assert.equal(fs.existsSync(path.join(s.path, 'src/New Text Document.txt')), false, `${s.id} must not contain stray placeholder files`);
    assert.equal(fs.existsSync(path.join(s.path, 'src/welcome.html')), false, `${s.id} must not contain orphan welcome.html duplicate`);
  }
});

test('Starter CLI Scaffolder: parses args, creates isolated project, and enforces overwrite protection', async () => {
  const parsed = parseStarterArgs(['--template=rest-api-admin', '--dir', './tmp-app', '--force']);
  assert.deepEqual(parsed, { list: false, force: true, template: 'rest-api-admin', dir: './tmp-app' });

  const tmpRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'xivig-starter-test-'));
  const targetDir = path.join(tmpRoot, 'My Custom Admin');

  try {
    const created = await createStarter({ template: 'minimal-admin', targetDir });
    assert.equal(created.template, 'minimal-admin');
    assert.equal(created.packageName, 'my-custom-admin');
    assert.equal(fs.existsSync(path.join(targetDir, 'src/index.html')), true);
    assert.equal(fs.existsSync(path.join(targetDir, 'vite.config.js')), true);

    const pkg = JSON.parse(await fsp.readFile(path.join(targetDir, 'package.json'), 'utf8'));
    assert.equal(pkg.name, 'my-custom-admin');

    await assert.rejects(
      () => createStarter({ template: 'minimal-admin', targetDir }),
      /not empty/i
    );

    const overwritten = await createStarter({ template: 'brand-landing', targetDir, force: true });
    assert.equal(overwritten.template, 'brand-landing');
    assert.equal(fs.existsSync(path.join(targetDir, 'src/docs.html')), true);
  } finally {
    await fsp.rm(tmpRoot, { recursive: true, force: true });
  }
});

test('Documentation, Examples & Migration Guides: indexed, current, and surfaced in portals', () => {
  const guidesIndex = JSON.parse(fs.readFileSync(path.resolve('docs/guides-index.json'), 'utf8'));
  for (const file of ['STARTER_PROJECTS.md', 'REAL_EXAMPLES.md', 'MIGRATION_GUIDE.md']) {
    const full = path.resolve('docs/guides', file);
    assert.equal(fs.existsSync(full), true, `Missing guide: ${file}`);
    const entry = guidesIndex.find((item) => item.file === file);
    assert.ok(entry && entry.lastUpdated, `Guide ${file} must be indexed in docs/guides-index.json`);
  }

  const templateGuide = fs.readFileSync(path.resolve('docs/guides/TEMPLATE_CREATION.md'), 'utf8');
  assert.ok(!templateGuide.includes('app/pages/'), 'TEMPLATE_CREATION.md must not reference stale app/pages/');
  assert.ok(!templateGuide.includes('app/src/'), 'TEMPLATE_CREATION.md must not reference stale app/src/');

  const laravelGuide = fs.readFileSync(path.resolve('docs/guides/LARAVEL_IMPLEMENTATION.md'), 'utf8');
  assert.ok(!laravelGuide.includes('app/src/'), 'LARAVEL_IMPLEMENTATION.md must not reference stale app/src/');
  assert.match(laravelGuide, /laravel-generated/);

  const laravelTplGuide = fs.readFileSync(path.resolve('docs/guides/LARAVEL_TEMPLATE_CREATION.md'), 'utf8');
  assert.ok(!laravelTplGuide.includes('app/src/'), 'LARAVEL_TEMPLATE_CREATION.md must not reference stale app/src/');
  assert.ok(!laravelTplGuide.includes('Gulp/Vite'), 'LARAVEL_TEMPLATE_CREATION.md must not claim Gulp/Vite');

  const homeFooter = fs.readFileSync(path.resolve('src/partials/home-footer.html'), 'utf8');
  assert.ok(!/\bMIT\b/.test(homeFooter), 'home-footer.html must align with GPL-3.0-only, not MIT');

  const docsHtml = fs.readFileSync(path.resolve('docs/index.html'), 'utf8');
  assert.match(docsHtml, /id="starter-projects"/);
  assert.match(docsHtml, /id="real-examples"/);
  assert.match(docsHtml, /id="migration-guides"/);

  const homeDocsHtml = fs.readFileSync(path.resolve('src/home/docs.html'), 'utf8');
  assert.match(homeDocsHtml, /id="starter-projects"/);
  assert.match(homeDocsHtml, /id="migration-guides"/);
});
