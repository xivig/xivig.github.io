# XIVIG `v1.2.0` — Production Readiness Milestone

**Policy:** No new UI or feature expansion until all 7 Production Readiness gates below pass cleanly across both local verification and GitHub Actions CI (`main` and release tags).

---

## Release Gate Matrix

| # | Gate | Automated Verification Entrypoint | Scope & Pass Criteria |
| :-: | :--- | :--- | :--- |
| **1** | **Clean-install verification** | `npm run verify:clean` (`src/tasks/verify/check-clean-install.js`) | Enforces `package.json` / `package-lock.json` exact version & integrity parity, Node `>=22`, npm `>=10`, wipes `.build-stage`, `dist`, `exports`, `laravel-generated`, `standalone-dashboards`, and verifies clean scratch build with zero leaked staging artifacts. |
| **2** | **Functional CRUD and persistence tests** | `npx playwright test src/tasks/e2e/functional-audit.spec.js src/tasks/e2e/production-readiness.spec.js` | Tests File Manager, Kanban, Projects + milestones, Course Instructors, and Store Settings CRUD mutations persisted across browser reloads (`page.reload()`) with zero runtime `pageerror` exceptions. |
| **3** | **REST and Laravel integration tests** | `npm run verify:laravel -- --require-php`, `npm test`, and Playwright Gate 3 | Runs real `php -l` syntax checks on all generated `.php` routes/controllers/configs, `php -r` runtime config validation, Blade `@extends` / `@include` / `@section` / `asset()` checks, `data-adapter` retry/`401`/pagination unit tests, plus live `rest-api-admin` browser UI <-> `server.mjs` restart persistence. |
| **4** | **Security and RBAC tests** | `npm test` (`rest-security-rbac.test.js`, `security-and-functional.test.js`), `npm run audit:dist`, `npm run audit:security`, `npm run audit:license` | Validates HMAC Bearer token verification, tampered/forged signature rejection (`401`), short-TTL session expiration (`401`), server-enforced Viewer `403` mutation blocks, XSS payload literal escaping in browser UI, compiled bundle scan (`dist/`, `docs/`, `home/`), and SPDX/vulnerability audits. |
| **5** | **Accessibility and responsive regression tests** | `npx playwright test src/tasks/e2e/ci-quality-gates.spec.js src/tasks/e2e/production-readiness.spec.js`, `npm run test:browser` | Sweeps 10 viewports (`320px`, `360px`, `390px`, `430px`, `768px`, `1024px`, `1280px`, `1440px`, `1600px`, `1920px`), verifies WCAG contrast >= `4.5:1` in Light/Dark themes, `prefers-reduced-motion` <= `2ms`, keyboard modal/dropdown/`Ctrl+K`/skip-link focus management, and `file://` execution. |
| **6** | **Starter-project installation tests** | `npm run verify:starters` (`src/tasks/verify/verify-starters.js`) | Scaffolds each starter (`minimal-admin`, `rest-api-admin`, `brand-landing`) via `createStarter` into isolated temp directories, runs `npm install` + `npm run build` independently, and confirms valid `dist/` HTML/CSS/JS bundles with zero parent-repo path leaks. |
| **7** | **Release artifact and deployment verification** | `npm run verify:reproducible` & `npm run verify:release-artifact -- --archive xivig-dist.tar.gz` | Verifies zero SHA-256 build drift under `SOURCE_DATE_EPOCH`, `dist/` vs `page-inventory.json` `100%` count match, SW cache & version parity, all 7 standalone apps + `home/` + `documentation/` synced inside `dist/`, tarball extraction integrity, SLSA provenance attestation, and live `gh-pages` deployment. |

---

## Single-Command Gate Runner

```bash
npm run verify:production-readiness
```

CI workflow enforcement lives in [`.github/workflows/deploy.yml`](../../.github/workflows/deploy.yml) and runs clean-install verification, PHP CLI `php -l` Laravel validation, isolated starter installations/builds, Playwright E2E regression matrices, reproducibility SHA-256 verification, release archive integrity verification, and SLSA build provenance attestation on every `main` push and `v*` tag.
