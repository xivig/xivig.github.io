@extends('layouts.admin')

@section('title', $gallery->title . ' — Gallery Preview')

@section('styles')
<style>
    .gallery-img-container:hover .gallery-overlay {
        opacity: 1 !important;
    }
    .gallery-card {
        transition: transform 0.25s ease, box-shadow 0.25s ease;
    }
    .gallery-card:hover {
        transform: translateY(-4px);
        box-shadow: var(--card-shadow-hover, 0 12px 28px rgba(15, 23, 42, 0.12)) !important;
    }
</style>
@endsection

@section('content')
<div class="card card-box p-0 border shadow-sm rounded-4 overflow-hidden mb-4">
    <div class="card-header bg-transparent py-4 px-4 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
            <div class="d-flex align-items-center gap-2 mb-1">
                <h4 class="fw-bold mb-0 text-main">{{ $gallery->title }}</h4>
                <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-0.5 extra-small fw-bold">{{ $gallery->category }}</span>
                <span class="badge {{ $gallery->status === 'published' ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary' }} rounded-pill px-2.5 py-0.5 extra-small fw-bold">
                    {{ ucfirst($gallery->status) }}
                </span>
            </div>
            <p class="text-muted small mb-0">{{ $gallery->description ?: 'Curated gallery showcase & asset lightbox preview.' }}</p>
        </div>

        <div class="d-flex align-items-center gap-2 flex-wrap">
            <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1.5 extra-small fw-bold">
                <i class="bi bi-images me-1" aria-hidden="true"></i> {{ $gallery->items->count() }} {{ Str::plural('Asset', $gallery->items->count()) }}
            </span>
            @if(!$gallery->trashed())
                <a href="{{ route('admin.galleries.edit', $gallery->id) }}" class="btn btn-primary btn-sm rounded-pill px-3.5 fw-semibold">
                    <i class="bi bi-pencil-square me-1"></i> Edit Gallery
                </a>
                @if($gallery->status === 'published')
                    <a href="{{ route('frontend.galleries.show', $gallery->slug) }}" target="_blank" rel="noopener" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                        <i class="bi bi-box-arrow-up-right me-1"></i> Public Page
                    </a>
                @endif
            @endif
            <a href="{{ route('admin.galleries.index') }}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                <i class="bi bi-arrow-left me-1"></i> Back
            </a>
        </div>
    </div>

    <div class="card-body p-4">
        @if($gallery->items->count() > 0)
            <div class="row g-4">
                @foreach($gallery->items as $idx => $item)
                    <div class="col-xl-3 col-lg-4 col-md-6">
                        <div class="card card-box p-0 border-0 shadow-sm rounded-4 overflow-hidden gallery-card h-100">
                            <div class="gallery-img-container position-relative overflow-hidden" style="height: 220px;">
                                <img loading="lazy" src="{{ $item->safe_image_url }}" class="w-100 h-100 object-fit-cover" alt="{{ $item->title ?? $gallery->title }}">
                                <div class="gallery-overlay position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" style="background: rgba(15, 23, 42, 0.7); opacity: 0; transition: opacity 0.25s ease;">
                                    <div class="text-center p-3">
                                        @if($item->title)
                                            <h6 class="text-white fw-bold mb-3">{{ $item->title }}</h6>
                                        @endif
                                        <div class="d-flex justify-content-center gap-2">
                                            <button type="button"
                                                    class="btn btn-light btn-sm rounded-circle btn-icon-circle shadow admin-gallery-lightbox-trigger"
                                                    data-index="{{ $idx }}"
                                                    title="Open Lightbox">
                                                <i class="bi bi-arrows-fullscreen text-primary"></i>
                                            </button>
                                            @if($item->safe_link_url)
                                                <a href="{{ $item->safe_link_url }}" target="_blank" rel="noopener noreferrer" class="btn btn-light btn-sm rounded-circle btn-icon-circle shadow" title="Open Link" aria-label="Open Link">
                                                    <i class="bi bi-link-45deg text-primary"></i>
                                                </a>
                                            @endif
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div class="p-3">
                                <span class="badge bg-primary-subtle text-primary rounded-pill px-2 py-0.5 extra-small fw-bold mb-1">{{ $gallery->category }}</span>
                                <h6 class="fw-bold text-main mb-1 small">{{ $item->title ?: 'Asset #' . ($idx + 1) }}</h6>
                                <p class="text-muted extra-small mb-0">{{ $item->caption ?: 'High-resolution gallery asset' }}</p>
                            </div>
                        </div>
                    </div>
                @endforeach
            </div>
        @else
            <div class="text-center py-5 text-muted">
                <i class="bi bi-images d-block mb-2 opacity-50" style="font-size: 2.5rem;"></i>
                <p class="small mb-2">This gallery currently has no images.</p>
                @if(!$gallery->trashed())
                    <a href="{{ route('admin.galleries.edit', $gallery->id) }}" class="btn btn-sm btn-primary rounded-pill px-3">Add Assets</a>
                @endif
            </div>
        @endif
    </div>
