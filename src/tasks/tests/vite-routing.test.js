import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildPageMap,
  getHomeHtmlEntries,
  getHtmlEntries,
  isWithinRoot,
  resolveDevRequest,
  scanHomePages,
  scanSourcePages,
} from '../lib/page-router.js';

const rootDir = path.resolve('.');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');
const docsDir = path.join(rootDir, 'docs');

test('Router: detects duplicate HTML basenames instead of silently overwriting entries', () => {
  const tmpSrc = fs.mkdtempSync(path.join(os.tmpdir(), 'xivig-dup-'));
  try {
    fs.mkdirSync(path.join(tmpSrc, 'pages/alpha'), { recursive: true });
    fs.mkdirSync(path.join(tmpSrc, 'pages/beta'), { recursive: true });
    fs.writeFileSync(path.join(tmpSrc, 'index.html'), '<h1>Home</h1>', 'utf8');
    fs.writeFileSync(path.join(tmpSrc, 'pages/alpha/shared-view.html'), '<h1>A</h1>', 'utf8');
    fs.writeFileSync(path.join(tmpSrc, 'pages/beta/shared-view.html'), '<h1>B</h1>', 'utf8');

    assert.throws(() => scanSourcePages(tmpSrc), /Duplicate HTML basename detected: "shared-view\.html"/);
    assert.throws(() => buildPageMap(tmpSrc), /Duplicate HTML basename detected/);
    assert.throws(() => getHtmlEntries(tmpSrc), /Duplicate HTML basename detected/);
  } finally {
    fs.rmSync(tmpSrc, { recursive: true, force: true });
  }
});

test('Router: explicit 404 handling for missing HTML routes and missing static mount files', () => {
  const pageMap = buildPageMap(srcDir);
  const mounts = [{ prefix: 'documentation', root: docsDir }];

  const missingFlat = resolveDevRequest('/this-page-does-not-exist.html?from=nav', {
    srcDir,
    pageMap,
    staticMounts: mounts,
  });
  assert.equal(missingFlat.action, 'not_found');
  assert.equal(missingFlat.status, 404);
  assert.equal(missingFlat.targetUrl, '/pages/error/404.html?from=nav');
  assert.ok(fs.existsSync(missingFlat.notFoundSourcePath));

  const wrongNested = resolveDevRequest('/pages/wrong-folder/ecommerce-products.html', {
    srcDir,
    pageMap,
    staticMounts: mounts,
  });
  assert.equal(wrongNested.action, 'not_found');
  assert.equal(wrongNested.status, 404);

  const missingDocsFile = resolveDevRequest('/documentation/nonexistent-guide.md', {
    srcDir,
    pageMap,
    staticMounts: mounts,
  });
  assert.equal(missingDocsFile.action, 'error');
  assert.equal(missingDocsFile.status, 404);
});

test('Router: URL-encoded routes resolve cleanly and malformed encoding returns 400', () => {
  const pageMap = buildPageMap(srcDir);

  const encodedFlat = resolveDevRequest('/ecommerce%2Dproducts.html?sort=price', { srcDir, pageMap });
  assert.equal(encodedFlat.action, 'rewrite');
  assert.equal(encodedFlat.targetUrl, '/pages/ecommerce/ecommerce-products.html?sort=price');

  const encodedNested = resolveDevRequest('/pages/ecommerce/ecommerce%2Dproducts.html?view=grid', {
    srcDir,
    pageMap,
  });
  assert.equal(encodedNested.action, 'rewrite');
  assert.equal(encodedNested.targetUrl, '/pages/ecommerce/ecommerce-products.html?view=grid');

  const malformed = resolveDevRequest('/%E0%A4%A', { srcDir, pageMap });
  assert.equal(malformed.action, 'error');
  assert.equal(malformed.status, 400);
});

test('Router: blocks directory traversal and outside-root escapes with 403 Forbidden', () => {
  const pageMap = buildPageMap(srcDir);
  const mounts = [{ prefix: 'documentation', root: docsDir }];

  assert.equal(isWithinRoot(srcDir, path.join(srcDir, 'pages/errors/404.html')), true);
  assert.equal(isWithinRoot(srcDir, path.join(rootDir, 'package.json')), false);

  const payloads = [
    '/../package.json',
    '/%2e%2e/package.json',
    '/pages/%2e%2e/%2e%2e/vite.config.js',
    '/documentation/%2e%2e/package.json',
    '/pages\\ecommerce\\ecommerce-products.html',
    '/%00index.html',
  ];

  for (const payload of payloads) {
    const res = resolveDevRequest(payload, { srcDir, pageMap, staticMounts: mounts });
    assert.equal(res.action, 'error', `Expected error action for ${payload}`);
    assert.equal(res.status, 403, `Expected 403 for ${payload}`);
  }
});

