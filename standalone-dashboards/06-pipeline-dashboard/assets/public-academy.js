import{r as e}from"./cms-assets.js";import{t}from"./security.js";import{E as n,S as r,g as i,h as a}from"./cms-store.js";var o=e=>e.slug||r(e.title),s=e=>(e.courses||[]).filter(e=>(e.status||`published`)===`published`),c=e=>new Map((e.instructors||[]).map(e=>[e.id,e])),l=t=>e(t,`gallery-item-01.jpg`),u=e=>`${typeof document<`u`&&document.body?.dataset?.portalBase||``}${e}`,d=e=>{let t=typeof document<`u`&&document.body?.dataset?.homeBase;return`${t===void 0?`home/`:t}${e}`};function f(e,n){let r=a(e).total,i=u(`academy-course.html?slug=${encodeURIComponent(o(e))}`),s=l(e.coverImage),c=s.startsWith(`data:`)?`decoding="async"`:`loading="lazy" decoding="async"`;return`<article class="academy-course-card"><a class="academy-course-card__cover" href="${i}" tabindex="-1" aria-hidden="true"><img src="${t(s)}" alt="" width="640" height="360" ${c}></a><div class="academy-course-card__body"><div class="d-flex flex-wrap justify-content-between gap-2"><span class="badge rounded-pill bg-primary-subtle text-primary">${t(e.category||`Learning`)}</span><span class="badge rounded-pill bg-secondary-subtle text-secondary">${t(e.level||`All levels`)}</span></div><h3 class="academy-course-card__title"><a href="${i}">${t(e.title)}</a></h3><p class="academy-course-card__summary">${t(e.description||`A practical course built for teams shipping modern digital products.`)}</p><div class="academy-course-card__meta"><span><i class="bi bi-person me-1"></i>${t(n?.name||`XIVIG Faculty`)}</span><span><i class="bi bi-play-circle me-1"></i>${r} lessons</span></div><a class="btn btn-outline-primary rounded-pill px-3 mt-3 align-self-start" href="${i}">View course <i class="bi bi-arrow-up-right ms-1"></i></a></div></article>`}function p(e=[]){if(typeof window>`u`||!window.location.hash)return;let t=window.location.hash.slice(1);if(!t||e.length>0&&!e.includes(t))return;let n=document.getElementById(t);if(!n)return;let r=document.querySelector(`.glass-nav`),i=r&&[`fixed`,`sticky`].includes(window.getComputedStyle(r).position)?r.getBoundingClientRect().height+16:20;window.requestAnimationFrame(()=>{let e=n.getBoundingClientRect().top+window.scrollY-i;window.scrollTo({top:Math.max(0,e),behavior:`auto`})})}function m(){let e=document.getElementById(`academyHomeRoot`);if(!e)return;let t=i(),n=c(t),r=s(t).slice(0,3);e.innerHTML=r.length?`<div class="row g-4">${r.map(e=>`<div class="col-md-6 col-xl-4">${f(e,n.get(e.instructorId))}</div>`).join(``)}</div>`:`<div class="academy-empty"><i class="bi bi-journal-bookmark fs-2 d-block mb-2"></i>No courses are published yet.</div>`,p([`academy`,`academyHomeRoot`])}function h(){let e=document.getElementById(`publicAcademyRoot`);if(!e)return;let n=new URLSearchParams(window.location.search).get(`category`)||`all`,r=``,a=n,o=!1,u=()=>{let n=i(),m=c(n),h=s(n).sort((e,t)=>String(e.title).localeCompare(String(t.title))),g=Array.from(new Set(h.map(e=>e.category).filter(Boolean))).sort();a!==`all`&&!g.includes(a)&&(a=`all`);let _=h.filter(e=>a!==`all`&&e.category!==a?!1:!r||`${e.title} ${e.description} ${e.category} ${e.level}`.toLowerCase().includes(r.toLowerCase())),v=(n.instructors||[]).filter(e=>(e.status||`active`)===`active`);document.title=`XIVIG Academy — Practical courses for product teams`,e.innerHTML=`
            <header class="hero-section mt-0 position-relative overflow-hidden">
                <div class="hero-ambient-glow hero-ambient-glow--1"></div>
                <div class="hero-ambient-glow hero-ambient-glow--2"></div>
                <div class="container position-relative z-2">
                    <div class="row align-items-center g-5">
                        <div class="col-lg-7">
                            <div class="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 mb-3">
                                <span class="badge bg-primary rounded-pill px-2 py-0.5 extra-small fw-bold">ACADEMY</span>
                                <span class="text-primary small fw-bold">Learn by Building</span>
                            </div>
                            <h1 class="display-4 fw-black text-dark mb-3 lh-sm">
                                Practical Knowledge for <span class="text-gradient">Work That Matters.</span>
                            </h1>
                            <p class="lead text-secondary mb-4" style="max-width: 620px; line-height: 1.8;">
                                Explore focused courses in design systems, cloud architecture, application security, and frontend engineering. Inspect the syllabus and meet the instructor before you begin.
                            </p>
                            <div class="xv-btn-fit-row">
                                <a href="${d(`learning-paths.html`)}" class="btn btn-primary rounded-pill px-4 py-2.5 fw-bold shadow-primary">
                                    <i class="bi bi-stars" aria-hidden="true"></i>Browse Learning Paths
                                </a>
                                <a href="${d(`instructors.html`)}" class="btn btn-outline-primary rounded-pill px-4 py-2.5 fw-bold">
                                    <i class="bi bi-people" aria-hidden="true"></i>Meet the Instructors
                                </a>
                            </div>
                            <div class="hero-metrics" role="region" aria-label="Academy highlights">
                                <div class="hero-metrics__item">
                                    <div class="hero-metrics__head">
                                        <span class="hero-metrics__icon hero-metrics__icon--primary" aria-hidden="true">
                                            <i class="bi bi-collection-play"></i>
                                        </span>
                                        <div class="hero-metrics__value">${h.length}</div>
                                    </div>
                                    <div class="hero-metrics__copy">
                                        <p class="hero-metrics__label">Published Courses</p>
                                        <p class="hero-metrics__sub">Hands-On Curriculum</p>
                                    </div>
                                </div>
                                <div class="hero-metrics__item">
                                    <div class="hero-metrics__head">
                                        <span class="hero-metrics__icon hero-metrics__icon--cyan" aria-hidden="true">
                                            <i class="bi bi-compass"></i>
                                        </span>
                                        <div class="hero-metrics__value">${g.length}</div>
                                    </div>
                                    <div class="hero-metrics__copy">
                                        <p class="hero-metrics__label">Disciplines</p>
                                        <p class="hero-metrics__sub">Focused Tracks</p>
                                    </div>
                                </div>
                                <div class="hero-metrics__item">
                                    <div class="hero-metrics__head">
                                        <span class="hero-metrics__icon hero-metrics__icon--emerald" aria-hidden="true">
                                            <i class="bi bi-people-fill"></i>
                                        </span>
                                        <div class="hero-metrics__value">${v.length}</div>
                                    </div>
                                    <div class="hero-metrics__copy">
                                        <p class="hero-metrics__label">Faculty Leads</p>
                                        <p class="hero-metrics__sub">Systems Architects</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="col-lg-5">
                            <div class="glass-card p-4 p-md-5 shadow-lg">
                                <span class="extra-small fw-bold text-uppercase tracking-wider text-primary d-block mb-2">Academy Highlights</span>
                                <h2 class="h5 fw-black text-dark mb-3">Included in Every Track</h2>
                                <ul class="list-unstyled d-grid gap-3 small text-secondary mb-0">
                                    <li class="d-flex gap-2"><i class="bi bi-check-circle-fill text-primary mt-0.5" aria-hidden="true"></i><span><strong class="text-dark">Modular video &amp; reading lessons</strong> tuned for real product teams</span></li>
                                    <li class="d-flex gap-2"><i class="bi bi-check-circle-fill text-success mt-0.5" aria-hidden="true"></i><span><strong class="text-dark">Interactive knowledge checks</strong> with verified passing thresholds</span></li>
                                    <li class="d-flex gap-2"><i class="bi bi-check-circle-fill text-info mt-0.5" aria-hidden="true"></i><span><strong class="text-dark">Downloadable SVG certificates</strong> saved right in your workspace</span></li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <section class="py-100 section-theme-light border-top border-bottom border-secondary border-opacity-10">
                <div class="container">
                    <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                        <div>
                            <span class="academy-kicker">COURSE LIBRARY</span>
                            <h2 class="display-6 fw-black text-dark mb-0 mt-1">Explore Courses</h2>
                        </div>
                        <label class="input-group rounded-pill overflow-hidden glass-card" style="max-width:320px">
                            <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-muted" aria-hidden="true"></i></span>
                            <input class="form-control border-start-0 bg-transparent" id="academySearch" type="search" placeholder="Search courses" aria-label="Search courses" value="${t(r)}">
                        </label>
                    </div>
                    <div class="d-flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter courses by category">
                        ${[`all`,...g].map(e=>`<button type="button" class="btn btn-sm rounded-pill px-3 fw-semibold ${a===e?`btn-primary`:`btn-outline-secondary`}" data-academy-category="${t(e)}">${e===`all`?`All topics`:t(e)}</button>`).join(``)}
                    </div>
                    <div class="row g-4">
                        ${_.map(e=>`<div class="col-md-6 col-xl-4">${f(e,m.get(e.instructorId))}</div>`).join(``)||`<div class="col-12"><div class="academy-empty glass-card">${h.length?`No courses match your filters.`:`New courses are being prepared.`}</div></div>`}
                    </div>
                </div>
            </section>

            <section id="instructors" class="py-100">
                <div class="container">
                    <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                        <div>
                            <span class="academy-kicker">LEARN FROM PRACTITIONERS</span>
                            <h2 class="display-6 fw-black text-dark mt-1 mb-0">Meet the instructors</h2>
                        </div>
                        <a href="${d(`instructors.html`)}" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold">Full faculty directory <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i></a>
                    </div>
                    <div class="row g-4">
                        ${v.map(e=>`
                        <div class="col-md-6 col-xl-4">
                            <article class="glass-card p-4 h-100 d-flex align-items-center gap-3 hover-up shadow-sm">
                                <img src="${t(l(e.avatar))}" alt="${t(e.name)}" class="rounded-circle border flex-shrink-0" width="56" height="56" style="object-fit: cover;" loading="lazy">
                                <div class="min-w-0">
                                    <h3 class="h6 fw-black text-dark mb-1">${t(e.name)}</h3>
                                    <p class="small text-primary fw-semibold mb-1">${t(e.specialty||``)}</p>
                                    <p class="small text-muted mb-0">${t(e.bio||``)}</p>
                                </div>
                            </article>
                        </div>`).join(``)||`<div class="col-12"><div class="academy-empty glass-card">Instructor profiles will appear here.</div></div>`}
                    </div>
                </div>
            </section>`,e.querySelector(`#academySearch`)?.addEventListener(`input`,t=>{r=t.target.value,u();let n=e.querySelector(`#academySearch`);n?.focus(),n?.setSelectionRange(r.length,r.length)}),e.querySelectorAll(`[data-academy-category]`).forEach(e=>e.addEventListener(`click`,()=>{a=e.dataset.academyCategory,u()})),o||(o=!0,p([`instructors`,`publicAcademyRoot`]))};u()}function g(){let e=document.getElementById(`publicCourseDetailRoot`);if(!e)return;let r=new URLSearchParams(window.location.search).get(`slug`)||``,u=i(),f=s(u).find(e=>o(e)===r);if(!f){document.title=`Course not found — XIVIG Academy`,e.innerHTML=`<section class="container py-5"><div class="academy-empty glass-card"><span class="academy-kicker">Course unavailable</span><h1 class="h3 fw-black text-dark mt-2">This course is not currently published.</h1><p class="text-secondary mb-3">Browse the Academy catalog to find an available course.</p><a href="academy.html" class="btn btn-primary rounded-pill px-4">Browse courses</a></div></section>`;return}let p=c(u).get(f.instructorId),m=a(f),h=f.description||`A practical learning experience from XIVIG Academy.`;document.title=`${f.title} — XIVIG Academy`;let g=document.head.querySelector(`meta[name="description"]`);g&&(g.content=h.slice(0,240)),e.innerHTML=`
        <header class="hero-section mt-0 position-relative overflow-hidden">
            <div class="hero-ambient-glow hero-ambient-glow--1"></div>
            <div class="hero-ambient-glow hero-ambient-glow--2"></div>
            <div class="container position-relative z-2">
                <nav class="journal-breadcrumb" aria-label="Breadcrumb">
                    <a href="${d(`index.html`)}">XIVIG</a>
                    <i class="bi bi-chevron-right" aria-hidden="true"></i>
                    <a href="academy.html">Academy</a>
                    <i class="bi bi-chevron-right" aria-hidden="true"></i>
                    <span>${t(f.category||`Course`)}</span>
                </nav>
                <div class="row g-5 align-items-center">
                    <div class="col-lg-7">
                        <div class="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 mb-3">
                            <span class="badge bg-primary rounded-pill px-2 py-0.5 extra-small fw-bold">${t(f.level||`COURSE`)}</span>
                            <span class="text-primary small fw-bold">${t(f.category||`Learning Path`)}</span>
                        </div>
                        <h1 class="display-5 fw-black text-dark mb-3 lh-sm">${t(f.title)}</h1>
                        <p class="lead text-secondary mb-4" style="line-height: 1.75;">${t(h)}</p>
                        <div class="d-flex flex-wrap gap-3 small text-muted">
                            <span><i class="bi bi-bar-chart me-1 text-primary" aria-hidden="true"></i>${t(f.level||`All levels`)}</span>
                            <span><i class="bi bi-collection me-1 text-primary" aria-hidden="true"></i>${(f.modules||[]).length} modules</span>
                            <span><i class="bi bi-play-circle me-1 text-primary" aria-hidden="true"></i>${m.total} lessons</span>
                        </div>
                    </div>
                    <div class="col-lg-5">
                        <div class="glass-card p-2 shadow-2xl overflow-hidden">
                            <img src="${t(l(f.coverImage))}" alt="${t(f.title)}" class="img-fluid rounded-4 w-100" style="aspect-ratio: 16/10; object-fit: cover;">
                        </div>
                    </div>
                </div>
            </div>
        </header>
        <section class="py-100 section-theme-light border-top border-secondary border-opacity-10">
            <div class="container">
                <div class="row g-4 g-xl-5 align-items-start academy-detail">
                    <div class="col-lg-8">
                        <section class="mb-5">
                            <h2 class="h4 fw-black text-dark mb-3">Curriculum</h2>
                            ${(f.modules||[]).map((e,n)=>`<article class="glass-card p-4 mb-3 shadow-sm"><h3 class="h6 fw-bold text-dark mb-3">${n+1}. ${t(e.title)}</h3>${(e.lessons||[]).map(e=>`<div class="academy-module__lesson"><span>${t(e.title)}</span><span class="text-nowrap">${Number(e.durationMins)||10} min · ${t(e.type||`lesson`)}</span></div>`).join(``)||`<p class="small text-muted mb-0">Lessons will be added soon.</p>`}</article>`).join(``)||`<div class="academy-empty glass-card">Course curriculum coming soon.</div>`}
                        </section>
                        ${p?`
                        <section class="mb-5">
                            <h2 class="h4 fw-black text-dark mb-3">Your instructor</h2>
                            <article class="glass-card p-4 d-flex align-items-center gap-3 shadow-sm">
                                <img src="${t(l(p.avatar))}" alt="${t(p.name)}" class="rounded-circle border flex-shrink-0" width="56" height="56" style="object-fit: cover;">
                                <div>
                                    <h3 class="h6 fw-bold text-dark mb-1">${t(p.name)}</h3>
                                    <p class="small text-primary fw-semibold mb-1">${t(p.specialty||``)}</p>
                                    <p class="small text-muted mb-0">${t(p.bio||``)}</p>
                                </div>
                            </article>
                        </section>`:``}
                    </div>
                    <aside class="col-lg-4">
                        <div class="academy-detail__panel glass-card sticky-lg-top shadow-sm" style="top: 6rem">
                            <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                                <span class="badge rounded-pill bg-primary-subtle text-primary">${t(f.level||`All levels`)}</span>
                                <span class="small fw-semibold text-success"><i class="bi bi-patch-check me-1" aria-hidden="true"></i>Available</span>
                            </div>
                            <h2 class="h5 fw-bold text-dark">Course overview</h2>
                            <ul class="list-unstyled d-grid gap-3 small text-secondary my-4">
                                <li><i class="bi bi-person me-2 text-primary" aria-hidden="true"></i>${t(p?.name||`XIVIG Faculty`)}</li>
                                <li><i class="bi bi-collection me-2 text-primary" aria-hidden="true"></i>${(f.modules||[]).length} learning modules</li>
                                <li><i class="bi bi-play-circle me-2 text-primary" aria-hidden="true"></i>${m.total} lessons</li>
                                <li><i class="bi bi-award me-2 text-primary" aria-hidden="true"></i>Knowledge checks and completion certificate</li>
                            </ul>
                            <div class="d-flex justify-content-center"><a href="course-interface.html?id=${encodeURIComponent(f.id)}" class="btn btn-primary rounded-pill xv-btn-fit px-4 py-2 fw-bold">Open learning preview <i class="bi bi-arrow-up-right" aria-hidden="true"></i></a></div>
                            <p class="small text-muted mt-3 mb-0">Your demo progress and certificates stay in this browser.</p>
                        </div>
                    </aside>
                </div>
            </div>
        </section>`;let _=e.querySelector(`.academy-detail__panel a[href^="course-interface.html"]`);_&&(_.innerHTML=f.enrolled?`Continue learning <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i>`:`Enroll and start learning <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i>`,f.enrolled||_.addEventListener(`click`,e=>{e.preventDefault(),n(f.id),window.location.assign(`course-interface.html?id=${encodeURIComponent(f.id)}`)}))}function _(){let e=document.getElementById(`courseLearnerDashboardRoot`);if(!e)return;let n=i(),r=c(n),o=s(n),u=o.filter(e=>e.enrolled),d=o.filter(e=>!e.enrolled).slice(0,3),p=0,m=0,h=0;u.forEach(e=>{let t=a(e),n=new Set(e.completedLessonIds||[]);p+=t.completed,m+=t.total,(e.modules||[]).forEach(e=>(e.lessons||[]).forEach(e=>{n.has(e.id)&&(h+=Number(e.durationMins||10))}))});let g=m?Math.round(p/m*100):0,_=u.filter(e=>!!e.certificateId),v=u.map(e=>{let n=a(e),i=r.get(e.instructorId),o=new Set(e.completedLessonIds||[]),s=(e.modules||[]).flatMap(e=>e.lessons||[]).find(e=>!o.has(e.id)),c=s?s.title:`Course completed`,u=n.percent>=100?`Complete`:`In progress`;return`<article class="learner-course-card"><a class="learner-course-card__cover" href="course-interface.html?id=`+encodeURIComponent(e.id)+`" tabindex="-1" aria-hidden="true"><img src="`+t(l(e.coverImage))+`" alt="" loading="lazy"></a><div class="learner-course-card__body"><div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2"><span class="badge rounded-pill bg-primary-subtle text-primary">`+t(e.category||`Academy`)+`</span><span class="small fw-semibold `+(n.percent>=100?`text-success`:`text-primary`)+`">`+u+`</span></div><h2 class="h5 fw-bold mb-2"><a href="course-interface.html?id=`+encodeURIComponent(e.id)+`">`+t(e.title)+`</a></h2><p class="small text-muted mb-3">`+t(e.description||`Continue your practical learning path.`)+`</p><div class="learner-course-card__next"><span class="small text-muted">Next lesson</span><strong>`+t(c)+`</strong></div><div class="d-flex justify-content-between small mb-2 mt-3"><span class="text-muted">`+n.completed+` of `+n.total+` lessons</span><strong>`+n.percent+`%</strong></div><div class="progress rounded-pill learner-course-card__progress" role="progressbar" aria-label="`+t(e.title)+` completion" aria-valuenow="`+n.percent+`" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar `+(n.percent>=100?`bg-success`:`bg-primary`)+`" style="width:`+n.percent+`%"></div></div><div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3"><span class="small text-muted"><i class="bi bi-person me-1"></i>`+t(i?.name||`XIVIG Faculty`)+`</span><a class="btn btn-primary btn-sm rounded-pill px-3" href="course-interface.html?id=`+encodeURIComponent(e.id)+`">`+(n.percent>=100?`Review course`:`Continue learning`)+`<i class="bi bi-arrow-right ms-1"></i></a></div></div></article>`}).join(``),y=d.map(e=>f(e,r.get(e.instructorId))).join(``),b=_.map(e=>`<a class="learner-certificate" href="course-interface.html?id=`+encodeURIComponent(e.id)+`"><span class="learner-certificate__icon"><i class="bi bi-award"></i></span><span><strong>`+t(e.title)+`</strong><small>Certificate earned · `+t(e.certificateId)+`</small></span><i class="bi bi-arrow-up-right ms-auto"></i></a>`).join(``);e.innerHTML=`<div class="learner-dashboard"><section class="learner-dashboard__hero"><div class="learner-dashboard__hero-copy"><span class="academy-kicker">YOUR XIVIG ACADEMY</span><h1>Your learning, at a glance.</h1><p>Pick up where you left off, see your progress, and keep building practical skills at your own pace.</p><div class="xv-btn-fit-row mt-4"><a class="btn btn-primary rounded-pill px-4" href="#my-courses">Continue learning<i class="bi bi-arrow-down"></i></a><a class="btn btn-outline-primary rounded-pill px-4" href="academy.html">Explore courses<i class="bi bi-arrow-up-right"></i></a></div></div><div class="learner-dashboard__hero-mark" aria-hidden="true"><span class="learner-dashboard__hero-orbit"></span><span class="learner-dashboard__hero-icon"><i class="bi bi-mortarboard-fill"></i></span><span class="learner-dashboard__hero-caption">LEARN<br>BY BUILDING</span></div></section><section class="learner-dashboard__stats" aria-label="Learning summary"><article class="learner-stat"><span class="learner-stat__icon text-primary bg-primary-subtle"><i class="bi bi-journal-bookmark"></i></span><span class="learner-stat__label">My courses</span><strong>`+u.length+`</strong><small>enrolled learning paths</small></article><article class="learner-stat"><span class="learner-stat__icon text-success bg-success-subtle"><i class="bi bi-check2-circle"></i></span><span class="learner-stat__label">Lessons complete</span><strong>`+p+`<small class="learner-stat__total"> / `+m+`</small></strong><small>across your courses</small></article><article class="learner-stat"><span class="learner-stat__icon text-info bg-info-subtle"><i class="bi bi-clock-history"></i></span><span class="learner-stat__label">Learning time</span><strong>`+(h/60).toFixed(1)+`<small class="learner-stat__total"> hrs</small></strong><small>time in completed lessons</small></article><article class="learner-stat"><span class="learner-stat__icon text-warning bg-warning-subtle"><i class="bi bi-award"></i></span><span class="learner-stat__label">Certificates</span><strong>`+_.length+`</strong><small>earned achievements</small></article></section><div class="row g-4 align-items-start"><section class="col-xl-8" id="my-courses"><div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3"><div><span class="academy-kicker">PICK UP WHERE YOU LEFT OFF</span><h2 class="h3 fw-bold mb-0 mt-1">My courses</h2></div><span class="learner-dashboard__overall"><i class="bi bi-bar-chart-line me-1"></i>`+g+`% overall progress</span></div>`+(v?`<div class="d-grid gap-3">`+v+`</div>`:`<div class="academy-empty"><i class="bi bi-journal-bookmark fs-2 d-block mb-2"></i><h2 class="h5 fw-bold text-main">Your learning list is ready</h2><p class="mb-3">Browse the Academy and enroll in a course to start tracking your progress here.</p><a class="btn btn-primary rounded-pill px-4" href="academy.html">Browse courses</a></div>`)+`</section><aside class="col-xl-4"><section class="learner-side-card mb-4"><span class="academy-kicker">YOUR PROGRESS</span><div class="learner-side-card__progress"><div class="learner-side-card__progress-ring" style="--learner-progress:`+g+`%"><span>`+g+`<small>%</small></span></div><div><h2 class="h6 fw-bold mb-1">A steady pace wins</h2><p class="small text-muted mb-0">Every completed lesson moves your skills forward.</p></div></div><div class="learner-side-card__meta"><span>`+p+` lessons complete</span><span>`+_.length+` certificates</span></div></section><section class="learner-side-card"><div class="d-flex justify-content-between align-items-center gap-2 mb-3"><div><span class="academy-kicker">MILESTONES</span><h2 class="h5 fw-bold mb-0 mt-1">Certificates</h2></div><i class="bi bi-award fs-4 text-warning"></i></div>`+(b||`<div class="learner-dashboard__empty-certificate"><i class="bi bi-patch-check me-2"></i>Finish a course to earn your first certificate.</div>`)+`</section><div class="learner-dashboard__help mt-4"><i class="bi bi-lightbulb"></i><div><strong>Make time for one lesson</strong><p>Short, focused sessions help you keep momentum through a course.</p></div></div></aside></div>`+(y?`<section class="mt-5"><div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3"><div><span class="academy-kicker">KEEP EXPLORING</span><h2 class="h3 fw-bold mb-0 mt-1">Recommended courses</h2></div><a class="btn btn-outline-primary btn-sm rounded-pill px-3" href="academy.html">View Academy</a></div><div class="row g-4">`+d.map(e=>`<div class="col-md-6 col-xl-4">`+f(e,r.get(e.instructorId))+`</div>`).join(``)+`</div></section>`:``)+`<p class="learner-dashboard__demo-note"><i class="bi bi-info-circle me-1"></i>Learning activity is sample data saved in this browser preview.</p></div>`}var v=[{id:`path-design-systems`,track:`Design & UI Systems`,badge:`TRACK 01 · DESIGN SYSTEMS`,title:`Design Tokens & Accessible UI Architecture`,level:`Intermediate`,duration:`6–8 hours`,summary:`Master 4px optical spacing scales, Porcelain Light & Obsidian Dark tokens, and WCAG 2.2 AA interactive primitives.`,categories:[`UI/UX Design`,`Data Visualization`],milestones:[`Audit semantic surface & contrast tokens across light and dark polarities`,`Implement keyboard-trapped modals, focus restoration, and RTL mirroring`,`Build multi-engine chart widgets with viewport-gated lazy loading`]},{id:`path-frontend-runtime`,track:`Frontend & Visualization`,badge:`TRACK 02 · VANILLA JS`,title:`Zero-Dependency ES2022 Engineering`,level:`Intermediate`,duration:`5–7 hours`,summary:`Ship instantaneous dashboards without virtual DOM overhead using modular ES2022 controllers, BroadcastChannel sync, and tree-shaken visualization.`,categories:[`Vanilla JS & DOM`,`Data Visualization`],milestones:[`Replace runtime bloat with conditional ES module loading and DOM-first hydration`,`Harden dynamic UI templates against DOM XSS with escapeHtml & sanitizeUrl`,`Synchronize user preferences and CMS/Commerce state across browser tabs`]},{id:`path-cloud-devops`,track:`Cloud & DevOps`,badge:`TRACK 03 · BUILD & CLOUD`,title:`Deterministic Vite 8 & Edge CI/CD Pipelines`,level:`Advanced`,duration:`4–6 hours`,summary:`Engineer reproducible static distributions, WebP/AVIF asset pipelines, Playwright responsive matrices, and zero-broken-link quality gates.`,categories:[`Cloud Architecture`,`Full-Stack Laravel`],milestones:[`Split ES2022 and classic IIFE fallback bundles for HTTP + file:// parity`,`Enforce SOURCE_DATE_EPOCH reproducibility and SHA-256 build diffing`,`Automate link/asset integrity and standalone package generation in CI`]},{id:`path-security-fullstack`,track:`Security & Full-Stack`,badge:`TRACK 04 · SECURITY & LARAVEL`,title:`Hardened Extensions & Enterprise Laravel Delivery`,level:`Advanced`,duration:`5–6 hours`,summary:`Pair capability-scoped plugin sandboxes and compiled bundle scanning with automated Laravel Blade and controller scaffolding.`,categories:[`Application Security`,`Full-Stack Laravel`],milestones:[`Enforce least-privilege capability scopes with frozen ExtensionRegistry contexts`,`Audit compiled HTML/JS/CSS outputs for unsafe URIs and unallowlisted CDNs`,`Generate categorized Laravel Blade views, routes, and REST API bridges from dist/`]}];function y(){let e=document.getElementById(`learningPathsRoot`);if(!e)return;let n=`all`,r=()=>{let a=i(),l=s(a),f=c(a),p=[`all`,...v.map(e=>e.track)],m=n===`all`?v:v.filter(e=>e.track===n);e.innerHTML=`
            <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span class="academy-kicker">CURATED TRACKS</span>
                    <h2 class="display-6 fw-black text-dark mb-1 mt-1">Choose Your Learning Path</h2>
                    <p class="text-secondary mb-0">Filter by engineering discipline and jump straight into any course in the path.</p>
                </div>
                <div class="d-flex flex-wrap gap-2" role="group" aria-label="Filter learning paths">
                    ${p.map(e=>`<button type="button" class="btn btn-sm rounded-pill px-3 fw-semibold ${n===e?`btn-primary`:`btn-outline-secondary`}" data-path-track="${t(e)}">${e===`all`?`All Paths`:t(e)}</button>`).join(``)}
                </div>
            </div>
            <div class="row g-4">
                ${m.map(e=>{let n=l.filter(t=>e.categories.includes(t.category)),r=e.categories[0]||``;return`
                    <div class="col-lg-6">
                        <article class="glass-card p-4 p-md-5 h-100 d-flex flex-column justify-content-between shadow-sm">
                            <div>
                                <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                                    <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1.5 extra-small fw-bold">${t(e.badge)}</span>
                                    <span class="extra-small fw-semibold text-muted"><i class="bi bi-clock me-1" aria-hidden="true"></i>${t(e.duration)} · ${t(e.level)}</span>
                                </div>
                                <h3 class="h4 fw-black text-dark mb-2">${t(e.title)}</h3>
                                <p class="small text-secondary mb-4" style="line-height: 1.7;">${t(e.summary)}</p>

                                <div class="mb-4">
                                    <span class="extra-small fw-bold text-uppercase tracking-wider text-muted d-block mb-2">Path Milestones</span>
                                    <ul class="list-unstyled d-grid gap-2 small text-secondary mb-0">
                                        ${e.milestones.map(e=>`<li class="d-flex gap-2"><i class="bi bi-check2-circle text-primary mt-0.5" aria-hidden="true"></i><span>${t(e)}</span></li>`).join(``)}
                                    </ul>
                                </div>

                                ${n.length?`
                                <div class="mb-4">
                                    <span class="extra-small fw-bold text-uppercase tracking-wider text-muted d-block mb-2">Included Courses (${n.length})</span>
                                    <div class="d-grid gap-2">
                                        ${n.map(e=>{let n=f.get(e.instructorId);return`
                                            <a href="${u(`academy-course.html?slug=${encodeURIComponent(o(e))}`)}" class="p-3 rounded-4 border border-secondary border-opacity-15 d-flex align-items-center justify-content-between gap-3 text-decoration-none hover-up">
                                                <div class="min-width-0">
                                                    <strong class="d-block small text-dark text-truncate">${t(e.title)}</strong>
                                                    <small class="text-muted">${t(n?.name||`XIVIG Faculty`)} · ${t(e.level||`All levels`)}</small>
                                                </div>
                                                <i class="bi bi-arrow-up-right text-primary flex-shrink-0" aria-hidden="true"></i>
                                            </a>`}).join(``)}
                                    </div>
                                </div>`:``}
                            </div>
                            <div class="pt-3 border-top border-secondary border-opacity-10 d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <a href="${u(`academy.html?category=${encodeURIComponent(r)}`)}" class="btn btn-primary rounded-pill px-4 fw-bold">
                                    Start Path <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i>
                                </a>
                                <a href="${d(`instructors.html`)}" class="small fw-semibold text-primary text-decoration-none">Meet path instructors <i class="bi bi-chevron-right" aria-hidden="true"></i></a>
                            </div>
                        </article>
                    </div>`}).join(``)}
            </div>`,e.querySelectorAll(`[data-path-track]`).forEach(e=>{e.addEventListener(`click`,()=>{n=e.dataset.pathTrack||`all`,r()})})};r()}function b(){let e=document.getElementById(`instructorsDirectoryRoot`);if(!e)return;let n=``,r=`all`,a=()=>{let c=i(),d=s(c),f=(c.instructors||[]).filter(e=>(e.status||`active`)===`active`),p=[`all`,...Array.from(new Set(f.map(e=>e.specialty).filter(Boolean)))],m=f.filter(e=>r!==`all`&&e.specialty!==r?!1:!n||`${e.name} ${e.specialty} ${e.bio}`.toLowerCase().includes(n.toLowerCase()));e.innerHTML=`
            <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span class="academy-kicker">FACULTY DIRECTORY</span>
                    <h2 class="display-6 fw-black text-dark mb-1 mt-1">Meet the XIVIG Instructors</h2>
                    <p class="text-secondary mb-0">Browse faculty profiles, areas of expertise, and the courses they lead.</p>
                </div>
                <label class="input-group rounded-pill overflow-hidden glass-card" style="max-width: 320px;">
                    <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-muted" aria-hidden="true"></i></span>
                    <input id="instructorSearchInput" type="search" class="form-control border-start-0 bg-transparent" placeholder="Search instructors..." aria-label="Search instructors" value="${t(n)}">
                </label>
            </div>

            <div class="d-flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter instructors by specialty">
                ${p.map(e=>`<button type="button" class="btn btn-sm rounded-pill px-3 fw-semibold ${r===e?`btn-primary`:`btn-outline-secondary`}" data-inst-specialty="${t(e)}">${e===`all`?`All Specialties`:t(e)}</button>`).join(``)}
            </div>

            <div class="row g-4">
                ${m.map(e=>{let n=d.filter(t=>t.instructorId===e.id);return`
                    <div class="col-md-6 col-xl-4">
                        <article class="glass-card p-4 h-100 d-flex flex-column justify-content-between shadow-sm hover-up">
                            <div>
                                <div class="d-flex align-items-center gap-3 mb-3">
                                    <img src="${t(l(e.avatar))}" alt="${t(e.name)}" class="rounded-circle border border-2 border-primary border-opacity-25 flex-shrink-0" width="68" height="68" style="object-fit: cover;">
                                    <div class="min-width-0">
                                        <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary extra-small fw-bold mb-1">FACULTY</span>
                                        <h3 class="h5 fw-black text-dark mb-0 text-truncate">${t(e.name)}</h3>
                                        <p class="small text-primary fw-semibold mb-0">${t(e.specialty||``)}</p>
                                    </div>
                                </div>
                                <p class="small text-secondary mb-3" style="line-height: 1.7;">${t(e.bio||``)}</p>

                                <div class="d-flex flex-wrap gap-3 extra-small text-muted mb-3 pb-3 border-bottom border-secondary border-opacity-10">
                                    <span><i class="bi bi-star-fill text-warning me-1" aria-hidden="true"></i><strong>${Number(e.rating||4.9).toFixed(1)}</strong> Rating</span>
                                    <span><i class="bi bi-people-fill text-primary me-1" aria-hidden="true"></i><strong>${Number(e.studentsCount||0).toLocaleString()}</strong> Learners</span>
                                    <span><i class="bi bi-collection-play-fill text-success me-1" aria-hidden="true"></i><strong>${n.length}</strong> Course${n.length===1?``:`s`}</span>
                                </div>

                                ${n.length?`
                                <div>
                                    <span class="extra-small fw-bold text-uppercase tracking-wider text-muted d-block mb-2">Courses Taught</span>
                                    <div class="d-grid gap-2">
                                        ${n.map(e=>`
                                        <a href="${u(`academy-course.html?slug=${encodeURIComponent(o(e))}`)}" class="p-2.5 px-3 rounded-3 border border-secondary border-opacity-15 d-flex align-items-center justify-content-between gap-2 text-decoration-none">
                                            <span class="small fw-semibold text-dark text-truncate">${t(e.title)}</span>
                                            <i class="bi bi-arrow-up-right text-primary flex-shrink-0" aria-hidden="true"></i>
                                        </a>`).join(``)}
                                    </div>
                                </div>`:``}
                            </div>
                        </article>
                    </div>`}).join(``)||`<div class="col-12"><div class="academy-empty glass-card">No instructors match those filters.</div></div>`}
            </div>`,e.querySelector(`#instructorSearchInput`)?.addEventListener(`input`,t=>{n=t.target.value,a();let r=e.querySelector(`#instructorSearchInput`);r?.focus(),r?.setSelectionRange(n.length,n.length)}),e.querySelectorAll(`[data-inst-specialty]`).forEach(e=>{e.addEventListener(`click`,()=>{r=e.dataset.instSpecialty||`all`,a()})})};a()}export{m as initAcademyHomeSection,b as initInstructorsDirectoryPage,_ as initLearnerCourseDashboardPage,y as initLearningPathsPage,h as initPublicAcademyCatalog,g as initPublicCourseDetail};