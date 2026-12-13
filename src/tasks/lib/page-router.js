import fs from 'node:fs';
import path from 'node:path';

export const STATIC_MOUNT_MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
});

/**
 * Checks whether `candidatePath` stays strictly inside or equal to `rootDir`.
 * @param {string} rootDir
 * @param {string} candidatePath
 * @returns {boolean}
 */
export function isWithinRoot(rootDir, candidatePath) {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedCandidate = path.resolve(candidatePath);
  const relative = path.relative(resolvedRoot, resolvedCandidate);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

/**
 * Scans `src/index.html` and `src/pages/**\/*.html` (or an equivalent staged tree),
 * failing fast on duplicate HTML basenames instead of silently overwriting routes.
 * @param {string} baseSrcDir
 * @returns {Array<{basename: string, entryKey: string, fullPath: string, relativePath: string, sourceRoute: string, domain: string}>}
 */
export function scanSourcePages(baseSrcDir) {
  const resolvedSrcDir = path.resolve(baseSrcDir);
  const pagesDir = path.join(resolvedSrcDir, 'pages');
  const seenBasenames = new Map();
  const discovered = [];

  const registerFile = (fullPath, domain) => {
    const resolvedFile = path.resolve(fullPath);
    const basename = path.basename(resolvedFile);
    const relativePath = path.relative(resolvedSrcDir, resolvedFile).replace(/\\/g, '/');

    if (seenBasenames.has(basename)) {
      const existing = seenBasenames.get(basename);
      throw new Error(
        `Duplicate HTML basename detected: "${basename}" at "${relativePath}" conflicts with "${existing.relativePath}"`,
      );
    }

    const descriptor = {
      basename,
      entryKey: path.parse(basename).name,
      fullPath: resolvedFile,
      relativePath,
      sourceRoute: '/' + relativePath,
      domain,
    };

    seenBasenames.set(basename, descriptor);
    discovered.push(descriptor);
  };

  const indexFile = path.join(resolvedSrcDir, 'index.html');
  if (fs.existsSync(indexFile)) {
    registerFile(indexFile, 'dashboard');
  }

  const scanDir = (dir) => {
    if (!fs.existsSync(dir)) return;
    const items = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const item of items) {
      const fullPath = path.join(dir, item.name);
      if (item.isDirectory()) {
        scanDir(fullPath);
      } else if (item.isFile() && item.name.endsWith('.html')) {
        const relFromPages = path.relative(pagesDir, fullPath).replace(/\\/g, '/');
        const domain = relFromPages.includes('/') ? relFromPages.split('/')[0] : 'root';
        registerFile(fullPath, domain);
      }
    }
  };

  scanDir(pagesDir);
  return discovered;
}

/**
 * Builds the flat and nested HTML route map (`route -> /pages/.../*.html` or `/index.html`).
 * Throws if duplicate HTML basenames exist under `baseSrcDir`.
 * @param {string} baseSrcDir
 * @returns {Map<string, string>}
 */
export function buildPageMap(baseSrcDir) {
  const map = new Map();
  for (const page of scanSourcePages(baseSrcDir)) {
    map.set(page.basename, page.sourceRoute);
    if (page.relativePath !== page.basename) {
      map.set(page.relativePath, page.sourceRoute);
    }
  }
  return map;
}

/**
 * Scans `src/home/*.html` for the dedicated multi-page brand website.
 * @param {string} baseSrcDir
 * @returns {Array<{basename: string, entryKey: string, fullPath: string, relativePath: string, sourceRoute: string, domain: string}>}
 */
