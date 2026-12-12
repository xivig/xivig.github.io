import * as bootstrap from 'bootstrap';
import { escapeHtml } from '../core/security.js';
import { announce } from '../core/accessibility.js';
import {
    XIVIG_COMPONENT_SPECS,
    showToast,
    renderAvatarHtml,
    renderSkeletonHtml,
    renderEmptyStateHtml,
    renderErrorStateHtml,
    initMultiSelect,
    mountPagination,
} from '../components/ui-kit.js';
import {
    DEFAULT_CSS_VARS,
    COMPONENT_PROPERTY_SCHEMA,
    getComponentVersionHistory,
    buildCssExportSnippet,
    buildFrameworkExample,
    auditStageAccessibility,
    buildSnapshotFingerprint,
} from '../components/playground-studio.js';

const DEFAULT_PROPS = {
    variant: 'primary',
    size: 'md',
    state: 'default',
    radius: '10px',
    label: 'Deploy Release',
    showIcon: true,
    interactive: true,
};

function getSemanticVariant(variant) {
    if (variant === 'ghost' || variant === 'outline-primary') return 'primary';
    return ['primary', 'secondary', 'success', 'warning', 'danger', 'info'].includes(variant) ? variant : 'primary';
}

function getButtonClasses({ variant, size, state }) {
    const sizeCls = size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '';
    const variantCls = variant === 'ghost' ? 'btn-ghost' : `btn-${variant}`;
    const stateCls = state === 'active' ? 'active' : '';
    return ['btn', variantCls, sizeCls, stateCls].filter(Boolean).join(' ');
}

