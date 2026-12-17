@extends('layouts.admin')

@section('title', 'Audit Logs')

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><a href="{{ route('admin.system.index') }}">System Health</a></li>
                        <li class="breadcrumb-item active" aria-current="page">Audit Logs</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">Audit Logs &amp; Security Trail</h1>
                    <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 extra-small fw-bold">
                        {{ number_format($totalLogs) }} Events
                    </span>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2 flex-wrap">
                <a href="{{ route('admin.audit_logs.export', request()->query()) }}" class="btn btn-outline-primary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-filetype-csv me-1" aria-hidden="true"></i> Export CSV
                </a>
                <div class="dropdown">
                    <button type="button" class="btn btn-outline-danger rounded-pill px-3 py-2 fw-bold extra-small dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">
                        <i class="bi bi-trash3 me-1" aria-hidden="true"></i> Prune Logs
                    </button>
                    <div class="dropdown-menu dropdown-menu-end p-3 shadow rounded-4" style="min-width: 240px;">
                        <form action="{{ route('admin.audit_logs.clear') }}" method="POST" data-confirm="Prune selected audit logs? This cannot be undone.">
                            @csrf
                            @method('DELETE')
                            <label for="auditRetentionSelect" class="form-label extra-small fw-bold text-uppercase text-muted">Retention Window</label>
                            <select id="auditRetentionSelect" name="retention" class="form-select form-select-sm rounded-3 mb-2">
                                <option value="90">Older than 90 days</option>
                                <option value="30">Older than 30 days</option>
                                <option value="all">Clear all audit entries</option>
                            </select>
                            <button type="submit" class="btn btn-danger btn-sm w-100 rounded-pill fw-bold">Confirm Prune</button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    </div>
@endsection

@section('content')
@php
    $dateFormat = config('app.cms_date_format', 'M d, Y');
    $timeFormat = config('app.cms_time_format', 'h:i A');
    $timezone = config('app.timezone', 'UTC');
    $hasFilters = collect($filters)->filter()->isNotEmpty();
@endphp

<!-- Security Anomaly Alerts -->
@if(($securityEvents ?? collect())->isNotEmpty())
<div class="card card-box border-0 shadow-sm p-4 mb-4">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
            <h5 class="fw-black text-main mb-0">
                <i class="bi bi-shield-exclamation text-warning me-2" aria-hidden="true"></i>Security Anomaly &amp; Event Alerts
            </h5>
            <span class="extra-small text-muted">Unrecognized IP sign-ins, failed login spikes, MFA &amp; session events</span>
        </div>
        <span class="badge {{ ($openSecurityAlertsCount ?? 0) > 0 ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success' }} rounded-pill px-3 py-1.5 extra-small fw-bold">
            {{ $openSecurityAlertsCount ?? 0 }} Unresolved
        </span>
    </div>
    <div class="vstack gap-2">
        @foreach($securityEvents as $secEvent)
            <div class="p-3 rounded-3 border border-secondary border-opacity-15 d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div class="min-width-0">
                    <div class="d-flex align-items-center gap-2 flex-wrap">
                        <span class="badge {{ $secEvent->severity === 'critical' ? 'bg-danger-subtle text-danger' : ($secEvent->severity === 'warning' ? 'bg-warning-subtle text-warning' : 'bg-info-subtle text-info') }} rounded-pill px-2 py-0.5 extra-small text-uppercase">
                            {{ $secEvent->severity }}
                        </span>
                        <span class="fw-bold small text-main">{{ $secEvent->summary }}</span>
                    </div>
                    <div class="extra-small text-muted mt-1">
                        IP: {{ $secEvent->ip_address ?: 'N/A' }} &bull; {{ $secEvent->created_at?->diffForHumans() }}
                        @if($secEvent->resolved_at)
                            &bull; <span class="text-success fw-semibold">Resolved</span>
                        @endif
                    </div>
                </div>
                @if(!$secEvent->resolved_at && in_array($secEvent->severity, ['warning', 'critical'], true))
                    <form action="{{ route('admin.audit_logs.security.resolve', $secEvent->id) }}" method="POST">
                        @csrf
                        <button type="submit" class="btn btn-sm btn-outline-success rounded-pill px-3 fw-semibold">Mark Resolved</button>
                    </form>
                @endif
            </div>
        @endforeach
    </div>
</div>
@endif

