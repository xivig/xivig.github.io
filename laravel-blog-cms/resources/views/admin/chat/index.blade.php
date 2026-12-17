@extends('layouts.admin')

@section('title', 'Team Chat')

@section('styles')
<style>
    .laravel-chat-shell {
        overflow: hidden;
    }
    @media (min-width: 992px) {
        .laravel-chat-row {
            height: clamp(540px, 72vh, 720px);
        }
        .laravel-chat-aside,
        .laravel-chat-main {
            height: 100%;
            min-height: 0;
        }
    }
    @media (max-width: 991.98px) {
        .laravel-chat-aside {
            max-height: 300px;
        }
        .laravel-chat-main {
            min-height: 460px;
            max-height: 70vh;
        }
    }
    #chatThreadsList,
    #chatMessagesViewport {
        min-height: 0;
        overflow-y: auto;
    }
    .chat-contact-btn {
        border: 1px solid transparent !important;
        border-radius: 0.9rem !important;
        transition: background-color 0.15s ease, border-color 0.15s ease;
    }
    .chat-contact-btn.is-active {
        background: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.10) !important;
        border-color: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.28) !important;
    }
    .chat-bubble-self {
        background: var(--xv-brand, #4059E8);
        color: #ffffff;
        border-bottom-right-radius: 0.35rem !important;
    }
    .chat-bubble-peer {
        background: var(--card-bg, #ffffff);
        color: var(--text-main, #0f172a);
        border-bottom-left-radius: 0.35rem !important;
    }
    .chat-typing-dots span {
        display: inline-block;
        width: 5px;
        height: 5px;
        margin: 0 1px;
        border-radius: 50%;
        background-color: currentColor;
        animation: chatDotPulse 1.2s infinite ease-in-out both;
    }
    .chat-typing-dots span:nth-child(2) { animation-delay: 0.2s; }
    .chat-typing-dots span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes chatDotPulse {
        0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
        40% { transform: scale(1); opacity: 1; }
    }
</style>
@endsection

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><span>Communications</span></li>
                        <li class="breadcrumb-item active" aria-current="page">Chat</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">Team Chat</h1>
                    <span id="chatLiveConnBadge" class="badge bg-success-subtle text-success rounded-pill px-2.5 py-1 extra-small fw-bold d-inline-flex align-items-center gap-1.5">
                        <span class="pulse-beacon-emerald" aria-hidden="true"></span>
                        <span>LIVE</span>
                    </span>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2.5 flex-wrap">
                <button type="button" class="btn btn-primary shadow-sm rounded-pill px-4 py-2 fw-bold extra-small" data-bs-toggle="modal" data-bs-target="#newChatModal">
                    <i class="bi bi-plus-lg me-1" aria-hidden="true"></i> New Conversation
                </button>
            </div>
        </div>
    </div>
@endsection

@section('content')
<div class="chat-module pb-4" id="laravelChatRoot">
    <div class="card border rounded-4 shadow-sm laravel-chat-shell">
        <div class="row g-0 laravel-chat-row">
            <!-- Left Sidebar: Conversations -->
            <aside class="col-lg-4 col-xl-3 border-end d-flex flex-column laravel-chat-aside" style="background: var(--card-bg);">
                <div class="p-3 border-bottom d-flex flex-column gap-2 flex-shrink-0">
                    <div class="d-flex align-items-center justify-content-between">
                        <span class="fw-bold text-main fs-14">
                            Conversations
                            <span class="badge bg-primary-subtle text-primary rounded-pill ms-1" id="chatTotalUnreadBadge">0 unread</span>
                        </span>
                        <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-2.5 py-1 fs-11" data-bs-toggle="modal" data-bs-target="#newChatModal">
                            <i class="bi bi-plus-lg"></i> New
                        </button>
                    </div>
                    <div class="input-group input-group-sm">
                        <span class="input-group-text"><i class="bi bi-search"></i></span>
                        <input type="search" id="chatSearchInput" class="form-control" placeholder="Search people or messages..." aria-label="Search conversations">
                    </div>
                </div>

                <div class="list-group list-group-flush flex-grow-1 p-2 d-flex flex-column gap-1" id="chatThreadsList"></div>
            </aside>

            <!-- Right Main Chat Pane -->
            <section class="col-lg-8 col-xl-9 d-flex flex-column laravel-chat-main" style="background: var(--bg-subtle);">
                <!-- Active Chat Header -->
                <div class="p-3 px-4 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2 flex-shrink-0" id="chatActiveHeader" style="background: var(--card-bg);"></div>

                <!-- Messages Viewport -->
                <div class="flex-grow-1 p-4 d-flex flex-column gap-3" id="chatMessagesViewport"></div>

                <!-- Typing Indicator Bar -->
                <div id="chatTypingIndicator" class="px-4 py-1.5 extra-small text-muted d-none flex-shrink-0" style="background: var(--bg-subtle);">
                    <span class="d-inline-flex align-items-center gap-1.5">
                        <span class="chat-typing-dots text-primary" aria-hidden="true"><span></span><span></span><span></span></span>
                        <span id="chatTypingText">Someone is typing...</span>
                    </span>
                </div>

                <!-- Pinned Bottom Composer -->
                <form id="chatSendForm" class="p-3 border-top flex-shrink-0 d-none" style="background: var(--card-bg);">
                    <div id="chatPendingAttachWrap" class="mb-2 d-none">
                        <div class="p-2 px-3 rounded-pill border d-inline-flex align-items-center gap-2 fs-12" style="background: var(--bg-subtle);">
                            <i class="bi bi-paperclip text-primary"></i>
                            <span class="fw-semibold text-main" id="chatPendingAttachLabel"></span>
                            <button type="button" class="btn-close btn-sm" id="chatClearAttachBtn" aria-label="Remove attachment"></button>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-2">
                        <label class="btn btn-outline-secondary btn-sm rounded-circle btn-icon-circle mb-0 cursor-pointer flex-shrink-0" title="Attach file" aria-label="Attach file">
                            <i class="bi bi-paperclip"></i>
                            <input type="file" id="chatAttachmentInput" class="d-none">
                        </label>
                        <input type="text" id="chatMessageInput" class="form-control rounded-pill px-3" placeholder="Write a message..." autocomplete="off">
                        <button type="submit" class="btn btn-primary btn-sm rounded-pill px-4 flex-shrink-0 d-inline-flex align-items-center gap-1.5" id="chatSendSubmitBtn">
                            <span>Send</span>
                            <i class="bi bi-send-fill"></i>
                        </button>
                    </div>
                </form>
            </section>
        </div>
    </div>
</div>

<!-- New Conversation Modal -->
<div class="modal fade" id="newChatModal" tabindex="-1" aria-labelledby="newChatModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow rounded-4">
            <div class="modal-header border-bottom border-secondary border-opacity-10">
                <h5 class="modal-title fw-black" id="newChatModalLabel">Start Conversation</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                @if($contacts->count() > 0)
                    <div class="input-group input-group-sm mb-3">
                        <span class="input-group-text"><i class="bi bi-search"></i></span>
                        <input type="search" id="newChatContactSearch" class="form-control" placeholder="Filter teammates...">
                    </div>
                    <div class="list-group list-group-flush vstack gap-1 overflow-auto" style="max-height: 320px;" id="newChatContactsList">
                        @foreach($contacts as $contact)
                            <button
                                type="button"
                                class="list-group-item list-group-item-action rounded-3 border px-3 py-2.5 d-flex align-items-center justify-content-between start-chat-contact-btn"
                                data-recipient-id="{{ $contact->id }}"
                                data-contact-search="{{ strtolower($contact->name . ' ' . $contact->email) }}"
                            >
                                <div class="d-flex align-items-center gap-2.5">
                                    <div class="rounded-circle bg-primary-subtle text-primary fw-bold d-flex align-items-center justify-content-center" style="width: 36px; height: 36px; font-size: 0.78rem;">
                                        {{ strtoupper(substr($contact->name, 0, 2)) }}
                                    </div>
                                    <div class="text-start">
                                        <div class="fw-bold small text-main">{{ $contact->name }}</div>
                                        <div class="extra-small text-muted">{{ $contact->email }} &bull; {{ $contact->roles->first()?->name ?? 'User' }}</div>
                                    </div>
                                </div>
                                <i class="bi bi-chat-dots text-primary" aria-hidden="true"></i>
                            </button>
                        @endforeach
                    </div>
                @else
                    <div class="text-center py-4 text-muted small">
                        No other users exist yet. <a href="{{ route('admin.users.create') }}">Add a team member</a> to chat.
                    </div>
                @endif
            </div>
        </div>
    </div>
</div>
@endsection

@section('scripts')
<script>
    (function () {
        const root = document.getElementById('laravelChatRoot');
        if (!root) return;

        let threads = @json($threads);
        const requestedChatId = @json($initialChatId ?? null);
        let activeChatId = requestedChatId && threads.some(t => Number(t.id) === Number(requestedChatId))
            ? Number(requestedChatId)
            : (threads.length ? Number(threads[0].id) : null);
        let searchQuery = '';
        let pendingFile = null;
        let typingUsers = [];
        let lastRenderFingerprint = '';
        let isSending = false;
        let isSyncInFlight = false;
        let lastTypingSentAt = 0;
        let typingClearTimer = null;

        const csrfToken = @json(csrf_token());
        const liveUrl = @json(route('admin.chat.live'));
        const startUrl = @json(route('admin.chat.start'));
        const showUrlTemplate = @json(route('admin.chat.show', ['conversation' => '__ID__']));
        const sendUrlTemplate = @json(route('admin.chat.send', ['conversation' => '__ID__']));
        const typingUrlTemplate = @json(route('admin.chat.typing', ['conversation' => '__ID__']));
        const toggleReadUrlTemplate = @json(route('admin.chat.toggle_read', ['conversation' => '__ID__']));

        const unreadBadgeEl = document.getElementById('chatTotalUnreadBadge');
        const liveConnBadgeEl = document.getElementById('chatLiveConnBadge');
        const threadsListEl = document.getElementById('chatThreadsList');
        const searchInputEl = document.getElementById('chatSearchInput');
        const activeHeaderEl = document.getElementById('chatActiveHeader');
        const viewportEl = document.getElementById('chatMessagesViewport');
        const typingIndicatorEl = document.getElementById('chatTypingIndicator');
        const typingTextEl = document.getElementById('chatTypingText');
        const sendFormEl = document.getElementById('chatSendForm');
        const messageInputEl = document.getElementById('chatMessageInput');
        const attachmentInputEl = document.getElementById('chatAttachmentInput');
        const pendingAttachWrapEl = document.getElementById('chatPendingAttachWrap');
        const pendingAttachLabelEl = document.getElementById('chatPendingAttachLabel');
        const clearAttachBtnEl = document.getElementById('chatClearAttachBtn');
        const sendSubmitBtnEl = document.getElementById('chatSendSubmitBtn');

        let channel = null;
        try {
            if (typeof BroadcastChannel !== 'undefined') {
                channel = new BroadcastChannel('cms_realtime_chat');
                channel.onmessage = function () {
                    syncLive(false);
                };
            }
        } catch (e) {}

        function notifySiblingTabs() {
            try { channel?.postMessage({ at: Date.now() }); } catch (e) {}
            window.dispatchEvent(new CustomEvent('cms:realtime-sync'));
        }

        function esc(value) {
            return String(value ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function setLiveBadgeOnline(isOnline) {
            if (!liveConnBadgeEl) return;
            liveConnBadgeEl.classList.toggle('bg-success-subtle', isOnline);
            liveConnBadgeEl.classList.toggle('text-success', isOnline);
            liveConnBadgeEl.classList.toggle('bg-warning-subtle', !isOnline);
            liveConnBadgeEl.classList.toggle('text-warning', !isOnline);
            const txt = liveConnBadgeEl.querySelector('span:last-child');
            if (txt) txt.textContent = isOnline ? 'LIVE' : 'RECONNECTING';
        }

        function getActiveLastServerMessageId() {
            const activeThread = threads.find(t => Number(t.id) === Number(activeChatId));
            if (!activeThread || !Array.isArray(activeThread.messages)) return 0;
            let maxId = 0;
            activeThread.messages.forEach(m => {
                if (typeof m.id === 'number' && m.id > maxId) maxId = m.id;
            });
            return maxId;
        }

        function computeFingerprint() {
            return JSON.stringify({
                activeChatId,
                typingUsers,
                threads: (threads || []).map(t => [
                    t.id,
                    t.status,
                    t.unreadCount,
                    (t.messages || []).length,
                    t.messages?.[(t.messages || []).length - 1]?.id || 0,
                    t.messages?.[(t.messages || []).length - 1]?.seen || false,
                ])
            });
        }

        function upsertThread(updatedThread) {
            if (!updatedThread) return;
            const idx = threads.findIndex(t => Number(t.id) === Number(updatedThread.id));
            if (idx >= 0) {
                threads[idx] = updatedThread;
            } else {
                threads.unshift(updatedThread);
            }
        }

        function renderAvatar(thread, size) {
            if (thread.avatar) {
                return `<img src="${esc(thread.avatar)}" alt="${esc(thread.name)}" class="rounded-circle object-fit-cover" width="${size}" height="${size}">`;
            }
            return `<div class="rounded-circle bg-primary text-white fw-bold d-flex align-items-center justify-content-center" style="width:${size}px;height:${size}px;font-size:${size > 40 ? '0.82rem' : '0.75rem'};">${esc(thread.initials || 'U')}</div>`;
        }

        function renderThreadsList() {
            const totalUnread = threads.reduce((acc, t) => acc + Number(t.unreadCount || 0), 0);
            if (unreadBadgeEl) {
                unreadBadgeEl.textContent = `${totalUnread} unread`;
            }

            const term = searchQuery.trim().toLowerCase();
            const filtered = threads.filter(t => {
                if (!term) return true;
                const hay = [t.name, t.role, ...(t.messages || []).map(m => m.text)].join(' ').toLowerCase();
                return hay.includes(term);
            });

            if (!filtered.length) {
                threadsListEl.innerHTML = `
                    <div class="p-4 text-center text-muted fs-13">
                        No conversations yet. Click <strong>New</strong> to start chatting.
                    </div>
                `;
                return;
            }

            threadsListEl.innerHTML = filtered.map(t => {
                const lastMsg = t.messages?.[t.messages.length - 1];
                const previewText = lastMsg ? (lastMsg.text || (lastMsg.attachment ? ('Attachment: ' + lastMsg.attachment.name) : t.role)) : t.role;
                const isActive = Number(t.id) === Number(activeChatId);
                return `
                    <button type="button" class="chat__contact chat-contact-btn list-group-item list-group-item-action p-3 text-start d-flex align-items-center gap-3 ${isActive ? 'is-active' : 'bg-transparent'}" data-chat-id="${t.id}">
                        <div class="position-relative flex-shrink-0">
                            ${renderAvatar(t, 44)}
                            <span class="position-absolute bottom-0 end-0 rounded-circle border border-2 border-white ${t.status === 'online' ? 'bg-success' : 'bg-secondary'}" style="width:11px;height:11px;"></span>
                        </div>
                        <div class="flex-grow-1 min-w-0 overflow-hidden">
                            <div class="d-flex justify-content-between align-items-center mb-1">
                                <span class="fw-bold fs-13 text-main text-truncate">${esc(t.name)}</span>
                                ${t.unreadCount > 0 ? `<span class="badge bg-primary rounded-pill fs-10">${t.unreadCount}</span>` : `<span class="fs-11 text-muted">${esc(lastMsg?.time || '')}</span>`}
                            </div>
                            <div class="fs-12 text-muted text-truncate">${esc(previewText)}</div>
                        </div>
                    </button>
                `;
            }).join('');
        }

        function renderTypingBanner() {
            if (!typingIndicatorEl || !typingTextEl) return;
            if (!typingUsers.length) {
                typingIndicatorEl.classList.add('d-none');
                return;
            }
            const names = typingUsers.map(u => u.name).join(', ');
            typingTextEl.textContent = `${names} ${typingUsers.length > 1 ? 'are' : 'is'} typing...`;
            typingIndicatorEl.classList.remove('d-none');
        }

        function renderActiveConversation(scrollToBottom = true) {
            if (!threads.some(t => Number(t.id) === Number(activeChatId))) {
                activeChatId = threads.length ? Number(threads[0].id) : null;
            }

            const activeThread = threads.find(t => Number(t.id) === Number(activeChatId)) || null;
            if (!activeThread) {
                activeHeaderEl.innerHTML = `<div class="fw-bold text-main">Select a conversation</div>`;
                viewportEl.innerHTML = `
                    <div class="p-5 text-center text-muted my-auto">
                        <i class="bi bi-chat-dots fs-1 d-block mb-2 opacity-50"></i>
                        <div class="fw-semibold mb-2">No active conversation selected</div>
                        <button type="button" class="btn btn-primary btn-sm rounded-pill px-4" data-bs-toggle="modal" data-bs-target="#newChatModal">
                            Start Conversation
                        </button>
                    </div>
                `;
                sendFormEl.classList.add('d-none');
                renderTypingBanner();
                return;
            }

            const statusDotClass = activeThread.status === 'online' ? 'text-success' : 'text-muted';
            activeHeaderEl.innerHTML = `
                <div class="d-flex align-items-center gap-3">
                    ${renderAvatar(activeThread, 40)}
                    <div>
                        <h2 class="h6 fw-bold text-main mb-0">${esc(activeThread.name)}</h2>
                        <div class="fs-12 text-muted">${esc(activeThread.role)} &bull; <span class="${statusDotClass}">${esc(activeThread.status)}</span></div>
                    </div>
                </div>
                <div class="d-flex gap-2">
                    <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="chatToggleUnreadBtn">
                        <i class="bi bi-envelope${activeThread.unreadCount > 0 ? '-open' : ''} me-1"></i>${activeThread.unreadCount > 0 ? 'Mark Read' : 'Mark Unread'}
                    </button>
                </div>
            `;

            const wasNearBottom = (viewportEl.scrollHeight - viewportEl.scrollTop - viewportEl.clientHeight) < 80;
            const msgs = activeThread.messages || [];

            if (!msgs.length) {
                viewportEl.innerHTML = `
                    <div class="text-center text-muted my-auto py-5 small">
                        Say hello to <strong>${esc(activeThread.name)}</strong> to start this conversation.
                    </div>
                `;
            } else {
                viewportEl.innerHTML = msgs.map((m, idx) => {
                    const isSelf = m.sender === 'self';
                    const isLast = idx === msgs.length - 1;
                    const isImageAtt = m.attachment && /^image\//i.test(m.attachment.mime || '');
                    const receiptIcon = isSelf && isLast
                        ? (m.pending
                            ? '<i class="bi bi-clock ms-1" title="Sending..."></i>'
                            : (m.seen
                                ? '<i class="bi bi-check2-all text-primary ms-1" title="Seen"></i>'
                                : '<i class="bi bi-check2 ms-1" title="Delivered"></i>'))
                        : '';
                    return `
                        <div class="d-flex flex-column ${isSelf ? 'align-items-end' : 'align-items-start'}">
                            <div class="p-3 rounded-4 border shadow-2xs ${isSelf ? 'chat-bubble-self' : 'chat-bubble-peer'}" style="max-width: 75%; ${m.pending ? 'opacity: 0.82;' : ''}">
                                ${m.text ? `<div class="fs-14" style="white-space: pre-wrap;">${esc(m.text)}</div>` : ''}
                                ${m.attachment ? `
                                    <a href="${esc(m.attachment.url || '#')}" class="mt-2 p-2 rounded-3 border bg-dark bg-opacity-10 d-flex align-items-center gap-2 fs-12 text-decoration-none" style="color: inherit;">
                                        <i class="bi ${isImageAtt ? 'bi-image' : 'bi-paperclip'}"></i>
                                        <span class="fw-semibold">${esc(m.attachment.name)}</span>
                                        <span class="opacity-75">(${m.attachment.sizeKb} KB)</span>
                                    </a>
                                ` : ''}
                            </div>
                            <span class="fs-11 text-muted mt-1 px-1">${esc(m.time)}${receiptIcon}</span>
                        </div>
                    `;
                }).join('');
            }

            if (scrollToBottom || wasNearBottom) {
                viewportEl.scrollTop = viewportEl.scrollHeight;
            }

            sendFormEl.classList.remove('d-none');
            if (messageInputEl) {
                messageInputEl.placeholder = `Write a message to ${activeThread.name}...`;
            }
            renderTypingBanner();
        }

        function syncPendingAttachmentUI() {
            if (pendingFile) {
                pendingAttachLabelEl.textContent = `${pendingFile.name} (${Math.max(1, Math.round(pendingFile.size / 1024))} KB)`;
                pendingAttachWrapEl.classList.remove('d-none');
            } else {
                pendingAttachLabelEl.textContent = '';
                pendingAttachWrapEl.classList.add('d-none');
                if (attachmentInputEl) attachmentInputEl.value = '';
            }
        }

        function renderAll(scrollToBottom = true) {
            renderThreadsList();
            renderActiveConversation(scrollToBottom);
            lastRenderFingerprint = computeFingerprint();
        }

        async function sendTypingSignal(isTyping) {
            if (!activeChatId) return;
            try {
                await fetch(typingUrlTemplate.replace('__ID__', String(activeChatId)), {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify({ typing: Boolean(isTyping) })
                });
            } catch (e) {}
        }

        async function syncLive(markActiveRead = true) {
            if (isSyncInFlight || isSending) return;
            isSyncInFlight = true;

            try {
                const params = new URLSearchParams();
                if (activeChatId) {
                    params.set('active_id', String(activeChatId));
                    params.set('since_id', String(getActiveLastServerMessageId()));
                    params.set('mark_read', (markActiveRead && document.visibilityState === 'visible') ? '1' : '0');
                }

                const res = await fetch(`${liveUrl}?${params.toString()}`, {
                    headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
                });
                const data = await res.json();
                if (!res.ok) throw new Error('Sync error');

                setLiveBadgeOnline(true);

                const prevUnreadMap = new Map(threads.map(t => [Number(t.id), Number(t.unreadCount || 0)]));
                if (Array.isArray(data.threads)) {
                    threads = data.threads;
                }
                typingUsers = Array.isArray(data.typing_users) ? data.typing_users : [];

                const nextFingerprint = computeFingerprint();
                if (nextFingerprint !== lastRenderFingerprint) {
                    const hasNewIncomingActive = Array.isArray(data.new_messages) && data.new_messages.some(m => m.sender === 'peer');
                    renderAll(hasNewIncomingActive);
                    window.dispatchEvent(new CustomEvent('cms:realtime-sync'));

                    // Alert user softly if a background conversation gained unread messages
                    threads.forEach(t => {
                        const prev = prevUnreadMap.get(Number(t.id)) ?? 0;
                        if (Number(t.id) !== Number(activeChatId) && Number(t.unreadCount || 0) > prev) {
                            const latest = t.messages?.[t.messages.length - 1];
                            if (window.cmsToast && latest) {
                                window.cmsToast(`${t.name}: ${latest.text || 'Sent an attachment'}`, 'info', 2800);
                            }
                        }
                    });
                }
            } catch (e) {
                setLiveBadgeOnline(false);
            } finally {
                isSyncInFlight = false;
            }
        }

        searchInputEl?.addEventListener('input', () => {
            searchQuery = searchInputEl.value || '';
            renderThreadsList();
        });

        messageInputEl?.addEventListener('input', () => {
            const now = Date.now();
            if (messageInputEl.value.trim() !== '') {
                if (now - lastTypingSentAt > 1500) {
                    lastTypingSentAt = now;
                    sendTypingSignal(true);
                }
                clearTimeout(typingClearTimer);
                typingClearTimer = setTimeout(() => sendTypingSignal(false), 3000);
            } else {
                clearTimeout(typingClearTimer);
                sendTypingSignal(false);
            }
        });

        threadsListEl?.addEventListener('click', async (e) => {
            const btn = e.target.closest('[data-chat-id]');
            if (!btn) return;
            const id = Number(btn.getAttribute('data-chat-id'));
            activeChatId = id;
            typingUsers = [];
            renderAll(true);
            try {
                const res = await fetch(showUrlTemplate.replace('__ID__', String(id)), {
                    headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.message || 'Unable to load conversation.');
                if (data.thread) {
                    upsertThread(data.thread);
                    renderAll(true);
                    window.dispatchEvent(new CustomEvent('cms:realtime-sync'));
                }
            } catch (err) {
                if (window.cmsToast) window.cmsToast(err.message || 'Failed to load messages.', 'error');
            }
        });

        activeHeaderEl?.addEventListener('click', async (e) => {
            const btn = e.target.closest('#chatToggleUnreadBtn');
            if (!btn || !activeChatId) return;
            try {
                const res = await fetch(toggleReadUrlTemplate.replace('__ID__', String(activeChatId)), {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.message || 'Unable to update read status.');
                if (data.thread) {
                    upsertThread(data.thread);
                    renderAll(false);
                    notifySiblingTabs();
                }
            } catch (err) {
                if (window.cmsToast) window.cmsToast(err.message || 'Failed to update read status.', 'error');
            }
        });

        attachmentInputEl?.addEventListener('change', () => {
            pendingFile = attachmentInputEl.files?.[0] || null;
            syncPendingAttachmentUI();
        });

        clearAttachBtnEl?.addEventListener('click', () => {
            pendingFile = null;
            syncPendingAttachmentUI();
        });

        sendFormEl?.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!activeChatId || isSending) return;

            const bodyText = (messageInputEl?.value || '').trim();
            if (!bodyText && !pendingFile) {
                if (window.cmsToast) window.cmsToast('Enter a message or attach a file.', 'warning');
                return;
            }

            const fileToSend = pendingFile;
            const targetThread = threads.find(t => Number(t.id) === Number(activeChatId));
            const tempMsgId = 'temp-' + Date.now();
            const optimisticMsg = {
                id: tempMsgId,
                sender: 'self',
                text: bodyText,
                time: 'Sending...',
                pending: true,
                seen: false,
                attachment: fileToSend ? {
                    name: fileToSend.name,
                    sizeKb: Math.max(1, Math.round(fileToSend.size / 1024)),
                    mime: fileToSend.type || 'application/octet-stream',
                    url: '#'
                } : null
            };

            if (targetThread) {
                targetThread.messages = targetThread.messages || [];
                targetThread.messages.push(optimisticMsg);
            }

            if (messageInputEl) messageInputEl.value = '';
            pendingFile = null;
            syncPendingAttachmentUI();
            clearTimeout(typingClearTimer);
            renderAll(true);

            const fd = new FormData();
            fd.append('body', bodyText);
            if (fileToSend) fd.append('attachment', fileToSend);

            isSending = true;
            if (sendSubmitBtnEl) sendSubmitBtnEl.disabled = true;

            try {
                const res = await fetch(sendUrlTemplate.replace('__ID__', String(activeChatId)), {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: fd
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.message || 'Unable to send message.');

                if (data.thread) {
                    upsertThread(data.thread);
                    renderAll(true);
                }
                notifySiblingTabs();
                messageInputEl?.focus();
            } catch (err) {
                if (targetThread) {
                    targetThread.messages = (targetThread.messages || []).filter(m => m.id !== tempMsgId);
                    renderAll(false);
                }
                if (messageInputEl && !messageInputEl.value) messageInputEl.value = bodyText;
                if (window.cmsToast) window.cmsToast(err.message || 'Failed to send message.', 'error');
            } finally {
                isSending = false;
                if (sendSubmitBtnEl) sendSubmitBtnEl.disabled = false;
            }
        });

        document.getElementById('newChatContactSearch')?.addEventListener('input', function () {
            const q = this.value.trim().toLowerCase();
            document.querySelectorAll('#newChatContactsList .start-chat-contact-btn').forEach(btn => {
                const hay = btn.getAttribute('data-contact-search') || '';
                btn.classList.toggle('d-none', q !== '' && !hay.includes(q));
            });
        });

        document.querySelectorAll('.start-chat-contact-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const recipientId = Number(btn.getAttribute('data-recipient-id'));
                try {
                    const res = await fetch(startUrl, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Accept': 'application/json',
                            'X-CSRF-TOKEN': csrfToken,
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: JSON.stringify({ recipient_id: recipientId })
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.message || 'Unable to start conversation.');

                    if (data.thread) {
                        upsertThread(data.thread);
                        activeChatId = Number(data.thread.id);
                        renderAll(true);
                        notifySiblingTabs();
                        if (window.bootstrap?.Modal) {
                            window.bootstrap.Modal.getOrCreateInstance(document.getElementById('newChatModal')).hide();
                        }
                        messageInputEl?.focus();
                    }
                } catch (err) {
                    if (window.cmsToast) window.cmsToast(err.message || 'Unable to start conversation.', 'error');
                }
            });
        });

        renderAll(true);

        // Real-time 1-second sync loop + immediate sync on tab focus/visibility
        setInterval(() => {
            if (document.visibilityState === 'visible') {
                syncLive(true);
            }
        }, 1000);

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                syncLive(true);
            }
        });
        window.addEventListener('focus', () => syncLive(true));
    })();
</script>
@endsection
