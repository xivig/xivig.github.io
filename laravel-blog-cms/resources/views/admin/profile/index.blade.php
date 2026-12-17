@extends('layouts.admin')

@section('title', 'My Profile')

@section('styles')
<style>
    .cms-profile-tabs-wrap {
        overflow-x: auto;
        scrollbar-width: none;
        -ms-overflow-style: none;
    }
    .cms-profile-tabs-wrap::-webkit-scrollbar {
        display: none;
    }
    #cmsProfileTabList.custom-pills {
        display: inline-flex;
        flex-wrap: nowrap;
        align-items: center;
        gap: 0.25rem;
        padding: 0.35rem;
        border-radius: 999px;
        background: var(--bg-subtle, rgba(148, 163, 184, 0.09));
        border: 1px solid var(--card-border, rgba(148, 163, 184, 0.22));
        white-space: nowrap;
    }
    #cmsProfileTabList.custom-pills .nav-link {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        padding: 0.48rem 0.95rem;
        border-radius: 999px;
        font-size: 0.8rem;
        font-weight: 700;
        color: var(--text-muted, #475569);
        white-space: nowrap;
        border: 1px solid transparent;
        transition: all 0.2s ease;
    }
    #cmsProfileTabList.custom-pills .nav-link:hover:not(.active) {
        color: var(--xv-brand, #4059E8);
        background: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.08);
    }
    #cmsProfileTabList.custom-pills .nav-link.active {
        color: var(--xv-brand, #4059E8) !important;
        background: var(--card-bg, #ffffff) !important;
        border-color: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.16);
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
    }
    [data-bs-theme="dark"] #cmsProfileTabList.custom-pills .nav-link.active {
        color: #c7d2fe !important;
        background: rgba(30, 41, 59, 0.95) !important;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
    }
    .cms-profile-identity-card {
        padding: 0 !important;
        overflow: hidden;
        border: 1px solid var(--card-border, rgba(148, 163, 184, 0.18));
    }
    .cms-profile-cover {
        position: relative;
        height: 132px;
        background:
            radial-gradient(circle at 18% 25%, rgba(255, 255, 255, 0.24) 0%, transparent 45%),
            radial-gradient(circle at 86% 20%, rgba(32, 197, 215, 0.28) 0%, transparent 50%),
            linear-gradient(135deg, var(--xv-brand, #4059E8) 0%, #1e1b4b 100%);
        overflow: hidden;
    }
    .cms-profile-cover::after {
        content: '';
        position: absolute;
        inset: 0;
        background-image: radial-gradient(rgba(255, 255, 255, 0.16) 1px, transparent 1px);
        background-size: 16px 16px;
        opacity: 0.45;
        pointer-events: none;
    }
    .cms-profile-role-pill {
        position: relative;
        z-index: 2;
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        padding: 0.36rem 0.78rem;
        border-radius: 999px;
        font-size: 0.7rem;
        font-weight: 700;
        letter-spacing: 0.05em;
        color: #ffffff;
        background: rgba(15, 23, 42, 0.32);
        border: 1px solid rgba(255, 255, 255, 0.28);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.18);
    }
    .cms-profile-avatar-wrap {
        position: relative;
        z-index: 3;
        display: inline-flex;
        padding: 5px;
        margin-top: -58px;
        border-radius: 50%;
        background: var(--card-bg, #ffffff);
        box-shadow: 0 14px 28px -8px rgba(15, 23, 42, 0.22);
    }
    .cms-profile-avatar-img,
    .cms-profile-avatar-fallback {
        width: 108px;
        height: 108px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        object-fit: cover;
    }
    .cms-profile-avatar-fallback {
        font-size: 2rem;
        font-weight: 800;
        letter-spacing: 0.03em;
        color: #ffffff;
        background: linear-gradient(135deg, var(--xv-brand, #4059E8) 0%, #3146c7 100%);
        box-shadow: inset 0 2px 6px rgba(255, 255, 255, 0.25);
    }
    .cms-profile-camera-btn {
        position: absolute;
        bottom: 6px;
        right: 6px;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        padding: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: var(--xv-brand, #4059E8);
        color: #ffffff;
        border: 3px solid var(--card-bg, #ffffff);
        box-shadow: 0 6px 14px rgba(15, 23, 42, 0.2);
        cursor: pointer;
        transition: transform 0.16s ease, filter 0.16s ease;
    }
    .cms-profile-camera-btn:hover {
        color: #ffffff;
        transform: scale(1.08);
        filter: brightness(1.06);
    }
    .cms-profile-workspace-card {
        padding: 0 !important;
        border: 1px solid var(--card-border, rgba(148, 163, 184, 0.18));
        overflow: hidden;
    }
    .cms-profile-header-bar {
        background: linear-gradient(180deg, rgba(148, 163, 184, 0.05) 0%, transparent 100%);
        border-bottom: 1px solid var(--card-border, rgba(148, 163, 184, 0.16));
        padding: 1.15rem 1.75rem;
    }
    .cms-profile-form-surface {
        padding: 1.75rem 2rem 2rem;
    }
    .cms-profile-input {
        background-color: var(--bg-subtle, #f8fafc);
        border: 1px solid rgba(148, 163, 184, 0.28);
        padding: 0.65rem 1rem;
        font-size: 0.9rem;
        color: var(--text-main, #0f172a);
        transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
    }
    .cms-profile-input:focus {
        background-color: var(--card-bg, #ffffff);
        border-color: var(--xv-brand, #4059E8);
        box-shadow: 0 0 0 3px rgba(var(--xv-brand-rgb, 64, 89, 232), 0.14);
    }
    .cms-profile-input-addon {
        background-color: rgba(148, 163, 184, 0.1);
        border: 1px solid rgba(148, 163, 184, 0.28);
        color: var(--xv-brand, #4059E8);
        font-weight: 700;
        padding: 0 0.95rem;
    }
    .cms-profile-bento-stats {
        background: var(--bg-subtle, rgba(148, 163, 184, 0.06));
        border: 1px solid var(--card-border, rgba(148, 163, 184, 0.18));
        border-radius: 1rem;
    }
    .cms-profile-detail-icon {
        width: 36px;
        height: 36px;
        border-radius: 0.7rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        background: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.08);
        color: var(--xv-brand, #4059E8);
        border: 1px solid rgba(var(--xv-brand-rgb, 64, 89, 232), 0.16);
    }
    .cms-profile-preview-strip {
        background: var(--bg-subtle, rgba(148, 163, 184, 0.05));
        border: 1px dashed rgba(148, 163, 184, 0.3);
        border-radius: 1rem;
        padding: 1rem 1.25rem;
    }
    [data-bs-theme="dark"] .cms-profile-input {
        background-color: rgba(15, 23, 42, 0.55);
        border-color: rgba(148, 163, 184, 0.22);
        color: #f8fafc;
    }
    [data-bs-theme="dark"] .cms-profile-input-addon {
        background-color: rgba(148, 163, 184, 0.14);
        border-color: rgba(148, 163, 184, 0.22);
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
                        <li class="breadcrumb-item active" aria-current="page">My Profile</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">My Profile</h1>
                    <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 extra-small fw-bold">
                        {{ $user->roles->pluck('name')->first() ? ucfirst($user->roles->pluck('name')->first()) : 'Administrator' }}
                    </span>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2 flex-wrap">
                @if($publishedPostsCount > 0)
                    <a href="{{ route('frontend.blog.index', ['author' => $user->id]) }}" target="_blank" class="btn btn-outline-primary rounded-pill px-4 py-2 fw-bold extra-small">
                        <i class="bi bi-journal-richtext me-1" aria-hidden="true"></i> View Author Archive
                    </a>
                @endif
                <a href="{{ route('admin.posts.create') }}" class="btn btn-primary shadow-sm rounded-pill px-4 py-2 fw-bold extra-small">
                    <i class="bi bi-plus-lg me-1" aria-hidden="true"></i> Write New Post
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
@php
    $activeTab = request('tab', 'profile');
    if ($errors->hasAny(['current_password', 'password', 'password_confirmation'])) {
        $activeTab = 'security';
    } elseif ($errors->hasAny(['token_name', 'ability']) || session('plain_text_token')) {
        $activeTab = 'tokens';
    }

    $avatarUrl = $user->avatar
        ? preg_replace('#^https?://localhost(?::\d+)?(/(?:storage|media-storage)/)#i', '$1', $user->avatar)
        : null;
    if ($avatarUrl && !preg_match('#^(https?://|data:|/)#i', $avatarUrl)) {
        $avatarUrl = '/' . ltrim($avatarUrl, '/');
    }

    $initials = strtoupper(substr($user->name ?: 'A', 0, 2));
    $primaryRole = $user->roles->pluck('name')->first() ?: 'User';
@endphp

@if ($errors->any())
    <div class="alert alert-danger alert-dismissible fade show border-0 shadow-sm rounded-4 mb-4" role="alert">
        <div class="fw-bold mb-1"><i class="bi bi-exclamation-circle-fill me-2"></i>Please fix the following errors:</div>
        <ul class="mb-0 ps-3 small">
            @foreach ($errors->all() as $error)
                <li>{{ $error }}</li>
            @endforeach
        </ul>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
@endif

<div class="cms-profile-module">
    <div class="row g-4">
        <!-- Left Column: Account Summary & Avatar -->
        <div class="col-xl-4 col-lg-5">
            <div class="card card-box cms-profile-identity-card shadow-sm rounded-4 mb-4">
                <div class="cms-profile-cover d-flex align-items-start justify-content-between p-3">
                    <span class="cms-profile-role-pill">
                        <span class="pulse-beacon-emerald" aria-hidden="true"></span>
                        <span>Active Workspace</span>
                    </span>
                    <span class="cms-profile-role-pill">
                        <i class="bi bi-shield-check" aria-hidden="true"></i>
                        <span>{{ strtoupper($primaryRole) }}</span>
                    </span>
                </div>
                <div class="card-body text-center pt-0 position-relative px-4 pb-4">
                    <div class="cms-profile-avatar-wrap">
                        @if($avatarUrl)
                            <img src="{{ $avatarUrl }}" id="cmsAvatarPreview" class="cms-profile-avatar-img" width="108" height="108" alt="{{ $user->name }}">
                        @else
                            <div id="cmsAvatarPreviewFallback" class="cms-profile-avatar-fallback">
                                {{ $initials }}
                            </div>
                        @endif

                        <form action="{{ route('admin.profile.avatar') }}" method="POST" enctype="multipart/form-data" id="cmsAvatarForm">
                            @csrf
                            <label for="cmsAvatarInput" class="cms-profile-camera-btn" title="Upload Avatar" aria-label="Upload Avatar">
                                <i class="bi bi-camera" style="font-size: 0.8rem;" aria-hidden="true"></i>
                            </label>
                            <input type="file" id="cmsAvatarInput" name="avatar" class="d-none" accept="image/jpeg,image/png,image/webp,image/gif">
                        </form>
                    </div>

                    @if($avatarUrl)
                        <div class="mt-2">
                            <form action="{{ route('admin.profile.avatar.remove') }}" method="POST" class="d-inline">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="btn btn-link btn-sm text-danger text-decoration-none p-0 extra-small fw-semibold">
                                    <i class="bi bi-trash3 me-1"></i>Remove photo
                                </button>
                            </form>
                        </div>
                    @endif

                    <h4 class="fw-black text-main mt-3 mb-0">{{ $user->name }}</h4>
                    <div class="d-inline-flex align-items-center gap-1.5 text-muted extra-small mt-1 mb-3">
                        <span class="font-monospace fw-semibold">{{ '@' . $user->username }}</span>
                        @if($user->roles->count() > 1)
                            @foreach($user->roles->skip(1) as $extraRole)
                                <span>&bull;</span>
                                <span class="badge bg-primary-subtle text-primary rounded-pill px-2 py-0.5">{{ ucfirst($extraRole->name) }}</span>
                            @endforeach
                        @endif
                    </div>

                    <div class="row g-0 text-center py-3 px-2 mb-4 cms-profile-bento-stats">
                        <div class="col-4">
                            <h5 class="fw-black text-main mb-0">{{ $authoredPostsCount }}</h5>
                            <span class="text-muted extra-small">Posts</span>
                        </div>
                        <div class="col-4 border-start border-end border-secondary border-opacity-15">
                            <h5 class="fw-black text-primary mb-0">{{ $publishedPostsCount }}</h5>
                            <span class="text-muted extra-small">Published</span>
                        </div>
                        <div class="col-4">
                            <h5 class="fw-black text-success mb-0">{{ number_format($authoredViewsCount) }}</h5>
                            <span class="text-muted extra-small">Views</span>
                        </div>
                    </div>

                    <div class="text-start">
                        <h6 class="fw-bold extra-small text-uppercase tracking-wider text-muted mb-3">Account Details</h6>
                        <div class="d-flex align-items-center mb-2.5">
                            <div class="cms-profile-detail-icon me-3">
                                <i class="bi bi-envelope" aria-hidden="true"></i>
                            </div>
                            <div class="min-width-0">
                                <small class="text-muted d-block extra-small">Email Address</small>
                                <span class="fw-bold text-main small text-break">{{ $user->email }}</span>
                            </div>
                        </div>
                        <div class="d-flex align-items-center mb-2.5">
                            <div class="cms-profile-detail-icon me-3">
                                <i class="bi bi-globe" aria-hidden="true"></i>
                            </div>
                            <div class="min-width-0">
                                <small class="text-muted d-block extra-small">Website</small>
                                @if($user->website)
                                    <a href="{{ $user->website }}" target="_blank" rel="noopener noreferrer" class="fw-bold text-primary small text-decoration-none text-break">{{ $user->website }}</a>
                                @else
                                    <span class="fw-semibold text-muted small">Not configured</span>
                                @endif
                            </div>
                        </div>
                        <div class="d-flex align-items-center mb-2.5">
                            <div class="cms-profile-detail-icon me-3">
                                <i class="bi bi-clock-history" aria-hidden="true"></i>
                            </div>
                            <div>
                                <small class="text-muted d-block extra-small">Last Login</small>
                                <span class="fw-bold text-main small">{{ $user->last_login ? $user->last_login->diffForHumans() : 'Active now' }}</span>
                            </div>
                        </div>
                        <div class="d-flex align-items-center">
                            <div class="cms-profile-detail-icon me-3">
                                <i class="bi bi-calendar3" aria-hidden="true"></i>
                            </div>
                            <div>
                                <small class="text-muted d-block extra-small">Member Since</small>
                                <span class="fw-bold text-main small">{{ $user->created_at ? $user->created_at->format('M d, Y') : 'N/A' }}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Right Column: Interactive Profile Tabs -->
        <div class="col-xl-8 col-lg-7">
            <div class="card card-box cms-profile-workspace-card shadow-sm rounded-4">
                <div class="card-header cms-profile-header-bar d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div class="cms-profile-tabs-wrap">
                        <ul class="nav nav-pills custom-pills mb-0" id="cmsProfileTabList" role="tablist">
                            <li class="nav-item" role="presentation">
                                <button class="nav-link {{ $activeTab === 'profile' ? 'active' : '' }}" id="cms-profile-tab" data-bs-toggle="pill" data-bs-target="#cms-tab-profile" type="button" role="tab">
                                    <i class="bi bi-person" aria-hidden="true"></i>
                                    <span>Personal Info</span>
                                </button>
                            </li>
                            <li class="nav-item" role="presentation">
                                <button class="nav-link {{ $activeTab === 'security' ? 'active' : '' }}" id="cms-security-tab" data-bs-toggle="pill" data-bs-target="#cms-tab-security" type="button" role="tab">
                                    <i class="bi bi-shield-lock" aria-hidden="true"></i>
                                    <span>Security &amp; Sessions</span>
                                </button>
                            </li>
                            <li class="nav-item" role="presentation">
                                <button class="nav-link {{ $activeTab === 'activity' ? 'active' : '' }}" id="cms-activity-tab" data-bs-toggle="pill" data-bs-target="#cms-tab-activity" type="button" role="tab">
                                    <i class="bi bi-activity" aria-hidden="true"></i>
                                    <span>Articles &amp; Activity</span>
                                </button>
                            </li>
                            <li class="nav-item" role="presentation">
                                <button class="nav-link {{ $activeTab === 'tokens' ? 'active' : '' }}" id="cms-tokens-tab" data-bs-toggle="pill" data-bs-target="#cms-tab-tokens" type="button" role="tab">
                                    <i class="bi bi-key" aria-hidden="true"></i>
                                    <span>API Tokens</span>
                                </button>
                            </li>
                        </ul>
                    </div>
                </div>

                <div class="card-body cms-profile-form-surface">
                    <div class="tab-content" id="cmsProfileTabContent">
                        <!-- Tab 1: Personal Info -->
                        <div class="tab-pane fade {{ $activeTab === 'profile' ? 'show active' : '' }}" id="cms-tab-profile" role="tabpanel">
                            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 mb-4 border-bottom border-secondary border-opacity-10">
                                <div>
                                    <h5 class="fw-black text-main mb-1">Personal &amp; Author Profile</h5>
                                    <p class="text-muted extra-small mb-0">Manage how your identity, bio, and website appear across admin dashboards and public blog articles.</p>
                                </div>
                                <span class="badge bg-success-subtle text-success rounded-pill px-3 py-1.5 extra-small fw-bold">
                                    <i class="bi bi-patch-check-fill me-1" aria-hidden="true"></i>{{ ucfirst($user->status ?? 'active') }} Account
                                </span>
                            </div>

                            <form action="{{ route('admin.profile.update') }}" method="POST" id="cmsProfileUpdateForm">
                                @csrf
                                @method('PUT')
                                <div class="row g-3">
                                    <div class="col-md-6">
                                        <label class="form-label extra-small fw-bold text-uppercase text-muted ms-1" for="profileName">Full Name</label>
                                        <input id="profileName" type="text" name="name" class="form-control rounded-pill cms-profile-input" value="{{ old('name', $user->name) }}" required>
                                    </div>
                                    <div class="col-md-6">
                                        <label class="form-label extra-small fw-bold text-uppercase text-muted ms-1" for="profileUsername">Username</label>
                                        <div class="input-group">
                                            <span class="input-group-text cms-profile-input-addon border-end-0 rounded-start-pill">@</span>
                                            <input id="profileUsername" type="text" name="username" class="form-control cms-profile-input rounded-end-pill border-start-0" value="{{ old('username', $user->username) }}" required>
                                        </div>
                                    </div>
                                    <div class="col-md-6">
                                        <label class="form-label extra-small fw-bold text-uppercase text-muted ms-1" for="profileEmail">Email Address</label>
                                        <input id="profileEmail" type="email" name="email" class="form-control rounded-pill cms-profile-input" value="{{ old('email', $user->email) }}" required>
                                    </div>
                                    <div class="col-md-6">
                                        <label class="form-label extra-small fw-bold text-uppercase text-muted ms-1" for="profileWebsite">Public Website</label>
                                        <div class="input-group">
                                            <span class="input-group-text cms-profile-input-addon border-end-0 rounded-start-pill"><i class="bi bi-globe" aria-hidden="true"></i></span>
                                            <input id="profileWebsite" type="url" name="website" class="form-control cms-profile-input rounded-end-pill border-start-0" value="{{ old('website', $user->website) }}" placeholder="https://example.com">
                                        </div>
                                    </div>
                                    <div class="col-12">
                                        <label class="form-label extra-small fw-bold text-uppercase text-muted ms-1" for="profileBio">Author / Admin Bio</label>
                                        <textarea id="profileBio" name="bio" class="form-control rounded-4 cms-profile-input" rows="4" placeholder="Write a short bio shown alongside your published articles...">{{ old('bio', $user->bio) }}</textarea>
                                    </div>
                                    <div class="col-12 mt-3">
                                        <div class="cms-profile-preview-strip d-flex flex-wrap align-items-center justify-content-between gap-3">
                                            <div class="d-flex align-items-center gap-2.5 small text-muted">
                                                <i class="bi bi-person-badge text-primary fs-5" aria-hidden="true"></i>
                                                <span>Shown in article bylines alongside your name, bio, and role badges.</span>
                                            </div>
                                            <button type="submit" class="btn btn-primary rounded-pill px-4 py-2 fw-bold shadow-sm extra-small">
                                                <i class="bi bi-check2-circle me-1" aria-hidden="true"></i> Save Changes
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </form>
                        </div>

                        <!-- Tab 2: Security & Sessions -->
                        <div class="tab-pane fade {{ $activeTab === 'security' ? 'show active' : '' }}" id="cms-tab-security" role="tabpanel">
                            <h5 class="fw-black text-main mb-1">Security &amp; Session Management</h5>
                            <p class="text-muted extra-small mb-4">Update your account password and review active browser sessions stored for your user account.</p>

                            <h6 class="fw-bold text-main small mb-3">Change Account Password</h6>
                            <form action="{{ route('admin.profile.password') }}" method="POST" class="mb-5" id="cmsPasswordUpdateForm">
                                @csrf
                                @method('PUT')
                                <div class="row g-3">
                                    <div class="col-md-12">
                                        <label class="form-label extra-small fw-bold text-uppercase text-muted ms-1" for="currentPasswordInput">Current Password</label>
                                        <input id="currentPasswordInput" type="password" name="current_password" class="form-control rounded-pill cms-profile-input" placeholder="Enter current password" required autocomplete="current-password">
                                    </div>
                                    <div class="col-md-6">
                                        <label class="form-label extra-small fw-bold text-uppercase text-muted ms-1" for="newPasswordInput">New Password</label>
                                        <input id="newPasswordInput" type="password" name="password" class="form-control rounded-pill cms-profile-input" placeholder="Minimum 8 characters" required autocomplete="new-password">
                                    </div>
                                    <div class="col-md-6">
                                        <label class="form-label extra-small fw-bold text-uppercase text-muted ms-1" for="confirmPasswordInput">Confirm New Password</label>
                                        <input id="confirmPasswordInput" type="password" name="password_confirmation" class="form-control rounded-pill cms-profile-input" placeholder="Repeat new password" required autocomplete="new-password">
                                    </div>
                                    <div class="col-12">
                                        <button type="submit" class="btn btn-outline-primary rounded-pill px-4 py-2 fw-bold extra-small">
                                            <i class="bi bi-shield-lock me-1"></i> Update Password
                                        </button>
                                    </div>
                                </div>
                            </form>

                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                <div>
                                    <h6 class="fw-bold text-main small mb-0">Active Device Sessions</h6>
                                    <span class="text-muted extra-small">Database-tracked browser sessions for your account</span>
                                </div>
                                @if($sessions->where('is_current', false)->count() > 0)
                                    <form action="{{ route('admin.profile.sessions.revoke') }}" method="POST" data-confirm="Sign out of all other active browser sessions?">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="btn btn-outline-danger btn-sm rounded-pill px-3 extra-small fw-bold">
                                            Revoke Other Sessions
                                        </button>
                                    </form>
                                @endif
                            </div>

                            <div class="vstack gap-2">
                                @forelse($sessions as $session)
                                    <div class="p-3 rounded-3 border border-secondary border-opacity-15 d-flex align-items-center justify-content-between gap-3">
                                        <div class="d-flex align-items-center gap-3">
                                            <i class="bi {{ str_contains($session->device_label, 'iOS') || str_contains($session->device_label, 'Android') ? 'bi-phone' : 'bi-laptop' }} fs-4 {{ $session->is_current ? 'text-primary' : 'text-muted' }}"></i>
                                            <div>
                                                <div class="fw-bold text-main small">{{ $session->device_label }}</div>
                                                <span class="text-muted extra-small">
                                                    IP: {{ $session->ip_address ?: 'Unknown' }} &bull;
                                                    Last active {{ \Carbon\Carbon::createFromTimestamp($session->last_activity)->diffForHumans() }}
                                                </span>
                                            </div>
                                        </div>
                                        @if($session->is_current)
                                            <span class="badge bg-success-subtle text-success rounded-pill px-2.5 py-1 extra-small fw-bold">Current</span>
                                        @else
                                            <div class="d-flex align-items-center gap-2">
                                                <span class="badge bg-secondary-subtle text-muted rounded-pill px-2.5 py-1 extra-small fw-bold">Active</span>
                                                <form action="{{ route('admin.profile.sessions.revoke_one', $session->id) }}" method="POST" data-confirm="Terminate this device session?">
                                                    @csrf
                                                    @method('DELETE')
                                                    <button type="submit" class="btn btn-outline-danger btn-sm rounded-circle btn-icon-circle--sm" title="Revoke Session" aria-label="Revoke session">
                                                        <i class="bi bi-x-lg" aria-hidden="true"></i>
                                                    </button>
                                                </form>
                                            </div>
                                        @endif
                                    </div>
                                @empty
                                    <div class="p-3 rounded-3 border text-muted extra-small">
                                        Current request authenticated cleanly. Additional session metadata appears when database sessions are active.
                                    </div>
                                @endforelse
                            </div>

                            <hr class="border-secondary border-opacity-15 my-4">

                            {{-- Two-Factor Authentication (TOTP MFA) --}}
                            <div class="mb-4">
                                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                    <div>
                                        <h6 class="fw-bold text-main small mb-0">Two-Factor Authentication (Authenticator App)</h6>
                                        <span class="text-muted extra-small">Require a 6-digit TOTP code alongside your password when signing in.</span>
                                    </div>
                                    <span class="badge {{ $user->mfa_enabled ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-muted' }} rounded-pill px-2.5 py-1 extra-small fw-bold">
                                        {{ $user->mfa_enabled ? 'Enabled' : 'Not Configured' }}
                                    </span>
                                </div>

                                @if(session('mfa_recovery_codes'))
                                    <div class="alert alert-warning rounded-3 small mb-3">
                                        <div class="fw-bold mb-1"><i class="bi bi-key-fill me-1"></i>Save Your Single-Use Recovery Codes</div>
                                        <div class="d-flex flex-wrap gap-2 mt-2">
                                            @foreach(session('mfa_recovery_codes') as $rc)
                                                <code class="px-2 py-1 rounded bg-white text-dark border">{{ $rc }}</code>
                                            @endforeach
                                        </div>
                                    </div>
                                @endif

                                @if(!$user->mfa_enabled)
                                    <button type="button" id="mfaSetupTriggerBtn" class="btn btn-outline-primary btn-sm rounded-pill px-3 fw-bold">
                                        <i class="bi bi-shield-plus me-1"></i> Set Up Two-Factor Auth
                                    </button>
                                    <div id="mfaSetupPanel" class="mt-3 p-3 rounded-3 border border-secondary border-opacity-15 d-none">
                                        <div class="extra-small text-muted mb-1">Add this Base32 secret manually to Google Authenticator / 1Password / Authy:</div>
                                        <code id="mfaSecretCode" class="d-inline-block px-2 py-1 rounded bg-body-secondary mb-3 small"></code>
                                        <form action="{{ route('admin.profile.mfa.confirm') }}" method="POST" class="d-flex flex-wrap align-items-center gap-2">
                                            @csrf
                                            <input type="text" name="code" class="form-control form-control-sm rounded-pill px-3" style="max-width: 190px;" placeholder="Enter 6-digit code" required maxlength="12">
                                            <button type="submit" class="btn btn-primary btn-sm rounded-pill px-3 fw-bold">Confirm &amp; Enable MFA</button>
                                        </form>
                                    </div>
                                @else
                                    <form action="{{ route('admin.profile.mfa.disable') }}" method="POST" class="d-flex flex-wrap align-items-center gap-2" data-confirm="Disable two-factor authentication on your account?">
                                        @csrf
                                        @method('DELETE')
                                        <input type="password" name="current_password" class="form-control form-control-sm rounded-pill px-3" style="max-width: 220px;" placeholder="Confirm current password" required>
                                        <button type="submit" class="btn btn-outline-danger btn-sm rounded-pill px-3 fw-bold">Disable MFA</button>
                                    </form>
                                @endif
                            </div>

                            <hr class="border-secondary border-opacity-15 my-4">

                            {{-- Passkeys / WebAuthn --}}
                            <div>
                                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                    <div>
                                        <h6 class="fw-bold text-main small mb-0">Passkeys (WebAuthn / Hardware Keys)</h6>
                                        <span class="text-muted extra-small">Passwordless biometric or FIDO2 security keys bound to this domain.</span>
                                    </div>
                                    <button type="button" id="registerPasskeyBtn" class="btn btn-outline-primary btn-sm rounded-pill px-3 fw-bold">
                                        <i class="bi bi-fingerprint me-1"></i> Add Passkey
                                    </button>
                                </div>

                                <div class="vstack gap-2">
                                    @forelse($passkeys ?? collect() as $pk)
                                        <div class="p-3 rounded-3 border border-secondary border-opacity-15 d-flex align-items-center justify-content-between gap-2">
                                            <div>
                                                <div class="fw-bold text-main small"><i class="bi bi-key text-primary me-1"></i>{{ $pk->name }}</div>
                                                <span class="text-muted extra-small">Added {{ $pk->created_at->diffForHumans() }} &bull; Used {{ $pk->last_used_at ? $pk->last_used_at->diffForHumans() : 'Never' }}</span>
                                            </div>
                                            <form action="{{ route('admin.profile.passkeys.destroy', $pk->id) }}" method="POST" data-confirm="Remove passkey '{{ $pk->name }}'?">
                                                @csrf
                                                @method('DELETE')
                                                <button type="submit" class="btn btn-outline-danger btn-sm rounded-circle btn-icon-circle--sm" title="Remove Passkey" aria-label="Remove passkey">
                                                    <i class="bi bi-trash" aria-hidden="true"></i>
                                                </button>
                                            </form>
                                        </div>
                                    @empty
                                        <div class="p-3 rounded-3 border text-muted extra-small">No passkeys registered yet.</div>
                                    @endforelse
                                </div>
                            </div>
                        </div>

                        <script>
                            document.getElementById('mfaSetupTriggerBtn')?.addEventListener('click', async function () {
                                const res = await fetch(@json(route('admin.profile.mfa.setup')), {
                                    method: 'POST',
                                    headers: { 'Accept': 'application/json', 'X-CSRF-TOKEN': @json(csrf_token()) }
                                });
                                const data = await res.json();
                                if (data.secret) {
                                    document.getElementById('mfaSecretCode').textContent = data.secret;
                                    document.getElementById('mfaSetupPanel').classList.remove('d-none');
                                }
                            });

                            document.getElementById('registerPasskeyBtn')?.addEventListener('click', async function () {
                                if (!window.PublicKeyCredential) {
                                    alert('WebAuthn passkeys are not supported in this browser.');
                                    return;
                                }
                                const label = prompt('Enter a label for this passkey (e.g., MacBook Touch ID):', 'Device Passkey');
                                if (!label) return;
                                try {
                                    const res = await fetch(@json(route('admin.profile.passkeys.challenge')), {
                                        method: 'POST',
                                        headers: { 'Accept': 'application/json', 'X-CSRF-TOKEN': @json(csrf_token()) }
                                    });
                                    const opts = await res.json();
                                    const b2u = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
                                    const u2b = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
                                    const cred = await navigator.credentials.create({
                                        publicKey: {
                                            challenge: b2u(opts.challenge),
                                            rp: opts.rp,
                                            user: { id: b2u(opts.user.id), name: opts.user.name, displayName: opts.user.displayName },
                                            pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
                                            authenticatorSelection: { residentKey: 'preferred', userVerification: 'preferred' },
                                            timeout: 60000
                                        }
                                    });
                                    const saveRes = await fetch(@json(route('admin.profile.passkeys.store')), {
                                        method: 'POST',
                                        headers: {
                                            'Content-Type': 'application/json',
                                            'Accept': 'application/json',
                                            'X-CSRF-TOKEN': @json(csrf_token())
                                        },
                                        body: JSON.stringify({
                                            name: label,
                                            credential_id: u2b(cred.rawId),
                                            client_data_json: u2b(cred.response.clientDataJSON),
                                            transports: cred.response.getTransports ? cred.response.getTransports() : ['internal']
                                        })
                                    });
                                    if (saveRes.ok) window.location.reload();
                                    else alert('Unable to save passkey.');
                                } catch (e) {
                                    if (e && e.name !== 'AbortError') alert('Passkey registration cancelled or failed.');
                                }
                            });
                        </script>

                        <!-- Tab 3: Recent Articles & Activity -->
                        <div class="tab-pane fade {{ $activeTab === 'activity' ? 'show active' : '' }}" id="cms-tab-activity" role="tabpanel">
                            <div class="d-flex justify-content-between align-items-center mb-3">
                                <div>
                                    <h5 class="fw-black text-main mb-0">My Recent Articles</h5>
                                    <span class="text-muted extra-small">Latest posts authored under your account</span>
                                </div>
                                <a href="{{ route('admin.posts.index') }}" class="btn btn-outline-primary btn-sm rounded-pill px-3 extra-small fw-bold">Manage Posts</a>
                            </div>

                            <div class="vstack gap-2 mb-4">
                                @forelse($recentPosts as $post)
                                    <div class="p-3 rounded-3 border border-secondary border-opacity-15 d-flex flex-wrap align-items-center justify-content-between gap-2">
                                        <div class="min-width-0">
                                            <div class="fw-bold text-main small text-truncate">{{ $post->title }}</div>
                                            <span class="text-muted extra-small">
                                                {{ ucfirst($post->status) }} &bull; {{ number_format($post->views) }} views &bull; {{ $post->created_at->diffForHumans() }}
                                            </span>
                                        </div>
                                        <div class="d-flex align-items-center gap-2">
                                            @if($post->status === 'published')
                                                <a href="{{ route('frontend.posts.show', $post->slug) }}" target="_blank" class="btn btn-outline-secondary btn-sm rounded-pill px-3 extra-small">View</a>
                                            @endif
                                            <a href="{{ route('admin.posts.edit', $post->id) }}" class="btn-elite-edit">
                                                <i class="bi bi-pencil-square" aria-hidden="true"></i>
                                                <span>Edit</span>
                                            </a>
                                        </div>
                                    </div>
                                @empty
                                    <div class="p-4 rounded-3 border text-center text-muted small">
                                        You haven't authored any posts yet.
                                    </div>
                                @endforelse
                            </div>

                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <h6 class="fw-bold text-main small mb-0">Recent Account Activity Log</h6>
                                <a href="{{ route('admin.audit_logs.index', ['causer_id' => $user->id]) }}" class="extra-small fw-bold text-decoration-none">View full log trail <i class="bi bi-arrow-right ms-1"></i></a>
                            </div>
                            <div class="vstack gap-2">
                                @forelse($recentActivities as $act)
                                    @php
                                        $actModule = !empty($act->log_name) ? strtoupper((string) $act->log_name) : 'SYSTEM';
                                        $actEvent = ucfirst(str_replace('_', ' ', (string) ($act->event ?? 'updated')));
                                    @endphp
                                    <div class="p-3 rounded-3 border border-secondary border-opacity-15 d-flex justify-content-between align-items-center gap-3">
                                        <div class="min-width-0">
                                            <div class="fw-semibold text-main small text-truncate">{{ $act->description ?? 'Activity Event' }}</div>
                                            <span class="text-muted extra-small">{{ $actModule }} &bull; {{ $actEvent }}</span>
                                        </div>
                                        <div class="d-flex align-items-center gap-2 flex-shrink-0">
                                            <span class="text-muted extra-small text-nowrap">{{ isset($act->created_at) ? \Carbon\Carbon::parse($act->created_at)->diffForHumans() : '' }}</span>
                                            <a href="{{ route('admin.audit_logs.show', $act->id) }}" class="btn-elite-icon" title="Inspect audit event" aria-label="Inspect event #{{ $act->id }}">
                                                <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
                                            </a>
                                        </div>
                                    </div>
                                @empty
                                    <div class="p-3 rounded-3 border text-muted extra-small">No recent audit log entries recorded for your user yet.</div>
                                @endforelse
                            </div>
                        </div>

                        <!-- Tab 4: API Tokens (Laravel Sanctum) -->
                        <div class="tab-pane fade {{ $activeTab === 'tokens' ? 'show active' : '' }}" id="cms-tab-tokens" role="tabpanel">
                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                <div>
                                    <h5 class="fw-black text-main mb-0">Personal API Tokens</h5>
                                    <span class="text-muted extra-small">Sanctum access tokens for headless integrations and REST API requests</span>
                                </div>
                                <button type="button" class="btn btn-primary btn-sm rounded-pill px-3 extra-small fw-bold" data-bs-toggle="modal" data-bs-target="#cmsNewTokenModal">
                                    <i class="bi bi-plus-lg me-1"></i> Generate Token
                                </button>
                            </div>

                            @if(session('plain_text_token'))
                                <div class="alert alert-warning border-0 shadow-sm rounded-4 mb-4">
                                    <div class="fw-bold small mb-2"><i class="bi bi-key-fill me-1"></i> Save your new API token now — it won't be displayed again:</div>
                                    <div class="input-group input-group-sm">
                                        <input type="text" class="form-control font-monospace" id="generatedTokenValue" value="{{ session('plain_text_token') }}" readonly>
                                        <button type="button" class="btn btn-dark" id="copyGeneratedTokenBtn">
                                            <i class="bi bi-clipboard me-1"></i>Copy
                                        </button>
                                    </div>
                                </div>
                            @endif

                            <div class="vstack gap-3">
                                @forelse($tokens as $token)
                                    <div class="p-3 rounded-4 border d-flex flex-wrap align-items-center justify-content-between gap-2">
                                        <div>
                                            <div class="d-flex align-items-center gap-2 mb-1">
                                                <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-0.5 extra-small fw-bold">
                                                    {{ in_array('*', $token->abilities ?? []) ? 'Full Access' : 'Read-Only' }}
                                                </span>
                                                <span class="fw-bold text-main small">{{ $token->name }}</span>
                                            </div>
                                            <span class="text-muted extra-small">
                                                Created {{ $token->created_at?->diffForHumans() ?? 'recently' }} &bull;
                                                Last used: {{ $token->last_used_at ? $token->last_used_at->diffForHumans() : 'Never' }}
                                            </span>
                                        </div>
                                        <form action="{{ route('admin.profile.tokens.destroy', $token->id) }}" method="POST" data-confirm="Revoke this API token?">
                                            @csrf
                                            @method('DELETE')
                                            <button type="submit" class="btn btn-outline-danger btn-sm rounded-pill px-3 extra-small fw-bold">Revoke</button>
                                        </form>
                                    </div>
                                @empty
                                    <div class="p-4 rounded-4 border text-center text-muted small">
                                        No personal API tokens created yet. Click <strong>Generate Token</strong> above to issue one.
                                    </div>
                                @endforelse
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Generate Sanctum Token Modal -->
<div class="modal fade" id="cmsNewTokenModal" tabindex="-1" aria-labelledby="cmsNewTokenModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content card-box border-0 rounded-4 shadow-lg">
            <div class="modal-header border-bottom border-light border-opacity-10 p-4">
                <h5 class="modal-title fw-bold text-main" id="cmsNewTokenModalLabel">Generate Personal API Token</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-4">
                <form action="{{ route('admin.profile.tokens.store') }}" method="POST">
                    @csrf
                    <div class="mb-3">
                        <label class="form-label extra-small fw-bold text-uppercase text-muted" for="tokenNameInput">Token Name</label>
                        <input type="text" id="tokenNameInput" name="token_name" class="form-control rounded-3" required placeholder="e.g. headless-frontend-sync">
                    </div>
                    <div class="mb-3">
                        <label class="form-label extra-small fw-bold text-uppercase text-muted" for="tokenAbilitySelect">Permission Scope</label>
                        <select id="tokenAbilitySelect" name="ability" class="form-select rounded-3">
                            <option value="full">Full Access (*)</option>
                            <option value="read">Read-Only (read)</option>
                        </select>
                    </div>
                    <div class="d-flex gap-2 pt-2">
                        <button type="button" class="btn btn-outline-secondary rounded-pill px-4 w-100 extra-small fw-bold" data-bs-dismiss="modal">Cancel</button>
                        <button type="submit" class="btn btn-primary rounded-pill px-4 w-100 shadow-sm extra-small fw-bold">Create Token</button>
                    </div>
                </form>
            </div>
        </div>
    </div>
</div>
@endsection

@section('scripts')
<script>
    document.addEventListener('DOMContentLoaded', function () {
        var avatarInput = document.getElementById('cmsAvatarInput');
        var avatarForm = document.getElementById('cmsAvatarForm');
        if (avatarInput && avatarForm) {
            avatarInput.addEventListener('change', function () {
                if (!this.files || !this.files.length) return;
                var file = this.files[0];
                if (window.XivigImageCropper && window.XivigImageCropper.isRasterFile(file)) {
                    window.XivigImageCropper.open({
                        source: file,
                        fileName: file.name,
                        title: 'Crop Profile Avatar',
                        subtitle: 'Frame your profile picture in a 1:1 circle before uploading.',
                        aspectRatio: 1,
                        circleMask: true,
                        maxDimension: 800,
                        allowSkip: true,
                        confirmLabel: 'Crop & Upload Avatar',
                        onSkip: function () {
                            avatarForm.submit();
                        },
                        onConfirm: function (croppedFile) {
                            window.XivigImageCropper.setInputFile(avatarInput, croppedFile);
                            avatarForm.submit();
                        },
                    });
                } else {
                    avatarForm.submit();
                }
            });
        }

        var copyTokenBtn = document.getElementById('copyGeneratedTokenBtn');
        var tokenField = document.getElementById('generatedTokenValue');
        if (copyTokenBtn && tokenField) {
            copyTokenBtn.addEventListener('click', async function () {
                try {
                    await navigator.clipboard.writeText(tokenField.value);
                    copyTokenBtn.innerHTML = '<i class="bi bi-check2 me-1"></i>Copied';
                } catch (e) {}
            });
        }
    });
</script>
@endsection
