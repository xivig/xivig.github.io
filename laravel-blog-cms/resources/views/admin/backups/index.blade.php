@extends('layouts.admin')

@section('title', 'Database Backups')

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><a href="{{ route('admin.system.index') }}">System Health</a></li>
                        <li class="breadcrumb-item active" aria-current="page">Database Backups</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">Database Backups &amp; Recovery</h1>
                    <span class="badge bg-success-subtle text-success rounded-pill px-2.5 py-1 extra-small fw-bold">
                        SQLite Engine
                    </span>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2 flex-wrap">
                <a href="{{ route('admin.settings.index') }}#datetime-config" class="btn btn-outline-primary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-clock me-1" aria-hidden="true"></i> Date &amp; Time Settings
                </a>
                <form action="{{ route('admin.backups.store') }}" method="POST" class="d-inline">
                    @csrf
                    <input type="hidden" name="format" value="sqlite">
                    <button type="submit" class="btn btn-primary shadow-sm rounded-pill px-4 py-2 fw-bold extra-small">
                        <i class="bi bi-cloud-arrow-down-fill me-1" aria-hidden="true"></i> Create SQLite Snapshot
                    </button>
                </form>
            </div>
        </div>
    </div>
@endsection

@section('content')
<div class="row g-4 mb-4">
    <div class="col-12 col-md-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="extra-small fw-bold text-uppercase text-muted">Active Database</span>
                <span class="badge bg-primary-subtle text-primary rounded-pill extra-small">{{ $dbPath }}</span>
            </div>
            <div class="h3 fw-black text-main mb-1">{{ $dbSizeHuman }}</div>
            <span class="extra-small text-muted">{{ $tablesCount }} SQLite tables active</span>
        </div>
    </div>

    <div class="col-12 col-md-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="extra-small fw-bold text-uppercase text-muted">Stored Backups</span>
                <i class="bi bi-archive text-primary" aria-hidden="true"></i>
            </div>
            <div class="h3 fw-black text-main mb-1">{{ $backups->count() }}</div>
            <span class="extra-small text-muted">Total archive size: {{ $totalBackupSize }}</span>
        </div>
    </div>

    <div class="col-12 col-md-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="extra-small fw-bold text-uppercase text-muted">CMS Content Rows</span>
                <i class="bi bi-database-check text-success" aria-hidden="true"></i>
            </div>
            <div class="h3 fw-black text-main mb-1">{{ number_format(array_sum($recordStats)) }}</div>
            <span class="extra-small text-muted">{{ $recordStats['Posts'] }} posts &bull; {{ $recordStats['Users'] }} users &bull; {{ $recordStats['Media'] }} media</span>
        </div>
    </div>

    <div class="col-12 col-md-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="extra-small fw-bold text-uppercase text-muted">Server Date &amp; Time</span>
                <span class="badge bg-info-subtle text-info rounded-pill extra-small">{{ $timezone }}</span>
            </div>
            <div class="h5 fw-black text-main mb-1" id="backupServerClock">{{ $serverDateTime }}</div>
            <span class="extra-small text-muted">Used for backup timestamps</span>
        </div>
    </div>
</div>

