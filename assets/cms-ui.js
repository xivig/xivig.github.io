import{t as e}from"./sweet-alert.js";import{t}from"./security.js";import{r as n,t as r}from"./cms-assets.js";import{t as i}from"./rounded-select.js";import"./navigation-state.js";import{L as a,P as o,S as s,_ as c,b as l,g as u,n as d,o as f,t as p,y as m}from"./cms-store.js";var h=r;function g(e){if(!e)return`—`;let t=new Date(e);return Number.isNaN(t.getTime())?`—`:t.toLocaleString(`en-US`,{month:`short`,day:`numeric`,year:`numeric`,hour:`2-digit`,minute:`2-digit`})}function _(e){if(!e)return`Draft`;let t=new Date(e);return Number.isNaN(t.getTime())?`Draft`:t.toLocaleDateString(`en-US`,{month:`short`,day:`numeric`,year:`numeric`})}function v(e){let t={published:{cls:`bg-success-subtle text-success`,icon:`bi-check-circle-fill`,label:`Published`},scheduled:{cls:`bg-info-subtle text-info`,icon:`bi-clock-fill`,label:`Scheduled`},draft:{cls:`bg-warning-subtle text-warning`,icon:`bi-pencil-fill`,label:`Draft`}},n=t[e]||t.draft;return`<span class="badge ${n.cls} rounded-pill px-2 py-1 d-inline-flex align-items-center gap-1 fw-medium"><i class="bi ${n.icon}"></i>${n.label}</span>`}function y(e,t=`images/dashboard-banner.png`){let r=String(t||`dashboard-banner.png`).split(`/`).pop();return n(e,r)}function b(){let n=document.getElementById(`blogListRoot`);if(!n)return;c();let r=u(),a=`all`,o=`all`,s=`all`,l=``,d=()=>new Map((r.authors||[]).map(e=>[e.id,e])),p=()=>{r=u();let c=d(),m=r.posts||[],h=[`all`,...Array.from(new Set(m.map(e=>e.category).filter(Boolean)))],b=m.filter(e=>e.status===`published`).length,x=m.filter(e=>e.status===`scheduled`).length,S=m.filter(e=>e.status===`draft`).length,C=m.reduce((e,t)=>e+Number(t.views||0),0),w=l.trim().toLowerCase(),T=m.filter(e=>!(a!==`all`&&e.category!==a||o!==`all`&&e.status!==o||s!==`all`&&e.authorId!==s||w&&![e.title,e.excerpt,e.category,e.slug,...e.tags||[],c.get(e.authorId)?.name||``].join(` `).toLowerCase().includes(w))),E=T.find(e=>e.status===`published`)||T[0]||m[0],D=E?c.get(E.authorId):null;n.innerHTML=`
            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3">
                    <div class="card border h-100 rounded-4 shadow-2xs">
                        <div class="card-body d-flex align-items-center justify-content-between">
                            <div>
                                <div class="text-muted fs-12 fw-medium">Published Articles</div>
                                <div class="fs-22 fw-bold text-main mt-1" id="cmsKpiPublished">${b}</div>
                            </div>
                            <span class="rounded-circle bg-success-subtle text-success d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;">
                                <i class="bi bi-journal-check fs-18"></i>
                            </span>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border h-100 rounded-4 shadow-2xs">
                        <div class="card-body d-flex align-items-center justify-content-between">
                            <div>
                                <div class="text-muted fs-12 fw-medium">Scheduled Queue</div>
                                <div class="fs-22 fw-bold text-main mt-1" id="cmsKpiScheduled">${x}</div>
                            </div>
                            <span class="rounded-circle bg-info-subtle text-info d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;">
                                <i class="bi bi-calendar2-week fs-18"></i>
                            </span>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border h-100 rounded-4 shadow-2xs">
                        <div class="card-body d-flex align-items-center justify-content-between">
                            <div>
                                <div class="text-muted fs-12 fw-medium">Active Drafts</div>
                                <div class="fs-22 fw-bold text-main mt-1" id="cmsKpiDrafts">${S}</div>
                            </div>
                            <span class="rounded-circle bg-warning-subtle text-warning d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;">
                                <i class="bi bi-file-earmark-text fs-18"></i>
                            </span>
                        </div>
                    </div>
                </div>
                <div class="col-6 col-xl-3">
                    <div class="card border h-100 rounded-4 shadow-2xs">
                        <div class="card-body d-flex align-items-center justify-content-between">
                            <div>
                                <div class="text-muted fs-12 fw-medium">Total Reads &amp; Authors</div>
                                <div class="fs-22 fw-bold text-main mt-1">${C.toLocaleString(`en-US`)} <span class="fs-12 fw-normal text-muted">(${(r.authors||[]).length} writers)</span></div>
                            </div>
                            <span class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center" style="width:42px;height:42px;">
                                <i class="bi bi-eye fs-18"></i>
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            ${E?`
            <div class="card border rounded-4 overflow-hidden mb-4 shadow-sm">
                <div class="row g-0 align-items-stretch">
                    <div class="col-lg-5 position-relative" style="min-height: 240px;">
                        <img src="${t(y(E.featuredImage))}" alt="${t(E.title)}" class="w-100 h-100 object-fit-cover" style="min-height:240px; max-height: 320px;">
                    </div>
                    <div class="col-lg-7">
                        <div class="card-body p-4 d-flex flex-column h-100 justify-content-between">
                            <div>
                                <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
                                    <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">Featured</span>
                                    <span class="badge bg-secondary-subtle text-main rounded-pill px-3 py-1">${t(E.category)}</span>
                                    ${v(E.status)}
                                    <span class="text-muted fs-12 ms-auto">${E.readMinutes||5} min read</span>
                                </div>
                                <h2 class="h4 fw-bold text-main mb-2">${t(E.title)}</h2>
                                <p class="text-muted fs-14 mb-3">${t(E.excerpt)}</p>
                            </div>
                            <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 pt-3 border-top">
                                <div class="d-flex align-items-center gap-2">
                                    <img src="${t(y(D?.avatar,`images/avatar-01.jpg`))}" alt="${t(D?.name||`Author`)}" class="rounded-circle object-fit-cover" width="36" height="36">
                                    <div>
                                        <div class="fw-semibold fs-13 text-main">${t(D?.name||`Editorial Team`)}</div>
                                        <div class="fs-11 text-muted">${_(E.publishedAt||E.updatedAt)} &bull; /blog/${t(E.slug)}</div>
                                    </div>
                                </div>
                                <div class="d-flex gap-2">
                                    <a href="blog-studio.html?id=${encodeURIComponent(E.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                                        <i class="bi bi-pencil-square me-1"></i>Edit in Studio
                                    </a>
                                    <a href="blog-detail.html?slug=${encodeURIComponent(E.slug)}" class="btn btn-primary btn-sm rounded-pill px-3">
                                        Read Article <i class="bi bi-arrow-right ms-1"></i>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`:``}

            <div class="card border rounded-4 mb-4">
                <div class="card-body p-3">
                    <div class="row g-2 align-items-center">
                        <div class="col-12 col-md-4 col-lg-3">
                            <label class="visually-hidden" for="cmsFilterCategory">Filter by category</label>
                            <select class="form-select form-select-sm rounded-pill" id="cmsFilterCategory">
                                ${h.map(e=>`<option value="${t(e)}" ${a===e?`selected`:``}>${e===`all`?`All Topics`:t(e)}</option>`).join(``)}
                            </select>
                        </div>
                        <div class="col-6 col-md-4 col-lg-2">
                            <select class="form-select form-select-sm" id="cmsFilterStatus" aria-label="Filter by publish status">
                                <option value="all" ${o===`all`?`selected`:``}>All Statuses</option>
                                <option value="published" ${o===`published`?`selected`:``}>Published</option>
                                <option value="scheduled" ${o===`scheduled`?`selected`:``}>Scheduled</option>
                                <option value="draft" ${o===`draft`?`selected`:``}>Draft</option>
                            </select>
                        </div>
                        <div class="col-6 col-md-4 col-lg-2">
                            <select class="form-select form-select-sm" id="cmsFilterAuthor" aria-label="Filter by author">
                                <option value="all" ${s===`all`?`selected`:``}>All Authors</option>
                                ${(r.authors||[]).map(e=>`
                                    <option value="${t(e.id)}" ${s===e.id?`selected`:``}>${t(e.name)}</option>
                                `).join(``)}
                            </select>
                        </div>
                        <div class="col-12 col-md-4 col-lg-5 d-flex gap-2">
                            <div class="input-group input-group-sm">
                                <span class="input-group-text"><i class="bi bi-search"></i></span>
                                <input type="search" id="cmsSearchInput" class="form-control" placeholder="Search title, tag, slug..." value="${t(l)}" aria-label="Search blog articles">
                            </div>
                            <a href="blog-studio.html" class="btn btn-primary btn-sm rounded-pill px-3 text-nowrap">
                                <i class="bi bi-plus-lg me-1"></i>Write
                            </a>
                        </div>
                    </div>
                </div>
            </div>

            ${T.length===0?`
                <div class="card border rounded-4 text-center p-5">
                    <div class="mb-2 text-muted"><i class="bi bi-journal-x fs-36"></i></div>
                    <h3 class="h5 fw-bold text-main">No matching articles found</h3>
                    <p class="text-muted fs-14 mb-3">Try clearing search terms or create a new article in Blog Studio.</p>
                    <div class="d-flex justify-content-center gap-2">
                        <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="cmsClearFiltersBtn">Reset Filters</button>
                        <a href="blog-studio.html" class="btn btn-primary btn-sm rounded-pill px-3">Open Blog Studio</a>
                    </div>
                </div>
            `:`
                <div class="row g-4" id="cmsArticlesGrid">
                    ${T.map(e=>{let n=c.get(e.authorId);return`
                        <div class="col-md-6 col-xl-4">
                            <article class="card border rounded-4 h-100 d-flex flex-column overflow-hidden shadow-2xs">
                                <div class="position-relative" style="height:185px;">
                                    <img src="${t(y(e.featuredImage))}" alt="${t(e.title)}" class="w-100 h-100 object-fit-cover">
                                    <span class="position-absolute top-0 start-0 m-2 badge bg-dark bg-opacity-75 text-white rounded-pill px-2 py-1 fs-11">
                                        ${t(e.category)}
                                    </span>
                                    <div class="position-absolute top-0 end-0 m-2">${v(e.status)}</div>
                                </div>
                                <div class="card-body p-3 d-flex flex-column flex-grow-1">
                                    <div class="d-flex align-items-center justify-content-between fs-11 text-muted mb-2">
                                        <span>${e.status===`scheduled`?`Scheduled: ${g(e.scheduledAt)}`:_(e.publishedAt||e.updatedAt)}</span>
                                        <span>${e.readMinutes||4} min &bull; ${Number(e.views||0).toLocaleString(`en-US`)} views</span>
                                    </div>
                                    <h3 class="h6 fw-bold text-main mb-2">${t(e.title)}</h3>
                                    <p class="text-muted fs-13 mb-3 flex-grow-1">${t(e.excerpt)}</p>
                                    <div class="d-flex flex-wrap gap-1 mb-3">
                                        ${(e.tags||[]).slice(0,3).map(e=>`<span class="badge bg-secondary-subtle text-main rounded-pill fw-normal fs-11">#${t(e)}</span>`).join(``)}
                                    </div>
                                    <div class="d-flex align-items-center justify-content-between pt-2 border-top">
                                        <div class="d-flex align-items-center gap-2 min-w-0">
                                            <img src="${t(y(n?.avatar,`images/avatar-01.jpg`))}" alt="${t(n?.name||`Author`)}" class="rounded-circle object-fit-cover" width="26" height="26">
                                            <span class="fs-12 fw-medium text-main text-truncate">${t(n?.name||`Editorial`)}</span>
                                        </div>
                                        <div class="d-flex align-items-center gap-1">
                                            <a href="blog-detail.html?slug=${encodeURIComponent(e.slug)}" class="btn btn-outline-primary btn-sm rounded-pill px-2 py-1 fs-11" title="Read Article">Read</a>
                                            <a href="blog-studio.html?id=${encodeURIComponent(e.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11" title="Edit in Studio"><i class="bi bi-pencil"></i></a>
                                            <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-1 fs-11" data-cms-delete="${t(e.id)}" title="Delete Article"><i class="bi bi-trash"></i></button>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        </div>`}).join(``)}
                </div>
            `}
        `;let O=n.querySelector(`.row.g-3.mb-4`),k=n.querySelector(`#cmsSearchInput`)?.closest(`.card`);n.replaceChildren(...[O,k].filter(Boolean));let A=T.map(e=>{let n=c.get(e.authorId),r=e.status===`published`?`<a href="blog-detail.html?slug=`+encodeURIComponent(e.slug)+`" class="btn btn-sm btn-outline-secondary rounded-pill" title="Preview article" aria-label="Preview `+t(e.title)+`"><i class="bi bi-eye"></i></a>`:``;return`<tr><td class="ps-4"><div class="d-flex align-items-center gap-3" style="min-width:300px"><img src="`+t(y(e.featuredImage))+`" alt="" class="rounded-3 object-fit-cover flex-shrink-0 border" width="54" height="44"><div class="min-w-0"><a href="blog-studio.html?id=`+encodeURIComponent(e.id)+`" class="fw-semibold text-main text-decoration-none d-block text-truncate">`+t(e.title)+`</a><span class="small text-muted d-block text-truncate" style="max-width:390px">`+t(e.excerpt||e.slug)+`</span></div></div></td><td class="text-nowrap">`+v(e.status)+`</td><td><span class="badge bg-secondary-subtle text-main rounded-pill">`+t(e.category||`Uncategorized`)+`</span></td><td><div class="d-flex align-items-center gap-2 text-nowrap"><img src="`+t(y(n?.avatar,`images/avatar-01.jpg`))+`" alt="" width="28" height="28" class="rounded-circle object-fit-cover"><span class="small fw-medium">`+t(n?.name||`Editorial Team`)+`</span></div></td><td class="text-nowrap"><span class="small text-main">`+(e.status===`scheduled`?`Publishes `+_(e.scheduledAt):_(e.updatedAt))+`</span></td><td class="text-end text-nowrap">`+Number(e.views||0).toLocaleString(`en-US`)+`</td><td class="text-end pe-4"><div class="d-inline-flex gap-1">`+r+`<a href="blog-studio.html?id=`+encodeURIComponent(e.id)+`" class="btn btn-sm btn-outline-primary rounded-pill" title="Edit article" aria-label="Edit `+t(e.title)+`"><i class="bi bi-pencil"></i></a><button type="button" class="btn btn-sm btn-outline-danger rounded-pill" data-cms-delete="`+t(e.id)+`" title="Delete article" aria-label="Delete `+t(e.title)+`"><i class="bi bi-trash"></i></button></div></td></tr>`}).join(``);n.insertAdjacentHTML(`beforeend`,`<section class="card card-box border rounded-4 overflow-hidden"><div class="card-header bg-transparent d-flex flex-wrap align-items-center justify-content-between gap-2 px-4 py-3"><div><h2 class="h6 fw-bold text-main mb-1">All articles</h2><p class="small text-muted mb-0">Manage drafts, scheduled posts, and published content.</p></div><span class="badge bg-secondary-subtle text-main rounded-pill px-3 py-2">`+T.length+` of `+m.length+` articles</span></div><div class="table-responsive"><table class="table table-hover align-middle mb-0" style="min-width:980px"><thead><tr><th class="ps-4">Article</th><th>Status</th><th>Category</th><th>Author</th><th>Updated</th><th class="text-end">Reads</th><th class="text-end pe-4">Actions</th></tr></thead><tbody>`+(A||`<tr><td colspan="7" class="text-center py-5"><i class="bi bi-journal-x fs-3 text-muted d-block mb-2"></i><span class="d-block fw-semibold text-main">No matching articles</span><span class="small text-muted">Adjust your filters or reset the search.</span><button type="button" class="btn btn-sm btn-outline-secondary rounded-pill mt-3" id="cmsClearFiltersBtn">Reset filters</button></td></tr>`)+`</tbody></table></div></section>`),i(n),n.querySelector(`#cmsFilterCategory`)?.addEventListener(`change`,e=>{a=e.target.value||`all`,p()}),n.querySelector(`#cmsFilterStatus`)?.addEventListener(`change`,e=>{o=e.target.value,p()}),n.querySelector(`#cmsFilterAuthor`)?.addEventListener(`change`,e=>{s=e.target.value,p()});let j=n.querySelector(`#cmsSearchInput`);j&&j.addEventListener(`input`,e=>{l=e.target.value,p();let t=n.querySelector(`#cmsSearchInput`);t&&(t.focus(),t.setSelectionRange(t.value.length,t.value.length))}),n.querySelector(`#cmsClearFiltersBtn`)?.addEventListener(`click`,()=>{a=`all`,o=`all`,s=`all`,l=``,p()}),n.querySelectorAll(`[data-cms-delete]`).forEach(t=>{t.addEventListener(`click`,async()=>{let n=t.getAttribute(`data-cms-delete`),i=r.posts.find(e=>e.id===n);(await e.confirm(`Delete article?`,`"${i?.title||`This article`}" and its revision history will be removed.`))?.isConfirmed&&(f(n),e.toast(`Article deleted from CMS store.`,`success`),p())})})};p(),window.addEventListener(`xivig:cms-change`,p)}function x(){let n=document.getElementById(`blogStudioRoot`);if(!n)return;c();let r=new URLSearchParams(window.location.search),_=r.get(`id`)||``,v=r.get(`tab`)||`editor`,b=`split`,x=null,S=!1,C=e=>{if(_){let t=e.posts.find(e=>e.id===_);if(t)return{...t}}return{id:``,title:``,slug:``,category:e.categories?.[0]?.name||`UI Engineering`,tags:[`design-system`,`xivig`],status:e.blogSettings?.defaultStatus||`draft`,scheduledAt:``,authorId:e.authors[0]?.id||`auth-1`,featuredImage:`images/dashboard-banner.png`,excerpt:``,contentMarkdown:`## New Engineering Brief

Write Markdown or use the rich-text formatting toolbar above.

- Supports live sanitized **HTML preview**
- Tracks revision snapshots automatically
- Optimizes media directly in browser`,seo:{title:``,description:``},revisions:[]}},w=async(e,t=.82,n=1200)=>{let r=Math.max(1,Math.round(e.size/1024)),i=URL.createObjectURL(e);try{let e=await new Promise((e,t)=>{let n=new Image;n.onload=()=>e(n),n.onerror=t,n.src=i}),a=e.width>n?n/e.width:1,o=Math.max(1,Math.round(e.width*a)),s=Math.max(1,Math.round(e.height*a)),c=document.createElement(`canvas`);c.width=o,c.height=s,c.getContext(`2d`).drawImage(e,0,0,o,s);let l=c.toDataURL(`image/webp`,t),u=Math.round((l.length-23)*.75),d=Math.max(1,Math.round(u/1024));return{url:l,mime:`image/webp`,width:o,height:s,originalKb:r,sizeKb:d,savedPct:Math.max(0,Math.round((r-d)/r*100))}}finally{URL.revokeObjectURL(i)}},T=()=>{let r=u(),c=C(r),E=(()=>{try{let e=localStorage.getItem(p);return e?JSON.parse(e):null}catch{return null}})();n.innerHTML=`
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
                <ul class="nav nav-pills gap-2" role="tablist">
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${v===`editor`?`active`:``}" data-studio-tab="editor">
                            <i class="bi bi-pencil-square me-1"></i>Editor &amp; SEO
                        </button>
                    </li>
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${v===`revisions`?`active`:``}" data-studio-tab="revisions">
                            <i class="bi bi-clock-history me-1"></i>Revisions (${(c.revisions||[]).length})
                        </button>
                    </li>
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${v===`media`?`active`:``}" data-studio-tab="media">
                            <i class="bi bi-images me-1"></i>Media &amp; Optimizer (${(r.mediaLibrary||[]).length})
                        </button>
                    </li>
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${v===`authors`?`active`:``}" data-studio-tab="authors">
                            <i class="bi bi-people me-1"></i>Authors (${(r.authors||[]).length})
                        </button>
                    </li>
                </ul>

                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span class="badge bg-secondary-subtle text-muted rounded-pill px-3 py-2 fw-normal" id="cmsAutosaveIndicator">
                        <i class="bi bi-cloud-check me-1 text-success"></i>Autosave ready
                    </span>
                    <select class="form-select form-select-sm" id="cmsPostSelector" style="width: 220px;" aria-label="Select article to edit">
                        <option value="">+ Create New Article</option>
                        ${(r.posts||[]).map(e=>`<option value="${t(e.id)}" ${e.id===_?`selected`:``}>${t(e.title.slice(0,36))} (${e.status})</option>`).join(``)}
                    </select>
                    <a href="blog-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3">All Posts</a>
                </div>
            </div>

            ${E&&E.postId===(_||``)?`
                <div class="alert alert-info border rounded-4 d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4" id="cmsAutosaveBanner">
                    <span class="fs-13"><i class="bi bi-arrow-counterclockwise me-2"></i>Recovered autosaved draft from ${g(E.savedAt)}.</span>
                    <div class="d-flex gap-2">
                        <button type="button" class="btn btn-sm btn-primary rounded-pill px-3" id="cmsRestoreAutosaveBtn">Apply Autosave</button>
                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3" id="cmsDismissAutosaveBtn">Discard</button>
                    </div>
                </div>
            `:``}

            <div id="studioTabEditor" class="${v===`editor`?``:`d-none`}">
                <form id="cmsArticleForm" class="row g-4" novalidate>
                    <div class="col-xl-8">
                        <div class="card border rounded-4 mb-4">
                            <div class="card-body p-4">
                                <div class="mb-3">
                                    <label for="cmsTitle" class="form-label fw-semibold fs-13">Article Title</label>
                                    <input type="text" id="cmsTitle" class="form-control" placeholder="Enter publication headline..." value="${t(c.title)}" required>
                                </div>
                                <div class="row g-3 mb-3">
                                    <div class="col-md-6">
                                        <label for="cmsSlug" class="form-label fw-semibold fs-13">Permalink Slug</label>
                                        <div class="input-group input-group-sm">
                                            <span class="input-group-text">/blog/</span>
                                            <input type="text" id="cmsSlug" class="form-control" value="${t(c.slug||s(c.title||`new-article`))}" required>
                                        </div>
                                    </div>
                                    <div class="col-md-3">
                                        <label for="cmsCategory" class="form-label fw-semibold fs-13">Category</label>
                                        <input type="text" id="cmsCategory" class="form-control form-control-sm" value="${t(c.category||`UI Engineering`)}" list="blogCategoryOptions">
                                        <datalist id="blogCategoryOptions">${(r.categories||[]).map(e=>`<option value="${t(e.name)}">`).join(``)}</datalist>
                                    </div>
                                    <div class="col-md-3">
                                        <label for="cmsTags" class="form-label fw-semibold fs-13">Tags (comma separated)</label>
                                        <input type="text" id="cmsTags" class="form-control form-control-sm" value="${t((c.tags||[]).join(`, `))}">
                                    </div>
                                </div>

                                <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 p-2 rounded-3 border mb-2" style="background: var(--bg-subtle);">
                                    <div class="d-flex flex-wrap gap-1" role="toolbar" aria-label="Markdown Formatting Toolbar">
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2" data-md-snippet="## " title="Heading 2">H2</button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2" data-md-wrap="**" title="Bold"><i class="bi bi-type-bold"></i></button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2" data-md-wrap="*" title="Italic"><i class="bi bi-type-italic"></i></button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2" data-md-snippet="- " title="Bullet List"><i class="bi bi-list-ul"></i></button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2" data-md-snippet="> " title="Blockquote"><i class="bi bi-quote"></i></button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2" data-md-wrap="\`" title="Inline Code"><i class="bi bi-code"></i></button>
                                    </div>
                                    <div class="btn-group btn-group-sm" role="group" aria-label="Editor View Mode">
                                        <button type="button" class="btn ${b===`split`?`btn-primary`:`btn-outline-secondary`}" data-view-mode="split">Split</button>
                                        <button type="button" class="btn ${b===`markdown`?`btn-primary`:`btn-outline-secondary`}" data-view-mode="markdown">Markdown</button>
                                        <button type="button" class="btn ${b===`preview`?`btn-primary`:`btn-outline-secondary`}" data-view-mode="preview">Preview</button>
                                        <button type="button" class="btn ${b===`html`?`btn-primary`:`btn-outline-secondary`}" data-view-mode="html">HTML</button>
                                    </div>
                                </div>

                                <div class="row g-3" id="cmsEditorSplitWrap">
                                    <div class="${b===`split`?`col-md-6`:b===`markdown`?`col-12`:`d-none`}" id="cmsMarkdownPane">
                                        <label for="cmsContentMarkdown" class="form-label fs-12 text-muted">Markdown Source</label>
                                        <textarea id="cmsContentMarkdown" class="form-control font-monospace fs-13" rows="13">${t(c.contentMarkdown||``)}</textarea>
                                    </div>
                                    <div class="${b===`split`?`col-md-6`:b===`preview`?`col-12`:`d-none`}" id="cmsPreviewPane">
                                        <div class="fs-12 text-muted mb-2 d-flex justify-content-between">
                                            <span>Live Content Preview</span>
                                            <span id="cmsWordReadStats">0 words</span>
                                        </div>
                                        <div id="cmsLivePreviewBox" class="p-3 rounded-3 border overflow-auto xv-article-prose" style="min-height: 295px; max-height: 340px; background: var(--bg-subtle);"></div>
                                    </div>
                                    <div class="${b===`html`?`col-12`:`d-none`}" id="cmsHtmlSourcePane">
                                        <div class="fs-12 text-muted mb-2">Compiled Safe HTML Output (read-only sanitized)</div>
                                        <pre id="cmsHtmlCodeOutput" class="p-3 rounded-3 border fs-12 overflow-auto mb-0" style="min-height: 295px; max-height: 340px; background: var(--bg-subtle);"></pre>
                                    </div>
                                </div>

                                <div class="mt-3">
                                    <label for="cmsExcerpt" class="form-label fw-semibold fs-13">Summary Excerpt</label>
                                    <textarea id="cmsExcerpt" class="form-control fs-13" rows="2" placeholder="Concise article summary shown on blog cards...">${t(c.excerpt||``)}</textarea>
                                </div>
                            </div>
                        </div>

                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3"><i class="bi bi-globe2 me-2 text-primary"></i>SEO Metadata &amp; Search Snippet</h2>
                                <div class="row g-3 mb-3">
                                    <div class="col-md-6">
                                        <label for="cmsSeoTitle" class="form-label fs-12 fw-semibold">Meta Title (max 80 chars)</label>
                                        <input type="text" id="cmsSeoTitle" class="form-control form-control-sm" maxlength="80" value="${t(c.seo?.title||c.title)}">
                                    </div>
                                    <div class="col-md-6">
                                        <label for="cmsSeoDesc" class="form-label fs-12 fw-semibold">Meta Description (max 180 chars)</label>
                                        <input type="text" id="cmsSeoDesc" class="form-control form-control-sm" maxlength="180" value="${t(c.seo?.description||c.excerpt)}">
                                    </div>
                                </div>
                                <div class="p-3 rounded-3 border" style="background: var(--bg-subtle);" id="cmsSeoPreviewCard">
                                    <div class="fs-12 text-success" id="cmsSeoCanonicalPreview">https://xivig.admin/blog/${t(c.slug||`untitled-item`)}</div>
                                    <div class="fw-semibold text-primary fs-15" id="cmsSeoTitlePreview">${t(c.seo?.title||c.title||`Article Headline`)}</div>
                                    <div class="text-muted fs-12" id="cmsSeoDescPreview">${t(c.seo?.description||c.excerpt||`Search engine snippet description preview.`)}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="col-xl-4">
                        <div class="card border rounded-4 mb-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Publishing Workflow</h2>
                                <div class="mb-3">
                                    <label for="cmsStatus" class="form-label fs-12 fw-semibold">Publish State</label>
                                    <select id="cmsStatus" class="form-select form-select-sm">
                                        <option value="draft" ${c.status===`draft`?`selected`:``}>Draft</option>
                                        <option value="published" ${c.status===`published`?`selected`:``}>Published</option>
                                        <option value="scheduled" ${c.status===`scheduled`?`selected`:``}>Scheduled</option>
                                    </select>
                                </div>
                                <div class="mb-3 ${c.status===`scheduled`?``:`d-none`}" id="cmsScheduleWrap">
                                    <label for="cmsScheduledAt" class="form-label fs-12 fw-semibold">Publish Date &amp; Time</label>
                                    <input type="datetime-local" id="cmsScheduledAt" class="form-control form-control-sm" value="${t(c.scheduledAt||``)}">
                                </div>
                                <div class="mb-3">
                                    <label for="cmsAuthorId" class="form-label fs-12 fw-semibold">Assigned Author</label>
                                    <select id="cmsAuthorId" class="form-select form-select-sm">
                                        ${(r.authors||[]).map(e=>`<option value="${t(e.id)}" ${e.id===c.authorId?`selected`:``}>${t(e.name)} — ${t(e.role)}</option>`).join(``)}
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label for="cmsRevisionNote" class="form-label fs-12 fw-semibold">Revision Note</label>
                                    <input type="text" id="cmsRevisionNote" class="form-control form-control-sm" placeholder="e.g. Updated code examples & SEO tags">
                                </div>
                                <div class="d-grid gap-2">
                                    <button type="submit" class="btn btn-primary rounded-pill" id="cmsSavePublishBtn">
                                        <i class="bi bi-check2-circle me-1"></i>Save Article
                                    </button>
                                    ${_?`
                                        ${c.status===`published`?`<a href="blog-detail.html?slug=${encodeURIComponent(c.slug)}" class="btn btn-outline-secondary btn-sm rounded-pill">Open Public View</a>`:``}
                                        <button type="button" class="btn btn-outline-danger btn-sm rounded-pill" id="cmsStudioDeleteBtn">Delete Article</button>
                                    `:``}
                                </div>
                            </div>
                        </div>

                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Featured Image</h2>
                                <img id="cmsFeaturedPreview" src="${t(y(c.featuredImage))}" alt="Featured preview" class="w-100 rounded-3 object-fit-cover border mb-3" style="height: 150px;">
                                <div class="mb-2">
                                    <label for="cmsFeaturedImage" class="form-label fs-12 fw-semibold">Image Path or Optimized WebP</label>
                                    <input type="text" id="cmsFeaturedImage" class="form-control form-control-sm" value="${t(c.featuredImage||`images/dashboard-banner.png`)}">
                                </div>
                                <button type="button" class="btn btn-outline-primary btn-sm rounded-pill w-100" id="cmsOpenMediaFromEditorBtn">
                                    <i class="bi bi-images me-1"></i>Choose or Optimize in Media Library
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>

            <div id="studioTabRevisions" class="${v===`revisions`?``:`d-none`}">
                <div class="card border rounded-4">
                    <div class="card-body p-4">
                        <div class="d-flex justify-content-between align-items-center mb-3">
                            <div>
                                <h2 class="h5 fw-bold text-main mb-1">Revision History</h2>
                                <p class="text-muted fs-13 mb-0">Restore any previous content snapshot for "${t(c.title||`Unsaved Draft`)}".</p>
                            </div>
                        </div>
                        ${(c.revisions||[]).length===0?`
                            <div class="p-4 text-center text-muted border rounded-4">No revisions recorded yet. Save edits to generate history snapshots.</div>
                        `:`
                            <div class="list-group list-group-flush">
                                ${(c.revisions||[]).map(e=>`
                                    <div class="list-group-item bg-transparent d-flex flex-wrap align-items-center justify-content-between gap-2 py-3 px-0">
                                        <div>
                                            <div class="fw-semibold text-main fs-14">${t(e.summary||`Revision snapshot`)}</div>
                                            <div class="fs-12 text-muted">${g(e.timestamp)} &bull; By ${t(e.author)} &bull; ${e.wordCount||0} words</div>
                                        </div>
                                        <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3" data-restore-rev="${t(e.id)}">
                                            <i class="bi bi-arrow-counterclockwise me-1"></i>Restore Snapshot
                                        </button>
                                    </div>
                                `).join(``)}
                            </div>
                        `}
                    </div>
                </div>
            </div>

            <div id="studioTabMedia" class="${v===`media`?``:`d-none`}">
                <div class="row g-4">
                    <div class="col-lg-4">
                        <div class="card border rounded-4 h-100">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-2"><i class="bi bi-magic me-2 text-primary"></i>Client-Side Image Optimizer</h2>
                                <p class="text-muted fs-13 mb-3">Upload PNG/JPG/WebP to resize &amp; compress into lightweight WebP before saving to the Media Library.</p>
                                <div class="mb-3">
                                    <label for="cmsMediaTitleInput" class="form-label fs-12 fw-semibold">Asset Label</label>
                                    <input type="text" id="cmsMediaTitleInput" class="form-control form-control-sm" placeholder="e.g. Hero Banner v2">
                                </div>
                                <div class="mb-3">
                                    <label for="cmsWebpQuality" class="form-label fs-12 fw-semibold d-flex justify-content-between">
                                        <span>WebP Quality</span><span id="cmsQualityVal">82%</span>
                                    </label>
                                    <input type="range" id="cmsWebpQuality" class="form-range" min="40" max="95" value="82">
                                </div>
                                <div class="mb-3">
                                    <label for="cmsMediaFileInput" class="form-label fs-12 fw-semibold">Upload &amp; Compress Image</label>
                                    <input type="file" id="cmsMediaFileInput" class="form-control form-control-sm" accept="image/*">
                                </div>
                                <div id="cmsOptimizeResult" class="p-3 rounded-3 border fs-12 text-muted d-none" style="background: var(--bg-subtle);"></div>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-8">
                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Media Library Assets</h2>
                                <div class="row g-3">
                                    ${(r.mediaLibrary||[]).map(e=>`
                                        <div class="col-sm-6 col-md-4">
                                            <div class="card border rounded-3 h-100 overflow-hidden">
                                                <img src="${t(y(e.url))}" alt="${t(e.title)}" class="w-100 object-fit-cover" style="height:110px;">
                                                <div class="card-body p-2">
                                                    <div class="fw-semibold fs-12 text-main text-truncate">${t(e.title)}</div>
                                                    <div class="fs-11 text-muted mb-2">${e.width||1200}x${e.height||800} &bull; ${e.sizeKb||120} KB ${e.optimized?`<span class="badge bg-success-subtle text-success rounded-pill ms-1">WebP/Opt</span>`:``}</div>
                                                    <button type="button" class="btn btn-outline-primary btn-sm rounded-pill w-100 py-1 fs-11" data-pick-media="${t(e.url)}">Use as Featured</button>
                                                </div>
                                            </div>
                                        </div>
                                    `).join(``)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div id="studioTabAuthors" class="${v===`authors`?``:`d-none`}">
                <div class="row g-4">
                    <div class="col-lg-7">
                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Editorial Team</h2>
                                <div class="d-flex flex-column gap-3">
                                    ${(r.authors||[]).map(e=>`
                                        <div class="d-flex align-items-center justify-content-between gap-3 p-3 rounded-4 border">
                                            <div class="d-flex align-items-center gap-3">
                                                <img src="${t(y(e.avatar,`images/avatar-01.jpg`))}" alt="${t(e.name)}" class="rounded-circle object-fit-cover" width="46" height="46">
                                                <div>
                                                    <div class="fw-bold text-main fs-14">${t(e.name)}</div>
                                                    <div class="fs-12 text-primary fw-medium">${t(e.role)}</div>
                                                    <div class="fs-12 text-muted">${t(e.bio)}</div>
                                                </div>
                                            </div>
                                            <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" data-edit-author="${t(e.id)}">Edit</button>
                                        </div>
                                    `).join(``)}
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-5">
                        <div class="card border rounded-4">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3" id="cmsAuthorFormTitle">Add / Update Author</h2>
                                <form id="cmsAuthorForm" novalidate>
                                    <input type="hidden" id="cmsEditAuthorId" value="">
                                    <div class="mb-3">
                                        <label for="cmsAuthorName" class="form-label fs-12 fw-semibold">Full Name</label>
                                        <input type="text" id="cmsAuthorName" class="form-control form-control-sm" required>
                                    </div>
                                    <div class="mb-3">
                                        <label for="cmsAuthorRole" class="form-label fs-12 fw-semibold">Editorial Role</label>
                                        <input type="text" id="cmsAuthorRole" class="form-control form-control-sm" placeholder="e.g. Senior Technical Writer">
                                    </div>
                                    <div class="mb-3">
                                        <label for="cmsAuthorAvatar" class="form-label fs-12 fw-semibold">Avatar Preset</label>
                                        <select id="cmsAuthorAvatar" class="form-select form-select-sm">
                                            ${h.map((e,n)=>`<option value="${t(e)}">Avatar Preset ${n+1}</option>`).join(``)}
                                        </select>
                                    </div>
                                    <div class="mb-3">
                                        <label for="cmsAuthorBio" class="form-label fs-12 fw-semibold">Short Bio</label>
                                        <textarea id="cmsAuthorBio" class="form-control fs-13" rows="3"></textarea>
                                    </div>
                                    <button type="submit" class="btn btn-primary btn-sm rounded-pill w-100">Save Author Profile</button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `,i(n),n.querySelectorAll(`[data-studio-tab]`).forEach(e=>{e.addEventListener(`click`,()=>{v=e.getAttribute(`data-studio-tab`)||`editor`,T()})}),n.querySelector(`#cmsOpenMediaFromEditorBtn`)?.addEventListener(`click`,()=>{v=`media`,T()}),n.querySelector(`#cmsPostSelector`)?.addEventListener(`change`,e=>{_=e.target.value,S=!1,T()});let D=n.querySelector(`#cmsTitle`),O=n.querySelector(`#cmsSlug`),k=n.querySelector(`#cmsContentMarkdown`),A=n.querySelector(`#cmsExcerpt`),j=n.querySelector(`#cmsSeoTitle`),M=n.querySelector(`#cmsSeoDesc`),N=n.querySelector(`#cmsLivePreviewBox`),P=n.querySelector(`#cmsHtmlCodeOutput`),F=n.querySelector(`#cmsWordReadStats`),I=n.querySelector(`#cmsStatus`),L=n.querySelector(`#cmsScheduleWrap`),R=()=>{let e=k?.value||``,t=m(e);N&&(N.innerHTML=t),P&&(P.textContent=t);let r=e.trim()?e.trim().split(/\s+/).filter(Boolean).length:0,i=Math.max(1,Math.ceil(r/200));F&&(F.textContent=`${r} words • ${i} min read`);let a=s(O?.value||D?.value||`untitled-item`),o=n.querySelector(`#cmsSeoCanonicalPreview`),c=n.querySelector(`#cmsSeoTitlePreview`),l=n.querySelector(`#cmsSeoDescPreview`);o&&(o.textContent=`https://xivig.admin/blog/${a}`),c&&(c.textContent=j?.value||D?.value||`Article Headline`),l&&(l.textContent=M?.value||A?.value||`Search snippet description.`)},z=()=>{clearTimeout(x),x=setTimeout(()=>{try{let e={postId:_||``,savedAt:Date.now(),title:D?.value||``,slug:O?.value||``,category:n.querySelector(`#cmsCategory`)?.value||``,tags:n.querySelector(`#cmsTags`)?.value||``,excerpt:A?.value||``,contentMarkdown:k?.value||``};localStorage.setItem(p,JSON.stringify(e));let t=n.querySelector(`#cmsAutosaveIndicator`);t&&(t.innerHTML=`<i class="bi bi-cloud-check-fill me-1 text-success"></i>Autosaved ${new Date().toLocaleTimeString(`en-US`,{hour12:!1,hour:`2-digit`,minute:`2-digit`,second:`2-digit`})}`)}catch{}},350)};R(),D?.addEventListener(`input`,()=>{!S&&O&&!_&&(O.value=s(D.value)),R(),z()}),O?.addEventListener(`input`,()=>{S=!0,R(),z()}),[k,A,j,M,n.querySelector(`#cmsCategory`),n.querySelector(`#cmsTags`)].forEach(e=>{e?.addEventListener(`input`,()=>{R(),z()})}),I?.addEventListener(`change`,()=>{L&&L.classList.toggle(`d-none`,I.value!==`scheduled`)}),n.querySelector(`#cmsFeaturedImage`)?.addEventListener(`input`,e=>{let t=n.querySelector(`#cmsFeaturedPreview`);t&&(t.src=y(e.target.value))}),n.querySelectorAll(`[data-view-mode]`).forEach(e=>{e.addEventListener(`click`,()=>{b=e.getAttribute(`data-view-mode`)||`split`,T()})}),n.querySelectorAll(`[data-md-snippet]`).forEach(e=>{e.addEventListener(`click`,()=>{if(!k)return;let t=e.getAttribute(`data-md-snippet`)||``,n=k.selectionStart||0;k.value=`${k.value.slice(0,n)}\n${t}${k.value.slice(n)}`,R(),z()})}),n.querySelectorAll(`[data-md-wrap]`).forEach(e=>{e.addEventListener(`click`,()=>{if(!k)return;let t=e.getAttribute(`data-md-wrap`)||`**`,n=k.selectionStart||0,r=k.selectionEnd||n,i=k.value.slice(n,r)||`highlighted text`;k.value=`${k.value.slice(0,n)}${t}${i}${t}${k.value.slice(r)}`,R(),z()})}),n.querySelector(`#cmsRestoreAutosaveBtn`)?.addEventListener(`click`,()=>{E&&(D&&(D.value=E.title||``),O&&(O.value=E.slug||``),k&&(k.value=E.contentMarkdown||``),A&&(A.value=E.excerpt||``),R(),n.querySelector(`#cmsAutosaveBanner`)?.remove(),e.toast(`Autosaved draft applied.`,`success`))}),n.querySelector(`#cmsDismissAutosaveBtn`)?.addEventListener(`click`,()=>{localStorage.removeItem(p),n.querySelector(`#cmsAutosaveBanner`)?.remove()}),n.querySelector(`#cmsArticleForm`)?.addEventListener(`submit`,t=>{t.preventDefault();try{let t=k?.value||``,r=a({id:_||void 0,title:D?.value,slug:O?.value,category:n.querySelector(`#cmsCategory`)?.value,tags:n.querySelector(`#cmsTags`)?.value,status:I?.value,scheduledAt:n.querySelector(`#cmsScheduledAt`)?.value,authorId:n.querySelector(`#cmsAuthorId`)?.value,featuredImage:n.querySelector(`#cmsFeaturedImage`)?.value,excerpt:A?.value,contentMarkdown:t,contentHtml:m(t),revisionNote:n.querySelector(`#cmsRevisionNote`)?.value,seo:{title:j?.value||D?.value,description:M?.value||A?.value}});localStorage.removeItem(p),_=r.id,e.toast(`Article "${r.title}" saved (${r.status}).`,`success`),T()}catch(t){e.toast(t.message||`Unable to save article.`,`error`)}}),n.querySelector(`#cmsStudioDeleteBtn`)?.addEventListener(`click`,async()=>{(await e.confirm(`Delete current article?`,`This permanently removes the article and its revision log.`))?.isConfirmed&&_&&(f(_),_=``,e.toast(`Article removed.`,`success`),T())}),n.querySelectorAll(`[data-restore-rev]`).forEach(t=>{t.addEventListener(`click`,()=>{try{let n=t.getAttribute(`data-restore-rev`);l(_,n),v=`editor`,e.toast(`Revision restored into editor.`,`success`),T()}catch(t){e.toast(t.message||`Unable to restore revision.`,`error`)}})});let B=n.querySelector(`#cmsWebpQuality`),V=n.querySelector(`#cmsQualityVal`);B?.addEventListener(`input`,()=>{V&&(V.textContent=`${B.value}%`)}),n.querySelector(`#cmsMediaFileInput`)?.addEventListener(`change`,async t=>{let r=t.target.files?.[0];if(!r)return;let i=n.querySelector(`#cmsOptimizeResult`);try{let t=Number(B?.value||82)/100,a=await w(r,t,1200),o=n.querySelector(`#cmsMediaTitleInput`)?.value?.trim()||r.name.replace(/\.[^.]+$/,``),s=d({title:o,url:a.url,mime:a.mime,width:a.width,height:a.height,sizeKb:a.sizeKb,optimized:!0});i&&(i.classList.remove(`d-none`),i.innerHTML=`<strong class="text-success">Optimized to WebP!</strong><br>Dimensions: ${a.width}x${a.height}<br>Size: ${a.originalKb} KB &rarr; ${a.sizeKb} KB (${a.savedPct}% smaller)`),e.toast(`"${s.title}" compressed & added to library.`,`success`),setTimeout(()=>T(),600)}catch{e.toast(`Could not process image file.`,`error`)}}),n.querySelectorAll(`[data-pick-media]`).forEach(t=>{t.addEventListener(`click`,()=>{let r=t.getAttribute(`data-pick-media`);if(_){let e=u().posts.find(e=>e.id===_);e&&a({...e,featuredImage:r,revisionNote:`Updated featured image from Media Library`})}v=`editor`,e.toast(`Featured image selected.`,`success`),T();let i=n.querySelector(`#cmsFeaturedImage`),o=n.querySelector(`#cmsFeaturedPreview`);i&&r&&(i.value=r),o&&r&&(o.src=y(r))})}),n.querySelectorAll(`[data-edit-author]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-edit-author`),r=u().authors.find(e=>e.id===t);r&&(n.querySelector(`#cmsEditAuthorId`).value=r.id,n.querySelector(`#cmsAuthorName`).value=r.name,n.querySelector(`#cmsAuthorRole`).value=r.role,n.querySelector(`#cmsAuthorBio`).value=r.bio||``,n.querySelector(`#cmsAuthorFormTitle`).textContent=`Edit Author: ${r.name}`)})}),n.querySelector(`#cmsAuthorForm`)?.addEventListener(`submit`,t=>{t.preventDefault();try{let t=o({id:n.querySelector(`#cmsEditAuthorId`)?.value||void 0,name:n.querySelector(`#cmsAuthorName`)?.value,role:n.querySelector(`#cmsAuthorRole`)?.value,avatar:n.querySelector(`#cmsAuthorAvatar`)?.value,bio:n.querySelector(`#cmsAuthorBio`)?.value});e.toast(`Author "${t.name}" saved.`,`success`),T()}catch(t){e.toast(t.message||`Author save failed.`,`error`)}})};T()}export{b as initBlogListPage,x as initBlogStudioPage};