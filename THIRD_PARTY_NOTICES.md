# Third-Party Notices & License Attribution

This file is verified by `npm run audit:license` (`src/tasks/verify/check-licenses.js`).

## 1. Repository Source Code License (`GPL-3.0-only`)

- Authored XIVIG templates, Sass tokens, JavaScript modules, and automation scripts in `xivig-admin-panel` (v1.1.4) are licensed under the **GNU General Public License v3.0** (`GPL-3.0-only`; see [LICENSE](./LICENSE)).
- Third-party dependencies listed below retain their original upstream license terms.

## 2. Commercial / Source-Available Upstream Dependencies

These UI packages are used with explicit upstream terms. Downstream commercial deployments **must** satisfy each vendor’s threshold/license requirements or substitute an OSI-permissive alternative (such as bundled Apache-2.0 `echarts` or MIT `chart.js`):

| Package | Version | Upstream Terms | Distribution Notice | Reference |
| :--- | :--- | :--- | :--- | :--- |
| `@fancyapps/ui` | `6.1.13` | Source-Available / Commercial Notice | Fancyapps UI License Agreement (non-commercial vs paid commercial license; docs CC BY-SA 4.0) | https://www.fancyapps.com/pricing |
| `apexcharts` | `5.10.6` | Dual License (Community <$2M / Commercial) | Free Community License for individuals, non-profits, educators & orgs < $2M/yr revenue; Commercial License required otherwise. | https://apexcharts.com/license/ |
| `highcharts` | `12.6.2` | Commercial / Non-Commercial EULA | Free for non-commercial use under Highsoft EULA; Commercial deployment requires a valid Highsoft Standard License. | https://www.highcharts.com/license |

## 3. Direct Open-Source Dependencies (Permissive / OSI-Compatible)

Verified across **132** resolved `package-lock.json` packages (13 distinct declared license tags):

| Package | Resolved Version | Declared SPDX License |
| :--- | :--- | :--- |
| `@fullcalendar/bootstrap5` | `6.1.20` | `MIT` |
| `@fullcalendar/core` | `6.1.20` | `MIT` |
| `@fullcalendar/daygrid` | `6.1.20` | `MIT` |
| `@fullcalendar/interaction` | `6.1.20` | `MIT` |
| `@fullcalendar/list` | `6.1.20` | `MIT` |
| `@fullcalendar/timegrid` | `6.1.20` | `MIT` |
| `@playwright/test` | `1.66.0` | `Apache-2.0` |
| `air-datepicker` | `3.6.0` | `MIT` |
| `bootstrap` | `5.3.8` | `MIT` |
| `chart.js` | `4.5.1` | `MIT` |
| `dayjs` | `1.11.20` | `MIT` |
| `echarts` | `6.1.0` | `Apache-2.0` |
| `plyr` | `3.8.4` | `MIT` |
| `sass` | `1.99.0` | `MIT` |
| `sharp` | `0.35.6` | `Apache-2.0` |
| `sortablejs` | `1.15.7` | `MIT` |
| `sweetalert2` | `11.26.24` | `MIT` |
| `vite` | `8.4.2` | `MIT` |
| `vite-plugin-handlebars` | `2.0.3` | `MIT` |

## 4. Bundled Typography, Icons & Static Datasets

| Asset / Font Pack | Location | License | Attribution |
| :--- | :--- | :--- | :--- |
| Inter Variable & Static Web Fonts | `src/assets/scss/ & docs/styles.css` | `OFL-1.1` | The Inter Project Authors (SIL Open Font License 1.1) |
| JetBrains Mono Font | `src/assets/scss/ & docs/styles.css` | `OFL-1.1` | JetBrains s.r.o. (SIL Open Font License 1.1) |
| Plus Jakarta Sans Font | `docs/styles.css` | `OFL-1.1` | Tokotype Studio (SIL Open Font License 1.1) |
| Bootstrap Icons Metadata & Glyphs | `src/public/data/bootstrap-icons.json` | `MIT` | Bootstrap Authors (MIT License) |
| Font Awesome Free Icons Metadata | `src/public/data/fa-icons.json` | `CC-BY-4.0 (Icons) / SIL-OFL-1.1 (Fonts) / MIT (Code)` | Fonticons, Inc. — Font Awesome Free |
