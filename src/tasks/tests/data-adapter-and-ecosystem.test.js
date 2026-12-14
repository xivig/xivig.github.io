import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createResourceAdapter, getDataAdapterConfig } from '../../assets/js/core/data-adapter.js';

function withMockBrowserGlobals(fn) {
  const store = new Map();
  const prevWindow = globalThis.window;
  const prevLocalStorage = globalThis.localStorage;
  const prevDocument = globalThis.document;
  const prevFetch = globalThis.fetch;

  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => { store.clear(); },
  };
  globalThis.document = {
    querySelector: () => null,
  };
  globalThis.window = {
    location: { search: '', pathname: '/index.html' },
  };

  return Promise.resolve()
    .then(() => fn({ store }))
    .finally(() => {
      globalThis.window = prevWindow;
      globalThis.localStorage = prevLocalStorage;
      globalThis.document = prevDocument;
      globalThis.fetch = prevFetch;
    });
}

test('Data Adapter: local mode CRUD & search filtering', async () => {
  await withMockBrowserGlobals(async () => {
    const adapter = createResourceAdapter({
      resource: 'orders',
      storageKey: 'test_orders_v1',
      seed: [
        { id: 'ORD-1', customer: 'Northwind', total: 420 },
        { id: 'ORD-2', customer: 'Aperture', total: 880 },
      ],
    });

    assert.equal(adapter.getMode(), 'local');
    const initial = await adapter.list();
    assert.equal(initial.length, 2);

    const filtered = await adapter.list({ q: 'aperture' });
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].id, 'ORD-2');

    const created = await adapter.create({ customer: 'Helios', total: 1200 });
    assert.ok(created.id);
    assert.equal((await adapter.list()).length, 3);

    const updated = await adapter.update(created.id, { total: 1350 });
    assert.equal(updated.total, 1350);

    const fetched = await adapter.get(created.id);
    assert.equal(fetched.customer, 'Helios');

    await adapter.remove(created.id);
    assert.equal((await adapter.list()).length, 2);
  });
});

test('Data Adapter: rest mode dispatches HTTP CRUD via apiClient', async () => {
  await withMockBrowserGlobals(async () => {
    const calls = [];
    globalThis.window.XIVIG_DATA_CONFIG = {
      mode: 'rest',
      baseUrl: 'https://api.xivig.test',
      endpoints: { orders: '/api/orders' },
    };
    globalThis.fetch = async (url, init = {}) => {
      calls.push({ url, method: init.method || 'GET', body: init.body });
      const payload = init.method === 'GET'
        ? { items: [{ id: 'ORD-99', customer: 'Remote Corp', total: 500 }] }
        : { id: 'ORD-100', customer: 'Remote Corp', total: 750 };
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => payload,
      };
    };

    const cfg = getDataAdapterConfig();
    assert.equal(cfg.mode, 'rest');

    const adapter = createResourceAdapter({ resource: 'orders' });
    assert.equal(adapter.getMode(), 'rest');

    const rows = await adapter.list({ q: 'remote' });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].id, 'ORD-99');
    assert.equal(calls[0].url, 'https://api.xivig.test/api/orders?q=remote');

    const created = await adapter.create({ customer: 'Remote Corp', total: 750 });
    assert.equal(created.id, 'ORD-100');
    assert.equal(calls[1].method, 'POST');
  });
});

test('Ecosystem & Guided Docs: contributing, templates, Extension SDK & guided tracks exist', () => {
  const requiredPaths = [
    'CONTRIBUTING.md',
    '.github/ISSUE_TEMPLATE/bug_report.yml',
    '.github/ISSUE_TEMPLATE/feature_request.yml',
    '.github/PULL_REQUEST_TEMPLATE.md',
    'docs/guides/EXTENSION_SDK.md',
    'laravel-generated/routes/api.php',
    'laravel-generated/app/Http/Controllers/Api/XivigApiController.php',
  ];
  for (const rel of requiredPaths) {
    assert.equal(fs.existsSync(path.resolve(rel)), true, `Missing ecosystem/Laravel file: ${rel}`);
  }

  const docsHtml = fs.readFileSync(path.resolve('docs/index.html'), 'utf8');
  assert.match(docsHtml, /id="guided-paths"/);
  assert.match(docsHtml, /id="guide-track-filters"/);

  const docsJs = fs.readFileSync(path.resolve('docs/app.js'), 'utf8');
  assert.match(docsJs, /GUIDE_TRACKS/);
  assert.match(docsJs, /EXTENSION_SDK\.md/);
});
