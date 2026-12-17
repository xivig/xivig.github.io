@extends('layouts.admin')

@section('title', 'Mail Inbox')

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><span>Communications</span></li>
                        <li class="breadcrumb-item active" aria-current="page">Mail Inbox</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">Mail Inbox</h1>
                    <span class="badge bg-success-subtle text-success rounded-pill px-2.5 py-1 extra-small fw-bold">Live DB</span>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2.5 flex-wrap">
                <a href="{{ route('admin.mail.compose') }}" class="btn btn-primary shadow-sm rounded-pill px-4 py-2 fw-bold text-decoration-none extra-small">
                    <i class="bi bi-pencil-square me-1" aria-hidden="true"></i> Compose Email
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
<div class="mail-module pb-4" id="laravelMailboxRoot">
    <div class="row g-4 align-items-start">
        @include('admin.mail._sidebar', ['activeFolder' => $folder, 'activeLabel' => $labelFilter])

        <div class="col-lg-9" id="mailboxWorkspace">
            <div class="card-box mail-pane mb-4">
                <div class="mail-pane__header">
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">
                            {{ $labelFilter ? 'LABEL' : $folderMeta['badge'] }}
                        </span>
                        <h2 class="h5 mb-0 fw-bold text-main">
                            {{ $labelFilter ? 'Label: ' . $labelFilter : $folderMeta['label'] }}
                        </h2>
                        <span class="extra-small text-muted">({{ $messages->total() }})</span>
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <form action="{{ route('admin.mail.inbox') }}" method="GET" class="d-flex align-items-center gap-2">
                            <input type="hidden" name="folder" value="{{ $folder }}">
                            @if($labelFilter)
                                <input type="hidden" name="label" value="{{ $labelFilter }}">
                            @endif
                            <div class="input-group input-group-sm" style="width: 230px;">
                                <span class="input-group-text"><i class="bi bi-search" aria-hidden="true"></i></span>
                                <input type="search" name="q" value="{{ $search }}" class="form-control" placeholder="Search sender, subject...">
                            </div>
                        </form>
                        <a href="{{ route('admin.mail.compose') }}" class="btn btn-primary btn-sm rounded-pill px-3">
                            <i class="bi bi-pencil-square me-1" aria-hidden="true"></i>Compose
                        </a>
                    </div>
                </div>

                <!-- Bulk Action Toolbar -->
                <form action="{{ route('admin.mail.bulk') }}" method="POST" id="mailBulkForm">
                    @csrf
                    <input type="hidden" name="target_folder" id="mailBulkTargetInput" value="archive">
                    <div class="px-4 py-2 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2" style="background: var(--bg-subtle);">
                        <div class="d-flex align-items-center gap-2">
                            <input type="checkbox" class="form-check-input mt-0" id="mailSelectAll" aria-label="Select all visible mail">
                            <div class="d-flex flex-wrap gap-1.5">
                                <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 mail-bulk-btn" data-target="archive">
                                    <i class="bi bi-archive me-1" aria-hidden="true"></i>Archive
                                </button>
                                <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 mail-bulk-btn" data-target="spam">
                                    <i class="bi bi-shield-exclamation me-1" aria-hidden="true"></i>Spam
                                </button>
                                <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-3 mail-bulk-btn" data-target="{{ $folder === 'trash' ? 'delete_forever' : 'trash' }}">
                                    <i class="bi bi-trash3 me-1" aria-hidden="true"></i>{{ $folder === 'trash' ? 'Delete Forever' : 'Trash' }}
                                </button>
                            </div>
                        </div>
                        @if($labelFilter || $search)
                            <a href="{{ route('admin.mail.inbox', ['folder' => $folder]) }}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">Clear Filter</a>
                        @endif
                    </div>

                    <div class="table-responsive px-3 py-2">
                        <table class="table mail-table align-middle mb-0">
                            <tbody>
                                @forelse($messages as $msg)
                                    @php
                                        $isPreview = $previewMail && $previewMail->id === $msg->id;
                                        $dateLabel = ($msg->sent_at ?? $msg->created_at)?->diffForHumans() ?? 'Just now';
                                        $rowHref = $msg->folder === 'drafts'
                                            ? route('admin.mail.compose', ['draft_id' => $msg->id])
                                            : route('admin.mail.inbox', array_merge(request()->query(), ['folder' => $folder, 'open' => $msg->id]));
                                    @endphp
                                    <tr class="mail-item {{ $msg->is_unread ? 'is-unread' : '' }} {{ $isPreview ? 'table-active' : '' }}">
                                        <td class="ps-4" style="width: 42px;">
                                            <input type="checkbox" name="ids[]" value="{{ $msg->id }}" class="form-check-input mail-row-cb" aria-label="Select email">
                                        </td>
                                        <td style="width: 36px;">
                                            <button
                                                type="button"
                                                class="btn btn-link p-0 mail-item__star {{ $msg->is_starred ? 'text-warning' : '' }}"
                                                data-star-url="{{ route('admin.mail.star', $msg) }}"
                                                aria-label="Toggle star"
                                            >
                                                <i class="bi {{ $msg->is_starred ? 'bi-star-fill' : 'bi-star' }}"></i>
                                            </button>
                                        </td>
                                        <td style="width: 175px;" class="text-truncate fs-13 mail-item__sender text-main">
                                            {{ $folder === 'sent' ? ('To: ' . ($msg->recipient_email ?: 'Draft')) : $msg->sender_name }}
                                        </td>
                                        <td>
                                            <a href="{{ $rowHref }}" class="text-decoration-none text-main fs-13 mail-item__subject-title d-block">
                                                @if($msg->is_unread)
                                                    <span class="badge bg-primary-subtle text-primary rounded-pill me-1 fs-10">New</span>
                                                @endif
                                                @if($msg->label)
                                                    <span class="badge bg-secondary-subtle text-main rounded-pill me-1 fs-10">{{ $msg->label }}</span>
                                                @endif
                                                {{ $msg->subject }}
                                                <span class="text-muted fw-normal ms-1 d-none d-md-inline">&mdash; {{ \Illuminate\Support\Str::limit(strip_tags((string) $msg->body), 60) }}</span>
                                            </a>
                                        </td>
                                        <td class="pe-4 text-end text-nowrap fs-12 text-muted">
                                            @if(!empty($msg->attachments_json))
                                                <i class="bi bi-paperclip me-2 text-primary" title="Has attachment"></i>
                                            @endif
                                            {{ $dateLabel }}
                                        </td>
                                    </tr>
                                @empty
                                    <tr>
                                        <td colspan="5" class="p-5 text-center text-muted">
                                            <i class="bi bi-inbox fs-2 d-block mb-2 opacity-50" aria-hidden="true"></i>
                                            No messages in {{ $labelFilter ?: $folderMeta['label'] }}.
                                        </td>
                                    </tr>
                                @endforelse
                            </tbody>
                        </table>
                    </div>
                </form>

                @if($messages->hasPages())
                    <div class="px-4 py-3 border-top border-secondary border-opacity-10">
                        {{ $messages->links() }}
                    </div>
                @endif
            </div>

            @if($previewMail)
                <div class="card-box mail-pane" id="mailReaderCard">
                    <div class="mail-pane__header">
                        <div class="d-flex flex-wrap align-items-center gap-2">
                            <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">PREVIEW</span>
                            <h3 class="h5 fw-bold text-main mb-0">{{ $previewMail->subject }}</h3>
                        </div>
                        <div class="d-flex flex-wrap gap-2">
                            <form action="{{ route('admin.mail.read_toggle', $previewMail) }}" method="POST" class="d-inline">
                                @csrf
                                <button type="submit" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                                    <i class="bi bi-envelope{{ $previewMail->is_unread ? '-open' : '' }} me-1" aria-hidden="true"></i>
                                    {{ $previewMail->is_unread ? 'Mark Read' : 'Mark Unread' }}
                                </button>
                            </form>
                            <a href="{{ route('admin.mail.read', $previewMail) }}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                                <i class="bi bi-arrows-fullscreen me-1" aria-hidden="true"></i>Full Reader
                            </a>
                        </div>
                    </div>

                    <div class="mail-pane__body">
                        <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 pb-3 mb-3 border-bottom">
                            <div class="d-flex align-items-center gap-3">
                                <div class="mail-avatar-badge">{{ $previewMail->initials }}</div>
                                <div>
                                    <div class="fw-bold text-main">{{ $previewMail->sender_name }}</div>
                                    <div class="fs-12 text-muted">
                                        From <strong class="text-main">{{ $previewMail->sender_email }}</strong>
                                        &rarr; To {{ $previewMail->recipient_email ?: 'Draft' }}
                                    </div>
                                </div>
                            </div>
                            <span class="badge bg-secondary-subtle text-main rounded-pill px-3 py-1 fw-semibold">
                                {{ ($previewMail->sent_at ?? $previewMail->created_at)?->format(config('app.cms_date_format', 'M d, Y') . ' • ' . config('app.cms_time_format', 'h:i A')) }}
                            </span>
                        </div>

                        <div class="mail-pane__message-box mb-3" style="white-space: pre-wrap;">{{ $previewMail->body }}</div>

                        @if(!empty($previewMail->attachments_json))
                            <div class="d-flex flex-wrap gap-2">
                                @foreach($previewMail->attachments_json as $idx => $att)
                                    <a href="{{ route('admin.mail.attachment', [$previewMail, $idx]) }}" class="mail-attachment-pill text-decoration-none">
                                        <i class="bi bi-paperclip text-primary" aria-hidden="true"></i>
                                        <span>{{ $att['name'] ?? 'file' }}</span>
                                        <span class="text-muted">({{ $att['size_kb'] ?? 1 }} KB)</span>
                                    </a>
                                @endforeach
                            </div>
                        @endif
                    </div>

                    <div class="mail-pane__footer">
                        <a href="{{ route('admin.mail.compose', ['subject' => 'Fwd: ' . $previewMail->subject, 'body' => $previewMail->body]) }}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                            <i class="bi bi-forward me-1" aria-hidden="true"></i>Forward
                        </a>
                        <a href="{{ route('admin.mail.compose', ['to' => $previewMail->sender_email, 'subject' => 'Re: ' . $previewMail->subject]) }}" class="btn btn-primary btn-sm rounded-pill px-4">
                            <i class="bi bi-reply-fill me-1" aria-hidden="true"></i>Reply
                        </a>
                    </div>
                </div>
            @endif
        </div>
    </div>