export function scanHomePages(baseSrcDir) {
  const resolvedSrcDir = path.resolve(baseSrcDir);
  const homeDir = path.join(resolvedSrcDir, 'home');
  if (!fs.existsSync(homeDir)) return [];

  const items = fs.readdirSync(homeDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  const discovered = [];
  for (const item of items) {
    if (!item.isFile() || !item.name.endsWith('.html')) continue;
    const fullPath = path.resolve(homeDir, item.name);
    const relativePath = `home/${item.name}`;
    discovered.push({
      basename: item.name,
      entryKey: `home/${path.parse(item.name).name}`,
      fullPath,
      relativePath,
      sourceRoute: `/${relativePath}`,
      domain: 'home',
    });
  }
  return discovered;
}

/**
 * Builds Rollup input entries (`{ [entryName]: absoluteFilePath }`) for Vite production builds.
 * @param {string} baseSrcDir
 * @returns {Record<string, string>}
 */
export function getHtmlEntries(baseSrcDir) {
  const entries = {};
  for (const page of scanSourcePages(baseSrcDir)) {
    entries[page.entryKey] = page.fullPath;
  }
  return entries;
}

/**
 * Builds Rollup input entries for `src/home/*.html` multi-page brand views.
 * @param {string} baseSrcDir
 * @returns {Record<string, string>}
 */
export function getHomeHtmlEntries(baseSrcDir) {
  const entries = {};
  for (const page of scanHomePages(baseSrcDir)) {
    entries[page.entryKey] = page.fullPath;
  }
  return entries;
}

/**
 * Resolves a request targeting a mounted static directory (`/documentation`, `/standalone-dashboards`).
 * @param {string} mountPrefix
 * @param {string} mountRoot
 * @param {string} cleanPathname Leading-slash-stripped decoded pathname
 * @returns {{ matched: boolean, status?: number, filePath?: string, contentType?: string, body?: string }}
 */
export function resolveStaticMountRequest(mountPrefix, mountRoot, cleanPathname) {
  if (
    cleanPathname !== mountPrefix
    && cleanPathname !== `${mountPrefix}/`
    && !cleanPathname.startsWith(`${mountPrefix}/`)
  ) {
    return { matched: false };
  }

  const relPath = cleanPathname === mountPrefix || cleanPathname === `${mountPrefix}/`
    ? 'index.html'
    : cleanPathname.slice(`${mountPrefix}/`.length);

  if (relPath.split('/').includes('..') || relPath.includes('\\') || relPath.includes('\0')) {
    return { matched: true, status: 403, contentType: 'text/plain; charset=utf-8', body: 'Forbidden' };
  }

  const resolvedMountRoot = path.resolve(mountRoot);
  let candidate = path.resolve(resolvedMountRoot, relPath);
  if (!isWithinRoot(resolvedMountRoot, candidate)) {
    return { matched: true, status: 403, contentType: 'text/plain; charset=utf-8', body: 'Forbidden' };
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    candidate = path.join(candidate, 'index.html');
    if (!isWithinRoot(resolvedMountRoot, candidate)) {
      return { matched: true, status: 403, contentType: 'text/plain; charset=utf-8', body: 'Forbidden' };
    }
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    const ext = path.extname(candidate).toLowerCase();
    return {
      matched: true,
      status: 200,
      filePath: candidate,
      contentType: STATIC_MOUNT_MIME_TYPES[ext] || 'application/octet-stream',
    };
  }

  return { matched: true, status: 404, contentType: 'text/plain; charset=utf-8', body: 'Not Found' };
}

/**
 * Resolves an incoming HTTP request inside the Vite dev server using the shared routing rules:
 * - Validates percent-encoding (400 on malformed encoding)
 * - Blocks directory traversal & outside-root escape attempts (403)
 * - Serves `/documentation` & `/standalone-dashboards` mounts cleanly
 * - Redirects legacy `summernote-editor.html` to `/pages/forms/quill-editor.html` preserving query strings
 * - Resolves flat (`/*.html`) and nested (`/pages/**\/*.html`) routes identically, preserving query strings
 * - Returns explicit 404 resolution (`targetUrl` pointing to `404.html`) for unknown `.html` routes
 *
 * @param {string} rawUrl
 * @param {object} options
 * @param {string} options.srcDir
 * @param {Map<string, string>} options.pageMap
 * @param {Array<{prefix: string, root: string}>} [options.staticMounts]
 */
export function resolveDevRequest(rawUrl, { srcDir, pageMap, staticMounts = [] } = {}) {
  const input = String(rawUrl || '/');
  const hashSplit = input.split('#')[0];
  const queryIndex = hashSplit.indexOf('?');
  const rawPathname = queryIndex === -1 ? hashSplit : hashSplit.slice(0, queryIndex);
  const search = queryIndex === -1 ? '' : hashSplit.slice(queryIndex);

  let decodedPathname;
  try {
    decodedPathname = decodeURIComponent(rawPathname || '/');
  } catch {
    return {
      action: 'error',
      status: 400,
      contentType: 'text/plain; charset=utf-8',
      body: 'Bad Request: Malformed URL encoding',
    };
  }

  if (decodedPathname.includes('\0') || decodedPathname.includes('\\')) {
    return {
      action: 'error',
      status: 403,
      contentType: 'text/plain; charset=utf-8',
      body: 'Forbidden',
    };
  }

  const segments = decodedPathname.split('/').filter(Boolean);
  if (segments.includes('..')) {
    return {
      action: 'error',
      status: 403,
      contentType: 'text/plain; charset=utf-8',
      body: 'Forbidden',
    };
  }

  // Allow Vite internal virtual/HMR endpoints without filesystem root rejection
  if (
    decodedPathname.startsWith('/@vite/')
    || decodedPathname.startsWith('/@fs/')
    || decodedPathname.startsWith('/@id/')
    || decodedPathname === '/__vite_ping'
  ) {
    return { action: 'next' };
  }

  const cleanPathname = decodedPathname.replace(/^\/+/, '');
  const resolvedSrcDir = path.resolve(srcDir);
  const candidateInSrc = path.resolve(resolvedSrcDir, cleanPathname || 'index.html');
  if (!isWithinRoot(resolvedSrcDir, candidateInSrc)) {
    return {
      action: 'error',
      status: 403,
      contentType: 'text/plain; charset=utf-8',
      body: 'Forbidden',
    };
  }

  for (const mount of staticMounts) {
    const mountResult = resolveStaticMountRequest(mount.prefix, mount.root, cleanPathname);
    if (mountResult.matched) {
      if (mountResult.status === 200) {
        return {
          action: 'serveFile',
          status: 200,
          filePath: mountResult.filePath,
          contentType: mountResult.contentType,
        };
      }
      return {
        action: 'error',
        status: mountResult.status,
        contentType: mountResult.contentType,
        body: mountResult.body,
      };
    }
  }

  const filename = path.posix.basename(cleanPathname);
  if (filename === 'summernote-editor.html' || cleanPathname.endsWith('/summernote-editor.html')) {
    return {
      action: 'redirect',
      status: 302,
      location: '/pages/forms/quill-editor.html' + search,
    };
  }

  if (cleanPathname === '') {
    return {
      action: 'rewrite',
      targetUrl: '/index.html' + search,
    };
  }

  if (cleanPathname === 'home') {
    return {
      action: 'redirect',
      status: 302,
      location: '/home/' + search,
    };
  }

  if (cleanPathname === 'home/' || cleanPathname.startsWith('home/')) {
    const subPath = cleanPathname === 'home/' ? 'index.html' : cleanPathname.slice('home/'.length);
    if (subPath && !subPath.includes('/') && subPath.endsWith('.html')) {
      const homeCandidate = path.resolve(resolvedSrcDir, 'home', subPath);
      if (isWithinRoot(path.join(resolvedSrcDir, 'home'), homeCandidate) && fs.existsSync(homeCandidate) && fs.statSync(homeCandidate).isFile()) {
        return {
          action: 'rewrite',
          targetUrl: `/home/${subPath}${search}`,
        };
      }
      const notFoundRoute = pageMap.get('404.html') || '/pages/error/404.html';
      return {
        action: 'not_found',
        status: 404,
        targetUrl: notFoundRoute + search,
        notFoundSourcePath: path.resolve(resolvedSrcDir, notFoundRoute.replace(/^\/+/, '')),
      };
    }
  }

  if (pageMap.has(cleanPathname)) {
    return {
      action: 'rewrite',
      targetUrl: pageMap.get(cleanPathname) + search,
    };
  }

  // Check if path was nested vs flat: only match flat basename when requesting root-level `/*.html` or `/pages/**/<name>.html`?
  // Note: `/pages/wrong-folder/ecommerce-products.html` should NOT silently alias a wrong directory;
  // root-level `filename === cleanPathname` or `pageMap.has(filename)` when `cleanPathname === filename`.
  if (filename.endsWith('.html') && cleanPathname === filename && pageMap.has(filename)) {
    return {
      action: 'rewrite',
      targetUrl: pageMap.get(filename) + search,
    };
  }

  const ext = path.posix.extname(cleanPathname).toLowerCase();
  if (ext === '.html' || ext === '.htm') {
    const notFoundRoute = pageMap.get('404.html') || '/pages/error/404.html';
    return {
      action: 'not_found',
      status: 404,
      targetUrl: notFoundRoute + search,
      notFoundSourcePath: path.resolve(resolvedSrcDir, notFoundRoute.replace(/^\/+/, '')),
    };
  }

  return { action: 'next' };
}
