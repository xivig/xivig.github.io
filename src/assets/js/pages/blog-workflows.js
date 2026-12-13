/** Editorial calendar, newsletter subscriber directory, and campaign workspace. */
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import {
    deleteBlogSubscriber,
    deleteNewsletterCampaign,
    loadCmsState,
    setBlogSubscriberStatus,
    startScheduledPostPublishing,
    unscheduleBlogPost,
    updateBlogPostSchedule,
    updateNewsletterCampaignStatus,
    upsertBlogSubscriber,
    upsertNewsletterCampaign,
} from '../core/cms-store.js';

const attr = (value) => escapeHtml(String(value ?? '')).replace(/`/g, '&#96;');
const localDateKey = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
const inputDateTime = (value) => String(value || '').slice(0, 16);
const dateLabel = (value, includeTime = false) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString(undefined, includeTime
        ? { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }
        : { month: 'short', day: 'numeric', year: 'numeric' });
};
const badge = (status) => {
    const styles = { active: 'bg-success-subtle text-success', unsubscribed: 'bg-secondary-subtle text-secondary', bounced: 'bg-danger-subtle text-danger', draft: 'bg-warning-subtle text-warning-emphasis', scheduled: 'bg-info-subtle text-info', archived: 'bg-secondary-subtle text-secondary' };
    return `<span class="badge rounded-pill ${styles[status] || 'bg-secondary-subtle text-secondary'}">${escapeHtml(status || 'unknown')}</span>`;
};

function subscribeChanges(render) {
    window.addEventListener('xivig:cms-change', render);
}

export function initBlogCalendarPage() {
    const root = document.getElementById('blogCalendarRoot');
    if (!root) return;
    let month = new Date();
    month.setDate(1);
    const render = () => {
        const state = loadCmsState();
        const posts = state.posts || [];
        const scheduled = posts.filter((post) => post.status === 'scheduled').sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt));
        const visibleEvents = posts.filter((post) => {
            if (post.status === 'scheduled' && post.scheduledAt) return localDateKey(post.scheduledAt).startsWith(`${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`);
            return post.status === 'published' && localDateKey(post.publishedAt).startsWith(`${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`);
        });
        const byDay = new Map();
        visibleEvents.forEach((post) => {
            const key = localDateKey(post.status === 'scheduled' ? post.scheduledAt : post.publishedAt);
            if (!byDay.has(key)) byDay.set(key, []);
            byDay.get(key).push(post);
        });
        const firstWeekday = (month.getDay() + 6) % 7;
        const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
        const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
        const dayCells = Array.from({ length: cellCount }, (_value, index) => {
            const day = index - firstWeekday + 1;
            if (day < 1 || day > daysInMonth) return '<div class="blog-calendar__day is-outside" aria-hidden="true"></div>';
            const date = new Date(month.getFullYear(), month.getMonth(), day);
            const key = localDateKey(date);
            const items = byDay.get(key) || [];
            const isToday = localDateKey(new Date()) === key;
            return `<div class="blog-calendar__day ${isToday ? 'is-today' : ''}"><span class="blog-calendar__date">${day}</span>${items.slice(0, 3).map((post) => `<a href="blog-studio.html?id=${encodeURIComponent(post.id)}" class="blog-calendar__event ${post.status === 'scheduled' ? 'is-scheduled' : 'is-published'}" title="${attr(post.title)} · ${post.status}">${escapeHtml(post.title)}</a>`).join('')}${items.length > 3 ? `<span class="blog-calendar__more">+${items.length - 3} more</span>` : ''}</div>`;
        }).join('');
        root.innerHTML = `<div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4"><div><span class="text-primary fw-semibold small text-uppercase">Publishing workflow</span><h2 class="h3 fw-bold text-main mt-1 mb-1">Editorial calendar</h2><p class="text-muted mb-0">Plan publish dates and keep the upcoming queue current.</p></div><a href="blog-studio.html" class="btn btn-primary rounded-pill px-4"><i class="bi bi-plus-lg me-2"></i>Schedule an article</a></div>
            <div class="row g-4"><div class="col-xl-8"><section class="card card-box border rounded-4 overflow-hidden"><div class="card-header bg-transparent d-flex flex-wrap justify-content-between align-items-center gap-3 px-4 py-3"><div class="d-flex align-items-center gap-2"><button type="button" class="btn btn-sm btn-outline-secondary rounded-pill" id="calendarPrevious" aria-label="Previous month"><i class="bi bi-chevron-left"></i></button><button type="button" class="btn btn-sm btn-outline-secondary rounded-pill" id="calendarToday">Today</button><button type="button" class="btn btn-sm btn-outline-secondary rounded-pill" id="calendarNext" aria-label="Next month"><i class="bi bi-chevron-right"></i></button></div><h3 class="h5 fw-bold text-main mb-0">${month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3><div class="d-flex gap-3 small text-muted"><span><i class="bi bi-circle-fill text-info me-1"></i>Scheduled</span><span><i class="bi bi-circle-fill text-success me-1"></i>Published</span></div></div><div class="blog-calendar__scroll"><div class="blog-calendar__weekdays">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day) => `<span>${day}</span>`).join('')}</div><div class="blog-calendar__grid">${dayCells}</div></div></section></div>
            <div class="col-xl-4"><section class="card card-box border rounded-4"><div class="card-header bg-transparent d-flex justify-content-between align-items-center px-4 py-3"><div><h3 class="h6 fw-bold mb-1">Upcoming queue</h3><p class="small text-muted mb-0">${scheduled.length} scheduled article${scheduled.length === 1 ? '' : 's'}</p></div><i class="bi bi-calendar2-week text-primary fs-5"></i></div><div class="card-body p-3">${scheduled.map((post) => `<article class="blog-calendar__queue-item"><div class="d-flex justify-content-between gap-2"><a href="blog-studio.html?id=${encodeURIComponent(post.id)}" class="fw-semibold text-main text-decoration-none">${escapeHtml(post.title)}</a>${badge('scheduled')}</div><div class="small text-muted mt-1">${dateLabel(post.scheduledAt, true)}</div><form class="blog-calendar__reschedule mt-3" data-reschedule-form="${attr(post.id)}"><label class="form-label small mb-1" for="reschedule-${attr(post.id)}">Change publish time</label><div class="d-flex gap-2"><input id="reschedule-${attr(post.id)}" class="form-control form-control-sm" type="datetime-local" name="scheduledAt" value="${attr(inputDateTime(post.scheduledAt))}" required><button class="btn btn-sm btn-outline-primary rounded-pill" type="submit" aria-label="Save schedule"><i class="bi bi-check-lg"></i></button></div></form><div class="d-flex justify-content-end mt-2"><button type="button" class="btn btn-sm btn-link text-danger text-decoration-none" data-unschedule="${attr(post.id)}">Move to drafts</button></div></article>`).join('') || '<div class="text-center text-muted py-5"><i class="bi bi-calendar-check fs-2 d-block mb-2"></i>No upcoming articles.</div>'}</div></section></div></div>`;
        root.querySelector('#calendarPrevious')?.addEventListener('click', () => { month.setMonth(month.getMonth() - 1); render(); });
        root.querySelector('#calendarNext')?.addEventListener('click', () => { month.setMonth(month.getMonth() + 1); render(); });
        root.querySelector('#calendarToday')?.addEventListener('click', () => { month = new Date(); month.setDate(1); render(); });
        root.querySelectorAll('[data-reschedule-form]').forEach((form) => form.addEventListener('submit', (event) => {
            event.preventDefault();
            try { updateBlogPostSchedule(form.dataset.rescheduleForm, new FormData(form).get('scheduledAt')); NotificationService.toast('Article schedule updated.', 'success'); render(); }
            catch (error) { NotificationService.toast(error.message, 'error'); }
        }));
        root.querySelectorAll('[data-unschedule]').forEach((button) => button.addEventListener('click', async () => {
            const result = await NotificationService.confirm('Move article to drafts?', 'The scheduled publish time will be removed.');
            if (result?.isConfirmed) { try { unscheduleBlogPost(button.dataset.unschedule); NotificationService.toast('Article moved to drafts.', 'success'); render(); } catch (error) { NotificationService.toast(error.message, 'error'); } }
        }));
    };
    render();
    startScheduledPostPublishing(render);
    subscribeChanges(render);
}

export function initBlogSubscribersPage() {
    const root = document.getElementById('blogSubscribersRoot');
    if (!root) return;
    let query = '';
    let statusFilter = 'all';
    let editId = '';
    const render = () => {
        const state = loadCmsState();
        const subscribers = state.subscribers || [];
        const editing = subscribers.find((item) => item.id === editId);
        const activeCount = subscribers.filter((item) => item.status === 'active').length;
        const unsubscribedCount = subscribers.filter((item) => item.status === 'unsubscribed').length;
        const bouncedCount = subscribers.filter((item) => item.status === 'bounced').length;
        const visible = subscribers.filter((item) => (statusFilter === 'all' || item.status === statusFilter) && `${item.name} ${item.email} ${item.source}`.toLowerCase().includes(query.toLowerCase()));
        root.innerHTML = `<div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4"><div><span class="text-primary fw-semibold small text-uppercase">Audience</span><h2 class="h3 fw-bold text-main mt-1 mb-1">Newsletter subscribers</h2><p class="text-muted mb-0">Keep consent and subscription status visible for every contact.</p></div><div class="d-flex gap-2"><button class="btn btn-outline-secondary rounded-pill px-3" id="exportSubscribers"><i class="bi bi-download me-1"></i>Export active</button><a href="blog-campaigns.html" class="btn btn-primary rounded-pill px-3"><i class="bi bi-send me-1"></i>Campaigns</a></div></div>
            <div class="row g-3 mb-4">${[['Active',activeCount,'success'],['Unsubscribed',unsubscribedCount,'secondary'],['Bounced',bouncedCount,'danger']].map(([label,count,color]) => `<div class="col-4"><div class="card card-box border rounded-4"><div class="card-body py-3"><div class="small text-muted">${label}</div><div class="fs-4 fw-bold text-${color}">${count}</div></div></div></div>`).join('')}</div>
            <div class="row g-4 align-items-start"><div class="col-xl-8"><section class="card card-box border rounded-4 overflow-hidden"><div class="card-header bg-transparent d-flex flex-wrap justify-content-between align-items-center gap-3 px-4 py-3"><div><h3 class="h6 fw-bold mb-1">Contact list</h3><p class="small text-muted mb-0">${visible.length} of ${subscribers.length} contacts</p></div><div class="d-flex gap-2"><label class="visually-hidden" for="subscriberStatusFilter">Filter status</label><select id="subscriberStatusFilter" class="form-select form-select-sm rounded-pill"><option value="all">All statuses</option><option value="active" ${statusFilter==='active'?'selected':''}>Active</option><option value="unsubscribed" ${statusFilter==='unsubscribed'?'selected':''}>Unsubscribed</option><option value="bounced" ${statusFilter==='bounced'?'selected':''}>Bounced</option></select><label class="input-group input-group-sm"><span class="input-group-text"><i class="bi bi-search"></i></span><input id="subscriberSearch" type="search" class="form-control" placeholder="Search contacts" value="${attr(query)}"></label></div></div><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr><th class="ps-4">Subscriber</th><th>Status</th><th>Source</th><th>Consent / opt-out</th><th class="text-end pe-4">Actions</th></tr></thead><tbody>${visible.map((item) => `<tr><td class="ps-4"><div class="fw-semibold text-main">${escapeHtml(item.name)}</div><div class="small text-muted">${escapeHtml(item.email)}</div></td><td>${badge(item.status)}</td><td class="small text-muted">${escapeHtml(item.source || '—')}</td><td class="small text-muted"><div>Consented ${dateLabel(item.consentAt)}</div>${item.unsubscribedAt ? `<div>Opted out ${dateLabel(item.unsubscribedAt)}</div>` : ''}</td><td class="text-end pe-4 text-nowrap"><button class="btn btn-sm btn-outline-primary rounded-pill me-1" data-subscriber-edit="${attr(item.id)}" aria-label="Edit ${attr(item.email)}"><i class="bi bi-pencil"></i></button>${item.status === 'active' ? `<button class="btn btn-sm btn-outline-warning rounded-pill me-1" data-subscriber-status="unsubscribed" data-subscriber-id="${attr(item.id)}" title="Unsubscribe"><i class="bi bi-envelope-x"></i></button>` : `<button class="btn btn-sm btn-outline-success rounded-pill me-1" data-subscriber-status="active" data-subscriber-id="${attr(item.id)}" title="Reactivate"><i class="bi bi-envelope-check"></i></button>`}<button class="btn btn-sm btn-outline-danger rounded-pill" data-subscriber-delete="${attr(item.id)}" aria-label="Delete ${attr(item.email)}"><i class="bi bi-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="5" class="text-center py-5 text-muted">No contacts match your filters.</td></tr>'}</tbody></table></div></section></div>
            <div class="col-xl-4"><section class="card card-box border rounded-4"><div class="card-header bg-transparent py-3 px-4"><h3 class="h6 fw-bold mb-0">${editing ? 'Edit subscriber' : 'Add a subscriber'}</h3></div><div class="card-body p-4"><form id="subscriberForm" class="d-grid gap-3"><input type="hidden" name="id" value="${attr(editing?.id || '')}"><div><label for="subscriberName" class="form-label">Name</label><input id="subscriberName" name="name" class="form-control" maxlength="80" value="${attr(editing?.name || '')}" required></div><div><label for="subscriberEmail" class="form-label">Email address</label><input id="subscriberEmail" name="email" type="email" class="form-control" maxlength="160" value="${attr(editing?.email || '')}" required></div><div><label for="subscriberSource" class="form-label">Signup source</label><input id="subscriberSource" name="source" class="form-control" maxlength="80" value="${attr(editing?.source || 'Admin entry')}" required></div><div><label for="subscriberEditStatus" class="form-label">Status</label><select id="subscriberEditStatus" name="status" class="form-select"><option value="active" ${editing?.status==='active'?'selected':''}>Active</option><option value="unsubscribed" ${editing?.status==='unsubscribed'?'selected':''}>Unsubscribed</option><option value="bounced" ${editing?.status==='bounced'?'selected':''}>Bounced</option></select></div>${!editing || editing.status !== 'active' ? `<div class="form-check"><input class="form-check-input" type="checkbox" id="subscriberConsent" name="consentConfirmed" ${editing ? '' : 'required'}><label class="form-check-label small" for="subscriberConsent">${editing ? 'I confirm this contact has opted in again.' : 'I have recorded this contact’s consent.'}</label></div>` : ''}<div class="d-flex gap-2"><button class="btn btn-primary rounded-pill px-4" type="submit">${editing ? 'Save changes' : 'Add subscriber'}</button>${editing ? '<button class="btn btn-outline-secondary rounded-pill" id="subscriberCancel" type="button">Cancel</button>' : ''}</div></form><p class="small text-muted mt-3 mb-0">Store consent records and honor unsubscribe requests promptly.</p></div></section></div></div>`;
        root.querySelector('#subscriberStatusFilter')?.addEventListener('change', (event) => { statusFilter = event.target.value; render(); });
        root.querySelector('#subscriberSearch')?.addEventListener('input', (event) => { query = event.target.value; render(); const input = root.querySelector('#subscriberSearch'); input?.focus(); input?.setSelectionRange(query.length, query.length); });
        root.querySelector('#subscriberCancel')?.addEventListener('click', () => { editId = ''; render(); });
        const subscriberStatus = root.querySelector('#subscriberEditStatus');
        const subscriberConsent = root.querySelector('#subscriberConsent');
        subscriberStatus?.addEventListener('change', () => { if (subscriberConsent) subscriberConsent.required = subscriberStatus.value === 'active'; });
        root.querySelector('#subscriberForm')?.addEventListener('submit', (event) => {
            event.preventDefault(); const data = new FormData(event.currentTarget);
            try { const saved = upsertBlogSubscriber({ id: data.get('id'), name: data.get('name'), email: data.get('email'), source: data.get('source'), status: data.get('status'), consentConfirmed: data.has('consentConfirmed') }); editId = ''; NotificationService.toast(`${saved.email} saved.`, 'success'); render(); }
            catch (error) { NotificationService.toast(error.message, 'error'); }
        });
        root.querySelectorAll('[data-subscriber-edit]').forEach((button) => button.addEventListener('click', () => { editId = button.dataset.subscriberEdit; render(); }));
        root.querySelectorAll('[data-subscriber-status]').forEach((button) => button.addEventListener('click', async () => {
            const isReactivation = button.dataset.subscriberStatus === 'active';
            if (isReactivation) {
                const result = await NotificationService.confirm('Reactivate subscriber?', 'Confirm that this person has opted in again. Their renewed consent will be recorded now.');
                if (!result?.isConfirmed) return;
            }
            try { setBlogSubscriberStatus(button.dataset.subscriberId, button.dataset.subscriberStatus, undefined, isReactivation); render(); }
            catch (error) { NotificationService.toast(error.message, 'error'); }
        }));
        root.querySelectorAll('[data-subscriber-delete]').forEach((button) => button.addEventListener('click', async () => { const result = await NotificationService.confirm('Delete subscriber?', 'This permanently removes the contact record and consent history.'); if (result?.isConfirmed) { deleteBlogSubscriber(button.dataset.subscriberDelete); if (editId === button.dataset.subscriberDelete) editId = ''; render(); } }));
        root.querySelector('#exportSubscribers')?.addEventListener('click', () => {
            const rows = [['Name','Email','Status','Source','Consent recorded'], ...subscribers.filter((item) => item.status === 'active').map((item) => [item.name,item.email,item.status,item.source,dateLabel(item.consentAt)])];
            const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n');
            const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
            const link = document.createElement('a'); link.href = url; link.download = 'xivig-blog-subscribers.csv'; link.click(); URL.revokeObjectURL(url);
        });
    };
    render();
    subscribeChanges(render);
}

export function initBlogCampaignsPage() {
    const root = document.getElementById('blogCampaignsRoot');
    if (!root) return;
    let editId = '';
    const render = () => {
        const state = loadCmsState();
        const campaigns = state.newsletterCampaigns || [];
        const editing = campaigns.find((item) => item.id === editId);
        const activeRecipients = (state.subscribers || []).filter((item) => item.status === 'active').length;
        const drafts = campaigns.filter((item) => item.status === 'draft').length;
        const scheduled = campaigns.filter((item) => item.status === 'scheduled').length;
        root.innerHTML = `<div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4"><div><span class="text-primary fw-semibold small text-uppercase">Newsletter</span><h2 class="h3 fw-bold text-main mt-1 mb-1">Campaigns</h2><p class="text-muted mb-0">Prepare digest content and plan upcoming sends.</p></div><a href="blog-subscribers.html" class="btn btn-outline-secondary rounded-pill px-3"><i class="bi bi-people me-1"></i>Manage subscribers</a></div>
            <div class="alert alert-info d-flex gap-2 align-items-start rounded-4"><i class="bi bi-info-circle mt-1"></i><div><strong>Delivery is not connected.</strong> Campaigns can be drafted and scheduled in this CMS. Sending email requires a mail provider integration.</div></div>
            <div class="row g-3 mb-4">${[['Active subscribers',activeRecipients,'success'],['Draft campaigns',drafts,'warning'],['Scheduled campaigns',scheduled,'info']].map(([label,count,color]) => `<div class="col-4"><div class="card card-box border rounded-4"><div class="card-body py-3"><div class="small text-muted">${label}</div><div class="fs-4 fw-bold text-${color}">${count}</div></div></div></div>`).join('')}</div>
            <div class="row g-4 align-items-start"><div class="col-xl-8"><section class="card card-box border rounded-4 overflow-hidden"><div class="card-header bg-transparent d-flex justify-content-between align-items-center px-4 py-3"><div><h3 class="h6 fw-bold mb-1">Campaign library</h3><p class="small text-muted mb-0">${campaigns.length} saved campaign${campaigns.length === 1 ? '' : 's'}</p></div><span class="small text-muted">${activeRecipients} active recipients</span></div><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr><th class="ps-4">Campaign</th><th>Status</th><th>Schedule</th><th>Updated</th><th class="text-end pe-4">Actions</th></tr></thead><tbody>${campaigns.map((campaign) => `<tr><td class="ps-4"><div class="fw-semibold text-main">${escapeHtml(campaign.name)}</div><div class="small text-muted">${escapeHtml(campaign.subject)}</div></td><td>${badge(campaign.status)}</td><td class="small text-muted">${campaign.status === 'scheduled' ? dateLabel(campaign.scheduledAt, true) : '—'}</td><td class="small text-muted">${dateLabel(campaign.updatedAt)}</td><td class="text-end pe-4 text-nowrap"><button class="btn btn-sm btn-outline-primary rounded-pill me-1" data-campaign-edit="${attr(campaign.id)}" aria-label="Edit ${attr(campaign.name)}"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-outline-secondary rounded-pill me-1" data-campaign-toggle="${attr(campaign.id)}" data-campaign-next="${campaign.status === 'archived' ? 'draft' : 'archived'}" title="${campaign.status === 'archived' ? 'Restore to drafts' : 'Archive campaign'}"><i class="bi ${campaign.status === 'archived' ? 'bi-arrow-counterclockwise' : 'bi-archive'}"></i></button><button class="btn btn-sm btn-outline-danger rounded-pill" data-campaign-delete="${attr(campaign.id)}" aria-label="Delete ${attr(campaign.name)}"><i class="bi bi-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="5" class="text-center text-muted py-5">No campaigns yet. Create a digest draft to get started.</td></tr>'}</tbody></table></div></section></div>
            <div class="col-xl-4"><section class="card card-box border rounded-4"><div class="card-header bg-transparent py-3 px-4"><h3 class="h6 fw-bold mb-0">${editing ? 'Edit campaign' : 'New campaign'}</h3></div><div class="card-body p-4"><form id="campaignForm" class="d-grid gap-3"><input type="hidden" name="id" value="${attr(editing?.id || '')}"><div><label class="form-label" for="campaignName">Internal name</label><input class="form-control" id="campaignName" name="name" maxlength="100" value="${attr(editing?.name || '')}" required></div><div><label class="form-label" for="campaignSubject">Email subject</label><input class="form-control" id="campaignSubject" name="subject" maxlength="140" value="${attr(editing?.subject || '')}" required></div><div><label class="form-label" for="campaignPreview">Preview text</label><input class="form-control" id="campaignPreview" name="previewText" maxlength="180" value="${attr(editing?.previewText || '')}"></div><div><label class="form-label" for="campaignContent">Newsletter content</label><textarea class="form-control" id="campaignContent" name="contentMarkdown" rows="7" maxlength="30000">${escapeHtml(editing?.contentMarkdown || '')}</textarea><div class="form-text">Markdown content is saved as a draft in this browser.</div></div><div><label class="form-label" for="campaignStatus">Status</label><select class="form-select" id="campaignStatus" name="status"><option value="draft" ${editing?.status==='draft'?'selected':''}>Draft</option><option value="scheduled" ${editing?.status==='scheduled'?'selected':''}>Scheduled</option><option value="archived" ${editing?.status==='archived'?'selected':''}>Archived</option></select></div><div id="campaignScheduleField" class="${editing?.status === 'scheduled' ? '' : 'd-none'}"><label class="form-label" for="campaignScheduledAt">Send date and time</label><input class="form-control" type="datetime-local" id="campaignScheduledAt" name="scheduledAt" value="${attr(inputDateTime(editing?.scheduledAt))}"></div><div class="d-flex gap-2"><button class="btn btn-primary rounded-pill px-4" type="submit">${editing ? 'Save campaign' : 'Save draft'}</button>${editing ? '<button class="btn btn-outline-secondary rounded-pill" type="button" id="campaignCancel">Cancel</button>' : ''}</div></form></div></section></div></div>`;
        root.querySelector('#campaignStatus')?.addEventListener('change', (event) => root.querySelector('#campaignScheduleField')?.classList.toggle('d-none', event.target.value !== 'scheduled'));
        root.querySelector('#campaignCancel')?.addEventListener('click', () => { editId = ''; render(); });
        root.querySelector('#campaignForm')?.addEventListener('submit', (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); try { const saved = upsertNewsletterCampaign({ id: data.get('id'), name: data.get('name'), subject: data.get('subject'), previewText: data.get('previewText'), contentMarkdown: data.get('contentMarkdown'), status: data.get('status'), scheduledAt: data.get('scheduledAt') }); editId = ''; NotificationService.toast(`Campaign “${saved.name}” saved.`, 'success'); render(); } catch (error) { NotificationService.toast(error.message, 'error'); } });
        root.querySelectorAll('[data-campaign-edit]').forEach((button) => button.addEventListener('click', () => { editId = button.dataset.campaignEdit; render(); }));
        root.querySelectorAll('[data-campaign-toggle]').forEach((button) => button.addEventListener('click', () => { try { updateNewsletterCampaignStatus(button.dataset.campaignToggle, button.dataset.campaignNext); render(); } catch (error) { NotificationService.toast(error.message, 'error'); } }));
        root.querySelectorAll('[data-campaign-delete]').forEach((button) => button.addEventListener('click', async () => { const result = await NotificationService.confirm('Delete campaign?', 'This permanently removes the saved campaign draft.'); if (result?.isConfirmed) { deleteNewsletterCampaign(button.dataset.campaignDelete); if (editId === button.dataset.campaignDelete) editId = ''; render(); } }));
    };
    render();
    subscribeChanges(render);
}
