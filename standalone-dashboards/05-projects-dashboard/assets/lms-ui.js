import e from"./vendor-chartjs.js";import{t}from"./sweet-alert.js";import{t as n}from"./security.js";import{n as r,r as i}from"./cms-assets.js";import{t as a}from"./rounded-select.js";import{n as o,t as s}from"./lms-certificate.js";import{B as c,D as l,V as u,g as d,h as f,l as p,w as m,y as h}from"./cms-store.js";function g(e,t=`images/gallery-item-01.jpg`){let n=String(t||`gallery-item-01.jpg`).split(`/`).pop();return i(e,n)}function _(){let e=document.documentElement.getAttribute(`data-bs-theme`)===`dark`;return{isDark:e,brand:getComputedStyle(document.documentElement).getPropertyValue(`--xv-brand`).trim()||`#4059E8`,textColor:e?`#9398A6`:`#64748B`,headingColor:e?`#F3F4F6`:`#111827`,gridColor:e?`rgba(255, 255, 255, 0.08)`:`rgba(15, 23, 42, 0.07)`,borderColor:e?`#2A2F3D`:`#E2E8F0`}}function v(){let e=document.getElementById(`courseAdminDashboardRoot`);if(!e)return;typeof e._xivigDashCleanup==`function`&&e._xivigDashCleanup();let r=()=>{let i=d(),a=i.courses||[],o=new Map((i.instructors||[]).map(e=>[e.id,e])),s=(i.enrollments||[]).filter(e=>e.status!==`cancelled`),c=new Map(a.map(e=>[e.id,e])),l=a.filter(e=>(e.status||`published`)===`published`).length,f=a.filter(e=>e.status===`draft`).length,p=new Set(s.filter(e=>e.status===`active`).map(e=>e.email.toLowerCase())),m=s.filter(e=>e.status===`completed`),h=s.length?Math.round(m.length/s.length*100):0,_=new Map;s.forEach(e=>_.set(e.courseId,(_.get(e.courseId)||0)+1));let v=[...s].sort((e,t)=>Number(t.updatedAt||t.enrolledAt||0)-Number(e.updatedAt||e.enrolledAt||0)).slice(0,6),y=[...a].sort((e,t)=>(_.get(t.id)||0)-(_.get(e.id)||0)).slice(0,5),b=e=>Number(e)?new Intl.DateTimeFormat(`en`,{month:`short`,day:`numeric`}).format(new Date(Number(e))):`—`,x=y.map(e=>{let t=e.status||`published`,r=t===`published`?`bg-success-subtle text-success`:t===`draft`?`bg-warning-subtle text-warning`:`bg-secondary-subtle text-secondary`,i=o.get(e.instructorId);return`<tr><td class="ps-4"><div class="d-flex align-items-center gap-3"><img class="rounded-3 object-fit-cover" src="`+n(g(e.coverImage))+`" alt="" width="52" height="42"><div class="min-w-0"><div class="fw-semibold text-main text-truncate">`+n(e.title)+`</div><div class="small text-muted">`+n(e.category||`Uncategorized`)+` · `+n(i?.name||`XIVIG Faculty`)+`</div></div></div></td><td><span class="badge rounded-pill `+r+`">`+n(t)+`</span></td><td class="fw-semibold">`+(_.get(e.id)||0)+`</td><td class="small text-muted">`+n(e.level||`All levels`)+`</td><td class="text-end pe-4"><a href="course-studio.html?id=`+encodeURIComponent(e.id)+`&amp;tab=builder" class="btn btn-sm btn-outline-primary rounded-pill px-3">Edit</a></td></tr>`}).join(``),S=v.map(e=>{let t=e.status===`completed`?`bg-success-subtle text-success`:e.status===`active`?`bg-primary-subtle text-primary`:e.status===`requested`?`bg-info-subtle text-info`:`bg-secondary-subtle text-secondary`,r=Math.min(100,Math.max(0,Number(e.progress)||0));return`<tr><td class="ps-4"><div class="fw-semibold text-main">`+n(e.name)+`</div><div class="small text-muted">`+n(e.email)+`</div></td><td class="small">`+n(c.get(e.courseId)?.title||`Course removed`)+`</td><td><span class="badge rounded-pill `+t+`">`+n(e.status)+`</span></td><td><div class="d-flex align-items-center gap-2"><div class="progress flex-grow-1" style="min-width:64px;height:6px"><div class="progress-bar `+(r===100?`bg-success`:`bg-primary`)+`" style="width:`+r+`%"></div></div><span class="small fw-semibold">`+r+`%</span></div></td><td class="text-end pe-4 small text-muted">`+(e.status===`requested`?`<button type="button" class="btn btn-sm btn-outline-success rounded-pill px-2.5 py-0.5 me-2" data-dash-approve-enrollment="`+n(e.id)+`">Approve</button>`:``)+b(e.updatedAt||e.enrolledAt)+`</td></tr>`}).join(``);e.innerHTML=`<div class="course-module course-admin-dashboard pb-4"><section class="course-admin-dashboard__welcome card border-0 rounded-4 overflow-hidden mb-4"><div class="card-body p-4 p-xl-5 d-flex flex-wrap align-items-center justify-content-between gap-4"><div class="course-admin-dashboard__intro"><span class="badge rounded-pill bg-white bg-opacity-75 text-primary px-3 py-2 mb-3"><i class="bi bi-shield-check me-1"></i>ACADEMY ADMINISTRATION</span><h2 class="h3 fw-bold mb-2">Learning operations</h2><p class="mb-0">Manage courses, enrollments, faculty, and learner outcomes from one workspace.</p></div><div class="d-flex flex-wrap gap-2"><a href="course-instructors.html" class="btn btn-outline-primary rounded-pill px-3"><i class="bi bi-person-badge me-1"></i>Manage instructors</a><a href="course-studio.html?tab=builder" class="btn btn-primary rounded-pill px-4"><i class="bi bi-plus-lg me-1"></i>Create course</a></div></div></section><div class="row g-3 mb-4"><div class="col-6 col-xl-3"><article class="card border rounded-4 h-100"><div class="card-body d-flex align-items-center justify-content-between gap-2"><div><div class="small text-muted">Published courses</div><div class="fs-3 fw-bold text-main">`+l+`</div></div><span class="course-admin-dashboard__metric-icon text-primary bg-primary-subtle"><i class="bi bi-journal-check"></i></span></div></article></div><div class="col-6 col-xl-3"><article class="card border rounded-4 h-100"><div class="card-body d-flex align-items-center justify-content-between gap-2"><div><div class="small text-muted">Active learners</div><div class="fs-3 fw-bold text-main">`+p.size+`</div></div><span class="course-admin-dashboard__metric-icon text-success bg-success-subtle"><i class="bi bi-people"></i></span></div></article></div><div class="col-6 col-xl-3"><article class="card border rounded-4 h-100"><div class="card-body d-flex align-items-center justify-content-between gap-2"><div><div class="small text-muted">Completion rate</div><div class="fs-3 fw-bold text-main">`+h+`%</div></div><span class="course-admin-dashboard__metric-icon text-info bg-info-subtle"><i class="bi bi-graph-up-arrow"></i></span></div></article></div><div class="col-6 col-xl-3"><article class="card border rounded-4 h-100"><div class="card-body d-flex align-items-center justify-content-between gap-2"><div><div class="small text-muted">Draft courses</div><div class="fs-3 fw-bold text-main">`+f+`</div></div><span class="course-admin-dashboard__metric-icon text-warning bg-warning-subtle"><i class="bi bi-pencil-square"></i></span></div></article></div></div><div class="row g-4 align-items-start"><div class="col-xl-8"><section class="card border rounded-4 overflow-hidden mb-4"><div class="card-header bg-transparent px-4 py-3 d-flex flex-wrap align-items-center justify-content-between gap-3"><div><h3 class="h6 fw-bold mb-1">Course portfolio</h3><p class="small text-muted mb-0">`+a.length+` courses across the Academy</p></div><div class="d-flex gap-2"><a href="course-catalog.html" class="btn btn-sm btn-outline-secondary rounded-pill px-3">Catalog</a><a href="course-studio.html?tab=builder" class="btn btn-sm btn-primary rounded-pill px-3">Manage courses</a></div></div><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr><th class="ps-4">Course</th><th>Status</th><th>Learners</th><th>Level</th><th class="text-end pe-4">Manage</th></tr></thead><tbody>`+(x||`<tr><td colspan="5" class="text-center text-muted py-5">No courses yet. Create the first course to start building the Academy.</td></tr>`)+`</tbody></table></div></section><section class="card border rounded-4 overflow-hidden"><div class="card-header bg-transparent px-4 py-3 d-flex flex-wrap justify-content-between align-items-center gap-2"><div><h3 class="h6 fw-bold mb-1">Recent enrollments</h3><p class="small text-muted mb-0">Latest learner records across courses</p></div><a href="course-students.html" class="btn btn-sm btn-outline-primary rounded-pill px-3">All learners</a></div><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr><th class="ps-4">Learner</th><th>Course</th><th>Status</th><th>Progress</th><th class="text-end pe-4">Updated</th></tr></thead><tbody>`+(S||`<tr><td colspan="5" class="text-center text-muted py-5">Enrollment records will appear here.</td></tr>`)+`</tbody></table></div></section></div><aside class="col-xl-4"><section class="card border rounded-4 mb-4"><div class="card-header bg-transparent px-4 py-3"><h3 class="h6 fw-bold mb-0">Administration</h3></div><div class="card-body p-3 d-grid gap-2"><a class="course-admin-dashboard__link" href="course-catalog.html"><span class="course-admin-dashboard__link-icon"><i class="bi bi-grid-3x3-gap"></i></span><span><strong>Course catalog</strong><small>Publish, clone, and filter courses</small></span><i class="bi bi-arrow-up-right ms-auto"></i></a><a class="course-admin-dashboard__link" href="course-studio.html?tab=builder"><span class="course-admin-dashboard__link-icon"><i class="bi bi-easel2"></i></span><span><strong>Course studio</strong><small>Build curriculum and assessments</small></span><i class="bi bi-arrow-up-right ms-auto"></i></a><a class="course-admin-dashboard__link" href="course-students.html"><span class="course-admin-dashboard__link-icon"><i class="bi bi-people"></i></span><span><strong>Learners &amp; enrollments</strong><small>Review progress and certificates</small></span><i class="bi bi-arrow-up-right ms-auto"></i></a><a class="course-admin-dashboard__link" href="course-instructors.html"><span class="course-admin-dashboard__link-icon"><i class="bi bi-person-badge"></i></span><span><strong>Instructor directory</strong><small>Full CRUD for faculty and reassignments</small></span><i class="bi bi-arrow-up-right ms-auto"></i></a><a class="course-admin-dashboard__link" href="academy.html"><span class="course-admin-dashboard__link-icon"><i class="bi bi-mortarboard"></i></span><span><strong>Public Academy</strong><small>Preview live learner storefront</small></span><i class="bi bi-arrow-up-right ms-auto"></i></a></div></section><section class="card border rounded-4"><div class="card-header bg-transparent px-4 py-3"><h3 class="h6 fw-bold mb-0">Academy snapshot</h3></div><div class="card-body px-4"><div class="d-flex justify-content-between align-items-center py-2 border-bottom"><span class="small text-muted">Total enrollments</span><strong>`+s.length+`</strong></div><div class="d-flex justify-content-between align-items-center py-2 border-bottom"><span class="small text-muted">Completed enrollments</span><strong>`+m.length+`</strong></div><div class="d-flex justify-content-between align-items-center py-2"><span class="small text-muted">Faculty members</span><strong>`+(i.instructors||[]).length+`</strong></div></div></section></aside></div></div>`,e.querySelectorAll(`[data-dash-approve-enrollment]`).forEach(e=>{e.addEventListener(`click`,()=>{let n=s.find(t=>t.id===e.dataset.dashApproveEnrollment);if(!n)return;let i=u({...n,status:`active`});t.toast(`Enrollment for ${i.name} approved.`,`success`),r()})})};r(),window.addEventListener(`xivig:cms-change`,r),e._xivigDashCleanup=()=>window.removeEventListener(`xivig:cms-change`,r)}function y(){let e=document.getElementById(`courseInterfaceRoot`);if(!e)return;let r=new URLSearchParams(window.location.search).get(`id`)||`crs-1`,i=``,o=!1,c=null,u=34,p=()=>{clearInterval(c),c=null,o=!1;let _=d(),v=(_.courses||[]).find(e=>e.id===r)||_.courses[0];if(!v){e.innerHTML=`<div class="card border rounded-4 p-5 text-center"><h2 class="h5">No courses available</h2><a href="academy.html" class="btn btn-primary btn-sm rounded-pill mt-2">Browse Academy</a></div>`;return}r=v.id;let y=(_.instructors||[]).find(e=>e.id===v.instructorId),b=(v.modules||[]).flatMap(e=>(e.lessons||[]).map(t=>({...t,moduleTitle:e.title})));i&&b.some(e=>e.id===i)||(i=b[0]?.id||``);let x=b.find(e=>e.id===i)||b[0],S=f(v),C=new Set(v.completedLessonIds||[]);e.innerHTML=`
            <div class="course-player__toolbar">
                <div class="course-player__toolbar-main">
                    <a href="course-learner-dashboard.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                        <i class="bi bi-arrow-left me-1"></i>My learning
                    </a>
                    <label class="visually-hidden" for="lmsCourseSwitcher">Switch course</label>
                    <select id="lmsCourseSwitcher" class="form-select form-select-sm rounded-pill course-player__course-select" data-native-select aria-label="Switch active course">
                        ${(_.courses||[]).map(e=>`<option value="${n(e.id)}" ${e.id===v.id?`selected`:``}>${n(e.title.slice(0,42))}</option>`).join(``)}
                    </select>
                </div>
                <div class="course-player__toolbar-status">
                    <span class="badge ${S.percent===100?`bg-success-subtle text-success`:`bg-primary-subtle text-primary`} rounded-pill px-3 py-2" id="lmsPlayerProgressBadge" aria-live="polite">
                        ${S.completed}/${S.total} Lessons (${S.percent}%)
                    </span>
                    ${v.certificateId?`
                        <button type="button" class="btn btn-success btn-sm rounded-pill px-3" id="viewCertificateBtn">
                            <i class="bi bi-award-fill me-1"></i>Download Certificate
                        </button>
                    `:``}
                </div>
            </div>

            <div class="row g-4 course-player__layout">
                <div class="col-lg-8">
                    <div class="card border rounded-4 overflow-hidden mb-4 course-player__lesson-card">
                        <div class="card-body p-4">
                            <div class="course-player__lesson-heading">
                                <div>
                                    <div class="course-player__eyebrow">${n(x?.moduleTitle||v.category||`XIVIG Academy`)}</div>
                                    <h1 class="course-player__title">${n(x?.title||v.title)}</h1>
                                    <p class="course-player__subtitle mb-0">${n(v.title)}${x?` <span aria-hidden="true">·</span> ${Number(x.durationMins)||10} min ${n(x.type||`lesson`)}`:``}</p>
                                </div>
                                ${x?`
                                    <button type="button" class="btn ${C.has(x.id)?`btn-success`:`btn-outline-primary`} btn-sm rounded-pill px-3 flex-shrink-0" id="lmsToggleCurrentLessonBtn" aria-pressed="${C.has(x.id)}">
                                        <i class="bi ${C.has(x.id)?`bi-check-circle-fill`:`bi-circle`} me-1"></i>
                                        ${C.has(x.id)?`Completed`:`Mark Lesson Complete`}
                                    </button>
                                `:``}
                            </div>

                            ${x?.type===`quiz`?`
                                <div class="p-4 rounded-4 border" style="background: var(--bg-subtle);" id="lmsAssessmentStage">
                                    <div class="d-flex justify-content-between align-items-center mb-3">
                                        <h3 class="h5 fw-bold text-main mb-0"><i class="bi bi-patch-check me-2 text-primary"></i>Graded Module Assessment</h3>
                                        <span class="badge bg-secondary-subtle text-main rounded-pill px-3">Passing Score: ${v.assessment?.passingScore||70}%</span>
                                    </div>
                                    ${v.assessment?.lastScore!==null&&v.assessment?.lastScore!==void 0?`
                                        <div class="alert ${v.assessment.passed?`alert-success`:`alert-warning`} rounded-4 fs-13 mb-4" id="lmsQuizResultAlert">
                                            Last Attempt: <strong>${v.assessment.lastScore}%</strong> — ${v.assessment.passed?`Passed! ${v.certificateId?`Credential ${n(v.certificateId)} unlocked.`:`Complete remaining lessons to unlock certificate.`}`:`Review the lessons and retake to reach ${v.assessment?.passingScore||70}%.`}
                                        </div>
                                    `:``}
                                    <form id="lmsAssessmentForm">
                                        ${(v.assessment?.questions||[]).length?(v.assessment.questions||[]).map((e,t)=>`
                                            <div class="card border rounded-4 mb-3">
                                                <div class="card-body p-3">
                                                    <div class="fw-semibold text-main fs-14 mb-2">${t+1}. ${n(e.prompt)}</div>
                                                    <div class="d-flex flex-column gap-2">
                                                        ${(e.options||[]).map((t,r)=>`
                                                            <label class="d-flex align-items-center gap-2 p-2 rounded-3 border cursor-pointer fs-13">
                                                                <input type="radio" class="form-check-input mt-0" name="quiz_q_${n(e.id)}" value="${r}" required>
                                                                <span class="text-main">${n(t)}</span>
                                                            </label>
                                                        `).join(``)}
                                                    </div>
                                                </div>
                                            </div>
                                        `).join(``):`<div class="alert alert-light border rounded-4 mb-3">No questions have been added to this assessment yet.</div>`}
                                        ${(v.assessment?.questions||[]).length?`<button type="submit" class="btn btn-primary rounded-pill px-4" id="lmsSubmitQuizBtn"><i class="bi bi-send-check me-1"></i>Grade Assessment</button>`:``}
                                    </form>
                                </div>
                            `:x?.type===`reading`?`
                                <div class="p-4 rounded-4 border xv-article-prose" style="background: var(--bg-subtle);">
                                    ${h(`### Lesson Reading Brief\n\n${x.summary||``}\n\n- Review design system tokens before applying layout overrides.\n- Verify contrast parity across both Porcelain Light and Obsidian Dark palettes.`)}
                                </div>
                            `:`
                                <div class="course-player__stage rounded-4 overflow-hidden border position-relative mb-3">
                                    <img src="${n(g(v.coverImage))}" alt="" class="course-player__stage-image">
                                    <div class="course-player__stage-content d-flex flex-column justify-content-between p-4 text-white">
                                        <div class="d-flex justify-content-between align-items-center">
                                            <span class="badge bg-white bg-opacity-10 text-white rounded-pill px-3 py-1">Lesson preview</span>
                                            <span class="fs-12 opacity-75">${x?.durationMins||15} min</span>
                                        </div>
                                        <div class="text-center my-auto">
                                            <button type="button" class="btn btn-primary btn-lg rounded-circle shadow" style="width: 64px; height: 64px;" id="lmsVideoToggleBtn" aria-label="Play or pause lesson">
                                                <i class="bi ${o?`bi-pause-fill`:`bi-play-fill`} fs-24"></i>
                                            </button>
                                            <div class="mt-2 fw-semibold fs-15">${n(x?.title||`Module Video`)}</div>
                                            <div class="fs-12 opacity-75">${n(x?.summary||``)}</div>
                                        </div>
                                        <div>
                                            <div class="progress rounded-pill mb-1" style="height: 6px; background: rgba(255,255,255,0.2);" role="progressbar" aria-label="Lesson preview progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${u}">
                                                <div class="progress-bar bg-info" id="lmsVideoScrubBar" style="width: ${u}%;"></div>
                                            </div>
                                            <div class="d-flex justify-content-between fs-11 opacity-75">
                                                <span id="lmsVideoStatusText" aria-live="polite">${o?`Preview playing`:`Preview ready`}</span>
                                                <span>${u}%</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div class="p-3 rounded-4 border fs-14 text-muted" style="background: var(--bg-subtle);">
                                    <strong class="text-main d-block mb-1">Lesson Summary &amp; Instructor Guidance</strong>
                                    ${n(x?.summary||v.description)}
                                </div>
                            `}
                        </div>
                    </div>

                    <div class="card border rounded-4 course-player__instructor">
                        <div class="card-body p-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
                            <div class="d-flex align-items-center gap-3">
                                <img src="${n(g(y?.avatar,`images/avatar-jane.jpg`))}" alt="${n(y?.name||`Instructor`)}" class="rounded-circle object-fit-cover" width="48" height="48">
                                <div>
                                    <div class="fw-bold text-main fs-15">${n(y?.name||`XIVIG Faculty`)}</div>
                                    <div class="fs-12 text-muted">${n(y?.specialty||v.category)}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="col-lg-4">
                    <div class="card border rounded-4 course-player__curriculum-card">
                        <div class="card-body p-3">
                            <div class="d-flex justify-content-between align-items-center mb-3">
                                <div><span class="course-player__eyebrow">Your learning path</span><h2 class="h5 fw-bold text-main mb-0">Curriculum</h2></div>
                                <span class="fs-12 fw-semibold text-primary">${S.percent}%</span>
                            </div>
                            <div class="progress rounded-pill mb-4" style="height: 8px;">
                                <div class="progress-bar ${S.percent===100?`bg-success`:`bg-primary`}" style="width: ${S.percent}%;"></div>
                            </div>

                            <div class="d-flex flex-column gap-2 course-player__module-list" id="coursePlaylist">
                                ${(v.modules||[]).map((e,t)=>`
                                    <details class="course-player__module" ${x?.moduleTitle===e.title?`open`:``}>
                                        <summary class="course-player__module-summary"><span><span class="course-player__module-index">${String(t+1).padStart(2,`0`)}</span>${n(e.title)}</span><span class="course-player__module-count">${(e.lessons||[]).length} lessons</span></summary>
                                        <div class="d-flex flex-column gap-2 course-player__lesson-list">
                                            ${(e.lessons||[]).map(e=>{let t=C.has(e.id),r=e.id===x?.id,i=e.type===`quiz`?`bi-patch-question`:e.type===`reading`?`bi-file-earmark-text`:`bi-play-circle`;return`
                                                <div class="course-player__lesson ${r?`is-current`:``} ${t?`is-complete`:``}">
                                                    <button type="button" class="course-player__lesson-select" data-select-lesson="${n(e.id)}" ${r?`aria-current="step"`:``}>
                                                        <span class="course-player__lesson-icon"><i class="bi ${t?`bi-check-lg`:i}"></i></span><span class="course-player__lesson-copy"><span class="course-player__lesson-title">${n(e.title)}</span>
                                                        <span class="course-player__lesson-meta">${Number(e.durationMins)||10} min <span aria-hidden="true">·</span> ${n(e.type||`video`)}</span></span>
                                                    </button>
                                                    <button type="button" class="course-player__complete-button" data-toggle-lesson="${n(e.id)}" aria-label="${t?`Mark incomplete`:`Mark complete`}: ${n(e.title)}" aria-pressed="${t}"><i class="bi ${t?`bi-check-circle-fill`:`bi-circle`}"></i></button>
                                                </div>`}).join(``)}
                                        </div>
                                    </details>
                                `).join(``)}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `,a(e),e.querySelector(`#lmsCourseSwitcher`)?.addEventListener(`change`,e=>{r=e.target.value,i=``,u=0,p()}),e.querySelectorAll(`[data-select-lesson]`).forEach(e=>{e.addEventListener(`click`,()=>{i=e.getAttribute(`data-select-lesson`)||``,u=0,p()})}),e.querySelectorAll(`[data-toggle-lesson]`).forEach(e=>{e.addEventListener(`click`,()=>{let n=e.getAttribute(`data-toggle-lesson`),i=l(r,n);i.progress.percent===100&&i.course.certificateId&&t.toast(`100% Complete! Certificate ${i.course.certificateId} unlocked.`,`success`),p()})}),e.querySelector(`#lmsToggleCurrentLessonBtn`)?.addEventListener(`click`,()=>{if(!x)return;let e=l(r,x.id);e.progress.percent===100&&e.course.certificateId&&t.toast(`Certificate ${e.course.certificateId} unlocked!`,`success`),p()}),e.querySelector(`#lmsVideoToggleBtn`)?.addEventListener(`click`,()=>{u>=100&&(u=0),o=!o;let t=e.querySelector(`#lmsVideoStatusText`),n=e.querySelector(`#lmsVideoToggleBtn`),r=e.querySelector(`#lmsVideoToggleBtn i`),i=e.querySelector(`#lmsVideoScrubBar`),a=e.querySelector(`.course-player__stage .progress`);o||(clearInterval(c),c=null),t&&(t.textContent=o?`Preview playing`:`Preview paused`),r&&(r.className=`bi ${o?`bi-pause-fill`:`bi-play-fill`} fs-24`),n&&n.setAttribute(`aria-label`,o?`Pause lesson preview`:`Play lesson preview`),i&&(i.style.width=`${u}%`),a&&a.setAttribute(`aria-valuenow`,String(u)),o&&(c=setInterval(()=>{u=Math.min(100,u+2),i&&(i.style.width=`${u}%`),a&&a.setAttribute(`aria-valuenow`,String(u));let s=e.querySelector(`.course-player__stage .d-flex.justify-content-between.fs-11 span:last-child`);s&&(s.textContent=`${u}%`),u>=100&&(clearInterval(c),c=null,o=!1,t&&(t.textContent=`Preview complete`),r&&(r.className=`bi bi-arrow-counterclockwise fs-24`),n?.setAttribute(`aria-label`,`Replay lesson preview`))},700))}),e.querySelector(`#lmsAssessmentForm`)?.addEventListener(`submit`,n=>{n.preventDefault();let r={};(v.assessment?.questions||[]).forEach(t=>{let n=e.querySelector(`input[name="quiz_q_${t.id}"]:checked`);n&&(r[t.id]=Number(n.value))});try{let e=m(v.id,r);t.toast(e.passed?`Assessment Passed (${e.score}% — ${e.correctCount}/${e.totalQuestions})!`:`Scored ${e.score}%. Reach ${v.assessment?.passingScore||70}% to pass.`,e.passed?`success`:`warning`),p()}catch(e){t.toast(e.message||`Could not submit assessment.`,`error`)}}),e.querySelector(`#viewCertificateBtn`)?.addEventListener(`click`,()=>{s(v,y),t.toast(`SVG Certificate downloaded.`,`success`)})};p()}function b(){let i=document.getElementById(`courseStudioRoot`);if(!i)return;let l=new URLSearchParams(window.location.search),u=l.get(`tab`)||(l.get(`id`)?`builder`:`analytics`),f=l.get(`id`)||``,m=null,h=null,v=null,y=[],b=null,x=[],S=[],C=()=>{S.forEach(e=>e?.destroy()),S=[]},w=t=>{C();let n=_(),r=t.courses||[],a=t.enrollments||[],o=i.querySelector(`#lmsEnrollmentChart`);if(o){let t=new e(o,{type:`bar`,data:{labels:r.map(e=>e.title.slice(0,22)),datasets:[{label:`Completion %`,data:r.map(e=>{let t=a.filter(t=>t.courseId===e.id&&t.status!==`cancelled`);return t.length?Math.round(t.reduce((e,t)=>e+Number(t.progress||0),0)/t.length):0}),backgroundColor:n.brand,borderRadius:8},{label:`Assessment Score %`,data:r.map(e=>{let t=a.filter(t=>t.courseId===e.id&&t.score!==null&&t.score!==void 0).map(e=>Number(e.score));return t.length?Math.round(t.reduce((e,t)=>e+t,0)/t.length):0}),backgroundColor:`#10B981`,borderRadius:8}]},options:{responsive:!0,maintainAspectRatio:!1,plugins:{legend:{labels:{color:n.textColor}}},scales:{x:{ticks:{color:n.textColor},grid:{color:n.gridColor}},y:{max:100,ticks:{color:n.textColor},grid:{color:n.gridColor}}}}});S.push(t)}let s=i.querySelector(`#lmsCategoryDistChart`);if(s){let t={};a.filter(e=>e.status!==`cancelled`).forEach(e=>{let n=r.find(t=>t.id===e.courseId)?.category||`Uncategorized`;t[n]=(t[n]||0)+1}),Object.keys(t).length===0&&(t[`No enrollments`]=0);let i=new e(s,{type:`doughnut`,data:{labels:Object.keys(t),datasets:[{data:Object.values(t),backgroundColor:[n.brand,`#10B981`,`#F59E0B`,`#EC4899`],borderWidth:0}]},options:{responsive:!0,maintainAspectRatio:!1,plugins:{legend:{position:`bottom`,labels:{color:n.textColor}}}}});S.push(i)}},T=()=>{let e=d(),l=e.courses||[],_=e.enrollments||[],S=e.instructors||[],E=new Map(S.map(e=>[e.id,e])),D=f?l.find(e=>e.id===f):null,O=D?.id||`__new_course__`;if(m!==O&&(m=O,h={title:D?.title||``,category:D?.category||`Engineering`,level:D?.level||`Intermediate`,instructorId:D?.instructorId||S[0]?.id||`inst-1`,coverImage:D?.coverImage||`images/blog-cover-themes.svg`,description:D?.description||``,status:D?.status||`draft`,passingScore:Number(D?.assessment?.passingScore)||70}),v!==O&&(v=O,y=JSON.parse(JSON.stringify(D?.modules?.length?D.modules:[{id:`mod-${Date.now()}`,title:`Module 1: Course Foundations`,lessons:[{id:`les-${Date.now()}`,title:`Introduction`,durationMins:12,type:`video`,summary:``}]}]))),b!==O&&(b=O,x=JSON.parse(JSON.stringify(D?.assessment?.questions||[]))),i.innerHTML=`
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
                <ul class="nav nav-pills gap-2">
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${u===`analytics`?`active`:``}" data-lms-studio-tab="analytics">
                            <i class="bi bi-bar-chart-line me-1"></i>Course Analytics &amp; Certificates
                        </button>
                    </li>
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${u===`builder`?`active`:``}" data-lms-studio-tab="builder">
                            <i class="bi bi-journal-plus me-1"></i>Course Builder
                        </button>
                    </li>
                    <li class="nav-item">
                        <button type="button" class="nav-link rounded-pill px-3 ${u===`instructors`?`active`:``}" data-lms-studio-tab="instructors">
                            <i class="bi bi-person-badge me-1"></i>Instructors (${S.length})
                        </button>
                    </li>
                </ul>
                <a href="course-dashboard.html" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Admin dashboard</a>
            </div>

            <div id="lmsStudioAnalytics" class="${u===`analytics`?``:`d-none`}">
                <div class="row g-4 mb-4">
                    <div class="col-lg-8">
                        <div class="card border rounded-4 h-100">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Course Completion &amp; Assessment Performance</h2>
                                <div style="height: 270px;"><canvas id="lmsEnrollmentChart"></canvas></div>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-4">
                        <div class="card border rounded-4 h-100">
                            <div class="card-body p-4">
                                <h2 class="h6 fw-bold text-main mb-3">Student Distribution by Discipline</h2>
                                <div style="height: 270px;"><canvas id="lmsCategoryDistChart"></canvas></div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="card border rounded-4">
                    <div class="card-body p-4">
                        <h2 class="h6 fw-bold text-main mb-3">Student Progress &amp; Certificate Registry</h2>
                        <div class="table-responsive">
                            <table class="table align-middle mb-0">
                                <thead>
                                    <tr>
                                        <th>Course</th>
                                        <th>Instructor</th>
                                        <th>Enrolled</th>
                                        <th>Publication</th>
                                        <th>Progress</th>
                                        <th>Quiz Score</th>
                                        <th>Certificate</th>
                                        <th class="text-end">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${l.map(e=>{let t=E.get(e.instructorId),r=_.filter(t=>t.courseId===e.id&&t.status!==`cancelled`),i=r.length?Math.round(r.reduce((e,t)=>e+Number(t.progress||0),0)/r.length):null,a=r.map(e=>e.score).filter(e=>e!=null).map(Number),o=a.length?Math.round(a.reduce((e,t)=>e+t,0)/a.length):null;return`
                                        <tr>
                                            <td class="fw-semibold text-main">${n(e.title)}</td>
                                            <td class="text-muted fs-13">${n(t?.name||`Faculty`)}</td>
                                            <td>${_.filter(t=>t.courseId===e.id&&t.status!==`cancelled`).length.toLocaleString()}</td>
                                            <td><span class="badge rounded-pill ${e.status===`published`?`bg-success-subtle text-success`:e.status===`archived`?`bg-secondary-subtle text-secondary`:`bg-warning-subtle text-warning-emphasis`}">${n(e.status||`published`)}</span></td>
                                            <td class="fs-13">${i===null?`—`:`${i}% avg.`}</td>
                                            <td class="fs-13">${o===null?`—`:`${o}% avg.`}</td>
                                            <td>${_.filter(t=>t.courseId===e.id&&t.certificateId).length.toLocaleString()} issued</td>
                                            <td class="text-end text-nowrap">
                                                ${e.certificateId||_.some(t=>t.courseId===e.id&&t.certificateId)?`<button type="button" class="btn btn-outline-success btn-sm rounded-pill px-2 py-1 fs-11 me-1" data-dl-cert="${n(e.id)}" title="Download SVG Certificate"><i class="bi bi-award"></i></button>`:``}
                                                <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-2 py-1 fs-11 me-1" data-edit-course="${n(e.id)}">Edit</button>
                                                <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-1 fs-11" data-delete-course="${n(e.id)}" aria-label="Delete ${n(e.title)}"><i class="bi bi-trash"></i></button>
                                            </td>
                                        </tr>`}).join(``)}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            <div id="lmsStudioBuilder" class="${u===`builder`?``:`d-none`}">
                <div class="card border rounded-4">
                    <div class="card-body p-4">
                        <h2 class="h5 fw-bold text-main mb-3">${D?`Edit Course: ${n(D.title)}`:`Create New Course`}</h2>
                        <form id="lmsCourseBuilderForm" class="row g-3" novalidate>
                            <div class="col-md-6">
                                <label for="lmsCourseTitle" class="form-label fs-12 fw-semibold">Course Title</label>
                                <input type="text" id="lmsCourseTitle" class="form-control" value="${n(h.title)}" placeholder="e.g. Zero-Trust Web Security" required>
                            </div>
                            <div class="col-md-3">
                                <label for="lmsCourseCategory" class="form-label fs-12 fw-semibold">Discipline</label>
                                <input type="text" id="lmsCourseCategory" class="form-control" value="${n(h.category)}">
                            </div>
                            <div class="col-md-3">
                                <label for="lmsCourseLevel" class="form-label fs-12 fw-semibold">Difficulty Level</label>
                                <select id="lmsCourseLevel" class="form-select">
                                    ${[`Beginner`,`Intermediate`,`Advanced`,`All Levels`].map(e=>`<option value="${e}" ${h.level===e?`selected`:``}>${e}</option>`).join(``)}
                                </select>
                            </div>
                            <div class="col-md-6">
                                <label for="lmsCourseInstructor" class="form-label fs-12 fw-semibold">Lead Instructor</label>
                                <select id="lmsCourseInstructor" class="form-select">
                                    ${S.map(e=>`<option value="${n(e.id)}" ${h.instructorId===e.id?`selected`:``}>${n(e.name)} — ${n(e.specialty)}</option>`).join(``)}
                                </select>
                            </div>
                            <div class="col-md-6">
                                <label for="lmsCourseCover" class="form-label fs-12 fw-semibold">Cover Asset</label>
                                <div class="d-flex align-items-center gap-2">
                                    <img id="lmsCourseCoverPreview" src="${n(g(h.coverImage))}" alt="Cover preview" class="rounded-3 object-fit-cover border flex-shrink-0" width="54" height="38">
                                    <select id="lmsCourseCoverPreset" class="form-select form-select-sm" aria-label="Preset course cover">
                                        ${r.map(e=>`<option value="${n(e.path)}" ${h.coverImage===e.path?`selected`:``}>${n(e.label)}</option>`).join(``)}
                                    </select>
                                </div>
                                <input type="text" id="lmsCourseCover" class="form-control form-control-sm mt-2" value="${n(h.coverImage)}" aria-label="Cover asset path">
                            </div>
                            <div class="col-12">
                                <label for="lmsCourseDesc" class="form-label fs-12 fw-semibold">Course Description</label>
                                <textarea id="lmsCourseDesc" class="form-control" rows="2">${n(h.description)}</textarea>
                            </div>
                            <div class="col-md-6">
                                <label for="lmsCourseStatus" class="form-label fs-12 fw-semibold">Publication status</label>
                                <select id="lmsCourseStatus" class="form-select">
                                    ${[[`draft`,`Draft`],[`published`,`Published`],[`archived`,`Archived`]].map(([e,t])=>`<option value="${e}" ${h.status===e?`selected`:``}>${t}</option>`).join(``)}
                                </select>
                            </div>
                            <div class="col-12 d-flex flex-wrap align-items-center justify-content-between gap-2 pt-3 border-top">
                                <div><h3 class="h6 fw-bold mb-1">Course curriculum</h3><p class="small text-muted mb-0">Organize modules and video, reading, or quiz lessons.</p></div>
                                <button type="button" class="btn btn-outline-primary btn-sm rounded-pill" id="lmsAddModule"><i class="bi bi-plus-lg me-1"></i>Add module</button>
                            </div>
                            <div class="col-12" id="lmsModulesEditor">${y.map((e,t)=>`<section class="border rounded-4 p-3 p-lg-4 mb-3" data-module-card="${n(e.id)}"><div class="d-flex align-items-end gap-2 mb-3"><div class="flex-grow-1"><label class="form-label fs-12 fw-semibold" for="module-title-${n(e.id)}">Module ${t+1} title</label><input id="module-title-${n(e.id)}" class="form-control" data-module-title="${n(e.id)}" value="${n(e.title)}" maxlength="120" required></div><button type="button" class="btn btn-outline-danger btn-sm rounded-pill" data-remove-module="${n(e.id)}" aria-label="Remove module ${t+1}"><i class="bi bi-trash"></i></button></div><div class="d-grid gap-2">${(e.lessons||[]).map((t,r)=>`<div class="row g-2 align-items-end border-top pt-3" data-lesson-card="${n(t.id)}"><div class="col-lg-4"><label class="form-label extra-small" for="lesson-title-${n(t.id)}">Lesson ${r+1} title</label><input id="lesson-title-${n(t.id)}" class="form-control form-control-sm" data-lesson-title="${n(e.id)}|${n(t.id)}" value="${n(t.title)}" maxlength="120" required></div><div class="col-sm-4 col-lg-2"><label class="form-label extra-small" for="lesson-type-${n(t.id)}">Type</label><select id="lesson-type-${n(t.id)}" class="form-select form-select-sm" data-lesson-type="${n(e.id)}|${n(t.id)}">${[[`video`,`Video`],[`reading`,`Reading`],[`quiz`,`Quiz`]].map(([e,n])=>`<option value="${e}" ${(t.type||`video`)===e?`selected`:``}>${n}</option>`).join(``)}</select></div><div class="col-sm-4 col-lg-2"><label class="form-label extra-small" for="lesson-duration-${n(t.id)}">Minutes</label><input id="lesson-duration-${n(t.id)}" class="form-control form-control-sm" type="number" min="1" max="600" data-lesson-duration="${n(e.id)}|${n(t.id)}" value="${Number(t.durationMins)||10}"></div><div class="col-sm-4 col-lg-3"><label class="form-label extra-small" for="lesson-summary-${n(t.id)}">Summary</label><input id="lesson-summary-${n(t.id)}" class="form-control form-control-sm" data-lesson-summary="${n(e.id)}|${n(t.id)}" value="${n(t.summary||``)}" maxlength="500"></div><div class="col-lg-1 text-end"><button type="button" class="btn btn-outline-danger btn-sm rounded-pill" data-remove-lesson="${n(e.id)}|${n(t.id)}" aria-label="Remove ${n(t.title)}"><i class="bi bi-x-lg"></i></button></div></div>`).join(``)||`<p class="small text-muted mb-2">No lessons in this module yet.</p>`}</div><button type="button" class="btn btn-link btn-sm text-decoration-none px-0 mt-2" data-add-lesson="${n(e.id)}"><i class="bi bi-plus-lg me-1"></i>Add lesson</button></section>`).join(``)}</div>
                            <div class="col-12 pt-3 border-top"><div class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3"><div><h3 class="h6 fw-bold mb-1">Course assessment</h3><p class="small text-muted mb-0">Add knowledge checks and set the passing score.</p></div><button type="button" class="btn btn-outline-primary btn-sm rounded-pill" id="lmsAddQuestion"><i class="bi bi-plus-lg me-1"></i>Add question</button></div><div class="row g-3 mb-3"><div class="col-sm-4 col-lg-3"><label class="form-label extra-small" for="lmsPassingScore">Passing score (%)</label><input class="form-control form-control-sm" id="lmsPassingScore" type="number" min="1" max="100" value="${Number(h.passingScore)||70}"></div></div><div id="lmsQuestionsEditor" class="row g-3">${x.map((e,t)=>`<div class="col-12" data-question-card="${n(e.id)}"><section class="border rounded-4 p-3"><div class="d-flex gap-2 align-items-start"><div class="flex-grow-1"><label class="form-label extra-small" for="question-prompt-${n(e.id)}">Question ${t+1}</label><textarea id="question-prompt-${n(e.id)}" class="form-control form-control-sm" rows="2" data-question-prompt="${n(e.id)}" maxlength="500" required>${n(e.prompt)}</textarea></div><button type="button" class="btn btn-outline-danger btn-sm rounded-pill mt-4" data-remove-question="${n(e.id)}" aria-label="Remove question ${t+1}"><i class="bi bi-trash"></i></button></div><div class="row g-2 mt-1"><div class="col-lg-8"><label class="form-label extra-small" for="question-options-${n(e.id)}">Answer options (one per line)</label><textarea id="question-options-${n(e.id)}" class="form-control form-control-sm" rows="3" data-question-options="${n(e.id)}" required>${n((e.options||[]).join(`
`))}</textarea></div><div class="col-lg-4"><label class="form-label extra-small" for="question-answer-${n(e.id)}">Correct answer</label><select id="question-answer-${n(e.id)}" class="form-select form-select-sm" data-question-answer="${n(e.id)}">${(e.options||[]).map((t,r)=>`<option value="${r}" ${Number(e.correctIndex)===r?`selected`:``}>${String.fromCharCode(65+r)} · ${n(t.slice(0,38))}</option>`).join(``)}</select></div></div></section></div>`).join(``)||`<div class="col-12"><p class="small text-muted">No assessment questions. Add questions if learners need a graded check.</p></div>`}</div></div>
                            <div class="col-12 d-flex gap-2">
                                <button type="submit" class="btn btn-primary rounded-pill px-4" id="lmsSaveCourseBtn">
                                    <i class="bi bi-check2-circle me-1"></i>${D?`Update Course`:`Publish Course`}
                                </button>
                                ${D?`<button type="button" class="btn btn-outline-secondary rounded-pill px-3" id="lmsNewCourseModeBtn">New Course Instead</button>`:``}
                            </div>
                        </form>
                    </div>
                </div>
            </div>

            <div id="lmsStudioInstructors" class="${u===`instructors`?``:`d-none`}"></div>
        `,a(i),u===`analytics`?w(e):C(),u===`instructors`){let e=i.querySelector(`#lmsStudioInstructors`);o(e,{showHeader:!1,onAfterChange:()=>{let e=i.querySelector(`[data-lms-studio-tab="instructors"]`);e&&(e.innerHTML=`<i class="bi bi-person-badge me-1"></i>Instructors (${(d().instructors||[]).length})`)}})}let k=(e,t,n=`input`)=>{i.querySelector(e)?.addEventListener(n,e=>{h&&(h[t]=e.target.value)})};k(`#lmsCourseTitle`,`title`),k(`#lmsCourseCategory`,`category`),k(`#lmsCourseLevel`,`level`,`change`),k(`#lmsCourseInstructor`,`instructorId`,`change`),k(`#lmsCourseDesc`,`description`),k(`#lmsCourseStatus`,`status`,`change`),k(`#lmsPassingScore`,`passingScore`),i.querySelector(`#lmsCourseCoverPreset`)?.addEventListener(`change`,e=>{let t=e.target.value;h&&(h.coverImage=t);let n=i.querySelector(`#lmsCourseCover`),r=i.querySelector(`#lmsCourseCoverPreview`);n&&(n.value=t),r&&(r.src=g(t))}),i.querySelector(`#lmsCourseCover`)?.addEventListener(`input`,e=>{let t=e.target.value;h&&(h.coverImage=t);let n=i.querySelector(`#lmsCourseCoverPreview`);n&&(n.src=g(t))}),i.querySelectorAll(`[data-lms-studio-tab]`).forEach(e=>{e.addEventListener(`click`,()=>{u=e.getAttribute(`data-lms-studio-tab`)||`analytics`,T()})}),i.querySelectorAll(`[data-dl-cert]`).forEach(e=>{e.addEventListener(`click`,()=>{let n=e.getAttribute(`data-dl-cert`),r=d(),i=r.courses.find(e=>e.id===n);if(!i)return;let a=E.get(i.instructorId),o=(r.enrollments||[]).find(e=>e.courseId===n&&e.certificateId),c=i.certificateId||o?.certificateId||`CERT-${i.id}`;s(i,a,o?.name||``,c,o?.score),t.toast(`Downloaded certificate ${c}.`,`success`)})}),i.querySelectorAll(`[data-edit-course]`).forEach(e=>{e.addEventListener(`click`,()=>{f=e.getAttribute(`data-edit-course`)||``,u=`builder`,T()})}),i.querySelectorAll(`[data-delete-course]`).forEach(e=>{e.addEventListener(`click`,async()=>{let n=l.find(t=>t.id===e.dataset.deleteCourse);if((await t.confirm(`Delete this course?`,`“${n?.title||`Course`}” and its enrollment records will be removed.`))?.isConfirmed)try{p(e.dataset.deleteCourse),f===e.dataset.deleteCourse&&(f=``),t.toast(`Course and related enrollments deleted.`,`success`),T()}catch(e){t.toast(e.message||`Course could not be deleted.`,`error`)}})}),i.querySelector(`#lmsNewCourseModeBtn`)?.addEventListener(`click`,()=>{f=``,m=null,T()}),i.querySelector(`#lmsAddModule`)?.addEventListener(`click`,()=>{y.push({id:`mod-${Date.now()}-${y.length}`,title:`Module ${y.length+1}`,lessons:[]}),T()}),i.querySelectorAll(`[data-remove-module]`).forEach(e=>e.addEventListener(`click`,()=>{y.length<=1||(y=y.filter(t=>t.id!==e.dataset.removeModule),T())})),i.querySelectorAll(`[data-module-title]`).forEach(e=>e.addEventListener(`input`,()=>{let t=y.find(t=>t.id===e.dataset.moduleTitle);t&&(t.title=e.value)})),i.querySelectorAll(`[data-add-lesson]`).forEach(e=>e.addEventListener(`click`,()=>{let t=y.find(t=>t.id===e.dataset.addLesson);t&&(t.lessons.push({id:`les-${Date.now()}-${t.lessons.length}`,title:``,durationMins:10,type:`video`,summary:``}),T())})),i.querySelectorAll(`[data-remove-lesson]`).forEach(e=>e.addEventListener(`click`,()=>{let[t,n]=e.dataset.removeLesson.split(`|`),r=y.find(e=>e.id===t);!r||r.lessons.length<=1||(r.lessons=r.lessons.filter(e=>e.id!==n),T())})),i.querySelectorAll(`[data-lesson-title], [data-lesson-type], [data-lesson-duration], [data-lesson-summary]`).forEach(e=>{e.addEventListener(e.tagName===`SELECT`?`change`:`input`,()=>{let[t,n]=e.dataset[e.hasAttribute(`data-lesson-title`)?`lessonTitle`:e.hasAttribute(`data-lesson-type`)?`lessonType`:e.hasAttribute(`data-lesson-duration`)?`lessonDuration`:`lessonSummary`].split(`|`),r=y.find(e=>e.id===t)?.lessons.find(e=>e.id===n);r&&(e.hasAttribute(`data-lesson-title`)?r.title=e.value:e.hasAttribute(`data-lesson-type`)?r.type=e.value:e.hasAttribute(`data-lesson-duration`)?r.durationMins=e.value:r.summary=e.value)})}),i.querySelector(`#lmsAddQuestion`)?.addEventListener(`click`,()=>{x.push({id:`q-${Date.now()}-${x.length}`,prompt:``,options:[`Option A`,`Option B`],correctIndex:0}),T()}),i.querySelectorAll(`[data-remove-question]`).forEach(e=>e.addEventListener(`click`,()=>{x=x.filter(t=>t.id!==e.dataset.removeQuestion),T()})),i.querySelectorAll(`[data-question-prompt], [data-question-options], [data-question-answer]`).forEach(e=>{e.addEventListener(e.tagName===`SELECT`?`change`:`input`,()=>{let t=x.find(t=>t.id===e.dataset.questionPrompt||t.id===e.dataset.questionOptions||t.id===e.dataset.questionAnswer);if(t){if(e.hasAttribute(`data-question-prompt`))t.prompt=e.value;else if(e.hasAttribute(`data-question-answer`))t.correctIndex=Number(e.value);else{t.options=e.value.split(/\r?\n/).map(e=>e.trim()).filter(Boolean).slice(0,6);let r=i.querySelector(`[data-question-answer="${CSS.escape(t.id)}"]`),a=Number(t.correctIndex);r&&(r.innerHTML=t.options.map((e,t)=>`<option value="${t}" ${t===a?`selected`:``}>${String.fromCharCode(65+t)} · ${n(e.slice(0,38))}</option>`).join(``),t.correctIndex=Math.min(a,Math.max(t.options.length-1,0)))}}})}),i.querySelector(`#lmsCourseBuilderForm`)?.addEventListener(`submit`,e=>{e.preventDefault();try{let e=c({id:f||void 0,title:i.querySelector(`#lmsCourseTitle`)?.value,category:i.querySelector(`#lmsCourseCategory`)?.value,level:i.querySelector(`#lmsCourseLevel`)?.value,instructorId:i.querySelector(`#lmsCourseInstructor`)?.value,coverImage:i.querySelector(`#lmsCourseCover`)?.value,description:i.querySelector(`#lmsCourseDesc`)?.value,status:i.querySelector(`#lmsCourseStatus`)?.value,modules:y,assessment:{passingScore:i.querySelector(`#lmsPassingScore`)?.value,questions:x}});f=e.id,t.toast(`Course "${e.title}" saved.`,`success`),m=null,u=`analytics`,T()}catch(e){t.toast(e.message||`Course save failed.`,`error`)}})};T(),window.addEventListener(`xivig:theme-change`,()=>{u===`analytics`&&w(d())}),window.addEventListener(`xivig:cms-change`,()=>{u!==`instructors`&&(i.querySelector(`#lmsCourseBuilderForm`)?.contains(document.activeElement)||T())})}export{v as initCourseAdminDashboardPage,y as initCourseInterfacePage,b as initCourseStudioPage};