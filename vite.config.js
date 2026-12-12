import { defineConfig } from 'vite';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import handlebars from 'vite-plugin-handlebars';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const srcDir = path.resolve(__dirname, 'src');

// Map flat *.html names to their source path inside src/
const buildPageMap = (baseSrcDir) => {
  const map = new Map();
  const scan = (dir) => {
    if (!fs.existsSync(dir)) return;
    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      const fullPath = path.join(dir, item.name);
      if (item.isDirectory()) {
        scan(fullPath);
      } else if (item.name.endsWith('.html')) {
        const relative = path.relative(baseSrcDir, fullPath).replace(/\\/g, '/');
        map.set(item.name, '/' + relative);
      }
    }
  };
  scan(path.join(baseSrcDir, 'pages'));
  map.set('index.html', '/index.html');
  return map;
};

// Dev server plugin: resolves any flat or nested *.html request inside src/
const devPageRouterPlugin = () => {
  return {
    name: 'dev-page-router',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const urlObj = new URL(req.url, 'http://localhost');
        const pathname = urlObj.pathname.replace(/^\//, '');
        const filename = path.basename(pathname);

        const docsRoot = path.resolve(__dirname, 'docs');
        const standaloneRoot = path.resolve(__dirname, 'standalone-dashboards');
        const mimeTypes = {
          '.html': 'text/html; charset=utf-8',
          '.css': 'text/css; charset=utf-8',
          '.js': 'application/javascript; charset=utf-8',
          '.json': 'application/json; charset=utf-8',
          '.md': 'text/markdown; charset=utf-8',
          '.svg': 'image/svg+xml',
          '.png': 'image/png',
          '.webp': 'image/webp',
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.woff2': 'font/woff2',
          '.woff': 'font/woff',
        };

        const tryServeStaticMount = (mountPrefix, mountRoot) => {
          if (pathname !== mountPrefix && pathname !== `${mountPrefix}/` && !pathname.startsWith(`${mountPrefix}/`)) {
            return false;
          }
          const relPath = pathname === mountPrefix || pathname === `${mountPrefix}/`
            ? 'index.html'
            : pathname.slice(`${mountPrefix}/`.length);
          let candidate = path.resolve(mountRoot, relPath);
          if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
            candidate = path.join(candidate, 'index.html');
          }
          if ((candidate === mountRoot || candidate.startsWith(mountRoot + path.sep)) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
            const ext = path.extname(candidate).toLowerCase();
            res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
            fs.createReadStream(candidate).pipe(res);
            return true;
          }
          return false;
        };

        if (tryServeStaticMount('documentation', docsRoot) || tryServeStaticMount('standalone-dashboards', standaloneRoot)) {
          return;
        }
        if (pathname === 'documentation' || pathname.startsWith('documentation/') || pathname === 'standalone-dashboards' || pathname.startsWith('standalone-dashboards/')) {
          next();
          return;
        }

        if (filename === 'summernote-editor.html' || pathname.includes('summernote-editor.html')) {
          res.writeHead(302, { Location: '/pages/forms/quill-editor.html' + urlObj.search });
          res.end();
          return;
        }

        const pageMap = buildPageMap(srcDir);

        if (pageMap.has(pathname)) {
          req.url = pageMap.get(pathname) + urlObj.search;
        } else if (filename.endsWith('.html') && pageMap.has(filename)) {
          req.url = pageMap.get(filename) + urlObj.search;
        }
        next();
      });
    },
  };
};

// Collect all HTML entry points under src/
const getHtmlEntries = (baseSrcDir) => {
  const entries = {};

  if (fs.existsSync(path.join(baseSrcDir, 'index.html'))) {
    entries['index'] = path.resolve(baseSrcDir, 'index.html');
  }

  const scanDir = (dir) => {
    if (!fs.existsSync(dir)) return;
    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      const fullPath = path.join(dir, item.name);
      if (item.isDirectory()) {
        scanDir(fullPath);
      } else if (item.name.endsWith('.html')) {
        const name = path.parse(item.name).name;
        entries[name] = fullPath;
      }
    }
  };

  scanDir(path.join(baseSrcDir, 'pages'));
  return entries;
};

export default defineConfig({
  root: srcDir,
  publicDir: path.resolve(srcDir, 'public'),
  base: './',
  plugins: [
    handlebars({
      partialDirectory: path.resolve(srcDir, 'partials'),
    }),
    devPageRouterPlugin(),
  ],
  css: {
    preprocessorOptions: {
      scss: {
        quietDeps: true,
        silenceDeprecations: [
          'import',
          'global-builtin',
          'color-functions',
          'if-function',
        ],
      },
    },
  },
  build: {
    target: 'es2022',
    outDir: path.resolve(__dirname, 'dist'),
    assetsDir: 'assets',
    emptyOutDir: true,
    sourcemap: process.env.XIVIG_SOURCEMAPS === '1' ? 'hidden' : false,
    cssMinify: 'lightningcss',
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      input: getHtmlEntries(srcDir),
      output: {
        entryFileNames: `assets/[name].js`,
        chunkFileNames: `assets/[name].js`,
        assetFileNames: `assets/[name].[ext]`,
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('echarts') || id.includes('zrender')) return 'vendor-echarts';
            if (id.includes('highcharts')) return 'vendor-highcharts';
            if (id.includes('apexcharts')) return 'vendor-apexcharts';
            if (id.includes('chart.js')) return 'vendor-chartjs';
            if (id.includes('@fullcalendar')) return 'vendor-fullcalendar';
            if (id.includes('plyr')) return 'vendor-plyr';
            if (id.includes('sortablejs')) return 'vendor-sortable';
            if (id.includes('sweetalert2')) return 'vendor-swal';
            if (id.includes('@fancyapps')) return 'vendor-fancybox';
            if (id.includes('air-datepicker') || id.includes('dayjs')) return 'vendor-inputs';
            return 'vendor-core';
          }
        },
      },
    },
  },
  resolve: {
    alias: {
      '~bootstrap': path.resolve(__dirname, 'node_modules/bootstrap'),
      '@': path.resolve(__dirname, 'src/assets'),
    },
  },
  server: {
    host: true,
    strictPort: true,
    open: true,
    port: 3000,
  },
});
