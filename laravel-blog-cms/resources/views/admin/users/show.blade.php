@extends('layouts.admin')

@section('title', 'User Details: ' . $user->name)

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
                <h1 class="page-header__title mb-0">{{ $user->name }}</h1>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2 flex-wrap">
                <a href="{{ route('admin.users.index') }}" class="btn btn-outline-secondary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-arrow-left me-1" aria-hidden="true"></i> All Users
                </a>
                <a href="{{ route('admin.users.edit', $user) }}" class="btn btn-primary rounded-pill px-4 py-2 fw-bold extra-small shadow-sm">
                    <i class="bi bi-pencil me-1" aria-hidden="true"></i> Edit User
                </a>
                @if($user->id !== Auth::id())
                    <form action="{{ route('admin.users.destroy', $user) }}" method="POST" class="d-inline" data-confirm="Delete user {{ $user->name }} permanently?">
                        @csrf
                        @method('DELETE')
                        <button type="submit" class="btn btn-outline-danger rounded-pill px-3 py-2 fw-bold extra-small">
                            <i class="bi bi-trash me-1" aria-hidden="true"></i> Delete
                        </button>
                    </form>
                @endif
            </div>
        </div>
    </div>
@endsection

@section('content')
@php
    $dateFormat = config('app.cms_date_format', 'M d, Y');
    $timeFormat = config('app.cms_time_format', 'h:i A');
    $avatarUrl = $user->avatar
        ? preg_replace('#^https?://localhost(?::\d+)?(/(?:storage|media-storage)/)#i', '$1', $user->avatar)
        : null;
    if ($avatarUrl && !preg_match('#^(https?://|data:|/)#i', $avatarUrl)) {
        $avatarUrl = '/' . ltrim($avatarUrl, '/');
    }
    $initials = strtoupper(substr($user->name ?: 'U', 0, 2));
    $status = $user->status ?? 'active';
@endphp

