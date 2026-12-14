const DEFAULT_TIMEOUT_MS = 15_000;

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const apiClient = {
  async request(endpoint, options = {}) {
    const base = typeof window !== 'undefined' && window.XIVIG_API_BASE_URL ? String(window.XIVIG_API_BASE_URL) : '';
    const url = /^https?:\/\//i.test(endpoint) ? endpoint : `${base}${endpoint}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeout || DEFAULT_TIMEOUT_MS);

    const headers = new Headers(options.headers || {});
    headers.set('X-Requested-With', 'XMLHttpRequest');
    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    if (csrf) headers.set('X-CSRF-TOKEN', csrf);

    let body = options.body;
    if (body && typeof body === 'object' && !(body instanceof FormData)) {
      if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
      body = JSON.stringify(body);
    }

    try {
      const res = await fetch(url, { ...options, headers, body, signal: controller.signal });
      const isJson = (res.headers.get('content-type') || '').includes('application/json');
      const data = isJson ? await res.json() : await res.text();
      if (!res.ok) {
        const err = new Error(data?.message || `Request failed (${res.status})`);
        err.status = res.status;
        err.data = data;
        throw err;
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  },
  get(endpoint, options) { return this.request(endpoint, { ...options, method: 'GET' }); },
  post(endpoint, body, options) { return this.request(endpoint, { ...options, method: 'POST', body }); },
  delete(endpoint, options) { return this.request(endpoint, { ...options, method: 'DELETE' }); },
};
