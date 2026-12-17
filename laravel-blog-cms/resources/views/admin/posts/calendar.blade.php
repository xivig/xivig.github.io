@extends('layouts.admin')

@section('title', 'Editorial Content Calendar')

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
    <div>
        <h1 class="h3 fw-bold text-main mb-1">Editorial Scheduling Calendar</h1>
        <p class="text-muted small mb-0">Plan upcoming releases, track expiring content, and review pending articles.</p>
    </div>
    <div class="d-flex flex-wrap align-items-center gap-2">
        <a href="{{ route('admin.posts.index') }}" class="btn btn-outline-secondary rounded-pill px-3 fw-semibold">
            <i class="bi bi-list-ul me-1"></i> Posts List
        </a>
        <a href="{{ route('admin.posts.create') }}" class="btn btn-primary rounded-pill px-4 fw-semibold shadow-sm">
            <i class="bi bi-plus-lg me-1"></i> Schedule New Post
        </a>
    </div>
</div>

@if($pendingQueue->count() > 0)
    <div class="card card-box border-0 shadow-sm rounded-4 p-4 mb-4">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h2 class="h6 fw-bold text-dark mb-0">
                <i class="bi bi-hourglass-split text-warning me-2"></i>Pending Editorial Approval ({{ $pendingQueue->count() }})
            </h2>
            <a href="{{ route('admin.posts.index', ['status' => 'pending']) }}" class="small fw-semibold text-primary text-decoration-none">View queue &rarr;</a>
        </div>
        <div class="row g-2">
            @foreach($pendingQueue as $pending)
                <div class="col-md-6 col-xl-4">
                    <div class="p-3 rounded-3 border bg-light bg-opacity-50 d-flex align-items-center justify-content-between gap-2">
                        <div class="min-width-0">
                            <a href="{{ route('admin.posts.edit', $pending->id) }}" class="fw-bold small text-dark text-decoration-none d-block text-truncate">{{ $pending->title }}</a>
                            <span class="extra-small text-muted">By {{ $pending->author?->name ?? 'Author' }} @if($pending->assignee) &bull; Reviewer: {{ $pending->assignee->name }} @endif</span>
                        </div>
                        <a href="{{ route('admin.posts.edit', $pending->id) }}" class="btn btn-sm btn-outline-primary rounded-pill px-3 flex-shrink-0">Review</a>
                    </div>
                </div>
            @endforeach
        </div>
    </div>
@endif

<div class="card card-box border-0 shadow-sm rounded-4 p-4">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-2">
            <a href="{{ route('admin.posts.calendar', ['month' => $prevMonth]) }}" class="btn btn-sm btn-outline-secondary btn-icon-circle" title="Previous month" aria-label="Previous month">
                <i class="bi bi-chevron-left"></i>
            </a>
            <h2 class="h5 fw-bold mb-0 px-2">{{ $currentMonth->format('F Y') }}</h2>
            <a href="{{ route('admin.posts.calendar', ['month' => $nextMonth]) }}" class="btn btn-sm btn-outline-secondary btn-icon-circle" title="Next month" aria-label="Next month">
                <i class="bi bi-chevron-right"></i>
            </a>
        </div>
        <div class="d-flex flex-wrap gap-2 extra-small fw-semibold">
            <span class="badge bg-success-subtle text-success rounded-pill px-2.5 py-1">Published</span>
            <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1">Scheduled</span>
            <span class="badge bg-warning-subtle text-warning rounded-pill px-2.5 py-1">Pending Review</span>
            <span class="badge bg-secondary-subtle text-secondary rounded-pill px-2.5 py-1">Draft / Archived</span>
        </div>
    </div>

    <div class="table-responsive">
        <table class="table table-bordered align-top mb-0" style="table-layout: fixed; min-width: 760px;">
            <thead>
                <tr class="text-center small text-uppercase text-muted bg-light bg-opacity-50">
                    <th class="py-2">Sun</th>
                    <th class="py-2">Mon</th>
                    <th class="py-2">Tue</th>
                    <th class="py-2">Wed</th>
                    <th class="py-2">Thu</th>
                    <th class="py-2">Fri</th>
                    <th class="py-2">Sat</th>
                </tr>
            </thead>
            <tbody>
                @php $dayCursor = $startOfGrid->copy(); @endphp
                @while($dayCursor->lte($endOfGrid))
                    <tr>
                        @for($col = 0; $col < 7; $col++)
                            @php
                                $dateKey = $dayCursor->format('Y-m-d');
                                $isCurrentMonth = $dayCursor->month === $currentMonth->month;
                                $isToday = $dayCursor->isToday();
                                $dayPosts = $postsByDay[$dateKey] ?? [];
                            @endphp
                            <td class="p-2 {{ $isCurrentMonth ? '' : 'bg-light bg-opacity-50 opacity-75' }}" style="height: 120px;">
                                <div class="d-flex justify-content-between align-items-center mb-1">
                                    <span class="small fw-bold {{ $isToday ? 'badge bg-primary rounded-pill' : ($isCurrentMonth ? 'text-dark' : 'text-muted') }}">
                                        {{ $dayCursor->day }}
                                    </span>
                                </div>
                                <div class="d-grid gap-1">
                                    @foreach(array_slice($dayPosts, 0, 3) as $calPost)
                                        @php
                                            $toneClass = match($calPost->status) {
                                                'published' => 'bg-success-subtle text-success border-success',
                                                'scheduled' => 'bg-primary-subtle text-primary border-primary',
                                                'pending' => 'bg-warning-subtle text-warning border-warning',
                                                default => 'bg-secondary-subtle text-secondary border-secondary',
                                            };
                                        @endphp
                                        <a href="{{ route('admin.posts.edit', $calPost->id) }}"
                                           class="d-block px-2 py-1 rounded-2 border border-opacity-25 text-decoration-none text-truncate {{ $toneClass }}"
                                           style="font-size: 0.72rem;"
                                           title="{{ $calPost->title }} ({{ ucfirst($calPost->status) }})">
                                            {{ $calPost->title }}
                                        </a>
                                    @endforeach
                                    @if(count($dayPosts) > 3)
                                        <span class="extra-small text-muted ps-1">+{{ count($dayPosts) - 3 }} more</span>
                                    @endif
                                </div>
                            </td>
                            @php $dayCursor->addDay(); @endphp
                        @endfor
                    </tr>
                @endwhile
            </tbody>
        </table>
    </div>
</div>
@endsection
