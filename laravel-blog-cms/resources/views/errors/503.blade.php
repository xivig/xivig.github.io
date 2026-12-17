@extends('layouts.auth')

@section('title', 'Scheduled Maintenance')
@section('heading', 'Scheduled Maintenance')
@section('subheading', $siteName ?? config('app.name', 'Enterprise CMS'))

@section('content')
<div class="text-center py-2">
    <div class="d-inline-flex align-items-center justify-content-center rounded-circle mb-3" style="width: 64px; height: 64px; background: rgba(245, 158, 11, 0.14); color: #d97706;">
        <i class="bi bi-tools fs-2" aria-hidden="true"></i>
    </div>

    <div class="p-3 rounded-4 mb-4 text-start" style="background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.25);">
        <div class="fw-bold small mb-1" style="color: #92400e;">
            <i class="bi bi-exclamation-triangle-fill me-1 text-warning" aria-hidden="true"></i>
            Public Access Temporarily Paused
        </div>
        <p class="small mb-0 text-muted">
            We are performing architectural refinement and system updates. Normal public access will resume shortly.
        </p>
    </div>

    @if(!empty($supportEmail))
        <p class="small text-muted mb-4">
            Need urgent assistance? Contact
            <a href="mailto:{{ $supportEmail }}" class="fw-semibold text-decoration-none">{{ $supportEmail }}</a>
        </p>
    @endif

    <div class="d-grid gap-2">
        <a href="{{ route('login') }}" class="btn btn-primary rounded-pill py-2.5 fw-bold shadow-sm">
            <i class="bi bi-shield-lock me-1" aria-hidden="true"></i> Administrator Sign In
        </a>
    </div>
</div>
@endsection
