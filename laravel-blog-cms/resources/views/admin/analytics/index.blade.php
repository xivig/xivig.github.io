@extends('layouts.admin')

@section('title', 'Post Analytics')

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item active" aria-current="page">Post Analytics</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">Post Analytics &amp; Reader Insights</h1>
                    <span class="badge bg-success-subtle text-success rounded-pill px-2.5 py-1 extra-small fw-bold">
                        Live Telemetry
                    </span>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2 flex-wrap">
                <a href="{{ route('admin.analytics.export', ['search' => $search, 'status' => $status]) }}" class="btn btn-outline-primary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-download me-1" aria-hidden="true"></i> Export CSV
                </a>
                <a href="{{ route('admin.posts.index') }}" class="btn btn-outline-secondary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-journal-text me-1" aria-hidden="true"></i> Manage Posts
                </a>
                <a href="{{ route('admin.posts.create') }}" class="btn btn-primary shadow-sm rounded-pill px-4 py-2 fw-bold extra-small">
                    <i class="bi bi-plus-lg me-1" aria-hidden="true"></i> New Post
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
@php
    use Modules\Blog\Models\PostEngagement;
    $hasFilters = $search !== '' || $status !== '' || $sort !== 'latest';
@endphp

<!-- KPI Summary Cards -->
<div class="row g-4 mb-4">
    <div class="col-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="extra-small fw-bold text-uppercase text-muted">Total Post Views</span>
                <i class="bi bi-eye text-primary" aria-hidden="true"></i>
            </div>
            <div class="h3 fw-black text-main mb-0">{{ number_format($totalViews) }}</div>
            <span class="extra-small text-muted">Cumulative article opens</span>
        </div>
    </div>

    <div class="col-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="extra-small fw-bold text-uppercase text-muted">Unique Readers</span>
                <i class="bi bi-people text-info" aria-hidden="true"></i>
            </div>
            <div class="h3 fw-black text-primary mb-0">{{ number_format($totalUniqueReaders) }}</div>
            <span class="extra-small text-muted">Deduplicated reader sessions</span>
        </div>
    </div>

    <div class="col-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="extra-small fw-bold text-uppercase text-muted">Avg. Read Time</span>
                <i class="bi bi-clock-history text-warning" aria-hidden="true"></i>
            </div>
            <div class="h3 fw-black text-main mb-0">{{ $avgReadTimeFormatted }}</div>
            <span class="extra-small text-muted">Active visible reading</span>
        </div>
    </div>

    <div class="col-6 col-xl-3">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="extra-small fw-bold text-uppercase text-muted">Avg. Scroll Depth</span>
                <i class="bi bi-graph-up-arrow text-success" aria-hidden="true"></i>
            </div>
            <div class="h3 fw-black text-success mb-0">{{ $avgScrollDepth }}%</div>
            <span class="extra-small text-muted">Article completion depth</span>
        </div>
    </div>
</div>

<!-- Referrer & UTM Attribution -->
<div class="row g-4 mb-4">
    <div class="col-lg-6">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-3">
                <h6 class="fw-black text-main mb-0"><i class="bi bi-globe2 text-primary me-2" aria-hidden="true"></i>Top Referrer Hosts</h6>
                <span class="extra-small text-muted">Traffic acquisition</span>
            </div>
            @if(($topReferrers ?? collect())->isNotEmpty())
                <div class="d-flex flex-column gap-2">
                    @foreach($topReferrers as $ref)
                        <div class="d-flex justify-content-between align-items-center py-1 border-bottom border-secondary border-opacity-10">
                            <span class="small fw-semibold text-main text-truncate">{{ $ref->source_host }}</span>
                            <span class="extra-small text-muted">{{ number_format((int) $ref->visits_count) }} sessions &bull; {{ \Modules\Blog\Models\PostEngagement::formatDuration((float) ($ref->avg_seconds ?? 0)) }} avg</span>
                        </div>
                    @endforeach
                </div>
            @else
                <p class="extra-small text-muted mb-0">Referrer host insights appear automatically as visitors read published posts.</p>
            @endif
        </div>
    </div>
    <div class="col-lg-6">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-3">
                <h6 class="fw-black text-main mb-0"><i class="bi bi-megaphone text-info me-2" aria-hidden="true"></i>UTM Campaign Sources</h6>
                <span class="extra-small text-muted"><code>?utm_source=...</code></span>
            </div>
            @if(($topUtmSources ?? collect())->isNotEmpty())
                <div class="d-flex flex-column gap-2">
                    @foreach($topUtmSources as $utm)
                        <div class="d-flex justify-content-between align-items-center py-1 border-bottom border-secondary border-opacity-10">
                            <span class="badge bg-info-subtle text-info rounded-pill px-2.5 py-1">{{ $utm->utm_source }}</span>
                            <span class="small fw-bold text-main">{{ number_format((int) $utm->visits_count) }} readers</span>
                        </div>
                    @endforeach
                </div>
            @else
                <p class="extra-small text-muted mb-0">Append <code>?utm_source=newsletter</code> or campaign tags to track source attribution.</p>
            @endif
        </div>
    </div>