<div class="row g-4">
    <div class="col-12 col-lg-4">
        <div class="card card-box border-0 shadow-sm p-4 mb-4">
            <h5 class="fw-black text-main mb-1">Create Custom Backup</h5>
            <p class="text-muted extra-small mb-4">Generate an instant SQLite binary snapshot or a portable plain-text SQL dump inside protected storage.</p>

            <form action="{{ route('admin.backups.store') }}" method="POST">
                @csrf
                <div class="mb-3">
                    <label for="backupLabel" class="form-label extra-small fw-bold text-uppercase text-muted">Backup Label (Optional)</label>
                    <input id="backupLabel" type="text" name="label" class="form-control rounded-3" maxlength="40" placeholder="e.g. before-release-v2">
                    <div class="form-text extra-small">Letters, numbers, and hyphens only.</div>
                </div>

                <div class="mb-4">
                    <label for="backupFormat" class="form-label extra-small fw-bold text-uppercase text-muted">Backup Format</label>
                    <select id="backupFormat" name="format" class="form-select rounded-3">
                        <option value="sqlite">SQLite Snapshot (.sqlite) — Fastest atomic restore</option>
                        <option value="sql">Portable SQL Dump (.sql) — Human-readable schema &amp; inserts</option>
                    </select>
                </div>

                <button type="submit" class="btn btn-primary w-100 rounded-pill py-2 fw-bold extra-small shadow-sm">
                    <i class="bi bi-hdd-stack me-1" aria-hidden="true"></i> Generate Backup Now
                </button>
            </form>
        </div>

        <div class="card card-box border-0 shadow-sm p-4">
            <h6 class="fw-bold extra-small text-uppercase tracking-wider text-muted mb-3">Database Record Breakdown</h6>
            <div class="vstack gap-2 small">
                @foreach($recordStats as $label => $count)
                    <div class="d-flex justify-content-between align-items-center py-1 border-bottom border-secondary border-opacity-10">
                        <span class="text-muted">{{ $label }}</span>
                        <strong class="text-main">{{ number_format($count) }}</strong>
                    </div>
                @endforeach
            </div>
            <div class="mt-3 p-3 rounded-3 border border-warning border-opacity-25 bg-warning bg-opacity-10 extra-small text-main">
                <i class="bi bi-shield-lock-fill text-warning me-1" aria-hidden="true"></i>
                Restoring any backup automatically creates a <strong>pre-restore</strong> safety snapshot first so you never lose current state.
            </div>
        </div>
    </div>

    <div class="col-12 col-lg-8">
        <div class="card card-box border-0 shadow-sm overflow-hidden">
            <div class="card-header bg-transparent border-bottom border-secondary border-opacity-10 p-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <h5 class="fw-black text-main mb-0">Stored Backup Archives</h5>
                    <span class="text-muted extra-small">Saved in <code>storage/app/backups</code></span>
                </div>
                <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1.5 extra-small fw-bold">
                    {{ $backups->count() }} {{ Str::plural('archive', $backups->count()) }}
                </span>
            </div>

            <div class="table-responsive">
                <table class="table align-middle mb-0">
                    <thead class="table-light">
                        <tr class="extra-small text-uppercase text-muted">
                            <th class="ps-4 py-3">Backup File</th>
                            <th class="py-3">Format</th>
                            <th class="py-3">Size</th>
                            <th class="py-3">Created ({{ $timezone }})</th>
                            <th class="pe-4 py-3 text-end">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        @forelse($backups as $backup)
                            <tr>
                                <td class="ps-4 py-3">
                                    <div class="d-flex align-items-center gap-2">
                                        <i class="bi {{ $backup['extension'] === 'sqlite' ? 'bi-database-fill text-primary' : 'bi-filetype-sql text-info' }} fs-5" aria-hidden="true"></i>
                                        <div>
                                            <div class="fw-bold text-main small font-monospace">{{ $backup['filename'] }}</div>
                                            @if($backup['is_safety'])
                                                <span class="badge bg-warning-subtle text-warning extra-small">Auto Safety Snapshot</span>
                                            @endif
                                            @if(!empty($backup['verified_status']))
                                                <span class="badge {{ $backup['verified_status'] === 'valid' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger' }} extra-small">
                                                    {{ $backup['verified_status'] === 'valid' ? 'SHA-256 Verified' : 'Corrupted' }}
                                                </span>
                                            @endif
                                            @if(!empty($backup['offsite_synced_at']))
                                                <span class="badge bg-info-subtle text-info extra-small">Off-Site Synced</span>
                                            @endif
                                        </div>
                                    </div>
                                </td>
                                <td class="py-3">
                                    <span class="badge {{ $backup['extension'] === 'sqlite' ? 'bg-primary-subtle text-primary' : 'bg-info-subtle text-info' }} rounded-pill px-2.5 py-1 extra-small fw-bold">
                                        {{ $backup['format'] }}
                                    </span>
                                </td>
                                <td class="py-3 small fw-semibold text-main">{{ $backup['size_human'] }}</td>
                                <td class="py-3">
                                    <div class="small fw-semibold text-main">{{ $backup['created_formatted'] }}</div>
                                    <div class="extra-small text-muted">{{ $backup['created_diff'] }}</div>
                                </td>
                                <td class="pe-4 py-3 text-end">
                                    <div class="d-inline-flex align-items-center gap-1.5 flex-wrap justify-content-end">
                                        <form action="{{ route('admin.backups.verify', $backup['filename']) }}" method="POST" class="d-inline">
                                            @csrf
                                            <button type="submit" class="btn btn-sm btn-outline-success rounded-pill px-2.5 extra-small fw-semibold" title="Verify Integrity">
                                                <i class="bi bi-patch-check me-1" aria-hidden="true"></i>Verify
                                            </button>
                                        </form>
                                        <form action="{{ route('admin.backups.sync_offsite', $backup['filename']) }}" method="POST" class="d-inline">
                                            @csrf
                                            <button type="submit" class="btn btn-sm btn-outline-info rounded-pill px-2.5 extra-small fw-semibold" title="Sync to Off-Site Disk">
                                                <i class="bi bi-cloud-upload me-1" aria-hidden="true"></i>Sync
                                            </button>
                                        </form>
                                        <a href="{{ route('admin.backups.download', $backup['filename']) }}" class="btn btn-sm btn-outline-primary rounded-pill px-3 extra-small fw-semibold" title="Download backup">
                                            <i class="bi bi-download me-1" aria-hidden="true"></i>Download
                                        </a>
                                        <form action="{{ route('admin.backups.restore', $backup['filename']) }}" method="POST" class="d-inline" data-confirm="Restore database from {{ $backup['filename'] }}? A safety snapshot of the current database will be created automatically first.">
                                            @csrf
                                            <button type="submit" class="btn btn-sm btn-outline-warning rounded-pill px-3 extra-small fw-semibold" title="Restore database from this backup">
                                                <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i>Restore
                                            </button>
                                        </form>
                                        <form action="{{ route('admin.backups.destroy', $backup['filename']) }}" method="POST" class="d-inline" data-confirm="Delete backup {{ $backup['filename'] }} permanently?">
                                            @csrf
                                            @method('DELETE')
                                            <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm extra-small" title="Delete backup" aria-label="Delete {{ $backup['filename'] }}">
                                                <i class="bi bi-trash" aria-hidden="true"></i>
                                            </button>
                                        </form>
                                    </div>
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="5" class="text-center py-5 text-muted">
                                    <i class="bi bi-database-dash fs-1 d-block mb-2 text-primary opacity-50" aria-hidden="true"></i>
                                    <div class="fw-bold text-main mb-1">No database backups created yet</div>
                                    <p class="extra-small mb-3">Create your first SQLite snapshot or SQL dump using the button above.</p>
                                </td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</div>
@endsection
