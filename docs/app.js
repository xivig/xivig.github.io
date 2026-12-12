(() => {
  const input = document.querySelector('#doc-search');
  const results = document.querySelector('#search-results');
  const sections = [...document.querySelectorAll('.doc-section, .hero')];
  const nav = [...document.querySelectorAll('.nav-link')];
  const tocLinks = [...document.querySelectorAll('.toc a')];
  const menu = document.querySelector('.menu-toggle');
  const sidebar = document.querySelector('.sidebar');
  const progressBar = document.querySelector('#read-progress');
  const breadcrumbCurrent = document.querySelector('#breadcrumb-current');
  const themeToggle = document.querySelector('#theme-toggle');

  const THEME_KEY = 'xivig_docs_theme_v1';

  const applyTheme = (theme) => {
    const mode = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', mode);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', mode === 'light' ? '#f8fafc' : '#070b14');
    if (themeToggle) {
      themeToggle.textContent = mode === 'light' ? '☾ Obsidian Dark' : '☀ Porcelain Light';
      themeToggle.setAttribute('aria-pressed', String(mode === 'light'));
    }
    try { localStorage.setItem(THEME_KEY, mode); } catch {}
  };

  let savedTheme = 'dark';
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') savedTheme = stored;
  } catch {}
  applyTheme(savedTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
    });
  }

  const escapeHtml = (str) => String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const formatInline = (text) => {
    let safe = escapeHtml(text);
    safe = safe.replace(/`([^`]+)`/g, '<code>$1</code>');
    safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    safe = safe.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    // Support linked shield badges [![alt](img)](href) and plain images ![alt](img)
    safe = safe.replace(/\[!\[([^\]]*)\]\(([^)]+)\)\]\(([^)]+)\)/g, (_m, alt, imgSrc, href) => {
      const cleanHref = String(href || '').trim();
      const cleanImg = String(imgSrc || '').trim();
      if (/^(javascript|data|vbscript):/i.test(cleanHref) || /^(javascript|data|vbscript):/i.test(cleanImg)) return alt;
      return `<a href="${escapeHtml(cleanHref)}" target="_blank" rel="noopener noreferrer"><img src="${escapeHtml(cleanImg)}" alt="${alt}" style="vertical-align:middle"></a>`;
    });
    safe = safe.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt, imgSrc) => {
      const cleanImg = String(imgSrc || '').trim();
      if (/^(javascript|data|vbscript):/i.test(cleanImg)) return alt;
      return `<img src="${escapeHtml(cleanImg)}" alt="${alt}">`;
    });
    safe = safe.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, url) => {
      const clean = String(url || '').trim();
      if (/^(javascript|data|vbscript):/i.test(clean)) return label;
      const mdMatch = clean.match(/(?:^|\/)([A-Za-z0-9_.-]+\.md)$/);
      if (mdMatch && !clean.startsWith('http://') && !clean.startsWith('https://')) {
        return `<a href="./guides/${escapeHtml(mdMatch[1])}" data-guide-file="${escapeHtml(mdMatch[1])}">${label}</a>`;
      }
      const isExternal = clean.startsWith('http://') || clean.startsWith('https://');
      const targetAttr = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${escapeHtml(clean)}"${targetAttr}>${label}</a>`;
    });
    return safe;
  };

  const renderMarkdownToHtml = (md) => {
    const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let inCode = false;
    let codeLang = '';
    let codeBuf = [];
    let listType = null;
    let tableRows = [];

    const flushList = () => {
      if (!listType) return;
      out.push(`</${listType}>`);
      listType = null;
    };

    const flushTable = () => {
      if (!tableRows.length) return;
      const parseCells = (row) => row.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => formatInline(c.trim()));
      const header = parseCells(tableRows[0]);
      const bodyRows = tableRows.slice(2);
      out.push('<div class="md-table-wrap"><table class="md-table"><thead><tr>' + header.map((h) => `<th>${h}</th>`).join('') + '</tr></thead><tbody>');
      for (const r of bodyRows) {
        const cells = parseCells(r);
        out.push('<tr>' + cells.map((c) => `<td>${c}</td>`).join('') + '</tr>');
      }
      out.push('</tbody></table></div>');
      tableRows = [];
    };

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (line.startsWith('```')) {
        flushList();
        flushTable();
        if (!inCode) {
          inCode = true;
          codeLang = line.slice(3).trim() || 'TEXT';
          codeBuf = [];
        } else {
          inCode = false;
          const rawCode = codeBuf.join('\n');
          out.push(
            `<div class="code-head"><span>${escapeHtml(codeLang.toUpperCase())}</span>` +
            `<button type="button" class="copy md-copy-btn">Copy</button></div>` +
            `<pre><code>${escapeHtml(rawCode)}</code></pre>`
          );
        }
        continue;
      }
      if (inCode) {
        codeBuf.push(line);
        continue;
      }

      if (line.trim().startsWith('|') && line.includes('|')) {
        flushList();
        tableRows.push(line.trim());
        continue;
      }
      flushTable();

      const trimmedLine = line.trim();
      if (trimmedLine === '<details>' || trimmedLine === '</details>') {
        flushList();
        flushTable();
        out.push(trimmedLine);
        continue;
      }
      const sumMatch = trimmedLine.match(/^<summary>(.+)<\/summary>$/i);
      if (sumMatch) {
        flushList();
        flushTable();
        out.push(`<summary>${escapeHtml(sumMatch[1])}</summary>`);
        continue;
      }

      if (/^---+$/.test(trimmedLine)) {
        flushList();
        out.push('<hr class="md-hr">');
        continue;
      }
      const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        flushList();
        const level = hMatch[1].length;
        out.push(`<h${level}>${formatInline(hMatch[2])}</h${level}>`);
        continue;
      }
      if (line.startsWith('> ')) {
        flushList();
        out.push(`<div class="tip"><p>${formatInline(line.slice(2))}</p></div>`);
        continue;
      }
      const ulMatch = line.match(/^\s*[-*]\s+(.+)$/);
      if (ulMatch) {
        if (listType !== 'ul') {
          flushList();
          listType = 'ul';
          out.push('<ul>');
        }
        out.push(`<li>${formatInline(ulMatch[1])}</li>`);
        continue;
      }
      const olMatch = line.match(/^\s*\d+\.\s+(.+)$/);
      if (olMatch) {
        if (listType !== 'ol') {
          flushList();
          listType = 'ol';
          out.push('<ol>');
        }
        out.push(`<li>${formatInline(olMatch[1])}</li>`);
        continue;
      }
      flushList();
      if (line.trim()) {
        out.push(`<p>${formatInline(line)}</p>`);
      }
    }
    flushList();
    flushTable();
    return out.join('\n');
  };

  const guides = Array.isArray(window.XIVIG_GUIDES_DATA) ? window.XIVIG_GUIDES_DATA : [];
  const pillsBar = document.querySelector('#guide-pills-bar');
  const guidesGrid = document.querySelector('#architecture-guides-grid');
  const sideGuidesNav = document.querySelector('#sidebar-guides-nav');
  const topActions = document.querySelector('#doc-top-actions');
  const readerPanel = document.querySelector('#guide-reader-panel');
  const readerTitle = document.querySelector('#guide-reader-title');
  const readerMeta = document.querySelector('#guide-reader-meta');
  const readerRaw = document.querySelector('#guide-reader-raw');
  const readerCopy = document.querySelector('#guide-reader-copy');
  const readerBody = document.querySelector('#guide-reader-body');
  const readerClose = document.querySelector('#guide-reader-close');
  const prevBtn = document.querySelector('#guide-prev-btn');
  const nextBtn = document.querySelector('#guide-next-btn');

  let activeGuideIndex = 0;

  if (topActions && window.location.pathname.includes('/documentation/')) {
    const back = document.createElement('a');
    back.className = 'github-link';
    back.href = '../index.html';
    back.textContent = '← Admin App';
    topActions.prepend(back);
  }

  const estimateReadMin = (content) => Math.max(1, Math.ceil((content || '').trim().split(/\s+/).length / 220));
  const formatKb = (content) => `${Math.max(0.5, (content || '').length / 1024).toFixed(1)} KB`;

  const bindCodeCopyButtons = (container) => {
    container.querySelectorAll('.md-copy-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pre = btn.closest('.code-head')?.nextElementSibling;
        const text = pre ? pre.innerText : '';
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = 'Copied!';
          setTimeout(() => { btn.textContent = 'Copy'; }, 1400);
        } catch {
          btn.textContent = 'Select code';
        }
      });
    });
  };

  const openGuide = (guide, shouldScroll = true) => {
    if (!guide || !readerPanel || !readerBody || !readerTitle) return;
    activeGuideIndex = Math.max(0, guides.findIndex((g) => g.file === guide.file));
    readerTitle.textContent = guide.title || guide.file;
    if (readerMeta) {
      readerMeta.textContent = `${guide.file}  •  ${estimateReadMin(guide.content)} min read  •  ${formatKb(guide.content)}`;
    }
    if (readerRaw) readerRaw.href = guide.path;
    readerBody.innerHTML = renderMarkdownToHtml(guide.content);
    readerBody.querySelectorAll('a[data-guide-file]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const targetGuide = guides.find((item) => item.file === anchor.dataset.guideFile);
        if (targetGuide) {
          e.preventDefault();
          openGuide(targetGuide, true);
        }
      });
    });
    bindCodeCopyButtons(readerBody);
    readerPanel.hidden = false;

    if (breadcrumbCurrent) breadcrumbCurrent.textContent = `Guides / ${guide.title || guide.file}`;

    document.querySelectorAll('[data-guide-file]').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.guideFile === guide.file);
      el.classList.toggle('active', el.dataset.guideFile === guide.file && el.classList.contains('nav-link'));
    });

    if (prevBtn) {
      const prevGuide = guides[activeGuideIndex - 1];
      prevBtn.disabled = !prevGuide;
      prevBtn.textContent = prevGuide ? `← ${prevGuide.file.replace(/\.md$/, '').replace(/_/g, ' ')}` : '← Start of Guides';
    }
    if (nextBtn) {
      const nextGuide = guides[activeGuideIndex + 1];
      nextBtn.disabled = !nextGuide;
      nextBtn.textContent = nextGuide ? `${nextGuide.file.replace(/\.md$/, '').replace(/_/g, ' ')} →` : 'End of Guides →';
    }

    if (shouldScroll) {
      readerPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (activeGuideIndex > 0) openGuide(guides[activeGuideIndex - 1], true);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (activeGuideIndex < guides.length - 1) openGuide(guides[activeGuideIndex + 1], true);
    });
  }
  if (readerCopy) {
    readerCopy.addEventListener('click', async () => {
      const active = guides[activeGuideIndex];
      if (!active) return;
      try {
        await navigator.clipboard.writeText(active.content || '');
        readerCopy.textContent = 'Copied .md!';
        setTimeout(() => { readerCopy.textContent = 'Copy Markdown'; }, 1500);
      } catch {
        readerCopy.textContent = 'Copy unavailable';
      }
    });
  }

  if (guides.length) {
    if (pillsBar) {
      pillsBar.replaceChildren();
      guides.forEach((g) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'guide-pill';
        btn.setAttribute('role', 'tab');
        btn.dataset.guideFile = g.file;
        btn.textContent = g.title.replace(/\s+-\s+.*$/, '');
        btn.addEventListener('click', () => openGuide(g, true));
        pillsBar.appendChild(btn);
      });
    }

    if (guidesGrid) {
      guidesGrid.replaceChildren();
      guides.forEach((g) => {
        const card = document.createElement('article');
        const h3 = document.createElement('h3');
        const a = document.createElement('a');
        a.href = g.path;
        a.textContent = g.title;
        a.dataset.guideFile = g.file;
        h3.appendChild(a);
        const desc = document.createElement('p');
        const snippet = g.content.replace(/^#.*$/m, '').replace(/[#*`>|]/g, '').replace(/\s+/g, ' ').trim();
        desc.textContent = snippet.slice(0, 108) + (snippet.length > 108 ? '…' : '');
        const meta = document.createElement('span');
        meta.className = 'guide-card-meta';
        meta.textContent = `${estimateReadMin(g.content)} min read · ${formatKb(g.content)}`;
        card.append(h3, desc, meta);
        guidesGrid.appendChild(card);
      });
    }

    if (sideGuidesNav) {
      sideGuidesNav.replaceChildren();
      guides.forEach((g) => {
        const link = document.createElement('a');
        link.className = 'nav-link';
        link.href = g.path;
        link.dataset.guideFile = g.file;
        link.textContent = g.file.replace(/\.md$/, '').replace(/_/g, ' ');
        link.addEventListener('click', (e) => {
          e.preventDefault();
          openGuide(g, true);
          sidebar.classList.remove('open');
          menu.setAttribute('aria-expanded', 'false');
        });
        sideGuidesNav.appendChild(link);
      });
    }

    const hashGuide = window.location.hash.startsWith('#guide=')
      ? window.location.hash.slice(7)
      : '';
    const initialGuide = guides.find((g) => g.file === hashGuide) || guides[0];
    if (initialGuide) {
      openGuide(initialGuide, Boolean(hashGuide));
    }
  }

  document.querySelectorAll('a[href^="./guides/"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const targetFile = link.getAttribute('href').split('/').pop();
      const match = guides.find((g) => g.file === targetFile);
      if (match) {
        event.preventDefault();
        openGuide(match);
      }
    });
  });

  if (readerClose && readerPanel) {
    readerClose.addEventListener('click', () => {
      readerPanel.hidden = true;
    });
  }

  let selectedIndex = -1;
  const closeResults = () => {
    results.hidden = true;
    results.innerHTML = '';
    selectedIndex = -1;
  };

  const highlightSelection = (items) => {
    items.forEach((el, idx) => el.classList.toggle('is-selected', idx === selectedIndex));
  };

  const search = (value) => {
    const query = value.trim().toLowerCase();
    if (!query) return closeResults();
    const sectionMatches = sections.map((section) => {
      const title = section.dataset.title || section.querySelector('h1')?.innerText || '';
      const text = section.innerText.toLowerCase();
      return { id: section.id, title, text, excerpt: section.innerText.replace(/\s+/g, ' ').slice(0, 140) };
    }).filter((item) => item.title.toLowerCase().includes(query) || item.text.includes(query));

    const guideMatches = guides
      .filter((g) => g.title.toLowerCase().includes(query) || g.content.toLowerCase().includes(query))
      .map((g) => ({
        guide: g,
        title: `Guide: ${g.title}`,
        excerpt: g.content.replace(/[#*`]/g, '').replace(/\s+/g, ' ').slice(0, 140),
      }));

    const combined = [...sectionMatches, ...guideMatches].slice(0, 8);
    results.replaceChildren();
    selectedIndex = combined.length ? 0 : -1;

    if (combined.length) {
      combined.forEach((item, idx) => {
        const link = document.createElement('a');
        if (idx === 0) link.classList.add('is-selected');
        if (item.guide) {
          link.href = item.guide.path;
          link.addEventListener('click', (e) => {
            e.preventDefault();
            closeResults();
            openGuide(item.guide);
          });
        } else {
          link.href = `#${item.id}`;
        }
        link.append(document.createTextNode(item.title));
        const excerpt = document.createElement('small');
        excerpt.textContent = item.excerpt;
        link.append(excerpt);
        results.append(link);
      });
    } else {
      const empty = document.createElement('div');
      empty.className = 'search-empty';
      empty.textContent = 'No matching documentation sections or Markdown guides.';
      results.append(empty);
    }
    results.hidden = false;
  };

  input.addEventListener('input', () => search(input.value));
  input.addEventListener('keydown', (event) => {
    const items = [...results.querySelectorAll('a')];
    if (event.key === 'ArrowDown' && items.length) {
      event.preventDefault();
      selectedIndex = (selectedIndex + 1) % items.length;
      highlightSelection(items);
    } else if (event.key === 'ArrowUp' && items.length) {
      event.preventDefault();
      selectedIndex = (selectedIndex - 1 + items.length) % items.length;
      highlightSelection(items);
    } else if (event.key === 'Escape') {
      input.value = '';
      closeResults();
      input.blur();
    } else if (event.key === 'Enter' && items.length) {
      event.preventDefault();
      (items[selectedIndex] || items[0]).click();
    }
  });

  document.addEventListener('keydown', (event) => {
    const inField = ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName);
    if ((event.key === '/' && !inField) || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) {
      event.preventDefault();
      input.focus();
      input.select();
    }
    if (event.key === 'Escape') closeResults();
  });

  document.addEventListener('click', (event) => {
    if (!results.contains(event.target) && event.target !== input) closeResults();
  });
  results.addEventListener('click', () => {
    closeResults();
    sidebar.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
  });

  // Reading progress + scrollspy
  const updateScroll = () => {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar && docHeight > 0) {
      const pct = Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100));
      progressBar.style.width = `${pct.toFixed(1)}%`;
    }
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const hash = `#${entry.target.id}`;
      nav.forEach((link) => link.classList.toggle('active', link.hash === hash));
      tocLinks.forEach((link) => link.classList.toggle('active', link.hash === hash));
      if (breadcrumbCurrent && entry.target.dataset.title) {
        breadcrumbCurrent.textContent = entry.target.dataset.title;
      }
    });
  }, { rootMargin: '-20% 0px -68% 0px' });
  sections.forEach((section) => observer.observe(section));

  menu.addEventListener('click', () => {
    const open = sidebar.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
  });

  document.querySelectorAll('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy.replace(/\\n/g, '\n'));
        button.textContent = 'Copied!';
        setTimeout(() => { button.textContent = 'Copy'; }, 1400);
      } catch {
        button.textContent = 'Select code';
      }
    });
  });
})();