test('Router: preserves query strings across nested routes, flat routes, index, and legacy redirects', () => {
  const pageMap = buildPageMap(srcDir);

  const rootRes = resolveDevRequest('/?tab=overview&ref=hero', { srcDir, pageMap });
  assert.equal(rootRes.action, 'rewrite');
  assert.equal(rootRes.targetUrl, '/index.html?tab=overview&ref=hero');

  const flatRes = resolveDevRequest('/ecommerce-products.html?tab=orders&page=2', { srcDir, pageMap });
  const nestedRes = resolveDevRequest('/pages/ecommerce/ecommerce-products.html?tab=orders&page=2', {
    srcDir,
    pageMap,
  });
  assert.equal(flatRes.action, 'rewrite');
  assert.equal(nestedRes.action, 'rewrite');
  assert.equal(flatRes.targetUrl, '/pages/ecommerce/ecommerce-products.html?tab=orders&page=2');
  assert.equal(nestedRes.targetUrl, flatRes.targetUrl);

  const legacyFlat = resolveDevRequest('/summernote-editor.html?draft=1', { srcDir, pageMap });
  const legacyNested = resolveDevRequest('/pages/forms/summernote-editor.html?draft=1', { srcDir, pageMap });
  assert.equal(legacyFlat.action, 'redirect');
  assert.equal(legacyFlat.status, 302);
  assert.equal(legacyFlat.location, '/pages/forms/quill-editor.html?draft=1');
  assert.deepEqual(legacyNested, legacyFlat);
});

test('Router: single shared module drives dev and production HTML entries with 100% route parity', () => {
  const pages = scanSourcePages(srcDir);
  const pageMap = buildPageMap(srcDir);
  const entries = getHtmlEntries(srcDir);

  assert.equal(pages.length, Object.keys(entries).length);

  for (const page of pages) {
    const flatResolution = resolveDevRequest('/' + page.basename + '?check=1', { srcDir, pageMap });
    const nestedResolution = resolveDevRequest(page.sourceRoute + '?check=1', { srcDir, pageMap });
    if (page.basename === 'summernote-editor.html') {
      assert.equal(flatResolution.action, 'redirect');
      assert.equal(flatResolution.status, 302);
      assert.equal(flatResolution.location, '/pages/forms/quill-editor.html?check=1');
      assert.deepEqual(nestedResolution, flatResolution);
    } else {
      assert.equal(flatResolution.action, 'rewrite');
      assert.equal(nestedResolution.action, 'rewrite');
      assert.equal(flatResolution.targetUrl, page.sourceRoute + '?check=1');
      assert.equal(nestedResolution.targetUrl, page.sourceRoute + '?check=1');
    }

    if (fs.existsSync(distDir)) {
      assert.ok(
        fs.existsSync(path.join(distDir, page.basename)),
        `Production dist/ missing compiled page for dev route: ${page.basename}`,
      );
    }
  }

  // Verify no duplicate page-discovery implementations remain across Vite config & task runners
  const viteCfg = fs.readFileSync(path.join(rootDir, 'vite.config.js'), 'utf8');
  const buildIdx = fs.readFileSync(path.join(rootDir, 'src/tasks/build/index.js'), 'utf8');
  const invScript = fs.readFileSync(path.join(rootDir, 'src/tasks/verify/page-inventory.js'), 'utf8');
  assert.match(viteCfg, /src\/tasks\/lib\/page-router\.js/);
  assert.match(buildIdx, /lib\/page-router\.js/);
  assert.match(invScript, /lib\/page-router\.js/);
});

