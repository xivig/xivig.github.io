@extends('layouts.admin')

@section('title', $message->subject ? ('Inquiry: ' . $message->subject) : 'Read Contact Message')

@section('styles')
<style>
    .contact-avatar-badge {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background: linear-gradient(135deg, rgba(64, 89, 232, 0.16), rgba(32, 197, 215, 0.16));
        border: 1px solid rgba(64, 89, 232, 0.24);
        color: var(--xv-brand, #4059e8);
        font-weight: 800;
        font-size: 1rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
    }
    .contact-message-body {
        background-color: var(--bg-subtle, #f8fafc);
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 1rem;
        padding: 1.5rem;
        min-height: 180px;
        font-size: 0.96rem;
        line-height: 1.72;
        white-space: pre-wrap;
        word-break: break-word;
        color: var(--text-main, #0f172a);
    }
    [data-bs-theme="dark"] .contact-message-body {
        background-color: rgba(15, 23, 42, 0.55);
        border-color: rgba(148, 163, 184, 0.18);
        color: #e2e8f0;
    }
    .contact-meta-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.7rem 0;
        border-bottom: 1px solid rgba(148, 163, 184, 0.16);
        font-size: 0.86rem;
    }
    .contact-meta-row:last-child {
        border-bottom: 0;
        padding-bottom: 0;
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
                        <li class="breadcrumb-item"><a href="{{ route('admin.contacts.index') }}">Contact Messages</a></li>
                        <li class="breadcrumb-item active" aria-current="page">Inquiry #{{ $message->id }}</li>
                    </ol>
                </nav>
                <h1 class="page-header__title mb-0">Contact Inquiry</h1>
                <p class="page-header__subtitle mb-0">Review message content, sender telemetry, and response actions.</p>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2 flex-wrap">
                <div class="btn-group" role="group" aria-label="Navigate inquiries">
                    @if($previousMessage)
                        <a href="{{ route('admin.contacts.show', $previousMessage->id) }}" class="btn btn-outline-secondary btn-sm rounded-start-pill px-3" title="Newer inquiry: {{ $previousMessage->name }}">
                            <i class="bi bi-chevron-left me-1" aria-hidden="true"></i>Newer
                        </a>
                    @else
                        <span class="btn btn-outline-secondary btn-sm rounded-start-pill px-3 disabled" aria-disabled="true">
                            <i class="bi bi-chevron-left me-1" aria-hidden="true"></i>Newer
                        </span>
                    @endif
                    @if($nextMessage)
                        <a href="{{ route('admin.contacts.show', $nextMessage->id) }}" class="btn btn-outline-secondary btn-sm rounded-end-pill px-3" title="Older inquiry: {{ $nextMessage->name }}">
                            Older<i class="bi bi-chevron-right ms-1" aria-hidden="true"></i>
                        </a>
                    @else
                        <span class="btn btn-outline-secondary btn-sm rounded-end-pill px-3 disabled" aria-disabled="true">
                            Older<i class="bi bi-chevron-right ms-1" aria-hidden="true"></i>
                        </span>
                    @endif
                </div>
                <a href="{{ route('admin.contacts.index') }}" class="btn btn-primary btn-sm rounded-pill px-3.5 py-2 fw-bold shadow-sm">
                    <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>Back to Messages
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
@php
    $senderName = trim((string) ($message->name ?: 'Visitor'));
    $nameParts = preg_split('/\s+/', $senderName, -1, PREG_SPLIT_NO_EMPTY);
    $senderInitials = count($nameParts) >= 2
        ? strtoupper(substr($nameParts[0], 0, 1) . substr($nameParts[1], 0, 1))
        : strtoupper(substr($senderName, 0, 2));

    $statusBadge = match ($message->status) {
        'unread' => ['class' => 'bg-primary-subtle text-primary', 'icon' => 'bi-envelope-fill', 'label' => 'Unread'],
        'replied' => ['class' => 'bg-success-subtle text-success', 'icon' => 'bi-check2-all', 'label' => 'Replied'],
        default => ['class' => 'bg-secondary-subtle text-main', 'icon' => 'bi-envelope-open', 'label' => 'Read'],
    };

    $replySubject = 'Re: ' . ($message->subject ?: 'Your Inquiry');
    $quotedBody = "\n\n---\nOn " . ($message->created_at?->format('M d, Y h:i A') ?? '') . ", {$senderName} <{$message->email}> wrote:\n" . trim((string) $message->message);
    $dateFormat = config('app.cms_date_format', 'M d, Y') . ' • ' . config('app.cms_time_format', 'h:i A');
@endphp

<div class="row g-4 align-items-start pb-4">
    <!-- Left Column: Inquiry Reader Card -->
    <div class="col-12 col-lg-8">
        <article class="card-box rounded-4 border-0 shadow-sm p-4">
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 pb-3 mb-4 border-bottom border-secondary border-opacity-15">
                <div class="d-flex flex-wrap align-items-center gap-2 min-width-0">
                    <span class="badge rounded-pill px-3 py-1.5 fw-semibold {{ $statusBadge['class'] }}" id="contactStatusBadge">
                        <i class="bi {{ $statusBadge['icon'] }} me-1" aria-hidden="true"></i>{{ $statusBadge['label'] }}
                    </span>
                    <h2 class="h4 fw-black text-main mb-0">{{ $message->subject ?: '(No Subject)' }}</h2>
                </div>

                <div class="d-flex flex-wrap align-items-center gap-2">
                    <form action="{{ route('admin.contacts.toggle_status', $message->id) }}" method="POST" class="d-inline">
                        @csrf
                        <input type="hidden" name="status" value="{{ $message->status === 'unread' ? 'read' : 'unread' }}">
                        <button type="submit" class="btn btn-outline-secondary btn-sm rounded-pill px-3 fw-semibold">
                            <i class="bi {{ $message->status === 'unread' ? 'bi-envelope-open' : 'bi-envelope' }} me-1" aria-hidden="true"></i>
                            {{ $message->status === 'unread' ? 'Mark Read' : 'Mark Unread' }}
                        </button>
                    </form>
                    @if($message->status !== 'replied')
                        <form action="{{ route('admin.contacts.toggle_status', $message->id) }}" method="POST" class="d-inline">
                            @csrf
                            <input type="hidden" name="status" value="replied">
                            <button type="submit" class="btn btn-outline-success btn-sm rounded-pill px-3 fw-semibold">
                                <i class="bi bi-check2-circle me-1" aria-hidden="true"></i>Mark Replied
                            </button>
                        </form>
                    @endif
                </div>
            </div>

            <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 pb-4 mb-4 border-bottom border-secondary border-opacity-15">
                <div class="d-flex align-items-center gap-3 min-width-0">
                    <div class="contact-avatar-badge" aria-hidden="true">{{ $senderInitials }}</div>
                    <div class="min-width-0">
                        <div class="fw-bold text-main fs-6">{{ $senderName }}</div>
                        <div class="d-flex flex-wrap align-items-center gap-2 small text-muted">
                            <a href="mailto:{{ $message->email }}" class="text-primary text-decoration-none fw-medium">{{ $message->email }}</a>
                            <button type="button"
                                    id="copySenderEmailBtn"
                                    data-email="{{ $message->email }}"
                                    class="btn btn-link btn-sm p-0 text-muted text-decoration-none"
                                    title="Copy email address"
                                    aria-label="Copy sender email address">
                                <i class="bi bi-clipboard" aria-hidden="true"></i>
                            </button>
                        </div>
                    </div>
                </div>
                <div class="text-md-end">
                    <span class="badge bg-secondary-subtle text-main rounded-pill px-3 py-1.5 fw-semibold">
                        <i class="bi bi-clock me-1" aria-hidden="true"></i>{{ $message->created_at?->format($dateFormat) }}
                    </span>
                    <div class="extra-small text-muted mt-1">{{ $message->created_at?->diffForHumans() }}</div>
                </div>
            </div>

            <div class="contact-message-body mb-4" id="contactMessageBody">{{ trim((string) $message->message) }}</div>

            <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 pt-2">
                <div class="d-flex flex-wrap align-items-center gap-2">
                    <a href="{{ route('admin.mail.compose', ['to' => $message->email, 'subject' => $replySubject, 'body' => $quotedBody]) }}"
                       class="btn btn-primary rounded-pill px-4 py-2 fw-bold shadow-sm">
                        <i class="bi bi-send me-1" aria-hidden="true"></i>Reply in Mail Studio
                    </a>
                    <a href="mailto:{{ $message->email }}?subject={{ rawurlencode($replySubject) }}"
                       class="btn btn-outline-primary rounded-pill px-3.5 py-2 fw-semibold">
                        <i class="bi bi-reply me-1" aria-hidden="true"></i>Mail App
                    </a>
                </div>

                <form action="{{ route('admin.contacts.destroy', $message->id) }}" method="POST" data-confirm="Are you sure you want to delete this message?">
                    @csrf
                    @method('DELETE')
                    <button type="submit" class="btn btn-outline-danger rounded-pill px-3.5 py-2 fw-semibold">
                        <i class="bi bi-trash me-1" aria-hidden="true"></i>Delete Message
                    </button>
                </form>
            </div>
        </article>
    </div>

    <!-- Right Column: Metadata & Inbox Summary Sidebar -->
    <div class="col-12 col-lg-4">
        <div class="card-box rounded-4 border-0 shadow-sm p-4 mb-4">
            <div class="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-secondary border-opacity-15">
                <i class="bi bi-shield-check text-primary" aria-hidden="true"></i>
                <h3 class="h6 fw-bold text-main mb-0">Sender &amp; Telemetry</h3>
            </div>

            <div class="contact-meta-row">
                <span class="text-muted">Inquiry ID</span>
                <span class="fw-semibold text-main font-monospace">#{{ $message->id }}</span>
            </div>
            <div class="contact-meta-row">
                <span class="text-muted">Status</span>
                <span class="badge rounded-pill {{ $statusBadge['class'] }}">{{ $statusBadge['label'] }}</span>
            </div>
            <div class="contact-meta-row">
                <span class="text-muted">Sender</span>
                <span class="fw-semibold text-main text-truncate" style="max-width: 190px;">{{ $senderName }}</span>
            </div>
            <div class="contact-meta-row">
                <span class="text-muted">Email</span>
                <span class="text-main text-truncate" style="max-width: 190px;">{{ $message->email }}</span>
            </div>
            <div class="contact-meta-row">
                <span class="text-muted">Received</span>
                <span class="text-main">{{ $message->created_at?->format('M d, Y H:i') }}</span>
            </div>
            <div class="contact-meta-row">
                <span class="text-muted">Source IP</span>
                <span class="badge bg-secondary-subtle text-main font-monospace">{{ $message->ip_address ?: 'Unknown' }}</span>
            </div>
        </div>

        <div class="card-box rounded-4 border-0 shadow-sm p-4">
            <div class="d-flex align-items-center justify-content-between mb-2">
                <h3 class="h6 fw-bold text-main mb-0">Inbox Queue</h3>
                <span class="badge rounded-pill bg-primary-subtle text-primary">{{ $unreadCount }} unread</span>
            </div>
            <p class="small text-muted mb-3">
                Opening this inquiry automatically clears its unread alert from your workspace notification badge.
            </p>
            <a href="{{ route('admin.contacts.index') }}" class="btn btn-outline-secondary btn-sm w-100 rounded-pill py-2 fw-semibold">
                <i class="bi bi-inbox me-1" aria-hidden="true"></i>View All Contact Messages
            </a>
        </div>
    </div>
</div>
@endsection

@section('scripts')
<script>
    document.addEventListener('DOMContentLoaded', function () {
        window.dispatchEvent(new CustomEvent('cms:realtime-sync'));

        const copyBtn = document.getElementById('copySenderEmailBtn');
        if (copyBtn) {
            copyBtn.addEventListener('click', async function () {
                const email = this.getAttribute('data-email') || '';
                if (!email) return;
                try {
                    await navigator.clipboard.writeText(email);
                    if (typeof window.cmsToast === 'function') {
                        window.cmsToast('Email copied: ' + email, 'success', 2000);
                    }
                } catch (err) {}
            });
        }
    });
</script>
@endsection
