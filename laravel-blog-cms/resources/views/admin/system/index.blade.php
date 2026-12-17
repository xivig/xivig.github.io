@extends('layouts.admin')

@section('title', 'System Health & Telemetry')

@section('styles')
<style>
    .sys-ring {
        --ring-pct: 50%;
        --ring-color: var(--xv-brand, #4059E8);
        width: 112px;
        height: 112px;
        border-radius: 50%;
        margin: 0.75rem auto;
        display: flex;
        align-items: center;
        justify-content: center;
        background: conic-gradient(var(--ring-color) var(--ring-pct), rgba(148, 163, 184, 0.16) 0);
        position: relative;
        transition: background 0.4s ease;
    }
    .sys-ring::before {
        content: "";
        position: absolute;
        inset: 11px;
        border-radius: 50%;
        background: var(--card-bg, #ffffff);
    }
    .sys-ring__value {
        position: relative;
        z-index: 1;
        font-weight: 800;
        font-size: 1.05rem;
        color: var(--text-main, #0f172a);
    }
    .sys-stack-icon {
        width: 38px;
        height: 38px;
        border-radius: 0.75rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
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
                        <li class="breadcrumb-item"><a href="{{ route('admin.settings.index') }}">Administration</a></li>
                        <li class="breadcrumb-item active" aria-current="page">System Health</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">System Health &amp; Telemetry</h1>
                    <span class="badge bg-success-subtle text-success rounded-pill px-2.5 py-1 extra-small fw-bold d-inline-flex align-items-center gap-1.5">
                        <span class="pulse-beacon-emerald" aria-hidden="true"></span>
                        <span>LIVE RUNTIME</span>
                    </span>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2 flex-wrap">
                <a href="{{ route('health.check') }}" target="_blank" class="btn btn-outline-success rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-heart-pulse me-1" aria-hidden="true"></i> /health JSON
                </a>
                <a href="{{ route('admin.webhooks.index') }}" class="btn btn-outline-primary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-broadcast me-1" aria-hidden="true"></i> Webhooks
                </a>
                <a href="{{ route('admin.backups.index') }}" class="btn btn-outline-secondary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-database-check me-1" aria-hidden="true"></i> DB Backups ({{ $system['backups_count'] }})
                </a>
                <form action="{{ route('admin.system.clear_cache') }}" method="POST" class="d-inline">
                    @csrf
                    <button type="submit" class="btn btn-primary shadow-sm rounded-pill px-4 py-2 fw-bold extra-small">
                        <i class="bi bi-arrow-clockwise me-1" aria-hidden="true"></i> Clear Caches
                    </button>
                </form>
            </div>
        </div>
    </div>
@endsection

@section('content')
<div class="cms-system-telemetry">
    <!-- Runtime Telemetry Banner -->
    <div class="card card-box p-3 mb-4 d-flex flex-wrap flex-row align-items-center justify-content-between gap-2" role="status">
        <div class="d-flex align-items-center gap-2.5 small flex-wrap">
            <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 fw-bold extra-small">LARAVEL {{ $system['laravel_version'] }}</span>
            <span class="text-muted">
                Environment: <strong class="text-main text-uppercase">{{ $system['environment'] }}</strong> &bull;
                PHP <strong class="text-main">{{ $system['php_version'] }}</strong> ({{ $system['php_sapi'] }}) &bull;
                SQLite <strong class="text-main">{{ $system['db_version'] }}</strong>
            </span>
        </div>
        <span class="extra-small text-muted font-monospace">{{ $system['timezone'] }} &bull; {{ $system['server_time'] }}</span>
    </div>

    <!-- Top 4 Elite Radial Gauge Cards -->
    <div class="row g-4 mb-4">
        <div class="col-12 col-sm-6 col-xl-3">
            <section class="card card-box p-4 text-center h-100" aria-label="Disk Utilization">
                <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 extra-small fw-bold">Disk Storage</span>
                    <i class="bi bi-hdd-network text-muted" aria-hidden="true"></i>
                </div>
                <div class="sys-ring" style="--ring-pct: {{ min(100, $system['disk_used_pct']) }}%; --ring-color: #4059E8;">
                    <span class="sys-ring__value">{{ $system['disk_used_pct'] }}%</span>
                </div>
                <h4 class="fw-black mb-1 text-main">{{ $system['disk_free'] }} Free</h4>
                <div class="extra-small text-muted">of {{ $system['disk_total'] }} total volume</div>
            </section>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
            <section class="card card-box p-4 text-center h-100" aria-label="PHP Memory Allocation">
                <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="badge bg-warning-subtle text-warning rounded-pill px-2.5 py-1 extra-small fw-bold">PHP Memory</span>
                    <i class="bi bi-memory text-muted" aria-hidden="true"></i>
                </div>
                <div class="sys-ring" style="--ring-pct: {{ min(100, $system['memory_pct']) }}%; --ring-color: #f59e0b;">
                    <span class="sys-ring__value">{{ $system['memory_used_mb'] }} MB</span>
                </div>
                <h4 class="fw-black mb-1 text-main">Peak {{ $system['memory_peak_mb'] }} MB</h4>
                <div class="extra-small text-muted">Limit: {{ $system['memory_limit'] }} &bull; Max Exec: {{ $system['max_execution_time'] }}</div>
            </section>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
            <section class="card card-box p-4 text-center h-100" aria-label="Database Storage">
                <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="badge bg-info-subtle text-info rounded-pill px-2.5 py-1 extra-small fw-bold">SQLite Engine</span>
                    <i class="bi bi-database-fill text-muted" aria-hidden="true"></i>
                </div>
                <div class="sys-ring" style="--ring-pct: 100%; --ring-color: #0ea5e9;">
                    <span class="sys-ring__value">{{ $system['tables_count'] }} Tbls</span>
                </div>
                <h4 class="fw-black mb-1 text-main">{{ $system['db_size'] }}</h4>
                <div class="extra-small text-muted font-monospace">{{ $system['db_path'] }}</div>
            </section>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
            <section class="card card-box p-4 text-center h-100" aria-label="System Readiness">
                <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="badge bg-success-subtle text-success rounded-pill px-2.5 py-1 extra-small fw-bold">Readiness Score</span>
                    <i class="bi bi-shield-check text-muted" aria-hidden="true"></i>
                </div>
                <div class="sys-ring" style="--ring-pct: {{ $system['readiness_pct'] }}%; --ring-color: #10b981;">
                    <span class="sys-ring__value">{{ $system['readiness_pct'] }}%</span>
                </div>
                <h4 class="fw-black mb-1 text-main">{{ $system['passed_checks'] }} / {{ $system['total_checks'] }} Passed</h4>
                <div class="extra-small text-muted">Extensions &amp; writable directories</div>
            </section>
        </div>
    </div>

    <!-- Main Split Diagnostics Grid -->
    <div class="row g-4 mb-4">
        <!-- Left Column: Runtime Stack & Directory / Extension Checks -->
        <div class="col-12 col-lg-5">
            <section class="card card-box p-4 mb-4" aria-label="Runtime & Drivers">
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <h5 class="fw-black text-main mb-0">Runtime &amp; Driver Stack</h5>
                    <span class="badge {{ $system['debug_mode'] ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success' }} rounded-pill px-2.5 py-1 extra-small fw-bold">
                        {{ $system['debug_mode'] ? 'Debug ON' : 'Production Mode' }}
                    </span>
                </div>

                <div class="vstack gap-2.5 small">
                    <div class="p-3 rounded-4 border bg-body-tertiary d-flex align-items-center justify-content-between gap-2">
                        <div class="d-flex align-items-center gap-3">
                            <span class="sys-stack-icon bg-primary bg-opacity-10 text-primary"><i class="bi bi-cpu"></i></span>
                            <div>
                                <div class="fw-bold text-main">Operating System</div>
                                <span class="extra-small text-muted">{{ $system['os_family'] }} Kernel</span>
                            </div>
                        </div>
                        <span class="fw-bold text-main extra-small">{{ $system['os'] }}</span>
                    </div>

                    <div class="p-3 rounded-4 border bg-body-tertiary d-flex align-items-center justify-content-between gap-2">
                        <div class="d-flex align-items-center gap-3">
                            <span class="sys-stack-icon bg-info bg-opacity-10 text-info"><i class="bi bi-clock-history"></i></span>
                            <div>
                                <div class="fw-bold text-main">Date &amp; Timezone</div>
                                <span class="extra-small text-muted">{{ $system['server_time'] }}</span>
                            </div>
                        </div>
                        <a href="{{ route('admin.settings.index') }}#datetime-config" class="badge bg-info-subtle text-info rounded-pill px-2.5 py-1 extra-small fw-bold text-decoration-none">
                            {{ $system['timezone'] }}
                        </a>
                    </div>

                    <div class="p-3 rounded-4 border bg-body-tertiary d-flex align-items-center justify-content-between gap-2">
                        <div class="d-flex align-items-center gap-3">
                            <span class="sys-stack-icon bg-success bg-opacity-10 text-success"><i class="bi bi-layers"></i></span>
                            <div>
                                <div class="fw-bold text-main">Cache &amp; Session Drivers</div>
                                <span class="extra-small text-muted">Queue: {{ $system['queue_driver'] }}</span>
                            </div>
                        </div>
                        <span class="extra-small fw-bold text-main text-uppercase">{{ $system['cache_driver'] }} / {{ $system['session_driver'] }}</span>
                    </div>

                    <div class="p-3 rounded-4 border bg-body-tertiary d-flex align-items-center justify-content-between gap-2">
                        <div class="d-flex align-items-center gap-3">
                            <span class="sys-stack-icon bg-warning bg-opacity-10 text-warning"><i class="bi bi-cloud-upload"></i></span>
                            <div>
                                <div class="fw-bold text-main">Upload &amp; POST Limits</div>
                                <span class="extra-small text-muted">Max file payload</span>
                            </div>
                        </div>
                        <span class="extra-small fw-bold text-main">{{ $system['upload_max_filesize'] }} / {{ $system['post_max_size'] }}</span>
                    </div>
                </div>
            </section>

            <section class="card card-box p-4" aria-label="Permissions & PHP Extensions">
                <h6 class="fw-black text-main mb-3">Directory &amp; PHP Extension Health</h6>

                <div class="vstack gap-2 mb-4 small">
                    @foreach($directoryChecks as $dir)
                        <div class="d-flex align-items-center justify-content-between py-1.5 border-bottom border-secondary border-opacity-10">
                            <code class="text-main">{{ $dir['label'] }}</code>
                            <span class="badge {{ $dir['writable'] ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger' }} rounded-pill px-2.5 py-0.5 extra-small fw-bold">
                                {{ $dir['writable'] ? 'Writable' : 'Read-Only' }}
                            </span>
                        </div>
                    @endforeach
                </div>

                <div class="d-flex flex-wrap gap-2">
                    @foreach($extensions as $ext)
                        <span class="badge {{ $ext['loaded'] ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger' }} rounded-pill px-2.5 py-1.5 extra-small fw-semibold">
                            <i class="bi {{ $ext['loaded'] ? 'bi-check-circle-fill' : 'bi-x-circle-fill' }} me-1" aria-hidden="true"></i>
                            {{ $ext['name'] }}
                        </span>
                    @endforeach
                </div>
            </section>
        </div>

        <!-- Right Column: Database Table Workloads & Activity Stream -->
        <div class="col-12 col-lg-7">
            <section class="card card-box p-4 mb-4" aria-label="Database Table Telemetry">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <div>
                        <h5 class="fw-black text-main mb-0">Database Entity Distribution</h5>
                        <span class="extra-small text-muted">Live SQLite row counts across core CMS tables</span>
                    </div>
                    <a href="{{ route('admin.backups.index') }}" class="btn btn-sm btn-outline-primary rounded-pill px-3 extra-small fw-bold">
                        Open Backups ({{ $system['backups_count'] }} • {{ $system['backups_size_kb'] }} KB)
                    </a>
                </div>

                <div class="table-responsive">
                    <table class="table table-hover align-middle extra-small mb-0">
                        <thead>
                            <tr class="text-muted border-bottom">
                                <th scope="col">ENTITY / MODULE</th>
                                <th scope="col">TABLE</th>
                                <th scope="col" style="width: 150px;">DENSITY</th>
                                <th scope="col" class="text-end">ROWS</th>
                                <th scope="col" class="text-end">STATUS</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach($tableMetrics as $row)
                                <tr>
                                    <td>
                                        <div class="d-flex align-items-center gap-2">
                                            <i class="bi {{ $row['icon'] }} text-primary" aria-hidden="true"></i>
                                            <div>
                                                <div class="fw-bold text-main">{{ $row['label'] }}</div>
                                                <span class="text-muted" style="font-size: 11px;">{{ $row['desc'] }}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td><code>{{ $row['table'] }}</code></td>
                                    <td>
                                        <div class="progress rounded-pill" style="height: 6px;">
                                            <div class="progress-bar bg-primary rounded-pill" style="width: {{ $row['pct'] }}%"></div>
                                        </div>
                                    </td>
                                    <td class="text-end fw-bold text-main">{{ number_format($row['count']) }}</td>
                                    <td class="text-end">
                                        <span class="badge {{ $row['exists'] ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger' }} rounded-pill px-2.5 py-0.5">
                                            {{ $row['exists'] ? 'Healthy' : 'Missing' }}
                                        </span>
                                    </td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>
            </section>

            <section class="card card-box p-4" aria-label="Post Scheduler and Cron Job">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                    <div>
                        <h6 class="fw-black text-main mb-1">Post Scheduler &amp; Cron Job</h6>
                        <span class="extra-small text-muted">Runs <code>posts:publish-scheduled</code> every minute via Laravel Scheduler and transparently on public reads</span>
                    </div>
                    <form action="{{ route('admin.system.run_scheduler') }}" method="POST">
                        @csrf
                        <button type="submit" class="btn btn-sm btn-primary rounded-pill px-3 extra-small fw-bold d-inline-flex align-items-center gap-2">
                            <i class="bi bi-play-circle" aria-hidden="true"></i>
                            <span>Run Scheduler Now</span>
                        </button>
                    </form>
                </div>

                <div class="row g-3 mb-3">
                    <div class="col-sm-4">
                        <div class="p-3 rounded-3 border h-100">
                            <span class="extra-small text-muted d-block">Queued Scheduled Posts</span>
                            <span class="fw-black fs-5 text-main">{{ number_format($system['scheduled_pending_count'] ?? 0) }}</span>
                        </div>
                    </div>
                    <div class="col-sm-4">
                        <div class="p-3 rounded-3 border h-100">
                            <span class="extra-small text-muted d-block">Due Now</span>
                            <span class="fw-black fs-5 {{ ($system['scheduled_due_count'] ?? 0) > 0 ? 'text-warning' : 'text-success' }}">
                                {{ number_format($system['scheduled_due_count'] ?? 0) }}
                            </span>
                        </div>
                    </div>
                    <div class="col-sm-4">
                        <div class="p-3 rounded-3 border h-100">
                            <span class="extra-small text-muted d-block">Last Scheduler Run</span>
                            <span class="fw-bold small text-main">
                                @if(!empty($system['scheduler_last_run_at']))
                                    {{ \Carbon\Carbon::parse($system['scheduler_last_run_at'])->setTimezone($system['timezone'])->format($dateFormat . ' • ' . $timeFormat) }}
                                @else
                                    Not recorded yet
                                @endif
                            </span>
                        </div>
                    </div>
                </div>

                <div class="p-3 rounded-3 border">
                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                        <span class="extra-small fw-bold text-main">Linux / Production Crontab Entry (1-minute interval)</span>
                        @if(!empty($system['next_scheduled_title']))
                            <span class="extra-small text-muted">
                                Next: <strong>{{ \Illuminate\Support\Str::limit($system['next_scheduled_title'], 40) }}</strong> ({{ $system['next_scheduled_at'] }})
                            </span>
                        @endif
                    </div>
                    <code class="d-block extra-small text-primary text-break">{{ $system['cron_command'] }}</code>
                </div>
            </section>

            <section class="card card-box p-4" aria-label="Production Readiness Checklist">
                @php
                    $prodReadyCount = collect($productionChecklist ?? [])->where('ok', true)->count();
                    $prodTotalCount = count($productionChecklist ?? []);
                @endphp
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <div>
                        <h6 class="fw-black text-main mb-0">Production Readiness Checklist</h6>
                        <span class="extra-small text-muted">Live environment, security, mail, queue, and cron verification</span>
                    </div>
                    <span class="badge {{ $prodReadyCount === $prodTotalCount ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning' }} rounded-pill px-3 py-1 extra-small fw-bold">
                        {{ $prodReadyCount }}/{{ $prodTotalCount }} Ready
                    </span>
                </div>
                <div class="row g-2">
                    @foreach(($productionChecklist ?? []) as $chk)
                        <div class="col-md-6">
                            <div class="p-3 rounded-3 border d-flex justify-content-between align-items-center gap-2 h-100">
                                <div class="min-width-0">
                                    <div class="fw-bold text-main extra-small text-truncate">{{ $chk['label'] }}</div>
                                    <div class="text-muted text-truncate" style="font-size: 11px;">
                                        Current: <code>{{ $chk['current'] }}</code> &bull; Target: {{ $chk['target'] }}
                                    </div>
                                </div>
                                <span class="badge {{ $chk['ok'] ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning' }} rounded-pill px-2.5 py-0.5 flex-shrink-0">
                                    {{ $chk['ok'] ? 'Ready' : 'Action' }}
                                </span>
                            </div>
                        </div>
                    @endforeach
                </div>
            </section>

            <section class="card card-box p-4" aria-label="Recent System Activity">
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <h6 class="fw-black text-main mb-0">Recent Audit Log Stream</h6>
                    <a href="{{ route('admin.audit_logs.index') }}" class="btn btn-sm btn-outline-primary rounded-pill px-3 extra-small fw-bold">
                        View All Audit Logs
                    </a>
                </div>
                <div class="vstack gap-2">
                    @forelse($recentActivities as $act)
                        @php
                            $moduleName = !empty($act->log_name) ? ucfirst((string) $act->log_name) : (class_basename($act->subject_type ?? '') ?: 'System');
                        @endphp
                        <div class="p-3 rounded-3 border d-flex justify-content-between align-items-center gap-3">
                            <div class="min-width-0">
                                <div class="fw-bold text-main small text-truncate">{{ $act->description ?? 'System Event' }}</div>
                                <span class="extra-small text-muted">
                                    Event: {{ ucfirst(str_replace('_', ' ', (string) ($act->event ?? 'updated'))) }} &bull; Module: {{ $moduleName }}
                                </span>
                            </div>
                            <div class="d-flex align-items-center gap-2 flex-shrink-0">
                                <span class="extra-small text-muted text-nowrap">
                                    {{ isset($act->created_at) ? \Carbon\Carbon::parse($act->created_at)->setTimezone($system['timezone'])->format($dateFormat . ' • ' . $timeFormat) : '' }}
                                </span>
                                <a href="{{ route('admin.audit_logs.show', $act->id) }}" class="btn-elite-icon" title="Inspect audit entry" aria-label="Inspect audit entry #{{ $act->id }}">
                                    <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
                                </a>
                            </div>
                        </div>
                    @empty
                        <div class="p-3 rounded-3 border text-center text-muted small">
                            No recent audit log entries recorded yet.
                        </div>
                    @endforelse
                </div>
            </section>
        </div>
    </div>
</div>
@endsection
