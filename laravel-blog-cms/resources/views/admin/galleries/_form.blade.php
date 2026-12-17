@php
    $editing = isset($gallery) && $gallery->exists;
    $initialItems = old('items');
    if (!is_array($initialItems)) {
        $initialItems = $editing
            ? $gallery->items->map(fn ($item) => [
                'media_id' => $item->media_id,
                'image_url' => $item->image_url,
                'title' => $item->title ?? '',
                'caption' => $item->caption ?? '',
                'link_url' => $item->link_url ?? '',
            ])->values()->all()
            : [];
    }
    $coverValue = old('cover_image', $editing ? ($gallery->cover_image ?? '') : '');
@endphp

<div class="row g-4">
    {{-- Left: Gallery Metadata --}}
    <div class="col-lg-4">
        <div class="card card-box border-0 shadow-sm rounded-4 p-4 mb-4">
            <h5 class="fw-bold text-main mb-3"><i class="bi bi-sliders text-primary me-2"></i>Gallery Details</h5>

            <div class="mb-3">
                <label for="galleryTitleInput" class="form-label extra-small fw-bold text-uppercase text-muted">Gallery Title</label>
                <input type="text"
                       id="galleryTitleInput"
                       name="title"
                       class="form-control rounded-3"
                       value="{{ old('title', $editing ? $gallery->title : '') }}"
                       required
                       placeholder="e.g. Architecture &amp; Design Showcase">
            </div>

            <div class="mb-3">
                <label for="gallerySlugInput" class="form-label extra-small fw-bold text-uppercase text-muted">URL Slug</label>
                <div class="input-group input-group-sm">
                    <span class="input-group-text text-muted">/galleries/</span>
                    <input type="text"
                           id="gallerySlugInput"
                           name="slug"
                           class="form-control font-monospace"
                           value="{{ old('slug', $editing ? $gallery->slug : '') }}"
                           placeholder="auto-generated-from-title">
                </div>
            </div>

            <div class="row g-2 mb-3">
                <div class="col-6">
                    <label for="galleryCategorySelect" class="form-label extra-small fw-bold text-uppercase text-muted">Category</label>
                    <select id="galleryCategorySelect" name="category" class="form-select rounded-3">
                        @foreach($categories as $cat)
                            <option value="{{ $cat }}" {{ old('category', $editing ? $gallery->category : 'UI Design') === $cat ? 'selected' : '' }}>{{ $cat }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="col-6">
                    <label for="galleryLayoutSelect" class="form-label extra-small fw-bold text-uppercase text-muted">Display Layout</label>
                    <select id="galleryLayoutSelect" name="layout" class="form-select rounded-3">
                        @foreach($layouts as $key => $label)
                            <option value="{{ $key }}" {{ old('layout', $editing ? $gallery->layout : 'grid') === $key ? 'selected' : '' }}>{{ $label }}</option>
                        @endforeach
                    </select>
                </div>
            </div>

            <div class="mb-3">
                <label for="galleryDescriptionInput" class="form-label extra-small fw-bold text-uppercase text-muted">Description</label>
                <textarea id="galleryDescriptionInput"
                          name="description"
                          rows="3"
                          class="form-control rounded-3"
                          placeholder="Optional summary displayed above the public gallery...">{{ old('description', $editing ? $gallery->description : '') }}</textarea>
            </div>

            <div class="row g-2 mb-3">
                <div class="col-7">
                    <label for="galleryStatusSelect" class="form-label extra-small fw-bold text-uppercase text-muted">Status</label>
                    <select id="galleryStatusSelect" name="status" class="form-select rounded-3">
                        <option value="published" {{ old('status', $editing ? $gallery->status : 'published') === 'published' ? 'selected' : '' }}>Published</option>
                        <option value="draft" {{ old('status', $editing ? $gallery->status : 'published') === 'draft' ? 'selected' : '' }}>Draft</option>
                    </select>
                </div>
                <div class="col-5 d-flex align-items-end pb-1">
                    <div class="form-check form-switch mb-0">
                        <input class="form-check-input" type="checkbox" id="galleryFeaturedSwitch" name="is_featured" value="1" {{ old('is_featured', $editing ? $gallery->is_featured : false) ? 'checked' : '' }}>
                        <label class="form-check-label small fw-semibold" for="galleryFeaturedSwitch">Featured</label>
                    </div>
                </div>
            </div>

            <div class="mb-2">
                <label for="galleryCoverInput" class="form-label extra-small fw-bold text-uppercase text-muted">Cover Image URL</label>
                <div class="input-group input-group-sm">
                    <input type="text"
                           id="galleryCoverInput"
                           name="cover_image"
                           class="form-control"
                           value="{{ $coverValue }}"
                           placeholder="Auto-uses first asset if blank">
                    <button type="button" class="btn btn-outline-secondary" id="galleryCoverUploadBtn" title="Upload &amp; Crop Cover">
                        <i class="bi bi-cloud-arrow-up"></i>
                    </button>
                    <button type="button" class="btn btn-outline-primary {{ $coverValue ? '' : 'd-none' }}" id="galleryCoverCropBtn" title="Crop Cover">
                        <i class="bi bi-crop"></i>
                    </button>
                </div>
                <input type="file" id="galleryCoverFileInput" class="d-none" accept="image/jpeg,image/png,image/webp,image/avif">
                <div id="galleryCoverPreviewWrap" class="mt-2 {{ $coverValue ? '' : 'd-none' }}">
                    <img id="galleryCoverPreview" src="{{ $coverValue }}" alt="Gallery cover preview" class="img-fluid rounded-3 border w-100 object-fit-cover" style="max-height: 140px;">
                </div>
            </div>
        </div>

        <div class="d-grid gap-2">
            <button type="submit" class="btn btn-primary rounded-pill py-2.5 fw-bold shadow-sm">
                <i class="bi bi-check2-circle me-1" aria-hidden="true"></i> {{ $editing ? 'Save Gallery Changes' : 'Create Gallery' }}
            </button>
            <a href="{{ route('admin.galleries.index') }}" class="btn btn-outline-secondary rounded-pill py-2 fw-semibold">
                Back to Galleries
            </a>
        </div>
    </div>

    {{-- Right: Gallery Assets Composer --}}
    <div class="col-lg-8">
        <div class="card card-box border-0 shadow-sm rounded-4 p-4">
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-3 border-bottom border-secondary border-opacity-10">
                <div>
                    <h5 class="fw-bold text-main mb-0"><i class="bi bi-images text-primary me-2"></i>Gallery Assets</h5>
                    <div class="text-muted extra-small">Add images from your Media Library, upload with optional crop, reorder, or add captions.</div>
                </div>
                <div class="d-flex flex-wrap gap-2">
                    <input type="file" id="galleryAssetFileInput" class="d-none" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif">
                    <button type="button" class="btn btn-primary btn-sm rounded-pill px-3" id="galleryUploadAssetBtn">
                        <i class="bi bi-cloud-arrow-up me-1"></i> Upload Images
                    </button>
                    <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3" data-bs-toggle="modal" data-bs-target="#galleryMediaLibraryModal">
                        <i class="bi bi-collection me-1"></i> Media Library
                    </button>
                </div>
            </div>

            {{-- Quick Add URL Bar --}}
            <div class="input-group input-group-sm mb-3">
                <input type="text" id="galleryQuickUrlInput" class="form-control rounded-start-pill ps-3" placeholder="Or paste an image URL (/media-storage/uploads/...) and click Add">
                <button type="button" class="btn btn-outline-secondary rounded-end-pill px-3 fw-semibold" id="galleryQuickUrlAddBtn">
                    <i class="bi bi-plus-lg me-1"></i> Add URL
                </button>
            </div>

            <div id="galleryUploadFeedback" class="small mb-3 d-none"></div>

            <div class="row g-3" id="galleryItemsGrid"></div>

            <div id="galleryItemsEmpty" class="text-center py-5 border border-dashed rounded-4 bg-body-tertiary {{ count($initialItems) > 0 ? 'd-none' : '' }}">
                <i class="bi bi-images text-muted opacity-50 d-block mb-2" style="font-size: 2.5rem;"></i>
                <h6 class="fw-bold text-main mb-1">No assets added yet</h6>
                <p class="text-muted small mb-0">Upload images, crop them interactively, or select photos from the Media Library.</p>
            </div>
        </div>
    </div>
</div>

{{-- Media Library Multi-Select Modal --}}
<div class="modal fade" id="galleryMediaLibraryModal" tabindex="-1" aria-labelledby="galleryMediaLibraryTitle" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow rounded-4">
            <div class="modal-header">
                <h5 class="modal-title fw-bold" id="galleryMediaLibraryTitle"><i class="bi bi-images text-primary me-2"></i>Add Assets from Media Library</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
                    <input type="search" id="galleryLibSearchInput" class="form-control form-control-sm rounded-pill px-3" placeholder="Search uploaded images..." style="max-width: 260px;">
                    <span class="extra-small text-muted">Click any image to add it to this gallery</span>
                </div>
                <div id="galleryLibGrid" class="row g-3">
                    @forelse($mediaImages as $mediaImg)
                        <div class="col-6 col-sm-4 col-md-3 gallery-lib-col" data-lib-name="{{ strtolower($mediaImg->original_name) }}">
                            <button type="button"
                                    class="btn p-0 w-100 text-start border rounded-3 overflow-hidden shadow-sm h-100 gallery-lib-pick-btn"
                                    data-media-id="{{ $mediaImg->id }}"
                                    data-image-url="{{ $mediaImg->url }}"
                                    data-image-title="{{ pathinfo($mediaImg->original_name, PATHINFO_FILENAME) }}">
                                <div style="height: 110px; overflow: hidden; background: rgba(148,163,184,0.1);">
                                    <img src="{{ $mediaImg->url }}" alt="{{ $mediaImg->original_name }}" class="w-100 h-100 object-fit-cover">
                                </div>
                                <div class="p-2 small text-truncate fw-semibold">{{ $mediaImg->original_name }}</div>
                            </button>
                        </div>
                    @empty
                        <div class="col-12 text-center py-4 text-muted small">
                            No images in Media Library yet. Use <strong>Upload Images</strong> to add assets directly.
                        </div>
                    @endforelse
                </div>
            </div>
        </div>
    </div>
</div>

<script>
document.addEventListener('DOMContentLoaded', function () {
    const titleInput = document.getElementById('galleryTitleInput');
    const slugInput = document.getElementById('gallerySlugInput');
    const coverInput = document.getElementById('galleryCoverInput');
    const coverPreview = document.getElementById('galleryCoverPreview');
    const coverPreviewWrap = document.getElementById('galleryCoverPreviewWrap');
    const coverUploadBtn = document.getElementById('galleryCoverUploadBtn');
    const coverCropBtn = document.getElementById('galleryCoverCropBtn');
    const coverFileInput = document.getElementById('galleryCoverFileInput');

    const itemsGrid = document.getElementById('galleryItemsGrid');
    const itemsEmpty = document.getElementById('galleryItemsEmpty');
    const uploadAssetBtn = document.getElementById('galleryUploadAssetBtn');
    const assetFileInput = document.getElementById('galleryAssetFileInput');
    const uploadFeedback = document.getElementById('galleryUploadFeedback');
    const quickUrlInput = document.getElementById('galleryQuickUrlInput');
    const quickUrlAddBtn = document.getElementById('galleryQuickUrlAddBtn');

    const uploadEndpoint = @json(route('admin.media.store'));
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

    let slugManuallyEdited = Boolean(slugInput?.value?.trim());
    if (slugInput) {
        slugInput.addEventListener('input', () => {
            slugManuallyEdited = slugInput.value.trim().length > 0;
        });
    }
    if (titleInput && slugInput) {
        titleInput.addEventListener('input', () => {
            if (!slugManuallyEdited) {
                slugInput.value = titleInput.value
                    .toLowerCase()
                    .trim()
                    .replace(/[^a-z0-9\s-]/g, '')
                    .replace(/\s+/g, '-')
                    .replace(/-+/g, '-');
            }
        });
    }

    function updateCoverPreview(url) {
        const val = (url || '').trim();
        if (coverPreview && coverPreviewWrap) {
            if (val) {
                coverPreview.src = val;
                coverPreviewWrap.classList.remove('d-none');
            } else {
                coverPreview.src = '';
                coverPreviewWrap.classList.add('d-none');
            }
        }
        if (coverCropBtn) coverCropBtn.classList.toggle('d-none', !val);
    }
    coverInput?.addEventListener('input', () => updateCoverPreview(coverInput.value));

    async function uploadMediaFile(file) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch(uploadEndpoint, {
            method: 'POST',
            headers: {
                'X-CSRF-TOKEN': csrfToken,
                'Accept': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            body: fd,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success || !data.media?.url) {
            throw new Error(data.message || 'Upload failed.');
        }
        return data.media;
    }

    coverUploadBtn?.addEventListener('click', () => coverFileInput?.click());
    coverFileInput?.addEventListener('change', async function () {
        const file = this.files?.[0];
        this.value = '';
        if (!file) return;
        const applyCoverUpload = async (targetFile) => {
            const media = await uploadMediaFile(targetFile);
            if (coverInput) coverInput.value = media.url;
            updateCoverPreview(media.url);
        };
        if (window.XivigImageCropper && window.XivigImageCropper.isRasterFile(file)) {
            window.XivigImageCropper.open({
                source: file,
                fileName: file.name,
                title: 'Crop Gallery Cover Image',
                aspectRatio: 16 / 9,
                allowSkip: true,
                confirmLabel: 'Crop & Set Cover',
                onSkip: applyCoverUpload,
                onConfirm: applyCoverUpload,
            });
        } else {
            await applyCoverUpload(file);
        }
    });

    coverCropBtn?.addEventListener('click', () => {
        const src = (coverInput?.value || '').trim();
        if (!src || !window.XivigImageCropper) return;
        window.XivigImageCropper.open({
            source: src,
            fileName: 'gallery-cover.webp',
            title: 'Crop Gallery Cover',
            aspectRatio: 16 / 9,
            confirmLabel: 'Apply Cover Crop',
            async onConfirm(croppedFile) {
                const media = await uploadMediaFile(croppedFile);
                if (coverInput) coverInput.value = media.url;
                updateCoverPreview(media.url);
            },
        });
    });

    let items = @json($initialItems);

    function setFeedback(msg, cls = 'text-primary') {
        if (!uploadFeedback) return;
        uploadFeedback.className = 'small mb-3 ' + cls;
        uploadFeedback.textContent = msg;
        uploadFeedback.classList.toggle('d-none', !msg);
    }

    function syncCoverFallback() {
        if (coverInput && !coverInput.value.trim() && items.length > 0) {
            coverInput.value = items[0].image_url;
            updateCoverPreview(items[0].image_url);
        }
    }

    function escapeAttr(val) {
        return String(val ?? '')
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function renderItems() {
        itemsGrid.innerHTML = '';
        itemsEmpty.classList.toggle('d-none', items.length > 0);

        items.forEach((item, idx) => {
            const col = document.createElement('div');
            col.className = 'col-md-6';

            col.innerHTML =
                '<div class="border rounded-4 p-3 h-100 bg-body-tertiary bg-opacity-50 d-flex flex-column gap-2">' +
                    '<input type="hidden" name="items[' + idx + '][media_id]" value="' + escapeAttr(item.media_id || '') + '">' +
                    '<input type="hidden" name="items[' + idx + '][image_url]" value="' + escapeAttr(item.image_url) + '">' +
                    '<div class="position-relative rounded-3 overflow-hidden border bg-white" style="height: 150px;">' +
                        '<img src="' + escapeAttr(item.image_url) + '" alt="" class="w-100 h-100 object-fit-cover">' +
                        '<div class="position-absolute top-0 start-0 end-0 p-2 d-flex justify-content-between align-items-center" style="background: linear-gradient(180deg, rgba(15,23,42,0.55), transparent);">' +
                            '<span class="badge bg-dark bg-opacity-75 rounded-pill extra-small">#' + (idx + 1) + '</span>' +
                            '<div class="btn-group btn-group-sm">' +
                                '<button type="button" class="btn btn-light btn-sm py-0 px-1.5" data-move-up="' + idx + '" title="Move Left" ' + (idx === 0 ? 'disabled' : '') + '><i class="bi bi-arrow-left"></i></button>' +
                                '<button type="button" class="btn btn-light btn-sm py-0 px-1.5" data-move-down="' + idx + '" title="Move Right" ' + (idx === items.length - 1 ? 'disabled' : '') + '><i class="bi bi-arrow-right"></i></button>' +
                                '<button type="button" class="btn btn-light btn-sm py-0 px-1.5" data-crop-idx="' + idx + '" title="Crop Asset"><i class="bi bi-crop text-primary"></i></button>' +
                                '<button type="button" class="btn btn-light btn-sm py-0 px-1.5" data-cover-idx="' + idx + '" title="Use as Cover"><i class="bi bi-star text-warning"></i></button>' +
                                '<button type="button" class="btn btn-light btn-sm py-0 px-1.5" data-remove-idx="' + idx + '" title="Remove"><i class="bi bi-trash3 text-danger"></i></button>' +
                            '</div>' +
                        '</div>' +
                    '</div>' +
                    '<input type="text" class="form-control form-control-sm rounded-3" name="items[' + idx + '][title]" value="' + escapeAttr(item.title) + '" placeholder="Asset title (optional)" data-bind-field="title" data-bind-idx="' + idx + '">' +
                    '<input type="text" class="form-control form-control-sm rounded-3" name="items[' + idx + '][caption]" value="' + escapeAttr(item.caption) + '" placeholder="Short caption or subtitle..." data-bind-field="caption" data-bind-idx="' + idx + '">' +
                    '<input type="text" class="form-control form-control-sm rounded-3 font-monospace" name="items[' + idx + '][link_url]" value="' + escapeAttr(item.link_url) + '" placeholder="Optional destination URL (/posts/...)" data-bind-field="link_url" data-bind-idx="' + idx + '">' +
                '</div>';

            itemsGrid.appendChild(col);
        });

        itemsGrid.querySelectorAll('[data-bind-field]').forEach(inp => {
            inp.addEventListener('input', () => {
                const i = parseInt(inp.getAttribute('data-bind-idx'), 10);
                const f = inp.getAttribute('data-bind-field');
                if (items[i]) items[i][f] = inp.value;
            });
        });

        itemsGrid.querySelectorAll('[data-move-up]').forEach(btn => {
            btn.addEventListener('click', () => {
                const i = parseInt(btn.getAttribute('data-move-up'), 10);
                if (i > 0) {
                    [items[i - 1], items[i]] = [items[i], items[i - 1]];
                    renderItems();
                }
            });
        });

        itemsGrid.querySelectorAll('[data-move-down]').forEach(btn => {
            btn.addEventListener('click', () => {
                const i = parseInt(btn.getAttribute('data-move-down'), 10);
                if (i < items.length - 1) {
                    [items[i + 1], items[i]] = [items[i], items[i + 1]];
                    renderItems();
                }
            });
        });

        itemsGrid.querySelectorAll('[data-cover-idx]').forEach(btn => {
            btn.addEventListener('click', () => {
                const i = parseInt(btn.getAttribute('data-cover-idx'), 10);
                if (items[i] && coverInput) {
                    coverInput.value = items[i].image_url;
                    updateCoverPreview(items[i].image_url);
                    if (window.cmsToast) window.cmsToast('Gallery cover updated.', 'success', 1800);
                }
            });
        });

        itemsGrid.querySelectorAll('[data-remove-idx]').forEach(btn => {
            btn.addEventListener('click', () => {
                const i = parseInt(btn.getAttribute('data-remove-idx'), 10);
                items.splice(i, 1);
                renderItems();
            });
        });

        itemsGrid.querySelectorAll('[data-crop-idx]').forEach(btn => {
            btn.addEventListener('click', () => {
                const i = parseInt(btn.getAttribute('data-crop-idx'), 10);
                const target = items[i];
                if (!target || !window.XivigImageCropper) return;
                window.XivigImageCropper.open({
                    source: target.image_url,
                    fileName: (target.title || 'gallery-asset') + '.webp',
                    title: 'Crop Gallery Asset',
                    aspectRatio: null,
                    confirmLabel: 'Apply Cropped Image',
                    async onConfirm(croppedFile) {
                        const media = await uploadMediaFile(croppedFile);
                        items[i].media_id = media.id;
                        items[i].image_url = media.url;
                        renderItems();
                    },
                });
            });
        });
    }

    function appendAsset(entry) {
        items.push({
            media_id: entry.media_id || null,
            image_url: entry.image_url,
            title: entry.title || '',
            caption: entry.caption || '',
            link_url: entry.link_url || '',
        });
        syncCoverFallback();
        renderItems();
    }

    uploadAssetBtn?.addEventListener('click', () => assetFileInput?.click());
    assetFileInput?.addEventListener('change', async function () {
        const files = Array.from(this.files || []);
        this.value = '';
        if (!files.length) return;

        const uploadBatch = async (targetFiles) => {
            setFeedback('Uploading ' + targetFiles.length + ' image(s)...', 'text-primary');
            let uploaded = 0;
            for (const f of targetFiles) {
                try {
                    const media = await uploadMediaFile(f);
                    appendAsset({
                        media_id: media.id,
                        image_url: media.url,
                        title: (media.original_name || '').replace(/\.[^.]+$/, ''),
                    });
                    uploaded++;
                } catch (err) {
                    setFeedback(err.message || 'Upload error', 'text-danger');
                    return;
                }
            }
            setFeedback('Added ' + uploaded + ' uploaded image(s) to gallery.', 'text-success fw-semibold');
        };

        if (files.length === 1 && window.XivigImageCropper && window.XivigImageCropper.isRasterFile(files[0])) {
            window.XivigImageCropper.open({
                source: files[0],
                fileName: files[0].name,
                title: 'Crop Image Before Adding to Gallery',
                aspectRatio: 16 / 9,
                allowSkip: true,
                confirmLabel: 'Crop & Add Asset',
                onSkip: (orig) => uploadBatch([orig]),
                onConfirm: (cropped) => uploadBatch([cropped]),
            });
        } else {
            await uploadBatch(files);
        }
    });

    quickUrlAddBtn?.addEventListener('click', () => {
        const raw = (quickUrlInput?.value || '').trim();
        if (!raw) return;
        appendAsset({ image_url: raw, title: '' });
        quickUrlInput.value = '';
    });

    document.querySelectorAll('.gallery-lib-pick-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            appendAsset({
                media_id: btn.getAttribute('data-media-id'),
                image_url: btn.getAttribute('data-image-url'),
                title: btn.getAttribute('data-image-title') || '',
            });
            if (window.cmsToast) window.cmsToast('Added asset to gallery.', 'success', 1600);
        });
    });

    const libSearch = document.getElementById('galleryLibSearchInput');
    libSearch?.addEventListener('input', () => {
        const q = libSearch.value.trim().toLowerCase();
        document.querySelectorAll('.gallery-lib-col').forEach(col => {
            const name = col.getAttribute('data-lib-name') || '';
            col.classList.toggle('d-none', Boolean(q && !name.includes(q)));
        });
    });

    renderItems();
});
</script>
