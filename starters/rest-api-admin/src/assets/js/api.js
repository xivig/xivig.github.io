const DEFAULT_TIMEOUT_MS = 15_000;
const TOKEN_KEY = 'xivig_starter_token';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getStoredToken() {
  try {
    return typeof sessionStorage !== 'undefined' ? (sessionStorage.getItem(TOKEN_KEY) || '') : '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (typeof sessionStorage === 'undefined') return;
    if (token) sessionStorage.setItem(TOKEN_KEY, String(token));
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore restricted storage contexts
  }
}

export const apiClient = {
  async request(endpoint, options = {}) {
    const base = typeof window !== 'undefined' && window.XIVIG_API_BASE_URL ? String(window.XIVIG_API_BASE_URL) : '';
    const url = /^https?:\/\//i.test(endpoint) ? endpoint : `${base}${endpoint}`;
    const method = String(options.method || 'GET').toUpperCase();
    const isIdempotent = method === 'GET' || method === 'HEAD';
    const maxRetries = Number.isFinite(Number(options.retries)) ? Math.max(0, Number(options.retries)) : (isIdempotent ? 1 : 0);
    const timeoutMs = Number.isFinite(Number(options.timeout)) ? Number(options.timeout) : DEFAULT_TIMEOUT_MS;
    const transientStatuses = new Set([502, 503, 504]);

    const headers = new Headers(options.headers || {});
    headers.set('X-Requested-With', 'XMLHttpRequest');
    const token = getStoredToken();
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    if (csrf) headers.set('X-CSRF-TOKEN', csrf);

    let body = options.body;
    if (body && typeof body === 'object' && !(body instanceof FormData)) {
      if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
      body = JSON.stringify(body);
    }

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, {
          ...options,
          method,
          headers,
          body,
          credentials: 'same-origin',
          signal: options.signal || controller.signal,
        });
        const isJson = (res.headers.get('content-type') || '').includes('application/json');
        const data = isJson ? await res.json() : await res.text();
        if (!res.ok) {
          if (attempt < maxRetries && transientStatuses.has(res.status)) {
            await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
            continue;
          }
          if (res.status === 401) {
            setStoredToken('');
            window.dispatchEvent(new CustomEvent('xivig:session-expired', { detail: { endpoint } }));
          }
          const err = new Error(data?.message || `Request failed (${res.status})`);
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      } catch (err) {
        const transient = !err?.status && (err?.name === 'AbortError' || err instanceof TypeError);
        if (attempt < maxRetries && transient) {
          await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
          continue;
        }
        throw err;
      } finally {
        clearTimeout(timer);
      }
    }
  },
  get(endpoint, options) { return this.request(endpoint, { ...options, method: 'GET' }); },
  post(endpoint, body, options) { return this.request(endpoint, { ...options, method: 'POST', body }); },
  put(endpoint, body, options) { return this.request(endpoint, { ...options, method: 'PUT', body }); },
  delete(endpoint, options) { return this.request(endpoint, { ...options, method: 'DELETE' }); },
};
