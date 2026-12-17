@extends('layouts.frontend')

@section('meta')
    <title>{{ $gallery->title }} — Gallery</title>
    <meta name="description" content="{{ $gallery->description ?: ('Explore ' . $gallery->title . ' visual gallery showcase.') }}" />
@endsection

@section('body_class', 'home-layout public-journal home-brand-page')

@section('styles')
<style>
    .pub-item-overlay {
        position: absolute;
        inset: 0;
        background: rgba(15, 23, 42, 0.68);
        opacity: 0;
        transition: opacity 0.22s ease;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .pub-item-card:hover .pub-item-overlay {
        opacity: 1;
    }
    .pub-item-card {
        border-radius: 1.15rem;
        overflow: hidden;
        border: 1px solid rgba(148, 163, 184, 0.18);
        transition: transform 0.22s ease, box-shadow 0.22s ease;
    }
    .pub-item-card:hover {
        transform: translateY(-3px);
        box-shadow: 0 14px 28px -8px rgba(15, 23, 42, 0.16) !important;
    }
    .masonry-columns {
        column-count: 3;
        column-gap: 1.5rem;
    }
    .masonry-columns .masonry-brick {
        break-inside: avoid;
        margin-bottom: 1.5rem;
    }
    @media (max-width: 991.98px) {
        .masonry-columns { column-count: 2; }
    }
    @media (max-width: 575.98px) {
        .masonry-columns { column-count: 1; }
    }
    /* Theme-aware Lightbox Modal contrast (fixes heading color in light & dark mode) */
    #publicGalleryLightboxModal .lightbox-shell {
        background: #ffffff;
        color: #0f172a;
    }
    #publicGalleryLightboxModal .lightbox-header,
    #publicGalleryLightboxModal .lightbox-footer {
        background: #ffffff;
        border-color: rgba(148, 163, 184, 0.22);
        color: #0f172a;
    }
    #publicGalleryLightboxModal #pubLightboxTitle {
        color: #0f172a !important;
    }
    #publicGalleryLightboxModal #pubLightboxCounter,
    #publicGalleryLightboxModal #pubLightboxCaption {
        color: #475569 !important;
    }
    #publicGalleryLightboxModal #pubLightboxExtLink {
        color: #0f172a;
        border-color: rgba(15, 23, 42, 0.25);
    }
    #publicGalleryLightboxModal #pubLightboxExtLink:hover {
        background: #0f172a;
        color: #ffffff;
    }
    [data-bs-theme="dark"] #publicGalleryLightboxModal .lightbox-shell {
        background: #141923;
        color: #f8fafc;
    }
    [data-bs-theme="dark"] #publicGalleryLightboxModal .lightbox-header,
    [data-bs-theme="dark"] #publicGalleryLightboxModal .lightbox-footer {
        background: #141923;
        border-color: rgba(255, 255, 255, 0.12);
        color: #f8fafc;
    }
    [data-bs-theme="dark"] #publicGalleryLightboxModal #pubLightboxTitle {
        color: #ffffff !important;
    }
    [data-bs-theme="dark"] #publicGalleryLightboxModal #pubLightboxCounter,
    [data-bs-theme="dark"] #publicGalleryLightboxModal #pubLightboxCaption {
        color: #cbd5e1 !important;
    }
    [data-bs-theme="dark"] #publicGalleryLightboxModal .btn-close {
        filter: invert(1) grayscale(100%) brightness(200%);
    }
    [data-bs-theme="dark"] #publicGalleryLightboxModal #pubLightboxExtLink {
        color: #f8fafc;
        border-color: rgba(248, 250, 252, 0.35);
    }
    [data-bs-theme="dark"] #publicGalleryLightboxModal #pubLightboxExtLink:hover {
        background: #f8fafc;
        color: #0f172a;
    }
</style>
@endsection

