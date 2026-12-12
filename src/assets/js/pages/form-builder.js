import { escapeHtml } from '../core/security.js';
import { announce, syncFormErrors } from '../core/accessibility.js';
import { showToast } from '../components/ui-kit.js';

const DEFAULT_FIELDS = [
    { id: 'f1', type: 'text', name: 'fullName', label: 'Full Name', placeholder: 'e.g. Sarah Chen', width: 'col-md-6', required: true },
    { id: 'f2', type: 'email', name: 'workEmail', label: 'Work Email', placeholder: 'sarah@xivig.dev', width: 'col-md-6', required: true },
    { id: 'f3', type: 'select', name: 'department', label: 'Department', placeholder: 'Product Engineering, Security, Design', width: 'col-md-6', required: true },
    { id: 'f4', type: 'date', name: 'startDate', label: 'Target Start Date', placeholder: '', width: 'col-md-6', required: false },
];

function createFieldTemplate(type, seq) {
    const map = {
        text: { label: 'Project Name', name: `fieldText${seq}`, placeholder: 'Enter text...', width: 'col-md-6' },
        email: { label: 'Contact Email', name: `fieldEmail${seq}`, placeholder: 'name@company.com', width: 'col-md-6' },
        select: { label: 'Category', name: `fieldSelect${seq}`, placeholder: 'Option A, Option B, Option C', width: 'col-md-6' },
        date: { label: 'Schedule Date', name: `fieldDate${seq}`, placeholder: '', width: 'col-md-6' },
        textarea: { label: 'Additional Notes', name: `fieldNotes${seq}`, placeholder: 'Describe scope and requirements...', width: 'col-12' },
        checkbox: { label: 'Accept workspace audit terms', name: `fieldConsent${seq}`, placeholder: 'I confirm accuracy', width: 'col-12' },
    };
    const base = map[type] || map.text;
    return { id: `f_${Date.now()}_${seq}`, type, required: false, ...base };
}

