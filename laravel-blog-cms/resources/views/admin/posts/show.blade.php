@extends('layouts.admin')

@section('title', 'View Post - ' . $post->title)

@section('content')
<div class="mb-4">
    <a href="{{ route('admin.posts.index') }}" class="btn btn-sm btn-outline-secondary">
        <i class="bi bi-arrow-left"></i> Back to Posts
    </a>
</div>

<div class="row g-4">
    <!-- Left Column: Rendered Content -->
    <div class="col-12 col-lg-8">
        <div class="card border-0 p-4 p-md-5 bg-white shadow-sm mb-4">
            <header class="mb-4 border-bottom pb-3">
                <div class="mb-2">
                    @foreach($post->categories as $cat)
                        <span class="badge bg-primary bg-opacity-10 text-primary">{{ $cat->name }}</span>
                    @endforeach
                    
                    @if($post->status === 'published')
                        <span class="badge bg-success-subtle text-success px-2 py-1 ms-1">Published</span>
                    @elseif($post->status === 'draft')
                        <span class="badge bg-secondary-subtle text-secondary px-2 py-1 ms-1">Draft</span>
                    @elseif($post->status === 'scheduled')
                        <span class="badge bg-primary-subtle text-primary px-2 py-1 ms-1">Scheduled</span>
                    @elseif($post->status === 'pending')
                        <span class="badge bg-warning-subtle text-warning px-2 py-1 ms-1">Pending</span>
                    @else
                        <span class="badge bg-dark-subtle text-dark px-2 py-1 ms-1">Archived</span>
                    @endif
                </div>
                <h1 class="fw-bold text-dark h2 mb-3">{{ $post->title }}</h1>
                <div class="d-flex align-items-center text-muted small">
                    <span class="me-3"><i class="bi bi-person me-1"></i> By <strong>{{ $post->author?->name ?? 'Editorial Team' }}</strong></span>
                    <span class="me-3"><i class="bi bi-calendar3 me-1"></i> {{ $post->published_at ? $post->published_at->format('Y-m-d H:i') : $post->created_at->format('Y-m-d H:i') }}</span>
                    <span class="me-3"><i class="bi bi-clock me-1"></i> {{ $post->reading_time }} min read</span>
                    <span><i class="bi bi-eye me-1"></i> {{ $post->views }} views</span>
                </div>
            </header>

            @if($post->featured_image)
                <div class="mb-4">
                    <img src="{{ $post->featured_image }}" alt="{{ $post->title }}" class="w-100 rounded object-fit-cover" style="max-height: 350px;" />
                </div>
            @endif

            <div class="article-body text-secondary" style="font-size: 1.05rem; line-height: 1.8;">
                {!! \App\Support\HtmlSanitizer::sanitize($post->content, 'prose') !!}
            </div>
        </div>
    </div>

    <!-- Right Column: Settings & SEO Metadata Summary -->
    <div class="col-12 col-lg-4">
        <!-- Quick Actions -->
        <div class="card border-0 p-4 bg-white shadow-sm mb-4">
            <h5 class="fw-bold mb-3 text-dark">Quick Actions</h5>
            <div class="d-grid gap-2">
                <a href="{{ route('admin.posts.edit', $post->id) }}" class="btn btn-primary">
                    <i class="bi bi-pencil me-1"></i> Edit Article
                </a>
                @if($post->status === 'published')
                    <a href="{{ route('frontend.posts.show', $post->slug) }}" target="_blank" class="btn btn-outline-info">
                        <i class="bi bi-box-arrow-up-right me-1"></i> View Live Site
                    </a>
                @endif
                <form action="{{ route('admin.posts.destroy', $post->id) }}" method="POST" data-confirm="Are you sure you want to delete this post?">
                    @csrf
                    @method('DELETE')
                    <button type="submit" class="btn btn-outline-danger w-100">
                        <i class="bi bi-trash me-1"></i> Delete Post
                    </button>
                </form>
            </div>
        </div>

        <!-- SEO Metadata Info Box -->
        <div class="card border-0 p-4 bg-white shadow-sm mb-4">
            <h5 class="fw-bold mb-3 text-dark">SEO Metadata</h5>
            <div class="small">
                <div class="mb-2">
                    <strong>Meta Title:</strong>
                    <div class="text-muted text-truncate">{{ $post->seo->meta_title ?? '—' }}</div>
                </div>
                <div class="mb-2">
                    <strong>Meta Description:</strong>
                    <div class="text-muted">{{ $post->seo->meta_description ?? '—' }}</div>
                </div>
                <div class="mb-2">
                    <strong>Keywords:</strong>
                    <div class="text-muted text-wrap">{{ $post->seo->keywords ?? '—' }}</div>
                </div>
                <div>
                    <strong>Canonical URL:</strong>
                    <div class="text-muted text-truncate">{{ $post->seo->canonical ?? '—' }}</div>
                </div>
            </div>
        </div>

        <!-- Post Stats -->
        <div class="card border-0 p-4 bg-white shadow-sm">
            <h5 class="fw-bold mb-3 text-dark">Engagement Stats</h5>
            <div class="row g-2 text-center text-secondary small mb-3">
                <div class="col-4 border-end">
                    <div class="fw-bold text-dark fs-5">{{ $post->views }}</div>
                    Views
                </div>
                <div class="col-4 border-end">
                    <div class="fw-bold text-dark fs-5">{{ $post->likes }}</div>
                    Likes
                </div>
                <div class="col-4">
                    <div class="fw-bold text-dark fs-5">{{ $post->shares }}</div>
                    Shares
                </div>
            </div>
            @if(isset($engagementStats))
                <div class="pt-3 border-top border-secondary border-opacity-10 vstack gap-2 small">
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="text-muted">Unique Visitors</span>
                        <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 fw-bold">
                            {{ number_format($engagementStats['unique_visitors']) }}
                        </span>
                    </div>
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="text-muted">Avg. Read Time</span>
                        <span class="fw-semibold text-dark"><i class="bi bi-clock me-1 text-muted"></i>{{ $engagementStats['avg_read_time'] }}</span>
                    </div>
                    <div>
                        <div class="d-flex justify-content-between align-items-center mb-1">
                            <span class="text-muted">Avg. Scroll Depth</span>
                            <span class="fw-bold text-dark">{{ $engagementStats['avg_scroll_depth'] }}%</span>
                        </div>
                        <div class="progress rounded-pill" style="height: 6px; background-color: rgba(148, 163, 184, 0.22);">
                            <div class="progress-bar rounded-pill" style="width: {{ $engagementStats['avg_scroll_depth'] }}%; background-color: #16a34a;"></div>
                        </div>
                    </div>
                </div>
            @endif
        </div>
    </div>
</div>
@endsection