function buildComponentArtifacts(specId, props) {
    const label = escapeHtml(props.label || 'Action');
    const sem = getSemanticVariant(props.variant);
    const sizeCls = props.size === 'sm' ? 'form-control-sm' : props.size === 'lg' ? 'form-control-lg' : '';
    const iconHtml = props.showIcon ? '<i class="bi bi-lightning-charge me-1" aria-hidden="true"></i>' : '';
    const disabledAttr = props.state === 'disabled' ? ' disabled aria-disabled="true"' : '';
    const radiusStyle = `border-radius: ${props.radius};`;

    let html = '';
    let js = '// Pure HTML + Bootstrap 5 CSS — zero additional JS required for this state.';

    switch (specId) {
        case 1: {
            const btnClass = getButtonClasses(props);
            const spinner = props.state === 'loading' ? '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>' : '';
            html = `<div class="d-flex flex-wrap gap-2 justify-content-center">
  <button type="button" class="${btnClass}" style="${radiusStyle}"${disabledAttr}>${spinner}${props.state === 'loading' ? 'Processing...' : `${iconHtml}${label}`}</button>
  <button type="button" class="btn btn-outline-${sem}${props.size !== 'md' ? ` btn-${props.size}` : ''}" style="${radiusStyle}"${disabledAttr}>Secondary</button>
</div>`;
            js = `// Button system: native focus ring & disabled semantics\ndocument.querySelector('.btn').addEventListener('click', () => {\n  XivigUI.toast('${props.label || 'Button'} clicked', { variant: '${sem}' });\n});`;
            break;
        }
        case 2: {
            const stateCls = props.state === 'error' ? ' is-invalid' : props.state === 'active' ? ' is-valid' : '';
            html = `<div class="w-100" style="max-width: 360px;">
  <label class="form-label small fw-semibold" for="pgLiveInput">${label}</label>
  <input id="pgLiveInput" type="text" class="form-control ${sizeCls}${stateCls}" style="${radiusStyle}" placeholder="workspace@xivig.dev" value="${props.state === 'error' ? 'invalid-value' : ''}"${props.state === 'disabled' ? ' disabled' : ''}${props.state === 'error' ? ' aria-invalid="true" aria-describedby="pgLiveInputFeedback"' : ''}>
  <div id="pgLiveInputFeedback" class="${props.state === 'error' ? 'invalid-feedback d-block' : 'form-text'}">${props.state === 'error' ? 'Please enter a valid enterprise email.' : 'WCAG 2.2 labeled input with accessible error association.'}</div>
</div>`;
            js = `// Associate errors cleanly via syncFormErrors() or Bootstrap classes\nconst input = document.getElementById('pgLiveInput');`;
            break;
        }
        case 3:
            html = `<div class="w-100" style="max-width: 380px;">
  <label class="form-label small fw-semibold">${label} (MultiSelect)</label>
  <div id="pgMultiSelectMount"></div>
</div>`;
            js = `import { initMultiSelect } from './components/ui-kit.js';\ninitMultiSelect(document.getElementById('pgMultiSelectMount'), {\n  placeholder: 'Choose roles...',\n  options: [{ value: 'admin', label: 'Admin' }, { value: 'architect', label: 'Architect' }, { value: 'viewer', label: 'Viewer' }],\n  selected: ['admin', 'architect'],\n});`;
            break;
        case 4:
            html = `<div class="w-100" style="max-width: 340px;">
  <label class="form-label small fw-semibold" for="pgLiveDate">${label}</label>
  <div class="input-group ${props.size !== 'md' ? `input-group-${props.size}` : ''}">
    <span class="input-group-text"><i class="bi bi-calendar3" aria-hidden="true"></i></span>
    <input id="pgLiveDate" type="date" class="form-control" style="${radiusStyle}" value="2026-12-12"${props.state === 'disabled' ? ' disabled' : ''}>
  </div>
</div>`;
            js = `// Supports native ISO-8601 date picker & Flatpickr integration on form-pickers.html`;
            break;
        case 5:
            html = `<div class="dropdown">
  <button class="${getButtonClasses(props)} dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false" style="${radiusStyle}"${disabledAttr}>
    ${iconHtml}${label}
  </button>
  <ul class="dropdown-menu shadow-sm border-0">
    <li><a class="dropdown-item" href="javascript:;">View Details</a></li>
    <li><a class="dropdown-item" href="javascript:;">Duplicate Config</a></li>
    <li><hr class="dropdown-divider"></li>
    <li><a class="dropdown-item text-danger" href="javascript:;">Archive</a></li>
  </ul>
</div>`;
            js = `// Bootstrap 5 dropdown syncs aria-expanded automatically`;
            break;
        case 6:
            html = `<div class="card border shadow-sm w-100" style="max-width: 380px; ${radiusStyle}">
  <div class="card-header d-flex justify-content-between align-items-center">
    <strong class="small">${label}</strong>
    <span class="badge bg-${sem}-subtle text-${sem} rounded-pill">aria-modal</span>
  </div>
  <div class="card-body small text-muted">
    Modal dialogs trap keyboard focus and return it cleanly on Escape.
  </div>
  <div class="card-footer d-flex justify-content-end gap-2">
    <button type="button" class="btn btn-sm btn-${sem}" data-bs-toggle="modal" data-bs-target="#pgDemoModal">Open Live Modal</button>
  </div>
</div>`;
            js = `const modal = new bootstrap.Modal(document.getElementById('pgDemoModal'));\nmodal.show();`;
            break;
        case 7:
            html = `<div class="text-center">
  <p class="small text-muted mb-2">Launch the live right-hand Xivig Studio offcanvas drawer:</p>
  <button type="button" class="${getButtonClasses(props)}" style="${radiusStyle}" data-bs-toggle="offcanvas" data-bs-target="#rightSidebar" aria-controls="rightSidebar">
    ${iconHtml}${label} Drawer
  </button>
</div>`;
            js = `// Any trigger with data-bs-toggle="offcanvas" opens the accessible drawer`;
            break;
        case 8:
            html = `<div class="w-100 d-flex flex-column align-items-center gap-3">
  <div class="xv-toast xv-toast--${sem} w-100" role="status" style="max-width: 360px; ${radiusStyle}">
    <div class="d-flex justify-content-between align-items-center">
      <strong class="small">${label}</strong>
      <span class="badge bg-${sem}-subtle text-${sem}">${sem}</span>
    </div>
    <p class="extra-small text-muted mb-0 mt-1">Accessible toast with polite live-region announcement.</p>
  </div>
  <button type="button" class="btn btn-sm btn-${sem} rounded-pill px-3" id="pgFireToastBtn">Trigger Live Toast</button>
</div>`;
            js = `import { showToast } from './components/ui-kit.js';\nshowToast('${props.label || 'Saved'}', { title: 'Notification', variant: '${sem}' });`;
            break;
        case 9:
            html = `<div class="alert alert-${sem} w-100 mb-0 d-flex align-items-center justify-content-between gap-2" role="alert" style="max-width: 400px; ${radiusStyle}">
  <div class="small">${iconHtml}<strong>${label}:</strong> Enterprise status notice.</div>
  <button type="button" class="btn-close btn-sm" data-bs-dismiss="alert" aria-label="Dismiss alert"></button>
</div>`;
            break;
        case 10:
            html = `<div class="d-flex flex-wrap gap-2 align-items-center">
  <span class="badge bg-${sem}-subtle text-${sem} rounded-pill px-3 py-2">${iconHtml}${label} Soft</span>
  <span class="badge bg-${sem} rounded-pill px-3 py-2">${label} Solid</span>
  <span class="badge border text-main rounded-pill px-3 py-2">${label} Neutral</span>
</div>`;
            break;
        case 11:
            html = `<div class="d-flex align-items-center gap-3 flex-wrap justify-content-center">
  ${renderAvatarHtml({ name: props.label || 'Sarah Chen', size: props.size === 'lg' ? 'xl' : props.size === 'sm' ? 'sm' : 'lg', status: sem === 'danger' ? 'busy' : sem === 'warning' ? 'away' : 'online' })}
  ${renderAvatarHtml({ name: 'Marcus Vance', size: props.size === 'lg' ? 'lg' : 'md', status: 'online' })}
</div>`;
            js = `import { renderAvatarHtml } from './components/ui-kit.js';\nrenderAvatarHtml({ name: '${props.label || 'Sarah Chen'}', size: '${props.size}', status: 'online' });`;
            break;
        case 12:
            html = `<button type="button" class="${getButtonClasses(props)}" style="${radiusStyle}" data-bs-toggle="tooltip" data-bs-placement="top" title="${label} tooltip hint">Hover or Focus Me</button>`;
            js = `new bootstrap.Tooltip(buttonEl);`;
            break;
        case 13:
            html = `<button type="button" class="${getButtonClasses(props)}" style="${radiusStyle}" data-bs-toggle="popover" data-bs-title="${label}" data-bs-content="Popover supports keyboard focus & Escape dismiss.">Click for Popover</button>`;
            js = `new bootstrap.Popover(buttonEl);`;
            break;
        case 14:
            html = `<div class="accordion w-100" id="pgAccordionDemo" style="max-width: 400px;">
  <div class="accordion-item">
    <h2 class="accordion-header"><button class="accordion-button" type="button" data-bs-toggle="collapse" data-bs-target="#pgAcc1" aria-expanded="true">${label} Item #1</button></h2>
    <div id="pgAcc1" class="accordion-collapse collapse show" data-bs-parent="#pgAccordionDemo"><div class="accordion-body small text-muted">WCAG accordion panel with semantic heading.</div></div>
  </div>
  <div class="accordion-item">
    <h2 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#pgAcc2" aria-expanded="false">Item #2</button></h2>
    <div id="pgAcc2" class="accordion-collapse collapse" data-bs-parent="#pgAccordionDemo"><div class="accordion-body small text-muted">Second expandable section.</div></div>
  </div>
</div>`;
            break;
        case 15:
            html = `<div class="w-100" style="max-width: 400px;">
  <ul class="nav nav-pills mb-3" role="tablist">
    <li class="nav-item" role="presentation"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#pgTabOne" type="button" role="tab">${label}</button></li>
    <li class="nav-item" role="presentation"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#pgTabTwo" type="button" role="tab">Settings</button></li>
  </ul>
  <div class="tab-content p-3 rounded-3 border bg-body small">
    <div class="tab-pane fade show active" id="pgTabOne" role="tabpanel">Primary tab panel content rendered live.</div>
    <div class="tab-pane fade" id="pgTabTwo" role="tabpanel">Secondary settings panel content.</div>
  </div>
</div>`;
            break;
        case 16:
            html = `<nav aria-label="Breadcrumb" class="w-100 d-flex justify-content-center">
  <ol class="breadcrumb mb-0 px-3 py-2 rounded-pill border bg-body">
    <li class="breadcrumb-item"><a href="index.html">Workspace</a></li>
    <li class="breadcrumb-item"><a href="ui-buttons.html">UI Kit</a></li>
    <li class="breadcrumb-item active" aria-current="page">${label}</li>
  </ol>
</nav>`;
            break;
        case 17:
            html = `<div class="w-100 d-flex flex-column align-items-center gap-2">
  <div id="pgPaginationMount" class="w-100 d-flex justify-content-center"></div>
  <small class="text-muted extra-small" id="pgPaginationStatus">Page 2 of 8 — click any page control</small>
</div>`;
            js = `import { mountPagination } from './components/ui-kit.js';\nmountPagination(containerEl, { page: 2, totalPages: 8, total: 80, startIndex: 11, endIndex: 20, variant: 'pill' }, (page) => {\n  console.log('Selected page:', page);\n});`;
            break;
        case 18:
            html = `<div class="table-responsive w-100 bg-body rounded-3 border">
  <table class="table ${props.size === 'sm' ? 'table-sm' : ''} align-middle mb-0">
    <thead><tr><th scope="col">Module</th><th scope="col">Owner</th><th scope="col">Status</th></tr></thead>
    <tbody>
      <tr><td>${label}</td><td>Sarah Chen</td><td><span class="badge bg-${sem}-subtle text-${sem} rounded-pill">Ready</span></td></tr>
      <tr><td>Telemetry Core</td><td>Marcus Vance</td><td><span class="badge bg-success-subtle text-success rounded-pill">Verified</span></td></tr>
    </tbody>
  </table>
</div>`;
            break;
        case 19:
            html = `<label class="xv-upload-zone w-100 text-center p-4 bg-body" tabindex="0" style="max-width: 380px; ${radiusStyle}">
  <i class="bi bi-cloud-arrow-up fs-3 text-${sem} d-block mb-1" aria-hidden="true"></i>
  <span class="fw-semibold small d-block">${label}</span>
  <span class="extra-small text-muted">PNG, SVG or CSV up to 10MB</span>
  <input type="file" class="d-none" id="pgUploadInput">
</label>`;
            break;
        case 20:
            html = `<div class="border rounded-3 p-3 bg-body w-100 text-center" style="max-width: 340px; ${radiusStyle}">
  <div class="bg-dark-subtle rounded-3 d-flex align-items-center justify-content-center mb-2 mx-auto" style="width: 100%; height: 110px;">
    <span class="badge bg-${sem} rounded-pill">16:9 Crop Viewport</span>
  </div>
  <span class="extra-small text-muted">${label} — zoom, rotate &amp; export canvas</span>
</div>`;
            break;
        case 21:
            html = `<div class="border rounded-3 bg-body w-100 overflow-hidden" style="max-width: 390px; ${radiusStyle}">
  <div class="p-2 border-bottom bg-body-tertiary d-flex gap-1">
    <button type="button" class="btn btn-xs btn-light border px-2 fw-bold" data-cmd="bold" aria-label="Bold">B</button>
    <button type="button" class="btn btn-xs btn-light border px-2 fst-italic" data-cmd="italic" aria-label="Italic">I</button>
  </div>
  <div class="p-3 small" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Rich text editor">${label} — edit formatted release notes inline.</div>
</div>`;
            break;
        case 22:
            html = `<div class="xv-chart-wrapper w-100 p-3 bg-body rounded-3 border" style="max-width: 400px; ${radiusStyle}">
  <div class="d-flex justify-content-between align-items-center mb-2">
    <strong class="small">${label}</strong>
    <span class="badge bg-${sem}-subtle text-${sem} rounded-pill">+18.4%</span>
  </div>
  <div class="d-flex align-items-end gap-2" style="height: 84px;" role="img" aria-label="${label} bar sparkline">
    <div class="bg-${sem} opacity-50 rounded-top flex-fill" style="height: 45%"></div>
    <div class="bg-${sem} opacity-75 rounded-top flex-fill" style="height: 70%"></div>
    <div class="bg-${sem} opacity-50 rounded-top flex-fill" style="height: 55%"></div>
    <div class="bg-${sem} rounded-top flex-fill" style="height: 92%"></div>
    <div class="bg-${sem} opacity-75 rounded-top flex-fill" style="height: 78%"></div>
  </div>
</div>`;
            break;
        case 23:
            html = `<div class="w-100 p-3 bg-body rounded-3 border" style="max-width: 360px;" aria-busy="true" aria-label="Loading preview">
  ${renderSkeletonHtml({ type: 'card', rows: props.size === 'lg' ? 4 : 3 })}
</div>`;
            js = `import { renderSkeletonHtml } from './components/ui-kit.js';\nel.innerHTML = renderSkeletonHtml({ type: 'card', rows: 3 });`;
            break;
        case 24:
            html = `<div class="w-100 bg-body rounded-3 border" style="max-width: 380px;">
  ${renderEmptyStateHtml({ title: props.label || 'No items found', description: 'Adjust your filters or create a new record.', actionLabel: 'Create Item', actionId: 'pgEmptyAction' })}
</div>`;
            js = `import { renderEmptyStateHtml } from './components/ui-kit.js';\nel.innerHTML = renderEmptyStateHtml({ title: 'No items found', actionLabel: 'Create Item' });`;
            break;
        case 25:
        default:
            html = `<div class="w-100 bg-body rounded-3 border" style="max-width: 380px;">
  ${renderErrorStateHtml({ code: 'ERR_503', title: props.label || 'Telemetry unavailable', description: 'Upstream endpoint timed out after 5000ms.', retryLabel: 'Retry Request', retryId: 'pgRetryBtn' })}
</div>`;
            js = `import { renderErrorStateHtml } from './components/ui-kit.js';\nel.innerHTML = renderErrorStateHtml({ code: 'ERR_503', retryLabel: 'Retry Request' });`;
            break;
    }

    return { html, js };
}

