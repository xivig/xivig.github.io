import { defineConfig } from 'vite';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import handlebars from 'vite-plugin-handlebars';
import {
  buildPageMap,
  getHomeHtmlEntries,
  getHtmlEntries,
  resolveDevRequest,
} from './src/tasks/lib/page-router.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const srcDir = path.resolve(__dirname, 'src');

// Dev server plugin: shared validated flat/nested *.html router with 400/403/404/302 handling
const devPageRouterPlugin = () => {
  return {
    name: 'dev-page-router',
    configureServer(server) {
      let pageMap = buildPageMap(srcDir);
      const refreshPageMap = (changedPath) => {
        if (!changedPath || String(changedPath).endsWith('.html')) {
          pageMap = buildPageMap(srcDir);
        }
      };
      server.watcher?.on('add', refreshPageMap);
      server.watcher?.on('unlink', refreshPageMap);

      const staticMounts = [
        { prefix: 'documentation', root: path.resolve(__dirname, 'docs') },
        { prefix: 'standalone-dashboards', root: path.resolve(__dirname, 'standalone-dashboards') },
      ];

      server.middlewares.use((req, res, next) => {
        const resolution = resolveDevRequest(req.url, { srcDir, pageMap, staticMounts });

        if (resolution.action === 'error') {
          res.writeHead(resolution.status, { 'Content-Type': resolution.contentType });
          res.end(resolution.body);
          return;
        }

        if (resolution.action === 'serveFile') {
          res.writeHead(resolution.status, { 'Content-Type': resolution.contentType });
          fs.createReadStream(resolution.filePath).pipe(res);
          return;
        }

        if (resolution.action === 'redirect') {
          res.writeHead(resolution.status, { Location: resolution.location });
          res.end();
          return;
        }

        if (resolution.action === 'not_found') {
          if (resolution.notFoundSourcePath && fs.existsSync(resolution.notFoundSourcePath)) {
            const rawHtml = fs.readFileSync(resolution.notFoundSourcePath, 'utf8');
            server
              .transformIndexHtml(resolution.targetUrl, rawHtml)
              .then((html) => {
                res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
                res.end(html);
              })
              .catch(next);
            return;
          }
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('404 Not Found');
          return;
        }

        if (resolution.action === 'rewrite') {
          req.url = resolution.targetUrl;
        }

        next();
      });
    },
  };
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
      input: {
        ...getHtmlEntries(srcDir),
        ...getHomeHtmlEntries(srcDir),
      },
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
