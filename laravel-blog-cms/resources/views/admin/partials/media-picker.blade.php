<!-- Media Gallery Picker Modal -->
<div class="modal fade" id="postGalleryModal" tabindex="-1" aria-labelledby="postGalleryModalTitle" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow">
            <div class="modal-header">
                <h5 class="modal-title fw-bold" id="postGalleryModalTitle"><i class="bi bi-images text-primary me-2"></i>Select Image from Gallery</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <input type="search" id="galleryPickerSearch" class="form-control form-control-sm rounded-pill px-3" placeholder="Search uploaded images..." style="max-width: 260px;">
                    <div>
                        <input type="file" id="galleryModalUploadInput" class="d-none" accept="image/*">
                        <button type="button" class="btn btn-sm btn-primary rounded-pill px-3" id="galleryModalUploadBtn">
                            <i class="bi bi-cloud-arrow-up me-1"></i> Upload New Image
                        </button>
                    </div>
                </div>
                <div id="galleryPickerStatus" class="small mb-2 d-none"></div>
                <div id="galleryPickerGrid" class="row g-3">
                    <div class="col-12 text-center py-4 text-muted small">Loading gallery...</div>
                </div>
            </div>
        </div>
    </div>
</div>

<script>
    document.addEventListener("DOMContentLoaded", function () {
        const featuredInput = document.getElementById('featured_image');
        const previewWrap = document.getElementById('featured_image_preview_wrap');
        const previewImg = document.getElementById('featured_image_preview');
        const uploadBtn = document.getElementById('featuredImageUploadBtn');
        const uploadInput = document.getElementById('featuredImageFileInput');
        const cropPreviewBtn = document.getElementById('featuredImageCropBtn');
        const uploadStatus = document.getElementById('featuredImageUploadStatus');

        const galleryModal = document.getElementById('postGalleryModal');
        const galleryGrid = document.getElementById('galleryPickerGrid');
        const gallerySearch = document.getElementById('galleryPickerSearch');
        const galleryModalUploadBtn = document.getElementById('galleryModalUploadBtn');
        const galleryModalUploadInput = document.getElementById('galleryModalUploadInput');
        const galleryPickerStatus = document.getElementById('galleryPickerStatus');

        const uploadUrl = "{{ route('admin.media.store') }}";
        const galleryUrl = "{{ route('admin.media.gallery') }}";
        const csrfToken = "{{ csrf_token() }}";

        function setFeaturedImage(url) {
            if (!featuredInput) return;
            featuredInput.value = url;
            updateFeaturedPreview(url);
        }

        function updateFeaturedPreview(url) {
            if (!previewWrap || !previewImg) return;
            const trimmed = (url || '').trim();
            if (trimmed) {
                previewImg.src = trimmed;
                previewWrap.classList.remove('d-none');
                if (cropPreviewBtn) cropPreviewBtn.classList.remove('d-none');
            } else {
                previewImg.src = '';
                previewWrap.classList.add('d-none');
                if (cropPreviewBtn) cropPreviewBtn.classList.add('d-none');
            }
        }

        if (featuredInput) {
            featuredInput.addEventListener('input', () => updateFeaturedPreview(featuredInput.value));
        }

        async function uploadSingleImage(file, statusEl) {
            const fd = new FormData();
            fd.append('file', file);
            if (statusEl) {
                statusEl.className = 'small text-primary mt-2';
                statusEl.textContent = 'Uploading ' + file.name + '...';
                statusEl.classList.remove('d-none');
            }
            const res = await fetch(uploadUrl, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': csrfToken,
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: fd
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.success || !data.media?.url) {
                throw new Error(data.message || 'Upload failed');
            }
            if (statusEl) {
                statusEl.className = 'small text-success mt-2';
                statusEl.textContent = 'Uploaded: ' + data.media.original_name;
            }
            return data.media;
        }

        if (uploadBtn && uploadInput) {
            uploadBtn.addEventListener('click', () => uploadInput.click());
            uploadInput.addEventListener('change', async () => {
                const file = uploadInput.files?.[0];
                if (!file) return;
                uploadInput.value = '';
                const doUpload = async (targetFile) => {
                    try {
                        const media = await uploadSingleImage(targetFile, uploadStatus);
                        setFeaturedImage(media.url);
                    } catch (err) {
                        if (uploadStatus) {
                            uploadStatus.className = 'small text-danger mt-2';
                            uploadStatus.textContent = err.message;
                            uploadStatus.classList.remove('d-none');
                        }
                    }
                };
                if (window.XivigImageCropper && window.XivigImageCropper.isRasterFile(file)) {
                    const isBanner = Boolean(document.getElementById('artworkEmptyPlaceholder'));
                    window.XivigImageCropper.open({
                        source: file,
                        fileName: file.name,
                        title: isBanner ? 'Crop Campaign Artwork' : 'Crop Featured Image',
                        aspectRatio: isBanner ? 2 : 16 / 9,
                        allowSkip: true,
                        confirmLabel: 'Crop & Upload',
                        onSkip: doUpload,
                        onConfirm: doUpload,
                    });
                } else {
                    await doUpload(file);
                }
            });
        }

        if (cropPreviewBtn) {
            cropPreviewBtn.addEventListener('click', () => {
                const currentUrl = (featuredInput?.value || '').trim();
                if (!currentUrl || !window.XivigImageCropper) return;
                const isBanner = Boolean(document.getElementById('artworkEmptyPlaceholder'));
                window.XivigImageCropper.open({
                    source: currentUrl,
                    fileName: isBanner ? 'campaign-artwork.webp' : 'featured-image.webp',
                    title: isBanner ? 'Crop Campaign Artwork' : 'Crop Featured Image',
                    aspectRatio: isBanner ? 2 : 16 / 9,
                    confirmLabel: 'Crop & Use Image',
                    async onConfirm(croppedFile) {
                        const media = await uploadSingleImage(croppedFile, uploadStatus);
                        setFeaturedImage(media.url);
                    },
                });
            });
        }

        async function loadGallery(search = '') {
            if (!galleryGrid) return;
            galleryGrid.innerHTML = '<div class="col-12 text-center py-4 text-muted small"><span class="spinner-border spinner-border-sm me-2"></span>Loading images...</div>';
            try {
                const params = new URLSearchParams({ type: 'image' });
                if (search) params.set('search', search);
                const res = await fetch(galleryUrl + '?' + params.toString(), {
                    headers: { 'Accept': 'application/json' }
                });
                const data = await res.json();
                const items = Array.isArray(data.items) ? data.items : [];
                if (items.length === 0) {
                    galleryGrid.innerHTML = '<div class="col-12 text-center py-4 text-muted small">No images found in gallery yet. Click "Upload New Image" above to add one.</div>';
                    return;
                }
                galleryGrid.innerHTML = '';
                items.forEach(item => {
                    const col = document.createElement('div');
                    col.className = 'col-6 col-sm-4 col-md-3';
                    const wrap = document.createElement('div');
                    wrap.className = 'position-relative h-100';
                    const card = document.createElement('button');
                    card.type = 'button';
                    card.className = 'btn p-0 w-100 text-start border rounded-3 overflow-hidden shadow-sm h-100';
                    card.innerHTML =
                        '<div style="height: 110px; overflow: hidden; background: rgba(148,163,184,0.1);">' +
                        '<img src="' + item.url.replace(/"/g, '&quot;') + '" alt="" class="w-100 h-100 object-fit-cover">' +
                        '</div>' +
                        '<div class="p-2 small text-truncate fw-semibold pe-4">' + (item.original_name || 'Image').replace(/</g, '&lt;') + '</div>';
                    card.addEventListener('click', () => {
                        setFeaturedImage(item.url);
                        if (window.bootstrap && window.bootstrap.Modal) {
                            window.bootstrap.Modal.getOrCreateInstance(galleryModal).hide();
                        }
                    });
                    const cropBadge = document.createElement('button');
                    cropBadge.type = 'button';
                    cropBadge.className = 'btn btn-sm btn-light border shadow-sm rounded-circle position-absolute top-0 end-0 m-1.5 d-inline-flex align-items-center justify-content-center';
                    cropBadge.style.cssText = 'width: 28px; height: 28px; padding: 0;';
                    cropBadge.title = 'Crop & Select';
                    cropBadge.innerHTML = '<i class="bi bi-crop text-primary" style="font-size: 0.78rem;"></i>';
                    cropBadge.addEventListener('click', (ev) => {
                        ev.stopPropagation();
                        if (!window.XivigImageCropper) return;
                        window.XivigImageCropper.open({
                            source: item.url,
                            fileName: item.original_name || 'gallery-crop.webp',
                            title: 'Crop Gallery Image',
                            aspectRatio: 16 / 9,
                            confirmLabel: 'Crop & Select',
                            async onConfirm(croppedFile) {
                                const media = await uploadSingleImage(croppedFile, uploadStatus);
                                setFeaturedImage(media.url);
                            },
                        });
                    });
                    wrap.appendChild(card);
                    wrap.appendChild(cropBadge);
                    col.appendChild(wrap);
                    galleryGrid.appendChild(col);
                });
            } catch (err) {
                galleryGrid.innerHTML = '<div class="col-12 text-center py-4 text-danger small">Unable to load gallery images.</div>';
            }
        }

        if (galleryModal) {
            galleryModal.addEventListener('shown.bs.modal', () => loadGallery(gallerySearch?.value || ''));
        }
        if (gallerySearch) {
            let timer = null;
            gallerySearch.addEventListener('input', () => {
                clearTimeout(timer);
                timer = setTimeout(() => loadGallery(gallerySearch.value.trim()), 200);
            });
        }
        if (galleryModalUploadBtn && galleryModalUploadInput) {
            galleryModalUploadBtn.addEventListener('click', () => galleryModalUploadInput.click());
            galleryModalUploadInput.addEventListener('change', async () => {
                const file = galleryModalUploadInput.files?.[0];
                if (!file) return;
                galleryModalUploadInput.value = '';
                const doModalUpload = async (targetFile) => {
                    try {
                        const media = await uploadSingleImage(targetFile, galleryPickerStatus);
                        setFeaturedImage(media.url);
                        await loadGallery(gallerySearch?.value || '');
                    } catch (err) {
                        if (galleryPickerStatus) {
                            galleryPickerStatus.className = 'small text-danger mb-2';
                            galleryPickerStatus.textContent = err.message;
                            galleryPickerStatus.classList.remove('d-none');
                        }
                    }
                };
                if (window.XivigImageCropper && window.XivigImageCropper.isRasterFile(file)) {
                    window.XivigImageCropper.open({
                        source: file,
                        fileName: file.name,
                        title: 'Crop Uploaded Image',
                        aspectRatio: 16 / 9,
                        allowSkip: true,
                        keepParentModalOpen: true,
                        confirmLabel: 'Crop & Upload',
                        onSkip: doModalUpload,
                        onConfirm: doModalUpload,
                    });
                } else {
                    await doModalUpload(file);
                }
            });
        }
    });
</script>
