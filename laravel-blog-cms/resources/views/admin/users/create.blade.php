@extends('layouts.admin')

@section('title', 'Add New User')

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><a href="{{ route('admin.users.index') }}">Users &amp; Roles</a></li>
                        <li class="breadcrumb-item active" aria-current="page">Add User</li>
                    </ol>
                </nav>
                <h1 class="page-header__title mb-0">Create User Account</h1>
            </div>
            <div class="page-header__right">
                <a href="{{ route('admin.users.index') }}" class="btn btn-outline-secondary rounded-pill px-4 py-2 fw-bold extra-small">
                    <i class="bi bi-arrow-left me-1" aria-hidden="true"></i> Back to Users
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
<form action="{{ route('admin.users.store') }}" method="POST" enctype="multipart/form-data">
    @csrf
    @include('admin.users._form')
</form>
@endsection