</div>

<!-- Richer Post Insights Full Table -->
<div class="card card-box border-0 shadow-sm overflow-hidden">
    <div class="card-header bg-transparent border-bottom border-secondary border-opacity-10 p-4">
        <div class="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
            <div>
                <h5 class="fw-black text-main mb-1">Richer Post Insights</h5>
                <p class="text-muted extra-small mb-0">Track engagement metrics beyond just views.</p>
            </div>

            <form action="{{ route('admin.analytics.index') }}" method="GET" class="row g-2 align-items-center">
                <div class="col-12 col-sm-5 col-lg-auto">
                    <input
                        type="search"
                        name="search"
                        value="{{ $search }}"
                        class="form-control form-control-sm rounded-pill px-3"
                        placeholder="Search post title..."
                        aria-label="Search posts"
                    >
                </div>
                <div class="col-6 col-sm-3 col-lg-auto">
                    <select name="status" class="form-select form-select-sm rounded-pill px-3" aria-label="Filter by status">
                        <option value="">All Status</option>
                        <option value="published" {{ $status === 'published' ? 'selected' : '' }}>Published</option>
                        <option value="draft" {{ $status === 'draft' ? 'selected' : '' }}>Draft</option>
                        <option value="scheduled" {{ $status === 'scheduled' ? 'selected' : '' }}>Scheduled</option>
                        <option value="pending" {{ $status === 'pending' ? 'selected' : '' }}>Pending</option>
                        <option value="archived" {{ $status === 'archived' ? 'selected' : '' }}>Archived</option>
                    </select>
                </div>
                <div class="col-6 col-sm-4 col-lg-auto">
                    <select name="sort" class="form-select form-select-sm rounded-pill px-3" aria-label="Sort analytics">
                        <option value="latest" {{ $sort === 'latest' ? 'selected' : '' }}>Sort: Latest</option>
                        <option value="visitors" {{ $sort === 'visitors' ? 'selected' : '' }}>Most Unique Visitors</option>
                        <option value="read_time" {{ $sort === 'read_time' ? 'selected' : '' }}>Longest Avg. Read Time</option>
                        <option value="scroll_depth" {{ $sort === 'scroll_depth' ? 'selected' : '' }}>Highest Scroll Depth</option>
                        <option value="views" {{ $sort === 'views' ? 'selected' : '' }}>Most Total Views</option>
                    </select>
                </div>
                <div class="col-12 col-lg-auto d-flex gap-1">
                    <button type="submit" class="btn btn-primary btn-sm rounded-pill px-3 fw-bold">Apply</button>
                    @if($hasFilters)
                        <a href="{{ route('admin.analytics.index') }}" class="btn btn-outline-secondary btn-sm rounded-circle btn-icon-circle--sm align-self-center" title="Clear filters" aria-label="Clear filters">
                            <i class="bi bi-x-lg" aria-hidden="true"></i>
                        </a>
                    @endif
                </div>
            </form>
        </div>
    </div>

    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0" aria-label="Post Analytics Insights Table">
            <thead class="border-bottom border-secondary border-opacity-10">
                <tr class="text-muted text-uppercase" style="font-size: 0.68rem; letter-spacing: 0.06em;">
                    <th scope="col" class="ps-4 py-3 fw-bold">Post Title</th>
                    <th scope="col" class="py-3 fw-bold text-center text-nowrap">Views</th>
                    <th scope="col" class="py-3 fw-bold text-center text-nowrap">Unique Visitors</th>
                    <th scope="col" class="py-3 fw-bold text-center text-nowrap">Avg. Read Time</th>
                    <th scope="col" class="py-3 fw-bold text-nowrap" style="min-width: 190px;">Avg. Scroll Depth</th>
                    <th scope="col" class="pe-4 py-3 fw-bold text-center">Actions</th>
                </tr>
            </thead>
            <tbody class="small">
                @forelse($posts as $post)
                    @php
                        $uniqueVisitors = (int) ($post->unique_visitors_count ?? 0);
                        $avgReadFormatted = PostEngagement::formatDuration($post->avg_read_seconds ?? 0);
                        $scrollPct = min(100, max(0, (int) round((float) ($post->avg_scroll_depth ?? 0))));
                        $categoryLabel = $post->categories->first()?->name ?? 'General';
                    @endphp
                    <tr>
                        <td class="ps-4 py-3">
                            <div class="fw-bold text-main" style="font-size: 0.875rem;">{{ $post->title }}</div>
                            <div class="text-muted extra-small">
                                {{ $categoryLabel }}
                                @if($post->status !== 'published')
                                    &bull; <span class="text-warning fw-semibold">{{ ucfirst($post->status) }}</span>
                                @endif
                            </div>
                        </td>
                        <td class="py-3 text-center fw-semibold text-muted">
                            {{ number_format((int) ($post->views ?? 0)) }}
                        </td>
                        <td class="py-3 text-center">
                            <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1 extra-small fw-bold">
                                {{ number_format($uniqueVisitors) }}
                            </span>
                        </td>
                        <td class="py-3 text-center text-nowrap">
                            <span class="text-muted fw-semibold d-inline-flex align-items-center gap-1.5">
                                <i class="bi bi-clock" aria-hidden="true"></i>
                                <span>{{ $avgReadFormatted }}</span>
                            </span>
                        </td>
                        <td class="py-3">
                            <div class="d-flex align-items-center gap-2.5">
                                <div class="progress flex-grow-1 rounded-pill" style="height: 6px; max-width: 145px; background-color: rgba(148, 163, 184, 0.22);" role="progressbar" aria-label="Average scroll depth for {{ $post->title }}" aria-valuenow="{{ $scrollPct }}" aria-valuemin="0" aria-valuemax="100">
                                    <div class="progress-bar rounded-pill" style="width: {{ $scrollPct }}%; background-color: #16a34a;"></div>
                                </div>
                                <span class="fw-bold text-main extra-small text-nowrap">{{ $scrollPct }}%</span>
                            </div>
                        </td>
                        <td class="pe-4 py-3 text-center">
                            <div class="d-inline-flex align-items-center gap-1.5">
                                <a
                                    href="{{ route('admin.posts.show', $post->id) }}"
                                    class="d-inline-flex align-items-center justify-content-center rounded-circle text-decoration-none"
                                    style="width: 34px; height: 34px; background: rgba(64, 89, 232, 0.08); color: var(--xv-brand, #4059E8);"
                                    title="View post insights"
                                    aria-label="View insights for {{ $post->title }}"
                                >
                                    <i class="bi bi-eye-fill" aria-hidden="true"></i>
                                </a>
                                @if($post->status === 'published')
                                    <a
                                        href="{{ route('frontend.posts.show', $post->slug) }}"
                                        target="_blank"
                                        class="btn-elite-icon"
                                        title="Open live article"
                                        aria-label="Open live article {{ $post->title }}"
                                    >
                                        <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
                                    </a>
                                @endif
                            </div>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="6" class="text-center py-5 text-muted">
                            <i class="bi bi-bar-chart fs-1 d-block mb-2 opacity-50" aria-hidden="true"></i>
                            No posts matched your analytics filter.
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>

    @if($posts->hasPages())
        <div class="card-footer bg-transparent border-top border-secondary border-opacity-10 py-3 px-4">
            {{ $posts->links() }}
        </div>
    @endif
</div>
@endsection
