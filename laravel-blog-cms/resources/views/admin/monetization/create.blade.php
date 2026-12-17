@extends('layouts.admin')

@section('title', 'New Sponsored Campaign')

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><a href="{{ route('admin.monetization.index') }}">Monetization</a></li>
                        <li class="breadcrumb-item active" aria-current="page">New Campaign</li>
                    </ol>
                </nav>
                <h1 class="page-header__title mb-0">Create Sponsored Campaign</h1>
            </div>
            <div class="page-header__right">
                <a href="{{ route('admin.monetization.index') }}" class="btn btn-outline-secondary rounded-pill px-4 py-2 fw-bold extra-small">
                    <i class="bi bi-arrow-left me-1" aria-hidden="true"></i> Back to Campaigns
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
<form action="{{ route('admin.monetization.store') }}" method="POST">
    @csrf
    @include('admin.monetization._form')
</form>
@endsection

@section('scripts')
@include('admin.partials.media-picker')
<script>
    document.addEventListener('DOMContentLoaded', function () {
        const input = document.getElementById('featured_image');
        const placeholder = document.getElementById('artworkEmptyPlaceholder');
        const previewWrap = document.getElementById('featured_image_preview_wrap');
        if (!input || !placeholder || !previewWrap) return;

        const observer = new MutationObserver(function () {
            const hasImage = !previewWrap.classList.contains('d-none');
            placeholder.classList.toggle('d-none', hasImage);
        });
        observer.observe(previewWrap, { attributes: true, attributeFilter: ['class'] });
    });
</script>
@endsection