<!-- Audit KPI Cards -->
<div class="row g-4 mb-4">
    <div class="col-12 col-sm-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="extra-small fw-bold text-uppercase text-muted">Total Logged Events</span>
                <i class="bi bi-journal-check text-primary" aria-hidden="true"></i>
            </div>
            <div class="h3 fw-black text-main mb-0">{{ number_format($totalLogs) }}</div>
            <span class="extra-small text-muted">Immutable CMS event history</span>
        </div>
    </div>

    <div class="col-12 col-sm-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="extra-small fw-bold text-uppercase text-muted">Events Today</span>
                <i class="bi bi-lightning-charge text-success" aria-hidden="true"></i>
            </div>
            <div class="h3 fw-black text-success mb-0">{{ number_format($todayLogs) }}</div>
            <span class="extra-small text-muted">Recorded since midnight</span>
        </div>
    </div>

    <div class="col-12 col-sm-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="extra-small fw-bold text-uppercase text-muted">Distinct Actors</span>
                <i class="bi bi-person-badge text-info" aria-hidden="true"></i>
            </div>
            <div class="h3 fw-black text-main mb-0">{{ $uniqueActors }}</div>
            <span class="extra-small text-muted">Authenticated users traced</span>
        </div>
    </div>

    <div class="col-12 col-sm-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="extra-small fw-bold text-uppercase text-muted">Active Channels</span>
                <span class="badge bg-info-subtle text-info rounded-pill extra-small">{{ $timezone }}</span>
            </div>
            <div class="h3 fw-black text-primary mb-0">{{ $logNames->count() }}</div>
            <span class="extra-small text-muted">Posts, Users, Security, Backups</span>
        </div>
    </div>
</div>

