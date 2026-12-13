/**
 * XIVIG Unified Mailbox Client (Inbox, Compose & Read Mail)
 */
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import {
    loadAppsState,
    sendMailMessage,
    toggleEmailRead,
    toggleEmailStar,
    moveEmailsToFolder,
} from '../core/apps-store.js';

const FOLDER_META = {
    inbox: { label: 'Inbox', badge: 'INBOX' },
    starred: { label: 'Starred', badge: 'STARRED' },
    sent: { label: 'Sent', badge: 'SENT' },
    drafts: { label: 'Drafts', badge: 'DRAFTS' },
    archive: { label: 'Archive', badge: 'ARCHIVE' },
    spam: { label: 'Spam', badge: 'SPAM' },
    trash: { label: 'Trash', badge: 'TRASH' },
};

const extractSenderName = (fromStr = '') => fromStr.split('<')[0].trim() || fromStr || 'Unknown';

const extractSenderEmail = (fromStr = '') => {
    const match = String(fromStr).match(/<([^>]+)>/);
    return match ? match[1] : fromStr;
};

const computeInitials = (name = '') => {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'XV';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const syncMailSidebarCounts = (activeFolder = '', activeLabel = '') => {
    const sidebar = document.querySelector('.mail-sidebar');
    if (!sidebar) return;

    const state = loadAppsState();
    const emails = state.emails || [];

    const counts = {
        inbox: emails.filter((e) => e.folder === 'inbox' && e.unread).length,
        starred: emails.filter((e) => e.starred).length,
        sent: emails.filter((e) => e.folder === 'sent').length,
        drafts: emails.filter((e) => e.folder === 'drafts').length,
        archive: emails.filter((e) => e.folder === 'archive').length,
        spam: emails.filter((e) => e.folder === 'spam').length,
        trash: emails.filter((e) => e.folder === 'trash').length,
    };

    Object.entries(counts).forEach(([folder, count]) => {
        const badge = sidebar.querySelector(`[data-mail-count="${folder}"]`);
        if (badge) {
            badge.textContent = String(count);
            badge.classList.toggle('d-none', count <= 0);
        }
        const link = sidebar.querySelector(`[data-mail-folder="${folder}"]`);
        if (link && activeFolder !== null) {
            link.classList.toggle('is-active', !activeLabel && activeFolder === folder);
        }
    });

    sidebar.querySelectorAll('[data-mail-label]').forEach((link) => {
        if (activeLabel !== null) {
            const label = link.getAttribute('data-mail-label') || '';
            link.classList.toggle('is-active', Boolean(activeLabel) && label.toLowerCase() === activeLabel.toLowerCase());
        }
    });
};

export const initMailSelection = () => {
    const root = document.getElementById('mailboxRoot');
    if (!root) return;

    const workspace = root.querySelector('#mailboxWorkspace') || root;
    const params = new URLSearchParams(window.location.search);
    let activeFolder = params.get('folder') || 'inbox';
    let searchQuery = params.get('q') || '';
    let activeLabel = params.get('q') || '';
    let selectedIds = new Set();
    let activeMailId = '';

    const bindSidebarLinks = () => {
        const sidebar = root.querySelector('.mail-sidebar');
        if (!sidebar || sidebar.dataset.mailBound === '1') return;
        sidebar.dataset.mailBound = '1';

        sidebar.querySelectorAll('[data-mail-folder]').forEach((link) => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                activeFolder = link.getAttribute('data-mail-folder') || 'inbox';
                activeLabel = '';
                searchQuery = '';
                selectedIds.clear();
                activeMailId = '';
                render();
            });
        });

        sidebar.querySelectorAll('[data-mail-label]').forEach((link) => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const label = link.getAttribute('data-mail-label') || '';
                activeLabel = label;
                searchQuery = label;
                selectedIds.clear();
                activeMailId = '';
                render();
            });
        });
    };

    const render = () => {
        const state = loadAppsState();
        const emails = state.emails || [];
        const q = searchQuery.trim().toLowerCase();
        const folderMeta = FOLDER_META[activeFolder] || FOLDER_META.inbox;

        const folderEmails = emails.filter((e) => {
            if (!activeLabel) {
                if (activeFolder === 'starred') {
                    if (!e.starred) return false;
                } else if (e.folder !== activeFolder) {
                    return false;
                }
            }
            if (q) {
                const attNames = (e.attachments || []).map((a) => a.name).join(' ');
                const hay = `${e.from} ${e.to} ${e.subject} ${e.body} ${attNames}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        const openedMail = emails.find((e) => e.id === activeMailId) || folderEmails[0];

        syncMailSidebarCounts(activeFolder, activeLabel);

        workspace.innerHTML = `
            <div class="card-box mail-pane mb-4">
                <div class="mail-pane__header">
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">${escapeHtml(activeLabel ? 'LABEL' : folderMeta.badge)}</span>
                        <h2 class="h5 mb-0 fw-bold text-main">${escapeHtml(activeLabel ? `Filter: ${activeLabel}` : folderMeta.label)}</h2>
                        <span class="extra-small text-muted">(${folderEmails.length})</span>
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <div class="input-group input-group-sm" style="width: 230px;">
                            <span class="input-group-text"><i class="bi bi-search" aria-hidden="true"></i></span>
                            <input type="search" id="mailSearchInput" class="form-control" placeholder="Search sender, subject..." value="${escapeHtml(searchQuery)}">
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
                    ${activeLabel ? `<button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="mailClearFilterBtn">Clear Filter</button>` : ''}
                </div>

                <div class="table-responsive px-3 py-2">
                    <table class="table mail-table align-middle mb-0">
                        <tbody>
                            ${folderEmails.length === 0 ? `<tr><td class="p-4 text-center text-muted">No messages in ${escapeHtml(activeLabel || folderMeta.label)}.</td></tr>` : folderEmails.map((m) => `
                                <tr class="mail-item ${m.unread ? 'is-unread' : ''} ${openedMail?.id === m.id ? 'table-active' : ''}" data-mail-row="${escapeHtml(m.id)}">
                                    <td class="ps-4" style="width: 42px;"><input type="checkbox" class="form-check-input mail-row-cb" value="${escapeHtml(m.id)}" ${selectedIds.has(m.id) ? 'checked' : ''} aria-label="Select email"></td>
                                    <td style="width: 36px;"><button type="button" class="btn btn-link p-0 mail-item__star ${m.starred ? 'text-warning' : ''}" data-mail-star="${escapeHtml(m.id)}" aria-label="Star"><i class="bi ${m.starred ? 'bi-star-fill' : 'bi-star'}"></i></button></td>
                                    <td style="width: 175px;" class="text-truncate fs-13 mail-item__sender text-main">${escapeHtml(extractSenderName(m.from))}</td>
                                    <td>
                                        <button type="button" class="btn btn-link p-0 text-start text-decoration-none text-main fs-13 mail-item__subject-title" data-mail-open="${escapeHtml(m.id)}">
                                            ${m.unread ? '<span class="badge bg-primary-subtle text-primary rounded-pill me-1 fs-10">New</span>' : ''}${escapeHtml(m.subject)}
                                            <span class="text-muted fw-normal ms-1 d-none d-md-inline">&mdash; ${escapeHtml(m.preview)}</span>
                                        </button>
                                    </td>
                                    <td class="pe-4 text-end text-nowrap fs-12 text-muted">
                                        ${(m.attachments || []).length ? '<i class="bi bi-paperclip me-2 text-primary" title="Has attachment"></i>' : ''}
                                        ${escapeHtml(m.date)}
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            ${openedMail ? `
                <div class="card-box mail-pane" id="mailReaderCard">
                    <div class="mail-pane__header">
                        <div class="d-flex flex-wrap align-items-center gap-2">
                            <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">PREVIEW</span>
                            <h3 class="h5 fw-bold text-main mb-0">${escapeHtml(openedMail.subject)}</h3>
                        </div>
                        <div class="d-flex flex-wrap gap-2">
                            <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="mailToggleReadBtn">
                                <i class="bi bi-envelope${openedMail.unread ? '-open' : ''} me-1" aria-hidden="true"></i>${openedMail.unread ? 'Mark Read' : 'Mark Unread'}
                            </button>
                            <a href="read.html?id=${encodeURIComponent(openedMail.id)}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                                <i class="bi bi-arrows-fullscreen me-1" aria-hidden="true"></i>Full Reader
                            </a>
                        </div>
                    </div>
                    <div class="mail-pane__body">
                        <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 pb-3 mb-3 border-bottom">
                            <div class="d-flex align-items-center gap-3">
                                <div class="mail-avatar-badge">${escapeHtml(computeInitials(extractSenderName(openedMail.from)))}</div>
                                <div>
                                    <div class="fw-bold text-main">${escapeHtml(extractSenderName(openedMail.from))}</div>
                                    <div class="fs-12 text-muted">From <strong class="text-main">${escapeHtml(extractSenderEmail(openedMail.from))}</strong> &rarr; To ${escapeHtml(openedMail.to)}</div>
                                </div>
                            </div>
                            <span class="badge bg-secondary-subtle text-main rounded-pill px-3 py-1 fw-semibold">${escapeHtml(openedMail.date)}</span>
                        </div>
                        <div class="mail-pane__message-box mb-3">${escapeHtml(openedMail.body)}</div>
                        ${(openedMail.attachments || []).length ? `
                            <div class="d-flex flex-wrap gap-2">
                                ${openedMail.attachments.map((a) => `
                                    <span class="mail-attachment-pill">
                                        <i class="bi bi-paperclip text-primary" aria-hidden="true"></i>
                                        <span>${escapeHtml(a.name)}</span>
                                        <span class="text-muted">(${a.sizeKb || 10} KB)</span>
                                    </span>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>
                    <div class="mail-pane__footer">
                        <a href="compose.html?subject=${encodeURIComponent(`Fwd: ${openedMail.subject}`)}&body=${encodeURIComponent(openedMail.body)}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                            <i class="bi bi-forward me-1" aria-hidden="true"></i>Forward
                        </a>
                        <a href="compose.html?to=${encodeURIComponent(extractSenderEmail(openedMail.from))}&subject=${encodeURIComponent(`Re: ${openedMail.subject}`)}" class="btn btn-primary btn-sm rounded-pill px-4">
                            <i class="bi bi-reply-fill me-1" aria-hidden="true"></i>Reply
                        </a>
                    </div>
                </div>
            ` : ''}
        `;

        const sInput = workspace.querySelector('#mailSearchInput');
        if (sInput) {
            sInput.addEventListener('input', (e) => {
                searchQuery = e.target.value;
                activeLabel = '';
                render();
                const restored = workspace.querySelector('#mailSearchInput');
                if (restored) {
                    restored.focus();
                    restored.setSelectionRange(restored.value.length, restored.value.length);
                }
            });
        }

        workspace.querySelector('#mailClearFilterBtn')?.addEventListener('click', () => {
            activeLabel = '';
            searchQuery = '';
            render();
        });

        workspace.querySelector('#mailSelectAll')?.addEventListener('change', (e) => {
            if (e.target.checked) folderEmails.forEach((m) => selectedIds.add(m.id));
            else selectedIds.clear();
            render();
        });

        workspace.querySelectorAll('.mail-row-cb').forEach((cb) => {
            cb.addEventListener('change', () => {
                if (cb.checked) selectedIds.add(cb.value);
                else selectedIds.delete(cb.value);
            });
        });

        workspace.querySelectorAll('[data-mail-star]').forEach((btn) => {
            btn.addEventListener('click', () => {
                toggleEmailStar(btn.getAttribute('data-mail-star'));
                render();
            });
        });

        workspace.querySelectorAll('[data-mail-open]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeMailId = btn.getAttribute('data-mail-open') || '';
                toggleEmailRead(activeMailId, false);
                render();
            });
        });

        workspace.querySelector('#mailToggleReadBtn')?.addEventListener('click', () => {
            if (!openedMail) return;
            toggleEmailRead(openedMail.id, !openedMail.unread);
            render();
        });

        const bulkMove = (targetFolder, label) => {
            const ids = selectedIds.size > 0 ? [...selectedIds] : (openedMail ? [openedMail.id] : []);
            if (!ids.length) return NotificationService.toast('Select at least one message.', 'warning');
            const count = moveEmailsToFolder(ids, targetFolder);
            selectedIds.clear();
            NotificationService.toast(`Moved ${count} message(s) to ${label}.`, 'success');
            render();
        };

        workspace.querySelector('#mailBulkArchiveBtn')?.addEventListener('click', () => bulkMove('archive', 'Archive'));
        workspace.querySelector('#mailBulkSpamBtn')?.addEventListener('click', () => bulkMove('spam', 'Spam'));
        workspace.querySelector('#mailBulkDeleteBtn')?.addEventListener('click', () => bulkMove('trash', 'Trash'));
    };

    bindSidebarLinks();
    render();
};

export const initComposeMail = () => {
    const composeForm = document.getElementById('composeForm');
    if (!composeForm) return;

    syncMailSidebarCounts(null, null);

    const params = new URLSearchParams(window.location.search);
    const toInput = document.getElementById('composeToInput');
    const subjectInput = document.getElementById('composeSubjectInput');
    const bodyInput = document.getElementById('composeBodyInput');
    const attachInput = document.getElementById('composeAttachInput');
    const attachList = document.getElementById('composeAttachList');

    if (toInput && params.get('to')) toInput.value = params.get('to');
    if (subjectInput && params.get('subject')) subjectInput.value = params.get('subject');
    if (bodyInput && params.get('body')) bodyInput.value = params.get('body');

    let attachments = [];

    attachInput?.addEventListener('change', (e) => {
        attachments = Array.from(e.target.files || []).map((f) => ({
            name: f.name,
            sizeKb: Math.max(1, Math.round(f.size / 1024)),
        }));
        if (attachList) {
            attachList.innerHTML = attachments.map((a) => `<span class="badge bg-secondary-subtle text-main rounded-pill px-2 py-1 me-1"><i class="bi bi-paperclip me-1"></i>${escapeHtml(a.name)}</span>`).join('');
        }
    });

    document.getElementById('composeSaveDraftBtn')?.addEventListener('click', () => {
        sendMailMessage({
            to: toInput?.value || '',
            subject: subjectInput?.value || 'Draft Message',
            body: bodyInput?.value || '',
            attachments,
            isDraft: true,
        });
        syncMailSidebarCounts(null, null);
        NotificationService.toast('Saved message to Drafts.', 'info');
    });

    composeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            sendMailMessage({
                to: toInput?.value || '',
                subject: subjectInput?.value || '',
                body: bodyInput?.value || '',
                attachments,
                isDraft: false,
            });
            syncMailSidebarCounts(null, null);
            NotificationService.toast(`Message sent to ${toInput?.value}.`, 'success');
            composeForm.reset();
            attachments = [];
            if (attachList) attachList.innerHTML = '';
        } catch (err) {
            NotificationService.toast(err.message || 'Unable to send email.', 'error');
        }
    });
};

