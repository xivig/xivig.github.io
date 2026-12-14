import { Collapse, Dropdown } from 'bootstrap';

window.bootstrap = { Collapse, Dropdown };

document.getElementById('themeToggle')?.addEventListener('click', () => {
  const html = document.documentElement;
  const next = html.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-bs-theme', next);
  try {
    localStorage.setItem('xivig-global-theme', next);
  } catch {
    // Ignore storage error
  }
});

const dropdownWrap = document.querySelector('.xv-hover-dropdown');
const toggleBtn = document.getElementById('resourcesToggle');
if (dropdownWrap && toggleBtn) {
  Dropdown.getOrCreateInstance(toggleBtn, { display: 'static' });
  let closeTimer = null;
  dropdownWrap.addEventListener('mouseenter', () => {
    if (closeTimer) clearTimeout(closeTimer);
    if (window.matchMedia('(min-width: 992px) and (hover: hover)').matches) {
      dropdownWrap.classList.add('is-hover-open');
    }
  });
  dropdownWrap.addEventListener('mouseleave', () => {
    closeTimer = setTimeout(() => dropdownWrap.classList.remove('is-hover-open'), 160);
  });
}

document.getElementById('docFilter')?.addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase();
  document.querySelectorAll('[data-topic]').forEach((card) => {
    const text = `${card.dataset.topic} ${card.textContent}`.toLowerCase();
    card.classList.toggle('d-none', Boolean(q && !text.includes(q)));
  });
});