</div>

{{-- Interactive Lightbox Modal --}}
<div class="modal fade" id="adminGalleryLightboxModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-xl modal-dialog-centered">
        <div class="modal-content bg-dark text-white border-0 rounded-4 overflow-hidden shadow-lg">
            <div class="modal-header border-secondary border-opacity-25 px-4 py-3">
                <div>
                    <h6 class="modal-title fw-bold mb-0 text-white" style="color: #ffffff !important;" id="adminLightboxTitle">{{ $gallery->title }}</h6>
                    <small class="text-white-50" id="adminLightboxCounter"></small>
                </div>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-0 position-relative text-center bg-black d-flex align-items-center justify-content-center" style="min-height: 440px; max-height: 75vh;">
                <button type="button" class="btn btn-dark bg-opacity-75 rounded-circle btn-icon-circle position-absolute start-0 ms-3" style="width: 40px; height: 40px;" id="adminLightboxPrev" aria-label="Previous image">
                    <i class="bi bi-chevron-left"></i>
                </button>
                <img id="adminLightboxImg" src="" alt="" class="img-fluid" style="max-height: 72vh; object-fit: contain;">
                <button type="button" class="btn btn-dark bg-opacity-75 rounded-circle btn-icon-circle position-absolute end-0 me-3" style="width: 40px; height: 40px;" id="adminLightboxNext" aria-label="Next image">
                    <i class="bi bi-chevron-right"></i>
                </button>
            </div>
            <div class="modal-footer border-secondary border-opacity-25 px-4 py-3 justify-content-between">
                <span class="small text-white-50" id="adminLightboxCaption"></span>
                <a href="#" id="adminLightboxExtLink" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-light rounded-pill px-3 d-none">
                    <i class="bi bi-box-arrow-up-right me-1"></i> Open Destination
                </a>
            </div>
        </div>
    </div>
</div>
@endsection

@section('scripts')
@php
    $adminLightboxSlides = $gallery->items->map(function ($item) use ($gallery) {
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
    const slides = @json($adminLightboxSlides);

    if (!slides.length) return;

    const modalEl = document.getElementById('adminGalleryLightboxModal');
    const imgEl = document.getElementById('adminLightboxImg');
    const titleEl = document.getElementById('adminLightboxTitle');
    const counterEl = document.getElementById('adminLightboxCounter');
    const captionEl = document.getElementById('adminLightboxCaption');
    const linkEl = document.getElementById('adminLightboxExtLink');
    let currentIndex = 0;

    function showSlide(index) {
        currentIndex = (index + slides.length) % slides.length;
        const slide = slides[currentIndex];
        imgEl.src = slide.url;
        imgEl.alt = slide.title || '';
        titleEl.textContent = slide.title || @json($gallery->title);
        counterEl.textContent = (currentIndex + 1) + ' of ' + slides.length;
        captionEl.textContent = slide.caption || '';
        if (slide.link) {
            linkEl.href = slide.link;
            linkEl.classList.remove('d-none');
        } else {
            linkEl.classList.add('d-none');
        }
    }

    document.querySelectorAll('.admin-gallery-lightbox-trigger').forEach(btn => {
        btn.addEventListener('click', () => {
            showSlide(parseInt(btn.getAttribute('data-index') || '0', 10));
            window.bootstrap?.Modal?.getOrCreateInstance(modalEl).show();
        });
    });

    document.getElementById('adminLightboxPrev')?.addEventListener('click', () => showSlide(currentIndex - 1));
    document.getElementById('adminLightboxNext')?.addEventListener('click', () => showSlide(currentIndex + 1));
});
</script>
@endsection
