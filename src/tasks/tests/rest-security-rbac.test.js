import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import fsp from 'node:fs/promises';
import { spawn } from 'node:child_process';

function getFreePort() {
    return new Promise((resolve, reject) => {
        const srv = net.createServer();
        srv.once('error', reject);
        srv.listen(0, '127.0.0.1', () => {
            const { port } = srv.address();
            srv.close((err) => (err ? reject(err) : resolve(port)));
        });
    });
}

async function startRestStarterServer({ dbPath, ttlMs = '30000', requireAuth = '1' }) {
    const port = await getFreePort();
    const proc = spawn(process.execPath, [path.resolve('starters/rest-api-admin/server.mjs')], {
        env: {
            ...process.env,
            API_PORT: String(port),
            XIVIG_ORDERS_DB: dbPath,
            XIVIG_API_REQUIRE_AUTH: requireAuth,
            XIVIG_SESSION_TTL_MS: String(ttlMs),
        },
        stdio: ['ignore', 'pipe', 'pipe'],
    });

    await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Starter REST API server failed to start in time')), 6000);
        proc.stdout.on('data', (chunk) => {
            if (String(chunk).includes('listening')) {
                clearTimeout(timer);
                resolve();
            }
        });
        proc.stderr.on('data', (chunk) => {
            const text = String(chunk).trim();
            if (text) {
                clearTimeout(timer);
                reject(new Error(`Server stderr: ${text}`));
            }
        });
        proc.once('exit', (code) => {
            clearTimeout(timer);
            reject(new Error(`Server exited prematurely with code ${code}`));
        });
    });

    return { proc, baseUrl: `http://127.0.0.1:${port}` };
}

test('Security & RBAC Server Gate: enforces HMAC tokens, expiration, role permissions & input validation', async () => {
    const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'xivig-rbac-sec-'));
    const dbPath = path.join(tmpDir, 'orders.json');
    let srv = await startRestStarterServer({ dbPath, ttlMs: '30000', requireAuth: '1' });

    try {
        // 1. Unauthenticated access rejected with 401
        const unauthList = await fetch(`${srv.baseUrl}/api/orders`);
        assert.equal(unauthList.status, 401);

        // 2. Weak password / missing credentials rejected with 422
        const badLogin = await fetch(`${srv.baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'viewer@xivig.dev', password: '123' }),
        });
        assert.equal(badLogin.status, 422);

        // 3. Invalid JSON payload rejected with 400
        const badJson = await fetch(`${srv.baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{not valid json',
        });
        assert.equal(badJson.status, 400);

        // 4. Viewer role can read GET routes but is blocked (403) on POST, PUT, and DELETE
        const viewerAuth = await fetch(`${srv.baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'viewer@xivig.dev', password: 'Password123!' }),
        }).then((r) => r.json());
        assert.equal(viewerAuth.user.role, 'viewer');

        const viewerGet = await fetch(`${srv.baseUrl}/api/orders`, {
            headers: { Authorization: `Bearer ${viewerAuth.token}` },
        });
        assert.equal(viewerGet.status, 200);
        const listPayload = await viewerGet.json();
        const existingId = listPayload.items[0].id;

        for (const [method, endpoint, body] of [
            ['POST', '/api/orders', { customer: 'Escalation Test', total: 500 }],
            ['PUT', `/api/orders/${existingId}`, { total: 999 }],
            ['DELETE', `/api/orders/${existingId}`, null],
        ]) {
            const res = await fetch(`${srv.baseUrl}${endpoint}`, {
                method,
                headers: {
                    Authorization: `Bearer ${viewerAuth.token}`,
                    ...(body ? { 'Content-Type': 'application/json' } : {}),
                },
                ...(body ? { body: JSON.stringify(body) } : {}),
            });
            assert.equal(res.status, 403, `Expected 403 for viewer ${method} ${endpoint}`);
        }

        // 5. Tampered / forged HMAC Bearer token rejected with 401
        const [payloadPart, sigPart] = viewerAuth.token.split('.');
        const forgedSig = `${sigPart.slice(0, -2)}${sigPart.endsWith('AA') ? 'BB' : 'AA'}`;
        const tamperedRes = await fetch(`${srv.baseUrl}/api/orders`, {
            headers: { Authorization: `Bearer ${payloadPart}.${forgedSig}` },
        });
        assert.equal(tamperedRes.status, 401);

        // Escalating role in base64 payload without re-signing rejected with 401
        const escalatedPayload = Buffer.from(
            JSON.stringify({ email: 'viewer@xivig.dev', role: 'admin', exp: Date.now() + 60_000 })
        ).toString('base64url');
        const spoofRes = await fetch(`${srv.baseUrl}/api/orders`, {
            headers: { Authorization: `Bearer ${escalatedPayload}.${sigPart}` },
        });
        assert.equal(spoofRes.status, 401);

        // 6. Admin CRUD validation (422 negative total, 201 create, 200 update, 200 delete, 404 missing)
        const adminAuth = await fetch(`${srv.baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'admin@xivig.dev', password: 'Password123!', role: 'admin' }),
        }).then((r) => r.json());

        const invalidCreate = await fetch(`${srv.baseUrl}/api/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminAuth.token}` },
            body: JSON.stringify({ customer: 'Bad Order', total: -50 }),
        });
        assert.equal(invalidCreate.status, 422);

        const created = await fetch(`${srv.baseUrl}/api/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminAuth.token}` },
            body: JSON.stringify({ customer: 'Gate Verified Corp', total: 2250, status: 'Paid' }),
        }).then((r) => r.json());
        assert.ok(created.id);

        const updated = await fetch(`${srv.baseUrl}/api/orders/${created.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminAuth.token}` },
            body: JSON.stringify({ total: 2400 }),
        });
        assert.equal(updated.status, 200);
        assert.equal((await updated.json()).total, 2400);

        const delRes = await fetch(`${srv.baseUrl}/api/orders/${created.id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${adminAuth.token}` },
        });
        assert.equal(delRes.status, 200);

        const missingRes = await fetch(`${srv.baseUrl}/api/orders/ORD-DOES-NOT-EXIST`, {
            headers: { Authorization: `Bearer ${adminAuth.token}` },
        });
        assert.equal(missingRes.status, 404);
    } finally {
        srv.proc.kill();
    }

    // 7. Short TTL token expiry rejected cleanly with 401
    srv = await startRestStarterServer({ dbPath, ttlMs: '35', requireAuth: '1' });
    try {
        const shortAuth = await fetch(`${srv.baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'admin@xivig.dev', password: 'Password123!' }),
        }).then((r) => r.json());

        await new Promise((r) => setTimeout(r, 80));

        const expiredSession = await fetch(`${srv.baseUrl}/api/auth/session`, {
            headers: { Authorization: `Bearer ${shortAuth.token}` },
        });
        assert.equal(expiredSession.status, 401);

        const expiredOrders = await fetch(`${srv.baseUrl}/api/orders`, {
            headers: { Authorization: `Bearer ${shortAuth.token}` },
        });
        assert.equal(expiredOrders.status, 401);
    } finally {
        srv.proc.kill();
        await fsp.rm(tmpDir, { recursive: true, force: true });
    }
});
