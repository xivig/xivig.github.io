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
  const versionSelect = document.querySelector('#doc-version-select');
  const versionBanner = document.querySelector('#doc-version-banner');
  const versionBannerTitle = document.querySelector('#doc-version-banner-title');
  const versionBannerCopy = document.querySelector('#doc-version-banner-copy');
  const versionReleaseLink = document.querySelector('#doc-version-release-link');
  const versionResetBtn = document.querySelector('#doc-version-reset');
  const heroGuidesCount = document.querySelector('#hero-guides-count');
  const portalLastUpdated = document.querySelector('#portal-last-updated');
  const matchBanner = document.querySelector('#search-match-banner');
  const matchSummary = document.querySelector('#search-match-summary');
  const matchClearBtn = document.querySelector('#search-match-clear');

  const THEME_KEY = 'xivig_docs_theme_v1';
  const CURRENT_DOC_VERSION = 'v1.2.0';
  const sidebarVerPill = document.querySelector('#sidebar-ver-pill');
  const snapshotKicker = document.querySelector('#doc-snapshot-kicker');
  const snapshotTitle = document.querySelector('#doc-snapshot-title');
  const snapshotPipeline = document.querySelector('#doc-snapshot-pipeline');
  const snapshotCi = document.querySelector('#doc-snapshot-ci');
  const snapshotSummary = document.querySelector('#doc-snapshot-summary');
  const snapshotChanges = document.querySelector('#doc-snapshot-changes');

  const VERSION_META = {
    'v1.2.0': {
      current: true,
      label: 'v1.2.0 (Current)',
      title: 'XIVIG v1.2.0 — Laravel 13 Blog CMS, Single-Shell Layout & Interactive Cards',
      pipeline: 'Vite 8 · Node 22 · Sharp · Laravel 13',
      ciCommand: 'npm run ci + verify:reproducible',
      url: 'https://github.com/xivig/xivig.github.io/releases/tag/v1.2.0',
      summary: 'Full-stack Laravel 13 Blog CMS integration, single-shell header/body/footer bento container, 3-tier solid footer, centered animated mobile drawer, dark-mode contrast fixes, and interactive contributor/section cards.',
      changes: [
        'Integrated full-stack Laravel 13 Blog CMS (laravel-blog-cms/) with modular frontend (/) and Admin Dashboard (/admin) backed by Blog, PageBuilder, Media, Menu, Newsletter, SEO, and RBAC modules.',
        'Unified header navigation, body content sections, and the 3-tier solid bento footer (zero gradients, zero right arrows) inside .landing-content__shell.',
        'Added centered animated .xv-hamburger mobile drawer navigation and adaptive dark-mode color-mix contrast overrides across Home and Journal views.',
        'Upgraded Meet the XIVIG Contributors, platform pillars, testimonials, and leadership rosters to interactive .elite-section-card cards with live author filtering and xivig-shell-v1.2.0 cache parity.',
      ],
    },
    'v1.1.4': {
      current: false,
      label: 'v1.1.4',
      title: 'XIVIG v1.1.4 — Brand & Landing Polish, Compact Rhythm & Theme Parity',
      pipeline: 'Vite 8 · Node 22 · Sharp',
      ciCommand: 'npm run ci + verify:reproducible',
      url: 'https://github.com/xivig/xivig.github.io/releases/tag/v1.1.4',
      summary: 'Glassmorphic .hero-metrics dock across Home, Showcase, Blog & Academy, tightened vertical section spacing, full-width compact CTA banner, solid brand-token footer submit CTA, and v1.1.4 release parity.',
      changes: [
        'Upgraded hero trust indicators to a glassmorphic .hero-metrics dock with semantic icon chips, hairline dividers, and responsive mobile rows across Home, Showcase, Blog, and Academy.',
        'Removed stacked .hero-section padding and tightened .py-100 and .landing-footer vertical spacing across all brand pages.',
        'Converted #contact-cta into a full-width horizontal compact banner (.cta-banner-compact) inside .container.',
        'Replaced the hardcoded gradient on .landing-footer__submit-btn with solid var(--xv-brand) tokens and upgraded PWA shell cache to xivig-shell-v1.1.4.',
      ],
    },
    'v1.1.3': {
      current: false,
      label: 'v1.1.3 Archive',
      title: 'XIVIG v1.1.3 — Functional Audit, Starters & Ecosystem Hardening',
      pipeline: 'Vite 8 · Node 22 · Sharp',
      ciCommand: 'npm run ci + verify:reproducible',
      url: 'https://github.com/xivig/xivig.github.io/releases/tag/v1.1.3',
      summary: 'Playwright 7-area functional audit suite, runnable starter projects, pluggable REST/Laravel data adapter, guided docs tracks, Extension SDK, and File Manager / RBAC / mobile sidebar fixes.',
      changes: [
        'Added 7-area Playwright Functional Audit suite (CRUD persistence, forms, Demo vs Live REST auth, RBAC, 390px mobile drawer, keyboard navigation, and file:// execution).',
        'Fixed File Manager SweetAlert2 lazy-load prompt, RBAC Quick Links route leak, Porcelain mobile sidebar opacity, and Home Docs filter race.',
        'Shipped 3 standalone Vite starter templates (minimal-admin, rest-api-admin, brand-landing), createResourceAdapter, guided doc tracks, and Extension SDK.',
        'Upgraded PWA shell cache to xivig-shell-v1.1.3 and eliminated gitignored artifact assumptions from clean-checkout unit tests.',
      ],
    },
    'v1.1.2': {
      current: false,
      label: 'v1.1.2 Archive',
      title: 'XIVIG v1.1.2 — Brand Site, Dashboards & Rounded UI',
      pipeline: 'Vite 8 · Node 22 · Sharp',
      ciCommand: 'npm run ci + verify:reproducible',
      url: 'https://github.com/xivig/xivig.github.io/releases/tag/v1.1.2',
      summary: 'Multi-page home/ brand site with zero-FOUC non-blocking navigation, Course Admin & Instructor CRUD, Full Projects Dashboard, and repo-wide rounded pill hover & selection grammar.',
      changes: [
        'Launched dedicated 8-page home/ brand website (Features, About, Pricing, Contact, Docs, Learning Paths, Instructors) with zero-FOUC navigation and unified button centering.',
        'Delivered full Course Admin backend + Instructor CRUD, expanded Blog/Journal & Academy portals, and 6 interactive Project Management views.',
        'Standardized Mail dashboard (pill sidebar + rounded table rows), Chat, Store Settings, File Manager, List Groups, Dropdowns, and Tabs with rounded hover & selected states.',
        'Upgraded PWA shell cache to xivig-shell-v1.1.2 and synchronized 145+ page inventory and reproducibility digests.',
      ],
    },
    'v1.1.1': {
      current: false,
      label: 'v1.1.1 Archive',
      title: 'XIVIG v1.1.1 — Continuous Release Hardening',
      pipeline: 'Vite 8 · Node 22 · Sharp',
      ciCommand: 'npm run ci + verify:reproducible',
      url: 'https://github.com/xivig/xivig.github.io/releases/tag/v1.1.1',
      summary: 'Unified npm run ci deployment gate, Extension permission scopes, PWA stale-cache recovery, real Laravel Blade/controller integration verification, and complete feed/form/report/playground coverage.',
      changes: [
        'CI/CD deploy workflow directly executes npm run ci + npm run verify:reproducible.',
        'ExtensionRegistry enforces least-privilege scopes (hooks:status, ui:shortcuts, a11y:announce, sw:cache, i18n:direction) and isolated contexts.',
        'PWA sw.js upgrades to xivig-shell-v1.1.1 with SKIP_WAITING & PURGE_STALE_CACHES recovery handlers.',
        'Verified external JSON feed loading/error recovery, Theme Studio migrations, all 25 Playground components, and real Laravel artisan compilation.',
      ],
    },
    'v1.1.0': {
      current: false,
      label: 'v1.1.0 Archive',
      title: 'XIVIG v1.1.0 — Production Quality & Enterprise Hardening',
      pipeline: 'Vite 8 · Node 22 · Sharp',
      ciCommand: 'audit:dist + verify:reproducible + CodeQL',
      url: 'https://github.com/xivig/xivig.github.io/releases/tag/v1.1.0',
      summary: 'Production Quality & Enterprise Hardening release: full-binary reproducible builds (SOURCE_DATE_EPOCH), 134-page WCAG 2.2 AA & responsive E2E matrix, 7 isolated standalone packages, CodeQL, SPDX SBOM, and THIRD_PARTY_NOTICES.md.',
      changes: [
        'Verified 4,342 binary & text artifacts via exports/reproducibility-manifest.json.',
        'Added THIRD_PARTY_NOTICES.md separating GPL-3.0-only code vs permissive & commercial licenses.',
        'Added CodeQL SAST analysis, PR Dependency Review, SPDX SBOM, and Dependabot alerts.',
      ],
    },
    'v1.0.2': {
      current: false,
      label: 'v1.0.2 Archive',
      title: 'XIVIG v1.0.2 — Unified Design System, Playground & Builders',
      pipeline: 'Vite 8 · BS 5.3 · Sass',
      ciCommand: 'test:e2e + test:browser + audit:license',
      url: 'https://github.com/xivig/xivig.github.io/releases/tag/v1.0.2',
      summary: 'Unified Indigo & Slate design system, 25 reusable components, Component Playground, Form/Report Builders, shared Vite page router, and GPL-3.0 metadata alignment.',
      changes: [
        'Standardized 4px spacing, 6px/10px/14px radii, and Porcelain/Obsidian dark tokens.',
        'Launched interactive Component Playground, visual Form Builder, and Custom Report Builder.',
      ],
    },
    'v1.0.1': {
      current: false,
      label: 'v1.0.1 Archive',
      title: 'XIVIG v1.0.1 — DOM-First Navigation & Zero Preloader',
      pipeline: 'Vite 8 · Split IIFE',
      ciCommand: 'npm run build + lint:links',
      url: 'https://github.com/xivig/xivig.github.io/releases/tag/v1.0.1',
      summary: 'Maintenance release featuring DOM-first navigation, zero-preloader first paint, 7 standalone dashboards, and unified Mail grammar.',
      changes: [
        'Removed sidebar-config.json in favor of synchronous parseSidebarDom.',
        'Split classic IIFE bundles for zero-server file:// execution.',
      ],
    },
    'v1.0.0': {
      current: false,
      label: 'v1.0.0 Baseline',
      title: 'XIVIG v1.0.0 — Initial Baseline Release',
      pipeline: 'Bootstrap 5 · Handlebars',
      ciCommand: 'Legacy build baseline',
      url: 'https://github.com/xivig/xivig.github.io/releases/tag/v1.0.0',
      summary: 'Initial public baseline prior to the Vite 8 / Unified Design System overhaul. Open GitHub Release v1.0.0 for historical artifacts.',
      changes: [
        'Initial multi-module Bootstrap 5 template release.',
      ],
    },
  };

  const applyVersion = (ver, syncUrl = true) => {
    const selected = VERSION_META[ver] ? ver : CURRENT_DOC_VERSION;
    const meta = VERSION_META[selected];
    if (versionSelect && versionSelect.value !== selected) versionSelect.value = selected;
    if (sidebarVerPill) sidebarVerPill.textContent = selected;
    if (versionBanner) {
      versionBanner.hidden = Boolean(meta.current);
      if (!meta.current) {
        if (versionBannerTitle) versionBannerTitle.textContent = `Viewing historical reference: ${meta.label}`;
        if (versionBannerCopy) versionBannerCopy.textContent = meta.summary;
        if (versionReleaseLink) versionReleaseLink.href = meta.url;
      }
    }
    if (snapshotKicker) snapshotKicker.textContent = `RELEASE SNAPSHOT · ${selected.toUpperCase()}${meta.current ? ' (CURRENT)' : ' (ARCHIVE)'}`;
    if (snapshotTitle) snapshotTitle.textContent = meta.title;
    if (snapshotPipeline) snapshotPipeline.textContent = meta.pipeline;
    if (snapshotCi) snapshotCi.textContent = meta.ciCommand;
    if (snapshotSummary) snapshotSummary.textContent = meta.summary;
    if (snapshotChanges) {
      snapshotChanges.replaceChildren(
        ...(meta.changes || []).map((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          return li;
        })
      );
    }
    if (syncUrl && window.location.protocol !== 'file:') {
      try {
        const u = new URL(window.location.href);
        if (selected === CURRENT_DOC_VERSION) u.searchParams.delete('version');
        else u.searchParams.set('version', selected);
        window.history.replaceState(null, '', u.toString());
      } catch {}
    }
  };

  if (versionSelect) {
    let initialVer = CURRENT_DOC_VERSION;
    try {
      const pVer = new URLSearchParams(window.location.search).get('version');
      if (pVer && VERSION_META[pVer]) initialVer = pVer;
    } catch {}
    applyVersion(initialVer, false);
    versionSelect.addEventListener('change', () => applyVersion(versionSelect.value, true));
  }
  if (versionResetBtn) {
    versionResetBtn.addEventListener('click', () => applyVersion(CURRENT_DOC_VERSION, true));
  }
  document.querySelectorAll('[data-select-version]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyVersion(btn.dataset.selectVersion, true);
      document.querySelector('#doc-version-snapshot')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  const resolveDocTheme = (raw) => {
    if (raw === 'auto') {
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return raw === 'dark' ? 'dark' : 'light';
  };

  const applyTheme = (theme, persist = false) => {
    const mode = resolveDocTheme(theme);
    document.documentElement.setAttribute('data-theme', mode);
    document.documentElement.style.colorScheme = mode;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', mode === 'light' ? '#f8fafc' : '#070b14');
    if (themeToggle) {
      themeToggle.textContent = mode === 'light' ? '☾ Obsidian Dark' : '☀ Porcelain Light';
      themeToggle.setAttribute('aria-pressed', String(mode === 'light'));
    }
    if (!persist) return;
    try {
      localStorage.setItem(THEME_KEY, mode);
      localStorage.setItem('xivig-global-theme', mode);
      const rawV3 = localStorage.getItem('xivig_studio_config_v3');
      if (rawV3) {
        const parsedV3 = JSON.parse(rawV3);
        if (parsedV3 && typeof parsedV3 === 'object' && parsedV3.settings && typeof parsedV3.settings === 'object') {
          parsedV3.settings.atmosphere = mode;
          parsedV3.settings.layoutPreset = 'custom';
          parsedV3.updatedAt = new Date().toISOString();
          localStorage.setItem('xivig_studio_config_v3', JSON.stringify(parsedV3));
        }
      }
    } catch {}
  };

  let savedTheme = 'light';
  try {
    const rawV3 = localStorage.getItem('xivig_studio_config_v3');
    const v3 = rawV3 ? JSON.parse(rawV3) : null;
    const stored = (v3 && v3.settings && v3.settings.atmosphere)
      || localStorage.getItem('xivig-global-theme')
      || localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'auto') savedTheme = stored;
  } catch {}
  applyTheme(savedTheme, false);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next, true);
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
  const trackFiltersBar = document.querySelector('#guide-track-filters');
  const GUIDE_TRACKS = {
    'README.md': 'start',
    'STARTER_PROJECTS.md': 'start',
    'TEMPLATE_CREATION.md': 'start',
    'HTML_STRUCTURE.md': 'start',
    'REAL_EXAMPLES.md': 'backend',
    'API_REFERENCE.md': 'backend',
    'LARAVEL_IMPLEMENTATION.md': 'backend',
    'LARAVEL_TEMPLATE_CREATION.md': 'backend',
    'DESIGN_SYSTEM.md': 'customize',
    'SCSS_ARCHITECTURE.md': 'customize',
    'COMPONENT_API.md': 'customize',
    'EXTENSION_SDK.md': 'customize',
    'MIGRATION_GUIDE.md': 'customize',
    'JS_ARCHITECTURE.md': 'ops',
    'BUILD_SYSTEM_GUIDE.md': 'ops',
    'GULP_WORKFLOW_GUIDE.md': 'ops',
    'ACCESSIBILITY_VERIFICATION.md': 'ops',
    'BROWSER_COMPATIBILITY.md': 'ops',
    'TROUBLESHOOTING.md': 'ops',
    'ROOT_DIRECTORY.md': 'ops',
    'UTILITY_SCRIPTS.md': 'ops',
    'RELEASES.md': 'ops',
    'GEMINI.md': 'ops',
  };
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
  const formatDate = (iso) => {
    if (!iso) return 'v1.1.0';
    const m = String(iso).match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? `Updated ${m[1]}` : 'v1.1.0';
  };

  const attachCopyHandler = (btn, getCodeText) => {
    if (!btn || btn.dataset.copyBound === '1') return;
    btn.dataset.copyBound = '1';
    btn.addEventListener('click', async () => {
      const text = typeof getCodeText === 'function' ? getCodeText() : '';
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = 'Copied!';
        setTimeout(() => { btn.textContent = 'Copy'; }, 1400);
      } catch {
        btn.textContent = 'Select code';
      }
    });
  };

  const ensureCodeCopyButtons = (root = document) => {
    root.querySelectorAll('pre').forEach((pre) => {
      const prev = pre.previousElementSibling;
      if (prev && prev.classList.contains('code-head')) {
        const existingBtn = prev.querySelector('.copy');
        if (existingBtn) {
          attachCopyHandler(existingBtn, () => (existingBtn.dataset.copy ? existingBtn.dataset.copy.replace(/\\n/g, '\n') : pre.innerText));
          return;
        }
      }
      const codeEl = pre.querySelector('code');
      const langMatch = codeEl?.className?.match(/language-([a-z0-9_-]+)/i);
      const label = langMatch ? langMatch[1].toUpperCase() : 'SNIPPET';
      const head = document.createElement('div');
      head.className = 'code-head';
      const titleSpan = document.createElement('span');
      titleSpan.textContent = label;
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'copy md-copy-btn';
      copyBtn.textContent = 'Copy';
      copyBtn.setAttribute('aria-label', `Copy ${label} code snippet`);
      head.append(titleSpan, copyBtn);
      pre.parentNode.insertBefore(head, pre);
      attachCopyHandler(copyBtn, () => pre.innerText);
    });
  };

  ensureCodeCopyButtons(document);

  const clearDocumentHighlights = (root = document) => {
    root.querySelectorAll('mark.doc-match-hl').forEach((markEl) => {
      const parent = markEl.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(markEl.textContent || ''), markEl);
      parent.normalize();
    });
    if (matchBanner) matchBanner.hidden = true;
  };

  const applyDocumentHighlight = (root, rawQuery, label = '') => {
    clearDocumentHighlights(document);
    const clean = String(rawQuery || '').trim();
    if (!root || clean.length < 2) return 0;

    const lowerQuery = clean.toLowerCase();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (['SCRIPT', 'STYLE', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'MARK'].includes(parent.tagName)) {
          return NodeFilter.FILTER_REJECT;
        }
        return node.nodeValue && node.nodeValue.toLowerCase().includes(lowerQuery)
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_SKIP;
      },
    });

    const nodes = [];
    let current;
    while ((current = walker.nextNode())) nodes.push(current);

    let firstMark = null;
    let totalHits = 0;
    for (const textNode of nodes) {
      const val = textNode.nodeValue || '';
      const lowerVal = val.toLowerCase();
      let idx = 0;
      const frag = document.createDocumentFragment();
      while (idx < val.length) {
        const matchIdx = lowerVal.indexOf(lowerQuery, idx);
        if (matchIdx === -1) {
          frag.appendChild(document.createTextNode(val.slice(idx)));
          break;
        }
        if (matchIdx > idx) frag.appendChild(document.createTextNode(val.slice(idx, matchIdx)));
        const mark = document.createElement('mark');
        mark.className = 'doc-match-hl';
        mark.textContent = val.slice(matchIdx, matchIdx + clean.length);
        frag.appendChild(mark);
        if (!firstMark) firstMark = mark;
        totalHits += 1;
        idx = matchIdx + clean.length;
      }
      textNode.parentNode?.replaceChild(frag, textNode);
    }

    if (totalHits > 0 && matchBanner && matchSummary && root === readerBody) {
      matchSummary.textContent = `Highlighted ${totalHits} match${totalHits === 1 ? '' : 'es'} for "${clean}"${label ? ` in ${label}` : ''}`;
      matchBanner.hidden = false;
    }

    if (firstMark) {
      setTimeout(() => {
        firstMark.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
    return totalHits;
  };

  if (matchClearBtn) {
    matchClearBtn.addEventListener('click', () => clearDocumentHighlights(document));
  }

  const setPagerButton = (btn, kickerText, titleText, disabled) => {
    if (!btn) return;
    btn.disabled = Boolean(disabled);
    const kickerEl = btn.querySelector('.guide-pager-kicker');
    const titleEl = btn.querySelector('.guide-pager-title');
    if (kickerEl && titleEl) {
      kickerEl.textContent = kickerText;
      titleEl.textContent = titleText;
    } else {
      btn.textContent = `${kickerText} ${titleText}`.trim();
    }
  };

  const openGuide = (guide, shouldScroll = true, highlightQuery = '') => {
    if (!guide || !readerPanel || !readerBody || !readerTitle) return;
    clearDocumentHighlights(document);
    activeGuideIndex = Math.max(0, guides.findIndex((g) => g.file === guide.file));
    readerTitle.textContent = guide.title || guide.file;
    if (readerMeta) {
      readerMeta.textContent = `${guide.file}  •  ${formatDate(guide.lastUpdated)}  •  ${estimateReadMin(guide.content)} min read  •  ${formatKb(guide.content)}`;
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
    ensureCodeCopyButtons(readerBody);
    readerPanel.hidden = false;

    if (breadcrumbCurrent) breadcrumbCurrent.textContent = `Guides / ${guide.title || guide.file}`;

    document.querySelectorAll('[data-guide-file]').forEach((el) => {
      const isMatch = el.dataset.guideFile === guide.file;
      el.classList.toggle('is-active', isMatch);
      const isNav = el.classList.contains('nav-link');
      el.classList.toggle('active', isMatch && isNav);
      if (isNav) {
        if (isMatch) el.setAttribute('aria-current', 'page');
        else el.removeAttribute('aria-current');
      }
    });

    const prevGuide = guides[activeGuideIndex - 1];
    setPagerButton(
      prevBtn,
      '← PREVIOUS GUIDE',
      prevGuide ? prevGuide.title.replace(/\s+-\s+.*$/, '') : 'Start of Guides',
      !prevGuide,
    );

    const nextGuide = guides[activeGuideIndex + 1];
    setPagerButton(
      nextBtn,
      'NEXT GUIDE →',
      nextGuide ? nextGuide.title.replace(/\s+-\s+.*$/, '') : 'End of Guides',
      !nextGuide,
    );

    if (highlightQuery) {
      const hits = applyDocumentHighlight(readerBody, highlightQuery, guide.file);
      if (hits > 0) return;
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
    if (heroGuidesCount) heroGuidesCount.textContent = String(guides.length);
    const latestIso = guides.map((g) => g.lastUpdated).filter(Boolean).sort().pop();
    if (portalLastUpdated && latestIso) {
      portalLastUpdated.textContent = `· ${formatDate(latestIso)}`;
    }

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
        card.dataset.guideTrack = GUIDE_TRACKS[g.file] || 'ops';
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
        meta.textContent = `${formatDate(g.lastUpdated)} · ${estimateReadMin(g.content)} min read · ${formatKb(g.content)}`;
        card.append(h3, desc, meta);
        guidesGrid.appendChild(card);
      });
    }

    if (trackFiltersBar) {
      trackFiltersBar.querySelectorAll('[data-guide-track]').forEach((trackBtn) => {
        trackBtn.addEventListener('click', () => {
          const track = trackBtn.dataset.guideTrack || 'all';
          trackFiltersBar.querySelectorAll('[data-guide-track]').forEach((b) => b.classList.toggle('is-active', b === trackBtn));
          if (pillsBar) {
            pillsBar.querySelectorAll('[data-guide-file]').forEach((pill) => {
              const gTrack = GUIDE_TRACKS[pill.dataset.guideFile] || 'ops';
              pill.hidden = track !== 'all' && gTrack !== track;
            });
          }
          if (guidesGrid) {
            guidesGrid.querySelectorAll('article').forEach((card) => {
              card.hidden = track !== 'all' && card.dataset.guideTrack !== track;
            });
          }
        });
      });
    }

    if (sideGuidesNav) {
      const countBadge = document.querySelector('#sidebar-guides-count');
      if (countBadge) countBadge.textContent = String(guides.length);
      sideGuidesNav.replaceChildren();
      guides.forEach((g) => {
        const link = document.createElement('a');
        link.className = 'nav-link';
        link.href = g.path;
        link.dataset.guideFile = g.file;
        const labelSpan = document.createElement('span');
        labelSpan.className = 'nav-link-label';
        const cleanLabel = (g.title || g.file.replace(/\.md$/, '').replace(/_/g, ' '))
          .replace(/\s*\(README\)/i, '')
          .replace(/\s+Guide$/i, '')
          .replace(/^XIVIG\s+/i, '');
        labelSpan.textContent = cleanLabel;
        link.title = g.title || g.file;
        const extSpan = document.createElement('span');
        extSpan.className = 'guide-ext-chip';
        extSpan.textContent = '.md';
        link.append(labelSpan, extSpan);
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

  document.querySelectorAll('[data-open-guide]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = guides.find((g) => g.file === btn.dataset.openGuide);
      if (target) openGuide(target, true);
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
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  };

  const highlightSelection = (items) => {
    items.forEach((el, idx) => {
      const isSel = idx === selectedIndex;
      el.classList.toggle('is-selected', isSel);
      el.setAttribute('aria-selected', String(isSel));
      if (isSel) {
        input.setAttribute('aria-activedescendant', el.id);
        el.scrollIntoView({ block: 'nearest' });
      }
    });
  };

  const makeHighlightedFragment = (text, rawQuery) => {
    const frag = document.createDocumentFragment();
    const str = String(text || '');
    const q = String(rawQuery || '').trim();
    if (!q) {
      frag.appendChild(document.createTextNode(str));
      return frag;
    }
    const lowerStr = str.toLowerCase();
    const lowerQ = q.toLowerCase();
    let idx = 0;
    while (idx < str.length) {
      const hit = lowerStr.indexOf(lowerQ, idx);
      if (hit === -1) {
        frag.appendChild(document.createTextNode(str.slice(idx)));
        break;
      }
      if (hit > idx) frag.appendChild(document.createTextNode(str.slice(idx, hit)));
      const mark = document.createElement('mark');
      mark.className = 'search-hl';
      mark.textContent = str.slice(hit, hit + q.length);
      frag.appendChild(mark);
      idx = hit + q.length;
    }
    return frag;
  };

  const buildMatchExcerpt = (rawText, rawQuery) => {
    const compact = String(rawText || '').replace(/[#*`>|]/g, ' ').replace(/\s+/g, ' ').trim();
    const lower = compact.toLowerCase();
    const hitIdx = lower.indexOf(String(rawQuery || '').trim().toLowerCase());
    if (hitIdx <= 40) {
      return compact.slice(0, 140) + (compact.length > 140 ? '…' : '');
    }
    const start = Math.max(0, hitIdx - 40);
    const slice = compact.slice(start, start + 140);
    return (start > 0 ? '…' : '') + slice + (start + 140 < compact.length ? '…' : '');
  };

  const search = (value) => {
    const rawQuery = value.trim();
    const query = rawQuery.toLowerCase();
    if (!query) return closeResults();
    const sectionMatches = sections.map((section) => {
      const title = section.dataset.title || section.querySelector('h1')?.innerText || '';
      const plain = section.innerText;
      return {
        sectionEl: section,
        id: section.id,
        title,
        text: plain.toLowerCase(),
        excerpt: buildMatchExcerpt(plain, rawQuery),
      };
    }).filter((item) => item.title.toLowerCase().includes(query) || item.text.includes(query));

    const guideMatches = guides
      .filter((g) => g.title.toLowerCase().includes(query) || g.content.toLowerCase().includes(query))
      .map((g) => ({
        guide: g,
        title: `Guide: ${g.title}`,
        excerpt: buildMatchExcerpt(g.content, rawQuery),
      }));

    const combined = [...sectionMatches, ...guideMatches].slice(0, 10);
    results.replaceChildren();
    selectedIndex = combined.length ? 0 : -1;
    input.setAttribute('aria-expanded', 'true');

    if (combined.length) {
      combined.forEach((item, idx) => {
        const link = document.createElement('a');
        link.id = `search-opt-${idx}`;
        link.setAttribute('role', 'option');
        link.setAttribute('aria-selected', String(idx === 0));
        if (idx === 0) link.classList.add('is-selected');
        if (item.guide) {
          link.href = item.guide.path;
          link.addEventListener('click', (e) => {
            e.preventDefault();
            closeResults();
            openGuide(item.guide, true, rawQuery);
          });
        } else {
          link.href = `#${item.id}`;
          link.addEventListener('click', () => {
            closeResults();
            applyDocumentHighlight(item.sectionEl, rawQuery, item.title);
          });
        }
        const titleWrap = document.createElement('span');
        titleWrap.className = 'search-result-title';
        titleWrap.appendChild(makeHighlightedFragment(item.title, rawQuery));
        const excerpt = document.createElement('small');
        excerpt.appendChild(makeHighlightedFragment(item.excerpt, rawQuery));
        link.append(titleWrap, excerpt);
        results.append(link);
      });
      input.setAttribute('aria-activedescendant', 'search-opt-0');
      const hint = document.createElement('div');
      hint.className = 'search-footer-hint';
      hint.textContent = '↑ ↓ Navigate   •   Enter Open & highlight matches   •   Esc Close';
      results.append(hint);
    } else {
      const empty = document.createElement('div');
      empty.className = 'search-empty';
      empty.textContent = `No documentation matches for "${rawQuery}".`;
      results.append(empty);
      input.removeAttribute('aria-activedescendant');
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
      nav.forEach((link) => {
        const isMatch = link.hash === hash;
        link.classList.toggle('active', isMatch);
        if (isMatch) {
          const parentDetails = link.closest('details.nav-group');
          if (parentDetails) parentDetails.open = true;
        }
      });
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
