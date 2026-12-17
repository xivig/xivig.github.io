import{t as e}from"./sweet-alert.js";import{t}from"./security.js";import{r as n}from"./cms-assets.js";import{O as r,b as i,j as a,s as o}from"./apps-store.js";var s=()=>{let s=document.getElementById(`chatAppRoot`);if(!s)return;let c=`chat-1`,l=``,u=null,d=()=>{let f=i().chats||[];!f.some(e=>e.id===c)&&f.length&&(c=f[0].id);let p=f.find(e=>e.id===c)||f[0],m=l.trim().toLowerCase(),h=f.filter(e=>!m||[e.name,e.role,...(e.messages||[]).map(e=>e.text)].join(` `).toLowerCase().includes(m)),g=f.reduce((e,t)=>e+Number(t.unreadCount||0),0);s.innerHTML=`
            <div class="card border rounded-4 overflow-hidden shadow-sm">
                <div class="row g-0" style="min-height: 600px;">
                    <aside class="col-lg-4 col-xl-3 border-end d-flex flex-column" style="background: var(--card-bg);">
                        <div class="p-3 border-bottom d-flex flex-column gap-2">
                            <div class="d-flex align-items-center justify-content-between">
                                <span class="fw-bold text-main fs-14">Conversations <span class="badge bg-primary-subtle text-primary rounded-pill ms-1" id="chatTotalUnreadBadge">${g} unread</span></span>
                                <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-2 py-1 fs-11" id="chatNewThreadBtn">
                                    <i class="bi bi-plus-lg"></i> New
                                </button>
                            </div>
                            <div class="input-group input-group-sm">
                                <span class="input-group-text"><i class="bi bi-search"></i></span>
                                <input type="search" id="chatSearchInput" class="form-control" placeholder="Search people or messages..." value="${t(l)}" aria-label="Search conversations">
                            </div>
                        </div>

                        <div class="list-group list-group-flush flex-grow-1 overflow-auto p-2 d-flex flex-column gap-1" id="chatThreadsList">
                            ${h.length===0?`<div class="p-4 text-center text-muted fs-13">No matching conversations</div>`:h.map(e=>{let r=e.messages?.[e.messages.length-1];return`
                                <button type="button" class="chat__contact list-group-item list-group-item-action p-3 text-start d-flex align-items-center gap-3 ${e.id===p?.id?`is-active`:`bg-transparent`}" data-chat-id="${t(e.id)}">
                                    <div class="position-relative flex-shrink-0">
                                        <img src="${t(n(e.avatar,`avatar-01.jpg`))}" alt="${t(e.name)}" class="rounded-circle object-fit-cover" width="44" height="44">
                                        <span class="position-absolute bottom-0 end-0 rounded-circle border border-2 border-white ${e.status===`online`?`bg-success`:`bg-warning`}" style="width:11px;height:11px;"></span>
                                    </div>
                                    <div class="flex-grow-1 min-w-0 overflow-hidden">
                                        <div class="d-flex justify-content-between align-items-center mb-1">
                                            <span class="fw-bold fs-13 text-main text-truncate">${t(e.name)}</span>
                                            ${e.unreadCount>0?`<span class="badge bg-primary rounded-pill fs-10">${e.unreadCount}</span>`:`<span class="fs-11 text-muted">${t(r?.time||``)}</span>`}
                                        </div>
                                        <div class="fs-12 text-muted text-truncate">${t(r?.text||(r?.attachment?`📎 ${r.attachment.name}`:e.role))}</div>
                                    </div>
                                </button>`}).join(``)}
                        </div>
                    </aside>

                    <section class="col-lg-8 col-xl-9 d-flex flex-column" style="background: var(--bg-subtle);">
                        ${p?`
                        <div class="p-3 px-4 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2" style="background: var(--card-bg);">
                            <div class="d-flex align-items-center gap-3">
                                <img src="${t(n(p.avatar,`avatar-01.jpg`))}" alt="${t(p.name)}" class="rounded-circle object-fit-cover" width="40" height="40">
                                <div>
                                    <h2 class="h6 fw-bold text-main mb-0">${t(p.name)}</h2>
                                    <div class="fs-12 text-muted">${t(p.role)} &bull; <span class="text-success">${t(p.status)}</span></div>
                                </div>
                            </div>
                            <div class="d-flex gap-2">
                                <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="chatToggleUnreadBtn">
                                    <i class="bi bi-envelope${p.unreadCount>0?`-open`:``} me-1"></i>${p.unreadCount>0?`Mark Read`:`Mark Unread`}
                                </button>
                            </div>
                        </div>

                        <div class="flex-grow-1 p-4 overflow-auto d-flex flex-column gap-3" id="chatMessagesViewport" style="max-height: 440px;">
                            ${(p.messages||[]).map(e=>`
                                <div class="d-flex flex-column ${e.sender===`self`?`align-items-end`:`align-items-start`}">
                                    <div class="p-3 rounded-4 border shadow-2xs" style="max-width: 75%; background: ${e.sender===`self`?`var(--xv-brand, #4059E8)`:`var(--card-bg)`}; color: ${e.sender===`self`?`#FFFFFF`:`var(--text-main)`};">
                                        ${e.text?`<div class="fs-14">${t(e.text)}</div>`:``}
                                        ${e.attachment?`
                                            <div class="mt-2 p-2 rounded-3 border bg-dark bg-opacity-10 d-flex align-items-center gap-2 fs-12">
                                                <i class="bi bi-paperclip"></i>
                                                <span class="fw-semibold">${t(e.attachment.name)}</span>
                                                <span class="opacity-75">(${e.attachment.sizeKb} KB)</span>
                                            </div>
                                        `:``}
                                    </div>
                                    <span class="fs-11 text-muted mt-1 px-1">${t(e.time)}</span>
                                </div>
                            `).join(``)}
                        </div>

                        <form id="chatSendForm" class="p-3 border-top" style="background: var(--card-bg);">
                            ${u?`
                                <div class="mb-2 p-2 px-3 rounded-pill border d-inline-flex align-items-center gap-2 fs-12" style="background: var(--bg-subtle);">
                                    <i class="bi bi-paperclip text-primary"></i>
                                    <span class="fw-semibold text-main">${t(u.name)} (${u.sizeKb} KB)</span>
                                    <button type="button" class="btn-close btn-sm" id="chatClearAttachBtn" aria-label="Remove attachment"></button>
                                </div>
                            `:``}
                            <div class="d-flex align-items-center gap-2">
                                <label class="btn btn-outline-secondary btn-sm rounded-pill px-3 mb-0 cursor-pointer" title="Attach file">
                                    <i class="bi bi-paperclip"></i>
                                    <input type="file" id="chatAttachmentInput" class="d-none">
                                </label>
                                <input type="text" id="chatMessageInput" class="form-control" placeholder="Write a message to ${t(p.name)}..." autocomplete="off">
                                <button type="submit" class="btn btn-primary btn-sm rounded-pill px-4" id="chatSendSubmitBtn">
                                    Send <i class="bi bi-send-fill ms-1"></i>
                                </button>
                            </div>
                        </form>`:`<div class="p-5 text-center text-muted">Select a conversation</div>`}
                    </section>
                </div>
            </div>
        `;let _=s.querySelector(`#chatMessagesViewport`);_&&(_.scrollTop=_.scrollHeight);let v=s.querySelector(`#chatSearchInput`);v&&v.addEventListener(`input`,e=>{l=e.target.value,d();let t=s.querySelector(`#chatSearchInput`);t&&(t.focus(),t.setSelectionRange(t.value.length,t.value.length))}),s.querySelectorAll(`[data-chat-id]`).forEach(e=>{e.addEventListener(`click`,()=>{c=e.getAttribute(`data-chat-id`),a(c,0),d()})}),s.querySelector(`#chatToggleUnreadBtn`)?.addEventListener(`click`,()=>{p&&(a(p.id,p.unreadCount>0?0:1),d())}),s.querySelector(`#chatAttachmentInput`)?.addEventListener(`change`,e=>{let t=e.target.files?.[0];t&&(u={name:t.name,sizeKb:Math.max(1,Math.round(t.size/1024)),mime:t.type||`application/octet-stream`,url:``},d())}),s.querySelector(`#chatClearAttachBtn`)?.addEventListener(`click`,()=>{u=null,d()}),s.querySelector(`#chatSendForm`)?.addEventListener(`submit`,t=>{if(t.preventDefault(),!p)return;let n=s.querySelector(`#chatMessageInput`);try{r(p.id,{text:n?.value||``,attachment:u}),u=null,d()}catch(t){e.toast(t.message||`Enter a message or attachment.`,`warning`)}}),s.querySelector(`#chatNewThreadBtn`)?.addEventListener(`click`,()=>{let t=`Alex Collaborator ${f.length+1}`,n=o(t,`Product Engineering`);c=n.id,e.toast(`Started channel with ${n.name}.`,`success`),d()})};d()};export{s as initChatApp};