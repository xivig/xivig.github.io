import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import handlebars from 'vite-plugin-handlebars';

const __dirname = fs.realpathSync.native(path.dirname(fileURLToPath(import.meta.url)));

export default defineConfig({
  root: path.resolve(__dirname, 'src'),
  base: './',
  plugins: [
    handlebars({
      partialDirectory: path.resolve(__dirname, 'src/partials'),
    }),
  ],
  css: {
    preprocessorOptions: {
      scss: {
        quietDeps: true,
        silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function'],
      },
    },
  },
  build: {
    target: 'es2022',
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: path.resolve(__dirname, 'src/index.html'),
        docs: path.resolve(__dirname, 'src/docs.html'),
      },
    },
  },
  server: {
    port: 3000,
    open: true,
  },
});
