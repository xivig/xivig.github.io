# Modern Task Workflow Guide (Vite 8 + Node ESM)

> **Migration Notice:** Legacy Gulp (`gulpfile.js`, `tasks/gulp/`, and `browser-sync`) has been retired. The project now uses **Vite 8** alongside clean, zero-Gulp native **Node.js ESM** and **Sharp** task modules consolidated inside `src/tasks/`.

---

## 1. Organized `src/tasks/` Architecture

```text
src/tasks/
├── build/
│   ├── index.js             # Canonical build pipeline -> dist/ + docs/ (`npm run build`)
│   ├── optimize-images.js   # Bounded-concurrency Sharp WebP optimizer (`npm run images`)
│   └── replace-links.js     # Link normalizer & HTTP / file:// dual script loader
├── laravel/
│   ├── generate.js          # Dist-to-Laravel scaffold generator -> laravel-generated/ (`npm run laravel:generate`)
│   └── export-assets.js     # Categorized asset packaging -> laravel-generated/public/ (`npm run build:laravel`)
├── standalone/
│   └── generate.js          # 7 standalone dashboards slicer -> standalone-dashboards/ (`npm run standalone:generate`)
├── verify/
│   ├── check-links.js       # Internal link, asset, alt & target=_blank audit (`npm run lint:links`)
│   └── browser-verify.js    # Headless Edge HTTP & file:// verification (`npm run test:browser`)
└── tests/                   # Native node:test verification suite (`npm test`)
```

---

## 2. Creating a New Automation Script

1. Place build pipeline helpers in `tasks/build/`, Laravel tooling in `tasks/laravel/`, and validators in `tasks/verify/`.
2. Export an `async` function so both the CLI runner (`if (path.resolve(process.argv[1]) === __filename)`) and unit tests or `tasks/build/index.js` can invoke it directly.
3. Register a concise entry in `package.json` under `"scripts"`.
