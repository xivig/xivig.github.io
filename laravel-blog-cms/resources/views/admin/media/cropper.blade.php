@extends('layouts.admin')

@section('title', 'Image Cropper Studio')

@section('styles')
<style>
    .studio-crop-stage-wrap {
        height: 460px;
    }
    .studio-preview-rect {
        width: 160px;
        height: 90px;
        background-color: #f8fafc;
        background-image:
            linear-gradient(45deg, rgba(15, 23, 42, 0.05) 25%, transparent 25%),
            linear-gradient(-45deg, rgba(15, 23, 42, 0.05) 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, rgba(15, 23, 42, 0.05) 75%),
            linear-gradient(-45deg, transparent 75%, rgba(15, 23, 42, 0.05) 75%);
        background-size: 12px 12px;
        background-position: 0 0, 0 6px, 6px -6px, -6px 0;
    }
    .studio-preview-circle {
        width: 80px;
        height: 80px;
        background-color: #f8fafc;
    }
    [data-bs-theme="dark"] .studio-preview-rect,
    [data-bs-theme="dark"] .studio-preview-circle {
        background-color: #0f172a;
    }
    .cropper-toolbar-group {
        display: inline-flex;
        align-items: center;
        border: 1px solid rgba(148, 163, 184, 0.28);
        border-radius: 999px;
        overflow: hidden;
        background: var(--card-bg, #ffffff);
    }
    .cropper-toolbar-group .btn {
        border: 0;
        border-radius: 0;
        padding: 0.42rem 0.72rem;
        font-size: 0.82rem;
        color: var(--text-main, #0f172a);
        background: transparent;
    }
    .cropper-toolbar-group .btn:hover {
        background: rgba(64, 89, 232, 0.08);
        color: var(--elite-primary, #4059E8);
    }
    .cropper-toolbar-group .btn.active {
        background: var(--elite-primary, #4059E8);
        color: #ffffff;
    }
    .studio-rendered-result {
        min-height: 140px;
        background: rgba(148, 163, 184, 0.08);
    }
    .studio-rendered-result img {
        max-width: 100%;
        max-height: 220px;
        border-radius: 0.5rem;
        box-shadow: 0 6px 18px rgba(15, 23, 42, 0.14);
        object-fit: contain;
    }
    @media (max-width: 767.98px) {
        .studio-crop-stage-wrap {
            height: 320px;
        }
    }
</style>
@endsection

@section('content')
@php
    $initialUrl = $selectedMedia?->url
        ?? $recentImages->first()?->url
        ?? asset('assets/dashboard-banner.png');
    $initialName = $selectedMedia?->original_name
        ?? $recentImages->first()?->original_name
        ?? 'dashboard-banner.png';
    $initialMediaId = $selectedMedia?->id
        ?? $recentImages->first()?->id;
@endphp

<div class="row g-4">
    {{-- Header Studio Card --}}
    <div class="col-12">
        <div class="card card-box border-0 shadow-sm rounded-4 p-4">
            <div class="d-flex align-items-center justify-content-between flex-wrap gap-3">
                <div>
                    <div class="d-flex align-items-center gap-2 mb-1">
                        <h4 class="fw-bold mb-0 text-main fs-18">Elite Image Cropper Studio</h4>
                        <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill extra-small fw-bold px-2.5 py-0.5">Canvas Studio</span>
                    </div>
                    <p class="text-muted small mb-0">High-precision aspect ratio adjustments, rotation matrix, zoom canvas, and instant Media Library export.</p>
                </div>
                <div class="d-flex flex-wrap align-items-center gap-2">
                    <label class="btn btn-outline-primary btn-sm rounded-pill px-3.5 mb-0 cursor-pointer" for="studioInputImage">
                        <i class="bi bi-upload me-1.5"></i> Upload Image
                    </label>
                    <input type="file" class="d-none" id="studioInputImage" accept="image/jpeg,image/png,image/webp,image/avif">

                    @if($recentImages->count() > 0)
                        <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3.5" data-bs-toggle="modal" data-bs-target="#studioGalleryPickModal">
                            <i class="bi bi-images me-1.5"></i> From Media Library
                        </button>
                    @endif

                    <a href="{{ route('admin.media.index') }}" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
                        <i class="bi bi-arrow-left me-1"></i> Media Library
                    </a>

                    <button type="button" class="btn btn-primary btn-sm rounded-pill px-4 shadow-sm fw-semibold" id="studioTopCropBtn">
                        <i class="bi bi-crop me-1.5"></i> Crop &amp; Preview
                    </button>
                </div>
            </div>
        </div>
    </div>

    {{-- Left Interactive Canvas & Toolbar --}}
    <div class="col-xl-8 col-lg-7">
        <div class="card card-box border-0 shadow-sm rounded-4 p-4">
            <div class="xv-crop-stage-wrap studio-crop-stage-wrap mb-3" id="studioStageWrap">
                <canvas id="studioStageCanvas" class="xv-crop-stage-canvas"></canvas>
                <div class="xv-crop-box" id="studioCropBox" tabindex="0" aria-label="Studio crop selection box">
                    <span class="xv-crop-grid-line xv-crop-grid-h1"></span>
                    <span class="xv-crop-grid-line xv-crop-grid-h2"></span>
                    <span class="xv-crop-grid-line xv-crop-grid-v1"></span>
                    <span class="xv-crop-grid-line xv-crop-grid-v2"></span>
                    <span class="xv-crop-handle" data-handle="nw" title="Resize top-left"></span>
                    <span class="xv-crop-handle" data-handle="n"  title="Resize top"></span>
                    <span class="xv-crop-handle" data-handle="ne" title="Resize top-right"></span>
                    <span class="xv-crop-handle" data-handle="e"  title="Resize right"></span>
                    <span class="xv-crop-handle" data-handle="se" title="Resize bottom-right"></span>
                    <span class="xv-crop-handle" data-handle="s"  title="Resize bottom"></span>
                    <span class="xv-crop-handle" data-handle="sw" title="Resize bottom-left"></span>
                    <span class="xv-crop-handle" data-handle="w"  title="Resize left"></span>
                </div>
            </div>

            <div class="d-flex flex-column flex-md-row gap-3 align-items-md-center justify-content-between pt-3 border-top border-secondary border-opacity-10">
                <div class="d-flex flex-wrap gap-2 align-items-center">
                    <div class="cropper-toolbar-group shadow-2xs">
                        <button type="button" class="btn" id="studioZoomInBtn" title="Zoom In"><i class="bi bi-zoom-in"></i></button>
                        <button type="button" class="btn" id="studioZoomOutBtn" title="Zoom Out"><i class="bi bi-zoom-out"></i></button>
                        <button type="button" class="btn" id="studioRotateLeftBtn" title="Rotate -45°"><i class="bi bi-arrow-counterclockwise"></i></button>
                        <button type="button" class="btn" id="studioRotateRightBtn" title="Rotate +45°"><i class="bi bi-arrow-clockwise"></i></button>
                        <button type="button" class="btn" id="studioFlipXBtn" title="Flip Horizontal"><i class="bi bi-arrow-left-right"></i></button>
                        <button type="button" class="btn" id="studioFlipYBtn" title="Flip Vertical"><i class="bi bi-arrow-down-up"></i></button>
                        <button type="button" class="btn" id="studioResetBtn" title="Reset Frame"><i class="bi bi-arrow-repeat"></i></button>
                    </div>

                    <div class="cropper-toolbar-group shadow-2xs" id="studioAspectRatioGroup">
                        <button type="button" class="btn active fw-semibold" data-studio-aspect="1.7777777777777777">16:9</button>
                        <button type="button" class="btn fw-semibold" data-studio-aspect="1.3333333333333333">4:3</button>
                        <button type="button" class="btn fw-semibold" data-studio-aspect="1">1:1</button>
                        <button type="button" class="btn fw-semibold" data-studio-aspect="free">Free</button>
                    </div>
                </div>

                <div>
                    <button type="button" class="btn btn-primary btn-sm rounded-pill px-4 py-2 shadow-sm fw-bold d-inline-flex align-items-center" id="studioRenderBtn">
                        <i class="bi bi-scissors me-1.5"></i> Render Canvas
                    </button>
                </div>
            </div>
        </div>
    </div>

    {{-- Right Sidebar: Live Previews, Telemetry, Export --}}
    <div class="col-xl-4 col-lg-5">
        <div class="card card-box border-0 shadow-sm rounded-4 p-4 mb-4 text-center">
            <h6 class="fw-bold text-main mb-3 fs-14">Live Responsive Previews</h6>
            <div class="d-flex align-items-center justify-content-center gap-3 mb-2">
                <div>
                    <div class="studio-preview-rect rounded-3 overflow-hidden border border-secondary border-opacity-15 shadow-2xs mx-auto d-flex align-items-center justify-content-center">
                        <canvas id="studioPreviewRect" data-preview-w="160" data-preview-h="90" data-preview-fixed="true" width="160" height="90"></canvas>
                    </div>
                    <span class="text-muted extra-small d-block mt-1">160 &times; 90</span>
                </div>
                <div>
                    <div class="studio-preview-circle rounded-circle overflow-hidden border border-2 border-primary shadow-2xs mx-auto d-flex align-items-center justify-content-center">
                        <canvas id="studioPreviewCircle" data-preview-w="80" data-preview-h="80" data-preview-fixed="true" width="80" height="80"></canvas>
                    </div>
                    <span class="text-muted extra-small d-block mt-1">Circular</span>
                </div>
            </div>
        </div>

        <div class="card card-box border-0 shadow-sm rounded-4 p-4 mb-4">
            <h6 class="fw-bold text-main mb-3 fs-14">Boundary Telemetry</h6>
            <div class="row g-2 font-monospace extra-small">
                <div class="col-6">
                    <label class="form-label text-muted mb-1" for="studioDataX">X (px)</label>
                    <input type="text" class="form-control form-control-sm" id="studioDataX" readonly>
                </div>
                <div class="col-6">
                    <label class="form-label text-muted mb-1" for="studioDataY">Y (px)</label>
                    <input type="text" class="form-control form-control-sm" id="studioDataY" readonly>
                </div>
                <div class="col-6">
                    <label class="form-label text-muted mb-1" for="studioDataWidth">Width (px)</label>
                    <input type="text" class="form-control form-control-sm" id="studioDataWidth" readonly>
                </div>
                <div class="col-6">
                    <label class="form-label text-muted mb-1" for="studioDataHeight">Height (px)</label>
                    <input type="text" class="form-control form-control-sm" id="studioDataHeight" readonly>
                </div>
                <div class="col-12">
                    <label class="form-label text-muted mb-1" for="studioDataRotate">Rotation Angle</label>
                    <input type="text" class="form-control form-control-sm" id="studioDataRotate" readonly>
                </div>
            </div>
        </div>

        <div class="card card-box border-0 shadow-sm rounded-4 p-4 text-center">
            <h6 class="fw-bold text-main mb-2 fs-14">Rendered Result</h6>
            <div id="studioCroppedResult" class="studio-rendered-result rounded-3 border border-secondary border-opacity-15 p-2 mb-3 d-flex align-items-center justify-content-center overflow-hidden">
                <span class="text-muted extra-small">Click &ldquo;Render Canvas&rdquo; to generate export</span>
            </div>

            <div class="d-grid gap-2">
                @if($canManageMedia)
                    <div class="btn-group w-100" role="group">
                        <button type="button" class="btn btn-primary btn-sm rounded-pill fw-semibold" id="studioSaveCopyBtn">
                            <i class="bi bi-cloud-arrow-up me-1"></i> Save to Media Library
                        </button>
                    </div>
                    <button type="button" class="btn btn-outline-warning btn-sm w-100 rounded-pill fw-semibold {{ $initialMediaId ? '' : 'd-none' }}" id="studioReplaceOriginalBtn">
                        <i class="bi bi-arrow-repeat me-1"></i> Replace Original Asset
                    </button>
                @endif
                <a href="#" id="studioDownloadLink" download="cropped-image.webp" class="btn btn-outline-success btn-sm w-100 rounded-pill fw-semibold">
                    <i class="bi bi-download me-1.5"></i> Download Cropped Image
                </a>
            </div>
            <div id="studioActionStatus" class="small mt-2 d-none"></div>
        </div>
    </div>
</div>

@if($recentImages->count() > 0)
<div class="modal fade" id="studioGalleryPickModal" tabindex="-1" aria-labelledby="studioGalleryPickTitle" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow rounded-4">
            <div class="modal-header">
                <h5 class="modal-title fw-bold" id="studioGalleryPickTitle"><i class="bi bi-images text-primary me-2"></i>Load Asset into Cropper Studio</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <div class="row g-3">
                    @foreach($recentImages as $img)
                        <div class="col-6 col-sm-4 col-md-3">
                            <button type="button"
                                    class="btn p-0 w-100 text-start border rounded-3 overflow-hidden shadow-sm h-100 studio-pick-media-btn"
                                    data-media-id="{{ $img->id }}"
                                    data-media-url="{{ $img->url }}"
                                    data-media-name="{{ $img->original_name }}">
                                <div style="height: 110px; overflow: hidden; background: rgba(148,163,184,0.1);">
                                    <img src="{{ $img->url }}" alt="{{ $img->original_name }}" class="w-100 h-100 object-fit-cover">
                                </div>
                                <div class="p-2 small text-truncate fw-semibold">{{ $img->original_name }}</div>
                            </button>
                        </div>
                    @endforeach
                </div>
            </div>
        </div>
    </div>
</div>
@endif
@endsection

@section('scripts')
<script>
document.addEventListener('DOMContentLoaded', async function () {
    if (!window.XivigCropCore) return;

    const stage = window.XivigCropCore.createStage({
        stageWrap: document.getElementById('studioStageWrap'),
        stageCanvas: document.getElementById('studioStageCanvas'),
        cropBox: document.getElementById('studioCropBox'),
        previews: [
            document.getElementById('studioPreviewRect'),
            document.getElementById('studioPreviewCircle'),
        ],
        onUpdate(tele, st) {
            document.getElementById('studioDataX').value = tele.x;
            document.getElementById('studioDataY').value = tele.y;
            document.getElementById('studioDataWidth').value = tele.natW;
            document.getElementById('studioDataHeight').value = tele.natH;
            document.getElementById('studioDataRotate').value = tele.rotate + '°';

            const circleBtn = document.getElementById('studioFlipXBtn');
            if (circleBtn) circleBtn.classList.toggle('active', st.flipX === -1);
            const flipYBtn = document.getElementById('studioFlipYBtn');
            if (flipYBtn) flipYBtn.classList.toggle('active', st.flipY === -1);
        },
    });

    let activeMediaId = @json($initialMediaId);
    let lastExport = null;

    const storeUrl = @json(route('admin.media.store'));
    const cropReplaceTemplate = @json(url('/admin/media/__ID__/crop'));
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

    const statusEl = document.getElementById('studioActionStatus');
    const resultEl = document.getElementById('studioCroppedResult');
    const downloadEl = document.getElementById('studioDownloadLink');
    const replaceBtn = document.getElementById('studioReplaceOriginalBtn');
    const saveCopyBtn = document.getElementById('studioSaveCopyBtn');

    function setStatus(msg, cls = 'text-muted') {
        if (!statusEl) return;
        statusEl.className = 'small mt-2 ' + cls;
        statusEl.textContent = msg;
        statusEl.classList.toggle('d-none', !msg);
    }

    stage.state.aspectRatio = 16 / 9;
    try {
        await stage.loadSource(@json($initialUrl), @json($initialName));
    } catch (e) {
        setStatus('Could not load initial studio image.', 'text-danger');
    }

    document.getElementById('studioZoomInBtn')?.addEventListener('click', () => stage.zoomBy(0.12));
    document.getElementById('studioZoomOutBtn')?.addEventListener('click', () => stage.zoomBy(-0.12));
    document.getElementById('studioRotateLeftBtn')?.addEventListener('click', () => stage.rotateBy(-45, true));
    document.getElementById('studioRotateRightBtn')?.addEventListener('click', () => stage.rotateBy(45, true));
    document.getElementById('studioFlipXBtn')?.addEventListener('click', () => stage.toggleFlipX());
    document.getElementById('studioFlipYBtn')?.addEventListener('click', () => stage.toggleFlipY());
    document.getElementById('studioResetBtn')?.addEventListener('click', () => stage.reset());

    document.querySelectorAll('#studioAspectRatioGroup [data-studio-aspect]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#studioAspectRatioGroup [data-studio-aspect]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const raw = btn.getAttribute('data-studio-aspect');
            stage.setAspectRatio(raw === 'free' ? null : parseFloat(raw));
        });
    });

    async function renderStudioExport() {
        const res = await stage.exportBlob('image/webp', 0.90);
        lastExport = res;
        if (resultEl) {
            resultEl.innerHTML = '';
            const previewImg = document.createElement('img');
            previewImg.src = res.dataUrl;
            previewImg.alt = 'Rendered Cropped Result';
            resultEl.appendChild(previewImg);
        }
        if (downloadEl) {
            downloadEl.href = res.dataUrl;
            downloadEl.download = res.file.name;
        }
        if (window.cmsToast) {
            window.cmsToast('Rendered ' + res.width + '×' + res.height + ' px cropped image.', 'success', 2200);
        }
        return res;
    }

    document.getElementById('studioRenderBtn')?.addEventListener('click', renderStudioExport);
    document.getElementById('studioTopCropBtn')?.addEventListener('click', renderStudioExport);

    downloadEl?.addEventListener('click', async (e) => {
        if (!lastExport || downloadEl.getAttribute('href') === '#') {
            e.preventDefault();
            await renderStudioExport();
            if (downloadEl.getAttribute('href') !== '#') downloadEl.click();
        }
    });

    document.getElementById('studioInputImage')?.addEventListener('change', async function () {
        const file = this.files?.[0];
        if (!file) return;
        activeMediaId = null;
        if (replaceBtn) replaceBtn.classList.add('d-none');
        lastExport = null;
        try {
            await stage.loadSource(file, file.name);
            setStatus('Loaded local image: ' + file.name, 'text-primary');
        } catch (err) {
            setStatus(err.message || 'Unable to load image.', 'text-danger');
        } finally {
            this.value = '';
        }
    });

    document.querySelectorAll('.studio-pick-media-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-media-id');
            const url = btn.getAttribute('data-media-url');
            const name = btn.getAttribute('data-media-name');
            activeMediaId = id ? parseInt(id, 10) : null;
            if (replaceBtn) replaceBtn.classList.toggle('d-none', !activeMediaId);
            lastExport = null;
            await stage.loadSource(url, name);
            const modalEl = document.getElementById('studioGalleryPickModal');
            if (modalEl && window.bootstrap?.Modal) {
                window.bootstrap.Modal.getOrCreateInstance(modalEl).hide();
            }
            setStatus('Loaded gallery asset: ' + name, 'text-primary');
        });
    });

    async function uploadStudioAsset(replaceOriginal) {
        const res = lastExport || await renderStudioExport();
        const fd = new FormData();
        fd.append('file', res.file);
        if (replaceOriginal && activeMediaId) {
            fd.append('mode', 'replace');
        }

        const endpoint = (replaceOriginal && activeMediaId)
            ? cropReplaceTemplate.replace('__ID__', String(activeMediaId))
            : storeUrl;

        setStatus('Saving to Media Library...', 'text-primary');
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'X-CSRF-TOKEN': csrfToken,
                'Accept': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            body: fd,
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Save failed.');
        }

        if (data.media?.id) {
            activeMediaId = data.media.id;
            if (replaceBtn) replaceBtn.classList.remove('d-none');
        }
        setStatus('Saved to Media Library: ' + (data.media?.original_name || res.file.name), 'text-success fw-semibold');
        if (window.cmsToast) {
            window.cmsToast(replaceOriginal ? 'Original media asset updated.' : 'Cropped copy saved to Media Library.', 'success', 2600);
        }
    }

    saveCopyBtn?.addEventListener('click', async () => {
        saveCopyBtn.disabled = true;
        try {
            await uploadStudioAsset(false);
        } catch (err) {
            setStatus(err.message || 'Failed to save cropped asset.', 'text-danger');
        } finally {
            saveCopyBtn.disabled = false;
        }
    });

    replaceBtn?.addEventListener('click', async () => {
        if (!activeMediaId) return;
        replaceBtn.disabled = true;
        try {
            await uploadStudioAsset(true);
        } catch (err) {
            setStatus(err.message || 'Failed to replace original asset.', 'text-danger');
        } finally {
            replaceBtn.disabled = false;
        }
    });
});
</script>
@endsection
