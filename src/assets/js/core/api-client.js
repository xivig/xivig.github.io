/**
 * XIVIG Centralized API Client & Error Handler
 * Standardizes API communication, CSRF protection, and error notification
 * across static demo and production backend environments.
 */

class XivigApiClient {
    constructor() {
        const hasWindow = typeof window !== 'undefined';
        this.config = {
            baseUrl: (hasWindow && window.XIVIG_API_BASE_URL) || '',
            isPrototypeMode: hasWindow ? window.XIVIG_PROTOTYPE_MODE !== false : true,
            timeout: 15000,
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            }
        };

        this.initCsrf();
    }

    /**
     * Automatically extracts CSRF token from Laravel meta tag if present
     */
    initCsrf() {
        if (typeof document === 'undefined') return;
        const metaTag = document.querySelector('meta[name="csrf-token"]');
        if (metaTag && metaTag.content) {
            this.config.headers['X-CSRF-TOKEN'] = metaTag.content;
            this.config.headers['X-Requested-With'] = 'XMLHttpRequest';
        }
    }

    /**
     * Centralized request handler with idempotent retry/backoff, 401 session-expiry hook, and timeout mapping
     */
    async request(endpoint, options = {}) {
        this.initCsrf();

        const url = endpoint.startsWith('http://') || endpoint.startsWith('https://')
            ? endpoint
            : `${this.config.baseUrl}${endpoint}`;

        const isMockTarget = !endpoint || endpoint === '#' || endpoint === '/' || endpoint.startsWith('#');

        if (isMockTarget) {
            console.info(`[XIVIG ApiClient] Prototype Request to [${endpoint}]:`, options.body || {});
            return {
                ok: true,
                status: 200,
                mock: true,
                message: 'Prototype simulation: Action recorded successfully without backend persistence.',
                data: options.body ? (typeof options.body === 'string' ? JSON.parse(options.body) : options.body) : null
            };
        }

        const method = String(options.method || 'GET').toUpperCase();
        const isIdempotent = method === 'GET' || method === 'HEAD';
        const maxRetries = Number.isFinite(Number(options.retries))
            ? Math.max(0, Number(options.retries))
            : (isIdempotent ? 2 : 0);
        const retryDelayMs = Number.isFinite(Number(options.retryDelayMs))
            ? Math.max(0, Number(options.retryDelayMs))
            : 200;
        const timeoutMs = Number.isFinite(Number(options.timeout))
            ? Math.max(100, Number(options.timeout))
            : this.config.timeout;
        const transientStatuses = new Set([502, 503, 504]);

        for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

            try {
                const headers = { ...this.config.headers, ...(options.headers || {}) };

                // If body is FormData, let browser set Content-Type with boundary
                if (options.body instanceof FormData) {
                    delete headers['Content-Type'];
                }

                const fetchOptions = { ...options };
                delete fetchOptions.retries;
                delete fetchOptions.retryDelayMs;
                delete fetchOptions.timeout;
                delete fetchOptions.silent;
                delete fetchOptions.skipAuthRedirect;

                const response = await fetch(url, {
                    ...fetchOptions,
                    method,
                    headers,
                    signal: options.signal || controller.signal
                });

                clearTimeout(timeoutId);

                let data;
                const contentType = response.headers?.get?.('content-type') || '';
                if (contentType.includes('application/json')) {
                    data = await response.json();
                } else {
                    data = await response.text();
                }

                if (!response.ok) {
                    const error = new Error(data?.message || `HTTP ${response.status}: Request failed`);
                    error.status = response.status;
                    error.data = data;

                    if (attempt < maxRetries && transientStatuses.has(response.status)) {
                        await new Promise((r) => setTimeout(r, retryDelayMs * (attempt + 1)));
                        continue;
                    }

                    if (response.status === 401) {
                        this.handleUnauthorized(error, endpoint, options);
                    }
                    throw error;
                }

                return {
                    ok: true,
                    status: response.status,
                    data
                };
            } catch (err) {
                clearTimeout(timeoutId);
                const isTransientError = !err?.status && (err?.name === 'AbortError' || err instanceof TypeError);
                if (attempt < maxRetries && isTransientError && !options.signal?.aborted) {
                    await new Promise((r) => setTimeout(r, retryDelayMs * (attempt + 1)));
                    continue;
                }
                if (!options.silent) {
                    this.handleError(err, endpoint);
                }
                throw err;
            }
        }
    }

    /**
     * Handle expired or unauthorized (401) session responses uniformly
     */
    handleUnauthorized(error, endpoint, options = {}) {
        if (typeof window === 'undefined') return;
        const authCfg = window.XIVIG_AUTH_CONFIG;
        try {
            if (typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
                window.dispatchEvent(new CustomEvent('xivig:session-expired', {
                    detail: { status: 401, endpoint, message: error?.message || 'Session expired' }
                }));
            }
        } catch {
            // Ignore CustomEvent issues in restricted test environments
        }
        if (typeof authCfg?.onUnauthorized === 'function') {
            try {
                authCfg.onUnauthorized(error, endpoint);
            } catch {
                // Keep API rejection intact if custom handler throws
            }
        }
        if (
            !options.skipAuthRedirect &&
            typeof authCfg?.loginUrl === 'string' &&
            authCfg.loginUrl.trim() &&
            !/^\s*(javascript|data|vbscript):/i.test(authCfg.loginUrl) &&
            window.location &&
            !window.location.href.includes(authCfg.loginUrl)
        ) {
            window.location.href = authCfg.loginUrl;
        }
    }

    get(endpoint, options = {}) {
        return this.request(endpoint, { ...options, method: 'GET' });
    }

    post(endpoint, body, options = {}) {
        const serialized = (body instanceof FormData || typeof body === 'string') ? body : JSON.stringify(body);
        return this.request(endpoint, { ...options, method: 'POST', body: serialized });
    }

    put(endpoint, body, options = {}) {
        const serialized = (body instanceof FormData || typeof body === 'string') ? body : JSON.stringify(body);
        return this.request(endpoint, { ...options, method: 'PUT', body: serialized });
    }

    delete(endpoint, options = {}) {
        return this.request(endpoint, { ...options, method: 'DELETE' });
    }

    /**
     * Centralized Error Presentation
     */
    handleError(error, endpoint) {
        console.error(`[XIVIG ApiClient Error] [${endpoint}]:`, error);

        const message = error.name === 'AbortError'
            ? 'Request timed out. Please check your network connection.'
            : (error.message || 'An unexpected server error occurred.');

        if (typeof window.Swal !== 'undefined') {
            window.Swal.fire({
                icon: 'error',
                title: 'Action Failed',
                text: message,
                confirmButtonColor: '#4059E8'
            });
        }
    }
}

// Global Singleton Instance
export const apiClient = new XivigApiClient();
if (typeof window !== 'undefined') {
    window.xivigApi = apiClient;
}
