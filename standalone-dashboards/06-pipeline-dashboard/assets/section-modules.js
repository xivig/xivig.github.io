import e from"./vendor-apexcharts.js";import{t}from"./sweet-alert.js";import{t as n}from"./security.js";import{r}from"./cms-assets.js";import{t as i}from"./rounded-select.js";import{n as a,t as o}from"./lms-certificate.js";import{M as s,P as c,S as l,V as u,g as d,l as f,m as p,u as m}from"./cms-store.js";import{_ as h,b as g,n as _,t as v,y}from"./apps-store.js";import{PROJECT_STATUSES as b,daysUntilDate as x,deadlineBadge as S,exportProjectsCsv as C,getBudgetMetrics as w,priorityBadge as T,statusBadge as E}from"./projects-ui.js";function D(){let e=document.documentElement.getAttribute(`data-bs-theme`)===`dark`;return{dark:e,muted:e?`#94A3B8`:`#64748B`,text:e?`#F3F4F6`:`#0F172A`,grid:e?`rgba(255, 255, 255, 0.08)`:`#E2E8F0`,surface:e?`#14161D`:`#FFFFFF`}}function O(t,n){if(!t)return null;let r=null,i=()=>{r&&r.destroy(),r=new e(t,n(D())),r.render()};return window.addEventListener(`themeChanged`,i),i(),r}function k(){let e=document.getElementById(`blogCategoriesRoot`);if(!e)return;let r=[{name:`Architecture`,desc:`Design systems, layout architecture, and token standards.`,color:`primary`},{name:`Engineering`,desc:`Frontend performance, Vite bundling, and runtime optimization.`,color:`info`},{name:`Security`,desc:`XSS sanitization, CSP headers, and RBAC permission boundaries.`,color:`success`},{name:`Releases`,desc:`Product changelogs, canary rollouts, and migration guides.`,color:`warning`}],i=``,a=()=>{let o=d().posts||[],s=new Map;r.forEach(e=>s.set(e.name,{...e,count:0,views:0})),o.forEach(e=>{let t=e.category||`General`,n=s.get(t)||{name:t,desc:`Curated editorial topic.`,color:`primary`,count:0,views:0};n.count+=1,n.views+=Number(e.views||0),s.set(t,n)});let c=Array.from(s.values()).filter(e=>!i.trim()||`${e.name} ${e.desc}`.toLowerCase().includes(i.trim().toLowerCase()));e.innerHTML=`
            <div class="row g-4 mb-4">
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">ACTIVE TOPICS</span><div class="stat-card__icon stat-card__icon--primary"><i class="bi bi-tags"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${s.size}</h3><div class="stat-card__label">Editorial taxonomies</div></div></div></div></div>
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">TOTAL POSTS</span><div class="stat-card__icon stat-card__icon--emerald"><i class="bi bi-journal-check"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${o.length}</h3><div class="stat-card__label">Categorized articles</div></div></div></div></div>
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">TOP TOPIC</span><div class="stat-card__icon stat-card__icon--cyan"><i class="bi bi-fire"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${n(c[0]?.name||`Engineering`)}</h3><div class="stat-card__label">Highest reader engagement</div></div></div></div></div>
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">AVG READS</span><div class="stat-card__icon stat-card__icon--warning"><i class="bi bi-eye"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${o.length?Math.round(o.reduce((e,t)=>e+Number(t.views||0),0)/o.length).toLocaleString():`0`}</h3><div class="stat-card__label">Views per article</div></div></div></div></div>
            </div>

            <div class="card card-box border rounded-4 p-4">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                    <div class="input-group input-group-sm" style="max-width: 280px;">
                        <span class="input-group-text"><i class="bi bi-search"></i></span>
                        <input type="search" id="blogCatSearch" class="form-control" placeholder="Filter categories..." value="${n(i)}">
                    </div>
                    <form id="blogCatAddForm" class="d-flex gap-2">
                        <input type="text" id="blogCatNewName" class="form-control form-control-sm" placeholder="New topic name..." required style="max-width: 190px;">
                        <button type="submit" class="btn btn-primary btn-sm rounded-pill px-3 text-nowrap"><i class="bi bi-plus-lg me-1"></i>Add Category</button>
                    </form>
                </div>
                <div class="row g-3">
                    ${c.map(e=>`
                        <div class="col-md-6 col-xl-4">
                            <div class="card border rounded-4 p-3 h-100 shadow-none">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <span class="badge bg-${e.color}-subtle text-${e.color} rounded-pill px-3 py-1 fw-bold">${n(e.name)}</span>
                                    <span class="extra-small fw-semibold text-muted">${e.count} posts</span>
                                </div>
                                <p class="text-muted small mb-3">${n(e.desc)}</p>
                                <div class="mt-auto d-flex justify-content-between align-items-center pt-2 border-top extra-small">
                                    <span class="text-muted"><i class="bi bi-bar-chart me-1"></i>${e.views.toLocaleString()} views</span>
                                    <a href="blog-list.html" class="fw-semibold text-primary text-decoration-none">Browse Posts <i class="bi bi-arrow-right ms-1"></i></a>
                                </div>
                            </div>
                        </div>
                    `).join(``)}
                </div>
            </div>
        `;let l=e.querySelector(`#blogCatSearch`);l&&l.addEventListener(`input`,t=>{i=t.target.value,a(),e.querySelector(`#blogCatSearch`)?.focus()}),e.querySelector(`#blogCatAddForm`)?.addEventListener(`submit`,n=>{n.preventDefault();let i=e.querySelector(`#blogCatNewName`)?.value.trim();i&&(r.push({name:i,desc:`Custom editorial taxonomy category.`,color:`primary`}),t.toast(`Category "${i}" added.`,`success`),a())})};a()}function A(){let e=document.getElementById(`blogAuthorsRoot`);if(!e)return;let i=()=>{let a=d(),o=a.authors||[],s=a.posts||[];e.innerHTML=`
            <div class="row g-4 mb-4">
                ${o.map(e=>{let t=s.filter(t=>t.authorId===e.id).length,i=s.filter(t=>t.authorId===e.id).reduce((e,t)=>e+Number(t.views||0),0);return`
                    <div class="col-md-6 col-xl-4">
                        <div class="card card-box border rounded-4 p-4 h-100 d-flex flex-column">
                            <div class="d-flex align-items-center gap-3 mb-3">
                                <img src="${n(r(e.avatar,`avatar-01.jpg`))}" alt="${n(e.name)}" class="rounded-circle object-fit-cover border" width="56" height="56">
                                <div class="min-w-0">
                                    <h3 class="h6 fw-bold text-main mb-0 text-truncate">${n(e.name)}</h3>
                                    <div class="extra-small text-primary fw-semibold text-truncate">${n(e.role)}</div>
                                </div>
                            </div>
                            <p class="text-muted small mb-3 flex-grow-1">${n(e.bio)}</p>
                            <div class="d-flex justify-content-between align-items-center pt-3 border-top extra-small">
                                <span class="badge bg-secondary-subtle text-main rounded-pill">${t} articles</span>
                                <span class="text-muted fw-semibold">${i.toLocaleString()} total reads</span>
                            </div>
                        </div>
                    </div>`}).join(``)}
            </div>

            <div class="card card-box border rounded-4 p-4">
                <h2 class="h6 fw-bold text-main mb-3">Add Editorial Contributor</h2>
                <form id="blogAuthorAddForm" class="row g-3 align-items-end">
                    <div class="col-md-3">
                        <label class="form-label" for="authorNameInput">Full Name</label>
                        <input type="text" id="authorNameInput" class="form-control form-control-sm" placeholder="Jordan Blake" required>
                    </div>
                    <div class="col-md-3">
                        <label class="form-label" for="authorRoleInput">Editorial Role</label>
                        <input type="text" id="authorRoleInput" class="form-control form-control-sm" placeholder="Staff Technical Writer" required>
                    </div>
                    <div class="col-md-4">
                        <label class="form-label" for="authorBioInput">Short Bio</label>
                        <input type="text" id="authorBioInput" class="form-control form-control-sm" placeholder="Writes on frontend engineering and accessibility.">
                    </div>
                    <div class="col-md-2">
                        <button type="submit" class="btn btn-primary btn-sm rounded-pill w-100">Add Author</button>
                    </div>
                </form>
            </div>
        `,e.querySelector(`#blogAuthorAddForm`)?.addEventListener(`submit`,n=>{n.preventDefault();let r=e.querySelector(`#authorNameInput`)?.value.trim(),a=e.querySelector(`#authorRoleInput`)?.value.trim(),s=e.querySelector(`#authorBioInput`)?.value.trim();if(!r||!a)return;let l=CMS_AVATAR_OPTIONS[o.length%CMS_AVATAR_OPTIONS.length];c({name:r,role:a,bio:s,avatar:l}),t.toast(`Added contributor "${r}".`,`success`),i()})};i()}function j(){let e=document.getElementById(`blogTrafficTrendChart`),t=document.getElementById(`blogSourcesDonutChart`);if(!e&&!t)return;let n=(d().posts||[]).filter(e=>e.status===`published`),r=[...n].sort((e,t)=>Number(t.views||0)-Number(e.views||0)).slice(0,7),i=new Map;n.forEach(e=>i.set(e.category||`Uncategorized`,(i.get(e.category||`Uncategorized`)||0)+1));let a=Array.from(i.entries()).sort((e,t)=>t[1]-e[1]);e&&r.length===0&&(e.innerHTML=`<div class="text-center text-muted py-5">Publish articles to see readership performance.</div>`),t&&a.length===0&&(t.innerHTML=`<div class="text-center text-muted py-5">Publish articles to see topic distribution.</div>`),r.length>0&&O(e,e=>({series:[{name:`Article reads`,data:r.map(e=>Number(e.views||0))}],chart:{type:`bar`,height:300,toolbar:{show:!1},background:`transparent`,fontFamily:`Inter, sans-serif`},colors:[`#6556DD`],plotOptions:{bar:{horizontal:!0,borderRadius:5,barHeight:`58%`,distributed:!0}},dataLabels:{enabled:!0,formatter:e=>Number(e).toLocaleString(),style:{colors:[e.text]}},xaxis:{categories:r.map(e=>e.title.length>32?`${e.title.slice(0,29)}…`:e.title),labels:{style:{colors:e.muted}}},yaxis:{labels:{style:{colors:e.text}}},grid:{borderColor:e.grid,strokeDashArray:4},legend:{show:!1},tooltip:{theme:e.dark?`dark`:`light`}})),a.length>0&&O(t,e=>({series:a.map(([,e])=>e),labels:a.map(([e])=>e),chart:{type:`donut`,height:260,background:`transparent`,fontFamily:`Inter, sans-serif`},colors:[`#4059E8`,`#0EA5E9`,`#8B5CF6`,`#10B981`],stroke:{width:2,colors:[e.surface]},legend:{position:`bottom`,labels:{colors:e.text}},dataLabels:{enabled:!1},tooltip:{theme:e.dark?`dark`:`light`}}))}function M(){let e=document.getElementById(`courseCatalogRoot`);if(!e)return;let a=`all`,o=`all`,c=`all`,u=``,m=()=>{let h=d(),g=h.courses||[],_=new Map((h.instructors||[]).map(e=>[e.id,e])),v=Array.from(new Set(g.map(e=>e.category).filter(Boolean))),y=u.trim().toLowerCase(),b=g.filter(e=>{if(a!==`all`&&e.level!==a||o!==`all`&&(e.status||`published`)!==o||c!==`all`&&e.category!==c)return!1;let t=_.get(e.instructorId);return!(y&&!`${e.title} ${e.category} ${e.level} ${t?.name||``}`.toLowerCase().includes(y))}),x=g.filter(e=>(e.status||`published`)===`published`).length,S=g.filter(e=>e.status===`draft`).length,C=g.filter(e=>e.status===`archived`).length;e.innerHTML=`
            <section class="card border rounded-4 p-4 p-lg-5 mb-4" style="background:linear-gradient(120deg, var(--bg-subtle), var(--card-bg));">
                <div class="d-flex flex-wrap justify-content-between align-items-end gap-3">
                    <div><span class="small fw-bold text-primary text-uppercase">ADMIN CATALOG</span><h2 class="h3 fw-bold text-main mt-2 mb-1">Course portfolio</h2><p class="text-muted mb-0">Publish, clone, archive, and launch curriculum edits from one admin catalog.</p></div>
                    <div class="d-flex flex-wrap gap-2">
                        <a href="course-instructors.html" class="btn btn-outline-primary rounded-pill px-3"><i class="bi bi-person-badge me-1"></i>Instructors</a>
                        <a href="course-studio.html?tab=builder" class="btn btn-primary rounded-pill px-4"><i class="bi bi-plus-lg me-1"></i>Create course</a>
                    </div>
                </div>
                <div class="row g-3 mt-3">
                    <div class="col-6 col-lg-3"><div class="border rounded-4 bg-body p-3"><span class="small text-muted d-block">All courses</span><strong class="fs-4">${g.length}</strong></div></div>
                    <div class="col-6 col-lg-3"><div class="border rounded-4 bg-body p-3"><span class="small text-muted d-block">Published</span><strong class="fs-4 text-success">${x}</strong></div></div>
                    <div class="col-6 col-lg-3"><div class="border rounded-4 bg-body p-3"><span class="small text-muted d-block">Drafts</span><strong class="fs-4 text-warning">${S}</strong></div></div>
                    <div class="col-6 col-lg-3"><div class="border rounded-4 bg-body p-3"><span class="small text-muted d-block">Archived</span><strong class="fs-4 text-secondary">${C}</strong></div></div>
                </div>
            </section>

            <section class="card card-box border rounded-4 p-3 mb-4">
                <div class="row g-2 align-items-center">
                    <div class="col-lg-5"><div class="input-group input-group-sm"><span class="input-group-text"><i class="bi bi-search"></i></span><input type="search" id="catCourseSearch" class="form-control" placeholder="Search course, topic, or instructor..." value="${n(u)}" aria-label="Search course portfolio"></div></div>
                    <div class="col-6 col-lg-2"><select id="catCourseCategoryFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter by discipline"><option value="all" ${c===`all`?`selected`:``}>All disciplines</option>${v.map(e=>`<option value="${n(e)}" ${c===e?`selected`:``}>${n(e)}</option>`).join(``)}</select></div>
                    <div class="col-6 col-lg-3"><select id="catCourseStatusFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter by publication status"><option value="all" ${o===`all`?`selected`:``}>All publication states</option>${[[`published`,`Published`],[`draft`,`Draft`],[`archived`,`Archived`]].map(([e,t])=>`<option value="${e}" ${o===e?`selected`:``}>${t}</option>`).join(``)}</select></div>
                    <div class="col-6 col-lg-2"><select id="catCourseLevelFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter by difficulty"><option value="all" ${a===`all`?`selected`:``}>All levels</option>${[`Beginner`,`Intermediate`,`Advanced`,`All Levels`].map(e=>`<option value="${e}" ${a===e?`selected`:``}>${e}</option>`).join(``)}</select></div>
                </div>
            </section>

            <div class="row g-4" aria-live="polite">
                ${b.map(e=>{let t=_.get(e.instructorId),i=(h.enrollments||[]).filter(t=>t.courseId===e.id&&t.status!==`cancelled`).length,a=e.status||`published`,o=a===`published`?`bg-success-subtle text-success`:a===`draft`?`bg-warning-subtle text-warning`:`bg-secondary-subtle text-secondary`,s=a===`published`?`draft`:`published`,c=a===`published`?`Unpublish`:`Publish`;return`
                    <div class="col-md-6 col-xl-4">
                        <div class="card card-box p-0 border rounded-4 overflow-hidden h-100 d-flex flex-column">
                            <img src="${n(r(e.coverImage,`gallery-item-01.jpg`))}" alt="${n(e.title)}" class="w-100 object-fit-cover" style="height: 170px;">
                            <div class="p-4 d-flex flex-column flex-grow-1">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <span class="badge bg-primary-subtle text-primary rounded-pill">${n(e.category)}</span>
                                    <span class="badge rounded-pill ${o}">${n(a)}</span>
                                </div>
                                <h3 class="h6 fw-bold text-main mb-2">${n(e.title)}</h3>
                                <p class="text-muted small mb-3 flex-grow-1">${n(e.description||e.summary||``)}</p>
                                <div class="d-flex align-items-center gap-2 mb-3">
                                    <img src="${n(r(t?.avatar,`avatar-jane.jpg`))}" alt="${n(t?.name||`Instructor`)}" class="rounded-circle object-fit-cover" width="26" height="26">
                                    <span class="extra-small fw-semibold text-main">${n(t?.name||`XIVIG Faculty`)}</span>
                                    <span class="extra-small text-muted ms-auto"><i class="bi bi-people text-primary me-1"></i>${i} learners</span>
                                </div>
                                <div class="d-flex flex-wrap gap-2 pt-3 border-top">
                                    <a href="course-studio.html?id=${encodeURIComponent(e.id)}&amp;tab=builder" class="btn btn-primary btn-sm rounded-pill flex-grow-1"><i class="bi bi-pencil-square me-1"></i>Manage</a>
                                    <button type="button" class="btn btn-outline-primary btn-sm rounded-pill" data-cat-status="${n(e.id)}|${s}" title="${c}">${c}</button>
                                    <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill" data-cat-duplicate="${n(e.id)}" title="Clone course" aria-label="Duplicate ${n(e.title)}"><i class="bi bi-copy"></i></button>
                                    <button type="button" class="btn btn-outline-danger btn-sm rounded-pill" data-cat-delete="${n(e.id)}" title="Delete course" aria-label="Delete ${n(e.title)}"><i class="bi bi-trash"></i></button>
                                    ${a===`published`?`<a href="academy-course.html?slug=${encodeURIComponent(e.slug||l(e.title))}" class="btn btn-outline-secondary btn-sm rounded-pill" title="Open public course page" aria-label="Preview ${n(e.title)}"><i class="bi bi-box-arrow-up-right"></i></a>`:``}
                                </div>
                            </div>
                        </div>
                    </div>`}).join(``)||`
                <div class="col-12">
                    <div class="card card-box border rounded-4 p-5 text-center">
                        <p class="text-muted mb-3">No courses match the selected filters.</p>
                        <div><button type="button" id="catClearFiltersBtn" class="btn btn-outline-primary btn-sm rounded-pill px-4">Reset filters</button></div>
                    </div>
                </div>`}
            </div>
        `,i(e);let w=e.querySelector(`#catCourseSearch`);w&&w.addEventListener(`input`,t=>{u=t.target.value,m();let n=e.querySelector(`#catCourseSearch`);n?.focus(),n?.setSelectionRange(u.length,u.length)}),e.querySelector(`#catCourseCategoryFilter`)?.addEventListener(`change`,e=>{c=e.target.value,m()}),e.querySelector(`#catCourseStatusFilter`)?.addEventListener(`change`,e=>{o=e.target.value,m()}),e.querySelector(`#catCourseLevelFilter`)?.addEventListener(`change`,e=>{a=e.target.value,m()}),e.querySelector(`#catClearFiltersBtn`)?.addEventListener(`click`,()=>{a=`all`,o=`all`,c=`all`,u=``,m()}),e.querySelectorAll(`[data-cat-status]`).forEach(e=>e.addEventListener(`click`,()=>{let[n,r]=e.dataset.catStatus.split(`|`);try{let e=s(n,r);t.toast(`"${e.title}" marked ${e.status}.`,`success`),m()}catch(e){t.toast(e.message||`Status update failed.`,`error`)}})),e.querySelectorAll(`[data-cat-duplicate]`).forEach(e=>e.addEventListener(`click`,()=>{try{let n=p(e.dataset.catDuplicate);t.toast(`Created draft copy "${n.title}".`,`success`),m()}catch(e){t.toast(e.message||`Could not clone course.`,`error`)}})),e.querySelectorAll(`[data-cat-delete]`).forEach(e=>e.addEventListener(`click`,async()=>{let n=g.find(t=>t.id===e.dataset.catDelete);if((await t.confirm(`Delete course?`,`Remove "${n?.title||`this course`}" and its enrollment records?`))?.isConfirmed)try{f(e.dataset.catDelete),t.toast(`Course "${n?.title||``}" deleted.`,`success`),m()}catch(e){t.toast(e.message||`Could not delete course.`,`error`)}}))};m(),window.addEventListener(`xivig:cms-change`,m)}function N(){let e=document.getElementById(`courseInstructorsRoot`);e&&a(e,{showHeader:!0})}function P(){let e=document.getElementById(`courseStudentsRoot`);if(!e)return;let r=``,a=``,s=`all`,c=`all`,l=e=>{let t=String(e??``);return`"${(/^[=+\-@\t\r]/.test(t)?`'${t}`:t).replace(/"/g,`""`)}"`},f=()=>{let p=d(),h=p.courses||[],g=new Map(h.map(e=>[e.id,e])),_=new Map((p.instructors||[]).map(e=>[e.id,e])),v=p.enrollments||[],y=v.find(e=>e.id===r),b=v.filter(e=>s!==`all`&&e.status!==s||c!==`all`&&e.courseId!==c?!1:`${e.name} ${e.email} ${g.get(e.courseId)?.title||``}`.toLowerCase().includes(a.toLowerCase())),x={active:v.filter(e=>e.status===`active`).length,requests:v.filter(e=>e.status===`requested`).length,completed:v.filter(e=>e.status===`completed`).length,certificates:v.filter(e=>!!e.certificateId).length};e.innerHTML=`<div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4"><div><span class="text-primary fw-semibold small text-uppercase">Learning operations</span><h2 class="h3 fw-bold text-main mt-1 mb-1">Learners &amp; enrollments</h2><p class="text-muted mb-0">Review enrollment requests, approve learners, update progress, and issue certificates.</p></div><div class="d-flex flex-wrap gap-2"><button type="button" id="exportEnrollmentsCsv" class="btn btn-outline-secondary rounded-pill px-3"><i class="bi bi-download me-1"></i>Export CSV</button><a href="course-studio.html?tab=builder" class="btn btn-outline-primary rounded-pill px-3"><i class="bi bi-plus-lg me-1"></i>Manage courses</a></div></div>
            <div class="row g-3 mb-4">${[[`Active learners`,x.active,`success`],[`New requests`,x.requests,`info`],[`Completed`,x.completed,`primary`],[`Certificates`,x.certificates,`warning`]].map(([e,t,n])=>`<div class="col-6 col-xl-3"><div class="card card-box border rounded-4 h-100"><div class="card-body py-3"><span class="small text-muted">${e}</span><div class="fs-4 fw-bold text-${n}">${t}</div></div></div></div>`).join(``)}</div>
            <div class="row g-4 align-items-start"><div class="col-xl-8"><section class="card card-box border rounded-4 overflow-hidden"><div class="card-header bg-transparent d-flex flex-wrap justify-content-between align-items-center gap-3 px-4 py-3"><div><h3 class="h6 fw-bold mb-1">Enrollment registry</h3><p class="small text-muted mb-0">${b.length} of ${v.length} learner records</p></div><div class="d-flex flex-wrap gap-2"><select id="enrollmentCourseFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter by course"><option value="all" ${c===`all`?`selected`:``}>All courses</option>${h.map(e=>`<option value="${n(e.id)}" ${c===e.id?`selected`:``}>${n(e.title.slice(0,32))}</option>`).join(``)}</select><select id="enrollmentStatusFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter enrollments"><option value="all" ${s===`all`?`selected`:``}>All statuses</option>${[`requested`,`active`,`paused`,`completed`,`cancelled`].map(e=>`<option value="${e}" ${s===e?`selected`:``}>${e[0].toUpperCase()+e.slice(1)}</option>`).join(``)}</select><input id="enrollmentSearch" class="form-control form-control-sm" type="search" placeholder="Search learners" value="${n(a)}" aria-label="Search learners"></div></div><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr><th class="ps-4">Learner</th><th>Course</th><th>Status</th><th>Progress</th><th>Assessment</th><th>Certificate</th><th class="text-end pe-4">Actions</th></tr></thead><tbody>${b.map(e=>`<tr><td class="ps-4"><div class="fw-semibold text-main">${n(e.name)}</div><div class="small text-muted">${n(e.email)}</div></td><td class="small">${n(g.get(e.courseId)?.title||`Course removed`)}</td><td><span class="badge rounded-pill ${e.status===`completed`?`bg-success-subtle text-success`:e.status===`active`?`bg-primary-subtle text-primary`:e.status===`requested`?`bg-info-subtle text-info`:`bg-secondary-subtle text-secondary`}">${n(e.status)}</span></td><td><div class="d-flex align-items-center gap-2"><div class="progress flex-grow-1" style="min-width:70px;height:6px"><div class="progress-bar ${e.progress===100?`bg-success`:`bg-primary`}" style="width:${e.progress}%"></div></div><span class="small fw-semibold">${e.progress}%</span></div></td><td class="small">${e.score===null||e.score===void 0?`—`:`${e.score}%`}</td><td class="small">${e.certificateId?`<button type="button" class="btn btn-link btn-sm p-0 text-success text-decoration-none" data-enrollment-cert="${n(e.id)}" title="${n(e.certificateId)}"><i class="bi bi-award me-1"></i>Issued</button>`:`—`}</td><td class="text-end pe-4 text-nowrap">${e.status===`requested`||e.status===`paused`?`<button type="button" class="btn btn-sm btn-outline-success rounded-pill me-1" data-enrollment-approve="${n(e.id)}" title="Approve enrollment">Approve</button>`:e.status===`active`?`<button type="button" class="btn btn-sm btn-outline-primary rounded-pill me-1" data-enrollment-complete="${n(e.id)}" title="Complete and issue certificate">Complete</button>`:``}<button type="button" class="btn btn-sm btn-outline-primary rounded-pill me-1" data-enrollment-edit="${n(e.id)}" aria-label="Edit ${n(e.name)}"><i class="bi bi-pencil"></i></button><button type="button" class="btn btn-sm btn-outline-danger rounded-pill" data-enrollment-delete="${n(e.id)}" aria-label="Delete enrollment for ${n(e.name)}"><i class="bi bi-trash"></i></button></td></tr>`).join(``)||`<tr><td colspan="7" class="text-center text-muted py-5">No enrollments match this view. <button type="button" id="resetEnrollmentFilters" class="btn btn-link btn-sm px-1">Reset filters</button></td></tr>`}</tbody></table></div></section></div>
            <div class="col-xl-4"><section class="card card-box border rounded-4"><div class="card-header bg-transparent py-3 px-4"><h3 class="h6 fw-bold mb-0">${y?`Edit learner record`:`Add enrollment`}</h3></div><div class="card-body p-4"><form id="enrollmentForm" class="d-grid gap-3"><input type="hidden" name="id" value="${n(y?.id||``)}"><div><label class="form-label" for="learnerName">Learner name</label><input class="form-control" id="learnerName" name="name" maxlength="80" value="${n(y?.name||``)}" required></div><div><label class="form-label" for="learnerEmail">Email</label><input class="form-control" id="learnerEmail" name="email" type="email" maxlength="160" value="${n(y?.email||``)}" required></div><div><label class="form-label" for="learnerCourse">Course</label><select class="form-select" id="learnerCourse" name="courseId" required>${h.map(e=>`<option value="${n(e.id)}" ${y?.courseId===e.id?`selected`:``}>${n(e.title)}</option>`).join(``)}</select></div><div><label class="form-label" for="learnerStatus">Enrollment status</label><select class="form-select" id="learnerStatus" name="status">${[`requested`,`active`,`paused`,`completed`,`cancelled`].map(e=>`<option value="${e}" ${(y?.status||`requested`)===e?`selected`:``}>${e[0].toUpperCase()+e.slice(1)}</option>`).join(``)}</select></div><div class="row g-2"><div class="col-6"><label class="form-label" for="learnerProgress">Progress (%)</label><input class="form-control" id="learnerProgress" name="progress" type="number" min="0" max="100" value="${Number(y?.progress)||0}"></div><div class="col-6"><label class="form-label" for="learnerScore">Assessment (%)</label><input class="form-control" id="learnerScore" name="score" type="number" min="0" max="100" value="${y?.score??``}"></div></div><div><label class="form-label" for="learnerCertificate">Certificate ID</label><input class="form-control" id="learnerCertificate" name="certificateId" maxlength="48" value="${n(y?.certificateId||``)}" placeholder="Issued automatically on completion"></div><div class="d-flex gap-2"><button type="submit" class="btn btn-primary rounded-pill px-4">${y?`Save learner`:`Add enrollment`}</button>${y?`<button type="button" id="cancelEnrollmentEdit" class="btn btn-outline-secondary rounded-pill">Cancel</button>`:``}</div></form><p class="small text-muted mt-3 mb-0">Enrollment records and certificates are stored in this browser CMS demo.</p></div></section></div></div>`,i(e),e.querySelector(`#enrollmentCourseFilter`)?.addEventListener(`change`,e=>{c=e.target.value,f()}),e.querySelector(`#enrollmentStatusFilter`)?.addEventListener(`change`,e=>{s=e.target.value,f()}),e.querySelector(`#enrollmentSearch`)?.addEventListener(`input`,t=>{a=t.target.value,f();let n=e.querySelector(`#enrollmentSearch`);n?.focus(),n?.setSelectionRange(a.length,a.length)}),e.querySelector(`#resetEnrollmentFilters`)?.addEventListener(`click`,()=>{a=``,s=`all`,c=`all`,f()}),e.querySelector(`#cancelEnrollmentEdit`)?.addEventListener(`click`,()=>{r=``,f()}),e.querySelector(`#learnerStatus`)?.addEventListener(`change`,t=>{if(t.target.value===`completed`){let t=e.querySelector(`#learnerProgress`);t&&(t.value=`100`)}}),e.querySelector(`#exportEnrollmentsCsv`)?.addEventListener(`click`,()=>{let e=[[`Learner Name`,`Email`,`Course`,`Status`,`Progress (%)`,`Score (%)`,`Certificate ID`],...b.map(e=>[e.name,e.email,g.get(e.courseId)?.title||e.courseId,e.status,e.progress,e.score??``,e.certificateId||``])].map(e=>e.map(l).join(`,`)).join(`\r
`),t=URL.createObjectURL(new Blob([e],{type:`text/csv;charset=utf-8`})),n=document.createElement(`a`);n.href=t,n.download=`xivig-academy-enrollments.csv`,n.click(),URL.revokeObjectURL(t)}),e.querySelector(`#enrollmentForm`)?.addEventListener(`submit`,e=>{e.preventDefault();let n=new FormData(e.currentTarget);try{let e=u({id:n.get(`id`),name:n.get(`name`),email:n.get(`email`),courseId:n.get(`courseId`),status:n.get(`status`),progress:n.get(`progress`),score:n.get(`score`),certificateId:n.get(`certificateId`)});r=``,t.toast(`Enrollment for ${e.name} saved.`,`success`),f()}catch(e){t.toast(e.message||`Enrollment could not be saved.`,`error`)}}),e.querySelectorAll(`[data-enrollment-approve]`).forEach(e=>e.addEventListener(`click`,()=>{let n=v.find(t=>t.id===e.dataset.enrollmentApprove);if(!n)return;let r=u({...n,status:`active`});t.toast(`${r.name} approved and activated.`,`success`),f()})),e.querySelectorAll(`[data-enrollment-complete]`).forEach(e=>e.addEventListener(`click`,()=>{let n=v.find(t=>t.id===e.dataset.enrollmentComplete);if(!n)return;let r=u({...n,status:`completed`,progress:100});t.toast(`Completed "${g.get(r.courseId)?.title||`course`}" & issued ${r.certificateId}.`,`success`),f()})),e.querySelectorAll(`[data-enrollment-cert]`).forEach(e=>e.addEventListener(`click`,()=>{let n=v.find(t=>t.id===e.dataset.enrollmentCert),r=n?g.get(n.courseId):null;n&&r&&(o(r,_.get(r.instructorId),n.name,n.certificateId,n.score),t.toast(`Downloaded certificate ${n.certificateId}.`,`success`))})),e.querySelectorAll(`[data-enrollment-edit]`).forEach(e=>e.addEventListener(`click`,()=>{r=e.dataset.enrollmentEdit,f()})),e.querySelectorAll(`[data-enrollment-delete]`).forEach(e=>e.addEventListener(`click`,async()=>{(await t.confirm(`Delete this enrollment?`,`The learner record will be removed from this course.`))?.isConfirmed&&(m(e.dataset.enrollmentDelete),r===e.dataset.enrollmentDelete&&(r=``),f())}))};f(),window.addEventListener(`xivig:cms-change`,()=>{e.querySelector(`#enrollmentForm`)?.contains(document.activeElement)||f()})}function F(e,t){if(!e)return t;let n=new Date(`${e}T00:00:00`).getTime();return Number.isNaN(n)?t:n}function I(){let e=document.getElementById(`projectTimelineRoot`);if(!e)return;let t=`all`,r=``,i=()=>{let a=g().projects||[],o=r.trim().toLowerCase(),s=a.filter(e=>!(t!==`all`&&e.status!==t||o&&!`${e.name} ${e.client} ${e.category||``}`.toLowerCase().includes(o))),c=Date.now(),l=s.length?Math.min(...s.map(e=>F(e.startDate,c-12096e5))):c-12096e5,u=s.length?Math.max(...s.map(e=>F(e.deadline,c+2592e6))):c+2592e6,d=Math.max(6048e5,u-l),f=Math.max(0,Math.min(100,Math.round((c-l)/d*100))),p=a.flatMap(e=>(e.milestones||[]).filter(e=>!e.done).map(t=>({projectId:e.id,projectName:e.name,status:e.status,title:t.title,dueDate:t.dueDate||e.deadline,daysLeft:x(t.dueDate||e.deadline)}))).sort((e,t)=>String(e.dueDate||``).localeCompare(String(t.dueDate||``))),m=p.filter(e=>e.daysLeft!==null&&e.daysLeft<0).length,h=p.filter(e=>e.daysLeft!==null&&e.daysLeft>=0&&e.daysLeft<=7).length,_=a.length?Math.round(a.reduce((e,t)=>e+y(t).percent,0)/a.length):0;e.innerHTML=`
            <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span class="text-primary fw-semibold small text-uppercase">Delivery schedule</span>
                    <h2 class="h3 fw-bold text-main mt-1 mb-1">Portfolio delivery timeline</h2>
                    <p class="text-muted mb-0">Date-anchored Gantt spans, milestone checkpoints, and upcoming delivery deadlines across all initiatives.</p>
                </div>
                <div class="d-flex flex-wrap gap-2">
                    <a href="project-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-briefcase me-1"></i>Project List</a>
                    <a href="project-reports.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-bar-chart-line me-1"></i>Budget &amp; Reports</a>
                    <a href="project-add.html" class="btn btn-primary btn-sm rounded-pill px-3"><i class="bi bi-plus-lg me-1"></i>New Project</a>
                </div>
            </div>

            <div class="row g-3 mb-4">
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Active Roadmaps</div><div class="fs-22 fw-bold text-main mt-1">${a.length}</div><div class="fs-11 text-muted">${a.filter(e=>e.status===`Active`).length} currently in flight</div></div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Open Milestones</div><div class="fs-22 fw-bold text-primary mt-1">${p.length}</div><div class="fs-11 text-muted">${h} due within 7 days</div></div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Overdue / Flagged</div><div class="fs-22 fw-bold ${m?`text-danger`:`text-success`} mt-1">${m}</div><div class="fs-11 text-muted">${a.filter(e=>e.status===`At Risk`).length} projects at risk</div></div></div></div>
                <div class="col-6 col-xl-3"><div class="card border rounded-4 h-100"><div class="card-body py-3"><div class="fs-12 text-muted">Average Completion</div><div class="fs-22 fw-bold text-success mt-1">${_}%</div><div class="fs-11 text-muted">Across all milestones</div></div></div></div>
            </div>

            <div class="row g-4 align-items-start">
                <div class="col-xl-8">
                    <div class="card card-box border rounded-4 p-4">
                        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                            <div class="d-flex flex-wrap gap-1" role="group" aria-label="Filter timeline by status">
                                ${[`all`,...b].map(e=>`<button type="button" class="btn btn-sm rounded-pill px-3 ${t===e?`btn-primary`:`btn-outline-secondary`}" data-tl-status="${n(e)}">${e===`all`?`All`:n(e)}</button>`).join(``)}
                            </div>
                            <div class="input-group input-group-sm" style="width: 220px;">
                                <span class="input-group-text"><i class="bi bi-search"></i></span>
                                <input type="search" id="prjTimelineSearch" class="form-control" placeholder="Search roadmap..." value="${n(r)}">
                            </div>
                        </div>

                        <div class="d-flex justify-content-between fs-11 text-muted mb-2 px-1">
                            <span>Window Start: <strong>${new Date(l).toISOString().slice(0,10)}</strong></span>
                            <span class="text-primary fw-semibold">Today marker (${f}%)</span>
                            <span>Window End: <strong>${new Date(u).toISOString().slice(0,10)}</strong></span>
                        </div>

                        <div class="d-flex flex-column gap-3">
                            ${s.map(e=>{let t=y(e),r=F(e.startDate,l),i=Math.max(r+2592e5,F(e.deadline,u)),a=Math.max(0,Math.min(88,Math.round((r-l)/d*100))),o=Math.max(12,Math.min(100-a,Math.round((i-r)/d*100))),s=e.status===`Completed`?`bg-success`:e.status===`At Risk`?`bg-danger`:`bg-primary`;return`
                                <div class="p-3 rounded-4 border bg-body">
                                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                        <div class="d-flex flex-wrap align-items-center gap-2">
                                            <a href="project-details.html?id=${encodeURIComponent(e.id)}" class="fw-bold text-main text-decoration-none small">${n(e.name)}</a>
                                            <span class="badge bg-secondary-subtle text-main rounded-pill">${n(e.client)}</span>
                                            ${T(e.priority)}
                                            ${E(e.status)}
                                        </div>
                                        <div class="d-flex align-items-center gap-2 extra-small text-muted">
                                            <span>${n(e.startDate||``)} &rarr; ${n(e.deadline)}</span>
                                            ${S(e)}
                                            <a href="project-edit.html?id=${encodeURIComponent(e.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-0" aria-label="Edit ${n(e.name)}"><i class="bi bi-pencil"></i></a>
                                        </div>
                                    </div>
                                    <div class="position-relative rounded-pill overflow-hidden border" style="height: 24px; background: var(--bg-subtle);">
                                        <div class="position-absolute top-0 bottom-0" style="left: ${f}%; width: 2px; background: var(--bs-warning); z-index: 2; opacity: 0.7;" title="Today"></div>
                                        <div class="position-absolute top-0 bottom-0 rounded-pill d-flex align-items-center px-3 text-white extra-small fw-bold ${s}" style="left: ${a}%; width: ${o}%;">
                                            <span class="text-truncate">${t.completed}/${t.total} milestones (${t.percent}%)</span>
                                        </div>
                                    </div>
                                </div>`}).join(``)||`<p class="text-muted small py-4 text-center mb-0">No initiatives match the current timeline filters.</p>`}
                        </div>
                    </div>
                </div>

                <div class="col-xl-4">
                    <div class="card card-box border rounded-4 p-4">
                        <div class="d-flex justify-content-between align-items-center mb-3">
                            <div>
                                <h3 class="h6 fw-bold text-main mb-0">Upcoming Checkpoints</h3>
                                <small class="text-muted extra-small">Next open milestones across portfolio</small>
                            </div>
                            <span class="badge rounded-pill bg-primary-subtle text-primary">${p.length}</span>
                        </div>
                        <div class="d-flex flex-column gap-2">
                            ${p.slice(0,8).map(e=>`
                                <a href="project-details.html?id=${encodeURIComponent(e.projectId)}" class="p-3 rounded-3 border text-decoration-none d-block" style="background: var(--bg-subtle);">
                                    <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                                        <strong class="small text-main">${n(e.title)}</strong>
                                        <span class="badge rounded-pill ${e.daysLeft!==null&&e.daysLeft<0?`bg-danger-subtle text-danger`:`bg-info-subtle text-info`} fs-11 flex-shrink-0">${n(e.dueDate||`TBD`)}</span>
                                    </div>
                                    <span class="extra-small text-muted d-block">${n(e.projectName)}</span>
                                </a>
                            `).join(``)||`<p class="text-muted small mb-0">All portfolio milestones are complete.</p>`}
                        </div>
                    </div>
                </div>
            </div>
        `,e.querySelector(`#prjTimelineSearch`)?.addEventListener(`input`,t=>{r=t.target.value,i();let n=e.querySelector(`#prjTimelineSearch`);n&&(n.focus(),n.setSelectionRange(n.value.length,n.value.length))}),e.querySelectorAll(`[data-tl-status]`).forEach(e=>e.addEventListener(`click`,()=>{t=e.dataset.tlStatus||`all`,i()}))};i(),window.addEventListener(`xivig:apps-change`,t=>{t.detail?.domain===`projects`&&!e.contains(document.activeElement)&&i()})}function L(){let e=document.getElementById(`projectReportsRoot`);if(!e){document.getElementById(`projectBudgetChart`);return}let r=`all`,i=()=>{let a=g().projects||[],o=r===`all`?a:a.filter(e=>e.status===r),s=o.reduce((e,t)=>e+w(t).allocated,0),c=o.reduce((e,t)=>e+w(t).spent,0),l=Math.max(0,s-c),u=s>0?Math.round(c/s*100):0,d=o.reduce((e,t)=>e+(t.milestones||[]).length,0),f=o.reduce((e,t)=>e+(t.milestones||[]).filter(e=>e.done).length,0),p=d>0?Math.round(f/d*100):0;e.innerHTML=`
            <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span class="text-primary fw-semibold small text-uppercase">Financial &amp; delivery telemetry</span>
                    <h2 class="h3 fw-bold text-main mt-1 mb-1">Project budget &amp; performance reports</h2>
                    <p class="text-muted mb-0">Live portfolio burn metrics, initiative variance analysis, and milestone delivery adherence.</p>
                </div>
                <div class="d-flex flex-wrap gap-2">
                    <a href="project-list.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-briefcase me-1"></i>Project List</a>
                    <a href="project-timeline.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3"><i class="bi bi-calendar-range me-1"></i>Timeline</a>
                    <button type="button" id="prjReportsExportBtn" class="btn btn-outline-primary btn-sm rounded-pill px-3"><i class="bi bi-download me-1"></i>Export CSV Report</button>
                </div>
            </div>

            <div class="row g-3 mb-4">
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">ALLOCATED</span><div class="stat-card__icon stat-card__icon--primary"><i class="bi bi-wallet2"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${h(s)}</h3><div class="stat-card__label">Across ${o.length} initiatives</div></div></div></div></div>
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">UTILIZED</span><div class="stat-card__icon stat-card__icon--emerald"><i class="bi bi-cash-coin"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${h(c)}</h3><div class="stat-card__label">${u}% budget burn rate</div></div></div></div></div>
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">REMAINING RUNWAY</span><div class="stat-card__icon stat-card__icon--cyan"><i class="bi bi-piggy-bank"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${h(l)}</h3><div class="stat-card__label">${Math.max(0,100-u)}% headroom available</div></div></div></div></div>
                <div class="col-sm-6 col-xl-3"><div class="stat-card card-box"><div class="stat-card__header"><span class="stat-card__tag">MILESTONE RATE</span><div class="stat-card__icon stat-card__icon--warning"><i class="bi bi-check2-circle"></i></div></div><div class="stat-card__body"><div class="stat-card__info"><h3 class="stat-card__value">${p}%</h3><div class="stat-card__label">${f}/${d} milestones delivered</div></div></div></div></div>
            </div>

            <div class="card card-box border rounded-4 p-3 mb-4">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div class="d-flex flex-wrap gap-1" role="group" aria-label="Filter report by status">
                        ${[`all`,...b].map(e=>`<button type="button" class="btn btn-sm rounded-pill px-3 ${r===e?`btn-primary`:`btn-outline-secondary`}" data-rpt-status="${n(e)}">${e===`all`?`All Initiatives`:n(e)}</button>`).join(``)}
                    </div>
                    <span class="extra-small text-muted">Live synchronized with Projects store</span>
                </div>
            </div>

            <div class="row g-4 mb-4">
                <div class="col-lg-8">
                    <div class="card card-box border rounded-4 p-4 h-100">
                        <h3 class="h6 fw-bold text-main mb-1">Allocated vs Utilized Budget by Initiative</h3>
                        <p class="text-muted extra-small mb-3">Computed live from project budget and utilized spend records</p>
                        <div id="projectBudgetChart" style="min-height: 320px;"></div>
                    </div>
                </div>
                <div class="col-lg-4">
                    <div class="card card-box border rounded-4 p-4 h-100">
                        <h3 class="h6 fw-bold text-main mb-1">Portfolio Budget by Status</h3>
                        <p class="text-muted extra-small mb-3">Allocation share across delivery states</p>
                        <div id="projectStatusChart" style="min-height: 320px;"></div>
                    </div>
                </div>
            </div>

            <div class="card card-box border rounded-4 overflow-hidden">
                <div class="card-header bg-transparent d-flex flex-wrap justify-content-between align-items-center gap-2 px-4 py-3">
                    <div>
                        <h3 class="h6 fw-bold text-main mb-0">Program Financial &amp; Delivery Breakdown</h3>
                        <small class="text-muted extra-small">Click any initiative to inspect milestones or update spend allocation</small>
                    </div>
                    <a href="project-add.html" class="btn btn-outline-primary btn-sm rounded-pill px-3"><i class="bi bi-plus-lg me-1"></i>New Project</a>
                </div>
                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0">
                        <thead>
                            <tr>
                                <th class="ps-4">Initiative</th>
                                <th>Status</th>
                                <th>Priority</th>
                                <th class="text-end">Allocated</th>
                                <th class="text-end">Utilized</th>
                                <th class="text-end">Remaining</th>
                                <th>Burn Rate</th>
                                <th>Progress</th>
                                <th>Deadline</th>
                                <th class="text-end pe-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${o.map(e=>{let t=w(e),r=y(e);return`
                                <tr>
                                    <td class="ps-4">
                                        <a href="project-details.html?id=${encodeURIComponent(e.id)}" class="fw-bold text-main text-decoration-none d-block">${n(e.name)}</a>
                                        <span class="extra-small text-muted">${n(e.client)} &bull; ${n(e.category||`Engineering`)}</span>
                                    </td>
                                    <td>${E(e.status)}</td>
                                    <td>${T(e.priority)}</td>
                                    <td class="text-end fw-semibold text-main">${h(t.allocated)}</td>
                                    <td class="text-end text-main">${h(t.spent)}</td>
                                    <td class="text-end ${t.remaining===0?`text-danger fw-semibold`:`text-success`}">${h(t.remaining)}</td>
                                    <td style="min-width: 110px;">
                                        <div class="d-flex align-items-center gap-2">
                                            <div class="progress flex-grow-1" style="height: 6px;"><div class="progress-bar ${t.burnPct>90?`bg-danger`:`bg-success`}" style="width: ${t.burnPct}%;"></div></div>
                                            <span class="fs-11 fw-semibold">${t.burnPct}%</span>
                                        </div>
                                    </td>
                                    <td style="min-width: 100px;">
                                        <div class="d-flex align-items-center gap-2">
                                            <div class="progress flex-grow-1" style="height: 6px;"><div class="progress-bar bg-primary" style="width: ${r.percent}%;"></div></div>
                                            <span class="fs-11 fw-semibold">${r.percent}%</span>
                                        </div>
                                    </td>
                                    <td class="fs-12 text-nowrap">${n(e.deadline)}<div>${S(e)}</div></td>
                                    <td class="text-end pe-4 text-nowrap">
                                        <a href="project-edit.html?id=${encodeURIComponent(e.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-2" aria-label="Edit ${n(e.name)}"><i class="bi bi-pencil"></i></a>
                                    </td>
                                </tr>`}).join(``)||`<tr><td colspan="10" class="text-center text-muted py-5">No project financials in this status filter.</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `,O(e.querySelector(`#projectBudgetChart`),e=>({series:[{name:`Allocated Budget ($k)`,data:o.map(e=>Number((w(e).allocated/1e3).toFixed(1)))},{name:`Utilized Spend ($k)`,data:o.map(e=>Number((w(e).spent/1e3).toFixed(1)))}],chart:{type:`bar`,height:320,toolbar:{show:!1},background:`transparent`,fontFamily:`Inter, sans-serif`},colors:[`#4059E8`,`#10B981`],plotOptions:{bar:{borderRadius:6,columnWidth:`48%`}},dataLabels:{enabled:!1},xaxis:{categories:o.map(e=>e.name.slice(0,22)),labels:{style:{colors:e.muted}}},yaxis:{labels:{style:{colors:e.muted}}},grid:{borderColor:e.grid,strokeDashArray:4},legend:{labels:{colors:e.text}},tooltip:{theme:e.dark?`dark`:`light`}}));let m=b.map(e=>({status:e,total:Math.round(a.filter(t=>t.status===e).reduce((e,t)=>e+w(t).allocated,0)/1e3)})).filter(e=>e.total>0);O(e.querySelector(`#projectStatusChart`),e=>({series:m.length?m.map(e=>e.total):[1],labels:m.length?m.map(e=>`${e.status} ($k)`):[`No Data`],chart:{type:`donut`,height:320,background:`transparent`,fontFamily:`Inter, sans-serif`},colors:[`#4059E8`,`#EF4444`,`#64748B`,`#10B981`],stroke:{width:2,colors:[e.surface]},legend:{position:`bottom`,labels:{colors:e.text}},tooltip:{theme:e.dark?`dark`:`light`}})),e.querySelectorAll(`[data-rpt-status]`).forEach(e=>e.addEventListener(`click`,()=>{r=e.dataset.rptStatus||`all`,i()})),e.querySelector(`#prjReportsExportBtn`)?.addEventListener(`click`,()=>{C(o,`xivig-project-budget-report.csv`),t.toast(`Exported ${o.length} initiative financials.`,`success`)})};i(),window.addEventListener(`xivig:apps-change`,t=>{t.detail?.domain===`projects`&&!e.contains(document.activeElement)&&i()})}function R(){let e=document.getElementById(`userRolesRoot`);if(!e)return;let r=Object.keys(_),i=Object.keys(v),a=Object.fromEntries(r.map(e=>[e,new Set(_[e])]));e.innerHTML=`
            <div class="card card-box p-0 border rounded-4 overflow-hidden">
                <div class="p-4 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div><h2 class="h6 fw-bold text-main mb-0">Role-Based Access Control (RBAC) Matrix</h2><small class="text-muted extra-small">Toggle capability grants per system role (preview policy sandbox)</small></div>
                    <button type="button" class="btn btn-primary btn-sm rounded-pill px-3" id="saveRbacPolicyBtn">Save Policy Snapshot</button>
                </div>
                <div class="table-responsive">
                    <table class="table align-middle mb-0">
                        <thead>
                            <tr>
                                <th class="ps-4">Capability</th>
                                ${r.map(e=>`<th class="text-center text-uppercase">${n(e)}</th>`).join(``)}
                            </tr>
                        </thead>
                        <tbody>
                            ${i.map(e=>`
                                <tr>
                                    <td class="ps-4 fw-semibold text-main">${n(v[e]||e)}</td>
                                    ${r.map(t=>`
                                        <td class="text-center">
                                            <input type="checkbox" class="form-check-input rbac-cell-toggle" data-role="${n(t)}" data-perm="${n(e)}" ${a[t].has(e)?`checked`:``} aria-label="${n(t)} ${n(e)}">
                                        </td>
                                    `).join(``)}
                                </tr>
                            `).join(``)}
                        </tbody>
                    </table>
                </div>
            </div>
        `,e.querySelectorAll(`.rbac-cell-toggle`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.getAttribute(`data-role`),n=e.getAttribute(`data-perm`);e.checked?a[t].add(n):a[t].delete(n)})}),e.querySelector(`#saveRbacPolicyBtn`)?.addEventListener(`click`,()=>{t.toast(`RBAC permission policy snapshot saved.`,`success`)})}function z(){let e=document.getElementById(`userActivityRoot`);e&&(e.innerHTML=`
        <div class="card card-box p-0 border rounded-4 overflow-hidden">
            <div class="p-4 border-bottom d-flex justify-content-between align-items-center">
                <div><h2 class="h6 fw-bold text-main mb-0">Authentication &amp; Audit Stream</h2><small class="text-muted extra-small">Recent SSO logins, secret rotations, and blocked security events</small></div>
                <span class="badge bg-success-subtle text-success rounded-pill px-3 py-1">SOC2 Audit Ready</span>
            </div>
            <div class="table-responsive">
                <table class="table align-middle mb-0">
                    <thead><tr><th class="ps-4">Actor</th><th>Action</th><th>Source IP</th><th>Location</th><th>Status</th><th class="pe-4 text-end">When</th></tr></thead>
                    <tbody>
                        ${[{actor:`Marcus Architect`,avatar:`images/avatar-01.jpg`,event:`Signed in via Passkey MFA`,ip:`198.51.100.24`,location:`San Francisco, US`,status:`Verified`,time:`2 mins ago`},{actor:`Sarah Chen`,avatar:`images/avatar-02.jpg`,event:`Published Design Token v3.2`,ip:`203.0.113.18`,location:`Seattle, US`,status:`Verified`,time:`18 mins ago`},{actor:`Julian Vance`,avatar:`images/avatar-03.jpg`,event:`Rotated API Gateway Secret`,ip:`192.0.2.44`,location:`London, UK`,status:`Sensitive`,time:`1 hr ago`},{actor:`Unknown Client`,avatar:`images/avatar-john.jpg`,event:`Failed SSO Token Exchange (3x)`,ip:`198.51.100.91`,location:`Frankfurt, DE`,status:`Blocked`,time:`3 hrs ago`}].map(e=>`
                            <tr>
                                <td class="ps-4"><div class="d-flex align-items-center gap-2"><img src="${n(r(e.avatar,`avatar-01.jpg`))}" alt="${n(e.actor)}" class="rounded-circle object-fit-cover" width="32" height="32"><span class="fw-semibold text-main small">${n(e.actor)}</span></div></td>
                                <td class="small text-main">${n(e.event)}</td>
                                <td class="font-monospace extra-small text-muted">${n(e.ip)}</td>
                                <td class="extra-small text-muted">${n(e.location)}</td>
                                <td><span class="badge ${e.status===`Blocked`?`bg-danger-subtle text-danger`:e.status===`Sensitive`?`bg-warning-subtle text-warning`:`bg-success-subtle text-success`} rounded-pill">${e.status}</span></td>
                                <td class="pe-4 text-end extra-small text-muted">${e.time}</td>
                            </tr>
                        `).join(``)}
                    </tbody>
                </table>
            </div>
        </div>
    `)}function B(){let e=document.getElementById(`pipelineEnvironmentsRoot`);if(!e)return;let t=!1,n=[{name:`Production Edge`,branch:`main`,sha:`a94c11f`,health:`99.98%`,region:`Global Anycast`,color:`success`},{name:`Staging QA`,branch:`release/v1.0.1`,sha:`e42b90c`,health:`100%`,region:`us-east-1`,color:`primary`},{name:`Canary Ring`,branch:`canary/ui-kit`,sha:`71f08da`,health:`99.4%`,region:`eu-central-1`,color:`warning`}],r=[{key:`XIVIG_EDGE_TOKEN`,scope:`Production`,val:`xvg_live_9823_sample_secret_masked`},{key:`CDN_CACHE_SALT`,scope:`All Environments`,val:`v1.0.1-build-cache-tag`},{key:`WEBHOOK_SIGNING_KEY`,scope:`Production`,val:`whsec_demo_hmac_sha256_placeholder`}],i=()=>{e.innerHTML=`
            <div class="row g-4 mb-4">
                ${n.map(e=>`
                    <div class="col-md-4">
                        <div class="card card-box border rounded-4 p-4 h-100">
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <span class="badge bg-${e.color}-subtle text-${e.color} rounded-pill">${e.name}</span>
                                <span class="extra-small fw-bold text-success">${e.health} SLA</span>
                            </div>
                            <div class="fw-bold text-main mb-1">Branch: <span class="font-monospace">${e.branch}</span></div>
                            <div class="extra-small text-muted mb-3">Commit <span class="font-monospace">${e.sha}</span> &bull; Region ${e.region}</div>
                            <a href="deployment-details.html" class="btn btn-outline-primary btn-sm rounded-pill mt-auto">Inspect Cluster Logs</a>
                        </div>
                    </div>
                `).join(``)}
            </div>
            <div class="card card-box border rounded-4 p-4">
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <div><h2 class="h6 fw-bold text-main mb-0">Environment Variables (Sample)</h2><small class="text-muted extra-small">Scoped runtime configuration keys across deployment stages</small></div>
                    <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="toggleEnvSecretsBtn">${t?`Mask Values`:`Reveal Sample`}</button>
                </div>
                <div class="table-responsive">
                    <table class="table align-middle mb-0">
                        <thead><tr><th>Variable Key</th><th>Scope</th><th>Value</th></tr></thead>
                        <tbody>
                            ${r.map(e=>`
                                <tr>
                                    <td class="font-monospace fw-bold text-main small">${e.key}</td>
                                    <td><span class="badge bg-secondary-subtle text-main rounded-pill">${e.scope}</span></td>
                                    <td class="font-monospace extra-small text-muted">${t?e.val:`••••••••••••••••••••••••`}</td>
                                </tr>
                            `).join(``)}
                        </tbody>
                    </table>
                </div>
            </div>
        `,e.querySelector(`#toggleEnvSecretsBtn`)?.addEventListener(`click`,()=>{t=!t,i()})};i()}function V(){let e=document.getElementById(`pipelineWebhooksRoot`);e&&(e.innerHTML=`
        <div class="card card-box p-0 border rounded-4 overflow-hidden">
            <div class="p-4 border-bottom d-flex justify-content-between align-items-center">
                <div><h2 class="h6 fw-bold text-main mb-0">Configured CI/CD Webhooks</h2><small class="text-muted extra-small">Automated release notifications and rollback triggers</small></div>
                <button type="button" class="btn btn-primary btn-sm rounded-pill px-3" id="pingAllHooksBtn"><i class="bi bi-broadcast me-1"></i>Test Ping</button>
            </div>
            <div class="table-responsive">
                <table class="table align-middle mb-0">
                    <thead><tr><th class="ps-4">Integration</th><th>Events</th><th>Last Delivery</th><th class="pe-4 text-end">Latency</th></tr></thead>
                    <tbody>
                        ${[{target:`GitHub Actions Release Hook`,url:`https://hooks.xivig.internal/deploy/github`,events:[`push`,`release`],status:`200 OK`,latency:`42 ms`},{target:`Slack #ops-deployments`,url:`https://hooks.xivig.internal/notify/slack`,events:[`deploy.succeeded`,`rollback`],status:`200 OK`,latency:`68 ms`},{target:`PagerDuty Incident Escalation`,url:`https://hooks.xivig.internal/alert/pagerduty`,events:[`deploy.failed`],status:`202 Accepted`,latency:`51 ms`}].map(e=>`
                            <tr>
                                <td class="ps-4"><div class="fw-bold text-main small">${e.target}</div><div class="font-monospace extra-small text-muted">${e.url}</div></td>
                                <td>${e.events.map(e=>`<span class="badge bg-secondary-subtle text-main rounded-pill me-1">${e}</span>`).join(``)}</td>
                                <td><span class="badge bg-success-subtle text-success rounded-pill">${e.status}</span></td>
                                <td class="pe-4 text-end font-monospace extra-small text-main">${e.latency}</td>
                            </tr>
                        `).join(``)}
                    </tbody>
                </table>
            </div>
        </div>
    `,e.querySelector(`#pingAllHooksBtn`)?.addEventListener(`click`,()=>{t.toast(`Test ping delivered to 3 webhook endpoints (200 OK).`,`success`)}))}function H(){O(document.getElementById(`audienceChannelChart`),e=>({series:[{name:`Sessions`,data:[42100,29400,18900,14200,9800]}],chart:{type:`bar`,height:300,toolbar:{show:!1},background:`transparent`,fontFamily:`Inter, sans-serif`},colors:[`#4059E8`],plotOptions:{bar:{borderRadius:6,horizontal:!0,barHeight:`54%`}},dataLabels:{enabled:!1},xaxis:{categories:[`Organic Search`,`Direct`,`GitHub Referral`,`Social`,`Newsletter`],labels:{style:{colors:e.muted}}},yaxis:{labels:{style:{colors:e.text}}},grid:{borderColor:e.grid,strokeDashArray:4},tooltip:{theme:e.dark?`dark`:`light`}})),O(document.getElementById(`conversionFunnelChart`),e=>({series:[{name:`Conversion Users`,data:[1e5,46200,21800,8450,4210]}],chart:{type:`bar`,height:310,toolbar:{show:!1},background:`transparent`,fontFamily:`Inter, sans-serif`},colors:[`#0EA5E9`],plotOptions:{bar:{borderRadius:6,columnWidth:`52%`}},dataLabels:{enabled:!1},xaxis:{categories:[`Landing Visit`,`Template Preview`,`Signup`,`Workspace Init`,`Pro Upgrade`],labels:{style:{colors:e.muted}}},yaxis:{labels:{style:{colors:e.muted}}},grid:{borderColor:e.grid,strokeDashArray:4},tooltip:{theme:e.dark?`dark`:`light`}}));let e=document.getElementById(`realtimeFeedBody`),n=document.getElementById(`rtRpsValue`);if(e){let r=[{path:`/api/v3/telemetry`,region:`us-east`,status:`200 OK`,ms:18},{path:`/assets/main.css`,region:`eu-west`,status:`304 Cached`,ms:6},{path:`/ecommerce-products.html`,region:`ap-south`,status:`200 OK`,ms:24},{path:`/data/routes-manifest.json`,region:`us-west`,status:`200 OK`,ms:11}],i=()=>{n&&(n.textContent=String(1820+Math.floor(Math.random()*140))),e.innerHTML=r.map(e=>`
                <tr>
                    <td class="ps-4 font-monospace small text-main">${e.path}</td>
                    <td><span class="badge bg-secondary-subtle text-main rounded-pill">${e.region}</span></td>
                    <td><span class="badge bg-success-subtle text-success rounded-pill">${e.status}</span></td>
                    <td class="pe-4 text-end font-monospace extra-small text-muted">${e.ms+Math.floor(Math.random()*5)} ms</td>
                </tr>
            `).join(``)};i(),document.getElementById(`rtRefreshBtn`)?.addEventListener(`click`,()=>{i(),t.toast(`Realtime sample snapshot updated.`,`info`)})}}function U(){let e=document.getElementById(`editableTableRoot`);if(!e)return;let i=[{id:`INV-401`,owner:`Marcus Architect`,avatar:`images/avatar-01.jpg`,department:`Platform Core`,budget:48e3,status:`Approved`},{id:`INV-402`,owner:`Sarah Chen`,avatar:`images/avatar-02.jpg`,department:`Design Systems`,budget:32500,status:`Approved`},{id:`INV-403`,owner:`Julian Vance`,avatar:`images/avatar-03.jpg`,department:`Security Ops`,budget:64200,status:`Review`},{id:`INV-404`,owner:`Elena Vance`,avatar:`images/avatar-jane.jpg`,department:`BI Telemetry`,budget:29400,status:`Draft`}],a=``,o=``,s=()=>{let c=a.trim().toLowerCase(),l=i.filter(e=>!c||`${e.id} ${e.owner} ${e.department} ${e.status}`.toLowerCase().includes(c));e.innerHTML=`
            <div class="card card-box p-0 border rounded-4 overflow-hidden">
                <div class="p-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div class="input-group input-group-sm" style="max-width: 260px;">
                        <span class="input-group-text"><i class="bi bi-search"></i></span>
                        <input type="search" id="edTblSearch" class="form-control" placeholder="Search ledger..." value="${n(a)}">
                    </div>
                    <span class="extra-small text-muted">Click Edit on any row to update allocation inline</span>
                </div>
                <div class="table-responsive">
                    <table class="table align-middle mb-0">
                        <thead><tr><th class="ps-4">Ref</th><th>Owner</th><th>Department</th><th>Allocation ($)</th><th>Status</th><th class="pe-4 text-end">Action</th></tr></thead>
                        <tbody>
                            ${l.map(e=>{let t=o===e.id;return`
                                <tr>
                                    <td class="ps-4 font-monospace fw-bold small text-main">${n(e.id)}</td>
                                    <td><div class="d-flex align-items-center gap-2"><img src="${n(r(e.avatar,`avatar-01.jpg`))}" alt="${n(e.owner)}" class="rounded-circle object-fit-cover" width="30" height="30"><span class="small fw-semibold text-main">${n(e.owner)}</span></div></td>
                                    <td class="small text-muted">${n(e.department)}</td>
                                    <td>${t?`<input type="number" class="form-control form-control-sm" id="edBudget-${n(e.id)}" value="${e.budget}" style="width:120px;">`:`<span class="fw-bold text-main">$${Number(e.budget).toLocaleString()}</span>`}</td>
                                    <td><span class="badge ${e.status===`Approved`?`bg-success-subtle text-success`:e.status===`Review`?`bg-warning-subtle text-warning`:`bg-secondary-subtle text-main`} rounded-pill">${n(e.status)}</span></td>
                                    <td class="pe-4 text-end">
                                        ${t?`<button type="button" class="btn btn-primary btn-sm rounded-pill px-3" data-save-row="${n(e.id)}">Save</button>`:`<button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" data-edit-row="${n(e.id)}">Edit</button>`}
                                    </td>
                                </tr>`}).join(``)}
                        </tbody>
                    </table>
                </div>
            </div>
        `;let u=e.querySelector(`#edTblSearch`);u&&u.addEventListener(`input`,t=>{a=t.target.value,s(),e.querySelector(`#edTblSearch`)?.focus()}),e.querySelectorAll(`[data-edit-row]`).forEach(e=>{e.addEventListener(`click`,()=>{o=e.getAttribute(`data-edit-row`)||``,s()})}),e.querySelectorAll(`[data-save-row]`).forEach(n=>{n.addEventListener(`click`,()=>{let r=n.getAttribute(`data-save-row`),a=e.querySelector(`#edBudget-${r}`),c=Math.max(0,Number(a?.value||0));i=i.map(e=>e.id===r?{...e,budget:c}:e),o=``,t.toast(`Updated ${r} allocation to $${c.toLocaleString()}.`,`success`),s()})})};s()}export{H as initAnalyticsExtensions,j as initBlogAnalyticsPage,A as initBlogAuthorsPage,k as initBlogCategoriesPage,M as initCourseCatalogPage,N as initCourseInstructorsPage,P as initCourseStudentsPage,U as initEditableTablePage,B as initPipelineEnvironmentsPage,V as initPipelineWebhooksPage,L as initProjectReportsPage,I as initProjectTimelinePage,z as initUserActivityPage,R as initUserRolesPage};