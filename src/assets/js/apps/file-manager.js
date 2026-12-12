/**
 * XIVIG Elite File Manager Studio
 * Unified 3-zone workspace: storage rail + drag-drop upload, grid/list canvas, and inspector preview.
 */
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset } from '../core/cms-assets.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import {
    loadAppsState,
    createFileFolder,
    uploadFileAsset,
    renameFileAsset,
    moveFileAsset,
    deleteFileAsset,
} from '../core/apps-store.js';

const TYPE_META = {
    image: { icon: 'bi-file-earmark-image', accent: 'info', label: 'IMAGE' },
    code: { icon: 'bi-file-earmark-code', accent: 'warning', label: 'CODE' },
    document: { icon: 'bi-file-earmark-text', accent: 'primary', label: 'DOC' },
};

function formatSize(kb) {
    const num = Number(kb || 0);
    if (num >= 1024) return `${(num / 1024).toFixed(2)} MB`;
    return `${num.toLocaleString('en-US')} KB`;
}

export const initFileManager = () => {
    const root = document.getElementById('fileManagerRoot');
    if (!root) return;

    let activeFolder = 'All Files';
    let typeFilter = 'all';
    let sortBy = 'newest';
    let viewMode = 'grid';
    let searchQuery = '';
    let previewFileId = '';

    const handleFileUpload = async (file) => {
        if (!file) return;
        const targetFolder = activeFolder === 'All Files' ? 'Home' : activeFolder;
        const isImg = String(file.type || '').startsWith('image/');
        const isText = String(file.type || '').startsWith('text/') || /\.(json|md|txt|csv|yml|yaml|scss|js|html)$/i.test(file.name);
        let url = '';
        let content = `Binary asset metadata (${file.type || 'application/octet-stream'})`;
        if (isImg) {
            url = await new Promise((res) => {
                const fr = new FileReader();
                fr.onload = () => res(String(fr.result || ''));
                fr.readAsDataURL(file);
            });
        } else if (isText) {
            content = await file.text();
        }
        const added = uploadFileAsset({
            name: file.name,
            folder: targetFolder,
            type: isImg ? 'image' : (isText ? 'code' : 'document'),
            sizeKb: Math.max(1, Math.round(file.size / 1024)),
            content: content.slice(0, 2000),
            url,
        });
        previewFileId = added.id;
        NotificationService.toast(`Uploaded "${added.name}" to ${added.folder}.`, 'success');
    };

    const render = () => {
        const state = loadAppsState();
        const files = state.files || [];
        const folders = state.folders || [];
        const totalKb = files.reduce((s, f) => s + Number(f.sizeKb || 0), 0);
        const quotaKb = 51200; // 50 MB workspace quota
        const quotaPct = Math.min(100, Math.max(2, Math.round((totalKb / quotaKb) * 100)));
        const imageCount = files.filter((f) => f.type === 'image').length;

        const q = searchQuery.trim().toLowerCase();
        const filtered = files
            .filter((f) => {
                if (activeFolder !== 'All Files' && f.folder !== activeFolder) return false;
                if (typeFilter !== 'all' && f.type !== typeFilter) return false;
                if (q && !`${f.name} ${f.folder} ${f.type}`.toLowerCase().includes(q)) return false;
                return true;
            })
            .sort((a, b) => {
                if (sortBy === 'name') return String(a.name).localeCompare(String(b.name));
                if (sortBy === 'size') return Number(b.sizeKb || 0) - Number(a.sizeKb || 0);
                return String(b.modifiedAt || '').localeCompare(String(a.modifiedAt || ''));
            });

        const previewFile = filtered.find((f) => f.id === previewFileId) || files.find((f) => f.id === previewFileId) || filtered[0] || null;
        if (previewFile) previewFileId = previewFile.id;

        root.innerHTML = `
            <!-- 4 KPI Storage Strip -->
            <div class="row g-4 mb-4">
                <div class="col-6 col-xl-3">
                    <div class="stat-card card-box">
                        <div class="stat-card__header">
                            <span class="stat-card__tag">STORED ASSETS</span>
                            <div class="stat-card__icon stat-card__icon--primary"><i class="bi bi-folder2-open"></i></div>
                        </div>
                        <div class="stat-card__body">
                            <div class="stat-card__info">
                                <h3 class="stat-card__value" id="fmTotalCount">${files.length}</h3>
                                <div class="stat-card__label">Indexed workspace files</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="stat-card card-box">
                        <div class="stat-card__header">
                            <span class="stat-card__tag">VOLUME USED</span>
                            <div class="stat-card__icon stat-card__icon--emerald"><i class="bi bi-hdd-stack"></i></div>
                        </div>
                        <div class="stat-card__body">
                            <div class="stat-card__info">
                                <h3 class="stat-card__value">${formatSize(totalKb)}</h3>
                                <div class="stat-card__label">${quotaPct}% of 50 MB quota</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="stat-card card-box">
                        <div class="stat-card__header">
                            <span class="stat-card__tag">VISUAL MEDIA</span>
                            <div class="stat-card__icon stat-card__icon--cyan"><i class="bi bi-images"></i></div>
                        </div>
                        <div class="stat-card__body">
                            <div class="stat-card__info">
                                <h3 class="stat-card__value">${imageCount}</h3>
                                <div class="stat-card__label">Optimized web assets</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="stat-card card-box">
                        <div class="stat-card__header">
                            <span class="stat-card__tag">DIRECTORIES</span>
                            <div class="stat-card__icon stat-card__icon--warning"><i class="bi bi-diagram-3"></i></div>
                        </div>
                        <div class="stat-card__body">
                            <div class="stat-card__info">
                                <h3 class="stat-card__value">${folders.length}</h3>
                                <div class="stat-card__label">Organized team vaults</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Unified 3-Zone Elite Workspace -->
            <div class="file-manager__wrapper card-box p-0">
                <div class="row g-0">
                    <!-- Left Rail: Upload, Smart Filters & Folders -->
                    <div class="col-lg-3 file-sidebar">
                        <label class="btn btn-primary btn-sm rounded-pill w-100 cursor-pointer mb-0 d-flex align-items-center justify-content-center gap-2 py-2 fw-semibold">
                            <i class="bi bi-cloud-arrow-up"></i>
                            <span>Upload Asset</span>
                            <input type="file" id="fmUploadInput" class="d-none">
                        </label>

                        <div class="file-dropzone" id="fmDropZone" role="button" tabindex="0" aria-label="Drag and drop files here or click to upload">
                            <i class="bi bi-cloud-plus fs-5 text-primary d-block mb-1"></i>
                            <div class="extra-small fw-semibold text-main">Drop files here</div>
                            <div class="text-muted" style="font-size: 0.7rem;">Images, JSON, Markdown &amp; PDF</div>
                        </div>

                        <div>
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <span class="file-nav__section-title">Directories</span>
                                <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-2.5 py-0 extra-small fw-bold" id="fmAddFolderBtn" style="min-height: 24px;">+ Folder</button>
                            </div>
                            <div class="d-flex flex-column gap-1">
                                <button type="button" class="file-nav__link ${activeFolder === 'All Files' ? 'is-active' : ''}" data-fm-folder="All Files">
                                    <span class="file-nav__label"><i class="bi bi-grid"></i><span>All Files</span></span>
                                    <span class="file-nav__count">${files.length}</span>
                                </button>
                                ${folders.map((fld) => `
                                    <button type="button" class="file-nav__link ${activeFolder === fld ? 'is-active' : ''}" data-fm-folder="${escapeHtml(fld)}">
                                        <span class="file-nav__label"><i class="bi bi-folder2"></i><span>${escapeHtml(fld)}</span></span>
                                        <span class="file-nav__count">${files.filter((x) => x.folder === fld).length}</span>
                                    </button>
                                `).join('')}
                            </div>
                        </div>

                        <div class="file-storage-card">
                            <div class="d-flex justify-content-between align-items-center mb-1.5">
                                <span class="extra-small fw-bold text-main">Cloud Vault Storage</span>
                                <span class="extra-small fw-bold text-primary">${quotaPct}%</span>
                            </div>
                            <div class="progress rounded-pill mb-2" style="height: 6px;">
                                <div class="progress-bar bg-primary rounded-pill" style="width: ${quotaPct}%;"></div>
                            </div>
                            <div class="text-muted" style="font-size: 0.72rem;">${formatSize(totalKb)} of 50.00 MB used</div>
                        </div>
                    </div>

                    <!-- Center Canvas: Toolbar + Grid/List Assets -->
                    <div class="col-lg-9 col-xl-5 d-flex flex-column">
                        <div class="file-toolbar">
                            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                                <div class="input-group input-group-sm flex-grow-1" style="min-width: 180px;">
                                    <span class="input-group-text"><i class="bi bi-search"></i></span>
                                    <input type="search" id="fmSearchInput" class="form-control" placeholder="Search files or folders..." value="${escapeHtml(searchQuery)}">
                                </div>
                                <div class="d-flex align-items-center gap-2">
                                    <select id="fmSortSelect" class="form-select form-select-sm" style="width: 126px;" aria-label="Sort files">
                                        <option value="newest" ${sortBy === 'newest' ? 'selected' : ''}>Newest</option>
                                        <option value="name" ${sortBy === 'name' ? 'selected' : ''}>Name A-Z</option>
                                        <option value="size" ${sortBy === 'size' ? 'selected' : ''}>Largest</option>
                                    </select>
                                    <div class="btn-group btn-group-sm" role="group" aria-label="View layout">
                                        <button type="button" class="btn fm-view-btn ${viewMode === 'grid' ? 'btn-primary' : 'btn-outline-secondary'}" data-fm-view="grid" title="Grid View" aria-label="Grid View"><i class="bi bi-grid-fill"></i></button>
                                        <button type="button" class="btn fm-view-btn ${viewMode === 'list' ? 'btn-primary' : 'btn-outline-secondary'}" data-fm-view="list" title="List View" aria-label="List View"><i class="bi bi-list-ul"></i></button>
                                    </div>
                                </div>
                            </div>

                            <div class="d-flex flex-wrap align-items-center gap-1.5">
                                ${[
                                    { key: 'all', label: 'All Types' },
                                    { key: 'image', label: 'Images' },
                                    { key: 'document', label: 'Documents' },
                                    { key: 'code', label: 'Code & JSON' },
                                ].map((t) => `
                                    <button type="button" class="btn btn-sm rounded-pill px-3 py-1 extra-small fw-semibold ${typeFilter === t.key ? 'btn-primary' : 'btn-outline-secondary'}" data-fm-type="${t.key}" style="min-height: 28px;">
                                        ${t.label}
                                    </button>
                                `).join('')}
                            </div>
                        </div>

                        <div class="p-3 p-md-4 flex-grow-1" id="fmFileList">
                            ${filtered.length === 0 ? `
                                <div class="text-center py-5">
                                    <div class="rounded-circle bg-primary bg-opacity-10 text-primary d-inline-flex align-items-center justify-content-center mb-3" style="width: 56px; height: 56px;">
                                        <i class="bi bi-folder-x fs-4"></i>
                                    </div>
                                    <h4 class="h6 fw-bold text-main mb-1">No matching files</h4>
                                    <p class="text-muted extra-small mb-3">Try adjusting your filters or upload a new asset into "${escapeHtml(activeFolder)}".</p>
                                    <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3" id="fmResetFiltersBtn">Reset Filters</button>
                                </div>
                            ` : viewMode === 'grid' ? `
                                <div class="row g-3">
                                    ${filtered.map((f) => {
                                        const meta = TYPE_META[f.type] || TYPE_META.document;
                                        const isSelected = previewFile?.id === f.id;
                                        return `
                                        <div class="col-sm-6">
                                            <div class="file-item ${isSelected ? 'is-selected' : ''}" data-fm-preview="${escapeHtml(f.id)}">
                                                <div class="file-item__thumb">
                                                    ${f.type === 'image' && f.url
                                                        ? `<img src="${escapeHtml(resolveCmsAsset(f.url, 'dashboard-banner.png'))}" alt="${escapeHtml(f.name)}">`
                                                        : `<i class="bi ${meta.icon} text-${meta.accent}"></i>`}
                                                    <div class="file-item__actions">
                                                        <button type="button" class="btn btn-light btn-sm rounded-circle p-0 d-inline-flex align-items-center justify-content-center shadow-sm" style="width: 28px; height: 28px;" data-fm-rename="${escapeHtml(f.id)}" title="Rename" aria-label="Rename ${escapeHtml(f.name)}"><i class="bi bi-pencil extra-small"></i></button>
                                                        <button type="button" class="btn btn-light btn-sm rounded-circle text-danger p-0 d-inline-flex align-items-center justify-content-center shadow-sm" style="width: 28px; height: 28px;" data-fm-del="${escapeHtml(f.id)}" title="Delete" aria-label="Delete ${escapeHtml(f.name)}"><i class="bi bi-trash extra-small"></i></button>
                                                    </div>
                                                </div>
                                                <div class="file-item__name" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</div>
                                                <div class="d-flex align-items-center justify-content-between gap-2 mt-auto pt-1">
                                                    <span class="file-item__meta text-truncate">${escapeHtml(f.folder)} &bull; ${formatSize(f.sizeKb)}</span>
                                                    <span class="badge bg-${meta.accent}-subtle text-${meta.accent} extra-small px-2 py-0.5">${meta.label}</span>
                                                </div>
                                            </div>
                                        </div>`;
                                    }).join('')}
                                </div>
                            ` : `
                                <div class="d-flex flex-column gap-2">
                                    ${filtered.map((f) => {
                                        const meta = TYPE_META[f.type] || TYPE_META.document;
                                        const isSelected = previewFile?.id === f.id;
                                        return `
                                        <div class="file-row-item d-flex align-items-center justify-content-between gap-2 ${isSelected ? 'is-selected' : ''}">
                                            <button type="button" class="btn btn-link p-0 text-start text-decoration-none d-flex align-items-center gap-2.5 min-w-0 flex-grow-1" data-fm-preview="${escapeHtml(f.id)}">
                                                ${f.type === 'image' && f.url
                                                    ? `<img src="${escapeHtml(resolveCmsAsset(f.url, 'dashboard-banner.png'))}" alt="${escapeHtml(f.name)}" class="rounded-3 object-fit-cover flex-shrink-0 border" width="38" height="38">`
                                                    : `<span class="rounded-3 bg-${meta.accent}-subtle text-${meta.accent} d-inline-flex align-items-center justify-content-center flex-shrink-0" style="width: 38px; height: 38px;"><i class="bi ${meta.icon} fs-5"></i></span>`}
                                                <div class="min-w-0">
                                                    <div class="fw-bold fs-13 text-main text-truncate">${escapeHtml(f.name)}</div>
                                                    <div class="extra-small text-muted">${escapeHtml(f.folder)} &bull; ${formatSize(f.sizeKb)} &bull; ${escapeHtml(f.modifiedAt)}</div>
                                                </div>
                                            </button>
                                            <div class="d-flex align-items-center gap-1 flex-shrink-0">
                                                <button type="button" class="btn btn-outline-secondary btn-sm rounded-circle p-0 d-inline-flex align-items-center justify-content-center" style="width: 30px; height: 30px;" data-fm-rename="${escapeHtml(f.id)}" title="Rename"><i class="bi bi-pencil extra-small"></i></button>
                                                <button type="button" class="btn btn-outline-danger btn-sm rounded-circle p-0 d-inline-flex align-items-center justify-content-center" style="width: 30px; height: 30px;" data-fm-del="${escapeHtml(f.id)}" title="Delete"><i class="bi bi-trash extra-small"></i></button>
                                            </div>
                                        </div>`;
                                    }).join('')}
                                </div>
                            `}
                        </div>
                    </div>

                    <!-- Right Studio Inspector Panel -->
                    <div class="col-xl-4 file-inspector">
                        <div class="p-4 h-100 d-flex flex-column" id="fmPreviewPane">
                            ${previewFile ? `
                                <div class="d-flex justify-content-between align-items-center mb-3">
                                    <span class="badge bg-primary-subtle text-primary rounded-pill px-3">${escapeHtml((TYPE_META[previewFile.type] || TYPE_META.document).label)}</span>
                                    <span class="badge bg-secondary-subtle text-main rounded-pill px-2.5">${formatSize(previewFile.sizeKb)}</span>
                                </div>
                                <h3 class="h6 fw-bold text-main mb-3 text-break">${escapeHtml(previewFile.name)}</h3>
                                ${previewFile.type === 'image' && previewFile.url ? `
                                    <div class="rounded-4 border overflow-hidden mb-3 bg-body">
                                        <img src="${escapeHtml(resolveCmsAsset(previewFile.url, 'dashboard-banner.png'))}" alt="${escapeHtml(previewFile.name)}" class="w-100 object-fit-cover d-block" style="height: 210px;">
                                    </div>
                                ` : `
                                    <pre class="p-3 rounded-4 border font-monospace extra-small overflow-auto mb-3 text-main" style="max-height: 210px; background: var(--card-bg); white-space: pre-wrap;">${escapeHtml(previewFile.content || `Binary preview ready for ${previewFile.name}`)}</pre>
                                `}

                                <div class="card border rounded-4 p-3 mb-3 shadow-none">
                                    <div class="d-flex justify-content-between extra-small py-1 border-bottom">
                                        <span class="text-muted">Directory</span>
                                        <span class="fw-bold text-main">${escapeHtml(previewFile.folder)}</span>
                                    </div>
                                    <div class="d-flex justify-content-between extra-small py-1 border-bottom">
                                        <span class="text-muted">Modified</span>
                                        <span class="fw-semibold text-main">${escapeHtml(previewFile.modifiedAt)}</span>
                                    </div>
                                    <div class="d-flex justify-content-between extra-small pt-1">
                                        <span class="text-muted">Asset ID</span>
                                        <span class="font-monospace text-muted">${escapeHtml(previewFile.id)}</span>
                                    </div>
                                </div>

                                <div class="mb-3">
                                    <label for="fmMoveFolderSelect" class="form-label extra-small fw-bold text-muted text-uppercase">Move to Folder</label>
                                    <div class="d-flex gap-2">
                                        <select id="fmMoveFolderSelect" class="form-select form-select-sm">
                                            ${folders.map((fld) => `<option value="${escapeHtml(fld)}" ${fld === previewFile.folder ? 'selected' : ''}>${escapeHtml(fld)}</option>`).join('')}
                                        </select>
                                        <button type="button" class="btn btn-primary btn-sm rounded-pill px-3 flex-shrink-0" id="fmMoveApplyBtn">Move</button>
                                    </div>
                                </div>

                                <div class="mt-auto pt-2 d-flex flex-wrap gap-2">
                                    <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 flex-grow-1" id="fmDownloadBtn">
                                        <i class="bi bi-download me-1"></i>Download
                                    </button>
                                    <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3 flex-grow-1" data-fm-rename="${escapeHtml(previewFile.id)}">
                                        <i class="bi bi-pencil me-1"></i>Rename
                                    </button>
                                </div>
                            ` : `
                                <div class="text-muted text-center my-auto py-5">
                                    <i class="bi bi-eye fs-2 opacity-50 d-block mb-2"></i>
                                    <div class="fw-semibold text-main mb-1">Asset Inspector</div>
                                    <div class="extra-small">Select any file from the workspace to preview, rename, or organize.</div>
                                </div>
                            `}
                        </div>
                    </div>
                </div>
            </div>
        `;

        initRoundedSelects(root);

        const headerBtn = document.getElementById('pagePrimaryActionBtn');
        if (headerBtn && headerBtn.dataset.fmBound !== '1') {
            headerBtn.dataset.fmBound = '1';
            headerBtn.addEventListener('click', () => {
                root.querySelector('#fmUploadInput')?.click();
            });
        }

        root.querySelectorAll('[data-fm-folder]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeFolder = btn.getAttribute('data-fm-folder') || 'All Files';
                render();
            });
        });

        root.querySelectorAll('[data-fm-type]').forEach((btn) => {
            btn.addEventListener('click', () => {
                typeFilter = btn.getAttribute('data-fm-type') || 'all';
                render();
            });
        });

        root.querySelectorAll('[data-fm-view]').forEach((btn) => {
            btn.addEventListener('click', () => {
                viewMode = btn.getAttribute('data-fm-view') || 'grid';
                render();
            });
        });

        root.querySelector('#fmSortSelect')?.addEventListener('change', (e) => {
            sortBy = e.target.value || 'newest';
            render();
        });

        root.querySelector('#fmResetFiltersBtn')?.addEventListener('click', () => {
            activeFolder = 'All Files';
            typeFilter = 'all';
            searchQuery = '';
            render();
        });

        const sInput = root.querySelector('#fmSearchInput');
        if (sInput) {
            sInput.addEventListener('input', (e) => {
                searchQuery = e.target.value;
                render();
                const restored = root.querySelector('#fmSearchInput');
                if (restored) {
                    restored.focus();
                    restored.setSelectionRange(restored.value.length, restored.value.length);
                }
            });
        }

        root.querySelector('#fmAddFolderBtn')?.addEventListener('click', async () => {
            const folderTitle = `Workspace-${folders.length + 1}`;
            if (window.Swal?.fire) {
                const res = await window.Swal.fire({
                    title: 'Create Folder',
                    input: 'text',
                    inputValue: folderTitle,
                    inputPlaceholder: 'Enter folder name...',
                    showCancelButton: true,
                    confirmButtonText: 'Create',
                    confirmButtonColor: '#4059E8',
                    inputValidator: (val) => (!String(val || '').trim() ? 'Folder name is required.' : undefined),
                });
                if (!res?.isConfirmed) return;
                const cleanName = String(res.value).trim();
                createFileFolder(cleanName);
                activeFolder = cleanName;
                NotificationService.toast(`Folder "${cleanName}" created.`, 'success');
                render();
                return;
            }
            createFileFolder(folderTitle);
            NotificationService.toast(`Folder "${folderTitle}" created.`, 'success');
            render();
        });

        root.querySelector('#fmUploadInput')?.addEventListener('change', async (e) => {
            await handleFileUpload(e.target.files?.[0]);
            render();
        });

        const dropZone = root.querySelector('#fmDropZone');
        if (dropZone) {
            dropZone.addEventListener('click', () => root.querySelector('#fmUploadInput')?.click());
            dropZone.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    root.querySelector('#fmUploadInput')?.click();
                }
            });
            dropZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropZone.classList.add('is-dragover');
            });
            dropZone.addEventListener('dragleave', () => dropZone.classList.remove('is-dragover'));
            dropZone.addEventListener('drop', async (e) => {
                e.preventDefault();
                dropZone.classList.remove('is-dragover');
                const droppedFile = e.dataTransfer?.files?.[0];
                if (droppedFile) {
                    await handleFileUpload(droppedFile);
                    render();
                }
            });
        }

        root.querySelectorAll('[data-fm-preview]').forEach((el) => {
            el.addEventListener('click', (e) => {
                if (e.target.closest('[data-fm-rename], [data-fm-del]')) return;
                previewFileId = el.getAttribute('data-fm-preview') || '';
                render();
            });
        });

        root.querySelectorAll('[data-fm-rename]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const fid = btn.getAttribute('data-fm-rename');
                const target = loadAppsState().files.find((f) => f.id === fid);
                if (!target) return;
                const suggested = `renamed-${target.name}`;
                if (window.Swal?.fire) {
                    const res = await window.Swal.fire({
                        title: 'Rename Asset',
                        input: 'text',
                        inputValue: target.name,
                        showCancelButton: true,
                        confirmButtonText: 'Save Name',
                        confirmButtonColor: '#4059E8',
                        inputValidator: (val) => (!String(val || '').trim() ? 'File name cannot be empty.' : undefined),
                    });
                    if (!res?.isConfirmed) return;
                    const nextName = String(res.value).trim();
                    renameFileAsset(fid, nextName);
                    NotificationService.toast(`Renamed to "${nextName}".`, 'success');
                    render();
                    return;
                }
                renameFileAsset(fid, suggested);
                NotificationService.toast(`Renamed to "${suggested}".`, 'success');
                render();
            });
        });

        root.querySelectorAll('[data-fm-del]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const fid = btn.getAttribute('data-fm-del');
                const res = await NotificationService.confirm('Delete file?', 'This removes the file from your workspace drive.');
                if (res?.isConfirmed) {
                    deleteFileAsset(fid);
                    NotificationService.toast('File deleted.', 'success');
                    render();
                }
            });
        });

        root.querySelector('#fmMoveApplyBtn')?.addEventListener('click', () => {
            if (!previewFile) return;
            const targetFolder = root.querySelector('#fmMoveFolderSelect')?.value;
            if (targetFolder) {
                moveFileAsset(previewFile.id, targetFolder);
                NotificationService.toast(`Moved "${previewFile.name}" to ${targetFolder}.`, 'success');
                render();
            }
        });

        root.querySelector('#fmDownloadBtn')?.addEventListener('click', () => {
            if (!previewFile) return;
            if (previewFile.type === 'image' && previewFile.url) {
                const a = document.createElement('a');
                a.href = resolveCmsAsset(previewFile.url, 'dashboard-banner.png');
                a.download = previewFile.name;
                document.body.appendChild(a);
                a.click();
                a.remove();
            } else {
                const blob = new Blob([previewFile.content || previewFile.name], { type: 'text/plain;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = previewFile.name;
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(url);
            }
            NotificationService.toast(`Downloading "${previewFile.name}".`, 'success');
        });
    };

    render();
};
