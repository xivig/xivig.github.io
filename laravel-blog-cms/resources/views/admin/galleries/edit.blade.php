@extends('layouts.admin')

@section('title', 'Edit Gallery: ' . $gallery->title)

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
    <div>
        <h1 class="h3 fw-bold text-main mb-1">Edit Gallery: {{ $gallery->title }}</h1>
        <p class="text-muted small mb-0">Manage assets, captions, display layout, and publishing settings.</p>
    </div>
    <div class="d-flex gap-2">
        <a href="{{ route('admin.galleries.show', $gallery->id) }}" class="btn btn-outline-primary rounded-pill px-3">
            <i class="bi bi-eye me-1"></i> Preview
        </a>
        @if($gallery->status === 'published')
            <a href="{{ route('frontend.galleries.show', $gallery->slug) }}" target="_blank" rel="noopener" class="btn btn-outline-secondary rounded-pill px-3">
                <i class="bi bi-box-arrow-up-right me-1"></i> View Live
            </a>
        @endif
        <a href="{{ route('admin.galleries.index') }}" class="btn btn-outline-secondary rounded-pill px-3">
            <i class="bi bi-arrow-left me-1"></i> Galleries
        </a>
    </div>
</div>

<form action="{{ route('admin.galleries.update', $gallery->id) }}" method="POST" data-unsaved-guard="true">
    @csrf
    @method('PUT')
    @include('admin.galleries._form', ['gallery' => $gallery])
</form>
@endsection
