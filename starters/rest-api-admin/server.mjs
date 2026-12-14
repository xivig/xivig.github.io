import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = fs.realpathSync.native(path.dirname(fileURLToPath(import.meta.url)));
const port = Number(process.env.API_PORT || 4000);
const REQUIRE_AUTH = process.env.XIVIG_API_REQUIRE_AUTH === '1';
const DB_PATH = path.resolve(process.env.XIVIG_ORDERS_DB || path.join(__dirname, '.data', 'orders.json'));
const SESSION_TTL_MS = Number(process.env.XIVIG_SESSION_TTL_MS || 8 * 60 * 60 * 1000);

const DEFAULT_ORDERS = [
  { id: 'ORD-1041', customer: 'Northwind Cloud', total: 1490, status: 'Paid', updatedAt: '2026-12-14' },
  { id: 'ORD-1042', customer: 'Aperture Systems', total: 890, status: 'Pending', updatedAt: '2026-12-14' },
  { id: 'ORD-1043', customer: 'Helios BioLabs', total: 2450, status: 'Paid', updatedAt: '2026-12-13' },
];

function ensureSecret() {
  if (process.env.XIVIG_API_SECRET) return process.env.XIVIG_API_SECRET;
  const secretPath = path.join(path.dirname(DB_PATH), '.session-secret');
  try {
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    fs.mkdirSync(path.dirname(secretPath), { recursive: true });
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretPath, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const TOKEN_SECRET = ensureSecret();

function loadOrders() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Re-seed if storage file is corrupted or unreadable
  }
  const initial = DEFAULT_ORDERS.map((o) => ({ ...o }));
  saveOrders(initial);
  return initial;
}

function saveOrders(list) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(list, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

let orders = loadOrders();

function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object' || Number(parsed.exp) <= Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const out = {};
  raw.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  });
  return out;
}

function extractPresentedToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  const cookies = parseCookies(req);
  return cookies.xivig_session || '';
}

function resolveRoleFromLogin(email, requestedRole) {
  const normalized = String(requestedRole || '').trim().toLowerCase();
  if (['admin', 'editor', 'viewer'].includes(normalized)) return normalized;
  const lowerEmail = String(email || '').toLowerCase();
  if (lowerEmail.startsWith('viewer@')) return 'viewer';
  if (lowerEmail.startsWith('editor@')) return 'editor';
  return 'admin';
}

const sendJson = (res, status, payload, extraHeaders = {}) => {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
};

const readJsonBody = (req) => new Promise((resolve, reject) => {
  let raw = '';
  req.on('data', (chunk) => {
    raw += chunk;
    if (raw.length > 65_536) reject(new Error('Payload too large'));
  });
  req.on('end', () => {
    try {
      resolve(raw ? JSON.parse(raw) : {});
    } catch {
      reject(new Error('Invalid JSON'));
    }
  });
});

