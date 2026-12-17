import{i as e,n as t,t as n}from"./security.js";var r=()=>{let r={debounceTime:300,minQueryLength:2},i={input:document.getElementById(`liveSearch`),results:document.getElementById(`searchResults`),loader:document.getElementById(`searchLoader`)};if(!i.input||!i.results)return;let a=e=>{e?i.loader.classList.remove(`d-none`):i.loader.classList.add(`d-none`)},o=(e=`Start typing to see results...`)=>`
        <div class="list-group-item border-0 py-5 text-center text-muted bg-white">
            <i class="bi bi-cursor fs-1 opacity-25 d-block mb-3"></i>
            ${e}
        </div>`,s=async e=>(await new Promise(e=>setTimeout(e,200)),[{title:`Inbox - Alexander Pierce`,category:`Messages`,icon:`bi-envelope`,path:`inbox.html`},{title:`Project Xivig Documentation`,category:`Files`,icon:`bi-file-earmark-pdf`,path:`documentation.html`},{title:`Dashboard Style 2`,category:`Pages`,icon:`bi-layout-sidebar`,path:`dashboard-v2.html`}].filter(t=>t.title.toLowerCase().includes(e.toLowerCase()))),c=r=>`
        <a href="${n(e(r.path,{fallback:`#`,allowExternal:!1,allowHash:!0}))}" class="list-group-item list-group-item-action border-0 rounded-4 py-3 px-4 result-item bg-transparent">
            <div class="d-flex align-items-center">
                <div class="bg-light p-2 rounded-3 me-3 text-primary">
                    <i class="bi ${t(r.icon,`bi-file-earmark`)} fs-5" aria-hidden="true"></i>
                </div>
                <div>
                    <h6 class="mb-0 fw-bold">${n(r.title)}</h6>
                    <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.65rem;">${n(r.category)}</small>
                </div>
                <i class="bi bi-chevron-right ms-auto text-muted small" aria-hidden="true"></i>
            </div>
        </a>`,l=e=>{e.length===0?i.results.innerHTML=o(`No matches found.`):i.results.innerHTML=e.map(e=>c(e)).join(``)},u=async e=>{if(e.length<r.minQueryLength)i.results.innerHTML=o();else{a(!0);try{let t=await s(e);l(t)}catch{i.results.innerHTML=o(`An error occurred.`)}finally{a(!1)}}},d;i.input.addEventListener(`input`,e=>{let t=e.target.value.trim();clearTimeout(d),d=setTimeout(()=>u(t),r.debounceTime)})};export{r as initSearchApp};