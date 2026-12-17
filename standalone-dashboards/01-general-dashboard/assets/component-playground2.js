import{h as e,m as t}from"./vendor-core.js";import{t as n}from"./security.js";import{n as r}from"./api-client.js";import{a as i,c as a,i as o,l as s,n as c,o as l,r as u,s as d}from"./ui-kit.js";var f=Object.freeze({"--bs-primary":`#4059e8`,"--xv-radius-md":`10px`,"--xv-bg-surface":`#ffffff`,"--xv-border-color":`#cbd5e1`,"--bs-body-font-size":`14px`}),p=Object.freeze([{name:`variant`,type:`enum`,defaultValue:`primary`,description:`Semantic visual intent (primary, secondary, success, warning, danger, info, outline-primary, ghost).`},{name:`size`,type:`enum`,defaultValue:`md`,description:`Density scale token controlling padding and typography height (sm, md, lg).`},{name:`state`,type:`enum`,defaultValue:`default`,description:`Interactive override state (default, active, disabled, loading, error).`},{name:`borderRadius`,type:`token`,defaultValue:`10px`,description:`Corner radius token synced with Design System scales (6px, 10px, 14px, 999px).`},{name:`label`,type:`string`,defaultValue:`Deploy Release`,description:`Primary display text, heading, or control caption (HTML-escaped before render).`},{name:`showIcon`,type:`boolean`,defaultValue:`true`,description:`Shows a decorative Bootstrap Icon (marked aria-hidden="true") alongside the label.`},{name:`interactive`,type:`boolean`,defaultValue:`true`,description:`Attaches live demo event listeners, tooltips, modals, or live-region feedback.`}]),m=Object.freeze({default:[{version:`v1.2.0`,date:`2026-12-17`,notes:`Shipped full-stack Laravel 13 Blog CMS (laravel-blog-cms/), single-shell bento card layout, 3-tier solid footer, animated centered mobile drawer, and interactive contributor/section cards.`},{version:`v1.1.4`,date:`2026-12-15`,notes:`Upgraded glassmorphic hero-metrics dock across Home, Showcase, Blog & Academy, tightened vertical section spacing, full-width compact CTA banner, and solid brand-token footer submit CTA.`},{version:`v1.1.3`,date:`2026-12-14`,notes:`Playwright functional audit fixes, RBAC quick-link filtering, mobile sidebar Porcelain opacity, starter templates, REST data adapter, and clean-checkout CI hardening.`},{version:`v1.1.2`,date:`2026-12-14`,notes:`Unified multi-page home/ brand site, Course Admin & Instructor CRUD, Full Projects Dashboard, and rounded hover/selected UI grammar.`},{version:`v1.1.1`,date:`2026-12-12`,notes:`Verified all 25 interactive components in E2E, hardened Extension permission boundaries, PWA cache recovery, and RTL accessibility.`},{version:`v1.1.0`,date:`2026-12-12`,notes:`Hardened reproducible build determinism, full 134-page WCAG 2.2 AA E2E verification, and cross-component regression parity.`},{version:`v1.0.2`,date:`2026-12-12`,notes:`Aligned Indigo/Slate tokens, 4px spacing rhythm, WCAG 2.2 AA focus rings, and RTL compatibility.`},{version:`v1.0.1`,date:`2026-12-11`,notes:`Removed preloader blockages, enabled dual-mode offline classic bundle execution, and refined dark surface borders.`},{version:`v1.0.0`,date:`2026-12-09`,notes:`Initial Bootstrap 5.3 + Sass 7-1 component implementation.`}],1:[{version:`v1.0.2`,date:`2026-12-12`,notes:`Added .btn-ghost variant, high-contrast outline focus ring, and loading spinner aria-hidden parity.`},{version:`v1.0.1`,date:`2026-12-11`,notes:`Unified rounded-pill spacing and sm/md/lg touch targets.`}],8:[{version:`v1.0.2`,date:`2026-12-12`,notes:`Added XivigUI.toast() stacked container with role="alert"/role="status" live announcements.`}],17:[{version:`v1.0.2`,date:`2026-12-12`,notes:`Added XIVIG Elite Pagination (mountPagination) with ellipsis windowing and pill/soft/grouped variants.`}]});function ee(e){let t=m[e]||[],n=m.default,r=new Set(t.map(e=>e.version));return[...t,...n.filter(e=>!r.has(e.version))]}function te(e,t,n=f){let r={...f,...n||{}},i=(e?.name||`component`).toLowerCase().replace(/[^a-z0-9]+/g,`-`);return`/* XIVIG Design Tokens — ${e?.name||`Component`} (.xv-${i}) */
:root,
.xv-playground-scope {
  --bs-primary: ${r[`--bs-primary`]};
  --xv-radius-md: ${t?.radius||r[`--xv-radius-md`]};
  --xv-bg-surface: ${r[`--xv-bg-surface`]};
  --xv-border-color: ${r[`--xv-border-color`]};
  --bs-body-font-size: ${r[`--bs-body-font-size`]};
}

.xv-${i} {
  border-radius: var(--xv-radius-md);
  background-color: var(--xv-bg-surface);
  border-color: var(--xv-border-color);
  font-size: var(--bs-body-font-size);
}

.xv-${i}:focus-visible {
  outline: 2px solid var(--bs-primary);
  outline-offset: 2px;
}`}function ne(e,t,r=`vanilla`){let i=n(t?.label||`Deploy Release`),a=t?.variant||`primary`,o=t?.size||`md`,s=t?.radius||`10px`,c=(e?.name||`component`).toLowerCase().replace(/[^a-z0-9]+/g,`-`);return r===`blade`?`{{-- Laravel Blade Component (${e?.name||`UI Component`}) --}}
@props([
    'variant' => '${a}',
    'size' => '${o}',
    'label' => '${t?.label||`Deploy Release`}',
])

<x-xivig::${c}
    :variant="$variant"
    :size="$size"
    style="border-radius: ${s};"
>
    {{ $label }}
</x-xivig::${c}>`:r===`handlebars`?`{{!-- Handlebars Partial Integration (${e?.page||`component.html`}) --}}
{{#> xv-${c}
  variant="${a}"
  size="${o}"
  radius="${s}"
  label="${i}"
}}
  ${t?.showIcon?`<i class="bi bi-lightning-charge me-1" aria-hidden="true"></i>`:``}${i}
{{/xv-${c}}}`:`// Vanilla ES2022 + Bootstrap 5.3 Initialization
import { announce } from './core/accessibility.js';
import { XivigUI } from './components/ui-kit.js';

export function mount${c.replace(/(^|-)([a-z])/g,(e,t,n)=>n.toUpperCase())}(targetEl) {
  if (!targetEl) return;
  targetEl.style.setProperty('--xv-radius-md', '${s}');
  announce('Mounted ${e?.name||`component`} (${a}) cleanly.');
  return XivigUI;
}`}function h(e){let t=String(e||``).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);return t?[Number(t[1]),Number(t[2]),Number(t[3])]:null}function g([e,t,n]){let r=[e,t,n].map(e=>{let t=e/255;return t<=.03928?t/12.92:((t+.055)/1.055)**2.4});return .2126*r[0]+.7152*r[1]+.0722*r[2]}function _(e,t){if(!e||!t)return null;let n=g(e),r=g(t),i=Math.max(n,r),a=Math.min(n,r);return Number(((i+.05)/(a+.05)).toFixed(2))}function re(e,t){if(!e)return{score:`0/0`,passed:0,total:0,checks:[]};let n=[],r=e.querySelectorAll(`button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]`),i=[...e.querySelectorAll(`button`)],a=[...e.querySelectorAll(`img`)],o=[...e.querySelectorAll(`input, select, textarea`)],s=e.querySelectorAll(`div[onclick], span[onclick]`).length;n.push({rule:`Native Interactive Controls`,status:s===0?`pass`:`warn`,detail:s===0?`Clean semantic markup (${r.length} keyboard-focusable node${r.length===1?``:`s`}).`:`${s} non-semantic clickable elements detected.`});let c=i.filter(e=>{let t=(e.textContent||``).trim(),n=(e.getAttribute(`aria-label`)||e.getAttribute(`aria-labelledby`)||e.getAttribute(`title`)||``).trim();return!t&&!n});n.push({rule:`Accessible Button Labels`,status:c.length===0?`pass`:`warn`,detail:c.length===0?`All ${i.length} button control(s) have visible text or ARIA labels.`:`${c.length} button(s) missing accessible name.`});let l=o.filter(t=>{if(t.type===`file`&&t.closest(`label`))return!1;let n=t.id,r=n&&e.querySelector(`label[for="${CSS.escape?CSS.escape(n):n}"]`),i=t.getAttribute(`aria-label`)||t.getAttribute(`aria-labelledby`);return!r&&!i});n.push({rule:`Form Label Association`,status:l.length===0?`pass`:`warn`,detail:o.length===0?`No form inputs in current stage.`:l.length===0?`All ${o.length} input(s) bound via <label for> or ARIA.`:`${l.length} input(s) lack explicit labels.`});let u=a.filter(e=>!e.hasAttribute(`alt`)),d=[...e.querySelectorAll(`i.bi`)].filter(e=>!e.getAttribute(`aria-hidden`)&&!e.getAttribute(`aria-label`)).length;n.push({rule:`Media Alt & Icon Semantics`,status:u.length===0?`pass`:`warn`,detail:u.length===0?`${a.length} image(s) verified with alt; ${d===0?`decorative icons use aria-hidden`:`${d} icon(s) could add aria-hidden="true"`}.`:`${u.length} <img> missing alt attribute.`});let f=`Computed contrast active.`,p=`pass`;if(typeof window<`u`&&typeof getComputedStyle==`function`){let n=e.querySelector(`button:not(:disabled), input, strong, p, td, span`)||e,r=h(getComputedStyle(n).color),i=h(getComputedStyle(n).backgroundColor),a=getComputedStyle(n).backgroundColor;i&&a!==`rgba(0, 0, 0, 0)`&&a!==`transparent`||(i=h(t?getComputedStyle(t).backgroundColor:`rgb(248, 250, 252)`));let o=_(r,i);o!==null&&(p=o>=3?`pass`:`warn`,f=`Sample computed ratio ${o}:1 (${p===`pass`?`meets threshold`:`check background surface`}).`)}n.push({rule:`Luminance Contrast Probe`,status:p,detail:f});let m=n.filter(e=>e.status===`pass`).length;return{score:`${m}/${n.length} Passed`,passed:m,total:n.length,checks:n}}function v(e,t,n,r){let i=t?.getBoundingClientRect?t.getBoundingClientRect():{width:0,height:0},a=(t?.innerHTML||``).length,o=t?t.querySelectorAll(`*`).length:0;return{specId:e?.id||1,name:e?.name||`Component`,surface:r||`light`,viewport:n||`100%`,width:Math.round(i.width),height:Math.round(i.height),nodeCount:o,htmlLen:a,timestamp:new Date().toISOString().slice(11,19)}}var y={variant:`primary`,size:`md`,state:`default`,radius:`10px`,label:`Deploy Release`,showIcon:!0,interactive:!0};function ie(e){return e===`ghost`||e===`outline-primary`?`primary`:[`primary`,`secondary`,`success`,`warning`,`danger`,`info`].includes(e)?e:`primary`}function b({variant:e,size:t,state:n}){let r=t===`sm`?`btn-sm`:t===`lg`?`btn-lg`:``;return[`btn`,e===`ghost`?`btn-ghost`:`btn-${e}`,r,n===`active`?`active`:``].filter(Boolean).join(` `)}function ae(e,t){let r=n(t.label||`Action`),a=ie(t.variant),s=t.size===`sm`?`form-control-sm`:t.size===`lg`?`form-control-lg`:``,c=t.showIcon?`<i class="bi bi-lightning-charge me-1" aria-hidden="true"></i>`:``,u=t.state===`disabled`?` disabled aria-disabled="true"`:``,f=`border-radius: ${t.radius};`,p=``,m=`// Pure HTML + Bootstrap 5 CSS — zero additional JS required for this state.`;switch(e){case 1:p=`<div class="d-flex flex-wrap gap-2 justify-content-center">
  <button type="button" class="${b(t)}" style="${f}"${u}>${t.state===`loading`?`<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>`:``}${t.state===`loading`?`Processing...`:`${c}${r}`}</button>
  <button type="button" class="btn btn-outline-${a}${t.size===`md`?``:` btn-${t.size}`}" style="${f}"${u}>Secondary</button>
</div>`,m=`// Button system: native focus ring & disabled semantics\ndocument.querySelector('.btn').addEventListener('click', () => {\n  XivigUI.toast('${t.label||`Button`} clicked', { variant: '${a}' });\n});`;break;case 2:p=`<div class="w-100" style="max-width: 360px;">
  <label class="form-label small fw-semibold" for="pgLiveInput">${r}</label>
  <input id="pgLiveInput" type="text" class="form-control ${s}${t.state===`error`?` is-invalid`:t.state===`active`?` is-valid`:``}" style="${f}" placeholder="workspace@xivig.dev" value="${t.state===`error`?`invalid-value`:``}"${t.state===`disabled`?` disabled`:``}${t.state===`error`?` aria-invalid="true" aria-describedby="pgLiveInputFeedback"`:``}>
  <div id="pgLiveInputFeedback" class="${t.state===`error`?`invalid-feedback d-block`:`form-text`}">${t.state===`error`?`Please enter a valid enterprise email.`:`WCAG 2.2 labeled input with accessible error association.`}</div>
</div>`,m=`// Associate errors cleanly via syncFormErrors() or Bootstrap classes
const input = document.getElementById('pgLiveInput');`;break;case 3:p=`<div class="w-100" style="max-width: 380px;">
  <label class="form-label small fw-semibold">${r} (MultiSelect)</label>
  <div id="pgMultiSelectMount"></div>
</div>`,m=`import { initMultiSelect } from './components/ui-kit.js';
initMultiSelect(document.getElementById('pgMultiSelectMount'), {
  placeholder: 'Choose roles...',
  options: [{ value: 'admin', label: 'Admin' }, { value: 'architect', label: 'Architect' }, { value: 'viewer', label: 'Viewer' }],
  selected: ['admin', 'architect'],
});`;break;case 4:p=`<div class="w-100" style="max-width: 340px;">
  <label class="form-label small fw-semibold" for="pgLiveDate">${r}</label>
  <div class="input-group ${t.size===`md`?``:`input-group-${t.size}`}">
    <span class="input-group-text"><i class="bi bi-calendar3" aria-hidden="true"></i></span>
    <input id="pgLiveDate" type="date" class="form-control" style="${f}" value="2026-12-12"${t.state===`disabled`?` disabled`:``}>
  </div>
</div>`,m=`// Supports native ISO-8601 date picker & Flatpickr integration on form-pickers.html`;break;case 5:p=`<div class="dropdown">
  <button class="${b(t)} dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false" style="${f}"${u}>
    ${c}${r}
  </button>
  <ul class="dropdown-menu shadow-sm border-0">
    <li><a class="dropdown-item" href="#">View Details</a></li>
    <li><a class="dropdown-item" href="#">Duplicate Config</a></li>
    <li><hr class="dropdown-divider"></li>
    <li><a class="dropdown-item text-danger" href="#">Archive</a></li>
  </ul>
</div>`,m=`// Bootstrap 5 dropdown syncs aria-expanded automatically`;break;case 6:p=`<div class="card border shadow-sm w-100" style="max-width: 380px; ${f}">
  <div class="card-header d-flex justify-content-between align-items-center">
    <strong class="small">${r}</strong>
    <span class="badge bg-${a}-subtle text-${a} rounded-pill">aria-modal</span>
  </div>
  <div class="card-body small text-muted">
    Modal dialogs trap keyboard focus and return it cleanly on Escape.
  </div>
  <div class="card-footer d-flex justify-content-end gap-2">
    <button type="button" class="btn btn-sm btn-${a}" data-bs-toggle="modal" data-bs-target="#pgDemoModal">Open Live Modal</button>
  </div>
</div>`,m=`const modal = new bootstrap.Modal(document.getElementById('pgDemoModal'));
modal.show();`;break;case 7:p=`<div class="text-center">
  <p class="small text-muted mb-2">Launch the live right-hand Xivig Studio offcanvas drawer:</p>
  <button type="button" class="${b(t)}" style="${f}" data-bs-toggle="offcanvas" data-bs-target="#rightSidebar" aria-controls="rightSidebar">
    ${c}${r} Drawer
  </button>
</div>`,m=`// Any trigger with data-bs-toggle="offcanvas" opens the accessible drawer`;break;case 8:p=`<div class="w-100 d-flex flex-column align-items-center gap-3">
  <div class="xv-toast xv-toast--${a} w-100" role="status" style="max-width: 360px; ${f}">
    <div class="d-flex justify-content-between align-items-center">
      <strong class="small">${r}</strong>
      <span class="badge bg-${a}-subtle text-${a}">${a}</span>
    </div>
    <p class="extra-small text-muted mb-0 mt-1">Accessible toast with polite live-region announcement.</p>
  </div>
  <button type="button" class="btn btn-sm btn-${a} rounded-pill px-3" id="pgFireToastBtn">Trigger Live Toast</button>
</div>`,m=`import { showToast } from './components/ui-kit.js';\nshowToast('${t.label||`Saved`}', { title: 'Notification', variant: '${a}' });`;break;case 9:p=`<div class="alert alert-${a} w-100 mb-0 d-flex align-items-center justify-content-between gap-2" role="alert" style="max-width: 400px; ${f}">
  <div class="small">${c}<strong>${r}:</strong> Enterprise status notice.</div>
  <button type="button" class="btn-close btn-sm" data-bs-dismiss="alert" aria-label="Dismiss alert"></button>
</div>`;break;case 10:p=`<div class="d-flex flex-wrap gap-2 align-items-center">
  <span class="badge bg-${a}-subtle text-${a} rounded-pill px-3 py-2">${c}${r} Soft</span>
  <span class="badge bg-${a} rounded-pill px-3 py-2">${r} Solid</span>
  <span class="badge border text-main rounded-pill px-3 py-2">${r} Neutral</span>
</div>`;break;case 11:p=`<div class="d-flex align-items-center gap-3 flex-wrap justify-content-center">
  ${o({name:t.label||`Sarah Chen`,size:t.size===`lg`?`xl`:t.size===`sm`?`sm`:`lg`,status:a===`danger`?`busy`:a===`warning`?`away`:`online`})}
  ${o({name:`Marcus Vance`,size:t.size===`lg`?`lg`:`md`,status:`online`})}
</div>`,m=`import { renderAvatarHtml } from './components/ui-kit.js';\nrenderAvatarHtml({ name: '${t.label||`Sarah Chen`}', size: '${t.size}', status: 'online' });`;break;case 12:p=`<button type="button" class="${b(t)}" style="${f}" data-bs-toggle="tooltip" data-bs-placement="top" title="${r} tooltip hint">Hover or Focus Me</button>`,m=`new bootstrap.Tooltip(buttonEl);`;break;case 13:p=`<button type="button" class="${b(t)}" style="${f}" data-bs-toggle="popover" data-bs-title="${r}" data-bs-content="Popover supports keyboard focus & Escape dismiss.">Click for Popover</button>`,m=`new bootstrap.Popover(buttonEl);`;break;case 14:p=`<div class="accordion w-100" id="pgAccordionDemo" style="max-width: 400px;">
  <div class="accordion-item">
    <h2 class="accordion-header"><button class="accordion-button" type="button" data-bs-toggle="collapse" data-bs-target="#pgAcc1" aria-expanded="true">${r} Item #1</button></h2>
    <div id="pgAcc1" class="accordion-collapse collapse show" data-bs-parent="#pgAccordionDemo"><div class="accordion-body small text-muted">WCAG accordion panel with semantic heading.</div></div>
  </div>
  <div class="accordion-item">
    <h2 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#pgAcc2" aria-expanded="false">Item #2</button></h2>
    <div id="pgAcc2" class="accordion-collapse collapse" data-bs-parent="#pgAccordionDemo"><div class="accordion-body small text-muted">Second expandable section.</div></div>
  </div>
</div>`;break;case 15:p=`<div class="w-100" style="max-width: 400px;">
  <ul class="nav nav-pills mb-3" role="tablist">
    <li class="nav-item" role="presentation"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#pgTabOne" type="button" role="tab">${r}</button></li>
    <li class="nav-item" role="presentation"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#pgTabTwo" type="button" role="tab">Settings</button></li>
  </ul>
  <div class="tab-content p-3 rounded-3 border bg-body small">
    <div class="tab-pane fade show active" id="pgTabOne" role="tabpanel">Primary tab panel content rendered live.</div>
    <div class="tab-pane fade" id="pgTabTwo" role="tabpanel">Secondary settings panel content.</div>
  </div>
</div>`;break;case 16:p=`<nav aria-label="Breadcrumb" class="w-100 d-flex justify-content-center">
  <ol class="breadcrumb mb-0 px-3 py-2 rounded-pill border bg-body">
    <li class="breadcrumb-item"><a href="index.html">Workspace</a></li>
    <li class="breadcrumb-item"><a href="ui-buttons.html">UI Kit</a></li>
    <li class="breadcrumb-item active" aria-current="page">${r}</li>
  </ol>
</nav>`;break;case 17:p=`<div class="w-100 d-flex flex-column align-items-center gap-2">
  <div id="pgPaginationMount" class="w-100 d-flex justify-content-center"></div>
  <small class="text-muted extra-small" id="pgPaginationStatus">Page 2 of 8 — click any page control</small>
</div>`,m=`import { mountPagination } from './components/ui-kit.js';
mountPagination(containerEl, { page: 2, totalPages: 8, total: 80, startIndex: 11, endIndex: 20, variant: 'pill' }, (page) => {
  console.log('Selected page:', page);
});`;break;case 18:p=`<div class="table-responsive w-100 bg-body rounded-3 border">
  <table class="table ${t.size===`sm`?`table-sm`:``} align-middle mb-0">
    <thead><tr><th scope="col">Module</th><th scope="col">Owner</th><th scope="col">Status</th></tr></thead>
    <tbody>
      <tr><td>${r}</td><td>Sarah Chen</td><td><span class="badge bg-${a}-subtle text-${a} rounded-pill">Ready</span></td></tr>
      <tr><td>Telemetry Core</td><td>Marcus Vance</td><td><span class="badge bg-success-subtle text-success rounded-pill">Verified</span></td></tr>
    </tbody>
  </table>
</div>`;break;case 19:p=`<label class="xv-upload-zone w-100 text-center p-4 bg-body" tabindex="0" style="max-width: 380px; ${f}">
  <i class="bi bi-cloud-arrow-up fs-3 text-${a} d-block mb-1" aria-hidden="true"></i>
  <span class="fw-semibold small d-block">${r}</span>
  <span class="extra-small text-muted">PNG, SVG or CSV up to 10MB</span>
  <input type="file" class="d-none" id="pgUploadInput">
</label>`;break;case 20:p=`<div class="border rounded-3 p-3 bg-body w-100 text-center" style="max-width: 340px; ${f}">
  <div class="bg-dark-subtle rounded-3 d-flex align-items-center justify-content-center mb-2 mx-auto" style="width: 100%; height: 110px;">
    <span class="badge bg-${a} rounded-pill">16:9 Crop Viewport</span>
  </div>
  <span class="extra-small text-muted">${r} — zoom, rotate &amp; export canvas</span>
</div>`;break;case 21:p=`<div class="border rounded-3 bg-body w-100 overflow-hidden" style="max-width: 390px; ${f}">
  <div class="p-2 border-bottom bg-body-tertiary d-flex gap-1">
    <button type="button" class="btn btn-xs btn-light border px-2 fw-bold" data-cmd="bold" aria-label="Bold">B</button>
    <button type="button" class="btn btn-xs btn-light border px-2 fst-italic" data-cmd="italic" aria-label="Italic">I</button>
  </div>
  <div class="p-3 small" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Rich text editor">${r} — edit formatted release notes inline.</div>
</div>`;break;case 22:p=`<div class="xv-chart-wrapper w-100 p-3 bg-body rounded-3 border" style="max-width: 400px; ${f}">
  <div class="d-flex justify-content-between align-items-center mb-2">
    <strong class="small">${r}</strong>
    <span class="badge bg-${a}-subtle text-${a} rounded-pill">+18.4%</span>
  </div>
  <div class="d-flex align-items-end gap-2" style="height: 84px;" role="img" aria-label="${r} bar sparkline">
    <div class="bg-${a} opacity-50 rounded-top flex-fill" style="height: 45%"></div>
    <div class="bg-${a} opacity-75 rounded-top flex-fill" style="height: 70%"></div>
    <div class="bg-${a} opacity-50 rounded-top flex-fill" style="height: 55%"></div>
    <div class="bg-${a} rounded-top flex-fill" style="height: 92%"></div>
    <div class="bg-${a} opacity-75 rounded-top flex-fill" style="height: 78%"></div>
  </div>
</div>`;break;case 23:p=`<div class="w-100 p-3 bg-body rounded-3 border" style="max-width: 360px;" aria-busy="true" aria-label="Loading preview">
  ${d({type:`card`,rows:t.size===`lg`?4:3})}
</div>`,m=`import { renderSkeletonHtml } from './components/ui-kit.js';
el.innerHTML = renderSkeletonHtml({ type: 'card', rows: 3 });`;break;case 24:p=`<div class="w-100 bg-body rounded-3 border" style="max-width: 380px;">
  ${i({title:t.label||`No items found`,description:`Adjust your filters or create a new record.`,actionLabel:`Create Item`,actionId:`pgEmptyAction`})}
</div>`,m=`import { renderEmptyStateHtml } from './components/ui-kit.js';
el.innerHTML = renderEmptyStateHtml({ title: 'No items found', actionLabel: 'Create Item' });`;break;default:p=`<div class="w-100 bg-body rounded-3 border" style="max-width: 380px;">
  ${l({code:`ERR_503`,title:t.label||`Telemetry unavailable`,description:`Upstream endpoint timed out after 5000ms.`,retryLabel:`Retry Request`,retryId:`pgRetryBtn`})}
</div>`,m=`import { renderErrorStateHtml } from './components/ui-kit.js';
el.innerHTML = renderErrorStateHtml({ code: 'ERR_503', retryLabel: 'Retry Request' });`}return{html:p,js:m}}function x(){if(!document.getElementById(`componentPlaygroundRoot`))return;let i=document.getElementById(`pgComponentList`),o=document.getElementById(`pgComponentSearch`),l=document.getElementById(`pgCategoryPills`),d=document.getElementById(`pgStagePreview`),m=document.getElementById(`pgStageCanvas`),h=document.getElementById(`pgResponsiveFrame`),g=document.getElementById(`pgViewportBadge`),_=document.getElementById(`pgActiveTitle`),b=document.getElementById(`pgActiveBadge`),x=document.getElementById(`pgActiveCategory`),oe=document.getElementById(`pgActiveA11y`),se=document.getElementById(`pgActiveVariants`),ce=document.getElementById(`pgActiveStates`),S=document.getElementById(`pgDocPageLink`),C=document.getElementById(`pgCodeOutput`),w=document.getElementById(`pgFrameworkOutput`),T=document.getElementById(`pgSchemaTableBody`),E=document.getElementById(`pgShowDefaultsSwitch`),D=document.getElementById(`pgA11yScore`),O=document.getElementById(`pgA11yResultsList`),k=document.getElementById(`pgKeyboardLog`),le=document.getElementById(`pgVersionHistoryList`),A=document.getElementById(`pgSnapshotDiffOutput`),j=document.getElementById(`pgPropVariant`),M=document.getElementById(`pgPropSize`),N=document.getElementById(`pgPropState`),P=document.getElementById(`pgPropRadius`),F=document.getElementById(`pgPropLabel`),I=document.getElementById(`pgPropIcon`),L=document.getElementById(`pgPropInteractive`),R=document.getElementById(`pgCssPrimary`),z=document.getElementById(`pgCssBg`),B=document.getElementById(`pgCssBorder`),V=document.getElementById(`pgCssFontSize`),H=1,U=`all`,W=``,G=`html`,K=`vanilla`,q=`light`,J=`100%`,Y=2,X=null,ue=()=>({variant:j?.value||`primary`,size:M?.value||`md`,state:N?.value||`default`,radius:P?.value||`10px`,label:F?.value||`Deploy Release`,showIcon:!I||I.checked,interactive:!L||L.checked}),de=()=>({"--bs-primary":R?.value||f[`--bs-primary`],"--xv-radius-md":P?.value||f[`--xv-radius-md`],"--xv-bg-surface":z?.value||f[`--xv-bg-surface`],"--xv-border-color":B?.value||f[`--xv-border-color`],"--bs-body-font-size":V?.value||f[`--bs-body-font-size`]}),fe=e=>{let t=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=t)};t(`pgCssPrimaryVal`,e[`--bs-primary`]),t(`pgCssBgVal`,e[`--xv-bg-surface`]),t(`pgCssBorderVal`,e[`--xv-border-color`]),h&&(Object.entries(e).forEach(([e,t])=>h.style.setProperty(e,t)),h.style.fontSize=e[`--bs-body-font-size`],q===`light`?h.style.backgroundColor=e[`--xv-bg-surface`]:h.style.backgroundColor=``,h.style.borderColor=e[`--xv-border-color`])},pe=e=>{if(!T)return;let t=!E||E.checked;document.querySelectorAll(`#pgSchemaTable .pg-col-default`).forEach(e=>{e.classList.toggle(`d-none`,!t)});let r={variant:e.variant,size:e.size,state:e.state,borderRadius:e.radius,label:e.label,showIcon:String(e.showIcon),interactive:String(e.interactive)};T.innerHTML=p.map(e=>`
            <tr>
                <td class="font-monospace fw-semibold text-main">${n(e.name)}</td>
                <td><span class="badge bg-secondary-subtle text-main">${n(e.type)}</span></td>
                <td class="font-monospace text-muted ${t?``:`d-none`}">${n(e.defaultValue)}</td>
                <td class="font-monospace text-primary fw-semibold">${n(r[e.name]||`-`)}</td>
                <td class="text-muted">${n(e.description)}</td>
            </tr>
        `).join(``)},me=()=>{let e=re(d,m);D&&(D.textContent=e.score,D.className=`badge rounded-pill extra-small ${e.passed===e.total?`bg-success-subtle text-success`:`bg-warning-subtle text-warning`}`),O&&(O.innerHTML=e.checks.map(e=>`
                <li class="list-group-item d-flex align-items-start justify-content-between gap-2 px-3 py-2 bg-transparent">
                    <div>
                        <div class="extra-small fw-semibold text-main">${n(e.rule)}</div>
                        <div class="extra-small text-muted">${n(e.detail)}</div>
                    </div>
                    <span class="badge ${e.status===`pass`?`bg-success-subtle text-success`:`bg-warning-subtle text-warning`} rounded-pill text-uppercase">${n(e.status)}</span>
                </li>
            `).join(``))},he=e=>{if(!le)return;let t=ee(e);le.innerHTML=t.map(e=>`
            <li class="list-group-item px-3 py-2 bg-transparent">
                <div class="d-flex justify-content-between align-items-center mb-1">
                    <span class="badge bg-primary-subtle text-primary rounded-pill extra-small font-monospace">${n(e.version)}</span>
                    <span class="extra-small text-muted font-monospace">${n(e.date)}</span>
                </div>
                <p class="extra-small text-main mb-0">${n(e.notes)}</p>
            </li>
        `).join(``)},Z=(e,t)=>{if(!k)return;let n=t?t.tagName.toLowerCase():`stage`,r=t?.getAttribute?.(`role`)||n,i=t?.getAttribute?.(`aria-expanded`),a=`[${new Date().toISOString().slice(11,19)}] ${e} -> <${n}> role="${r}"${i==null?``:` aria-expanded="${i}"`}`,o=(k.textContent||``).split(`
`).filter(e=>e&&!e.startsWith(`Waiting for keyboard`));k.textContent=[a,...o].slice(0,6).join(`
`)},Q=()=>{if(!i)return;let e=W.trim().toLowerCase(),t=s.filter(t=>{let n=U===`all`||t.category===U,r=!e||t.name.toLowerCase().includes(e)||t.variants.toLowerCase().includes(e);return n&&r});t.length===0?i.innerHTML=`<div class="text-center py-4 small text-muted">No components match filter.</div>`:i.innerHTML=t.map(e=>{let t=e.id===H;return`
                <button type="button" class="list-group-item list-group-item-action border-0 rounded-3 mb-1 px-3 py-2 d-flex align-items-center justify-content-between ${t?`active fw-semibold`:``}" data-pg-id="${e.id}" role="option" aria-selected="${t}">
                    <span class="small text-truncate">${String(e.id).padStart(2,`0`)}. ${n(e.name)}</span>
                    <i class="bi bi-chevron-right extra-small opacity-50" aria-hidden="true"></i>
                </button>`}).join(``)},$=()=>{let n=s.find(e=>e.id===H)||s[0],r=ue(),i=de(),{html:o,js:l}=ae(n.id,r),f=te(n,r,i);if(b&&(b.textContent=`#${String(n.id).padStart(2,`0`)}`),_&&(_.textContent=n.name),x&&(x.textContent=n.category),oe&&(oe.textContent=n.accessibility),se&&(se.textContent=n.variants),ce&&(ce.textContent=n.states),S&&(S.href=n.page),fe(i),d){if(d.innerHTML=o,n.id===3){let e=document.getElementById(`pgMultiSelectMount`);e&&c(e,{placeholder:`Choose roles...`,options:[{value:`admin`,label:`Admin`},{value:`architect`,label:`Architect`},{value:`reviewer`,label:`Reviewer`},{value:`viewer`,label:`Viewer`}],selected:[`admin`,`architect`]})}else if(n.id===8)document.getElementById(`pgFireToastBtn`)?.addEventListener(`click`,()=>{a(`${r.label||`Action`} triggered cleanly from Component Playground.`,{title:`Playground Toast`,variant:ie(r.variant)})});else if(n.id===12)d.querySelectorAll(`[data-bs-toggle="tooltip"]`).forEach(t=>new e(t));else if(n.id===13)d.querySelectorAll(`[data-bs-toggle="popover"]`).forEach(e=>new t(e));else if(n.id===17){let e=document.getElementById(`pgPaginationMount`),t=document.getElementById(`pgPaginationStatus`);if(e){let n=r=>{Y=r,t&&(t.textContent=`Page ${Y} of 8 — click any page control`),u(e,{page:Y,totalPages:8,total:80,startIndex:(Y-1)*10+1,endIndex:Y*10,variant:`pill`},n)};n(Y)}}else n.id===21?d.querySelectorAll(`[data-cmd]`).forEach(e=>{e.addEventListener(`click`,()=>{try{document.execCommand(e.getAttribute(`data-cmd`))}catch{}})}):(n.id===24||n.id===25)&&(document.getElementById(`pgEmptyAction`)?.addEventListener(`click`,()=>{a(`Empty state action triggered.`,{variant:`info`})}),document.getElementById(`pgRetryBtn`)?.addEventListener(`click`,()=>{a(`Retrying telemetry endpoint...`,{variant:`warning`})}))}C&&(C.textContent=G===`js`?l:G===`css`?f:o),w&&(w.textContent=ne(n,r,K)),pe(r),he(n.id),me()},ge=()=>{j&&(j.value=y.variant),M&&(M.value=y.size),N&&(N.value=y.state),P&&(P.value=y.radius),F&&(F.value=y.label),I&&(I.checked=y.showIcon),L&&(L.checked=y.interactive)},_e=()=>{R&&(R.value=f[`--bs-primary`]),z&&(z.value=f[`--xv-bg-surface`]),B&&(B.value=f[`--xv-border-color`]),V&&(V.value=f[`--bs-body-font-size`])},ve=e=>{J=e||`100%`,g&&(g.textContent=J),document.querySelectorAll(`[data-pg-width]`).forEach(e=>e.classList.toggle(`active`,e.getAttribute(`data-pg-width`)===J)),h&&(h.style.width=J,h.style.minWidth=J===`100%`?`0`:J)};i?.addEventListener(`click`,e=>{let t=e.target.closest(`[data-pg-id]`);t&&(H=Number(t.getAttribute(`data-pg-id`))||1,Q(),$(),r(`Selected ${_?.textContent||`component`}`))}),o?.addEventListener(`input`,e=>{W=e.target.value,Q()}),l?.addEventListener(`click`,e=>{let t=e.target.closest(`[data-pg-cat]`);t&&(U=t.getAttribute(`data-pg-cat`)||`all`,l.querySelectorAll(`[data-pg-cat]`).forEach(e=>{let n=e===t;e.classList.toggle(`btn-primary`,n),e.classList.toggle(`btn-light`,!n),e.classList.toggle(`active`,n)}),Q())}),document.querySelectorAll(`[data-pg-surface]`).forEach(e=>{e.addEventListener(`click`,()=>{q=e.getAttribute(`data-pg-surface`)||`light`,document.querySelectorAll(`[data-pg-surface]`).forEach(t=>t.classList.toggle(`active`,t===e)),m&&(m.style.background=q===`dark`?`#0F172A`:`var(--bs-tertiary-bg)`,m.setAttribute(`data-bs-theme`,q===`dark`?`dark`:`light`)),$()})}),document.querySelectorAll(`[data-pg-width]`).forEach(e=>{e.addEventListener(`click`,()=>{ve(e.getAttribute(`data-pg-width`))})}),document.querySelectorAll(`[data-pg-code-tab]`).forEach(e=>{e.addEventListener(`click`,()=>{G=e.getAttribute(`data-pg-code-tab`)||`html`,document.querySelectorAll(`[data-pg-code-tab]`).forEach(t=>{let n=t===e;t.classList.toggle(`btn-primary`,n),t.classList.toggle(`btn-outline-secondary`,!n),t.classList.toggle(`active`,n)}),$()})}),document.querySelectorAll(`[data-pg-framework]`).forEach(e=>{e.addEventListener(`click`,()=>{K=e.getAttribute(`data-pg-framework`)||`vanilla`,document.querySelectorAll(`[data-pg-framework]`).forEach(t=>{let n=t===e;t.classList.toggle(`btn-primary`,n),t.classList.toggle(`btn-outline-secondary`,!n),t.classList.toggle(`active`,n)}),$()})}),E?.addEventListener(`change`,()=>pe(ue())),[j,M,N,P,F,I,L].forEach(e=>{e?.addEventListener(`input`,$),e?.addEventListener(`change`,$)}),[R,z,B,V].forEach(e=>{e?.addEventListener(`input`,$),e?.addEventListener(`change`,$)}),d?.addEventListener(`keydown`,e=>{Z(`keydown(${e.key})`,e.target)}),document.querySelectorAll(`[data-pg-key-sim]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-pg-key-sim`),n=[...d?.querySelectorAll(`button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"], [contenteditable="true"]`)||[]];if(!n.length){Z(`sim(${t}:no-focusables)`,d);return}let r=n.indexOf(document.activeElement);if(t===`FocusFirst`)n[0].focus(),Z(`focus()`,n[0]);else if(t===`Tab`){let e=n[(r+1)%n.length];e.focus(),Z(`Tab -> focus()`,e)}else if(t===`Enter`||t===`Space`){let e=r>=0?n[r]:n[0];e.focus(),e.dispatchEvent(new KeyboardEvent(`keydown`,{key:t===`Space`?` `:`Enter`,bubbles:!0})),e.click(),Z(`${t} -> click()`,e)}else if(t===`Escape`){let e=r>=0?n[r]:n[0];e.dispatchEvent(new KeyboardEvent(`keydown`,{key:`Escape`,bubbles:!0})),Z(`Escape`,e)}})}),document.getElementById(`pgA11yRunBtn`)?.addEventListener(`click`,()=>{me(),a(`Accessibility DOM audit refreshed.`,{variant:`info`})}),document.getElementById(`pgCaptureBaselineBtn`)?.addEventListener(`click`,()=>{X=v(s.find(e=>e.id===H)||s[0],d,J,q),A&&(A.textContent=`BASELINE [${X.name} @ ${X.viewport} ${X.surface}] width=${X.width}px height=${X.height}px nodes=${X.nodeCount} html=${X.htmlLen}B (${X.timestamp})`),a(`Visual baseline snapshot captured.`,{variant:`success`})}),document.getElementById(`pgCompareBaselineBtn`)?.addEventListener(`click`,()=>{if(!A)return;let e=v(s.find(e=>e.id===H)||s[0],d,J,q);if(!X){A.textContent=`No baseline captured yet. Click "Capture Baseline" first.`;return}let t=[];X.specId!==e.specId&&t.push(`component: #${X.specId} -> #${e.specId}`),X.surface!==e.surface&&t.push(`surface: ${X.surface} -> ${e.surface}`),X.viewport!==e.viewport&&t.push(`viewport: ${X.viewport} -> ${e.viewport}`),X.width!==e.width&&t.push(`width: ${X.width}px -> ${e.width}px`),X.height!==e.height&&t.push(`height: ${X.height}px -> ${e.height}px`),X.htmlLen!==e.htmlLen&&t.push(`markup: ${X.htmlLen}B -> ${e.htmlLen}B`),A.textContent=t.length?`DELTA DETECTED:\n- ${t.join(`
- `)}`:`MATCH (0 delta) vs baseline captured at ${X.timestamp} (${e.width}x${e.height}px, ${e.nodeCount} nodes)`}),document.getElementById(`pgResetPropsBtn`)?.addEventListener(`click`,()=>{ge(),$(),a(`Component properties reset to defaults.`,{variant:`info`})}),document.getElementById(`pgResetCssVarsBtn`)?.addEventListener(`click`,()=>{_e(),$(),a(`CSS custom property overrides reset.`,{variant:`info`})}),document.getElementById(`pgResetAllBtn`)?.addEventListener(`click`,()=>{ge(),_e(),ve(`100%`),q=`light`,document.querySelectorAll(`[data-pg-surface]`).forEach(e=>e.classList.toggle(`active`,e.getAttribute(`data-pg-surface`)===`light`)),m&&(m.style.background=`var(--bs-tertiary-bg)`,m.setAttribute(`data-bs-theme`,`light`)),$(),a(`All playground properties, tokens, and viewport reset to defaults.`,{variant:`info`})}),document.getElementById(`pgRandomComponentBtn`)?.addEventListener(`click`,()=>{let e=Math.floor(Math.random()*s.length);H=s[e].id,Q(),$()});let ye=async(e,t)=>{if(e)try{await navigator.clipboard.writeText(e),a(`${t} copied to clipboard.`,{title:`Copied`,variant:`success`})}catch{a(`Clipboard blocked — select code manually.`,{variant:`warning`})}};document.getElementById(`pgCopyCodeBtn`)?.addEventListener(`click`,()=>{ye(C?.textContent||``,`${G.toUpperCase()} snippet`)}),document.getElementById(`pgCopyFrameworkBtn`)?.addEventListener(`click`,()=>{ye(w?.textContent||``,`${K} example`)}),Q(),$()}export{x as default,x as initComponentPlayground};