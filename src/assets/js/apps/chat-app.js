/**
 * XIVIG Interactive Team Chat Module
 * Multi-conversation threads, unread counts, search filtering, file attachments & live replies.
 */
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { resolveCmsAsset } from '../core/cms-assets.js';
import {
    loadAppsState,
    sendChatMessage,
    setChatUnreadCount,
    createChatThread,
} from '../core/apps-store.js';

export const initChatApp = () => {
    const root = document.getElementById('chatAppRoot');
    if (!root) return;

    let activeChatId = 'chat-1';
    let searchQuery = '';
    let pendingAttachment = null;

    const render = () => {
        const state = loadAppsState();
        const chats = state.chats || [];
        if (!chats.some((c) => c.id === activeChatId) && chats.length) {
            activeChatId = chats[0].id;
        }
        const activeChat = chats.find((c) => c.id === activeChatId) || chats[0];
        const q = searchQuery.trim().toLowerCase();
        const filteredChats = chats.filter((c) => {
            if (!q) return true;
            const hay = [c.name, c.role, ...(c.messages || []).map((m) => m.text)].join(' ').toLowerCase();
            return hay.includes(q);
        });
        const totalUnread = chats.reduce((sum, c) => sum + Number(c.unreadCount || 0), 0);

        root.innerHTML = `
            <div class="card border rounded-4 overflow-hidden shadow-sm">
                <div class="row g-0" style="min-height: 600px;">
                    <aside class="col-lg-4 col-xl-3 border-end d-flex flex-column" style="background: var(--card-bg);">
                        <div class="p-3 border-bottom d-flex flex-column gap-2">
                            <div class="d-flex align-items-center justify-content-between">
                                <span class="fw-bold text-main fs-14">Conversations <span class="badge bg-primary-subtle text-primary rounded-pill ms-1" id="chatTotalUnreadBadge">${totalUnread} unread</span></span>
                                <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-2 py-1 fs-11" id="chatNewThreadBtn">
                                    <i class="bi bi-plus-lg"></i> New
                                </button>
                            </div>
                            <div class="input-group input-group-sm">
                                <span class="input-group-text"><i class="bi bi-search"></i></span>
                                <input type="search" id="chatSearchInput" class="form-control" placeholder="Search people or messages..." value="${escapeHtml(searchQuery)}" aria-label="Search conversations">
                            </div>
                        </div>

                        <div class="list-group list-group-flush flex-grow-1 overflow-auto p-2 d-flex flex-column gap-1" id="chatThreadsList">
                            ${filteredChats.length === 0 ? `<div class="p-4 text-center text-muted fs-13">No matching conversations</div>` : filteredChats.map((c) => {
                                const last = c.messages?.[c.messages.length - 1];
                                const active = c.id === activeChat?.id;
                                return `
                                <button type="button" class="chat__contact list-group-item list-group-item-action p-3 text-start d-flex align-items-center gap-3 ${active ? 'is-active' : 'bg-transparent'}" data-chat-id="${escapeHtml(c.id)}">
                                    <div class="position-relative flex-shrink-0">
                                        <img src="${escapeHtml(resolveCmsAsset(c.avatar, 'avatar-01.jpg'))}" alt="${escapeHtml(c.name)}" class="rounded-circle object-fit-cover" width="44" height="44">
                                        <span class="position-absolute bottom-0 end-0 rounded-circle border border-2 border-white ${c.status === 'online' ? 'bg-success' : 'bg-warning'}" style="width:11px;height:11px;"></span>
                                    </div>
                                    <div class="flex-grow-1 min-w-0 overflow-hidden">
                                        <div class="d-flex justify-content-between align-items-center mb-1">
                                            <span class="fw-bold fs-13 text-main text-truncate">${escapeHtml(c.name)}</span>
                                            ${c.unreadCount > 0 ? `<span class="badge bg-primary rounded-pill fs-10">${c.unreadCount}</span>` : `<span class="fs-11 text-muted">${escapeHtml(last?.time || '')}</span>`}
                                        </div>
                                        <div class="fs-12 text-muted text-truncate">${escapeHtml(last?.text || (last?.attachment ? `📎 ${last.attachment.name}` : c.role))}</div>
                                    </div>
                                </button>`;
                            }).join('')}
                        </div>
                    </aside>

                    <section class="col-lg-8 col-xl-9 d-flex flex-column" style="background: var(--bg-subtle);">
                        ${activeChat ? `
                        <div class="p-3 px-4 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2" style="background: var(--card-bg);">
                            <div class="d-flex align-items-center gap-3">
                                <img src="${escapeHtml(resolveCmsAsset(activeChat.avatar, 'avatar-01.jpg'))}" alt="${escapeHtml(activeChat.name)}" class="rounded-circle object-fit-cover" width="40" height="40">
                                <div>
                                    <h2 class="h6 fw-bold text-main mb-0">${escapeHtml(activeChat.name)}</h2>
                                    <div class="fs-12 text-muted">${escapeHtml(activeChat.role)} &bull; <span class="text-success">${escapeHtml(activeChat.status)}</span></div>
                                </div>
                            </div>
                            <div class="d-flex gap-2">
                                <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="chatToggleUnreadBtn">
                                    <i class="bi bi-envelope${activeChat.unreadCount > 0 ? '-open' : ''} me-1"></i>${activeChat.unreadCount > 0 ? 'Mark Read' : 'Mark Unread'}
                                </button>
                            </div>
                        </div>

                        <div class="flex-grow-1 p-4 overflow-auto d-flex flex-column gap-3" id="chatMessagesViewport" style="max-height: 440px;">
                            ${(activeChat.messages || []).map((m) => `
                                <div class="d-flex flex-column ${m.sender === 'self' ? 'align-items-end' : 'align-items-start'}">
                                    <div class="p-3 rounded-4 border shadow-2xs" style="max-width: 75%; background: ${m.sender === 'self' ? 'var(--xv-brand, #4059E8)' : 'var(--card-bg)'}; color: ${m.sender === 'self' ? '#FFFFFF' : 'var(--text-main)'};">
                                        ${m.text ? `<div class="fs-14">${escapeHtml(m.text)}</div>` : ''}
                                        ${m.attachment ? `
                                            <div class="mt-2 p-2 rounded-3 border bg-dark bg-opacity-10 d-flex align-items-center gap-2 fs-12">
                                                <i class="bi bi-paperclip"></i>
                                                <span class="fw-semibold">${escapeHtml(m.attachment.name)}</span>
                                                <span class="opacity-75">(${m.attachment.sizeKb} KB)</span>
                                            </div>
                                        ` : ''}
                                    </div>
                                    <span class="fs-11 text-muted mt-1 px-1">${escapeHtml(m.time)}</span>
                                </div>
                            `).join('')}
                        </div>

                        <form id="chatSendForm" class="p-3 border-top" style="background: var(--card-bg);">
                            ${pendingAttachment ? `
                                <div class="mb-2 p-2 px-3 rounded-pill border d-inline-flex align-items-center gap-2 fs-12" style="background: var(--bg-subtle);">
                                    <i class="bi bi-paperclip text-primary"></i>
                                    <span class="fw-semibold text-main">${escapeHtml(pendingAttachment.name)} (${pendingAttachment.sizeKb} KB)</span>
                                    <button type="button" class="btn-close btn-sm" id="chatClearAttachBtn" aria-label="Remove attachment"></button>
                                </div>
                            ` : ''}
                            <div class="d-flex align-items-center gap-2">
                                <label class="btn btn-outline-secondary btn-sm rounded-pill px-3 mb-0 cursor-pointer" title="Attach file">
                                    <i class="bi bi-paperclip"></i>
                                    <input type="file" id="chatAttachmentInput" class="d-none">
                                </label>
                                <input type="text" id="chatMessageInput" class="form-control" placeholder="Write a message to ${escapeHtml(activeChat.name)}..." autocomplete="off">
                                <button type="submit" class="btn btn-primary btn-sm rounded-pill px-4" id="chatSendSubmitBtn">
                                    Send <i class="bi bi-send-fill ms-1"></i>
                                </button>
                            </div>
                        </form>` : '<div class="p-5 text-center text-muted">Select a conversation</div>'}
                    </section>
                </div>
            </div>
        `;

        const vp = root.querySelector('#chatMessagesViewport');
        if (vp) vp.scrollTop = vp.scrollHeight;

        const searchEl = root.querySelector('#chatSearchInput');
        if (searchEl) {
            searchEl.addEventListener('input', (e) => {
                searchQuery = e.target.value;
                render();
                const restored = root.querySelector('#chatSearchInput');
                if (restored) {
                    restored.focus();
                    restored.setSelectionRange(restored.value.length, restored.value.length);
                }
            });
        }

        root.querySelectorAll('[data-chat-id]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeChatId = btn.getAttribute('data-chat-id');
                setChatUnreadCount(activeChatId, 0);
                render();
            });
        });

        root.querySelector('#chatToggleUnreadBtn')?.addEventListener('click', () => {
            if (!activeChat) return;
            setChatUnreadCount(activeChat.id, activeChat.unreadCount > 0 ? 0 : 1);
            render();
        });

        root.querySelector('#chatAttachmentInput')?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            pendingAttachment = {
                name: file.name,
                sizeKb: Math.max(1, Math.round(file.size / 1024)),
                mime: file.type || 'application/octet-stream',
                url: '',
            };
            render();
        });

        root.querySelector('#chatClearAttachBtn')?.addEventListener('click', () => {
            pendingAttachment = null;
            render();
        });

        root.querySelector('#chatSendForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!activeChat) return;
            const input = root.querySelector('#chatMessageInput');
            try {
                sendChatMessage(activeChat.id, {
                    text: input?.value || '',
                    attachment: pendingAttachment,
                });
                pendingAttachment = null;
                render();
            } catch (err) {
                NotificationService.toast(err.message || 'Enter a message or attachment.', 'warning');
            }
        });

        root.querySelector('#chatNewThreadBtn')?.addEventListener('click', () => {
            const participant = `Alex Collaborator ${chats.length + 1}`;
            const created = createChatThread(participant, 'Product Engineering');
            activeChatId = created.id;
            NotificationService.toast(`Started channel with ${created.name}.`, 'success');
            render();
        });
    };

    render();
};
