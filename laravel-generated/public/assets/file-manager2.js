import{t as e}from"./sweet-alert.js";import{t}from"./security.js";import{r as n}from"./cms-assets.js";import{t as r}from"./rounded-select.js";import{S as i,T as a,b as o,c as s,u as c,z as l}from"./apps-store.js";var u={image:{icon:`bi-file-earmark-image`,accent:`info`,label:`IMAGE`},code:{icon:`bi-file-earmark-code`,accent:`warning`,label:`CODE`},document:{icon:`bi-file-earmark-text`,accent:`primary`,label:`DOC`}};function d(e){let t=Number(e||0);return t>=1024?`${(t/1024).toFixed(2)} MB`:`${t.toLocaleString(`en-US`)} KB`}var f=()=>{let f=document.getElementById(`fileManagerRoot`);if(!f)return;let p=`All Files`,m=`all`,h=`newest`,g=`grid`,_=``,v=``,y=async t=>{if(!t)return;let n=p===`All Files`?`Home`:p,r=String(t.type||``).startsWith(`image/`),i=String(t.type||``).startsWith(`text/`)||/\.(json|md|txt|csv|yml|yaml|scss|js|html)$/i.test(t.name),a=``,o=`Binary asset metadata (${t.type||`application/octet-stream`})`;r?a=await new Promise(e=>{let n=new FileReader;n.onload=()=>e(String(n.result||``)),n.readAsDataURL(t)}):i&&(o=await t.text());let s=l({name:t.name,folder:n,type:r?`image`:i?`code`:`document`,sizeKb:Math.max(1,Math.round(t.size/1024)),content:o.slice(0,2e3),url:a});v=s.id,e.toast(`Uploaded "${s.name}" to ${s.folder}.`,`success`)},b=()=>{let l=o(),x=l.files||[],S=l.folders||[],C=x.reduce((e,t)=>e+Number(t.sizeKb||0),0),w=Math.min(100,Math.max(2,Math.round(C/51200*100))),T=x.filter(e=>e.type===`image`).length,E=_.trim().toLowerCase(),D=x.filter(e=>!(p!==`All Files`&&e.folder!==p||m!==`all`&&e.type!==m||E&&!`${e.name} ${e.folder} ${e.type}`.toLowerCase().includes(E))).sort((e,t)=>h===`name`?String(e.name).localeCompare(String(t.name)):h===`size`?Number(t.sizeKb||0)-Number(e.sizeKb||0):String(t.modifiedAt||``).localeCompare(String(e.modifiedAt||``))),O=D.find(e=>e.id===v)||x.find(e=>e.id===v)||D[0]||null;O&&(v=O.id),f.innerHTML=`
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
                                <h3 class="stat-card__value" id="fmTotalCount">${x.length}</h3>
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
                                <h3 class="stat-card__value">${d(C)}</h3>
                                <div class="stat-card__label">${w}% of 50 MB quota</div>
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
                                <h3 class="stat-card__value">${T}</h3>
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
                                <h3 class="stat-card__value">${S.length}</h3>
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
                                <button type="button" class="file-nav__link ${p===`All Files`?`is-active`:``}" data-fm-folder="All Files">
                                    <span class="file-nav__label"><i class="bi bi-grid"></i><span>All Files</span></span>
                                    <span class="file-nav__count">${x.length}</span>
                                </button>
                                ${S.map(e=>`
                                    <button type="button" class="file-nav__link ${p===e?`is-active`:``}" data-fm-folder="${t(e)}">
                                        <span class="file-nav__label"><i class="bi bi-folder2"></i><span>${t(e)}</span></span>
                                        <span class="file-nav__count">${x.filter(t=>t.folder===e).length}</span>
                                    </button>
                                `).join(``)}
                            </div>
                        </div>

                        <div class="file-storage-card">
                            <div class="d-flex justify-content-between align-items-center mb-1.5">
                                <span class="extra-small fw-bold text-main">Cloud Vault Storage</span>
                                <span class="extra-small fw-bold text-primary">${w}%</span>
                            </div>
                            <div class="progress rounded-pill mb-2" style="height: 6px;">
                                <div class="progress-bar bg-primary rounded-pill" style="width: ${w}%;"></div>
                            </div>
                            <div class="text-muted" style="font-size: 0.72rem;">${d(C)} of 50.00 MB used</div>
                        </div>
                    </div>

                    <!-- Center Canvas: Toolbar + Grid/List Assets -->
                    <div class="col-lg-9 col-xl-5 d-flex flex-column">
                        <div class="file-toolbar">
                            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                                <div class="input-group input-group-sm flex-grow-1" style="min-width: 180px;">
                                    <span class="input-group-text"><i class="bi bi-search"></i></span>
                                    <input type="search" id="fmSearchInput" class="form-control" placeholder="Search files or folders..." value="${t(_)}">
                                </div>
                                <div class="d-flex align-items-center gap-2">
                                    <select id="fmSortSelect" class="form-select form-select-sm" style="width: 126px;" aria-label="Sort files">
                                        <option value="newest" ${h===`newest`?`selected`:``}>Newest</option>
                                        <option value="name" ${h===`name`?`selected`:``}>Name A-Z</option>
                                        <option value="size" ${h===`size`?`selected`:``}>Largest</option>
                                    </select>
                                    <div class="btn-group btn-group-sm" role="group" aria-label="View layout">
                                        <button type="button" class="btn fm-view-btn ${g===`grid`?`btn-primary`:`btn-outline-secondary`}" data-fm-view="grid" title="Grid View" aria-label="Grid View"><i class="bi bi-grid-fill"></i></button>
                                        <button type="button" class="btn fm-view-btn ${g===`list`?`btn-primary`:`btn-outline-secondary`}" data-fm-view="list" title="List View" aria-label="List View"><i class="bi bi-list-ul"></i></button>
                                    </div>
                                </div>
                            </div>

                            <div class="d-flex flex-wrap align-items-center gap-1.5">
                                ${[{key:`all`,label:`All Types`},{key:`image`,label:`Images`},{key:`document`,label:`Documents`},{key:`code`,label:`Code & JSON`}].map(e=>`
                                    <button type="button" class="btn btn-sm rounded-pill px-3 py-1 extra-small fw-semibold ${m===e.key?`btn-primary`:`btn-outline-secondary`}" data-fm-type="${e.key}" style="min-height: 28px;">
                                        ${e.label}
                                    </button>
                                `).join(``)}
                            </div>
                        </div>

                        <div class="p-3 p-md-4 flex-grow-1" id="fmFileList">
                            ${D.length===0?`
                                <div class="text-center py-5">
                                    <div class="rounded-circle bg-primary bg-opacity-10 text-primary d-inline-flex align-items-center justify-content-center mb-3" style="width: 56px; height: 56px;">
                                        <i class="bi bi-folder-x fs-4"></i>
                                    </div>
                                    <h4 class="h6 fw-bold text-main mb-1">No matching files</h4>
                                    <p class="text-muted extra-small mb-3">Try adjusting your filters or upload a new asset into "${t(p)}".</p>
                                    <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3" id="fmResetFiltersBtn">Reset Filters</button>
                                </div>
                            `:g===`grid`?`
                                <div class="row g-3">
                                    ${D.map(e=>{let r=u[e.type]||u.document;return`
                                        <div class="col-sm-6">
                                            <div class="file-item ${O?.id===e.id?`is-selected`:``}" data-fm-preview="${t(e.id)}">
                                                <div class="file-item__thumb">
                                                    ${e.type===`image`&&e.url?`<img src="${t(n(e.url,`dashboard-banner.png`))}" alt="${t(e.name)}">`:`<i class="bi ${r.icon} text-${r.accent}"></i>`}
                                                    <div class="file-item__actions">
                                                        <button type="button" class="btn file-item__action-btn" data-fm-rename="${t(e.id)}" title="Rename" aria-label="Rename ${t(e.name)}"><i class="bi bi-pencil" aria-hidden="true"></i></button>
                                                        <button type="button" class="btn file-item__action-btn file-item__action-btn--danger" data-fm-del="${t(e.id)}" title="Delete" aria-label="Delete ${t(e.name)}"><i class="bi bi-trash" aria-hidden="true"></i></button>
                                                    </div>
                                                </div>
                                                <div class="file-item__name" title="${t(e.name)}">${t(e.name)}</div>
                                                <div class="d-flex align-items-center justify-content-between gap-2 mt-auto pt-1">
                                                    <span class="file-item__meta text-truncate">${t(e.folder)} &bull; ${d(e.sizeKb)}</span>
                                                    <span class="badge bg-${r.accent}-subtle text-${r.accent} extra-small px-2 py-0.5">${r.label}</span>
                                                </div>
                                            </div>
                                        </div>`}).join(``)}
                                </div>
                            `:`
                                <div class="d-flex flex-column gap-2">
                                    ${D.map(e=>{let r=u[e.type]||u.document;return`
                                        <div class="file-row-item d-flex align-items-center justify-content-between gap-2 ${O?.id===e.id?`is-selected`:``}">
                                            <button type="button" class="btn btn-link p-0 text-start text-decoration-none d-flex align-items-center gap-2.5 min-w-0 flex-grow-1" data-fm-preview="${t(e.id)}">
                                                ${e.type===`image`&&e.url?`<img src="${t(n(e.url,`dashboard-banner.png`))}" alt="${t(e.name)}" class="rounded-3 object-fit-cover flex-shrink-0 border" width="38" height="38">`:`<span class="rounded-3 bg-${r.accent}-subtle text-${r.accent} d-inline-flex align-items-center justify-content-center flex-shrink-0" style="width: 38px; height: 38px;"><i class="bi ${r.icon} fs-5"></i></span>`}
                                                <div class="min-w-0">
                                                    <div class="fw-bold fs-13 text-main text-truncate">${t(e.name)}</div>
                                                    <div class="extra-small text-muted">${t(e.folder)} &bull; ${d(e.sizeKb)} &bull; ${t(e.modifiedAt)}</div>
                                                </div>
                                            </button>
                                            <div class="d-flex align-items-center gap-1 flex-shrink-0">
                                                <button type="button" class="btn btn-outline-secondary btn-sm rounded-circle p-0 d-inline-flex align-items-center justify-content-center" style="width: 30px; height: 30px;" data-fm-rename="${t(e.id)}" title="Rename"><i class="bi bi-pencil extra-small"></i></button>
                                                <button type="button" class="btn btn-outline-danger btn-sm rounded-circle p-0 d-inline-flex align-items-center justify-content-center" style="width: 30px; height: 30px;" data-fm-del="${t(e.id)}" title="Delete"><i class="bi bi-trash extra-small"></i></button>
                                            </div>
                                        </div>`}).join(``)}
                                </div>
                            `}
                        </div>
                    </div>

                    <!-- Right Studio Inspector Panel -->
                    <div class="col-xl-4 file-inspector">
                        <div class="p-4 h-100 d-flex flex-column" id="fmPreviewPane">
                            ${O?`
                                <div class="d-flex justify-content-between align-items-center mb-3">
                                    <span class="badge bg-primary-subtle text-primary rounded-pill px-3">${t((u[O.type]||u.document).label)}</span>
                                    <span class="badge bg-secondary-subtle text-main rounded-pill px-2.5">${d(O.sizeKb)}</span>
                                </div>
                                <h3 class="h6 fw-bold text-main mb-3 text-break">${t(O.name)}</h3>
                                ${O.type===`image`&&O.url?`
                                    <div class="rounded-4 border overflow-hidden mb-3 bg-body">
                                        <img src="${t(n(O.url,`dashboard-banner.png`))}" alt="${t(O.name)}" class="w-100 object-fit-cover d-block" style="height: 210px;">
                                    </div>
                                `:`
                                    <pre class="p-3 rounded-4 border font-monospace extra-small overflow-auto mb-3 text-main" style="max-height: 210px; background: var(--card-bg); white-space: pre-wrap;">${t(O.content||`Binary preview ready for ${O.name}`)}</pre>
                                `}

                                <div class="card border rounded-4 p-3 mb-3 shadow-none">
                                    <div class="d-flex justify-content-between extra-small py-1 border-bottom">
                                        <span class="text-muted">Directory</span>
                                        <span class="fw-bold text-main">${t(O.folder)}</span>
                                    </div>
                                    <div class="d-flex justify-content-between extra-small py-1 border-bottom">
                                        <span class="text-muted">Modified</span>
                                        <span class="fw-semibold text-main">${t(O.modifiedAt)}</span>
                                    </div>
                                    <div class="d-flex justify-content-between extra-small pt-1">
                                        <span class="text-muted">Asset ID</span>
                                        <span class="font-monospace text-muted">${t(O.id)}</span>
                                    </div>
                                </div>

                                <div class="mb-3">
                                    <label for="fmMoveFolderSelect" class="form-label extra-small fw-bold text-muted text-uppercase">Move to Folder</label>
                                    <div class="d-flex gap-2">
                                        <select id="fmMoveFolderSelect" class="form-select form-select-sm">
                                            ${S.map(e=>`<option value="${t(e)}" ${e===O.folder?`selected`:``}>${t(e)}</option>`).join(``)}
                                        </select>
                                        <button type="button" class="btn btn-primary btn-sm rounded-pill px-3 flex-shrink-0" id="fmMoveApplyBtn">Move</button>
                                    </div>
                                </div>

                                <div class="mt-auto pt-2 d-flex flex-wrap gap-2">
                                    <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 flex-grow-1" id="fmDownloadBtn">
                                        <i class="bi bi-download me-1"></i>Download
                                    </button>
                                    <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3 flex-grow-1" data-fm-rename="${t(O.id)}">
                                        <i class="bi bi-pencil me-1"></i>Rename
                                    </button>
                                </div>
                            `:`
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
        `,r(f);let k=document.getElementById(`pagePrimaryActionBtn`);k&&k.dataset.fmBound!==`1`&&(k.dataset.fmBound=`1`,k.addEventListener(`click`,()=>{f.querySelector(`#fmUploadInput`)?.click()})),f.querySelectorAll(`[data-fm-folder]`).forEach(e=>{e.addEventListener(`click`,()=>{p=e.getAttribute(`data-fm-folder`)||`All Files`,b()})}),f.querySelectorAll(`[data-fm-type]`).forEach(e=>{e.addEventListener(`click`,()=>{m=e.getAttribute(`data-fm-type`)||`all`,b()})}),f.querySelectorAll(`[data-fm-view]`).forEach(e=>{e.addEventListener(`click`,()=>{g=e.getAttribute(`data-fm-view`)||`grid`,b()})}),f.querySelector(`#fmSortSelect`)?.addEventListener(`change`,e=>{h=e.target.value||`newest`,b()}),f.querySelector(`#fmResetFiltersBtn`)?.addEventListener(`click`,()=>{p=`All Files`,m=`all`,_=``,b()});let A=f.querySelector(`#fmSearchInput`);A&&A.addEventListener(`input`,e=>{_=e.target.value,b();let t=f.querySelector(`#fmSearchInput`);t&&(t.focus(),t.setSelectionRange(t.value.length,t.value.length))}),f.querySelector(`#fmAddFolderBtn`)?.addEventListener(`click`,async()=>{let t=`Workspace-${S.length+1}`,n=await e.prompt(`Create Folder`,{inputValue:t,inputPlaceholder:`Enter folder name...`,confirmText:`Create`,validator:e=>String(e||``).trim()?void 0:`Folder name is required.`});if(!n?.isConfirmed)return;let r=String(n.value).trim();s(r),p=r,e.toast(`Folder "${r}" created.`,`success`),b()}),f.querySelector(`#fmUploadInput`)?.addEventListener(`change`,async e=>{await y(e.target.files?.[0]),b()});let j=f.querySelector(`#fmDropZone`);j&&(j.addEventListener(`click`,()=>f.querySelector(`#fmUploadInput`)?.click()),j.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),f.querySelector(`#fmUploadInput`)?.click())}),j.addEventListener(`dragover`,e=>{e.preventDefault(),j.classList.add(`is-dragover`)}),j.addEventListener(`dragleave`,()=>j.classList.remove(`is-dragover`)),j.addEventListener(`drop`,async e=>{e.preventDefault(),j.classList.remove(`is-dragover`);let t=e.dataTransfer?.files?.[0];t&&(await y(t),b())})),f.querySelectorAll(`[data-fm-preview]`).forEach(e=>{e.addEventListener(`click`,t=>{t.target.closest(`[data-fm-rename], [data-fm-del]`)||(v=e.getAttribute(`data-fm-preview`)||``,b())})}),f.querySelectorAll(`[data-fm-rename]`).forEach(t=>{t.addEventListener(`click`,async()=>{let n=t.getAttribute(`data-fm-rename`),r=o().files.find(e=>e.id===n);if(!r)return;let i=await e.prompt(`Rename Asset`,{inputValue:r.name,confirmText:`Save Name`,validator:e=>String(e||``).trim()?void 0:`File name cannot be empty.`});if(!i?.isConfirmed)return;let s=String(i.value).trim();a(n,s),e.toast(`Renamed to "${s}".`,`success`),b()})}),f.querySelectorAll(`[data-fm-del]`).forEach(t=>{t.addEventListener(`click`,async()=>{let n=t.getAttribute(`data-fm-del`);(await e.confirm(`Delete file?`,`This removes the file from your workspace drive.`))?.isConfirmed&&(c(n),e.toast(`File deleted.`,`success`),b())})}),f.querySelector(`#fmMoveApplyBtn`)?.addEventListener(`click`,()=>{if(!O)return;let t=f.querySelector(`#fmMoveFolderSelect`)?.value;t&&(i(O.id,t),e.toast(`Moved "${O.name}" to ${t}.`,`success`),b())}),f.querySelector(`#fmDownloadBtn`)?.addEventListener(`click`,()=>{if(O){if(O.type===`image`&&O.url){let e=document.createElement(`a`);e.href=n(O.url,`dashboard-banner.png`),e.download=O.name,document.body.appendChild(e),e.click(),e.remove()}else{let e=new Blob([O.content||O.name],{type:`text/plain;charset=utf-8`}),t=URL.createObjectURL(e),n=document.createElement(`a`);n.href=t,n.download=O.name,document.body.appendChild(n),n.click(),n.remove(),URL.revokeObjectURL(t)}e.toast(`Downloading "${O.name}".`,`success`)}})};b()};export{f as initFileManager};