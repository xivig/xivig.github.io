@extends('layouts.admin')

@section('title', 'Read Mail')

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><a href="{{ route('admin.mail.inbox') }}">Mail Inbox</a></li>
                        <li class="breadcrumb-item active" aria-current="page">Read Mail</li>
                    </ol>
                </nav>
                <h1 class="page-header__title mb-0">Read Mail</h1>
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
@php
    $folderMeta = $folders[$mail->folder] ?? $folders['inbox'];
@endphp
<div class="mail-module pb-4" id="laravelMailReaderRoot">
    <div class="row g-4 align-items-start">
        @include('admin.mail._sidebar', ['activeFolder' => $mail->folder, 'activeLabel' => ''])

        <div class="col-lg-9" id="mailReaderWorkspace">
            <article class="card-box mail-pane">
                <div class="mail-pane__header">
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">{{ $folderMeta['badge'] }}</span>
                        <h2 class="h5 mb-0 fw-bold text-main">{{ $mail->subject }}</h2>
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <form action="{{ route('admin.mail.star', $mail) }}" method="POST" class="d-inline">
                            @csrf
                            <button type="submit" class="btn btn-outline-secondary btn-sm rounded-pill px-3 {{ $mail->is_starred ? 'text-warning' : '' }}" aria-label="Toggle star">
                                <i class="bi {{ $mail->is_starred ? 'bi-star-fill' : 'bi-star' }} me-1" aria-hidden="true"></i>{{ $mail->is_starred ? 'Starred' : 'Star' }}
                            </button>
                        </form>
                        <form action="{{ route('admin.mail.read_toggle', $mail) }}" method="POST" class="d-inline">
                            @csrf
                            <button type="submit" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                                <i class="bi bi-envelope{{ $mail->is_unread ? '-open' : '' }} me-1" aria-hidden="true"></i>{{ $mail->is_unread ? 'Mark Read' : 'Mark Unread' }}
                            </button>
                        </form>
                        <a href="{{ route('admin.mail.inbox', ['folder' => $mail->folder]) }}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                            <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>Inbox
                        </a>
                    </div>
                </div>

                <div class="mail-pane__body">
                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 pb-3 mb-4 border-bottom">
                        <div class="d-flex align-items-center gap-3">
                            <div class="mail-avatar-badge">{{ $mail->initials }}</div>
                            <div>
                                <div class="fw-bold text-main">{{ $mail->sender_name }}</div>
                                <div class="fs-12 text-muted">
                                    From <strong class="text-main">{{ $mail->sender_email }}</strong>
                                    &rarr; To {{ $mail->recipient_email ?: 'Draft' }}
                                </div>
                            </div>
                        </div>
                        <span class="badge bg-secondary-subtle text-main rounded-pill px-3 py-1 fw-semibold">
                            {{ ($mail->sent_at ?? $mail->created_at)?->format(config('app.cms_date_format', 'M d, Y') . ' • ' . config('app.cms_time_format', 'h:i A')) }}
                        </span>
                    </div>

                    <div class="mail-pane__message-box mb-4" style="white-space: pre-wrap;">{{ $mail->body }}</div>

                    @if(!empty($mail->attachments_json))
                        <div>
                            <div class="mail-sidebar__heading mb-2">
                                <i class="bi bi-paperclip me-1" aria-hidden="true"></i>Attachments ({{ count($mail->attachments_json) }})
                            </div>
                            <div class="d-flex flex-wrap gap-2">
                                @foreach($mail->attachments_json as $idx => $att)
                                    <a href="{{ route('admin.mail.attachment', [$mail, $idx]) }}" class="mail-attachment-pill text-decoration-none">
                                        <i class="bi bi-file-earmark-text text-primary" aria-hidden="true"></i>
                                        <span>{{ $att['name'] ?? 'attachment' }}</span>
                                        <span class="text-muted">({{ $att['size_kb'] ?? 1 }} KB)</span>
                                    </a>
                                @endforeach
                            </div>
                        </div>
                    @endif
                </div>

                <div class="mail-pane__footer">
                    <form action="{{ route('admin.mail.bulk') }}" method="POST" class="d-inline">
                        @csrf
                        <input type="hidden" name="ids[]" value="{{ $mail->id }}">
                        <input type="hidden" name="target_folder" value="{{ $mail->folder === 'trash' ? 'delete_forever' : 'trash' }}">
                        <button type="submit" class="btn btn-outline-danger btn-sm rounded-pill px-3">
                            <i class="bi bi-trash3 me-1" aria-hidden="true"></i>{{ $mail->folder === 'trash' ? 'Delete Forever' : 'Move to Trash' }}
                        </button>
                    </form>
                    <div class="d-flex flex-wrap gap-2">
                        <a href="{{ route('admin.mail.compose', ['subject' => 'Fwd: ' . $mail->subject, 'body' => $mail->body]) }}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                            <i class="bi bi-forward me-1" aria-hidden="true"></i>Forward
                        </a>
                        <a href="{{ route('admin.mail.compose', ['to' => $mail->sender_email, 'subject' => 'Re: ' . $mail->subject]) }}" class="btn btn-primary btn-sm rounded-pill px-4">
                            <i class="bi bi-reply-fill me-1" aria-hidden="true"></i>Reply
                        </a>
                    </div>
                </div>
            </article>
        </div>
    </div>
</div>
@endsection