test('Router: resolves dedicated src/home/ multi-page brand routes cleanly', () => {
  const pageMap = buildPageMap(srcDir);
  const homePages = scanHomePages(srcDir);
  const homeEntries = getHomeHtmlEntries(srcDir);

  assert.equal(homePages.length, 8);
  assert.equal(Object.keys(homeEntries).length, 8);
  assert.deepEqual(
    homePages.map((p) => p.basename),
    ['about.html', 'contact.html', 'docs.html', 'features.html', 'index.html', 'instructors.html', 'learning-paths.html', 'pricing.html'],
  );

  const bareHome = resolveDevRequest('/home?ref=nav', { srcDir, pageMap });
  assert.equal(bareHome.action, 'redirect');
  assert.equal(bareHome.status, 302);
  assert.equal(bareHome.location, '/home/?ref=nav');

  const slashHome = resolveDevRequest('/home/?ref=nav', { srcDir, pageMap });
  assert.equal(slashHome.action, 'rewrite');
  assert.equal(slashHome.targetUrl, '/home/index.html?ref=nav');

  const featuresRes = resolveDevRequest('/home/features.html?tab=stack', { srcDir, pageMap });
  assert.equal(featuresRes.action, 'rewrite');
  assert.equal(featuresRes.targetUrl, '/home/features.html?tab=stack');

  const missingHome = resolveDevRequest('/home/does-not-exist.html', { srcDir, pageMap });
  assert.equal(missingHome.action, 'not_found');
  assert.equal(missingHome.status, 404);
});

test('Package configuration: GPL-3.0-only license, Node >=22 engine, Dependabot, Security CI & full CI scripts', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const licenseTxt = fs.readFileSync(path.join(rootDir, 'LICENSE'), 'utf8');
  const readmeMd = fs.readFileSync(path.join(rootDir, 'README.md'), 'utf8');
  const footerHtml = fs.readFileSync(path.join(rootDir, 'src/partials/home-footer.html'), 'utf8');
  const nvmrc = fs.readFileSync(path.join(rootDir, '.nvmrc'), 'utf8').trim();
  const nodeVersion = fs.readFileSync(path.join(rootDir, '.node-version'), 'utf8').trim();

  assert.match(licenseTxt, /GNU GENERAL PUBLIC LICENSE\s+Version 3/i);
  assert.equal(pkg.license, 'GPL-3.0-only');
  assert.equal(pkg.engines?.node, '>=22.0.0');
  assert.equal(nvmrc, '22');
  assert.equal(nodeVersion, '22');

  assert.match(pkg.scripts.ci, /test:e2e/);
  assert.match(pkg.scripts.ci, /test:browser/);
  assert.match(pkg.scripts.ci, /audit:license/);

  assert.ok(fs.existsSync(path.join(rootDir, '.github/dependabot.yml')));
  assert.ok(fs.existsSync(path.join(rootDir, '.github/workflows/security.yml')));

  assert.ok(!/MIT License/i.test(readmeMd), 'README.md must not conflict with GPL-3.0-only license');
  assert.ok(!/MIT License/i.test(footerHtml), 'home-footer.html must not conflict with GPL-3.0-only license');
});

test('Dependency & asset license audit: root GPL-3.0-only, THIRD_PARTY_NOTICES.md & 130+ packages pass audit:license', async () => {
  const { auditLicenses } = await import('../verify/check-licenses.js');
  const res = auditLicenses(rootDir);
  assert.ok(res.checked >= 100, `Expected >= 100 dependencies audited, checked ${res.checked}`);
  assert.ok(res.assetAudit.inventoriedAssets >= 5, 'Expected >= 5 bundled font/icon packs audited');
  assert.deepEqual(res.violations, []);
  const noticesTxt = fs.readFileSync(path.join(rootDir, 'THIRD_PARTY_NOTICES.md'), 'utf8');
  assert.match(noticesTxt, /@fancyapps\/ui/);
  assert.match(noticesTxt, /apexcharts/);
  assert.match(noticesTxt, /highcharts/);
});

test('Compiled bundle security scan: dist/ and docs/ pass audit:dist', async () => {
  const { auditCompiledBundleSecurity } = await import('../verify/check-dist-security.js');
  const res = await auditCompiledBundleSecurity(rootDir);
  assert.ok(res.filesScanned >= 500, `Expected >= 500 built artifacts scanned, got ${res.filesScanned}`);
  assert.deepEqual(res.findings, []);
});

test('Reproducible build metadata: package version parity and SOURCE_DATE_EPOCH determinism', async () => {
  const { getPackageMeta, resolveBuildTimestampSync } = await import('../lib/build-meta.js');
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const meta = getPackageMeta(rootDir);
  assert.equal(meta.version, pkg.version);
  assert.equal(meta.tag, `v${pkg.version}`);

  const prev = process.env.SOURCE_DATE_EPOCH;
  try {
    process.env.SOURCE_DATE_EPOCH = '1797100000';
    assert.equal(resolveBuildTimestampSync(rootDir), '2026-12-12T18:26:40.000Z');
  } finally {
    if (prev === undefined) delete process.env.SOURCE_DATE_EPOCH;
    else process.env.SOURCE_DATE_EPOCH = prev;
  }
});
