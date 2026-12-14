const root = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
const themeLabel = document.getElementById('themeToggleLabel');
const sidebar = document.getElementById('sidebar');
const sidebarToggle = document.getElementById('sidebarToggle');
const refreshBtn = document.getElementById('refreshBtn');

const syncThemeLabel = (theme) => {
  if (!themeLabel) return;
  themeLabel.textContent = theme === 'dark' ? 'Porcelain Light' : 'Obsidian Dark';
};

syncThemeLabel(root.getAttribute('data-bs-theme') || 'light');

themeToggle?.addEventListener('click', () => {
  const next = root.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-bs-theme', next);
  try {
    localStorage.setItem('xivig-global-theme', next);
  } catch {
    // Ignore storage restriction
  }
  syncThemeLabel(next);
});

sidebarToggle?.addEventListener('click', () => {
  const open = sidebar?.classList.toggle('is-open');
  sidebarToggle.setAttribute('aria-expanded', String(Boolean(open)));
});

refreshBtn?.addEventListener('click', () => {
  const users = document.getElementById('metricUsers');
  const latency = document.getElementById('metricLatency');
  if (users) users.textContent = (2450 + Math.floor(Math.random() * 120)).toLocaleString();
  if (latency) latency.textContent = `${36 + Math.floor(Math.random() * 14)} ms`;
});
