import{t as e}from"./sweet-alert.js";import{t}from"./security.js";import{M as n,N as r,b as i,k as a,x as o}from"./apps-store.js";var s={inbox:{label:`Inbox`,badge:`INBOX`},starred:{label:`Starred`,badge:`STARRED`},sent:{label:`Sent`,badge:`SENT`},drafts:{label:`Drafts`,badge:`DRAFTS`},archive:{label:`Archive`,badge:`ARCHIVE`},spam:{label:`Spam`,badge:`SPAM`},trash:{label:`Trash`,badge:`TRASH`}},c=(e=``)=>e.split(`<`)[0].trim()||e||`Unknown`,l=(e=``)=>{let t=String(e).match(/<([^>]+)>/);return t?t[1]:e},u=(e=``)=>{let t=String(e).trim().split(/\s+/).filter(Boolean);return t.length?t.length===1?t[0].slice(0,2).toUpperCase():`${t[0][0]}${t[t.length-1][0]}`.toUpperCase():`XV`},d=(e=``,t=``)=>{let n=document.querySelector(`.mail-sidebar`);if(!n)return;let r=i().emails||[],a={inbox:r.filter(e=>e.folder===`inbox`&&e.unread).length,starred:r.filter(e=>e.starred).length,sent:r.filter(e=>e.folder===`sent`).length,drafts:r.filter(e=>e.folder===`drafts`).length,archive:r.filter(e=>e.folder===`archive`).length,spam:r.filter(e=>e.folder===`spam`).length,trash:r.filter(e=>e.folder===`trash`).length};Object.entries(a).forEach(([r,i])=>{let a=n.querySelector(`[data-mail-count="${r}"]`);a&&(a.textContent=String(i),a.classList.toggle(`d-none`,i<=0));let o=n.querySelector(`[data-mail-folder="${r}"]`);o&&e!==null&&o.classList.toggle(`is-active`,!t&&e===r)}),n.querySelectorAll(`[data-mail-label]`).forEach(e=>{if(t!==null){let n=e.getAttribute(`data-mail-label`)||``;e.classList.toggle(`is-active`,!!t&&n.toLowerCase()===t.toLowerCase())}})},f=()=>{let a=document.getElementById(`mailboxRoot`);if(!a)return;let f=a.querySelector(`#mailboxWorkspace`)||a,p=new URLSearchParams(window.location.search),m=p.get(`folder`)||`inbox`,h=p.get(`q`)||``,g=p.get(`q`)||``,_=new Set,v=``,y=()=>{let e=a.querySelector(`.mail-sidebar`);e&&e.dataset.mailBound!==`1`&&(e.dataset.mailBound=`1`,e.querySelectorAll(`[data-mail-folder]`).forEach(e=>{e.addEventListener(`click`,t=>{t.preventDefault(),m=e.getAttribute(`data-mail-folder`)||`inbox`,g=``,h=``,_.clear(),v=``,b()})}),e.querySelectorAll(`[data-mail-label]`).forEach(e=>{e.addEventListener(`click`,t=>{t.preventDefault();let n=e.getAttribute(`data-mail-label`)||``;g=n,h=n,_.clear(),v=``,b()})}))},b=()=>{let a=i().emails||[],p=h.trim().toLowerCase(),y=s[m]||s.inbox,x=a.filter(e=>{if(!g){if(m===`starred`){if(!e.starred)return!1}else if(e.folder!==m)return!1}if(p){let t=(e.attachments||[]).map(e=>e.name).join(` `);if(!`${e.from} ${e.to} ${e.subject} ${e.body} ${t}`.toLowerCase().includes(p))return!1}return!0}),S=a.find(e=>e.id===v)||x[0];d(m,g),f.innerHTML=`
            <div class="card-box mail-pane mb-4">
                <div class="mail-pane__header">
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">${t(g?`LABEL`:y.badge)}</span>
                        <h2 class="h5 mb-0 fw-bold text-main">${t(g?`Filter: ${g}`:y.label)}</h2>
                        <span class="extra-small text-muted">(${x.length})</span>
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <div class="input-group input-group-sm" style="width: 230px;">
                            <span class="input-group-text"><i class="bi bi-search" aria-hidden="true"></i></span>
                            <input type="search" id="mailSearchInput" class="form-control" placeholder="Search sender, subject..." value="${t(h)}">
                        </div>
                        <a href="compose.html" class="btn btn-primary btn-sm rounded-pill px-3">
                            <i class="bi bi-pencil-square me-1" aria-hidden="true"></i>Compose
                        </a>
                    </div>
                </div>

                <div class="px-4 py-2 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2" style="background: var(--bg-subtle);">
                    <div class="d-flex align-items-center gap-2">
                        <input type="checkbox" class="form-check-input mt-0" id="mailSelectAll" aria-label="Select all visible mail">
                        <div class="d-flex flex-wrap gap-1.5">
                            <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="mailBulkArchiveBtn" title="Archive selected">
                                <i class="bi bi-archive me-1" aria-hidden="true"></i>Archive
                            </button>
                            <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="mailBulkSpamBtn" title="Mark spam">
                                <i class="bi bi-shield-exclamation me-1" aria-hidden="true"></i>Spam
                            </button>
                            <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-3" id="mailBulkDeleteBtn" title="Move to trash">
                                <i class="bi bi-trash3 me-1" aria-hidden="true"></i>Trash
                            </button>
                        </div>
                    </div>
                    ${g?`<button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="mailClearFilterBtn">Clear Filter</button>`:``}
                </div>

                <div class="table-responsive px-3 py-2">
                    <table class="table mail-table align-middle mb-0">
                        <tbody>
                            ${x.length===0?`<tr><td class="p-4 text-center text-muted">No messages in ${t(g||y.label)}.</td></tr>`:x.map(e=>`
                                <tr class="mail-item ${e.unread?`is-unread`:``} ${S?.id===e.id?`table-active`:``}" data-mail-row="${t(e.id)}">
                                    <td class="ps-4" style="width: 42px;"><input type="checkbox" class="form-check-input mail-row-cb" value="${t(e.id)}" ${_.has(e.id)?`checked`:``} aria-label="Select email"></td>
                                    <td style="width: 36px;"><button type="button" class="btn btn-link p-0 mail-item__star ${e.starred?`text-warning`:``}" data-mail-star="${t(e.id)}" aria-label="Star"><i class="bi ${e.starred?`bi-star-fill`:`bi-star`}"></i></button></td>
                                    <td style="width: 175px;" class="text-truncate fs-13 mail-item__sender text-main">${t(c(e.from))}</td>
                                    <td>
                                        <button type="button" class="btn btn-link p-0 text-start text-decoration-none text-main fs-13 mail-item__subject-title" data-mail-open="${t(e.id)}">
                                            ${e.unread?`<span class="badge bg-primary-subtle text-primary rounded-pill me-1 fs-10">New</span>`:``}${t(e.subject)}
                                            <span class="text-muted fw-normal ms-1 d-none d-md-inline">&mdash; ${t(e.preview)}</span>
                                        </button>
                                    </td>
                                    <td class="pe-4 text-end text-nowrap fs-12 text-muted">
                                        ${(e.attachments||[]).length?`<i class="bi bi-paperclip me-2 text-primary" title="Has attachment"></i>`:``}
                                        ${t(e.date)}
                                    </td>
                                </tr>
                            `).join(``)}
                        </tbody>
                    </table>
                </div>
            </div>

            ${S?`
                <div class="card-box mail-pane" id="mailReaderCard">
                    <div class="mail-pane__header">
                        <div class="d-flex flex-wrap align-items-center gap-2">
                            <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">PREVIEW</span>
                            <h3 class="h5 fw-bold text-main mb-0">${t(S.subject)}</h3>
                        </div>
                        <div class="d-flex flex-wrap gap-2">
                            <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="mailToggleReadBtn">
                                <i class="bi bi-envelope${S.unread?`-open`:``} me-1" aria-hidden="true"></i>${S.unread?`Mark Read`:`Mark Unread`}
                            </button>
                            <a href="read.html?id=${encodeURIComponent(S.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                                <i class="bi bi-arrows-fullscreen me-1" aria-hidden="true"></i>Full Reader
                            </a>
                        </div>
                    </div>
                    <div class="mail-pane__body">
                        <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 pb-3 mb-3 border-bottom">
                            <div class="d-flex align-items-center gap-3">
                                <div class="mail-avatar-badge">${t(u(c(S.from)))}</div>
                                <div>
                                    <div class="fw-bold text-main">${t(c(S.from))}</div>
                                    <div class="fs-12 text-muted">From <strong class="text-main">${t(l(S.from))}</strong> &rarr; To ${t(S.to)}</div>
                                </div>
                            </div>
                            <span class="badge bg-secondary-subtle text-main rounded-pill px-3 py-1 fw-semibold">${t(S.date)}</span>
                        </div>
                        <div class="mail-pane__message-box mb-3">${t(S.body)}</div>
                        ${(S.attachments||[]).length?`
                            <div class="d-flex flex-wrap gap-2">
                                ${S.attachments.map(e=>`
                                    <span class="mail-attachment-pill">
                                        <i class="bi bi-paperclip text-primary" aria-hidden="true"></i>
                                        <span>${t(e.name)}</span>
                                        <span class="text-muted">(${e.sizeKb||10} KB)</span>
                                    </span>
                                `).join(``)}
                            </div>
                        `:``}
                    </div>
                    <div class="mail-pane__footer">
                        <a href="compose.html?subject=${encodeURIComponent(`Fwd: ${S.subject}`)}&body=${encodeURIComponent(S.body)}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                            <i class="bi bi-forward me-1" aria-hidden="true"></i>Forward
                        </a>
                        <a href="compose.html?to=${encodeURIComponent(l(S.from))}&subject=${encodeURIComponent(`Re: ${S.subject}`)}" class="btn btn-primary btn-sm rounded-pill px-4">
                            <i class="bi bi-reply-fill me-1" aria-hidden="true"></i>Reply
                        </a>
                    </div>
                </div>
            `:``}
        `;let C=f.querySelector(`#mailSearchInput`);C&&C.addEventListener(`input`,e=>{h=e.target.value,g=``,b();let t=f.querySelector(`#mailSearchInput`);t&&(t.focus(),t.setSelectionRange(t.value.length,t.value.length))}),f.querySelector(`#mailClearFilterBtn`)?.addEventListener(`click`,()=>{g=``,h=``,b()}),f.querySelector(`#mailSelectAll`)?.addEventListener(`change`,e=>{e.target.checked?x.forEach(e=>_.add(e.id)):_.clear(),b()}),f.querySelectorAll(`.mail-row-cb`).forEach(e=>{e.addEventListener(`change`,()=>{e.checked?_.add(e.value):_.delete(e.value)})}),f.querySelectorAll(`[data-mail-star]`).forEach(e=>{e.addEventListener(`click`,()=>{r(e.getAttribute(`data-mail-star`)),b()})}),f.querySelectorAll(`[data-mail-open]`).forEach(e=>{e.addEventListener(`click`,()=>{v=e.getAttribute(`data-mail-open`)||``,n(v,!1),b()})}),f.querySelector(`#mailToggleReadBtn`)?.addEventListener(`click`,()=>{S&&(n(S.id,!S.unread),b())});let w=(t,n)=>{let r=_.size>0?[..._]:S?[S.id]:[];if(!r.length)return e.toast(`Select at least one message.`,`warning`);let i=o(r,t);_.clear(),e.toast(`Moved ${i} message(s) to ${n}.`,`success`),b()};f.querySelector(`#mailBulkArchiveBtn`)?.addEventListener(`click`,()=>w(`archive`,`Archive`)),f.querySelector(`#mailBulkSpamBtn`)?.addEventListener(`click`,()=>w(`spam`,`Spam`)),f.querySelector(`#mailBulkDeleteBtn`)?.addEventListener(`click`,()=>w(`trash`,`Trash`))};y(),b()},p=()=>{let n=document.getElementById(`composeForm`);if(!n)return;d(null,null);let r=new URLSearchParams(window.location.search),i=document.getElementById(`composeToInput`),o=document.getElementById(`composeSubjectInput`),s=document.getElementById(`composeBodyInput`),c=document.getElementById(`composeAttachInput`),l=document.getElementById(`composeAttachList`);i&&r.get(`to`)&&(i.value=r.get(`to`)),o&&r.get(`subject`)&&(o.value=r.get(`subject`)),s&&r.get(`body`)&&(s.value=r.get(`body`));let u=[];c?.addEventListener(`change`,e=>{u=Array.from(e.target.files||[]).map(e=>({name:e.name,sizeKb:Math.max(1,Math.round(e.size/1024))})),l&&(l.innerHTML=u.map(e=>`<span class="badge bg-secondary-subtle text-main rounded-pill px-2 py-1 me-1"><i class="bi bi-paperclip me-1"></i>${t(e.name)}</span>`).join(``))}),document.getElementById(`composeSaveDraftBtn`)?.addEventListener(`click`,()=>{a({to:i?.value||``,subject:o?.value||`Draft Message`,body:s?.value||``,attachments:u,isDraft:!0}),d(null,null),e.toast(`Saved message to Drafts.`,`info`)}),n.addEventListener(`submit`,t=>{t.preventDefault();try{a({to:i?.value||``,subject:o?.value||``,body:s?.value||``,attachments:u,isDraft:!1}),d(null,null),e.toast(`Message sent to ${i?.value}.`,`success`),n.reset(),u=[],l&&(l.innerHTML=``)}catch(t){e.toast(t.message||`Unable to send email.`,`error`)}})},m=()=>{if(!document.getElementById(`mailReaderRoot`))return;let a=new URLSearchParams(window.location.search).get(`id`)||``,f=()=>{let p=i().emails||[],m=p.find(e=>e.id===a)||p.find(e=>e.folder===`inbox`)||p[0];if(d(m?.folder||`inbox`,``),!m)return;let h=c(m.from),g=l(m.from),_=s[m.folder]||s.inbox,v=document.getElementById(`readFolderBadge`),y=document.getElementById(`readSubjectTitle`),b=document.getElementById(`readAvatarInitials`),x=document.getElementById(`readSenderName`),S=document.getElementById(`readSenderEmail`),C=document.getElementById(`readRecipient`),w=document.getElementById(`readDateLabel`),T=document.getElementById(`readMessageBody`),E=document.getElementById(`readAttachmentsWrap`),D=document.getElementById(`readAttachCount`),O=document.getElementById(`readAttachmentsList`),k=document.getElementById(`readStarBtn`),A=document.getElementById(`readToggleUnreadBtn`),j=document.getElementById(`readTrashBtn`),M=document.getElementById(`readForwardLink`),N=document.getElementById(`readReplyLink`);v&&(v.textContent=_.badge),y&&(y.textContent=m.subject),b&&(b.textContent=u(h)),x&&(x.textContent=h),S&&(S.textContent=g),C&&(C.textContent=m.to),w&&(w.textContent=m.date),T&&(T.textContent=m.body);let P=m.attachments||[];E&&E.classList.toggle(`d-none`,P.length===0),D&&(D.textContent=String(P.length)),O&&(O.innerHTML=P.map(e=>`
                <span class="mail-attachment-pill">
                    <i class="bi bi-paperclip text-primary" aria-hidden="true"></i>
                    <span>${t(e.name)}</span>
                    <span class="text-muted">(${e.sizeKb||10} KB)</span>
                </span>
            `).join(``)),k&&(k.classList.toggle(`text-warning`,!!m.starred),k.innerHTML=`<i class="bi ${m.starred?`bi-star-fill`:`bi-star`} me-1" aria-hidden="true"></i>${m.starred?`Starred`:`Star`}`,k.onclick=()=>{r(m.id),f()}),A&&(A.innerHTML=`<i class="bi bi-envelope${m.unread?`-open`:``} me-1" aria-hidden="true"></i>${m.unread?`Mark Read`:`Mark Unread`}`,A.onclick=()=>{n(m.id,!m.unread),f()}),j&&(j.onclick=()=>{o([m.id],`trash`),e.toast(`Moved message to Trash.`,`success`),f()}),M&&M.setAttribute(`href`,`compose.html?subject=${encodeURIComponent(`Fwd: ${m.subject}`)}&body=${encodeURIComponent(m.body)}`),N&&N.setAttribute(`href`,`compose.html?to=${encodeURIComponent(g)}&subject=${encodeURIComponent(`Re: ${m.subject}`)}`)};f()};export{p as initComposeMail,f as initMailSelection,m as initReadMail};