export function initComponentPlayground() {
    const root = document.getElementById('componentPlaygroundRoot');
    if (!root) return;

    const listEl = document.getElementById('pgComponentList');
    const searchEl = document.getElementById('pgComponentSearch');
    const catPills = document.getElementById('pgCategoryPills');
    const previewEl = document.getElementById('pgStagePreview');
    const canvasEl = document.getElementById('pgStageCanvas');
    const frameEl = document.getElementById('pgResponsiveFrame');
    const viewportBadgeEl = document.getElementById('pgViewportBadge');
    const titleEl = document.getElementById('pgActiveTitle');
    const badgeEl = document.getElementById('pgActiveBadge');
    const catEl = document.getElementById('pgActiveCategory');
    const a11yEl = document.getElementById('pgActiveA11y');
    const variantsEl = document.getElementById('pgActiveVariants');
    const statesEl = document.getElementById('pgActiveStates');
    const docLinkEl = document.getElementById('pgDocPageLink');
    const codeEl = document.getElementById('pgCodeOutput');
    const frameworkCodeEl = document.getElementById('pgFrameworkOutput');
    const schemaTableBody = document.getElementById('pgSchemaTableBody');
    const showDefaultsSwitch = document.getElementById('pgShowDefaultsSwitch');
    const a11yScoreEl = document.getElementById('pgA11yScore');
    const a11yListEl = document.getElementById('pgA11yResultsList');
    const keyboardLogEl = document.getElementById('pgKeyboardLog');
    const versionHistoryList = document.getElementById('pgVersionHistoryList');
    const snapshotDiffEl = document.getElementById('pgSnapshotDiffOutput');

    const propVariant = document.getElementById('pgPropVariant');
    const propSize = document.getElementById('pgPropSize');
    const propState = document.getElementById('pgPropState');
    const propRadius = document.getElementById('pgPropRadius');
    const propLabel = document.getElementById('pgPropLabel');
    const propIcon = document.getElementById('pgPropIcon');
    const propInteractive = document.getElementById('pgPropInteractive');

    const cssPrimary = document.getElementById('pgCssPrimary');
    const cssBg = document.getElementById('pgCssBg');
    const cssBorder = document.getElementById('pgCssBorder');
    const cssFontSize = document.getElementById('pgCssFontSize');

    let selectedId = 1;
    let activeCategory = 'all';
    let searchQuery = '';
    let activeCodeTab = 'html';
    let activeFramework = 'vanilla';
    let activeSurface = 'light';
    let responsiveWidth = '100%';
    let demoPage = 2;
    let capturedBaseline = null;

    const readProps = () => ({
        variant: propVariant?.value || 'primary',
        size: propSize?.value || 'md',
        state: propState?.value || 'default',
        radius: propRadius?.value || '10px',
        label: propLabel?.value || 'Deploy Release',
        showIcon: propIcon ? propIcon.checked : true,
        interactive: propInteractive ? propInteractive.checked : true,
    });

    const readCssVars = () => ({
        '--bs-primary': cssPrimary?.value || DEFAULT_CSS_VARS['--bs-primary'],
        '--xv-radius-md': propRadius?.value || DEFAULT_CSS_VARS['--xv-radius-md'],
        '--xv-bg-surface': cssBg?.value || DEFAULT_CSS_VARS['--xv-bg-surface'],
        '--xv-border-color': cssBorder?.value || DEFAULT_CSS_VARS['--xv-border-color'],
        '--bs-body-font-size': cssFontSize?.value || DEFAULT_CSS_VARS['--bs-body-font-size'],
    });

    const syncCssVarReadoutsAndFrame = (vars) => {
        const setVal = (id, v) => {
            const el = document.getElementById(id);
            if (el) el.textContent = v;
        };
        setVal('pgCssPrimaryVal', vars['--bs-primary']);
        setVal('pgCssBgVal', vars['--xv-bg-surface']);
        setVal('pgCssBorderVal', vars['--xv-border-color']);

        if (frameEl) {
            Object.entries(vars).forEach(([k, v]) => frameEl.style.setProperty(k, v));
            frameEl.style.fontSize = vars['--bs-body-font-size'];
            if (activeSurface === 'light') {
                frameEl.style.backgroundColor = vars['--xv-bg-surface'];
            } else {
                frameEl.style.backgroundColor = '';
            }
            frameEl.style.borderColor = vars['--xv-border-color'];
        }
    };

    const renderPropertySchema = (props) => {
        if (!schemaTableBody) return;
        const showDefaults = showDefaultsSwitch ? showDefaultsSwitch.checked : true;
        document.querySelectorAll('#pgSchemaTable .pg-col-default').forEach((el) => {
            el.classList.toggle('d-none', !showDefaults);
        });
        const liveMap = {
            variant: props.variant,
            size: props.size,
            state: props.state,
            borderRadius: props.radius,
            label: props.label,
            showIcon: String(props.showIcon),
            interactive: String(props.interactive),
        };
        schemaTableBody.innerHTML = COMPONENT_PROPERTY_SCHEMA.map((row) => `
            <tr>
                <td class="font-monospace fw-semibold text-main">${escapeHtml(row.name)}</td>
                <td><span class="badge bg-secondary-subtle text-main">${escapeHtml(row.type)}</span></td>
                <td class="font-monospace text-muted ${showDefaults ? '' : 'd-none'}">${escapeHtml(row.defaultValue)}</td>
                <td class="font-monospace text-primary fw-semibold">${escapeHtml(liveMap[row.name] || '-')}</td>
                <td class="text-muted">${escapeHtml(row.description)}</td>
            </tr>
        `).join('');
    };

    const runA11yAudit = () => {
        const audit = auditStageAccessibility(previewEl, canvasEl);
        if (a11yScoreEl) {
            a11yScoreEl.textContent = audit.score;
            a11yScoreEl.className = `badge rounded-pill extra-small ${audit.passed === audit.total ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'}`;
        }
        if (a11yListEl) {
            a11yListEl.innerHTML = audit.checks.map((chk) => `
                <li class="list-group-item d-flex align-items-start justify-content-between gap-2 px-3 py-2 bg-transparent">
                    <div>
                        <div class="extra-small fw-semibold text-main">${escapeHtml(chk.rule)}</div>
                        <div class="extra-small text-muted">${escapeHtml(chk.detail)}</div>
                    </div>
                    <span class="badge ${chk.status === 'pass' ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'} rounded-pill text-uppercase">${escapeHtml(chk.status)}</span>
                </li>
            `).join('');
        }
    };

    const renderVersionHistory = (specId) => {
        if (!versionHistoryList) return;
        const items = getComponentVersionHistory(specId);
        versionHistoryList.innerHTML = items.map((item) => `
            <li class="list-group-item px-3 py-2 bg-transparent">
                <div class="d-flex justify-content-between align-items-center mb-1">
                    <span class="badge bg-primary-subtle text-primary rounded-pill extra-small font-monospace">${escapeHtml(item.version)}</span>
                    <span class="extra-small text-muted font-monospace">${escapeHtml(item.date)}</span>
                </div>
                <p class="extra-small text-main mb-0">${escapeHtml(item.notes)}</p>
            </li>
        `).join('');
    };

    const logKeyboardEvent = (eventName, el) => {
        if (!keyboardLogEl) return;
        const tag = el ? el.tagName.toLowerCase() : 'stage';
        const role = el?.getAttribute?.('role') || tag;
        const expanded = el?.getAttribute?.('aria-expanded');
        const detail = `[${new Date().toISOString().slice(11, 19)}] ${eventName} -> <${tag}> role="${role}"${expanded !== null && expanded !== undefined ? ` aria-expanded="${expanded}"` : ''}`;
        const prevLines = (keyboardLogEl.textContent || '')
            .split('\n')
            .filter((line) => line && !line.startsWith('Waiting for keyboard'));
        keyboardLogEl.textContent = [detail, ...prevLines].slice(0, 6).join('\n');
    };

    const renderList = () => {
        if (!listEl) return;
        const q = searchQuery.trim().toLowerCase();
        const filtered = XIVIG_COMPONENT_SPECS.filter((item) => {
            const catOk = activeCategory === 'all' || item.category === activeCategory;
            const searchOk = !q || item.name.toLowerCase().includes(q) || item.variants.toLowerCase().includes(q);
            return catOk && searchOk;
        });

        if (filtered.length === 0) {
            listEl.innerHTML = '<div class="text-center py-4 small text-muted">No components match filter.</div>';
            return;
        }

        listEl.innerHTML = filtered
            .map((spec) => {
                const isActive = spec.id === selectedId;
                return `
                <button type="button" class="list-group-item list-group-item-action border-0 rounded-3 mb-1 px-3 py-2 d-flex align-items-center justify-content-between ${isActive ? 'active fw-semibold' : ''}" data-pg-id="${spec.id}" role="option" aria-selected="${isActive}">
                    <span class="small text-truncate">${String(spec.id).padStart(2, '0')}. ${escapeHtml(spec.name)}</span>
                    <i class="bi bi-chevron-right extra-small opacity-50" aria-hidden="true"></i>
                </button>`;
            })
            .join('');
    };

    const renderStage = () => {
        const spec = XIVIG_COMPONENT_SPECS.find((s) => s.id === selectedId) || XIVIG_COMPONENT_SPECS[0];
        const props = readProps();
        const cssVars = readCssVars();
        const { html, js } = buildComponentArtifacts(spec.id, props);
        const cssCode = buildCssExportSnippet(spec, props, cssVars);

        if (badgeEl) badgeEl.textContent = `#${String(spec.id).padStart(2, '0')}`;
        if (titleEl) titleEl.textContent = spec.name;
        if (catEl) catEl.textContent = spec.category;
        if (a11yEl) a11yEl.textContent = spec.accessibility;
        if (variantsEl) variantsEl.textContent = spec.variants;
        if (statesEl) statesEl.textContent = spec.states;
        if (docLinkEl) docLinkEl.href = spec.page;

        syncCssVarReadoutsAndFrame(cssVars);

        if (previewEl) {
            previewEl.innerHTML = html;

            if (spec.id === 3) {
                const mount = document.getElementById('pgMultiSelectMount');
                if (mount) {
                    initMultiSelect(mount, {
                        placeholder: 'Choose roles...',
                        options: [
                            { value: 'admin', label: 'Admin' },
                            { value: 'architect', label: 'Architect' },
                            { value: 'reviewer', label: 'Reviewer' },
                            { value: 'viewer', label: 'Viewer' },
                        ],
                        selected: ['admin', 'architect'],
                    });
                }
            } else if (spec.id === 8) {
                document.getElementById('pgFireToastBtn')?.addEventListener('click', () => {
                    showToast(`${props.label || 'Action'} triggered cleanly from Component Playground.`, {
                        title: 'Playground Toast',
                        variant: getSemanticVariant(props.variant),
                    });
                });
            } else if (spec.id === 12) {
                previewEl.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((el) => new bootstrap.Tooltip(el));
            } else if (spec.id === 13) {
                previewEl.querySelectorAll('[data-bs-toggle="popover"]').forEach((el) => new bootstrap.Popover(el));
            } else if (spec.id === 17) {
                const mount = document.getElementById('pgPaginationMount');
                const statusEl = document.getElementById('pgPaginationStatus');
                if (mount) {
                    const renderDemoPager = (page) => {
                        demoPage = page;
                        if (statusEl) statusEl.textContent = `Page ${demoPage} of 8 — click any page control`;
                        mountPagination(
                            mount,
                            { page: demoPage, totalPages: 8, total: 80, startIndex: (demoPage - 1) * 10 + 1, endIndex: demoPage * 10, variant: 'pill' },
                            renderDemoPager
                        );
                    };
                    renderDemoPager(demoPage);
                }
            } else if (spec.id === 21) {
                previewEl.querySelectorAll('[data-cmd]').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        try { document.execCommand(btn.getAttribute('data-cmd')); } catch {}
                    });
                });
            } else if (spec.id === 24 || spec.id === 25) {
                document.getElementById('pgEmptyAction')?.addEventListener('click', () => {
                    showToast('Empty state action triggered.', { variant: 'info' });
                });
                document.getElementById('pgRetryBtn')?.addEventListener('click', () => {
                    showToast('Retrying telemetry endpoint...', { variant: 'warning' });
                });
            }
        }

        if (codeEl) {
            codeEl.textContent = activeCodeTab === 'js' ? js : activeCodeTab === 'css' ? cssCode : html;
        }
        if (frameworkCodeEl) {
            frameworkCodeEl.textContent = buildFrameworkExample(spec, props, activeFramework);
        }

        renderPropertySchema(props);
        renderVersionHistory(spec.id);
        runA11yAudit();
    };

    const resetProps = () => {
        if (propVariant) propVariant.value = DEFAULT_PROPS.variant;
        if (propSize) propSize.value = DEFAULT_PROPS.size;
        if (propState) propState.value = DEFAULT_PROPS.state;
        if (propRadius) propRadius.value = DEFAULT_PROPS.radius;
        if (propLabel) propLabel.value = DEFAULT_PROPS.label;
        if (propIcon) propIcon.checked = DEFAULT_PROPS.showIcon;
        if (propInteractive) propInteractive.checked = DEFAULT_PROPS.interactive;
    };

    const resetCssVars = () => {
        if (cssPrimary) cssPrimary.value = DEFAULT_CSS_VARS['--bs-primary'];
        if (cssBg) cssBg.value = DEFAULT_CSS_VARS['--xv-bg-surface'];
        if (cssBorder) cssBorder.value = DEFAULT_CSS_VARS['--xv-border-color'];
        if (cssFontSize) cssFontSize.value = DEFAULT_CSS_VARS['--bs-body-font-size'];
    };

    const applyViewportWidth = (widthVal) => {
        responsiveWidth = widthVal || '100%';
        if (viewportBadgeEl) viewportBadgeEl.textContent = responsiveWidth;
        document.querySelectorAll('[data-pg-width]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-pg-width') === responsiveWidth));
        if (frameEl) {
            frameEl.style.width = responsiveWidth;
            frameEl.style.minWidth = responsiveWidth === '100%' ? '0' : responsiveWidth;
        }
    };

    listEl?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-pg-id]');
        if (!btn) return;
        selectedId = Number(btn.getAttribute('data-pg-id')) || 1;
        renderList();
        renderStage();
        announce(`Selected ${titleEl?.textContent || 'component'}`);
    });

    searchEl?.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderList();
    });

    catPills?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-pg-cat]');
        if (!btn) return;
        activeCategory = btn.getAttribute('data-pg-cat') || 'all';
        catPills.querySelectorAll('[data-pg-cat]').forEach((b) => {
            const on = b === btn;
            b.classList.toggle('btn-primary', on);
            b.classList.toggle('btn-light', !on);
            b.classList.toggle('active', on);
        });
        renderList();
    });

    document.querySelectorAll('[data-pg-surface]').forEach((btn) => {
        btn.addEventListener('click', () => {
            activeSurface = btn.getAttribute('data-pg-surface') || 'light';
            document.querySelectorAll('[data-pg-surface]').forEach((b) => b.classList.toggle('active', b === btn));
            if (canvasEl) {
                canvasEl.style.background = activeSurface === 'dark' ? '#0F172A' : 'var(--bs-tertiary-bg)';
                canvasEl.setAttribute('data-bs-theme', activeSurface === 'dark' ? 'dark' : 'light');
            }
            renderStage();
        });
    });

    document.querySelectorAll('[data-pg-width]').forEach((btn) => {
        btn.addEventListener('click', () => {
            applyViewportWidth(btn.getAttribute('data-pg-width'));
        });
    });

    document.querySelectorAll('[data-pg-code-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
            activeCodeTab = btn.getAttribute('data-pg-code-tab') || 'html';
            document.querySelectorAll('[data-pg-code-tab]').forEach((b) => {
                const on = b === btn;
                b.classList.toggle('btn-primary', on);
                b.classList.toggle('btn-outline-secondary', !on);
                b.classList.toggle('active', on);
            });
            renderStage();
        });
    });

    document.querySelectorAll('[data-pg-framework]').forEach((btn) => {
        btn.addEventListener('click', () => {
            activeFramework = btn.getAttribute('data-pg-framework') || 'vanilla';
            document.querySelectorAll('[data-pg-framework]').forEach((b) => {
                const on = b === btn;
                b.classList.toggle('btn-primary', on);
                b.classList.toggle('btn-outline-secondary', !on);
                b.classList.toggle('active', on);
            });
            renderStage();
        });
    });

    showDefaultsSwitch?.addEventListener('change', () => renderPropertySchema(readProps()));

    [propVariant, propSize, propState, propRadius, propLabel, propIcon, propInteractive].forEach((ctrl) => {
        ctrl?.addEventListener('input', renderStage);
        ctrl?.addEventListener('change', renderStage);
    });

    [cssPrimary, cssBg, cssBorder, cssFontSize].forEach((ctrl) => {
        ctrl?.addEventListener('input', renderStage);
        ctrl?.addEventListener('change', renderStage);
    });

    previewEl?.addEventListener('keydown', (e) => {
        logKeyboardEvent(`keydown(${e.key})`, e.target);
    });

    document.querySelectorAll('[data-pg-key-sim]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const action = btn.getAttribute('data-pg-key-sim');
            const focusables = [...(previewEl?.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"], [contenteditable="true"]') || [])];
            if (!focusables.length) {
                logKeyboardEvent(`sim(${action}:no-focusables)`, previewEl);
                return;
            }
            const activeIdx = focusables.indexOf(document.activeElement);
            if (action === 'FocusFirst') {
                focusables[0].focus();
                logKeyboardEvent('focus()', focusables[0]);
            } else if (action === 'Tab') {
                const next = focusables[(activeIdx + 1) % focusables.length];
                next.focus();
                logKeyboardEvent('Tab -> focus()', next);
            } else if (action === 'Enter' || action === 'Space') {
                const target = activeIdx >= 0 ? focusables[activeIdx] : focusables[0];
                target.focus();
                target.dispatchEvent(new KeyboardEvent('keydown', { key: action === 'Space' ? ' ' : 'Enter', bubbles: true }));
                target.click();
                logKeyboardEvent(`${action} -> click()`, target);
            } else if (action === 'Escape') {
                const target = activeIdx >= 0 ? focusables[activeIdx] : focusables[0];
                target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
                logKeyboardEvent('Escape', target);
            }
        });
    });

    document.getElementById('pgA11yRunBtn')?.addEventListener('click', () => {
        runA11yAudit();
        showToast('Accessibility DOM audit refreshed.', { variant: 'info' });
    });

    document.getElementById('pgCaptureBaselineBtn')?.addEventListener('click', () => {
        const spec = XIVIG_COMPONENT_SPECS.find((s) => s.id === selectedId) || XIVIG_COMPONENT_SPECS[0];
        capturedBaseline = buildSnapshotFingerprint(spec, previewEl, responsiveWidth, activeSurface);
        if (snapshotDiffEl) {
            snapshotDiffEl.textContent = `BASELINE [${capturedBaseline.name} @ ${capturedBaseline.viewport} ${capturedBaseline.surface}] width=${capturedBaseline.width}px height=${capturedBaseline.height}px nodes=${capturedBaseline.nodeCount} html=${capturedBaseline.htmlLen}B (${capturedBaseline.timestamp})`;
        }
        showToast('Visual baseline snapshot captured.', { variant: 'success' });
    });

    document.getElementById('pgCompareBaselineBtn')?.addEventListener('click', () => {
        if (!snapshotDiffEl) return;
        const spec = XIVIG_COMPONENT_SPECS.find((s) => s.id === selectedId) || XIVIG_COMPONENT_SPECS[0];
        const current = buildSnapshotFingerprint(spec, previewEl, responsiveWidth, activeSurface);
        if (!capturedBaseline) {
            snapshotDiffEl.textContent = 'No baseline captured yet. Click "Capture Baseline" first.';
            return;
        }
        const diffs = [];
        if (capturedBaseline.specId !== current.specId) diffs.push(`component: #${capturedBaseline.specId} -> #${current.specId}`);
        if (capturedBaseline.surface !== current.surface) diffs.push(`surface: ${capturedBaseline.surface} -> ${current.surface}`);
        if (capturedBaseline.viewport !== current.viewport) diffs.push(`viewport: ${capturedBaseline.viewport} -> ${current.viewport}`);
        if (capturedBaseline.width !== current.width) diffs.push(`width: ${capturedBaseline.width}px -> ${current.width}px`);
        if (capturedBaseline.height !== current.height) diffs.push(`height: ${capturedBaseline.height}px -> ${current.height}px`);
        if (capturedBaseline.htmlLen !== current.htmlLen) diffs.push(`markup: ${capturedBaseline.htmlLen}B -> ${current.htmlLen}B`);
        snapshotDiffEl.textContent = diffs.length
            ? `DELTA DETECTED:\n- ${diffs.join('\n- ')}`
            : `MATCH (0 delta) vs baseline captured at ${capturedBaseline.timestamp} (${current.width}x${current.height}px, ${current.nodeCount} nodes)`;
    });

    document.getElementById('pgResetPropsBtn')?.addEventListener('click', () => {
        resetProps();
        renderStage();
        showToast('Component properties reset to defaults.', { variant: 'info' });
    });

    document.getElementById('pgResetCssVarsBtn')?.addEventListener('click', () => {
        resetCssVars();
        renderStage();
        showToast('CSS custom property overrides reset.', { variant: 'info' });
    });

    document.getElementById('pgResetAllBtn')?.addEventListener('click', () => {
        resetProps();
        resetCssVars();
        applyViewportWidth('100%');
        activeSurface = 'light';
        document.querySelectorAll('[data-pg-surface]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-pg-surface') === 'light'));
        if (canvasEl) {
            canvasEl.style.background = 'var(--bs-tertiary-bg)';
            canvasEl.setAttribute('data-bs-theme', 'light');
        }
        renderStage();
        showToast('All playground properties, tokens, and viewport reset to defaults.', { variant: 'info' });
    });

    document.getElementById('pgRandomComponentBtn')?.addEventListener('click', () => {
        const randomIdx = Math.floor(Math.random() * XIVIG_COMPONENT_SPECS.length);
        selectedId = XIVIG_COMPONENT_SPECS[randomIdx].id;
        renderList();
        renderStage();
    });

    const copyText = async (text, label) => {
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
            showToast(`${label} copied to clipboard.`, { title: 'Copied', variant: 'success' });
        } catch {
            showToast('Clipboard blocked — select code manually.', { variant: 'warning' });
        }
    };

    document.getElementById('pgCopyCodeBtn')?.addEventListener('click', () => {
        copyText(codeEl?.textContent || '', `${activeCodeTab.toUpperCase()} snippet`);
    });

    document.getElementById('pgCopyFrameworkBtn')?.addEventListener('click', () => {
        copyText(frameworkCodeEl?.textContent || '', `${activeFramework} example`);
    });

    renderList();
    renderStage();
}

export default initComponentPlayground;
