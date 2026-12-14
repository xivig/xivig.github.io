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

test('Data Adapter: listPaginated preserves server metadata & local slicing', async () => {
  await withMockBrowserGlobals(async () => {
    const seed = [
      { id: 'ORD-1', customer: 'Alpha' },
      { id: 'ORD-2', customer: 'Beta' },
      { id: 'ORD-3', customer: 'Gamma' },
      { id: 'ORD-4', customer: 'Delta' },
      { id: 'ORD-5', customer: 'Epsilon' },
    ];
    const localAdapter = createResourceAdapter({ resource: 'orders', storageKey: 'test_paginated_orders', seed });
    const page2 = await localAdapter.listPaginated({ page: 2, pageSize: 2 });
    assert.equal(page2.total, 5);
    assert.equal(page2.page, 2);
    assert.equal(page2.totalPages, 3);
    assert.deepEqual(page2.items.map((x) => x.id), ['ORD-3', 'ORD-4']);

    globalThis.window.XIVIG_DATA_CONFIG = { mode: 'rest', endpoints: { orders: '/api/orders' } };
    globalThis.fetch = async (url) => {
      assert.equal(url, '/api/orders?page=2&pageSize=2');
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ items: [{ id: 'ORD-3' }], total: 5, page: 2, pageSize: 2, totalPages: 3 }),
      };
    };
    const restPage = await localAdapter.listPaginated({ page: 2, pageSize: 2 });
    assert.equal(restPage.total, 5);
    assert.equal(restPage.totalPages, 3);
    assert.equal(restPage.items[0].id, 'ORD-3');
  });
});

test('API Client: retries transient GET 503, skips mutation retry, and dispatches 401 session expiry', async () => {
  await withMockBrowserGlobals(async () => {
    const events = [];
    let unauthorizedCalled = false;
    globalThis.window.dispatchEvent = (evt) => events.push(evt.type);
    globalThis.window.XIVIG_AUTH_CONFIG = {
      onUnauthorized: () => { unauthorizedCalled = true; },
    };

    const { apiClient } = await import('../../assets/js/core/api-client.js');

    let getCalls = 0;
    globalThis.fetch = async () => {
      getCalls += 1;
      if (getCalls === 1) {
        return {
          ok: false,
          status: 503,
          headers: { get: () => 'application/json' },
          json: async () => ({ message: 'Temporary overload' }),
        };
      }
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ ok: true }),
      };
    };

    const res = await apiClient.get('/api/health', { retryDelayMs: 5, silent: true });
    assert.equal(res.data.ok, true);
    assert.equal(getCalls, 2);

    let postCalls = 0;
    globalThis.fetch = async () => {
      postCalls += 1;
      return {
        ok: false,
        status: 503,
        headers: { get: () => 'application/json' },
        json: async () => ({ message: 'No retry for POST' }),
      };
    };
    await assert.rejects(() => apiClient.post('/api/orders', { total: 10 }, { retryDelayMs: 5, silent: true }), /No retry for POST/);
    assert.equal(postCalls, 1);

    globalThis.fetch = async () => ({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: async () => ({ message: 'Token expired' }),
    });
    await assert.rejects(() => apiClient.get('/api/orders', { retries: 0, silent: true }), /Token expired/);
    assert.equal(unauthorizedCalled, true);
  });
});

test('Ecosystem & Guided Docs: contributing, templates, Extension SDK & guided tracks exist', () => {
  const requiredPaths = [
    'CONTRIBUTING.md',
    '.github/ISSUE_TEMPLATE/bug_report.yml',
    '.github/ISSUE_TEMPLATE/feature_request.yml',
    '.github/PULL_REQUEST_TEMPLATE.md',
    'docs/guides/EXTENSION_SDK.md',
    'src/tasks/laravel/generate.js',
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