</div>
@endsection

@section('scripts')
<script>
    (function () {
        const csrfToken = @json(csrf_token());
        const selectAll = document.getElementById('mailSelectAll');
        const rowChecks = Array.from(document.querySelectorAll('.mail-row-cb'));

        if (selectAll) {
            selectAll.addEventListener('change', () => {
                rowChecks.forEach(cb => { cb.checked = selectAll.checked; });
            });
        }

        document.querySelectorAll('.mail-bulk-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const checkedCount = rowChecks.filter(cb => cb.checked).length;
                if (!checkedCount) {
                    if (window.cmsToast) window.cmsToast('Select at least one message.', 'warning');
                    return;
                }
                document.getElementById('mailBulkTargetInput').value = btn.getAttribute('data-target');
                document.getElementById('mailBulkForm').submit();
            });
        });

        document.querySelectorAll('[data-star-url]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const url = btn.getAttribute('data-star-url');
                try {
                    const res = await fetch(url, {
                        method: 'POST',
                        headers: {
                            'Accept': 'application/json',
                            'X-CSRF-TOKEN': csrfToken,
                            'X-Requested-With': 'XMLHttpRequest'
                        }
                    });
                    const data = await res.json();
                    if (res.ok) {
                        btn.classList.toggle('text-warning', Boolean(data.is_starred));
                        const icon = btn.querySelector('i');
                        if (icon) {
                            icon.className = 'bi ' + (data.is_starred ? 'bi-star-fill' : 'bi-star');
                        }
                        if (data.folder_counts && typeof data.folder_counts.starred === 'number') {
                            const badge = document.querySelector('[data-mail-count="starred"]');
                            if (badge) {
                                badge.textContent = String(data.folder_counts.starred);
                                badge.classList.toggle('d-none', data.folder_counts.starred <= 0);
                            }
                        }
                    }
                } catch (e) {}
            });
        });
    })();
</script>
@endsection
