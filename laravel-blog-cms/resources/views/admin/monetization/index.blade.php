@extends('layouts.admin')

@section('title', 'Monetization & Sponsored Content')

@section('styles')
<style>
    .sponsor-btn-dark {
        background-color: #0f172a;
        border-color: #0f172a;
        color: #ffffff;
        transition: transform 0.15s ease, opacity 0.15s ease;
    }
    .sponsor-btn-dark:hover {
        background-color: #1e293b;
        border-color: #1e293b;
        color: #ffffff;
        transform: translateY(-1px);
    }
    [data-bs-theme="dark"] .sponsor-btn-dark {
        background-color: rgba(255, 255, 255, 0.14);
        border-color: rgba(255, 255, 255, 0.22);
        color: #f8fafc;
    }
    .sponsor-empty-icon {
        font-size: 2.35rem;
        color: #cbd5e1;
    }
    [data-bs-theme="dark"] .sponsor-empty-icon {
        color: #475569;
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
                        <li class="breadcrumb-item active" aria-current="page">Monetization</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">Monetization &amp; Sponsored Content</h1>
                    <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 extra-small fw-bold">
                        {{ $activeCount }} Live
                    </span>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2 flex-wrap">
                <a href="{{ route('admin.monetization.report', ['export' => 'csv']) }}" class="btn btn-outline-primary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-download me-1" aria-hidden="true"></i> Export Report CSV
                </a>
                <a href="{{ route('admin.monetization.create') }}" class="btn sponsor-btn-dark rounded-pill px-4 py-2 fw-bold extra-small shadow-sm">
                    <i class="bi bi-plus-lg me-1" aria-hidden="true"></i> New Campaign
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
@php
    $hasFilters = $search !== '' || $adType !== '' || $statusFilter !== '';
@endphp

<!-- Placement Reporting Matrix -->
@if(!empty($placementReport))
<div class="card card-box border-0 shadow-sm p-4 mb-4">
    <div class="d-flex justify-content-between align-items-center mb-3">
        <h6 class="fw-black text-main mb-0"><i class="bi bi-layout-wtf text-primary me-2" aria-hidden="true"></i>Ad Placement Slot Performance</h6>
        <span class="extra-small text-muted">Active &amp; historical placements</span>
    </div>
    <div class="row g-3">
        @foreach($placementReport as $slot)
            <div class="col-6 col-xl-3">
                <div class="p-3 rounded-3 border border-secondary border-opacity-15 h-100">
                    <div class="fw-bold small text-main">{{ $slot['label'] }}</div>
                    <div class="extra-small text-muted mb-2"><code>{{ $slot['slot'] }}</code> &bull; {{ $slot['campaigns_count'] }} campaign(s)</div>
                    <div class="d-flex justify-content-between extra-small">
                        <span>{{ number_format($slot['impressions']) }} impr.</span>
                        <span>{{ number_format($slot['clicks']) }} clicks</span>
                        <span class="fw-bold text-success">{{ $slot['ctr'] }}% CTR</span>
                    </div>
                </div>
            </div>
        @endforeach
    </div>
</div>
@endif

<!-- Performance KPI Row -->
<div class="row g-4 mb-4">
    <div class="col-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="extra-small fw-bold text-uppercase text-muted">Active Campaigns</span>
                <i class="bi bi-megaphone text-primary" aria-hidden="true"></i>
            </div>
            <div class="h3 fw-black text-main mb-0">{{ number_format($activeCount) }}</div>
            <span class="extra-small text-muted">Currently serving live slots</span>
        </div>
    </div>

    <div class="col-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="extra-small fw-bold text-uppercase text-muted">Total Impressions</span>
                <i class="bi bi-eye text-info" aria-hidden="true"></i>
            </div>
            <div class="h3 fw-black text-main mb-0">{{ number_format($totalImpressions) }}</div>
            <span class="extra-small text-muted">Tracked ad views</span>
        </div>
    </div>

    <div class="col-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="extra-small fw-bold text-uppercase text-muted">Total Clicks</span>
                <i class="bi bi-cursor text-success" aria-hidden="true"></i>
            </div>
            <div class="h3 fw-black text-primary mb-0">{{ number_format($totalClicks) }}</div>
            <span class="extra-small text-muted">Outbound sponsor referrals</span>
        </div>
    </div>

    <div class="col-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="extra-small fw-bold text-uppercase text-muted">Average CTR</span>
                <i class="bi bi-graph-up-arrow text-warning" aria-hidden="true"></i>
            </div>
            <div class="h3 fw-black text-success mb-0">{{ number_format($avgCtr, 2) }}%</div>
            <span class="extra-small text-muted">Click-through performance</span>
        </div>
    </div>
</div>

<!-- Sponsored Content Card -->
<div class="card card-box border-0 shadow-sm overflow-hidden">
    <div class="card-header bg-transparent border-bottom border-secondary border-opacity-10 p-4">
        <div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div>
                <h5 class="fw-black text-main mb-1">Sponsored Content</h5>
                <p class="text-muted extra-small mb-0">Manage premium ad placements and performance tracking.</p>
            </div>
            <div class="d-flex flex-wrap align-items-center gap-2">
                @include('admin.partials.trash-toggle', [
                    'view' => $view ?? 'active',
                    'activeUrl' => route('admin.monetization.index'),
                    'trashUrl' => route('admin.monetization.index', ['view' => 'trash']),
                    'activeCount' => $allActiveCount ?? 0,
                    'trashCount' => $trashCount ?? 0,
                ])
                <form action="{{ route('admin.monetization.index') }}" method="GET" class="d-flex flex-wrap align-items-center gap-2">
                    @if(($view ?? 'active') === 'trash')
                        <input type="hidden" name="view" value="trash">
                    @endif
                    <input
                        type="search"
                        name="search"
                        value="{{ $search }}"
                        class="form-control form-control-sm rounded-pill px-3"
                        placeholder="Search campaigns..."
                        style="width: 170px;"
                    >
                    <select name="ad_type" class="form-select form-select-sm rounded-pill px-3" style="width: auto;">
                        <option value="">All Types</option>
                        @foreach($adTypes as $key => $label)
                            <option value="{{ $key }}" {{ $adType === $key ? 'selected' : '' }}>{{ $label }}</option>
                        @endforeach
                    </select>
                    <select name="status" class="form-select form-select-sm rounded-pill px-3" style="width: auto;">
                        <option value="">All Statuses</option>
                        <option value="active" {{ $statusFilter === 'active' ? 'selected' : '' }}>Active</option>
                        <option value="paused" {{ $statusFilter === 'paused' ? 'selected' : '' }}>Paused</option>
                    </select>
                    <button type="submit" class="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-semibold">Filter</button>
                    @if($hasFilters)
                        <a href="{{ route('admin.monetization.index') }}" class="btn btn-sm btn-outline-secondary rounded-circle btn-icon-circle--sm" title="Reset filters" aria-label="Reset filters">
                            <i class="bi bi-x-lg" aria-hidden="true"></i>
                        </a>
                    @endif
                </form>

                <a href="{{ route('admin.monetization.create') }}" class="btn sponsor-btn-dark rounded-pill px-3.5 py-2 extra-small fw-bold d-inline-flex align-items-center gap-1.5">
                    <i class="bi bi-plus-lg" aria-hidden="true"></i>
                    <span>New Campaign</span>
                </a>
            </div>
        </div>
    </div>

    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0" aria-label="Sponsored Content Campaigns">
            <thead class="border-bottom border-secondary border-opacity-10">
                <tr class="text-muted text-uppercase" style="font-size: 0.68rem; letter-spacing: 0.06em;">
                    <th scope="col" class="ps-4 py-3 fw-bold">Campaign</th>
                    <th scope="col" class="py-3 fw-bold">Type &amp; Placement</th>
                    <th scope="col" class="py-3 fw-bold">Performance</th>
                    <th scope="col" class="py-3 fw-bold">Status</th>
                    <th scope="col" class="pe-4 py-3 fw-bold text-end">Action</th>
                </tr>
            </thead>
            <tbody class="small">
                @forelse($campaigns as $campaign)
                    @php
                        $statusLabel = $campaign->status_label;
                        $statusBadge = match ($statusLabel) {
                            'Active' => 'bg-success-subtle text-success',
                            'Scheduled' => 'bg-info-subtle text-info',
                            'Expired' => 'bg-secondary-subtle text-secondary',
                            default => 'bg-warning-subtle text-warning',
                        };
                    @endphp
                    <tr>
                        <td class="ps-4 py-3">
                            <div class="d-flex align-items-center gap-3">
                                @if($campaign->normalized_image_url)
                                    <img src="{{ $campaign->normalized_image_url }}" alt="{{ $campaign->title }}" class="rounded-3 border object-fit-cover flex-shrink-0" width="52" height="36">
                                @else
                                    <div class="rounded-3 bg-primary-subtle text-primary d-flex align-items-center justify-content-center flex-shrink-0" style="width: 52px; height: 36px;">
                                        <i class="bi bi-megaphone-fill" aria-hidden="true"></i>
                                    </div>
                                @endif
                                <div class="min-width-0">
                                    <div class="fw-bold text-main text-truncate">{{ $campaign->title }}</div>
                                    <div class="extra-small text-muted text-truncate" style="max-width: 240px;">
                                        {{ $campaign->target_url ?: 'No external link' }}
                                    </div>
                                </div>
                            </div>
                        </td>
                        <td class="py-3">
                            <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 extra-small fw-semibold mb-1">
                                {{ $campaign->ad_type_label }}
                            </span>
                            <div class="extra-small text-muted">
                                {{ $campaign->placement_target ?: 'All Placements' }}
                            </div>
                        </td>
                        <td class="py-3">
                            <div class="fw-semibold text-main">
                                {{ number_format($campaign->impressions) }} <span class="text-muted fw-normal">impr.</span>
                                &bull;
                                {{ number_format($campaign->clicks) }} <span class="text-muted fw-normal">clicks</span>
                            </div>
                            <div class="extra-small text-success fw-bold">CTR: {{ number_format($campaign->ctr, 2) }}%</div>
                        </td>
                        <td class="py-3">
                            <span class="badge {{ $statusBadge }} rounded-pill px-2.5 py-1 extra-small fw-bold">
                                {{ $statusLabel }}
                            </span>
                        </td>
                        <td class="pe-4 py-3 text-end">
                            <div class="d-inline-flex align-items-center gap-1.5">
                                @if(!$campaign->trashed())
                                    <form action="{{ route('admin.monetization.toggle', $campaign) }}" method="POST" class="d-inline">
                                        @csrf
                                        <button type="submit" class="btn btn-sm btn-outline-secondary rounded-circle btn-icon-circle--sm extra-small" title="{{ $campaign->is_active ? 'Pause campaign' : 'Activate campaign' }}" aria-label="{{ $campaign->is_active ? 'Pause campaign' : 'Activate campaign' }}">
                                            <i class="bi {{ $campaign->is_active ? 'bi-pause-fill' : 'bi-play-fill' }}" aria-hidden="true"></i>
                                        </button>
                                    </form>
                                    <a href="{{ route('admin.monetization.edit', $campaign) }}" class="btn-elite-edit" title="Edit {{ $campaign->title }}">
                                        <i class="bi bi-pencil-square" aria-hidden="true"></i>
                                        <span>Edit</span>
                                    </a>
                                    <form action="{{ route('admin.monetization.destroy', $campaign) }}" method="POST" class="d-inline" data-confirm="Move campaign {{ $campaign->title }} to Trash?">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm extra-small" title="Move to Trash" aria-label="Delete {{ $campaign->title }}">
                                            <i class="bi bi-trash" aria-hidden="true"></i>
                                        </button>
                                    </form>
                                @else
                                    <form action="{{ route('admin.monetization.restore', $campaign->id) }}" method="POST" class="d-inline">
                                        @csrf
                                        <button type="submit" class="btn btn-sm btn-outline-success rounded-pill px-3 extra-small fw-semibold">
                                            <i class="bi bi-arrow-counterclockwise me-1"></i>Restore
                                        </button>
                                    </form>
                                    <form action="{{ route('admin.monetization.force_delete', $campaign->id) }}" method="POST" class="d-inline" data-confirm="Permanently delete campaign {{ $campaign->title }}?">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm extra-small" title="Delete Forever" aria-label="Delete {{ $campaign->title }} forever">
                                            <i class="bi bi-x-circle" aria-hidden="true"></i>
                                        </button>
                                    </form>
                                @endif
                            </div>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="5" class="text-center py-5">
                            <div class="py-4">
                                <i class="bi bi-megaphone sponsor-empty-icon d-block mb-3" aria-hidden="true"></i>
                                <div class="fw-bold text-main mb-3">No active campaigns found.</div>
                                <a href="{{ route('admin.monetization.create') }}" class="btn btn-primary rounded-pill px-4 py-2 fw-bold extra-small shadow-sm">
                                    Start First Campaign
                                </a>
                            </div>
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>

    @if($campaigns->hasPages())
        <div class="card-footer bg-transparent border-top border-secondary border-opacity-10 py-3 px-4">
            {{ $campaigns->links() }}
        </div>
    @endif
</div>
@endsection
