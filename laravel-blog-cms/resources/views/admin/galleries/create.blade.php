@extends('layouts.admin')

@section('title', 'Create New Gallery')

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
    <div>
        <h1 class="h3 fw-bold text-main mb-1">Create New Gallery</h1>
        <p class="text-muted small mb-0">Curate visual albums, upload &amp; crop artwork, and publish to the public gallery showcase.</p>
    </div>
    <a href="{{ route('admin.galleries.index') }}" class="btn btn-outline-secondary rounded-pill px-3">
        <i class="bi bi-arrow-left me-1"></i> Back to Galleries
    </a>
</div>

<form action="{{ route('admin.galleries.store') }}" method="POST" data-unsaved-guard="true">
    @csrf
    @include('admin.galleries._form')
</form>
@endsection
