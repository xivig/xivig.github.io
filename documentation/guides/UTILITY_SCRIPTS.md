# Tasks & Utility Scripts Documentation

All automation, Laravel generation, and verification scripts live under `src/tasks/`:

```text
src/tasks/
├── build/
│   ├── index.js             # Vite 8 ES2022 + classic file:// IIFE build pipeline (`npm run build`)
│   ├── optimize-images.js   # Sharp WebP image optimizer (`npm run images`)
│   └── replace-links.js     # Link normalization, cache-busting & dual-mode script loader
├── laravel/
│   ├── generate.js          # Dist-to-Laravel scaffold generator -> `laravel-generated/` (`npm run laravel:generate`)
│   └── export-assets.js     # Categorized Laravel asset exporter -> `laravel-generated/public/` (`npm run build:laravel`)
├── standalone/
│   └── generate.js          # Slices `dist/` into 7 standalone dashboards (`npm run standalone:generate`)
├── verify/
│   ├── check-links.js       # Internal link, asset, alt & target=_blank validator (`npm run lint:links`)
│   └── browser-verify.js    # Headless Edge HTTP + `file://` responsive verifier (`npm run test:browser`)
└── tests/
    └── *.test.js            # Automated Node test suite (`npm test`)
```

## Key Scripts

- **`npm run build` (`src/tasks/build/index.js`)**: Compiles Vite bundles, classic `file://` fallback scripts, Sharp WebP images, flattened HTML views, static JSON bundles, sitemaps into `dist/`, refreshes `docs/` indexes + `dist/documentation/`, and runs the link quality gate.
- **`npm run laravel:generate` (`src/tasks/laravel/generate.js`)**: Parses built `dist/*.html` and exports layouts (`admin`, `auth`, `home`), partials, categorized `.blade.php` pages, `XivigPageController`, `routes/web.php`, `config/xivig_views.php`, and `public/` assets into `laravel-generated/`.
- **`npm run standalone:generate` (`src/tasks/standalone/generate.js`)**: Generates 7 independent, self-contained dashboard applications (`general`, `ecommerce`, `blog`, `course`, `projects`, `pipeline`, `analytics`) with scoped sidebars and link verification inside `standalone-dashboards/`.
- **`npm run images` (`src/tasks/build/optimize-images.js`)**: Synchronizes `src/assets/images/` and builds WebP variants via Sharp without Gulp.
- **`npm run lint:links` (`src/tasks/verify/check-links.js`)**: Audits every HTML file in `dist/` and `docs/` for broken hrefs, missing assets, missing `alt` attributes, and unsecured external links.
- **`npm run test:browser` (`src/tasks/verify/browser-verify.js`)**: Verifies desktop/tablet/mobile layouts, interactive UI widgets, and double-click `file://` execution in headless Edge.
