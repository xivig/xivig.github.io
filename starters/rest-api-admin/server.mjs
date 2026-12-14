import http from 'node:http';

const port = Number(process.env.API_PORT || 4000);
const orders = [
  { id: 'ORD-1041', customer: 'Northwind Cloud', total: 1490, status: 'Paid', updatedAt: '2026-12-14' },
  { id: 'ORD-1042', customer: 'Aperture Systems', total: 890, status: 'Pending', updatedAt: '2026-12-14' },
  { id: 'ORD-1043', customer: 'Helios BioLabs', total: 2450, status: 'Paid', updatedAt: '2026-12-13' },
];

const sendJson = (res, status, payload) => {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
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

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, service: 'xivig-starter-api', count: orders.length });
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/login') {
    try {
      const { email, password } = await readJsonBody(req);
      if (!email || !password || String(password).length < 6) {
        return sendJson(res, 422, { message: 'Provide a valid email and a password of at least 6 characters.' });
      }
      return sendJson(res, 200, {
        user: { email: String(email), role: 'Admin' },
        redirect: './index.html',
      });
    } catch (err) {
      return sendJson(res, 400, { message: err.message });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/orders') {
    if (url.searchParams.get('fail') === '1') {
      return sendJson(res, 503, { message: 'Simulated upstream database timeout.' });
    }
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const filtered = q
      ? orders.filter((o) => o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q))
      : orders;
    return sendJson(res, 200, { items: filtered, total: filtered.length });
  }

  if (req.method === 'POST' && url.pathname === '/api/orders') {
    try {
      const body = await readJsonBody(req);
      const customer = String(body.customer || '').trim();
      const total = Number(body.total || 0);
      if (!customer || !Number.isFinite(total) || total <= 0) {
        return sendJson(res, 422, { message: 'Customer name and positive total are required.' });
      }
      const created = {
        id: `ORD-${1040 + orders.length + 1}`,
        customer,
        total: Math.round(total),
        status: ['Paid', 'Pending'].includes(body.status) ? body.status : 'Pending',
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      orders.unshift(created);
      return sendJson(res, 201, created);
    } catch (err) {
      return sendJson(res, 400, { message: err.message });
    }
  }

  if (req.method === 'DELETE' && url.pathname.startsWith('/api/orders/')) {
    const id = decodeURIComponent(url.pathname.slice('/api/orders/'.length));
    const idx = orders.findIndex((o) => o.id === id);
    if (idx === -1) return sendJson(res, 404, { message: 'Order not found.' });
    orders.splice(idx, 1);
    return sendJson(res, 200, { deleted: id });
  }

  return sendJson(res, 404, { message: 'Route not found' });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`XIVIG REST Starter API listening on http://127.0.0.1:${port}`);
});