function authorizeRequest(req, res, allowedRoles = ['admin', 'editor', 'viewer']) {
  const token = extractPresentedToken(req);
  if (!token) {
    if (REQUIRE_AUTH) {
      sendJson(res, 401, { message: 'Authentication required. Sign in at /api/auth/login.' });
      return null;
    }
    return { email: 'local-starter', role: 'admin', anonymous: true };
  }

  const session = verifyToken(token);
  if (!session) {
    sendJson(res, 401, { message: 'Session expired or invalid token.' });
    return null;
  }
  if (!allowedRoles.includes(session.role)) {
    sendJson(res, 403, { message: `Forbidden: "${session.role}" role cannot perform ${req.method} on this resource.` });
    return null;
  }
  return session;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, service: 'xivig-starter-api', count: orders.length, requireAuth: REQUIRE_AUTH });
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/login') {
    try {
      const { email, password, role } = await readJsonBody(req);
      if (!email || !password || String(password).length < 6) {
        return sendJson(res, 422, { message: 'Provide a valid email and a password of at least 6 characters.' });
      }
      const assignedRole = resolveRoleFromLogin(email, role);
      const expiresAt = Date.now() + SESSION_TTL_MS;
      const user = { email: String(email).trim(), role: assignedRole };
      const token = signToken({ ...user, exp: expiresAt });
      const cookie = `xivig_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`;
      return sendJson(res, 200, {
        token,
        user,
        expiresAt: new Date(expiresAt).toISOString(),
        redirect: './index.html',
      }, { 'Set-Cookie': cookie });
    } catch (err) {
      return sendJson(res, 400, { message: err.message });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/auth/session') {
    const token = extractPresentedToken(req);
    const session = token ? verifyToken(token) : null;
    if (token && !session) {
      return sendJson(res, 401, { message: 'Session expired or invalid token.' });
    }
    return sendJson(res, 200, {
      authenticated: Boolean(session),
      requireAuth: REQUIRE_AUTH,
      user: session ? { email: session.email, role: session.role } : null,
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': 'xivig_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0' });
  }

  if (req.method === 'GET' && url.pathname === '/api/orders') {
    if (!authorizeRequest(req, res, ['admin', 'editor', 'viewer'])) return;
    if (url.searchParams.get('fail') === '1') {
      return sendJson(res, 503, { message: 'Simulated upstream database timeout.' });
    }
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const filtered = q
      ? orders.filter((o) => o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q))
      : orders;
    const total = filtered.length;
    const rawPageSize = Number(url.searchParams.get('pageSize') || 0);
    const pageSize = rawPageSize > 0 ? Math.min(100, rawPageSize) : Math.max(1, total || 10);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(Math.max(1, Number(url.searchParams.get('page') || 1)), totalPages);
    const items = rawPageSize > 0 ? filtered.slice((page - 1) * pageSize, page * pageSize) : filtered;
    return sendJson(res, 200, { items, total, page, pageSize, totalPages });
  }

  if (req.method === 'GET' && url.pathname.startsWith('/api/orders/')) {
    if (!authorizeRequest(req, res, ['admin', 'editor', 'viewer'])) return;
    const id = decodeURIComponent(url.pathname.slice('/api/orders/'.length));
    const found = orders.find((o) => o.id === id);
    if (!found) return sendJson(res, 404, { message: 'Order not found.' });
    return sendJson(res, 200, found);
  }

  if (req.method === 'POST' && url.pathname === '/api/orders') {
    if (!authorizeRequest(req, res, ['admin', 'editor'])) return;
    try {
      const body = await readJsonBody(req);
      const customer = String(body.customer || '').trim();
      const total = Number(body.total || 0);
      if (!customer || !Number.isFinite(total) || total <= 0) {
        return sendJson(res, 422, { message: 'Customer name and positive total are required.' });
      }
      const nextSeq = orders.reduce((max, o) => {
        const m = /^ORD-(\d+)$/.exec(String(o.id || ''));
        return m ? Math.max(max, Number(m[1])) : max;
      }, 1040) + 1;
      const created = {
        id: `ORD-${nextSeq}`,
        customer,
        total: Math.round(total),
        status: ['Paid', 'Pending'].includes(body.status) ? body.status : 'Pending',
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      orders.unshift(created);
      saveOrders(orders);
      return sendJson(res, 201, created);
    } catch (err) {
      return sendJson(res, 400, { message: err.message });
    }
  }

  if (req.method === 'PUT' && url.pathname.startsWith('/api/orders/')) {
    if (!authorizeRequest(req, res, ['admin', 'editor'])) return;
    const id = decodeURIComponent(url.pathname.slice('/api/orders/'.length));
    const idx = orders.findIndex((o) => o.id === id);
    if (idx === -1) return sendJson(res, 404, { message: 'Order not found.' });
    try {
      const body = await readJsonBody(req);
      const nextCustomer = body.customer !== undefined ? String(body.customer).trim() : orders[idx].customer;
      const nextTotal = body.total !== undefined ? Number(body.total) : orders[idx].total;
      if (!nextCustomer || !Number.isFinite(nextTotal) || nextTotal <= 0) {
        return sendJson(res, 422, { message: 'Customer name and positive total are required.' });
      }
      orders[idx] = {
        ...orders[idx],
        customer: nextCustomer,
        total: Math.round(nextTotal),
        status: ['Paid', 'Pending'].includes(body.status) ? body.status : orders[idx].status,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      saveOrders(orders);
      return sendJson(res, 200, orders[idx]);
    } catch (err) {
      return sendJson(res, 400, { message: err.message });
    }
  }

  if (req.method === 'DELETE' && url.pathname.startsWith('/api/orders/')) {
    if (!authorizeRequest(req, res, ['admin', 'editor'])) return;
    const id = decodeURIComponent(url.pathname.slice('/api/orders/'.length));
    const idx = orders.findIndex((o) => o.id === id);
    if (idx === -1) return sendJson(res, 404, { message: 'Order not found.' });
    orders.splice(idx, 1);
    saveOrders(orders);
    return sendJson(res, 200, { deleted: id });
  }

  return sendJson(res, 404, { message: 'Route not found' });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`XIVIG REST Starter API listening on http://127.0.0.1:${port}`);
});
