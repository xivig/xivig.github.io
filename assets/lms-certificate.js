import{t as e}from"./sweet-alert.js";import{t}from"./security.js";import{r as n,t as r}from"./cms-assets.js";import{t as i}from"./rounded-select.js";import{H as a,d as o,g as s,v as c}from"./cms-store.js";function l(l,{showHeader:u=!0,onAfterChange:d=null}={}){if(!l)return;typeof l._xivigInstructorCleanup==`function`&&l._xivigInstructorCleanup();let f=``,p=``,m=``,h=`all`,g=`all`,_=null,v=(e=null,t=0)=>{_={id:e?.id||``,name:e?.name||``,title:e?.title||``,email:e?.email||``,specialty:e?.specialty||``,status:e?.status||`active`,rating:e?.rating??4.9,studentsCount:e?.studentsCount??0,avatar:e?.avatar||r[t%r.length],bio:e?.bio||``}},y=()=>{let b=s(),x=b.instructors||[],S=b.courses||[],C=(b.enrollments||[]).filter(e=>e.status!==`cancelled`),w=f&&x.find(e=>e.id===f)||null;f&&!w&&(f=``),_&&_.id===(w?.id||``)||v(w,x.length);let T=Array.from(new Set(x.map(e=>e.specialty).filter(Boolean))),E=m.trim().toLowerCase(),D=x.filter(e=>h!==`all`&&e.specialty!==h||g!==`all`&&(e.status||`active`)!==g?!1:!E||`${e.name} ${e.title||``} ${e.specialty||``} ${e.email||``} ${e.bio||``}`.toLowerCase().includes(E)),O=x.filter(e=>(e.status||`active`)===`active`).length,k=S.filter(e=>x.some(t=>t.id===e.instructorId)).length,A=x.length?(x.reduce((e,t)=>e+Number(t.rating||4.9),0)/x.length).toFixed(1):`—`;l.innerHTML=`
            ${u?`
            <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span class="text-primary fw-semibold small text-uppercase">Learning operations</span>
                    <h2 class="h3 fw-bold text-main mt-1 mb-1">Instructor directory</h2>
                    <p class="text-muted mb-0">Create, edit, reassign, and manage Academy faculty profiles synced with public pages.</p>
                </div>
                <div class="d-flex flex-wrap gap-2">
                    <button type="button" id="instCrudFocusNew" class="btn btn-outline-primary rounded-pill px-3">
                        <i class="bi bi-person-plus me-1"></i>New Instructor
                    </button>
                    <a href="course-studio.html?tab=builder" class="btn btn-primary rounded-pill px-3">
                        <i class="bi bi-plus-lg me-1"></i>Build a course
                    </a>
                </div>
            </div>`:``}

            <div class="row g-3 mb-4">
                ${[[`Total faculty`,x.length,`primary`,`bi-people`],[`Active instructors`,O,`success`,`bi-person-check`],[`Assigned courses`,k,`info`,`bi-journal-bookmark`],[`Avg rating`,`${A}${x.length?`★`:``}`,`warning`,`bi-star-fill`]].map(([e,t,n,r])=>`
                <div class="col-6 col-xl-3">
                    <div class="card card-box border rounded-4 h-100">
                        <div class="card-body py-3 d-flex align-items-center justify-content-between gap-2">
                            <div>
                                <span class="small text-muted d-block">${e}</span>
                                <strong class="fs-4 text-${n}">${t}</strong>
                            </div>
                            <span class="course-admin-dashboard__metric-icon text-${n} bg-${n}-subtle"><i class="bi ${r}"></i></span>
                        </div>
                    </div>
                </div>`).join(``)}
            </div>

            <section class="card card-box border rounded-4 p-3 mb-4">
                <div class="row g-2 align-items-center">
                    <div class="col-lg-5">
                        <div class="input-group input-group-sm">
                            <span class="input-group-text"><i class="bi bi-search"></i></span>
                            <input type="search" id="instCrudSearch" class="form-control" placeholder="Search name, specialty, email, or bio..." value="${t(m)}" aria-label="Search instructors">
                        </div>
                    </div>
                    <div class="col-6 col-lg-3">
                        <select id="instCrudSpecialtyFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter instructors by specialty">
                            <option value="all" ${h===`all`?`selected`:``}>All specialties</option>
                            ${T.map(e=>`<option value="${t(e)}" ${h===e?`selected`:``}>${t(e)}</option>`).join(``)}
                        </select>
                    </div>
                    <div class="col-6 col-lg-2">
                        <select id="instCrudStatusFilter" class="form-select form-select-sm rounded-pill" aria-label="Filter instructors by status">
                            <option value="all" ${g===`all`?`selected`:``}>All statuses</option>
                            <option value="active" ${g===`active`?`selected`:``}>Active</option>
                            <option value="inactive" ${g===`inactive`?`selected`:``}>Inactive</option>
                        </select>
                    </div>
                    <div class="col-lg-2 text-lg-end">
                        <span class="small text-muted fw-semibold">${D.length} of ${x.length} shown</span>
                    </div>
                </div>
            </section>

            <div class="row g-4 align-items-start">
                <div class="col-xl-8">
                    <div class="row g-4">
                        ${D.map(e=>{let r=S.filter(t=>t.instructorId===e.id),i=C.filter(e=>r.some(t=>t.id===e.courseId)).length,a=Math.max(Number(e.studentsCount||0),i),o=x.filter(t=>t.id!==e.id),s=p===e.id,c=(e.status||`active`)===`inactive`;return`
                            <div class="col-md-6">
                                <article class="card card-box border rounded-4 p-4 h-100 d-flex flex-column">
                                    <div class="d-flex align-items-start justify-content-between gap-2 mb-3">
                                        <div class="d-flex align-items-center gap-3 flex-grow-1 overflow-hidden" style="min-width: 0;">
                                            <img src="${t(n(e.avatar,`avatar-jane.jpg`))}" alt="${t(e.name)}" class="rounded-circle object-fit-cover border flex-shrink-0" width="56" height="56">
                                            <div class="flex-grow-1 overflow-hidden" style="min-width: 0;">
                                                <h3 class="h6 fw-bold text-main mb-0 text-truncate">${t(e.name)}</h3>
                                                ${e.title?`<div class="extra-small text-muted text-truncate">${t(e.title)}</div>`:``}
                                                <div class="extra-small text-primary fw-semibold text-truncate">${t(e.specialty||`Systems Engineering`)}</div>
                                            </div>
                                        </div>
                                        <span class="badge rounded-pill ${c?`bg-secondary-subtle text-secondary`:`bg-success-subtle text-success`} flex-shrink-0">${c?`Inactive`:`Active`}</span>
                                    </div>

                                    ${e.email?`<div class="extra-small text-muted mb-2 text-truncate"><i class="bi bi-envelope me-1"></i>${t(e.email)}</div>`:``}
                                    <p class="text-muted small mb-3 flex-grow-1">${t(e.bio||`No biography provided yet.`)}</p>

                                    <div class="mb-3">
                                        <span class="extra-small fw-bold text-muted text-uppercase d-block mb-1">Assigned courses (${r.length})</span>
                                        ${r.length?`
                                        <div class="d-flex flex-wrap gap-1">
                                            ${r.map(e=>`<a href="course-studio.html?id=${encodeURIComponent(e.id)}&amp;tab=builder" class="badge bg-primary-subtle text-primary text-decoration-none rounded-pill text-truncate" style="max-width: 200px;">${t(e.title)}</a>`).join(``)}
                                        </div>`:`<span class="extra-small text-muted">Unassigned — ready to delete or assign.</span>`}
                                    </div>

                                    <div class="d-flex justify-content-between align-items-center pt-3 border-top extra-small">
                                        <span class="text-warning fw-bold"><i class="bi bi-star-fill me-1"></i>${Number(e.rating||4.9).toFixed(1)}</span>
                                        <span class="text-muted fw-semibold">${a.toLocaleString()} learners</span>
                                    </div>

                                    <div class="d-flex flex-wrap gap-2 mt-3">
                                        <button type="button" class="btn btn-sm btn-outline-primary rounded-pill flex-grow-1" data-instructor-edit="${t(e.id)}">
                                            <i class="bi bi-pencil me-1"></i>Edit
                                        </button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill" data-instructor-status="${t(e.id)}" title="Toggle active status">
                                            ${c?`Activate`:`Deactivate`}
                                        </button>
                                        ${r.length&&o.length?`
                                        <button type="button" class="btn btn-sm btn-outline-warning rounded-pill" data-instructor-reassign-toggle="${t(e.id)}" title="Reassign courses to another instructor">
                                            Reassign
                                        </button>`:``}
                                        <button type="button" class="btn btn-sm btn-outline-danger rounded-pill" data-instructor-delete="${t(e.id)}" ${r.length?`disabled title="Reassign courses before deleting this instructor"`:``} aria-label="Delete ${t(e.name)}">
                                            <i class="bi bi-trash"></i>
                                        </button>
                                    </div>

                                    ${s&&r.length&&o.length?`
                                    <form class="mt-3 p-3 rounded-3 border bg-body-tertiary" data-reassign-form="${t(e.id)}">
                                        <label class="form-label extra-small fw-bold mb-1" for="reassign-target-${t(e.id)}">Move ${r.length} course(s) to:</label>
                                        <div class="input-group input-group-sm mb-2">
                                            <select id="reassign-target-${t(e.id)}" name="targetId" class="form-select form-select-sm">
                                                ${o.map(e=>`<option value="${t(e.id)}">${t(e.name)}</option>`).join(``)}
                                            </select>
                                        </div>
                                        <div class="d-flex gap-2">
                                            <button type="submit" class="btn btn-warning btn-sm rounded-pill flex-grow-1">Reassign Only</button>
                                            <button type="button" class="btn btn-danger btn-sm rounded-pill" data-reassign-and-delete="${t(e.id)}">Reassign &amp; Delete</button>
                                        </div>
                                    </form>`:``}
                                </article>
                            </div>`}).join(``)||`
                        <div class="col-12">
                            <div class="card card-box border rounded-4 p-5 text-center">
                                <p class="text-muted mb-3">No instructors match those filters.</p>
                                <div><button type="button" id="instCrudResetFilters" class="btn btn-outline-primary btn-sm rounded-pill px-3">Reset filters</button></div>
                            </div>
                        </div>`}
                    </div>
                </div>

                <aside class="col-xl-4">
                    <section class="card card-box border rounded-4">
                        <div class="card-header bg-transparent px-4 py-3 d-flex align-items-center justify-content-between">
                            <h3 class="h6 fw-bold text-main mb-0">${w?`Edit Instructor Profile`:`Add Academy Instructor`}</h3>
                            ${w?`<span class="badge bg-primary-subtle text-primary rounded-pill">Editing</span>`:`<span class="badge bg-success-subtle text-success rounded-pill">New</span>`}
                        </div>
                        <div class="card-body p-4">
                            <form id="lmsInstructorAddForm" class="d-grid gap-3" novalidate>
                                <input type="hidden" name="id" value="${t(_.id)}">

                                <div class="d-flex align-items-center gap-3">
                                    <img id="instCrudAvatarPreview" src="${t(n(_.avatar,`avatar-01.jpg`))}" alt="Selected avatar preview" class="rounded-circle object-fit-cover border flex-shrink-0" width="54" height="54">
                                    <div class="flex-grow-1">
                                        <label class="form-label fs-12 fw-semibold mb-1" for="instCrudAvatar">Avatar</label>
                                        <select id="instCrudAvatar" name="avatar" class="form-select form-select-sm">
                                            ${r.map((e,n)=>`<option value="${t(e)}" ${_.avatar===e?`selected`:``}>Faculty Avatar ${n+1}</option>`).join(``)}
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label class="form-label fs-12 fw-semibold mb-1" for="instCrudName">Instructor Name</label>
                                    <input type="text" id="instCrudName" name="name" class="form-control form-control-sm" placeholder="Dr. Maya Lin" value="${t(_.name)}" required maxlength="64">
                                </div>

                                <div class="row g-2">
                                    <div class="col-sm-6">
                                        <label class="form-label fs-12 fw-semibold mb-1" for="instCrudTitle">Role / Title</label>
                                        <input type="text" id="instCrudTitle" name="title" class="form-control form-control-sm" placeholder="Principal Architect" value="${t(_.title)}" maxlength="80">
                                    </div>
                                    <div class="col-sm-6">
                                        <label class="form-label fs-12 fw-semibold mb-1" for="instCrudStatus">Status</label>
                                        <select id="instCrudStatus" name="status" class="form-select form-select-sm">
                                            <option value="active" ${_.status===`active`?`selected`:``}>Active</option>
                                            <option value="inactive" ${_.status===`inactive`?`selected`:``}>Inactive</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label class="form-label fs-12 fw-semibold mb-1" for="instCrudSpecInput">Specialty / Track</label>
                                    <input type="text" id="instCrudSpecInput" name="specialty" class="form-control form-control-sm" placeholder="Cloud Security Architecture" value="${t(_.specialty)}" required maxlength="80">
                                </div>

                                <div>
                                    <label class="form-label fs-12 fw-semibold mb-1" for="instCrudEmail">Faculty Email (optional)</label>
                                    <input type="email" id="instCrudEmail" name="email" class="form-control form-control-sm" placeholder="maya.lin@xivig.dev" value="${t(_.email)}" maxlength="160">
                                </div>

                                <div class="row g-2">
                                    <div class="col-6">
                                        <label class="form-label fs-12 fw-semibold mb-1" for="instCrudRating">Rating (0–5)</label>
                                        <input type="number" id="instCrudRating" name="rating" class="form-control form-control-sm" min="0" max="5" step="0.1" value="${Number(_.rating??4.9)}">
                                    </div>
                                    <div class="col-6">
                                        <label class="form-label fs-12 fw-semibold mb-1" for="instCrudStudents">Learners Taught</label>
                                        <input type="number" id="instCrudStudents" name="studentsCount" class="form-control form-control-sm" min="0" step="1" value="${Number(_.studentsCount??0)}">
                                    </div>
                                </div>

                                <div>
                                    <label class="form-label fs-12 fw-semibold mb-1" for="instCrudBio">Biography</label>
                                    <textarea id="instCrudBio" name="bio" class="form-control form-control-sm" rows="3" maxlength="400" placeholder="10+ years architecting design systems and distributed cloud runtimes.">${t(_.bio)}</textarea>
                                </div>

                                <div class="d-flex gap-2">
                                    <button type="submit" class="btn btn-primary btn-sm rounded-pill flex-grow-1">
                                        <i class="bi bi-check2-circle me-1"></i>${w?`Save Profile`:`Add Instructor`}
                                    </button>
                                    ${w?`<button type="button" id="cancelInstructorEdit" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Cancel</button>`:``}
                                </div>
                            </form>
                        </div>
                    </section>
                </aside>
            </div>
        `,i(l),l.querySelector(`#instCrudSearch`)?.addEventListener(`input`,e=>{m=e.target.value,y();let t=l.querySelector(`#instCrudSearch`);t?.focus(),t?.setSelectionRange(m.length,m.length)}),l.querySelector(`#instCrudSpecialtyFilter`)?.addEventListener(`change`,e=>{h=e.target.value,y()}),l.querySelector(`#instCrudStatusFilter`)?.addEventListener(`change`,e=>{g=e.target.value,y()}),l.querySelector(`#instCrudResetFilters`)?.addEventListener(`click`,()=>{m=``,h=`all`,g=`all`,y()}),l.querySelector(`#instCrudFocusNew`)?.addEventListener(`click`,()=>{f=``,v(null,x.length),y(),l.querySelector(`#instCrudName`)?.focus()});let j=l.querySelector(`#lmsInstructorAddForm`);j?.querySelectorAll(`input, select, textarea`).forEach(e=>{e.addEventListener(e.tagName===`SELECT`?`change`:`input`,()=>{if(_||v(w,x.length),e.name&&e.name!==`id`&&(_[e.name]=e.value),e.id===`instCrudAvatar`){let t=l.querySelector(`#instCrudAvatarPreview`);t&&(t.src=n(e.value,`avatar-01.jpg`))}})}),j?.addEventListener(`submit`,t=>{t.preventDefault();let n=new FormData(t.currentTarget);try{let t=a({id:n.get(`id`)||void 0,name:n.get(`name`),title:n.get(`title`),email:n.get(`email`),specialty:n.get(`specialty`),status:n.get(`status`),rating:n.get(`rating`),studentsCount:n.get(`studentsCount`),avatar:n.get(`avatar`),bio:n.get(`bio`)});f=``,_=null,e.toast(`Instructor "${t.name}" saved.`,`success`),y(),d?.(`instructors`)}catch(t){e.toast(t.message||`Instructor could not be saved.`,`error`)}}),l.querySelectorAll(`[data-instructor-edit]`).forEach(e=>{e.addEventListener(`click`,()=>{f=e.dataset.instructorEdit||``;let t=x.find(e=>e.id===f)||null;v(t,x.length),y(),l.querySelector(`#instCrudName`)?.focus()})}),l.querySelector(`#cancelInstructorEdit`)?.addEventListener(`click`,()=>{f=``,v(null,x.length),y()}),l.querySelectorAll(`[data-instructor-status]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=x.find(e=>e.id===t.dataset.instructorStatus);if(!n)return;let r=(n.status||`active`)===`inactive`?`active`:`inactive`;a({...n,status:r}),e.toast(`${n.name} marked ${r}.`,`success`),y(),d?.(`instructors`)})}),l.querySelectorAll(`[data-instructor-reassign-toggle]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.instructorReassignToggle||``;p=p===t?``:t,y()})}),l.querySelectorAll(`[data-reassign-form]`).forEach(t=>{t.addEventListener(`submit`,n=>{n.preventDefault();let r=t.dataset.reassignForm,i=new FormData(t).get(`targetId`);try{let t=c(r,i);p=``,e.toast(`Reassigned ${t} course(s).`,`success`),y(),d?.(`courses`)}catch(t){e.toast(t.message||`Course reassignment failed.`,`error`)}})}),l.querySelectorAll(`[data-reassign-and-delete]`).forEach(t=>{t.addEventListener(`click`,async()=>{let n=t.dataset.reassignAndDelete,r=x.find(e=>e.id===n),i=l.querySelector(`[data-reassign-form="${CSS.escape(n)}"]`),a=i?new FormData(i).get(`targetId`):``,s=x.find(e=>e.id===a);if((await e.confirm(`Reassign & delete instructor?`,`Move courses from ${r?.name||`this instructor`} to ${s?.name||`selected faculty`} and remove profile?`))?.isConfirmed)try{o(n,void 0,{reassignTo:a}),f===n&&(f=``,_=null),p=``,e.toast(`Reassigned courses and removed "${r?.name||`instructor`}".`,`success`),y(),d?.(`instructors`)}catch(t){e.toast(t.message||`Could not reassign and delete instructor.`,`error`)}})}),l.querySelectorAll(`[data-instructor-delete]`).forEach(t=>{t.addEventListener(`click`,async()=>{if(t.disabled)return;let n=t.dataset.instructorDelete,r=x.find(e=>e.id===n);if((await e.confirm(`Delete instructor?`,`Remove ${r?.name||`this instructor`} from the directory?`))?.isConfirmed)try{o(n),f===n&&(f=``,_=null),e.toast(`Instructor "${r?.name||``}" removed.`,`success`),y(),d?.(`instructors`)}catch(t){e.toast(t.message||`Instructor could not be deleted.`,`error`)}})})},b=()=>{l.querySelector(`#lmsInstructorAddForm`)?.contains(document.activeElement)||y()};window.addEventListener(`xivig:cms-change`,b),l._xivigInstructorCleanup=()=>window.removeEventListener(`xivig:cms-change`,b),y()}function u({title:e,category:n,level:r,score:i,instructorName:a,certificateId:o,learnerName:s=``}){let c=o||`CERT-XIV-${new Date().getFullYear()}`,l=new Date().toLocaleDateString(`en-US`,{month:`long`,day:`numeric`,year:`numeric`});return`
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560" viewBox="0 0 900 560">
  <rect width="900" height="560" rx="24" fill="#0F172A"/>
  <rect x="20" y="20" width="860" height="520" rx="18" fill="#182235" stroke="#4059E8" stroke-width="3"/>
  <rect x="34" y="34" width="832" height="492" rx="12" fill="none" stroke="#94A3B8" stroke-opacity="0.35" stroke-dasharray="6 6"/>
  <text x="450" y="105" text-anchor="middle" fill="#60A5FA" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="4">XIVIG ENTERPRISE ACADEMY</text>
  <text x="450" y="160" text-anchor="middle" fill="#F8FAFC" font-family="Inter, Arial, sans-serif" font-size="38" font-weight="700">Certificate of Mastery</text>
  <text x="450" y="215" text-anchor="middle" fill="#CBD5E1" font-family="Inter, Arial, sans-serif" font-size="16">${s?`Awarded to ${t(s)} for completing`:`This certifies successful completion of`}</text>
  <text x="450" y="270" text-anchor="middle" fill="#FFFFFF" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="700">${t(String(e||`XIVIG Course`).slice(0,48))}</text>
  <text x="450" y="320" text-anchor="middle" fill="#94A3B8" font-family="Inter, Arial, sans-serif" font-size="16">Discipline: ${t(n||`Engineering`)}  |  Level: ${t(r||`Intermediate`)}</text>
  <text x="450" y="365" text-anchor="middle" fill="#34D399" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700">Assessment Score: ${i??100}%</text>
  <line x1="140" y1="435" x2="360" y2="435" stroke="#475569" stroke-width="1.5"/>
  <text x="250" y="460" text-anchor="middle" fill="#F1F5F9" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="600">${t(a||`XIVIG Faculty`)}</text>
  <text x="250" y="482" text-anchor="middle" fill="#94A3B8" font-family="Inter, Arial, sans-serif" font-size="12">Lead Instructor</text>
  <line x1="540" y1="435" x2="760" y2="435" stroke="#475569" stroke-width="1.5"/>
  <text x="650" y="460" text-anchor="middle" fill="#F1F5F9" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="600">${t(l)}</text>
  <text x="650" y="482" text-anchor="middle" fill="#94A3B8" font-family="Inter, Arial, sans-serif" font-size="12">Credential ID: ${t(c)}</text>
</svg>`.trim()}function d(e,t,n=``,r=``,i=null){let a=u({title:e?.title,category:e?.category,level:e?.level,score:i??e?.assessment?.lastScore??100,instructorName:t?.name,certificateId:r||e?.certificateId,learnerName:n}),o=new Blob([a],{type:`image/svg+xml;charset=utf-8`}),s=URL.createObjectURL(o),c=document.createElement(`a`);c.href=s;let l=r||e?.certificateId||e?.id||`certificate`;c.download=`${String(l).replace(/[^a-z0-9-_]/gi,`_`)}.svg`,document.body.appendChild(c),c.click(),c.remove(),URL.revokeObjectURL(s)}export{l as n,d as t};