<!-- Filter & Audit Table Card -->
<div class="card card-box border-0 shadow-sm overflow-hidden">
    <div class="card-header bg-transparent border-bottom border-secondary border-opacity-10 p-4">
        <form action="{{ route('admin.audit_logs.index') }}" method="GET" class="row g-2 align-items-end">
            <div class="col-12 col-md-4 col-lg-3">
                <label for="auditSearch" class="form-label extra-small fw-bold text-uppercase text-muted mb-1">Search</label>
                <input id="auditSearch" type="search" name="search" value="{{ $filters['search'] }}" class="form-control form-control-sm rounded-3" placeholder="Description, model, event...">
            </div>
            <div class="col-6 col-md-4 col-lg-2">
                <label for="auditLogName" class="form-label extra-small fw-bold text-uppercase text-muted mb-1">Module</label>
                <select id="auditLogName" name="log_name" class="form-select form-select-sm rounded-3">
                    <option value="">All Modules</option>
                    @foreach($logNames as $name)
                        <option value="{{ $name }}" {{ $filters['log_name'] === $name ? 'selected' : '' }}>{{ ucfirst($name) }}</option>
                    @endforeach
                </select>
            </div>
            <div class="col-6 col-md-4 col-lg-2">
                <label for="auditEvent" class="form-label extra-small fw-bold text-uppercase text-muted mb-1">Event</label>
                <select id="auditEvent" name="event" class="form-select form-select-sm rounded-3">
                    <option value="">All Events</option>
                    @foreach($events as $evt)
                        <option value="{{ $evt }}" {{ $filters['event'] === $evt ? 'selected' : '' }}>{{ ucfirst(str_replace('_', ' ', $evt)) }}</option>
                    @endforeach
                </select>
            </div>
            <div class="col-6 col-md-4 col-lg-2">
                <label for="auditActor" class="form-label extra-small fw-bold text-uppercase text-muted mb-1">Actor</label>
                <select id="auditActor" name="causer_id" class="form-select form-select-sm rounded-3">
                    <option value="">All Users</option>
                    @foreach($actors as $actor)
                        <option value="{{ $actor->id }}" {{ (int) $filters['causer_id'] === $actor->id ? 'selected' : '' }}>{{ $actor->name }}</option>
                    @endforeach
                </select>
            </div>
            <div class="col-6 col-md-4 col-lg-2">
                <label for="auditDateFrom" class="form-label extra-small fw-bold text-uppercase text-muted mb-1">From Date</label>
                <input id="auditDateFrom" type="date" name="date_from" value="{{ $filters['date_from'] }}" class="form-control form-control-sm rounded-3">
            </div>
            <div class="col-12 col-md-4 col-lg-1 d-flex gap-1">
                <button type="submit" class="btn btn-primary btn-sm rounded-3 fw-bold flex-fill">Filter</button>
                @if($hasFilters)
                    <a href="{{ route('admin.audit_logs.index') }}" class="btn btn-outline-secondary btn-sm rounded-3 px-2" title="Reset filters" aria-label="Reset filters">
                        <i class="bi bi-x-lg" aria-hidden="true"></i>
                    </a>
                @endif
            </div>
        </form>
    </div>

    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
            <thead class="table-light text-muted extra-small text-uppercase">
                <tr>
                    <th scope="col" class="ps-4 py-3">Timestamp</th>
                    <th scope="col" class="py-3">Module</th>
                    <th scope="col" class="py-3">Event</th>
                    <th scope="col" class="py-3">Description &amp; Subject</th>
                    <th scope="col" class="py-3">Actor</th>
                    <th scope="col" class="pe-4 py-3 text-end">Details</th>
                </tr>
            </thead>
            <tbody class="small">
                @forelse($activities as $act)
                    @php
                        $evt = strtolower((string) ($act->event ?? 'logged'));
                        $evtBadge = match (true) {
                            str_contains($evt, 'delete') || str_contains($evt, 'revoke') || str_contains($evt, 'prune') => 'bg-danger-subtle text-danger',
                            str_contains($evt, 'create') || str_contains($evt, 'restore') => 'bg-success-subtle text-success',
                            str_contains($evt, 'update') || str_contains($evt, 'password') => 'bg-primary-subtle text-primary',
                            default => 'bg-info-subtle text-info',
                        };
                        $ts = $act->created_at ? $act->created_at->copy()->setTimezone($timezone) : null;
                        $hasProps = $act->properties && $act->properties->isNotEmpty();
                    @endphp
                    <tr>
                        <td class="ps-4 py-3 text-nowrap">
                            <div class="fw-semibold text-main">{{ $ts ? $ts->format($dateFormat . ' • ' . $timeFormat) : 'N/A' }}</div>
                            <span class="extra-small text-muted">{{ $ts ? $ts->diffForHumans() : '' }}</span>
                        </td>
                        <td class="py-3">
                            <span class="badge bg-secondary-subtle text-main rounded-pill px-2.5 py-1 extra-small fw-bold">
                                {{ strtoupper($act->log_name ?? 'default') }}
                            </span>
                        </td>
                        <td class="py-3">
                            <span class="badge {{ $evtBadge }} rounded-pill px-2.5 py-1 extra-small fw-bold">
                                {{ ucfirst(str_replace('_', ' ', $evt)) }}
                            </span>
                        </td>
                        <td class="py-3">
                            <div class="fw-bold text-main">{{ $act->description }}</div>
                            @if($act->subject_type)
                                <span class="extra-small text-muted font-monospace">
                                    {{ class_basename($act->subject_type) }} #{{ $act->subject_id }}
                                </span>
                            @endif
                        </td>
                        <td class="py-3">
                            @if($act->causer)
                                <div class="d-flex align-items-center gap-2">
                                    <span class="rounded-circle bg-primary-subtle text-primary fw-bold d-inline-flex align-items-center justify-content-center flex-shrink-0" style="width: 28px; height: 28px; font-size: 0.7rem;">
                                        {{ strtoupper(substr($act->causer->name ?? 'U', 0, 1)) }}
                                    </span>
                                    <div class="min-width-0">
                                        <div class="fw-semibold text-main text-truncate">{{ $act->causer->name }}</div>
                                        <div class="extra-small text-muted text-truncate">{{ $act->causer->email }}</div>
                                    </div>
                                </div>
                            @else
                                <span class="badge bg-light text-muted border extra-small">System / CLI</span>
                            @endif
                        </td>
                        <td class="pe-4 py-3 text-end">
                            <a href="{{ route('admin.audit_logs.show', $act->id) }}" class="btn-elite-edit" title="Inspect event details">
                                <i class="bi {{ $hasProps ? 'bi-file-diff' : 'bi-eye' }}" aria-hidden="true"></i>
                                <span>Inspect</span>
                            </a>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="6" class="text-center py-5 text-muted">
                            <i class="bi bi-journal-text fs-1 d-block mb-2 opacity-50" aria-hidden="true"></i>
                            <div class="fw-bold text-main mb-1">No audit entries matched</div>
                            <p class="extra-small mb-0">Changes to posts, categories, pages, comments, users, settings, security, and backups appear here automatically.</p>
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>

    @if($activities->hasPages())
        <div class="card-footer bg-transparent border-top border-secondary border-opacity-10 py-3 px-4">
            {{ $activities->links() }}
        </div>
    @endif
</div>
@endsection
