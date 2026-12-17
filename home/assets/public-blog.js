import{t as e}from"./security.js";import{r as t}from"./cms-assets.js";import{C as n,I as r,T as i,g as a,y as o}from"./cms-store.js";var s=e=>{let t=new Date(e);return Number.isNaN(t.getTime())?`Recently`:t.toLocaleDateString(void 0,{month:`long`,day:`numeric`,year:`numeric`})},c=e=>t(e,`dashboard-banner.png`),l=e=>`${typeof document<`u`&&document.body?.dataset?.portalBase||``}${e}`,u=e=>{let t=typeof document<`u`&&document.body?.dataset?.homeBase;return`${t===void 0?`home/`:t}${e}`};function d(e,t,n=`name`){let r=document.head.querySelector(`meta[${n}="${e}"]`);r||(r=document.createElement(`meta`),r.setAttribute(n,e),document.head.append(r)),r.content=t}function f(e){return String(e||`X`).split(/\s+/).map(e=>e[0]).slice(0,2).join(``).toUpperCase()}function p(t,n){let r=l(`blog-detail.html?slug=${encodeURIComponent(t.slug)}`);return`<article class="journal-card glass-card h-100"><a class="journal-card__image" href="${r}"><img src="${e(c(t.featuredImage))}" alt="${e(t.title)}" loading="lazy"><span>${e(t.category||`Journal`)}</span></a><div class="journal-card__body"><div class="journal-meta"><span>${s(t.publishedAt)}</span><span>${Number(t.readMinutes)||4} min read</span></div><h2><a href="${r}">${e(t.title)}</a></h2><p>${e(t.excerpt||``)}</p><div class="journal-card__footer"><span class="journal-author">${e(n?.name||`XIVIG Editorial`)}</span><a href="${r}" aria-label="Read ${e(t.title)}"><i class="bi bi-arrow-up-right" aria-hidden="true"></i></a></div></div></article>`}function m(){let e=document.getElementById(`blogHomeRoot`);if(!e)return;let t=a(),n=new Map((t.authors||[]).map(e=>[e.id,e])),r=(t.posts||[]).filter(e=>e.status===`published`).sort((e,t)=>Number(t.publishedAt||0)-Number(e.publishedAt||0)).slice(0,3);e.innerHTML=r.length?`<div class="row g-4">${r.map(e=>`<div class="col-md-6 col-xl-4">${p(e,n.get(e.authorId))}</div>`).join(``)}</div>`:`<div class="journal-empty"><i class="bi bi-journal-text"></i><p>No articles have been published yet.</p></div>`}function h(){let t=document.getElementById(`publicBlogListRoot`);if(!t)return;let r=``,i=`all`,o=`all`,l=1,u=()=>{let n=a(),f=new Map((n.authors||[]).map(e=>[e.id,e])),m=(n.posts||[]).filter(e=>e.status===`published`).sort((e,t)=>Number(t.publishedAt||0)-Number(e.publishedAt||0)),h=Array.from(new Set(m.map(e=>e.category).filter(Boolean))),g=o===`all`?null:f.get(o),_=m.filter(e=>i!==`all`&&e.category!==i||o!==`all`&&e.authorId!==o?!1:!r||[e.title,e.excerpt,e.category,...e.tags||[]].join(` `).toLowerCase().includes(r.toLowerCase())),v=m[0],y=v?f.get(v.authorId):null,b=n.blogSettings||{},x=Math.min(50,Math.max(1,Number(b.postsPerPage)||10)),S=Math.max(1,Math.ceil(_.length/x));l=Math.min(l,S);let C=(l-1)*x,w=_.slice(C,C+x);document.title=`${b.siteName||`XIVIG Journal`} — Ideas for digital teams`,d(`description`,b.description||`Practical notes on design systems, frontend engineering, and building better digital products.`),t.innerHTML=`
            <header class="hero-section mt-0 position-relative overflow-hidden">
                <div class="hero-ambient-glow hero-ambient-glow--1"></div>
                <div class="hero-ambient-glow hero-ambient-glow--2"></div>
                <div class="container position-relative z-2">
                    <div class="row align-items-center g-5">
                        <div class="col-lg-6">
                            <div class="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 mb-3">
                                <span class="journal-hero__dot" aria-hidden="true"></span>
                                <span class="text-primary small fw-bold text-uppercase tracking-wider">The XIVIG Journal</span>
                            </div>
                            <h1 class="display-4 fw-black text-dark mb-3 lh-sm">
                                Better Systems <span class="text-gradient">Start with Ideas.</span>
                            </h1>
                            <p class="lead text-secondary mb-4" style="max-width: 560px; line-height: 1.8;">
                                ${e(b.description||`Practical perspectives on design systems, frontend engineering, security boundaries, and product craft.`)}
                            </p>
                            <div class="d-flex flex-wrap gap-3">
                                ${v?`<a href="blog-detail.html?slug=${encodeURIComponent(v.slug)}" class="btn btn-primary rounded-pill px-4 py-2.5 fw-bold shadow-primary">Read Featured Story <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i></a>`:``}
                                <a href="#journal-archive" class="btn btn-outline-primary rounded-pill px-4 py-2.5 fw-bold">Browse All Articles</a>
                            </div>
                            <div class="hero-metrics" role="region" aria-label="Journal highlights">
                                <div class="hero-metrics__item">
                                    <div class="hero-metrics__head">
                                        <span class="hero-metrics__icon hero-metrics__icon--primary" aria-hidden="true">
                                            <i class="bi bi-journal-richtext"></i>
                                        </span>
                                        <div class="hero-metrics__value">${m.length}</div>
                                    </div>
                                    <div class="hero-metrics__copy">
                                        <p class="hero-metrics__label">Deep Guides</p>
                                        <p class="hero-metrics__sub">Engineering &amp; Craft</p>
                                    </div>
                                </div>
                                <div class="hero-metrics__item">
                                    <div class="hero-metrics__head">
                                        <span class="hero-metrics__icon hero-metrics__icon--cyan" aria-hidden="true">
                                            <i class="bi bi-tags"></i>
                                        </span>
                                        <div class="hero-metrics__value">${h.length}</div>
                                    </div>
                                    <div class="hero-metrics__copy">
                                        <p class="hero-metrics__label">Topic Tracks</p>
                                        <p class="hero-metrics__sub">Curated Disciplines</p>
                                    </div>
                                </div>
                                <div class="hero-metrics__item">
                                    <div class="hero-metrics__head">
                                        <span class="hero-metrics__icon hero-metrics__icon--emerald" aria-hidden="true">
                                            <i class="bi bi-pencil-square"></i>
                                        </span>
                                        <div class="hero-metrics__value">${(n.authors||[]).length}</div>
                                    </div>
                                    <div class="hero-metrics__copy">
                                        <p class="hero-metrics__label">Contributors</p>
                                        <p class="hero-metrics__sub">Practitioner Voices</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="col-lg-6">
                            ${v?`
                            <article class="glass-card overflow-hidden shadow-2xl hover-up">
                                <a href="blog-detail.html?slug=${encodeURIComponent(v.slug)}" class="d-block position-relative" style="aspect-ratio: 16/9; overflow: hidden;">
                                    <img src="${e(c(v.featuredImage))}" alt="${e(v.title)}" class="w-100 h-100" style="object-fit: cover;">
                                    <span class="badge bg-primary rounded-pill px-3 py-1.5 position-absolute top-0 start-0 m-3 fw-bold">FEATURED · ${e(v.category||`JOURNAL`)}</span>
                                </a>
                                <div class="p-4">
                                    <div class="d-flex align-items-center justify-content-between text-muted extra-small mb-2">
                                        <span>${s(v.publishedAt)}</span>
                                        <span>${Number(v.readMinutes)||6} min read</span>
                                    </div>
                                    <h2 class="h4 fw-black text-dark mb-2">
                                        <a href="blog-detail.html?slug=${encodeURIComponent(v.slug)}" class="text-decoration-none text-dark">${e(v.title)}</a>
                                    </h2>
                                    <p class="small text-secondary mb-3">${e(v.excerpt||``)}</p>
                                    <div class="d-flex align-items-center justify-content-between pt-3 border-top border-secondary border-opacity-10">
                                        <span class="small fw-semibold text-dark">${e(y?.name||`XIVIG Editorial`)}</span>
                                        <a href="blog-detail.html?slug=${encodeURIComponent(v.slug)}" class="small fw-bold text-primary text-decoration-none">Read story <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i></a>
                                    </div>
                                </div>
                            </article>`:``}
                        </div>
                    </div>
                </div>
            </header>

            <section id="journal-archive" class="py-100 section-theme-light border-top border-bottom border-secondary border-opacity-10">
                <div class="container">
                    <div class="journal-listing">
                        <div class="journal-listing__heading">
                            <div>
                                <span class="journal-kicker">FRESH PERSPECTIVES</span>
                                <h2 class="text-dark">From the engineering &amp; design journal</h2>
                            </div>
                            <label class="journal-search glass-card">
                                <i class="bi bi-search" aria-hidden="true"></i>
                                <input id="publicBlogSearch" type="search" value="${e(r)}" placeholder="Search articles..." aria-label="Search published articles">
                            </label>
                        </div>

                        <div class="journal-filters" role="group" aria-label="Filter articles by topic">
                            ${[`all`,...h].map(t=>`<button type="button" data-blog-topic="${e(t)}" class="${i===t?`is-active`:``}">${t===`all`?`All topics`:e(t)}</button>`).join(``)}
                            ${g?`<button type="button" id="clearAuthorFilter" class="is-active"><i class="bi bi-person-check me-1" aria-hidden="true"></i>${e(g.name)} <i class="bi bi-x ms-1" aria-hidden="true"></i></button>`:``}
                        </div>

                        <div id="publicBlogResults" class="row g-4">
                            ${w.map(e=>`<div class="col-md-6 col-xl-4">${p(e,f.get(e.authorId))}</div>`).join(``)||`<div class="col-12"><div class="journal-empty glass-card"><i class="bi bi-search" aria-hidden="true"></i><p>${m.length?`No stories match those filters.`:`The next story is in the works. Check back soon.`}</p>${m.length?`<button class="btn btn-outline-primary rounded-pill" id="clearBlogFilters">Clear filters</button>`:``}</div></div>`}
                        </div>

                        <div class="journal-count d-flex flex-wrap justify-content-between align-items-center gap-3 mt-4">
                            <span>${_.length?`Showing ${C+1}–${Math.min(C+x,_.length)} of ${_.length} articles`:`0 articles`}</span>
                            ${S>1?`<nav class="d-flex align-items-center gap-2" aria-label="Journal pages"><button type="button" id="blogPagePrevious" class="btn btn-sm btn-outline-secondary rounded-pill" ${l===1?`disabled`:``}>Previous</button><span class="small">Page ${l} of ${S}</span><button type="button" id="blogPageNext" class="btn btn-sm btn-outline-secondary rounded-pill" ${l===S?`disabled`:``}>Next</button></nav>`:``}
                        </div>
                    </div>
                </div>
            </section>

            <section id="contributors" class="py-100">
                <div class="container">
                    <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                        <div>
                            <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-2 small fw-bold text-uppercase tracking-widest mb-2">Editorial Staff</span>
                            <h2 class="display-6 fw-black text-dark mb-1">Meet the XIVIG Contributors</h2>
                            <p class="text-secondary mb-0" style="max-width: 600px;">Click any contributor card to filter the journal archive by their published guides and tutorials.</p>
                        </div>
                        ${g?`<button type="button" id="resetContributorFilter" class="btn btn-outline-primary rounded-pill px-4 fw-bold"><i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i>Show All Contributors</button>`:``}
                    </div>
                    <div class="row g-4">
                        ${(n.authors||[]).map(t=>{let n=m.filter(e=>e.authorId===t.id),r=n.reduce((e,t)=>e+(Number(t.readMinutes)||4),0),i=new Set(n.map(e=>e.category).filter(Boolean)).size,a=o===t.id;return`
                        <div class="col-md-6 col-lg-4">
                            <article class="elite-section-card elite-author-card ${a?`is-active`:``}" data-blog-author-card="${e(t.id)}" role="button" tabindex="0" aria-pressed="${a?`true`:`false`}" aria-label="Filter articles by ${e(t.name)}">
                                <div>
                                    <div class="elite-section-card__top">
                                        <span class="badge rounded-pill ${a?`bg-primary text-white`:`bg-primary bg-opacity-10 text-primary`} extra-small fw-bold px-2.5 py-1">
                                            ${a?`ACTIVE FILTER`:e(t.role||`Contributor`)}
                                        </span>
                                        <span class="elite-section-card__meta-pill">
                                            <i class="bi bi-journal-text text-primary" aria-hidden="true"></i>
                                            <span>${n.length} ${n.length===1?`Article`:`Articles`}</span>
                                        </span>
                                    </div>
                                    <div class="d-flex align-items-center gap-3 mb-3">
                                        <div class="elite-author-card__avatar-wrap">
                                            <img src="${e(c(t.avatar))}" alt="${e(t.name)}" class="elite-author-card__avatar" width="58" height="58">
                                            <span class="elite-author-card__status-dot" title="Active Contributor"></span>
                                        </div>
                                        <div class="min-width-0">
                                            <h3 class="h6 fw-black text-dark mb-0 text-truncate">${e(t.name)}</h3>
                                            <span class="extra-small fw-bold text-primary">${e(t.role||`Contributor`)}</span>
                                        </div>
                                    </div>
                                    <p class="small text-secondary mb-0" style="line-height: 1.65;">${e(t.bio||`Engineering and design systems contributor at XIVIG.`)}</p>
                                    <div class="elite-author-card__stats">
                                        <span class="elite-section-card__meta-pill"><i class="bi bi-clock text-info" aria-hidden="true"></i> ${r} min read</span>
                                        <span class="elite-section-card__meta-pill"><i class="bi bi-tags text-success" aria-hidden="true"></i> ${i||1} Topic${i===1?``:`s`}</span>
                                    </div>
                                </div>
                                <div class="elite-section-card__footer">
                                    <span class="extra-small fw-semibold text-secondary">${a?`Showing contributor archive`:`Explore authored guides`}</span>
                                    <span class="elite-section-card__action">${a?`Clear Filter`:`Filter Posts`}</span>
                                </div>
                            </article>
                        </div>`}).join(``)}
                    </div>
                </div>
            </section>`,t.querySelector(`#publicBlogSearch`)?.addEventListener(`input`,e=>{r=e.target.value,l=1,u();let n=t.querySelector(`#publicBlogSearch`);n?.focus(),n?.setSelectionRange(r.length,r.length)}),t.querySelectorAll(`[data-blog-topic]`).forEach(e=>e.addEventListener(`click`,()=>{i=e.dataset.blogTopic,l=1,u()})),t.querySelector(`#clearAuthorFilter`)?.addEventListener(`click`,()=>{o=`all`,l=1,u()}),t.querySelector(`#resetContributorFilter`)?.addEventListener(`click`,()=>{o=`all`,l=1,u()}),t.querySelectorAll(`[data-blog-author-card]`).forEach(e=>{let t=()=>{let t=e.dataset.blogAuthorCard||`all`;o=o===t?`all`:t,l=1,u(),document.getElementById(`journal-archive`)?.scrollIntoView({behavior:`smooth`,block:`start`})};e.addEventListener(`click`,t),e.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),t())})}),t.querySelector(`#clearBlogFilters`)?.addEventListener(`click`,()=>{i=`all`,o=`all`,r=``,u()}),t.querySelector(`#blogPagePrevious`)?.addEventListener(`click`,()=>{l=Math.max(1,l-1),u(),t.querySelector(`.journal-listing`)?.scrollIntoView({behavior:`smooth`,block:`start`})}),t.querySelector(`#blogPageNext`)?.addEventListener(`click`,()=>{l=Math.min(S,l+1),u(),t.querySelector(`.journal-listing`)?.scrollIntoView({behavior:`smooth`,block:`start`})})};u(),n(u)}function g(){let e=document.getElementById(`blogNewsletterForm`);if(!e)return;let t=e.querySelector(`[name="email"]`),n=e.querySelector(`[name="consentConfirmed"]`),r=document.getElementById(`blogNewsletterFeedback`),o=e.querySelector(`button[type="submit"]`);a().blogSettings?.newsletterEnabled===!1?(e.setAttribute(`aria-disabled`,`true`),t.disabled=!0,n.disabled=!0,o.disabled=!0,r&&(r.textContent=`Newsletter sign-ups are currently closed.`)):e.addEventListener(`submit`,a=>{if(a.preventDefault(),e.reportValidity()){o.disabled=!0;try{let a=i(t.value,n.checked);r&&(r.textContent=a.alreadySubscribed?`This email is already subscribed.`:`You’re subscribed. Thanks for joining the digest.`),e.reset()}catch(e){r&&(r.textContent=e.message||`We could not save your subscription. Please try again.`)}finally{o.disabled=!1}}})}function _(){let t=document.getElementById(`publicBlogArticleRoot`);if(!t)return;let i=``,l=new URLSearchParams(window.location.search),p=()=>{let n=a(),m=l.get(`slug`),h=(n.posts||[]).filter(e=>e.status===`published`).sort((e,t)=>Number(t.publishedAt||0)-Number(e.publishedAt||0)),g=m?h.find(e=>e.slug===m):h[0];if(!g){document.title=`Article not found — XIVIG Journal`,t.innerHTML=`<section class="container py-5"><div class="journal-not-found glass-card"><span class="journal-kicker">404 · ARTICLE NOT FOUND</span><h1>This story isn’t available.</h1><p>It may have been moved or unpublished. Browse the latest articles instead.</p><a href="blog.html" class="btn btn-primary rounded-pill px-4">Back to the journal</a></div></section>`;return}let _=new Map((n.authors||[]).map(e=>[e.id,e])).get(g.authorId),v=(n.comments||[]).filter(e=>e.postId===g.id&&e.status===`approved`).sort((e,t)=>Number(e.createdAt)-Number(t.createdAt)),y=h.filter(e=>e.id!==g.id).slice(0,3),b=n.blogSettings||{},x=new DOMParser().parseFromString(o(g.contentMarkdown||g.excerpt||``),`text/html`),S=new Set,C=Array.from(x.body.querySelectorAll(`h2, h3, h4, h5`)).map((e,t)=>{let n=e.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-|-$/g,``)||`section-${t+1}`,r=n,i=2;for(;S.has(r);)r=`${n}-${i++}`;return S.add(r),e.id=r,{id:r,title:e.textContent.trim()}}),w=x.body.innerHTML,T=String(b.seoTitleTemplate||``).trim(),E=g.seo?.title||(T?T.replace(/%title%/gi,g.title):`${g.title} — ${b.siteName||`XIVIG Journal`}`),D=g.seo?.description||g.excerpt||b.description||``;if(document.title=E,d(`description`,D),d(`og:title`,E,`property`),d(`og:description`,D,`property`),b.baseUrl)try{let e=document.head.querySelector(`link[rel="canonical"]`);e||(e=document.createElement(`link`),e.rel=`canonical`,document.head.append(e)),e.href=new URL(`blog-detail.html?slug=${encodeURIComponent(g.slug)}`,`${b.baseUrl.replace(/\/$/,``)}/`).href}catch{}t.innerHTML=`
            <header class="hero-section mt-0 position-relative overflow-hidden">
                <div class="hero-ambient-glow hero-ambient-glow--1"></div>
                <div class="hero-ambient-glow hero-ambient-glow--2"></div>
                <div class="container position-relative z-2">
                    <nav class="journal-breadcrumb" aria-label="Breadcrumb">
                        <a href="${u(`index.html`)}">XIVIG</a>
                        <i class="bi bi-chevron-right" aria-hidden="true"></i>
                        <a href="blog.html">Journal</a>
                        <i class="bi bi-chevron-right" aria-hidden="true"></i>
                        <span>${e(g.category||`Article`)}</span>
                    </nav>
                    <div class="row g-5 align-items-center">
                        <div class="col-lg-7">
                            <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-1.5 extra-small fw-bold text-uppercase tracking-wider mb-3">${e(g.category||`XIVIG JOURNAL`)}</span>
                            <h1 class="display-5 fw-black text-dark mb-3 lh-sm">${e(g.title)}</h1>
                            <p class="lead text-secondary mb-4" style="line-height: 1.75;">${e(g.excerpt||``)}</p>
                            <div class="journal-byline">
                                <span class="journal-avatar">${e(f(_?.name))}</span>
                                <span>
                                    <strong class="text-dark">${e(_?.name||`XIVIG Editorial`)}</strong>
                                    <small>${e(_?.role||`Engineering Team`)} · ${s(g.publishedAt)} · ${Number(g.readMinutes)||4} min read</small>
                                </span>
                            </div>
                        </div>
                        <div class="col-lg-5">
                            <div class="glass-card p-2 shadow-2xl overflow-hidden">
                                <img src="${e(c(g.featuredImage))}" alt="${e(g.title)}" class="img-fluid rounded-4 w-100" style="aspect-ratio: 16/10; object-fit: cover;">
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <section class="py-5 section-theme-light border-top border-secondary border-opacity-10">
                <div class="container py-4">
                    <div class="journal-article-wrap">
                        <div class="row g-4 align-items-start">
                            <div class="col-xl-8">
                                <article class="journal-prose glass-card p-4 p-md-5 shadow-sm">
                                    ${w}
                                    <div class="journal-tags mt-5">
                                        ${(g.tags||[]).map(t=>`<span>#${e(t)}</span>`).join(``)}
                                    </div>
                                </article>
                            </div>

                            <aside class="col-xl-4 journal-article-sidebar" aria-label="Article sidebar">
                                <section class="learner-side-card mb-4">
                                    <span class="academy-kicker">ON THIS PAGE</span>
                                    <div class="learner-side-card__progress">
                                        <div class="learner-side-card__progress-ring" style="--learner-progress: 100%">
                                            <span>${Number(g.readMinutes)||4}<small>m</small></span>
                                        </div>
                                        <div>
                                            <h2 class="h6 fw-bold mb-1">In this story</h2>
                                            <p class="small text-muted mb-0">Jump directly to any section in this guide.</p>
                                        </div>
                                    </div>
                                    ${C.length?`<nav class="journal-side-nav mb-3" aria-label="Article sections">${C.map(t=>`<a href="#${e(t.id)}"><span>${e(t.title)}</span><i class="bi bi-arrow-down-right" aria-hidden="true"></i></a>`).join(``)}</nav>`:`<p class="small text-muted mb-3">A focused read with no sub-sections.</p>`}
                                    <div class="learner-side-card__meta">
                                        <span>${C.length} section${C.length===1?``:`s`}</span>
                                        <span>${e(s(g.publishedAt))}</span>
                                    </div>
                                </section>

                                ${_?`
                                <section class="learner-side-card mb-4">
                                    <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
                                        <div>
                                            <span class="academy-kicker">ABOUT THE AUTHOR</span>
                                            <h2 class="h5 fw-bold mb-0 mt-1">${e(_.name)}</h2>
                                        </div>
                                        <img src="${e(c(_.avatar))}" alt="${e(_.name)}" class="rounded-circle border flex-shrink-0" width="44" height="44" style="object-fit: cover;">
                                    </div>
                                    <p class="small text-muted mb-3">${e(_.bio||``)}</p>
                                    <div class="learner-side-card__meta">
                                        <span>${e(_.role||`XIVIG Editorial`)}</span>
                                        <span>${e(g.category||`Journal`)}</span>
                                    </div>
                                </section>`:``}

                                ${y.length?`
                                <section class="learner-side-card">
                                    <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
                                        <div>
                                            <span class="academy-kicker">UP NEXT</span>
                                            <h2 class="h5 fw-bold mb-0 mt-1">Keep reading</h2>
                                        </div>
                                        <i class="bi bi-journal-richtext fs-4 text-primary" aria-hidden="true"></i>
                                    </div>
                                    ${y.map(t=>`<a class="learner-certificate" href="blog-detail.html?slug=${encodeURIComponent(t.slug)}"><span class="learner-certificate__icon"><i class="bi bi-file-earmark-text" aria-hidden="true"></i></span><span><strong>${e(t.title)}</strong><small>${e(t.category||`Journal`)} · ${Number(t.readMinutes)||4} min read</small></span><i class="bi bi-arrow-up-right ms-auto" aria-hidden="true"></i></a>`).join(``)}
                                </section>`:``}

                                <div class="learner-dashboard__help mt-4">
                                    <i class="bi bi-share" aria-hidden="true"></i>
                                    <div class="w-100">
                                        <strong>Share or keep exploring</strong>
                                        <p>Copy a direct link to this article or return to the full journal archive.</p>
                                        <div class="d-flex flex-wrap gap-2 mt-2">
                                            <button type="button" class="btn btn-primary btn-sm rounded-pill px-3" id="copyArticleLink"><i class="bi bi-link-45deg me-1" aria-hidden="true"></i>Copy article link</button>
                                            <a href="blog.html" class="btn btn-outline-primary btn-sm rounded-pill px-3">All articles</a>
                                        </div>
                                    </div>
                                </div>
                            </aside>
                        </div>

                        <section class="journal-comments glass-card shadow-sm mt-5" id="comments">
                            <div class="journal-comments__heading">
                                <span class="journal-kicker">CONVERSATION</span>
                                <h2>Join the discussion</h2>
                                <p>Comments are reviewed to keep the conversation useful and welcoming.</p>
                            </div>
                            ${v.length?`<div class="journal-comment-list">${v.map(t=>`<article class="journal-comment"><span class="journal-avatar journal-avatar--small">${e((t.name||`X`).slice(0,1).toUpperCase())}</span><div><div class="journal-comment__meta"><strong>${e(t.name)}</strong><time>${s(t.createdAt)}</time></div><p>${e(t.content)}</p></div></article>`).join(``)}</div>`:`<p class="journal-no-comments">Be the first to leave a thoughtful comment.</p>`}
                            ${b.commentsEnabled===!1?`<p class="journal-comments-disabled">Comments are currently closed for this article.</p>`:`<form class="journal-comment-form" id="publicCommentForm"><div class="row g-3"><div class="col-md-6"><label for="publicCommentName">Name</label><input class="form-control" id="publicCommentName" name="name" maxlength="64" required></div><div class="col-md-6"><label for="publicCommentEmail">Email <span>(not published)</span></label><input class="form-control" id="publicCommentEmail" name="email" type="email" maxlength="120"></div><div class="col-12"><label for="publicCommentText">Your comment</label><textarea class="form-control" id="publicCommentText" name="content" maxlength="2000" rows="4" required></textarea></div><div class="col-12 d-flex flex-wrap justify-content-between align-items-center gap-3"><span class="small text-muted" id="publicCommentFeedback" role="status">${e(i||(b.moderationRequired===!1?`Your comment will appear right away.`:`Your comment will appear after review.`))}</span><button class="btn btn-primary rounded-pill px-4 fw-bold" type="submit">Post comment <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i></button></div></div></form>`}
                        </section>
                    </div>
                </div>
            </section>`,t.querySelector(`#copyArticleLink`)?.addEventListener(`click`,async e=>{try{await navigator.clipboard.writeText(window.location.href),e.currentTarget.innerHTML=`<i class="bi bi-check2 me-1" aria-hidden="true"></i>Link copied`}catch{e.currentTarget.textContent=window.location.href}}),t.querySelector(`#publicCommentForm`)?.addEventListener(`submit`,e=>{e.preventDefault();let n=new FormData(e.currentTarget);try{r({postId:g.id,name:n.get(`name`),email:n.get(`email`),content:n.get(`content`),status:b.moderationRequired===!1?`approved`:`pending`}),i=b.moderationRequired===!1?`Thanks for joining the conversation.`:`Thanks — your comment is awaiting review.`,p()}catch(e){let n=t.querySelector(`#publicCommentFeedback`);n&&(n.textContent=e.message)}})};p(),n(p)}export{m as initBlogHomeTeasers,_ as initPublicBlogArticlePage,h as initPublicBlogPage,g as initPublicNewsletterForm};