function buildFieldMarkup(field) {
    const idAttr = `fb_${escapeHtml(field.name)}`;
    const reqAttr = field.required ? ' required' : '';
    const reqStar = field.required ? ' <span class="text-danger">*</span>' : '';

    if (field.type === 'select') {
        const opts = (field.placeholder || 'Option 1, Option 2').split(',').map((s) => s.trim()).filter(Boolean);
        return `  <div class="${escapeHtml(field.width)}">
    <label class="form-label small fw-semibold" for="${idAttr}">${escapeHtml(field.label)}${reqStar}</label>
    <select class="form-select" id="${idAttr}" name="${escapeHtml(field.name)}"${reqAttr}>
      <option value="">Choose...</option>
${opts.map((o) => `      <option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join('\n')}
    </select>
  </div>`;
    }

    if (field.type === 'textarea') {
        return `  <div class="${escapeHtml(field.width)}">
    <label class="form-label small fw-semibold" for="${idAttr}">${escapeHtml(field.label)}${reqStar}</label>
    <textarea class="form-control" id="${idAttr}" name="${escapeHtml(field.name)}" rows="3" placeholder="${escapeHtml(field.placeholder)}"${reqAttr}></textarea>
  </div>`;
    }

    if (field.type === 'checkbox') {
        return `  <div class="${escapeHtml(field.width)}">
    <div class="form-check pt-1">
      <input class="form-check-input" type="checkbox" id="${idAttr}" name="${escapeHtml(field.name)}"${reqAttr}>
      <label class="form-check-label small fw-semibold" for="${idAttr}">${escapeHtml(field.label)}${reqStar}</label>
    </div>
  </div>`;
    }

    return `  <div class="${escapeHtml(field.width)}">
    <label class="form-label small fw-semibold" for="${idAttr}">${escapeHtml(field.label)}${reqStar}</label>
    <input type="${escapeHtml(field.type)}" class="form-control" id="${idAttr}" name="${escapeHtml(field.name)}" placeholder="${escapeHtml(field.placeholder)}"${reqAttr}>
  </div>`;
}

export function initFormBuilder() {
    const root = document.getElementById('formBuilderRoot');
    if (!root) return;

    let fields = DEFAULT_FIELDS.map((f) => ({ ...f }));
    let selectedId = fields[0]?.id || '';
    let seqCounter = 1;
    let outputTab = 'html';

    const orderBar = document.getElementById('fbFieldOrderBar');
    const previewFields = document.getElementById('fbPreviewFields');
    const previewForm = document.getElementById('fbPreviewForm');
    const countBadge = document.getElementById('fbFieldCount');
    const codeOutput = document.getElementById('fbCodeOutput');

    const editLabel = document.getElementById('fbEditLabel');
    const editName = document.getElementById('fbEditName');
    const editWidth = document.getElementById('fbEditWidth');
    const editPlaceholder = document.getElementById('fbEditPlaceholder');
    const editRequired = document.getElementById('fbEditRequired');

    const syncInspector = () => {
        const active = fields.find((f) => f.id === selectedId) || fields[0];
        if (!active) return;
        selectedId = active.id;
        if (editLabel) editLabel.value = active.label;
        if (editName) editName.value = active.name;
        if (editWidth) editWidth.value = active.width;
        if (editPlaceholder) editPlaceholder.value = active.placeholder;
        if (editRequired) editRequired.checked = Boolean(active.required);
    };

    const render = () => {
        if (countBadge) countBadge.textContent = `${fields.length} Field${fields.length === 1 ? '' : 's'}`;

        if (orderBar) {
            orderBar.innerHTML = fields
                .map((f, idx) => {
                    const active = f.id === selectedId;
                    return `
                    <div class="btn-group btn-group-sm" role="group" aria-label="${escapeHtml(f.label)} controls">
                        <button type="button" class="btn ${active ? 'btn-primary' : 'btn-outline-secondary'}" data-fb-select="${escapeHtml(f.id)}">${idx + 1}. ${escapeHtml(f.label)}</button>
                        <button type="button" class="btn btn-outline-secondary" data-fb-move="${escapeHtml(f.id)}:-1" title="Move Left" aria-label="Move ${escapeHtml(f.label)} up"><i class="bi bi-arrow-left" aria-hidden="true"></i></button>
                        <button type="button" class="btn btn-outline-secondary" data-fb-move="${escapeHtml(f.id)}:1" title="Move Right" aria-label="Move ${escapeHtml(f.label)} down"><i class="bi bi-arrow-right" aria-hidden="true"></i></button>
                        <button type="button" class="btn btn-outline-danger" data-fb-del="${escapeHtml(f.id)}" title="Remove" aria-label="Remove ${escapeHtml(f.label)}"><i class="bi bi-x" aria-hidden="true"></i></button>
                    </div>`;
                })
                .join('');
        }

        const fieldsMarkup = fields.map(buildFieldMarkup).join('\n');
        if (previewFields) {
            previewFields.innerHTML = fieldsMarkup || '<div class="col-12 text-center py-4 text-muted small">Add a control from the left palette.</div>';
        }

        const fullHtml = `<form class="row g-3 needs-validation" novalidate>\n${fieldsMarkup}\n  <div class="col-12 d-flex justify-content-end">\n    <button type="submit" class="btn btn-primary rounded-pill px-4">Submit</button>\n  </div>\n</form>`;
        if (codeOutput) {
            codeOutput.textContent = outputTab === 'json' ? JSON.stringify(fields, null, 2) : fullHtml;
        }
    };

    document.getElementById('fbPaletteButtons')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-fb-add]');
        if (!btn) return;
        const type = btn.getAttribute('data-fb-add');
        const next = createFieldTemplate(type, seqCounter++);
        fields.push(next);
        selectedId = next.id;
        syncInspector();
        render();
        announce(`Added ${next.label}`);
    });

    orderBar?.addEventListener('click', (e) => {
        const selBtn = e.target.closest('[data-fb-select]');
        if (selBtn) {
            selectedId = selBtn.getAttribute('data-fb-select');
            syncInspector();
            render();
            return;
        }

        const moveBtn = e.target.closest('[data-fb-move]');
        if (moveBtn) {
            const [id, dirStr] = moveBtn.getAttribute('data-fb-move').split(':');
            const dir = Number(dirStr);
            const idx = fields.findIndex((f) => f.id === id);
            const target = idx + dir;
            if (idx >= 0 && target >= 0 && target < fields.length) {
                const [item] = fields.splice(idx, 1);
                fields.splice(target, 0, item);
                render();
            }
            return;
        }

        const delBtn = e.target.closest('[data-fb-del]');
        if (delBtn) {
            const id = delBtn.getAttribute('data-fb-del');
            fields = fields.filter((f) => f.id !== id);
            if (selectedId === id) selectedId = fields[0]?.id || '';
            syncInspector();
            render();
        }
    });

    const applyEdit = () => {
        const active = fields.find((f) => f.id === selectedId);
        if (!active) return;
        if (editLabel) active.label = editLabel.value || 'Untitled Field';
        if (editName) active.name = (editName.value || 'field').replace(/[^a-zA-Z0-9_-]/g, '');
        if (editWidth) active.width = editWidth.value || 'col-12';
        if (editPlaceholder) active.placeholder = editPlaceholder.value || '';
        if (editRequired) active.required = editRequired.checked;
        render();
    };

    [editLabel, editName, editWidth, editPlaceholder, editRequired].forEach((el) => {
        el?.addEventListener('input', applyEdit);
        el?.addEventListener('change', applyEdit);
    });

    previewForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const controls = previewForm.querySelectorAll('.form-control, .form-select, .form-check-input, textarea');
        controls.forEach((ctrl) => {
            const valid = ctrl.checkValidity();
            ctrl.classList.toggle('is-invalid', !valid);
            ctrl.classList.toggle('is-valid', valid && Boolean(ctrl.value));
            let fb = ctrl.parentElement?.querySelector('.invalid-feedback');
            if (!valid && !fb && ctrl.parentElement) {
                fb = document.createElement('div');
                fb.className = 'invalid-feedback';
                fb.textContent = ctrl.validationMessage || 'This field is required.';
                ctrl.parentElement.appendChild(fb);
            }
        });
        syncFormErrors(previewForm);
        if (previewForm.checkValidity()) {
            showToast('Form validated cleanly with all required constraints satisfied.', { title: 'Valid Schema', variant: 'success' });
        } else {
            showToast('Please complete required fields highlighted in red.', { title: 'Validation Feedback', variant: 'danger' });
        }
    });

    document.querySelectorAll('[data-fb-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
            outputTab = btn.getAttribute('data-fb-tab') || 'html';
            document.querySelectorAll('[data-fb-tab]').forEach((b) => {
                const on = b === btn;
                b.classList.toggle('btn-primary', on);
                b.classList.toggle('btn-outline-secondary', !on);
                b.classList.toggle('active', on);
            });
            render();
        });
    });

    document.getElementById('fbResetBtn')?.addEventListener('click', () => {
        fields = DEFAULT_FIELDS.map((f) => ({ ...f }));
        selectedId = fields[0].id;
        syncInspector();
        render();
    });

    document.getElementById('fbCopyOutputBtn')?.addEventListener('click', async () => {
        const text = codeOutput?.textContent || '';
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
            showToast('Generated form output copied.', { variant: 'success' });
        } catch {
            showToast('Clipboard blocked.', { variant: 'warning' });
        }
    });

    syncInspector();
    render();
}

export default initFormBuilder;
