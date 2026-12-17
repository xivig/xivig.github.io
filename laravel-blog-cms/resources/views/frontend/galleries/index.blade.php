@extends('layouts.frontend')

@section('meta')
    <title>Visual Galleries &amp; Asset Showcase</title>
    <meta name="description" content="Explore curated high-resolution photography, UI showcases, and visual asset albums." />
@endsection

@section('body_class', 'home-layout public-journal home-brand-page')

@section('styles')
<style>
    .gallery-filters a.gallery-filter-pill {
        color: #475569;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 999px;
        padding: 0.48rem 1.05rem;
        font-size: 0.84rem;
        font-weight: 600;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        transition: all 0.18s ease;
    }
    .gallery-filters a.gallery-filter-pill:hover,
    .gallery-filters a.gallery-filter-pill.is-active {
        border-color: var(--xv-brand, #4059e8);
        background: var(--xv-brand, #4059e8);
        color: #ffffff;
    }
    [data-bs-theme="dark"] .gallery-filters a.gallery-filter-pill {
        color: #cbd5e1;
        background: #171e2d;
        border-color: #30384a;
    }
    .pub-gallery-card {
        border-radius: 1.25rem;
        overflow: hidden;
        transition: transform 0.25s ease, box-shadow 0.25s ease;
        border: 1px solid rgba(148, 163, 184, 0.18);
    }
    .pub-gallery-card:hover {
        transform: translateY(-4px);
        box-shadow: 0 18px 36px -12px rgba(15, 23, 42, 0.18) !important;
    }
    .pub-gallery-thumb {
        height: 230px;
        position: relative;
        overflow: hidden;
        background: rgba(148, 163, 184, 0.12);
    }
    .pub-gallery-overlay {
        position: absolute;
        inset: 0;
        background: rgba(15, 23, 42, 0.65);
        opacity: 0;
        transition: opacity 0.25s ease;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .pub-gallery-card:hover .pub-gallery-overlay {
        opacity: 1;
    }
</style>
@endsection

@section('content')
<section class="py-100">
    <div class="container">
        <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
            <div>
                <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1.5 fw-bold mb-2" style="font-size: 0.72rem; letter-spacing: 0.05em;">VISUAL SHOWCASE</span>
                <h1 class="display-6 fw-black mb-1">Curated Galleries</h1>
                <p class="text-muted mb-0">High-resolution albums, design blueprints, and interactive visual collections.</p>
            </div>

            <form action="{{ route('frontend.galleries.index') }}" method="GET" class="d-flex align-items-center gap-2">
                @if($activeCategory !== '')
                    <input type="hidden" name="category" value="{{ $activeCategory }}">
                @endif
                <div class="input-group input-group-sm rounded-pill border overflow-hidden" style="width: 250px;">
                    <span class="input-group-text bg-transparent border-0 ps-3 pe-2 text-muted">
                        <i class="bi bi-search" aria-hidden="true"></i>
                    </span>
                    <input type="search" name="q" value="{{ $search }}" class="form-control border-0 bg-transparent shadow-none" style="outline: none;" placeholder="Filter galleries...">
                </div>
            </form>
        </div>

        <div class="gallery-filters d-flex flex-wrap gap-2 mb-4">
            <a href="{{ route('frontend.galleries.index', array_filter(['q' => $search])) }}"
               class="gallery-filter-pill {{ $activeCategory === '' || $activeCategory === 'all' ? 'is-active' : '' }}">
                <i class="bi bi-grid-fill" aria-hidden="true"></i> All Galleries
            </a>
            @foreach($galleryCategories as $cat)
                <a href="{{ route('frontend.galleries.index', array_filter(['category' => $cat, 'q' => $search])) }}"
                   class="gallery-filter-pill {{ $activeCategory === $cat ? 'is-active' : '' }}">
                    {{ $cat }}
                </a>
            @endforeach
        </div>

        @if($galleries->count() > 0)
            <div class="row g-4">
                @foreach($galleries as $gallery)
                    <div class="col-xl-4 col-md-6">
                        <div class="card pub-gallery-card shadow-sm h-100 bg-body">
                            <div class="pub-gallery-thumb">
                                @if($gallery->safe_cover_url)
                                    <img loading="lazy" src="{{ $gallery->safe_cover_url }}" alt="{{ $gallery->title }}" class="w-100 h-100 object-fit-cover">
                                @else
                                    <div class="w-100 h-100 d-flex align-items-center justify-content-center text-muted">
                                        <i class="bi bi-images fs-1 opacity-50"></i>
                                    </div>
                                @endif
                                <div class="pub-gallery-overlay">
                                    <a href="{{ route('frontend.galleries.show', $gallery->slug) }}" class="btn btn-light text-dark rounded-pill px-4 fw-bold shadow">
                                        <i class="bi bi-arrows-fullscreen me-1.5 text-primary"></i> Open Gallery
                                    </a>
                                </div>
                                <span class="badge bg-dark bg-opacity-75 text-white rounded-pill position-absolute top-0 end-0 m-3 px-2.5 py-1" style="font-size: 0.72rem;">
                                    <i class="bi bi-images me-1"></i>{{ $gallery->items_count }}
                                </span>
                            </div>
                            <div class="card-body p-4 d-flex flex-column">
                                <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                                    <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 fw-bold" style="font-size: 0.72rem;">{{ $gallery->category }}</span>
                                    <span class="text-muted small">{{ ucfirst($gallery->layout) }}</span>
                                </div>
                                <h5 class="fw-bold mb-2">
                                    <a href="{{ route('frontend.galleries.show', $gallery->slug) }}" class="text-decoration-none text-reset">
                                        {{ $gallery->title }}
                                    </a>
                                </h5>
                                <p class="text-muted small mb-0 flex-grow-1">{{ Str::limit($gallery->description ?: 'Browse curated images in fullscreen lightbox.', 110) }}</p>
                            </div>
                        </div>
                    </div>
                @endforeach
            </div>

            @if($galleries->hasPages())
                <div class="mt-4">
                    {{ $galleries->appends(request()->query())->links() }}
                </div>
            @endif
        @else
            <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-body">
                <i class="bi bi-images fs-1 text-muted opacity-50 d-block mb-2"></i>
                <h5 class="fw-bold mb-1">No galleries published yet</h5>
                <p class="text-muted small mb-0">Check back soon for new curated visual collections.</p>
            </div>
        @endif
    </div>
</section>
@endsection