@section('content')
<section class="py-100">
    <div class="container">
        <div class="mb-3">
            <a href="{{ route('frontend.galleries.index') }}" class="text-decoration-none small fw-semibold text-muted">
                <i class="bi bi-arrow-left me-1"></i> Back to All Galleries
            </a>
        </div>

        <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4 pb-3 border-bottom">
            <div>
                <div class="d-flex align-items-center gap-2 mb-2">
                    <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1 fw-bold" style="font-size: 0.75rem;">{{ $gallery->category }}</span>
                    <span class="badge bg-body-secondary text-reset rounded-pill px-3 py-1" style="font-size: 0.75rem;">
                        <i class="bi bi-images me-1"></i>{{ $gallery->items->count() }} {{ Str::plural('Asset', $gallery->items->count()) }}
                    </span>
                </div>
                <h1 class="display-6 fw-black mb-2">{{ $gallery->title }}</h1>
                @if($gallery->description)
                    <p class="text-muted mb-0" style="max-width: 720px;">{{ $gallery->description }}</p>
                @endif
            </div>
        </div>

        @if($gallery->items->count() > 0)
            @if($gallery->layout === 'carousel')
                <div id="publicGalleryCarousel" class="carousel slide rounded-4 overflow-hidden shadow mb-4 bg-dark" data-bs-ride="carousel">
                    <div class="carousel-inner">
                        @foreach($gallery->items as $idx => $item)
                            <div class="carousel-item {{ $idx === 0 ? 'active' : '' }}" style="height: 480px;">
                                <img src="{{ $item->safe_image_url }}" class="d-block w-100 h-100 object-fit-contain" alt="{{ $item->title ?? $gallery->title }}">
                                @if($item->title || $item->caption)
                                    <div class="carousel-caption d-none d-md-block bg-dark bg-opacity-75 rounded-3 px-4 py-2">
                                        @if($item->title)
                                            <h6 class="fw-bold mb-1 text-white" style="color: #ffffff !important;">{{ $item->title }}</h6>
                                        @endif
                                        @if($item->caption)
                                            <p class="small mb-0 text-light">{{ $item->caption }}</p>
                                        @endif
                                    </div>
                                @endif
                            </div>
                        @endforeach
                    </div>
                    <button class="carousel-control-prev" type="button" data-bs-target="#publicGalleryCarousel" data-bs-slide="prev">
                        <span class="carousel-control-prev-icon" aria-hidden="true"></span>
                        <span class="visually-hidden">Previous</span>
                    </button>
                    <button class="carousel-control-next" type="button" data-bs-target="#publicGalleryCarousel" data-bs-slide="next">
                        <span class="carousel-control-next-icon" aria-hidden="true"></span>
                        <span class="visually-hidden">Next</span>
                    </button>
                </div>
            @elseif($gallery->layout === 'masonry')
                <div class="masonry-columns">
                    @foreach($gallery->items as $idx => $item)
                        <div class="masonry-brick">
                            <div class="card pub-item-card shadow-sm bg-body">
                                <div class="position-relative overflow-hidden">
                                    <img loading="lazy" src="{{ $item->safe_image_url }}" alt="{{ $item->title ?? $gallery->title }}" class="w-100 d-block">
                                    <div class="pub-item-overlay">
                                        <button type="button" class="btn btn-light text-dark rounded-pill px-3 fw-bold pub-lightbox-trigger" data-index="{{ $idx }}">
                                            <i class="bi bi-arrows-fullscreen me-1 text-primary"></i> View
                                        </button>
                                    </div>
                                </div>
                                @if($item->title || $item->caption)
                                    <div class="p-3">
                                        @if($item->title)
                                            <h6 class="fw-bold mb-1 small">{{ $item->title }}</h6>
                                        @endif
                                        @if($item->caption)
                                            <p class="text-muted small mb-0">{{ $item->caption }}</p>
                                        @endif
                                    </div>
                                @endif
                            </div>
                        </div>
                    @endforeach
                </div>
            @else
                <div class="row g-4">
                    @foreach($gallery->items as $idx => $item)
                        <div class="col-xl-3 col-lg-4 col-md-6">
                            <div class="card pub-item-card shadow-sm h-100 bg-body">
                                <div class="position-relative overflow-hidden" style="height: 220px;">
                                    <img loading="lazy" src="{{ $item->safe_image_url }}" alt="{{ $item->title ?? $gallery->title }}" class="w-100 h-100 object-fit-cover">
                                    <div class="pub-item-overlay">
                                        <div class="d-flex gap-2">
                                            <button type="button" class="btn btn-light btn-sm rounded-circle btn-icon-circle shadow pub-lightbox-trigger" data-index="{{ $idx }}" title="Expand Image" aria-label="Expand Image">
                                                <i class="bi bi-arrows-fullscreen text-primary"></i>
                                            </button>
                                            @if($item->safe_link_url)
                                                <a href="{{ $item->safe_link_url }}" target="_blank" rel="noopener noreferrer" class="btn btn-light btn-sm rounded-circle btn-icon-circle shadow" title="Visit Link" aria-label="Visit Link">
                                                    <i class="bi bi-link-45deg text-primary"></i>
                                                </a>
                                            @endif
                                        </div>
                                    </div>
                                </div>
                                @if($item->title || $item->caption)
                                    <div class="p-3">
                                        @if($item->title)
                                            <h6 class="fw-bold mb-1 small">{{ $item->title }}</h6>
                                        @endif
                                        @if($item->caption)
                                            <p class="text-muted small mb-0">{{ $item->caption }}</p>
                                        @endif
                                    </div>
                                @endif
                            </div>
                        </div>
                    @endforeach
                </div>
            @endif
        @else
            <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-body">
                <i class="bi bi-images fs-1 text-muted opacity-50 d-block mb-2"></i>
                <p class="text-muted small mb-0">No assets have been published in this gallery yet.</p>
            </div>
        @endif
    </div>