<div class="row g-4">
    <div class="col-lg-4">
        <div class="card card-box border-0 shadow-sm overflow-hidden mb-4">
            <div style="height: 96px; background: linear-gradient(135deg, #4059E8 0%, #1e1b4b 100%);"></div>
            <div class="card-body text-center pt-0 px-4 pb-4">
                <div class="d-inline-block" style="margin-top: -48px;">
                    @if($avatarUrl)
                        <img src="{{ $avatarUrl }}" alt="{{ $user->name }}" class="rounded-circle border border-4 shadow object-fit-cover" width="96" height="96" style="border-color: var(--card-bg, #ffffff) !important;">
                    @else
                        <div class="rounded-circle border border-4 shadow bg-primary text-white d-flex align-items-center justify-content-center fw-black" style="width: 96px; height: 96px; font-size: 1.8rem; border-color: var(--card-bg, #ffffff) !important;">
                            {{ $initials }}
                        </div>
                    @endif
                </div>

                <h4 class="fw-black text-main mt-3 mb-1">{{ $user->name }}</h4>
                <p class="text-muted extra-small mb-3">{{ '@' . $user->username }}</p>

                <div class="d-flex justify-content-center flex-wrap gap-2 mb-4">
                    <span class="badge {{ $status === 'active' ? 'bg-success-subtle text-success' : ($status === 'suspended' ? 'bg-danger-subtle text-danger' : 'bg-warning-subtle text-warning') }} rounded-pill px-3 py-1 extra-small fw-bold">
                        {{ ucfirst($status) }}
                    </span>
                    @foreach($user->roles as $role)
                        <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1 extra-small fw-bold">{{ $role->name }}</span>
                    @endforeach
                </div>

                <div class="vstack gap-2 text-start small pt-3 border-top border-secondary border-opacity-10">
                    <div><strong class="text-muted extra-small d-block">EMAIL</strong><span class="text-main">{{ $user->email }}</span></div>
                    <div><strong class="text-muted extra-small d-block">WEBSITE</strong><span class="text-main">{{ $user->website ?: 'Not provided' }}</span></div>
                    <div><strong class="text-muted extra-small d-block">JOINED</strong><span class="text-main">{{ $user->created_at?->format($dateFormat . ' • ' . $timeFormat) ?? 'N/A' }}</span></div>
                    <div><strong class="text-muted extra-small d-block">LAST LOGIN</strong><span class="text-main">{{ $user->last_login?->diffForHumans() ?? 'Not recorded' }}</span></div>
                </div>
            </div>
        </div>
    </div>

    <div class="col-lg-8">
        <div class="card card-box border-0 shadow-sm p-4 mb-4">
            <h5 class="fw-black text-main mb-2">Biography &amp; Overview</h5>
            <p class="text-muted small mb-0">{{ $user->bio ?: 'No biography provided for this user.' }}</p>
        </div>

        <div class="card card-box border-0 shadow-sm p-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
                <div>
                    <h5 class="fw-black text-main mb-0">Authored Articles</h5>
                    <span class="extra-small text-muted">{{ $publishedPostsCount }} published of {{ $postsCount }} total posts</span>
                </div>
                @if($publishedPostsCount > 0)
                    <a href="{{ route('frontend.blog.index', ['author' => $user->id]) }}" target="_blank" class="btn btn-sm btn-outline-primary rounded-pill px-3 extra-small fw-semibold">
                        Public Archive
                    </a>
                @endif
            </div>

            <div class="vstack gap-2">
                @forelse($recentPosts as $post)
                    <div class="p-3 rounded-3 border d-flex justify-content-between align-items-center gap-2">
                        <div class="min-width-0">
                            <div class="fw-bold text-main small text-truncate">{{ $post->title }}</div>
                            <span class="extra-small text-muted">{{ ucfirst($post->status) }} &bull; {{ number_format($post->views) }} views</span>
                        </div>
                        <a href="{{ url('/admin/posts/' . $post->id . '/edit') }}" class="btn-elite-edit">
                            <i class="bi bi-pencil-square" aria-hidden="true"></i>
                            <span>Edit</span>
                        </a>
                    </div>
                @empty
                    <div class="p-3 rounded-3 border text-muted small text-center">No posts authored by this user yet.</div>
                @endforelse
            </div>
        </div>

        <div class="card card-box border-0 shadow-sm p-4 mt-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
                <div>
                    <h5 class="fw-black text-main mb-0">Audit Log Trail</h5>
                    <span class="extra-small text-muted">Actions performed by or targeting {{ $user->name }}</span>
                </div>
                <a href="{{ route('admin.audit_logs.index', ['causer_id' => $user->id]) }}" class="btn btn-sm btn-outline-primary rounded-pill px-3 extra-small fw-semibold">
                    Full Log Trail
                </a>
            </div>

            <div class="vstack gap-2">
                @forelse($userActivities as $act)
                    @php
                        $actTs = $act->created_at ? $act->created_at->copy()->setTimezone(config('app.timezone', 'UTC'))->format($dateFormat . ' • ' . $timeFormat) : '';
                    @endphp
                    <div class="p-3 rounded-3 border d-flex justify-content-between align-items-center gap-3">
                        <div class="min-width-0">
                            <div class="fw-bold text-main small text-truncate">{{ $act->description }}</div>
                            <span class="extra-small text-muted">
                                {{ strtoupper($act->log_name ?? 'default') }} &bull; {{ ucfirst(str_replace('_', ' ', (string) ($act->event ?? 'logged'))) }}
                            </span>
                        </div>
                        <div class="d-flex align-items-center gap-2 flex-shrink-0">
                            <span class="extra-small text-muted text-nowrap">{{ $actTs }}</span>
                            <a href="{{ route('admin.audit_logs.show', $act->id) }}" class="btn-elite-icon" title="Inspect audit event" aria-label="Inspect event #{{ $act->id }}">
                                <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
                            </a>
                        </div>
                    </div>
                @empty
                    <div class="p-3 rounded-3 border text-muted small text-center">No audit events recorded for this user yet.</div>
                @endforelse
            </div>
        </div>
    </div>
</div>
@endsection
