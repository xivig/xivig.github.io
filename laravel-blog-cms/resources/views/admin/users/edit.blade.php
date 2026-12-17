@extends('layouts.admin')

@section('title', 'Edit User: ' . $user->name)

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><a href="{{ route('admin.users.index') }}">Users &amp; Roles</a></li>
                        <li class="breadcrumb-item active" aria-current="page">{{ $user->name }}</li>
                    </ol>
                </nav>
                <h1 class="page-header__title mb-0">Edit User: {{ $user->name }}</h1>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2">
                <a href="{{ route('admin.users.show', $user) }}" class="btn btn-outline-primary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-eye me-1" aria-hidden="true"></i> View User
                </a>
                <a href="{{ route('admin.users.index') }}" class="btn btn-outline-secondary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-arrow-left me-1" aria-hidden="true"></i> Back to Users
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
<form action="{{ route('admin.users.update', $user) }}" method="POST" enctype="multipart/form-data">
    @csrf
    @method('PUT')
    @include('admin.users._form')
</form>
@endsection