</section>

<div class="modal fade" id="publicGalleryLightboxModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-xl modal-dialog-centered">
        <div class="modal-content lightbox-shell border-0 rounded-4 overflow-hidden shadow-lg">
            <div class="modal-header lightbox-header px-4 py-3">
                <div>
                    <h6 class="modal-title fw-bold mb-0" id="pubLightboxTitle">{{ $gallery->title }}</h6>
                    <small id="pubLightboxCounter"></small>
                </div>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-0 position-relative text-center bg-black d-flex align-items-center justify-content-center" style="min-height: 440px; max-height: 75vh;">
                <button type="button" class="btn btn-dark bg-opacity-75 text-white border border-white border-opacity-25 rounded-circle btn-icon-circle position-absolute start-0 ms-3" style="width: 40px; height: 40px;" id="pubLightboxPrev" aria-label="Previous image">
                    <i class="bi bi-chevron-left"></i>
                </button>
                <img id="pubLightboxImg" src="" alt="" class="img-fluid" style="max-height: 72vh; object-fit: contain;">
                <button type="button" class="btn btn-dark bg-opacity-75 text-white border border-white border-opacity-25 rounded-circle btn-icon-circle position-absolute end-0 me-3" style="width: 40px; height: 40px;" id="pubLightboxNext" aria-label="Next image">
                    <i class="bi bi-chevron-right"></i>
                </button>
            </div>
            <div class="modal-footer lightbox-footer px-4 py-3 justify-content-between">
                <span class="small" id="pubLightboxCaption"></span>
                <a href="#" id="pubLightboxExtLink" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-secondary rounded-pill px-3 d-none">
                    <i class="bi bi-box-arrow-up-right me-1"></i> Visit Link
                </a>
            </div>
        </div>
    </div>
</div>
@endsection

@section('scripts')
@php
    $pubLightboxSlides = $gallery->items->map(function ($item) use ($gallery) {
        return [
            'url' => $item->safe_image_url,
            'title' => $item->title ?? $gallery->title,
            'caption' => $item->caption ?? '',
            'link' => $item->safe_link_url,
        ];
    })->values()->all();
@endphp
<script>
document.addEventListener('DOMContentLoaded', function () {
    const slides = @json($pubLightboxSlides);
    if (!slides.length) return;

    const modalEl = document.getElementById('publicGalleryLightboxModal');
    const imgEl = document.getElementById('pubLightboxImg');
    const titleEl = document.getElementById('pubLightboxTitle');
    const counterEl = document.getElementById('pubLightboxCounter');
    const captionEl = document.getElementById('pubLightboxCaption');
    const linkEl = document.getElementById('pubLightboxExtLink');
    let currentIdx = 0;

    function showSlide(i) {
        currentIdx = (i + slides.length) % slides.length;
        const s = slides[currentIdx];
        imgEl.src = s.url;
        imgEl.alt = s.title || '';
        titleEl.textContent = s.title || @json($gallery->title);
        counterEl.textContent = (currentIdx + 1) + ' of ' + slides.length;
        captionEl.textContent = s.caption || '';
        if (s.link) {
            linkEl.href = s.link;
            linkEl.classList.remove('d-none');
        } else {
            linkEl.classList.add('d-none');
        }
    }

    document.querySelectorAll('.pub-lightbox-trigger').forEach(btn => {
        btn.addEventListener('click', () => {
            showSlide(parseInt(btn.getAttribute('data-index') || '0', 10));
            window.bootstrap?.Modal?.getOrCreateInstance(modalEl).show();
        });
    });

    document.getElementById('pubLightboxPrev')?.addEventListener('click', () => showSlide(currentIdx - 1));
    document.getElementById('pubLightboxNext')?.addEventListener('click', () => showSlide(currentIdx + 1));

    document.addEventListener('keydown', (e) => {
        if (!modalEl?.classList.contains('show')) return;
        if (e.key === 'ArrowLeft') showSlide(currentIdx - 1);
        else if (e.key === 'ArrowRight') showSlide(currentIdx + 1);
    });
});
</script>
@endsection
