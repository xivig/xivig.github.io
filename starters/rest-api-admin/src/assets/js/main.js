import { apiClient, escapeHtml, setStoredToken } from './api.js';

const ordersState = document.getElementById('ordersState');
const orderCount = document.getElementById('orderCount');
const orderSearch = document.getElementById('orderSearch');
const reloadBtn = document.getElementById('reloadBtn');
const simulateErrorBtn = document.getElementById('simulateErrorBtn');
const createOrderForm = document.getElementById('createOrderForm');
const formFeedback = document.getElementById('formFeedback');
const liveLoginForm = document.getElementById('liveLoginForm');
const sessionRoleBadge = document.getElementById('sessionRoleBadge');
const logoutBtn = document.getElementById('logoutBtn');
let currentPage = 1;
const pageSize = 5;

async function syncSessionHeader() {
  if (!sessionRoleBadge) return;
  try {
    const res = await apiClient.get('/api/auth/session', { retries: 0 });
    if (res.user) {
      sessionRoleBadge.textContent = `${res.user.email} (${res.user.role})`;
      logoutBtn?.classList.remove('d-none');
    } else {
      sessionRoleBadge.textContent = res.requireAuth ? 'Signed out' : 'Anonymous starter mode';
      logoutBtn?.classList.add('d-none');
    }
  } catch {
    sessionRoleBadge.textContent = 'Session expired';
  }
}

async function loadOrders({ fail = false, page = currentPage } = {}) {
  if (!ordersState) return;
  ordersState.innerHTML = '<div class="placeholder-glow py-3"><span class="placeholder col-12 mb-2"></span><span class="placeholder col-9"></span></div>';

  try {
    const q = encodeURIComponent(orderSearch?.value || '');
    const data = await apiClient.get(
      `/api/orders?q=${q}&page=${page}&pageSize=${pageSize}${fail ? '&fail=1' : ''}`,
      fail ? { retries: 0 } : {}
    );
    currentPage = data.page || 1;
    if (orderCount) orderCount.textContent = `${data.total} orders (page ${currentPage}/${data.totalPages || 1})`;

    if (!data.items.length) {
      ordersState.innerHTML = '<div class="text-center text-body-secondary py-4 small">No orders match this filter.</div>';
      return;
    }

    ordersState.innerHTML = `
      <div class="table-responsive">
        <table class="table align-middle mb-0">
          <thead><tr><th>ID</th><th>Customer</th><th>Total</th><th>Status</th><th></th></tr></thead>
          <tbody>
            ${data.items.map((o) => `
              <tr>
                <td class="font-monospace small">${escapeHtml(o.id)}</td>
                <td class="fw-semibold">${escapeHtml(o.customer)}</td>
                <td>$${Number(o.total).toLocaleString()}</td>
                <td><span class="badge rounded-pill ${o.status === 'Paid' ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'}">${escapeHtml(o.status)}</span></td>
                <td class="text-end"><button type="button" class="btn btn-sm btn-outline-danger rounded-pill" data-delete-id="${escapeHtml(o.id)}">Delete</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      <div class="d-flex justify-content-between align-items-center pt-3">
        <button type="button" id="prevOrdersPageBtn" class="btn btn-sm btn-outline-secondary rounded-pill" ${currentPage <= 1 ? 'disabled' : ''}>Prev</button>
        <span class="small text-body-secondary">Page ${currentPage} of ${data.totalPages || 1}</span>
        <button type="button" id="nextOrdersPageBtn" class="btn btn-sm btn-outline-secondary rounded-pill" ${currentPage >= (data.totalPages || 1) ? 'disabled' : ''}>Next</button>
      </div>`;

    document.getElementById('prevOrdersPageBtn')?.addEventListener('click', () => loadOrders({ page: Math.max(1, currentPage - 1) }));
    document.getElementById('nextOrdersPageBtn')?.addEventListener('click', () => loadOrders({ page: currentPage + 1 }));

    ordersState.querySelectorAll('[data-delete-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await apiClient.delete(`/api/orders/${encodeURIComponent(btn.dataset.deleteId)}`);
          await loadOrders();
        } catch (err) {
          if (formFeedback) formFeedback.textContent = err.message;
        }
      });
    });
  } catch (err) {
    ordersState.innerHTML = `
      <div class="alert alert-danger d-flex justify-content-between align-items-center mb-0" role="alert">
        <span class="small">${escapeHtml(err.message)}</span>
        <button type="button" id="retryOrdersBtn" class="btn btn-sm btn-danger rounded-pill">Retry</button>
      </div>`;
    document.getElementById('retryOrdersBtn')?.addEventListener('click', () => loadOrders());
  }
}

orderSearch?.addEventListener('input', () => {
  currentPage = 1;
  loadOrders({ page: 1 });
});
reloadBtn?.addEventListener('click', () => loadOrders());
simulateErrorBtn?.addEventListener('click', () => loadOrders({ fail: true }));

logoutBtn?.addEventListener('click', async () => {
  await apiClient.post('/api/auth/logout', {}).catch(() => {});
  setStoredToken('');
  await syncSessionHeader();
  await loadOrders();
});

createOrderForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const customer = document.getElementById('customerInput')?.value;
  const total = Number(document.getElementById('totalInput')?.value);
  try {
    const created = await apiClient.post('/api/orders', { customer, total });
    if (formFeedback) formFeedback.textContent = `Created ${created.id}`;
    createOrderForm.reset();
    await loadOrders({ page: 1 });
  } catch (err) {
    if (formFeedback) formFeedback.textContent = err.message;
  }
});

liveLoginForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const alertEl = document.getElementById('loginAlert');
  const email = document.getElementById('loginEmail')?.value;
  const password = document.getElementById('loginPassword')?.value;
  const role = document.getElementById('loginRole')?.value || 'admin';
  try {
    const res = await apiClient.post('/api/auth/login', { email, password, role });
    if (res.token) setStoredToken(res.token);
    if (alertEl) {
      alertEl.className = 'alert alert-success py-2 small';
      alertEl.textContent = `Signed in as ${res.user.email} (${res.user.role}). Redirecting...`;
    }
    setTimeout(() => { window.location.href = './index.html'; }, 500);
  } catch (err) {
    if (alertEl) {
      alertEl.className = 'alert alert-danger py-2 small';
      alertEl.textContent = err.message;
    }
  }
});

if (ordersState) {
  syncSessionHeader();
  loadOrders();
}
