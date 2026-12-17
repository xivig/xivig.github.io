@extends('layouts.admin')

@section('title', 'Media Library')

@section('styles')
<style>
    .media-upload-zone {
        border: 2px dashed rgba(64, 89, 232, 0.45);
        background: rgba(64, 89, 232, 0.04);
        border-radius: 1rem;
        padding: 2.25rem 1.5rem;
        text-align: center;
        cursor: pointer;
        transition: all 0.2s ease;
    }
    .media-upload-zone:hover,
    .media-upload-zone.is-dragover {
        border-color: #4059E8;
        background: rgba(64, 89, 232, 0.1);
    }
    .media-card {
        border-radius: 0.75rem;
        overflow: hidden;
        border: 1px solid rgba(148, 163, 184, 0.22);
        transition: transform 0.2s ease, box-shadow 0.2s ease;
        background-color: var(--card-bg, #fff);
        height: 100%;
        display: flex;
        flex-direction: column;
    }
    .media-card:hover {
        transform: translateY(-3px);
        box-shadow: 0 12px 24px -6px rgba(15, 23, 42, 0.12);
    }
    .media-thumb-container {
        height: 150px;
        background-color: rgba(148, 163, 184, 0.08);
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        position: relative;
        cursor: pointer;
    }
    .media-thumb {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
    .media-thumb-overlay {
        position: absolute;
        inset: 0;
        background: rgba(15, 23, 42, 0.35);
        opacity: 0;
        transition: opacity 0.2s ease;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fff;
    }
    .media-thumb-container:hover .media-thumb-overlay {
        opacity: 1;
    }
    .folder-card {
        background-color: var(--card-bg, #fff);
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 0.75rem;
        transition: background-color 0.2s ease;
    }
    .folder-card:hover {
        background-color: rgba(64, 89, 232, 0.05);
    }
</style>
@endsection

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
    <div>
        <h1 class="h3 fw-bold text-dark mb-1">Media Library &amp; Gallery</h1>
        <p class="text-muted small mb-0">Upload, preview, and manage images, documents, and videos.</p>
    </div>
    <div class="d-flex flex-wrap align-items-center gap-2">
        @include('admin.partials.trash-toggle', [
            'view' => $view ?? 'active',
            'activeUrl' => route('admin.media.index'),
            'trashUrl' => route('admin.media.index', ['view' => 'trash']),
            'activeCount' => $activeMediaCount ?? 0,
            'trashCount' => $trashMediaCount ?? 0,
        ])
        <a href="{{ route('admin.media.cropper') }}" class="btn btn-outline-secondary rounded-pill px-3">
            <i class="bi bi-crop me-1"></i> Cropper Studio
        </a>
        @if(($view ?? 'active') !== 'trash')
            <button type="button" class="btn btn-outline-warning rounded-pill px-3" id="mediaOrphanScanBtn">
                <i class="bi bi-search-heart me-1"></i> Orphaned Scan
            </button>
            <button type="button" class="btn btn-outline-primary rounded-pill px-3" data-bs-toggle="modal" data-bs-target="#createFolderModal">
                <i class="bi bi-folder-plus me-1"></i> New Folder
            </button>
            <button type="button" class="btn btn-primary rounded-pill px-3" data-bs-toggle="collapse" data-bs-target="#uploadCollapse" aria-expanded="true" aria-controls="uploadCollapse">
                <i class="bi bi-cloud-arrow-up me-1"></i> Upload Files
            </button>
        @endif
    </div>
</div>

@if(($view ?? 'active') !== 'trash')
<!-- Upload Section (Open by default when empty, collapsible anytime) -->
<div class="collapse {{ $media->count() === 0 ? 'show' : '' }} mb-4" id="uploadCollapse">
    <div class="card card-body border-0 shadow-sm bg-white p-4">
        <div class="d-flex justify-content-between align-items-center mb-3">
            <h5 class="fw-bold mb-0"><i class="bi bi-cloud-arrow-up text-primary me-2"></i>Upload Media Files</h5>
            <span class="badge bg-primary-subtle text-primary rounded-pill">Max 20MB per file</span>
        </div>

        <form action="{{ route('admin.media.store') }}" method="POST" enctype="multipart/form-data" id="mediaUploadForm">
            @csrf
            @if($currentFolder)
                <input type="hidden" name="folder_id" id="mediaFolderId" value="{{ $currentFolder->id }}">
            @else
                <input type="hidden" name="folder_id" id="mediaFolderId" value="">
            @endif

            <div class="media-upload-zone" id="mediaUploadZone" tabindex="0" role="button" aria-label="Click or drag and drop files to upload">
                <i class="bi bi-cloud-arrow-up-fill text-primary fs-1 d-block mb-2"></i>
                <div class="fw-bold text-dark mb-1">Drag &amp; drop files here, or click to browse</div>
                <p class="text-muted small mb-3">Supports Images (JPG, PNG, GIF, WebP, SVG), Videos, PDFs, Office docs, and ZIP</p>
                <input type="file" name="files[]" id="mediaFileInput" class="d-none" multiple accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.zip">
                <button type="button" class="btn btn-primary btn-sm rounded-pill px-4" id="mediaBrowseBtn">
                    <i class="bi bi-folder2-open me-1"></i> Choose Files
                </button>
            </div>

            <div id="mediaUploadStatus" class="mt-3 d-none"></div>
        </form>
    </div>
</div>
@endif

<!-- Breadcrumbs Directory Navigation -->
<nav aria-label="breadcrumb" class="mb-4">
    <ol class="breadcrumb bg-white p-3 rounded-4 shadow-sm border-0 mb-0">
        <li class="breadcrumb-item">
            <a href="{{ route('admin.media.index') }}" class="text-decoration-none fw-medium">
                <i class="bi bi-hdd-fill text-primary me-1"></i> Root
            </a>
        </li>
        @if($currentFolder)
            @if($currentFolder->parent)
                <li class="breadcrumb-item">
                    <a href="{{ route('admin.media.index', ['folder_id' => $currentFolder->parent->id]) }}" class="text-decoration-none small text-muted">
                        {{ $currentFolder->parent->name }}
                    </a>
                </li>
            @endif
            <li class="breadcrumb-item active" aria-current="page">{{ $currentFolder->name }}</li>
        @endif
    </ol>
</nav>

<!-- Folders Grid -->
@if($folders->count() > 0)
    <h5 class="fw-bold mb-3"><i class="bi bi-folder2-open text-warning me-1"></i> Folders</h5>
    <div class="row g-3 mb-4">
        @foreach($folders as $folder)
            <div class="col-6 col-md-4 col-lg-3">
                <div class="folder-card d-flex align-items-center justify-content-between p-3">
                    <a href="{{ route('admin.media.index', ['folder_id' => $folder->id]) }}" class="text-decoration-none text-dark d-flex align-items-center gap-2 overflow-hidden me-2">
                        <i class="bi bi-folder-fill text-warning fs-4"></i>
                        <span class="fw-semibold text-truncate small">{{ $folder->name }}</span>
                    </a>

                    <form action="{{ route('admin.media.folder.destroy', $folder->id) }}" method="POST" data-confirm="Are you sure you want to delete this folder and all its contents?">
                        @csrf
                        @method('DELETE')
                        <button type="submit" class="btn btn-link text-danger p-0" aria-label="Delete folder {{ $folder->name }}">
                            <i class="bi bi-trash"></i>
                        </button>
                    </form>
                </div>
            </div>
        @endforeach
    </div>
@endif

<!-- Gallery Controls & Files Grid -->
<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
    <h5 class="fw-bold mb-0"><i class="bi bi-images text-primary me-1"></i> Gallery &amp; Files</h5>
    <div class="d-flex flex-wrap align-items-center gap-2">
        <div class="btn-group btn-group-sm" role="group" aria-label="Filter media type">
            <button type="button" class="btn btn-primary active" data-media-filter="all">All</button>
            <button type="button" class="btn btn-outline-primary" data-media-filter="image">Images</button>
            <button type="button" class="btn btn-outline-primary" data-media-filter="file">Documents</button>
        </div>
        <input type="search" id="mediaGallerySearch" class="form-control form-control-sm rounded-pill px-3" placeholder="Filter by filename..." style="width: 210px;">
    </div>
</div>

@if($media->count() > 0)
    <div class="row g-3" id="mediaGalleryGrid">
        @foreach($media as $item)
            @php
                $mediaPayload = [
                    'id' => $item->id,
                    'name' => $item->original_name,
                    'filename' => $item->filename,
                    'url' => $item->url,
                    'size' => $item->formatted_size,
                    'dimensions' => ($item->width && $item->height) ? ($item->width . ' x ' . $item->height . ' px') : ($item->is_image ? 'Image' : strtoupper($item->extension ?: 'FILE')),
                    'mime' => $item->mime_type,
                    'is_image' => (bool) $item->is_image,
                    'extension' => strtoupper($item->extension ?: ''),
                    'alt_text' => $item->alt_text ?? '',
                    'caption' => $item->caption ?? '',
                    'description' => $item->description ?? '',
                    'focal_point' => $item->focal_point ?? '50,50',
                    'uploaded_at' => $item->created_at ? $item->created_at->format('M d, Y H:i') : '',
                ];
            @endphp
            <div class="col-6 col-md-4 col-lg-3 col-xl-2 media-gallery-col"
                 data-media-id="{{ $item->id }}"
                 data-media-kind="{{ $item->is_image ? 'image' : 'file' }}"
                 data-media-name="{{ strtolower($item->original_name) }}">
                <div class="media-card">
                    <div class="media-thumb-container"
                         onclick="openMediaPreviewById({{ $item->id }})">
                        @if($item->is_image)
                            @php
                                $fpParts = explode(',', (string) ($item->focal_point ?? '50,50'));
                                $fpCss = (count($fpParts) === 2) ? ((int) $fpParts[0] . '% ' . (int) $fpParts[1] . '%') : '50% 50%';
                            @endphp
                            <img src="{{ $item->url }}" alt="{{ $item->alt_text ?? $item->original_name }}" class="media-thumb" style="object-position: {{ $fpCss }};" data-media-thumb-img="{{ $item->id }}" loading="lazy" />
                            <div class="media-thumb-overlay">
                                <span class="badge bg-dark bg-opacity-75 rounded-pill px-2.5 py-1"><i class="bi bi-arrows-fullscreen me-1"></i>Asset Details</span>
                            </div>
                        @else
                            <div class="text-center">
                                @if($item->extension == 'pdf')
                                    <i class="bi bi-file-earmark-pdf-fill text-danger fs-1"></i>
                                @elseif(in_array($item->extension, ['doc', 'docx']))
                                    <i class="bi bi-file-earmark-word-fill text-primary fs-1"></i>
                                @elseif(in_array($item->extension, ['xls', 'xlsx']))
                                    <i class="bi bi-file-earmark-excel-fill text-success fs-1"></i>
                                @elseif($item->extension == 'zip')
                                    <i class="bi bi-file-earmark-zip-fill text-warning fs-1"></i>
                                @else
                                    <i class="bi bi-file-earmark-fill text-secondary fs-1"></i>
                                @endif
                                <div class="text-uppercase text-muted fw-bold mt-1" style="font-size: 0.65rem;">{{ $item->extension }}</div>
                            </div>
                            <div class="media-thumb-overlay">
                                <span class="badge bg-dark bg-opacity-75 rounded-pill px-2.5 py-1"><i class="bi bi-info-circle me-1"></i>Details</span>
                            </div>
                        @endif
                    </div>

                    <div class="p-2.5 border-top mt-auto">
                        <div class="small fw-semibold text-truncate mb-1" title="{{ $item->original_name }}">
                            {{ $item->original_name }}
                        </div>
                        <div class="d-flex justify-content-between align-items-center mt-1">
                            <span class="text-muted" style="font-size: 0.72rem;">{{ $item->formatted_size }}</span>
                            <div class="d-flex gap-2">
                                @if(!$item->trashed())
                                    <button type="button" class="btn btn-sm btn-link text-secondary p-0"
                                            onclick="openMediaPreviewById({{ $item->id }})"
                                            title="Asset Details &amp; Metadata">
                                        <i class="bi bi-sliders2 fs-6"></i>
                                    </button>
                                    @if($item->is_image)
                                        <button type="button" class="btn btn-sm btn-link text-secondary p-0"
                                                onclick='cropExistingMedia(@json(["id" => $item->id, "name" => $item->original_name, "url" => $item->url]))'
                                                title="Crop Image">
                                            <i class="bi bi-crop fs-6"></i>
                                        </button>
                                    @endif
                                    <button type="button" class="btn btn-sm btn-link text-primary p-0" onclick="copyToClipboard('{{ $item->url }}', this)" title="Copy URL">
                                        <i class="bi bi-link-45deg fs-5"></i>
                                    </button>
                                    <form action="{{ route('admin.media.destroy', $item->id) }}" method="POST" data-confirm="Move this file to Trash?">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="btn btn-sm btn-link text-danger p-0" title="Move to Trash">
                                            <i class="bi bi-trash fs-5"></i>
                                        </button>
                                    </form>
                                @else
                                    <form action="{{ route('admin.media.restore', $item->id) }}" method="POST" class="d-inline">
                                        @csrf
                                        <button type="submit" class="btn btn-sm btn-link text-success p-0" title="Restore">
                                            <i class="bi bi-arrow-counterclockwise fs-5"></i>
                                        </button>
                                    </form>
                                    <form action="{{ route('admin.media.force_delete', $item->id) }}" method="POST" data-confirm="Permanently delete this file from storage?">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="btn btn-sm btn-link text-danger p-0" title="Delete Forever">
                                            <i class="bi bi-x-circle fs-5"></i>
                                        </button>
                                    </form>
                                @endif
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <script>
                window.__mediaItemsMap = window.__mediaItemsMap || {};
                window.__mediaItemsMap[{{ $item->id }}] = @json($mediaPayload);
            </script>
        @endforeach
    </div>

    <div id="mediaFilterEmpty" class="card border-0 p-4 text-center bg-white shadow-sm rounded d-none mt-3">
        <p class="text-muted small mb-0">No media files match your current filter.</p>
    </div>

    <!-- Pagination -->
    <div class="mt-4">
        {{ $media->appends(request()->query())->links() }}
    </div>
@else
    <div class="card border-0 p-5 text-center bg-white shadow-sm rounded">
        <div class="text-muted mb-3"><i class="bi bi-images fs-1 text-opacity-50"></i></div>
        <h6 class="fw-bold mb-1">No media files found</h6>
        <p class="text-muted small mb-0">Drag &amp; drop files into the upload box above or click Choose Files to populate your gallery.</p>
    </div>
@endif

<!-- Individual Asset Details & Metadata Modal -->
<div class="modal fade" id="mediaPreviewModal" tabindex="-1" aria-labelledby="mediaPreviewTitle" aria-hidden="true">
    <div class="modal-dialog modal-xl modal-dialog-centered" style="max-width: 900px;">
        <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
            <div class="modal-header border-bottom px-4 py-3">
                <h5 class="modal-title fw-bold text-main mb-0" id="mediaPreviewTitle">Asset Details</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-4">
                <div class="row g-4 align-items-start">
                    {{-- Left: Asset Visual Stage + Copy URL --}}
                    <div class="col-lg-6">
                        <div class="position-relative rounded-4 overflow-hidden d-flex align-items-center justify-content-center mb-3"
                             style="background: #18181b; min-height: 360px; max-height: 410px;">
                            <img id="mediaPreviewImg" src="" alt="" class="img-fluid" style="max-height: 390px; object-fit: contain;">
                            <div id="mediaPreviewFileIcon" class="text-center text-white-50 d-none p-4">
                                <i class="bi bi-file-earmark-richtext fs-1 d-block mb-2"></i>
                                <span id="mediaPreviewFileExt" class="badge bg-white bg-opacity-10 text-white rounded-pill px-3 py-1"></span>
                            </div>

                            <div id="mediaPreviewCropToolbar" class="position-absolute top-0 end-0 p-2.5 d-flex gap-1.5">
                                <button type="button" class="btn btn-dark bg-opacity-75 btn-sm rounded-pill px-2.5 text-white border border-white border-opacity-25" id="mediaPreviewCropBtn">
                                    <i class="bi bi-crop me-1"></i>Crop
                                </button>
                                <a href="{{ route('admin.media.cropper') }}" class="btn btn-dark bg-opacity-75 btn-sm rounded-pill px-2.5 text-white border border-white border-opacity-25" id="mediaPreviewStudioLink">
                                    <i class="bi bi-sliders me-1"></i>Studio
                                </a>
                            </div>
                        </div>

                        <div class="input-group input-group-sm">
                            <input type="text" class="form-control font-monospace bg-body-tertiary rounded-start-3" id="mediaPreviewUrl" readonly aria-label="Asset URL">
                            <button type="button" class="btn btn-primary px-3 fw-semibold rounded-end-3" id="mediaPreviewCopyBtn">
                                <i class="bi bi-clipboard me-1"></i> Copy URL
                            </button>
                        </div>
                    </div>

                    {{-- Right: SEO Alt Text, Caption, Description & Telemetry --}}
                    <div class="col-lg-6">
                        <form id="mediaMetadataForm">
                            <input type="hidden" id="mediaMetaId" value="">
                            <div class="mb-3">
                                <label for="mediaMetaAlt" class="form-label extra-small fw-bold text-uppercase text-muted mb-1">Alt Text</label>
                                <input type="text" id="mediaMetaAlt" class="form-control rounded-4 px-3 py-2" placeholder="SEO alternative text" maxlength="255">
                            </div>

                            <div class="mb-3">
                                <label for="mediaMetaCaption" class="form-label extra-small fw-bold text-uppercase text-muted mb-1">Caption</label>
                                <input type="text" id="mediaMetaCaption" class="form-control rounded-4 px-3 py-2" placeholder="Short caption" maxlength="255">
                            </div>

                            <div class="mb-3">
                                <label for="mediaMetaDescription" class="form-label extra-small fw-bold text-uppercase text-muted mb-1">Description</label>
                                <textarea id="mediaMetaDescription" rows="3" class="form-control rounded-4 px-3 py-2" placeholder="Full asset description" maxlength="2000"></textarea>
                            </div>

                            <div class="mb-3">
                                <label for="mediaMetaFocalPoint" class="form-label extra-small fw-bold text-uppercase text-muted mb-1">Focal Point (X,Y %)</label>
                                <input type="text" id="mediaMetaFocalPoint" class="form-control rounded-4 px-3 py-2" placeholder="50,50" maxlength="7">
                            </div>

                            <div class="rounded-4 border bg-body-tertiary p-3 mb-3 small">
                                <div class="d-flex justify-content-between align-items-center py-1">
                                    <span class="extra-small fw-bold text-uppercase text-muted">File Name</span>
                                    <span class="fw-semibold text-main text-truncate ms-3" style="max-width: 220px;" id="mediaMetaFileName"></span>
                                </div>
                                <div class="d-flex justify-content-between align-items-center py-1">
                                    <span class="extra-small fw-bold text-uppercase text-muted">Mime Type</span>
                                    <span class="fw-semibold text-main font-monospace" id="mediaPreviewMime"></span>
                                </div>
                                <div class="d-flex justify-content-between align-items-center py-1">
                                    <span class="extra-small fw-bold text-uppercase text-muted">Size</span>
                                    <span class="fw-semibold text-main" id="mediaPreviewSize"></span>
                                </div>
                                <div class="d-flex justify-content-between align-items-center py-1">
                                    <span class="extra-small fw-bold text-uppercase text-muted">Dimensions</span>
                                    <span class="fw-semibold text-main" id="mediaPreviewDimensions"></span>
                                </div>
                                <div class="d-flex justify-content-between align-items-center py-1">
                                    <span class="extra-small fw-bold text-uppercase text-muted">Uploaded</span>
                                    <span class="fw-semibold text-main" id="mediaMetaUploaded"></span>
                                </div>
                            </div>

                            <div id="mediaMetaStatus" class="small mb-2 d-none"></div>

                            <button type="submit" class="btn btn-primary w-100 rounded-pill py-2.5 fw-bold shadow-sm" id="mediaSaveMetadataBtn">
                                Save Metadata
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Create Folder Modal -->
<div class="modal fade" id="createFolderModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
        <form action="{{ route('admin.media.folder.create') }}" method="POST" class="modal-content border-0 shadow">
            @csrf
            @if($currentFolder)
                <input type="hidden" name="parent_id" value="{{ $currentFolder->id }}">
            @endif
            <div class="modal-header">
                <h5 class="modal-title fw-bold">Create Folder</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <div class="mb-3">
                    <label for="folder-name" class="form-label small fw-semibold text-muted">Folder Name</label>
                    <input type="text" class="form-control" id="folder-name" name="name" required placeholder="e.g. Hero Images">
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-primary">Create Folder</button>
            </div>
        </form>
    </div>
</div>
@endsection

@section('scripts')
<script>
    function copyToClipboard(text, btn) {
        const fullUrl = text.startsWith('http') ? text : (window.location.origin + text);
        const onCopied = () => {
            if (window.NotificationService && window.NotificationService.toast) {
                window.NotificationService.toast('Asset URL copied to clipboard.', 'success');
            }
            if (btn) {
                const orig = btn.innerHTML;
                btn.innerHTML = '<i class="bi bi-check2 text-success fs-5"></i>';
                setTimeout(() => { btn.innerHTML = orig; }, 1400);
            }
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(fullUrl).then(onCopied).catch(() => {
                fallbackCopy(text, onCopied);
            });
        } else {
            fallbackCopy(text, onCopied);
        }
    }

    function fallbackCopy(text, cb) {
        const el = document.createElement('textarea');
        el.value = text;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        try { document.execCommand('copy'); cb(); } catch (e) {}
        document.body.removeChild(el);
    }

    function cropExistingMedia(item) {
        if (!window.XivigImageCropper || !item?.url) return;
        const csrfToken = "{{ csrf_token() }}";
        const cropUrl = "{{ url('/admin/media') }}/" + item.id + "/crop";
        window.XivigImageCropper.open({
            source: item.url,
            fileName: item.name || 'media.webp',
            title: 'Crop Media Asset',
            subtitle: 'Create a cropped copy or replace the existing asset in-place.',
            confirmLabel: 'Save Cropped Image',
            showReplaceToggle: true,
            async onConfirm(croppedFile, meta) {
                const fd = new FormData();
                fd.append('file', croppedFile);
                fd.append('mode', meta.replaceOriginal ? 'replace' : 'copy');
                const res = await fetch(cropUrl, {
                    method: 'POST',
                    headers: {
                        'X-CSRF-TOKEN': csrfToken,
                        'Accept': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    body: fd,
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok || !data.success) {
                    throw new Error(data.message || 'Failed to save cropped asset.');
                }
                if (window.NotificationService?.toast) {
                    window.NotificationService.toast(
                        meta.replaceOriginal ? 'Media asset updated with crop.' : 'Cropped copy added to gallery.',
                        'success'
                    );
                }
                setTimeout(() => window.location.reload(), 450);
            },
        });
    }

    function openMediaPreviewById(id) {
        const item = window.__mediaItemsMap && window.__mediaItemsMap[id];
        if (item) openMediaPreview(item);
    }

    function openMediaPreview(item) {
        const img = document.getElementById('mediaPreviewImg');
        const fileIconWrap = document.getElementById('mediaPreviewFileIcon');
        const fileExtEl = document.getElementById('mediaPreviewFileExt');
        const cropToolbar = document.getElementById('mediaPreviewCropToolbar');

        if (item.is_image) {
            img.src = item.url;
            img.alt = item.alt_text || item.name || '';
            img.classList.remove('d-none');
            fileIconWrap.classList.add('d-none');
            cropToolbar.classList.remove('d-none');
        } else {
            img.src = '';
            img.classList.add('d-none');
            fileIconWrap.classList.remove('d-none');
            fileExtEl.textContent = item.extension || 'FILE';
            cropToolbar.classList.add('d-none');
        }

        const fullUrl = item.url && item.url.startsWith('http')
            ? item.url
            : (window.location.origin + (item.url || ''));
        document.getElementById('mediaPreviewUrl').value = fullUrl;

        document.getElementById('mediaMetaId').value = item.id || '';
        document.getElementById('mediaMetaAlt').value = item.alt_text || '';
        document.getElementById('mediaMetaCaption').value = item.caption || '';
        document.getElementById('mediaMetaDescription').value = item.description || '';
        var fpInput = document.getElementById('mediaMetaFocalPoint');
        if (fpInput) fpInput.value = item.focal_point || '50,50';
        document.getElementById('mediaMetaFileName').textContent = item.name || item.filename || '';
        document.getElementById('mediaMetaFileName').title = item.name || item.filename || '';
        document.getElementById('mediaPreviewMime').textContent = item.mime || '';
        document.getElementById('mediaPreviewSize').textContent = item.size || '';
        document.getElementById('mediaPreviewDimensions').textContent = item.dimensions || '';
        document.getElementById('mediaMetaUploaded').textContent = item.uploaded_at || '';

        const statusEl = document.getElementById('mediaMetaStatus');
        if (statusEl) {
            statusEl.className = 'small mb-2 d-none';
            statusEl.textContent = '';
        }

        const copyBtn = document.getElementById('mediaPreviewCopyBtn');
        copyBtn.onclick = () => copyToClipboard(item.url);

        const cropBtn = document.getElementById('mediaPreviewCropBtn');
        if (cropBtn) cropBtn.onclick = () => cropExistingMedia(item);

        const studioLink = document.getElementById('mediaPreviewStudioLink');
        if (studioLink && item.id) {
            studioLink.href = "{{ route('admin.media.cropper') }}?media_id=" + encodeURIComponent(item.id);
        }

        if (window.bootstrap && window.bootstrap.Modal) {
            window.bootstrap.Modal.getOrCreateInstance(document.getElementById('mediaPreviewModal')).show();
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        const metaForm = document.getElementById('mediaMetadataForm');
        const saveBtn = document.getElementById('mediaSaveMetadataBtn');
        const statusEl = document.getElementById('mediaMetaStatus');
        const csrfToken = "{{ csrf_token() }}";

        if (metaForm) {
            metaForm.addEventListener('submit', async function (e) {
                e.preventDefault();
                const mediaId = document.getElementById('mediaMetaId').value;
                if (!mediaId) return;

                const payload = {
                    alt_text: document.getElementById('mediaMetaAlt').value,
                    caption: document.getElementById('mediaMetaCaption').value,
                    description: document.getElementById('mediaMetaDescription').value,
                    focal_point: (document.getElementById('mediaMetaFocalPoint')?.value || '50,50').trim(),
                };

                const origText = saveBtn.textContent;
                saveBtn.disabled = true;
                saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Saving...';

                try {
                    const res = await fetch("{{ url('/admin/media') }}/" + encodeURIComponent(mediaId) + "/metadata", {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Accept': 'application/json',
                            'X-CSRF-TOKEN': csrfToken,
                            'X-Requested-With': 'XMLHttpRequest',
                        },
                        body: JSON.stringify(payload),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok || !data.success) {
                        throw new Error(data.message || 'Unable to save metadata.');
                    }

                    if (window.__mediaItemsMap && window.__mediaItemsMap[mediaId]) {
                        window.__mediaItemsMap[mediaId].alt_text = data.media?.alt_text ?? payload.alt_text;
                        window.__mediaItemsMap[mediaId].caption = data.media?.caption ?? payload.caption;
                        window.__mediaItemsMap[mediaId].description = data.media?.description ?? payload.description;
                        window.__mediaItemsMap[mediaId].focal_point = data.media?.focal_point ?? payload.focal_point;
                    }

                    const cardImg = document.querySelector('[data-media-thumb-img="' + mediaId + '"]');
                    if (cardImg) {
                        cardImg.alt = payload.alt_text || (window.__mediaItemsMap[mediaId]?.name || '');
                        if (payload.focal_point && /^\d{1,3},\d{1,3}$/.test(payload.focal_point)) {
                            const fpParts = payload.focal_point.split(',');
                            cardImg.style.objectPosition = fpParts[0] + '% ' + fpParts[1] + '%';
                        }
                    }

                    if (statusEl) {
                        statusEl.className = 'small text-success fw-semibold mb-2';
                        statusEl.textContent = 'Metadata saved successfully.';
                        statusEl.classList.remove('d-none');
                    }
                    if (window.NotificationService?.toast) {
                        window.NotificationService.toast('Asset metadata saved.', 'success');
                    }
                } catch (err) {
                    if (statusEl) {
                        statusEl.className = 'small text-danger mb-2';
                        statusEl.textContent = err.message || 'Error saving metadata.';
                        statusEl.classList.remove('d-none');
                    }
                } finally {
                    saveBtn.disabled = false;
                    saveBtn.textContent = origText;
                }
            });
        }
    });

    document.addEventListener("DOMContentLoaded", function () {
        const dropZone = document.getElementById('mediaUploadZone');
        const fileInput = document.getElementById('mediaFileInput');
        const browseBtn = document.getElementById('mediaBrowseBtn');
        const statusBox = document.getElementById('mediaUploadStatus');
        const orphanScanBtn = document.getElementById('mediaOrphanScanBtn');
        if (orphanScanBtn) {
            orphanScanBtn.addEventListener('click', async function () {
                orphanScanBtn.disabled = true;
                try {
                    const res = await fetch("{{ route('admin.media.orphaned') }}", {
                        headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
                    });
                    const data = await res.json();
                    const count = data.count ?? 0;
                    const msg = count === 0
                        ? 'Zero orphaned media files detected — every asset is referenced.'
                        : 'Found ' + count + ' unreferenced media file(s).';
                    if (typeof window.cmsToast === 'function') {
                        window.cmsToast(msg, count === 0 ? 'success' : 'warning', 4500);
                    } else {
                        alert(msg);
                    }
                } catch (e) {
                    if (typeof window.cmsToast === 'function') window.cmsToast('Orphaned scan failed.', 'error');
                } finally {
                    orphanScanBtn.disabled = false;
                }
            });
        }
        const folderId = document.getElementById('mediaFolderId')?.value || '';
        const uploadUrl = "{{ route('admin.media.store') }}";
        const csrfToken = "{{ csrf_token() }}";

        async function uploadFiles(fileList) {
            const files = Array.from(fileList || []);
            if (!files.length) return;

            if (files.length === 1 && window.XivigImageCropper && window.XivigImageCropper.isRasterFile(files[0])) {
                const single = files[0];
                window.XivigImageCropper.open({
                    source: single,
                    fileName: single.name,
                    title: 'Crop Image Before Upload',
                    subtitle: 'Adjust framing or click "Use Original" to upload as-is.',
                    confirmLabel: 'Crop & Upload',
                    allowSkip: true,
                    async onSkip(origFile) {
                        await performBatchUpload([origFile]);
                    },
                    async onConfirm(croppedFile) {
                        await performBatchUpload([croppedFile]);
                    },
                });
                return;
            }

            await performBatchUpload(files);
        }

        async function performBatchUpload(files) {
            if (!files.length) return;

            statusBox.classList.remove('d-none');
            statusBox.innerHTML = '<div class="small fw-semibold text-primary mb-2"><span class="spinner-border spinner-border-sm me-2"></span>Uploading ' + files.length + ' file(s)...</div>';

            let successCount = 0;
            const errors = [];

            for (const file of files) {
                const formData = new FormData();
                formData.append('file', file);
                if (folderId) formData.append('folder_id', folderId);

                try {
                    const res = await fetch(uploadUrl, {
                        method: 'POST',
                        headers: {
                            'X-CSRF-TOKEN': csrfToken,
                            'Accept': 'application/json',
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: formData
                    });
                    const data = await res.json().catch(() => ({}));
                    if (res.ok && data.success) {
                        successCount++;
                    } else {
                        errors.push(file.name + ': ' + (data.message || 'Upload failed (HTTP ' + res.status + ')'));
                    }
                } catch (err) {
                    errors.push(file.name + ': Network error');
                }
            }

            if (errors.length === 0) {
                statusBox.innerHTML = '<div class="alert alert-success border-0 py-2 px-3 small mb-0"><i class="bi bi-check-circle-fill me-2"></i>Uploaded ' + successCount + ' file(s) successfully. Refreshing gallery...</div>';
                setTimeout(() => window.location.reload(), 600);
            } else {
                statusBox.innerHTML = '<div class="alert alert-danger border-0 py-2 px-3 small mb-0">' + errors.join('<br>') + '</div>';
                if (successCount > 0) {
                    setTimeout(() => window.location.reload(), 1500);
                }
            }
        }

        if (browseBtn && fileInput) {
            browseBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                fileInput.click();
            });
        }

        if (dropZone && fileInput) {
            dropZone.addEventListener('click', () => fileInput.click());
            dropZone.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInput.click();
                }
            });
            dropZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropZone.classList.add('is-dragover');
            });
            dropZone.addEventListener('dragleave', () => {
                dropZone.classList.remove('is-dragover');
            });
            dropZone.addEventListener('drop', (e) => {
                e.preventDefault();
                dropZone.classList.remove('is-dragover');
                if (e.dataTransfer?.files?.length) {
                    uploadFiles(e.dataTransfer.files);
                }
            });
            fileInput.addEventListener('change', () => {
                if (fileInput.files?.length) {
                    uploadFiles(fileInput.files);
                }
            });
        }

        // Gallery Filter & Search
        let activeKind = 'all';
        const filterBtns = document.querySelectorAll('[data-media-filter]');
        const searchInput = document.getElementById('mediaGallerySearch');
        const items = document.querySelectorAll('.media-gallery-col');
        const emptyNotice = document.getElementById('mediaFilterEmpty');

        function applyGalleryFilter() {
            const q = (searchInput?.value || '').trim().toLowerCase();
            let shown = 0;
            items.forEach(col => {
                const kindOk = activeKind === 'all' || col.getAttribute('data-media-kind') === activeKind;
                const nameOk = !q || (col.getAttribute('data-media-name') || '').includes(q);
                const visible = kindOk && nameOk;
                col.classList.toggle('d-none', !visible);
                if (visible) shown++;
            });
            if (emptyNotice) {
                emptyNotice.classList.toggle('d-none', shown > 0);
            }
        }

        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                activeKind = btn.getAttribute('data-media-filter');
                filterBtns.forEach(b => {
                    const active = b === btn;
                    b.classList.toggle('active', active);
                    b.classList.toggle('btn-primary', active);
                    b.classList.toggle('btn-outline-primary', !active);
                });
                applyGalleryFilter();
            });
        });

        if (searchInput) {
            searchInput.addEventListener('input', applyGalleryFilter);
        }
    });
</script>
@endsection