export const initReadMail = () => {
    const root = document.getElementById('mailReaderRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get('id') || '';

    const renderReader = () => {
        const state = loadAppsState();
        const emails = state.emails || [];
        const current = emails.find((e) => e.id === requestedId) || emails.find((e) => e.folder === 'inbox') || emails[0];

        syncMailSidebarCounts(current?.folder || 'inbox', '');
        if (!current) return;

        const senderName = extractSenderName(current.from);
        const senderEmail = extractSenderEmail(current.from);
        const folderMeta = FOLDER_META[current.folder] || FOLDER_META.inbox;

        const folderBadge = document.getElementById('readFolderBadge');
        const subjectTitle = document.getElementById('readSubjectTitle');
        const avatarEl = document.getElementById('readAvatarInitials');
        const senderNameEl = document.getElementById('readSenderName');
        const senderEmailEl = document.getElementById('readSenderEmail');
        const recipientEl = document.getElementById('readRecipient');
        const dateEl = document.getElementById('readDateLabel');
        const bodyEl = document.getElementById('readMessageBody');
        const attachWrap = document.getElementById('readAttachmentsWrap');
        const attachCount = document.getElementById('readAttachCount');
        const attachList = document.getElementById('readAttachmentsList');
        const starBtn = document.getElementById('readStarBtn');
        const unreadBtn = document.getElementById('readToggleUnreadBtn');
        const trashBtn = document.getElementById('readTrashBtn');
        const forwardLink = document.getElementById('readForwardLink');
        const replyLink = document.getElementById('readReplyLink');

        if (folderBadge) folderBadge.textContent = folderMeta.badge;
        if (subjectTitle) subjectTitle.textContent = current.subject;
        if (avatarEl) avatarEl.textContent = computeInitials(senderName);
        if (senderNameEl) senderNameEl.textContent = senderName;
        if (senderEmailEl) senderEmailEl.textContent = senderEmail;
        if (recipientEl) recipientEl.textContent = current.to;
        if (dateEl) dateEl.textContent = current.date;
        if (bodyEl) bodyEl.textContent = current.body;

        const atts = current.attachments || [];
        if (attachWrap) attachWrap.classList.toggle('d-none', atts.length === 0);
        if (attachCount) attachCount.textContent = String(atts.length);
        if (attachList) {
            attachList.innerHTML = atts.map((a) => `
                <span class="mail-attachment-pill">
                    <i class="bi bi-paperclip text-primary" aria-hidden="true"></i>
                    <span>${escapeHtml(a.name)}</span>
                    <span class="text-muted">(${a.sizeKb || 10} KB)</span>
                </span>
            `).join('');
        }

        if (starBtn) {
            starBtn.classList.toggle('text-warning', Boolean(current.starred));
            starBtn.innerHTML = `<i class="bi ${current.starred ? 'bi-star-fill' : 'bi-star'} me-1" aria-hidden="true"></i>${current.starred ? 'Starred' : 'Star'}`;
            starBtn.onclick = () => {
                toggleEmailStar(current.id);
                renderReader();
            };
        }

        if (unreadBtn) {
            unreadBtn.innerHTML = `<i class="bi bi-envelope${current.unread ? '-open' : ''} me-1" aria-hidden="true"></i>${current.unread ? 'Mark Read' : 'Mark Unread'}`;
            unreadBtn.onclick = () => {
                toggleEmailRead(current.id, !current.unread);
                renderReader();
            };
        }

        if (trashBtn) {
            trashBtn.onclick = () => {
                moveEmailsToFolder([current.id], 'trash');
                NotificationService.toast('Moved message to Trash.', 'success');
                renderReader();
            };
        }

        if (forwardLink) {
            forwardLink.setAttribute('href', `compose.html?subject=${encodeURIComponent(`Fwd: ${current.subject}`)}&body=${encodeURIComponent(current.body)}`);
        }
        if (replyLink) {
            replyLink.setAttribute('href', `compose.html?to=${encodeURIComponent(senderEmail)}&subject=${encodeURIComponent(`Re: ${current.subject}`)}`);
        }
    };

    renderReader();
};
