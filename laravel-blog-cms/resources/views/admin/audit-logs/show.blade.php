@extends('layouts.admin')

@section('title', 'Audit Event #' . $activity->id)

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><a href="{{ route('admin.audit_logs.index') }}">Audit Logs</a></li>
                        <li class="breadcrumb-item active" aria-current="page">Event #{{ $activity->id }}</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">Audit Event #{{ $activity->id }}</h1>
                    <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 extra-small fw-bold">
                        {{ strtoupper($activity->log_name ?? 'default') }}
                    </span>
                </div>
            </div>
            <div class="page-header__right">
                <a href="{{ route('admin.audit_logs.index') }}" class="btn btn-outline-secondary rounded-pill px-4 py-2 fw-bold extra-small">
                    <i class="bi bi-arrow-left me-1" aria-hidden="true"></i> Back to Audit Logs
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
@php
    $dateFormat = config('app.cms_date_format', 'M d, Y');
    $timeFormat = config('app.cms_time_format', 'h:i A');
    $timezone = config('app.timezone', 'UTC');
    $ts = $activity->created_at ? $activity->created_at->copy()->setTimezone($timezone) : null;
@endphp

<div class="row g-4">
    <div class="col-12 col-lg-4">
        <div class="card card-box border-0 shadow-sm p-4 mb-4">
            <h5 class="fw-black text-main mb-3">Event Metadata</h5>
            <div class="vstack gap-3 small">
                <div>
                    <span class="extra-small fw-bold text-uppercase text-muted d-block">Description</span>
                    <strong class="text-main">{{ $activity->description }}</strong>
                </div>
                <div>
                    <span class="extra-small fw-bold text-uppercase text-muted d-block">Event Action</span>
                    <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 extra-small fw-bold">
                        {{ ucfirst(str_replace('_', ' ', $activity->event ?? 'logged')) }}
                    </span>
                </div>
                <div>
                    <span class="extra-small fw-bold text-uppercase text-muted d-block">Timestamp ({{ $timezone }})</span>
                    <span class="text-main fw-semibold">{{ $ts ? $ts->format($dateFormat . ' • ' . $timeFormat) : 'N/A' }}</span>
                    @if($ts)
                        <div class="extra-small text-muted">{{ $ts->diffForHumans() }}</div>
                    @endif
                </div>
                <div>
                    <span class="extra-small fw-bold text-uppercase text-muted d-block">Actor / Causer</span>
                    @if($activity->causer)
                        <div class="fw-bold text-main">{{ $activity->causer->name }}</div>
                        <div class="extra-small text-muted">{{ $activity->causer->email }} (ID #{{ $activity->causer_id }})</div>
                    @else
                        <span class="text-muted">System / Automated Task</span>
                    @endif
                </div>
                <div>
                    <span class="extra-small fw-bold text-uppercase text-muted d-block">Target Subject</span>
                    @if($activity->subject_type)
                        <code class="text-main">{{ class_basename($activity->subject_type) }} #{{ $activity->subject_id }}</code>
                    @else
                        <span class="text-muted">Action-level event</span>
                    @endif
                </div>
            </div>
        </div>
    </div>

    <div class="col-12 col-lg-8">
        <div class="card card-box border-0 shadow-sm overflow-hidden mb-4">
            <div class="card-header bg-transparent border-bottom border-secondary border-opacity-10 p-4">
                <h5 class="fw-black text-main mb-0">Attribute Changes (Old vs New)</h5>
                <span class="extra-small text-muted">Dirty field values captured at the moment of change</span>
            </div>

            @if($diffKeys->isNotEmpty())
                <div class="table-responsive">
                    <table class="table align-middle mb-0 small">
                        <thead class="table-light extra-small text-uppercase text-muted">
                            <tr>
                                <th class="ps-4 py-3">Field</th>
                                <th class="py-3">Previous Value</th>
                                <th class="pe-4 py-3">New Value</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach($diffKeys as $key)
                                @php
                                    $oldVal = $oldValues[$key] ?? null;
                                    $newVal = $newValues[$key] ?? null;
                                @endphp
                                <tr>
                                    <td class="ps-4 py-3 fw-bold font-monospace text-main">{{ $key }}</td>
                                    <td class="py-3 text-danger">
                                        @if($oldVal === null)
                                            <span class="text-muted">—</span>
                                        @else
                                            <code class="text-danger">{{ is_scalar($oldVal) ? (string) $oldVal : json_encode($oldVal) }}</code>
                                        @endif
                                    </td>
                                    <td class="pe-4 py-3 text-success">
                                        @if($newVal === null)
                                            <span class="text-muted">—</span>
                                        @else
                                            <code class="text-success">{{ is_scalar($newVal) ? (string) $newVal : json_encode($newVal) }}</code>
                                        @endif
                                    </td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>
            @else
                <div class="p-4 text-muted small">
                    No model attribute diff attached to this event.
                </div>
            @endif
        </div>

        @if(!empty($extraProps))
            <div class="card card-box border-0 shadow-sm p-4">
                <h6 class="fw-black text-main mb-2">Additional Event Context</h6>
                <pre class="mb-0 p-3 rounded-3 bg-dark text-light extra-small overflow-auto">{{ json_encode($extraProps, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) }}</pre>
            </div>
        @endif
    </div>
</div>
@endsection
