@extends('layouts.admin')

@section('title', 'Compose Mail')

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><a href="{{ route('admin.mail.inbox') }}">Mail Inbox</a></li>
                        <li class="breadcrumb-item active" aria-current="page">Compose</li>
                    </ol>
                </nav>
                <h1 class="page-header__title mb-0">Compose</h1>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2.5 flex-wrap">
                <a href="{{ route('admin.mail.inbox') }}" class="btn btn-primary shadow-sm rounded-pill px-4 py-2 fw-bold text-decoration-none extra-small">
                    Back to Inbox
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
@if ($errors->any())
    <div class="alert alert-danger alert-dismissible fade show border-0 shadow-sm rounded-4 mb-4" role="alert">
        <div class="fw-bold mb-1"><i class="bi bi-exclamation-circle-fill me-2"></i>Please check your message:</div>
        <ul class="mb-0 ps-3 small">
            @foreach ($errors->all() as $error)
                <li>{{ $error }}</li>
            @endforeach
        </ul>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
@endif

<div class="mail-module pb-4">
    <div class="row g-4 align-items-start">
        @include('admin.mail._sidebar', ['activeFolder' => $draft ? 'drafts' : null, 'activeLabel' => ''])

        <div class="col-lg-9">
            <div class="card-box mail-pane">
                <div class="mail-pane__header">
                    <div class="d-flex align-items-center gap-2">
                        <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">
                            {{ $draft ? 'EDIT DRAFT' : 'NEW MESSAGE' }}
                        </span>
                        <h2 class="h5 mb-0 fw-bold text-main">New Message</h2>
                    </div>
                    <a href="{{ route('admin.mail.inbox') }}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                        <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>Back to Inbox
                    </a>
                </div>

                <form id="laravelComposeForm" action="{{ route('admin.mail.send') }}" method="POST" enctype="multipart/form-data">
                    @csrf
                    <input type="hidden" name="is_draft" id="composeIsDraftInput" value="0">
                    @if($draft)
                        <input type="hidden" name="draft_id" value="{{ $draft->id }}">
                    @endif

                    <div class="mail-pane__body">
                        <div class="row g-3 mb-3">
                            <div class="col-md-8">
                                <label for="composeToInput" class="form-label fs-12 fw-semibold">Recipient (To)</label>
                                <input
                                    type="email"
                                    id="composeToInput"
                                    name="recipient_email"
                                    list="workspaceContactsList"
                                    class="form-control"
                                    placeholder="teammate@cms.com"
                                    value="{{ old('recipient_email', $prefillTo) }}"
                                >
                                <datalist id="workspaceContactsList">
                                    @foreach($contacts as $contact)
                                        <option value="{{ $contact->email }}">{{ $contact->name }}</option>
                                    @endforeach
                                </datalist>
                            </div>
                            <div class="col-md-4">
                                <label for="composeLabelInput" class="form-label fs-12 fw-semibold">Label (Optional)</label>
                                <select id="composeLabelInput" name="label" class="form-select">
                                    <option value="">No Label</option>
                                    @foreach($labels as $labelName => $dot)
                                        <option value="{{ $labelName }}" {{ old('label', $prefillLabel) === $labelName ? 'selected' : '' }}>{{ $labelName }}</option>
                                    @endforeach
                                </select>
                            </div>
                        </div>

                        <div class="mb-3">
                            <label for="composeSubjectInput" class="form-label fs-12 fw-semibold">Subject</label>
                            <input
                                type="text"
                                id="composeSubjectInput"
                                name="subject"
                                class="form-control"
                                placeholder="Enter subject line..."
                                value="{{ old('subject', $prefillSubject) }}"
                            >
                        </div>

                        <div class="mb-0">
                            <label for="composeBodyInput" class="form-label fs-12 fw-semibold">Message Body</label>
                            <textarea
                                id="composeBodyInput"
                                name="body"
                                class="form-control"
                                rows="10"
                                placeholder="Write your message..."
                            >{{ old('body', $prefillBody) }}</textarea>
                        </div>
                    </div>

                    <div class="mail-pane__footer">
                        <div class="d-flex flex-wrap align-items-center gap-2">
                            <label for="composeAttachInput" class="btn btn-outline-secondary btn-sm rounded-pill px-3 mb-0 cursor-pointer">
                                <i class="bi bi-paperclip me-1" aria-hidden="true"></i>Attach Files
                                <input type="file" id="composeAttachInput" name="attachments[]" class="d-none" multiple>
                            </label>
                            <span id="composeAttachList" class="fs-12 text-muted"></span>
                        </div>
                        <div class="d-flex gap-2">
                            <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" id="composeSaveDraftBtn">
                                <i class="bi bi-file-earmark-check me-1" aria-hidden="true"></i>Save Draft
                            </button>
                            <button type="submit" class="btn btn-primary btn-sm rounded-pill px-4" id="composeSendBtn">
                                <i class="bi bi-send-fill me-1" aria-hidden="true"></i>Send Message
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    </div>
</div>
@endsection

@section('scripts')
<script>
    (function () {
        const attachInput = document.getElementById('composeAttachInput');
        const attachList = document.getElementById('composeAttachList');
        const draftBtn = document.getElementById('composeSaveDraftBtn');
        const isDraftInput = document.getElementById('composeIsDraftInput');
        const form = document.getElementById('laravelComposeForm');

        attachInput?.addEventListener('change', () => {
            const files = Array.from(attachInput.files || []);
            if (!attachList) return;
            attachList.innerHTML = '';
            files.forEach(file => {
                const span = document.createElement('span');
                span.className = 'badge bg-secondary-subtle text-main rounded-pill px-2 py-1 me-1';
                span.textContent = file.name + ' (' + Math.max(1, Math.round(file.size / 1024)) + ' KB)';
                attachList.appendChild(span);
            });
        });

        draftBtn?.addEventListener('click', () => {
            if (isDraftInput) isDraftInput.value = '1';
            form?.submit();
        });

        document.getElementById('composeSendBtn')?.addEventListener('click', () => {
            if (isDraftInput) isDraftInput.value = '0';
        });
    })();
</script>
@endsection
