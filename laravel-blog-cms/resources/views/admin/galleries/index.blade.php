@extends('layouts.admin')

@section('title', 'Galleries')

@section('styles')
<style>
    .gallery-segmented-toggle {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        padding: 0.28rem;
        border-radius: 999px;
        background: var(--card-bg, #ffffff);
        border: 1px solid rgba(148, 163, 184, 0.25);
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
    }
    .gallery-seg-btn {
        border-radius: 999px;
        padding: 0.42rem 1rem;
        font-size: 0.84rem;
        font-weight: 600;
        text-decoration: none;
        color: var(--text-muted, #64748b);
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        transition: all 0.18s ease;
    }
    .gallery-seg-btn:hover {
        color: var(--text-main, #0f172a);
    }
    .gallery-seg-btn.is-active {
        background: #0f172a;
        color: #ffffff;
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.18);
    }
    [data-bs-theme="dark"] .gallery-seg-btn.is-active {
        background: var(--elite-primary, #4059E8);
        color: #ffffff;
    }
    .gallery-table-card {
        border-radius: 1rem;
        border: 1px solid rgba(148, 163, 184, 0.18);
        box-shadow: 0 8px 24px -8px rgba(15, 23, 42, 0.08);
        overflow: hidden;
    }
    .gallery-table-card thead th {
        font-size: 0.72rem;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        font-weight: 700;
        color: var(--text-muted, #64748b);
        background: transparent;
        border-bottom: 1px solid rgba(148, 163, 184, 0.16);
        padding: 1rem 1.25rem;
    }
    .gallery-table-card tbody td {
        padding: 1rem 1.25rem;
        border-bottom: 1px solid rgba(148, 163, 184, 0.12);
    }
    .gallery-table-card tbody tr:last-child td {
        border-bottom: 0;
    }
    .gallery-asset-stack {
        display: inline-flex;
        align-items: center;
    }
    .gallery-asset-stack img {
        width: 30px;
        height: 30px;
        border-radius: 0.5rem;
        object-fit: cover;
        border: 2px solid var(--card-bg, #ffffff);
        margin-left: -8px;
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.12);
    }
    .gallery-asset-stack img:first-child {
        margin-left: 0;
    }
</style>
@endsection

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
    <div class="d-flex flex-wrap align-items-center gap-3">
        <div class="gallery-segmented-toggle" role="tablist" aria-label="Gallery view switcher">
            <a href="{{ route('admin.galleries.index', array_filter(['search' => $search])) }}"
               class="gallery-seg-btn {{ $view !== 'trash' ? 'is-active' : '' }}"
               role="tab"
               aria-selected="{{ $view !== 'trash' ? 'true' : 'false' }}">
                <span>Active</span>
                @if($activeCount > 0)
                    <span class="badge rounded-pill {{ $view !== 'trash' ? 'bg-white bg-opacity-20 text-white' : 'bg-secondary-subtle text-secondary' }}" style="font-size: 0.68rem;">{{ $activeCount }}</span>
                @endif
            </a>
            <a href="{{ route('admin.galleries.index', array_filter(['view' => 'trash', 'search' => $search])) }}"
               class="gallery-seg-btn {{ $view === 'trash' ? 'is-active' : '' }}"
               role="tab"
               aria-selected="{{ $view === 'trash' ? 'true' : 'false' }}">
                <i class="bi bi-trash3" aria-hidden="true"></i>
                <span>Trash</span>
                @if($trashCount > 0)
                    <span class="badge rounded-pill {{ $view === 'trash' ? 'bg-white bg-opacity-20 text-white' : 'bg-danger-subtle text-danger' }}" style="font-size: 0.68rem;">{{ $trashCount }}</span>
                @endif
            </a>
        </div>

        <form action="{{ route('admin.galleries.index') }}" method="GET" class="d-flex align-items-center gap-2">
            @if($view === 'trash')
                <input type="hidden" name="view" value="trash">
            @endif
            <div class="input-group input-group-sm" style="width: 240px;">
                <span class="input-group-text bg-transparent border-end-0 rounded-start-pill ps-3 text-muted">
                    <i class="bi bi-search" aria-hidden="true"></i>
                </span>
                <input type="search"
                       name="search"
                       value="{{ $search }}"
                       class="form-control border-start-0 rounded-end-pill"
                       placeholder="Search galleries...">
            </div>
            @if($view !== 'trash')
                <select name="status" class="form-select form-select-sm rounded-pill px-3" style="width: 135px;" onchange="this.form.submit()">
                    <option value="">All Status</option>
                    <option value="published" {{ $statusFilter === 'published' ? 'selected' : '' }}>Published</option>
                    <option value="draft" {{ $statusFilter === 'draft' ? 'selected' : '' }}>Draft</option>
                </select>
            @endif
        </form>
    </div>

    <div class="d-flex align-items-center gap-2">
        <a href="{{ route('frontend.galleries.index') }}" target="_blank" rel="noopener" class="btn btn-outline-secondary rounded-pill px-3 fw-semibold small">
            <i class="bi bi-box-arrow-up-right me-1" aria-hidden="true"></i> Public Showcase
        </a>
        <a href="{{ route('admin.galleries.create') }}" class="btn btn-primary rounded-pill px-4 fw-semibold shadow-sm">
            <i class="bi bi-plus-lg me-1" aria-hidden="true"></i> Create New Gallery
        </a>
    </div>
</div>

<form id="galleryBulkForm" action="{{ route('admin.galleries.bulk') }}" method="POST" class="d-none">
    @csrf
    <input type="hidden" name="action" id="galleryBulkActionInput">
</form>

@if($galleries->count() > 0)
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div class="d-flex align-items-center gap-2">
            <select id="galleryBulkActionSelect" class="form-select form-select-sm rounded-pill px-3" style="width: 210px;">
                <option value="" disabled selected>Bulk Actions...</option>
                @if($view === 'trash')
                    <option value="restore">Restore Selected</option>
                    <option value="force_delete">Delete Forever</option>
                @else
                    <option value="publish">Mark Published</option>
                    <option value="draft">Move to Draft</option>
                    <option value="delete">Move to Trash</option>
                @endif
            </select>
            <button type="button" id="applyGalleryBulkBtn" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold">Apply</button>
        </div>
        <span class="extra-small text-muted fw-semibold">
            Showing {{ $galleries->firstItem() }}–{{ $galleries->lastItem() }} of {{ $galleries->total() }} {{ $view === 'trash' ? 'trashed' : 'active' }} galleries
        </span>
    </div>
@endif

<div class="card card-box p-0 gallery-table-card">
    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
            <thead>
                <tr>
                    @if($galleries->count() > 0)
                        <th style="width: 38px;" class="ps-4">
                            <input type="checkbox" id="gallerySelectAll" class="form-check-input" aria-label="Select all galleries">
                        </th>
                    @endif
                    <th scope="col">Gallery Title</th>
                    <th scope="col">Assets</th>
                    <th scope="col">Status</th>
                    <th scope="col">Created At</th>
                    <th scope="col" class="text-end pe-4">Actions</th>
                </tr>
            </thead>
            <tbody class="small">
                @forelse($galleries as $gallery)
                    <tr>
                        <td class="ps-4">
                            <input type="checkbox" name="gallery_ids[]" value="{{ $gallery->id }}" form="galleryBulkForm" class="form-check-input gallery-row-checkbox" aria-label="Select {{ $gallery->title }}">
                        </td>
                        <td>
                            <div class="d-flex align-items-center gap-3">
                                @if($gallery->safe_cover_url)
                                    <img src="{{ $gallery->safe_cover_url }}" alt="{{ $gallery->title }}" class="rounded-3 border object-fit-cover flex-shrink-0" style="width: 52px; height: 40px;">
                                @else
                                    <div class="rounded-3 border bg-body-tertiary text-muted d-flex align-items-center justify-content-center flex-shrink-0" style="width: 52px; height: 40px;">
                                        <i class="bi bi-images" aria-hidden="true"></i>
                                    </div>
                                @endif
                                <div class="min-width-0">
                                    <div class="d-flex align-items-center gap-2 flex-wrap">
                                        @if(!$gallery->trashed())
                                            <a href="{{ route('admin.galleries.show', $gallery->id) }}" class="fw-bold text-main text-decoration-none">
                                                {{ $gallery->title }}
                                            </a>
                                        @else
                                            <span class="fw-bold text-muted text-decoration-line-through">{{ $gallery->title }}</span>
                                        @endif
                                        <span class="badge bg-primary-subtle text-primary rounded-pill extra-small fw-semibold">{{ $gallery->category }}</span>
                                        @if($gallery->is_featured)
                                            <span class="badge bg-warning-subtle text-warning rounded-pill extra-small fw-semibold"><i class="bi bi-star-fill me-1"></i>Featured</span>
                                        @endif
                                    </div>
                                    <div class="text-muted extra-small text-truncate" style="max-width: 340px;">
                                        /galleries/{{ $gallery->slug }} &bull; {{ ucfirst($gallery->layout) }} layout
                                    </div>
                                </div>
                            </div>
                        </td>
                        <td>
                            <div class="d-flex align-items-center gap-2">
                                @if($gallery->items->count() > 0)
                                    <div class="gallery-asset-stack">
                                        @foreach($gallery->items->take(3) as $thumb)
                                            <img src="{{ $thumb->safe_image_url }}" alt="">
                                        @endforeach
                                    </div>
                                @endif
                                <span class="badge bg-body-secondary text-main rounded-pill px-2.5 py-1 fw-semibold">
                                    {{ $gallery->items_count }} {{ Str::plural('asset', $gallery->items_count) }}
                                </span>
                            </div>
                        </td>
                        <td>
                            @if($gallery->trashed())
                                <span class="badge bg-danger-subtle text-danger rounded-pill px-2.5 py-1 fw-semibold">Trashed</span>
                            @elseif($gallery->status === 'published')
                                <span class="badge bg-success-subtle text-success rounded-pill px-2.5 py-1 fw-semibold">Published</span>
                            @else
                                <span class="badge bg-secondary-subtle text-secondary rounded-pill px-2.5 py-1 fw-semibold">Draft</span>
                            @endif
                        </td>
                        <td class="text-muted">
                            {{ $gallery->created_at?->format('M d, Y') }}
                        </td>
                        <td class="text-end pe-4">
                            <div class="d-inline-flex align-items-center gap-1.5">
                                @if(!$gallery->trashed())
                                    <a href="{{ route('admin.galleries.show', $gallery->id) }}" class="btn btn-sm btn-outline-secondary rounded-circle btn-icon-circle--sm" title="Preview Lightbox" aria-label="Preview Lightbox">
                                        <i class="bi bi-eye" aria-hidden="true"></i>
                                    </a>
                                    <a href="{{ route('admin.galleries.edit', $gallery->id) }}" class="btn btn-sm btn-outline-primary rounded-circle btn-icon-circle--sm" title="Edit Gallery" aria-label="Edit Gallery">
                                        <i class="bi bi-pencil-square" aria-hidden="true"></i>
                                    </a>
                                    @if($gallery->status === 'published')
                                        <a href="{{ route('frontend.galleries.show', $gallery->slug) }}" target="_blank" rel="noopener" class="btn btn-sm btn-outline-secondary rounded-circle btn-icon-circle--sm" title="View Public Gallery" aria-label="View Public Gallery">
                                            <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                                        </a>
                                    @endif
                                    <form action="{{ route('admin.galleries.destroy', $gallery->id) }}" method="POST" class="d-inline" data-confirm="Move gallery '{{ $gallery->title }}' to Trash?">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Move to Trash" aria-label="Move to Trash">
                                            <i class="bi bi-trash3" aria-hidden="true"></i>
                                        </button>
                                    </form>
                                @else
                                    <form action="{{ route('admin.galleries.restore', $gallery->id) }}" method="POST" class="d-inline">
                                        @csrf
                                        <button type="submit" class="btn btn-sm btn-outline-success rounded-pill px-3 fw-semibold">
                                            <i class="bi bi-arrow-counterclockwise me-1"></i>Restore
                                        </button>
                                    </form>
                                    <form action="{{ route('admin.galleries.force_delete', $gallery->id) }}" method="POST" class="d-inline" data-confirm="Permanently delete '{{ $gallery->title }}'? This cannot be undone.">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Delete Forever" aria-label="Delete Forever">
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
                            <div class="py-4 text-muted">
                                <i class="bi bi-folder2 d-block mb-2 opacity-50" style="font-size: 3rem;" aria-hidden="true"></i>
                                <div class="fw-semibold small">
                                    {{ $view === 'trash' ? 'No galleries in trash.' : 'No galleries found.' }}
                                </div>
                            </div>
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>

@if($galleries->hasPages())
    <div class="mt-4">
        {{ $galleries->appends(request()->query())->links() }}
    </div>
@endif
@endsection

@section('scripts')
<script>
document.addEventListener('DOMContentLoaded', function () {
    const selectAll = document.getElementById('gallerySelectAll');
    const bulkBtn = document.getElementById('applyGalleryBulkBtn');
    const bulkSelect = document.getElementById('galleryBulkActionSelect');
    const bulkInput = document.getElementById('galleryBulkActionInput');
    const bulkForm = document.getElementById('galleryBulkForm');

    if (selectAll) {
        selectAll.addEventListener('change', function () {
            document.querySelectorAll('.gallery-row-checkbox').forEach(cb => {
                cb.checked = selectAll.checked;
            });
        });
    }

    if (bulkBtn && bulkSelect && bulkInput && bulkForm) {
        bulkBtn.addEventListener('click', function () {
            const action = bulkSelect.value;
            const selected = document.querySelectorAll('.gallery-row-checkbox:checked').length;
            if (!action || selected === 0) {
                if (window.cmsToast) window.cmsToast('Select an action and at least one gallery.', 'warning', 2400);
                return;
            }
            bulkInput.value = action;
            bulkForm.submit();
        });
    }
});
</script>
@endsection
