{{-- Global Image Cropper Studio Core Engine & Modal --}}
<style>
    #xvCropperModal {
        padding: 0.75rem !important;
    }
    #xvCropperModal .modal-dialog {
        max-width: min(1020px, calc(100vw - 1.5rem));
        margin: 0.75rem auto;
    }
    .xv-crop-stage-wrap {
        position: relative;
        height: clamp(300px, 50vh, 440px);
        background-color: #0f172a;
        background-image:
            linear-gradient(45deg, rgba(255, 255, 255, 0.04) 25%, transparent 25%),
            linear-gradient(-45deg, rgba(255, 255, 255, 0.04) 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, rgba(255, 255, 255, 0.04) 75%),
            linear-gradient(-45deg, transparent 75%, rgba(255, 255, 255, 0.04) 75%);
        background-size: 20px 20px;
        background-position: 0 0, 0 10px, 10px -10px, -10px 0;
        border-radius: 1rem;
        overflow: hidden;
        user-select: none;
        touch-action: none;
        cursor: grab;
    }
    .xv-crop-stage-wrap.is-panning {
        cursor: grabbing;
    }
    .xv-crop-stage-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
    }
    .xv-crop-box {
        position: absolute;
        border: 2px solid #ffffff;
        box-shadow: 0 0 0 9999px rgba(15, 23, 42, 0.62);
        cursor: move;
        touch-action: none;
        z-index: 3;
    }
    .xv-crop-box.is-circle {
        border-radius: 50%;
    }
    .xv-crop-grid-line {
        position: absolute;
        background: rgba(255, 255, 255, 0.32);
        pointer-events: none;
    }
    .xv-crop-grid-h1 { left: 0; right: 0; top: 33.333%; height: 1px; }
    .xv-crop-grid-h2 { left: 0; right: 0; top: 66.666%; height: 1px; }
    .xv-crop-grid-v1 { top: 0; bottom: 0; left: 33.333%; width: 1px; }
    .xv-crop-grid-v2 { top: 0; bottom: 0; left: 66.666%; width: 1px; }
    .xv-crop-box.is-circle .xv-crop-grid-line {
        display: none;
    }
    .xv-crop-handle {
        position: absolute;
        width: 12px;
        height: 12px;
        background: #ffffff;
        border: 2px solid var(--elite-primary, #4059E8);
        border-radius: 3px;
        z-index: 4;
        touch-action: none;
    }
    .xv-crop-handle[data-handle="nw"] { top: -6px; left: -6px; cursor: nwse-resize; }
    .xv-crop-handle[data-handle="n"]  { top: -6px; left: calc(50% - 6px); cursor: ns-resize; }
    .xv-crop-handle[data-handle="ne"] { top: -6px; right: -6px; cursor: nesw-resize; }
    .xv-crop-handle[data-handle="e"]  { top: calc(50% - 6px); right: -6px; cursor: ew-resize; }
    .xv-crop-handle[data-handle="se"] { bottom: -6px; right: -6px; cursor: nwse-resize; }
    .xv-crop-handle[data-handle="s"]  { bottom: -6px; left: calc(50% - 6px); cursor: ns-resize; }
    .xv-crop-handle[data-handle="sw"] { bottom: -6px; left: -6px; cursor: nesw-resize; }
    .xv-crop-handle[data-handle="w"]  { top: calc(50% - 6px); left: -6px; cursor: ew-resize; }

    .xv-crop-preview-frame {
        background-color: #f8fafc;
        background-image:
            linear-gradient(45deg, rgba(15, 23, 42, 0.04) 25%, transparent 25%),
            linear-gradient(-45deg, rgba(15, 23, 42, 0.04) 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, rgba(15, 23, 42, 0.04) 75%),
            linear-gradient(-45deg, transparent 75%, rgba(15, 23, 42, 0.04) 75%);
        background-size: 14px 14px;
        background-position: 0 0, 0 7px, 7px -7px, -7px 0;
        border: 1px solid rgba(148, 163, 184, 0.28);
        border-radius: 0.875rem;
        height: 150px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        padding: 0.5rem;
    }
    [data-bs-theme="dark"] .xv-crop-preview-frame {
        background-color: #0f172a;
    }
    #xvCropLivePreview {
        max-width: 100%;
        max-height: 132px;
        border-radius: 0.5rem;
        box-shadow: 0 6px 16px rgba(15, 23, 42, 0.14);
        object-fit: contain;
    }
    #xvCropLivePreview.is-circle {
        border-radius: 50%;
    }
    .xv-aspect-btn.active {
        background-color: var(--elite-primary, #4059E8);
        border-color: var(--elite-primary, #4059E8);
        color: #ffffff;
    }
    @media (max-width: 767.98px) {
        .xv-crop-stage-wrap {
            height: 320px;
        }
    }
</style>

<div class="modal fade" id="xvCropperModal" tabindex="-1" aria-labelledby="xvCropperTitle" aria-hidden="true" data-bs-backdrop="static">
    <div class="modal-dialog modal-xl modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
            <div class="modal-header border-bottom px-4 py-3">
                <div class="d-flex align-items-center gap-2">
                    <span class="badge bg-primary-subtle text-primary rounded-pill p-2">
                        <i class="bi bi-crop fs-6" aria-hidden="true"></i>
                    </span>
                    <div>
                        <h5 class="modal-title fw-bold mb-0" id="xvCropperTitle">Image Cropper Studio</h5>
                        <div class="text-muted extra-small" id="xvCropperSubtitle">Drag selection, resize handles, zoom, or straighten before saving.</div>
                    </div>
                </div>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" id="xvCropperCloseBtn"></button>
            </div>

            <div class="modal-body p-4">
                <div id="xvCropperError" class="alert alert-danger border-0 rounded-3 small py-2 px-3 mb-3 d-none"></div>

                <div class="row g-4">
                    <div class="col-lg-8">
                        <div class="xv-crop-stage-wrap" id="xvCropStageWrap">
                            <canvas id="xvCropStageCanvas" class="xv-crop-stage-canvas"></canvas>
                            <div class="xv-crop-box" id="xvCropBox" tabindex="0" aria-label="Crop selection area">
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

                        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3">
                            <div class="btn-group btn-group-sm" role="group" aria-label="Rotate and flip controls">
                                <button type="button" class="btn btn-outline-secondary" id="xvCropRotateLeft" title="Rotate -90 deg">
                                    <i class="bi bi-arrow-counterclockwise"></i>
                                </button>
                                <button type="button" class="btn btn-outline-secondary" id="xvCropRotateRight" title="Rotate +90 deg">
                                    <i class="bi bi-arrow-clockwise"></i>
                                </button>
                                <button type="button" class="btn btn-outline-secondary" id="xvCropFlipX" title="Flip Horizontal">
                                    <i class="bi bi-symmetry-vertical"></i>
                                </button>
                                <button type="button" class="btn btn-outline-secondary" id="xvCropFlipY" title="Flip Vertical">
                                    <i class="bi bi-symmetry-horizontal"></i>
                                </button>
                                <button type="button" class="btn btn-outline-secondary" id="xvCropMaskToggle" title="Toggle Circle Guide">
                                    <i class="bi bi-circle"></i>
                                </button>
                            </div>

                            <div class="d-flex align-items-center gap-2 flex-grow-1 justify-content-center" style="max-width: 260px;">
                                <button type="button" class="btn btn-sm btn-outline-secondary rounded-circle p-0" style="width: 28px; height: 28px;" id="xvCropZoomOut" title="Zoom out">
                                    <i class="bi bi-dash"></i>
                                </button>
                                <input type="range" class="form-range flex-grow-1" id="xvCropZoomRange" min="0.5" max="3" step="0.02" value="1" aria-label="Zoom level">
                                <button type="button" class="btn btn-sm btn-outline-secondary rounded-circle p-0" style="width: 28px; height: 28px;" id="xvCropZoomIn" title="Zoom in">
                                    <i class="bi bi-plus"></i>
                                </button>
                                <span class="badge bg-body-secondary text-main font-monospace" id="xvCropZoomLabel" style="min-width: 48px;">100%</span>
                            </div>

                            <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3" id="xvCropResetBtn">
                                <i class="bi bi-arrow-repeat me-1"></i> Reset
                            </button>
                        </div>
                    </div>

                    <div class="col-lg-4">
                        <div class="vstack gap-3">
                            <div>
                                <div class="d-flex justify-content-between align-items-center mb-1">
                                    <span class="extra-small fw-bold text-uppercase text-muted">Live Output Preview</span>
                                    <span class="badge bg-primary-subtle text-primary font-monospace extra-small" id="xvCropDimensionsBadge">0 × 0 px</span>
                                </div>
                                <div class="xv-crop-preview-frame">
                                    <canvas id="xvCropLivePreview"></canvas>
                                </div>
                            </div>

                            <div>
                                <span class="extra-small fw-bold text-uppercase text-muted d-block mb-2">Aspect Ratio</span>
                                <div class="d-flex flex-wrap gap-1.5">
                                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 xv-aspect-btn" data-aspect="free">Free</button>
                                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 xv-aspect-btn" data-aspect="1">1:1</button>
                                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 xv-aspect-btn" data-aspect="1.7777778">16:9</button>
                                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 xv-aspect-btn" data-aspect="1.3333333">4:3</button>
                                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 xv-aspect-btn" data-aspect="1.5">3:2</button>
                                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 xv-aspect-btn" data-aspect="2">2:1</button>
                                </div>
                            </div>

                            <div>
                                <div class="d-flex justify-content-between align-items-center mb-1">
                                    <label for="xvCropStraightenRange" class="extra-small fw-bold text-uppercase text-muted mb-0">Fine Straighten</label>
                                    <span class="extra-small font-monospace text-muted" id="xvCropAngleLabel">0°</span>
                                </div>
                                <input type="range" class="form-range" id="xvCropStraightenRange" min="-45" max="45" step="1" value="0">
                            </div>

                            <div class="row g-2">
                                <div class="col-7">
                                    <label for="xvCropFormatSelect" class="extra-small fw-bold text-uppercase text-muted mb-1">Export Format</label>
                                    <select id="xvCropFormatSelect" class="form-select form-select-sm rounded-3">
                                        <option value="image/webp">WebP (Optimized)</option>
                                        <option value="image/png">PNG (Transparent)</option>
                                        <option value="image/jpeg">JPEG (Compact)</option>
                                    </select>
                                </div>
                                <div class="col-5">
                                    <label for="xvCropQualitySelect" class="extra-small fw-bold text-uppercase text-muted mb-1">Quality</label>
                                    <select id="xvCropQualitySelect" class="form-select form-select-sm rounded-3">
                                        <option value="0.95">Ultra (95%)</option>
                                        <option value="0.90" selected>High (90%)</option>
                                        <option value="0.80">Balanced (80%)</option>
                                    </select>
                                </div>
                            </div>

                            <div id="xvCropReplaceWrap" class="form-check pt-1 d-none">
                                <input class="form-check-input" type="checkbox" id="xvCropReplaceOriginalCheck">
                                <label class="form-check-label small fw-semibold" for="xvCropReplaceOriginalCheck">
                                    Replace original asset in-place
                                </label>
                                <div class="form-text extra-small mt-0">Unchecked creates a new cropped copy in the gallery.</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="modal-footer border-top px-4 py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-3" data-bs-dismiss="modal" id="xvCropCancelBtn">Cancel</button>
                <div class="d-flex flex-wrap gap-2">
                    <button type="button" class="btn btn-outline-primary rounded-pill px-3 d-none" id="xvCropSkipBtn">
                        <i class="bi bi-file-earmark-image me-1"></i> Use Original
                    </button>
                    <button type="button" class="btn btn-primary rounded-pill px-4 fw-semibold shadow-sm" id="xvCropApplyBtn">
                        <i class="bi bi-check2-circle me-1"></i> <span id="xvCropApplyText">Crop &amp; Save</span>
                    </button>
                </div>
            </div>
        </div>
    </div>
</div>

<script>
(function () {
    if (window.XivigCropCore) return;

    function loadImageElement(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            if (/^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) {
                img.crossOrigin = 'anonymous';
            }
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('Could not load image for cropping.'));
            img.src = src;
        });
    }

    function createStage(config) {
        const stageWrap = config.stageWrap;
        const stageCanvas = config.stageCanvas;
        const cropBoxEl = config.cropBox;
        const previews = Array.isArray(config.previews) ? config.previews : [];
        const onUpdate = typeof config.onUpdate === 'function' ? config.onUpdate : () => {};

        const s = {
            img: null,
            fileName: 'cropped-image.webp',
            stageW: 600,
            stageH: 460,
            zoom: 1,
            panX: 0,
            panY: 0,
            rotate90: 0,
            straighten: 0,
            flipX: 1,
            flipY: 1,
            aspectRatio: null,
            circleMask: false,
            maxDimension: 1920,
            locked: false,
            crop: { x: 80, y: 60, w: 320, h: 220 },
            drag: null,
        };

        function getMetrics() {
            const rect = stageWrap.getBoundingClientRect();
            const stageW = Math.max(240, rect.width || 600);
            const stageH = Math.max(220, rect.height || 460);
            s.stageW = stageW;
            s.stageH = stageH;

            if (!s.img || !s.img.naturalWidth || !s.img.naturalHeight) {
                return { stageW, stageH, baseScale: 1, dispScale: 1 };
            }
            const swapped = (Math.abs(s.rotate90) % 180) === 90;
            const effW = swapped ? s.img.naturalHeight : s.img.naturalWidth;
            const effH = swapped ? s.img.naturalWidth : s.img.naturalHeight;
            const baseScale = Math.min((stageW - 44) / effW, (stageH - 44) / effH);
            const dispScale = Math.max(0.01, baseScale * s.zoom);
            return { stageW, stageH, baseScale, dispScale };
        }

        function clampCrop(box) {
            const minSize = 36;
            const W = s.stageW;
            const H = s.stageH;

            let x = box.x;
            let y = box.y;
            let w = Math.max(minSize, Math.min(W, box.w));
            let h = Math.max(minSize, Math.min(H, box.h));

            if (s.aspectRatio) {
                const r = s.aspectRatio;
                if (w / h > r) w = h * r;
                else h = w / r;
                if (w < minSize) { w = minSize; h = w / r; }
                if (h < minSize) { h = minSize; w = h * r; }
                if (w > W) { w = W; h = w / r; }
                if (h > H) { h = H; w = h * r; }
            }

            x = Math.max(0, Math.min(W - w, x));
            y = Math.max(0, Math.min(H - h, y));
            return { x, y, w, h };
        }

        function initDefaultCrop() {
            const { stageW, stageH, dispScale } = getMetrics();
            if (!s.img) return;

            const swapped = (Math.abs(s.rotate90) % 180) === 90;
            const drawW = Math.min(stageW - 36, (swapped ? s.img.naturalHeight : s.img.naturalWidth) * dispScale);
            const drawH = Math.min(stageH - 36, (swapped ? s.img.naturalWidth : s.img.naturalHeight) * dispScale);

            let w = drawW * 0.86;
            let h = drawH * 0.86;

            if (s.aspectRatio) {
                if (w / h > s.aspectRatio) w = h * s.aspectRatio;
                else h = w / s.aspectRatio;
            }

            s.crop = clampCrop({
                x: (stageW - w) / 2,
                y: (stageH - h) / 2,
                w,
                h,
            });
        }

        function computeTelemetry(dispScale) {
            let natW = Math.max(1, Math.round(s.crop.w / dispScale));
            let natH = Math.max(1, Math.round(s.crop.h / dispScale));
            let outW = natW;
            let outH = natH;
            const maxDim = s.maxDimension || 1920;
            if (outW > maxDim || outH > maxDim) {
                const k = Math.min(maxDim / outW, maxDim / outH);
                outW = Math.max(1, Math.round(outW * k));
                outH = Math.max(1, Math.round(outH * k));
            }
            const { stageW, stageH } = s;
            const imgLeft = stageW / 2 + s.panX - (s.img.naturalWidth * dispScale) / 2;
            const imgTop = stageH / 2 + s.panY - (s.img.naturalHeight * dispScale) / 2;
            const xPx = Math.round((s.crop.x - imgLeft) / dispScale);
            const yPx = Math.round((s.crop.y - imgTop) / dispScale);

            return {
                x: xPx,
                y: yPx,
                natW,
                natH,
                outW,
                outH,
                rotate: s.rotate90 + s.straighten,
                zoom: s.zoom,
                flipX: s.flipX,
                flipY: s.flipY,
                circleMask: s.circleMask,
                aspectRatio: s.aspectRatio,
            };
        }

        function drawTransform(ctx, dispScale, stageW, stageH) {
            ctx.translate(stageW / 2 + s.panX, stageH / 2 + s.panY);
            ctx.rotate((s.rotate90 + s.straighten) * Math.PI / 180);
            ctx.scale(s.flipX * dispScale, s.flipY * dispScale);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(s.img, -s.img.naturalWidth / 2, -s.img.naturalHeight / 2);
        }

        function render() {
            if (!s.img) return;
            const { stageW, stageH, dispScale } = getMetrics();
            const dpr = window.devicePixelRatio || 1;
            const targetW = Math.round(stageW * dpr);
            const targetH = Math.round(stageH * dpr);
            if (stageCanvas.width !== targetW || stageCanvas.height !== targetH) {
                stageCanvas.width = targetW;
                stageCanvas.height = targetH;
            }

            const ctx = stageCanvas.getContext('2d');
            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, stageW, stageH);
            drawTransform(ctx, dispScale, stageW, stageH);
            ctx.restore();

            cropBoxEl.style.left = s.crop.x + 'px';
            cropBoxEl.style.top = s.crop.y + 'px';
            cropBoxEl.style.width = s.crop.w + 'px';
            cropBoxEl.style.height = s.crop.h + 'px';
            cropBoxEl.classList.toggle('is-circle', Boolean(s.circleMask));

            previews.forEach((pCanvas) => {
                if (!pCanvas) return;
                const boxW = parseInt(pCanvas.getAttribute('data-preview-w') || '200', 10);
                const boxH = parseInt(pCanvas.getAttribute('data-preview-h') || '124', 10);
                const isFixedBox = pCanvas.getAttribute('data-preview-fixed') === 'true';

                let pw, ph;
                if (isFixedBox) {
                    pw = boxW;
                    ph = boxH;
                } else {
                    const sc = Math.min(boxW / Math.max(1, s.crop.w), boxH / Math.max(1, s.crop.h));
                    pw = Math.max(16, Math.round(s.crop.w * sc));
                    ph = Math.max(16, Math.round(s.crop.h * sc));
                }
                if (pCanvas.width !== pw || pCanvas.height !== ph) {
                    pCanvas.width = pw;
                    pCanvas.height = ph;
                }
                const pCtx = pCanvas.getContext('2d');
                pCtx.clearRect(0, 0, pw, ph);
                pCtx.save();
                if (isFixedBox) {
                    // Cover/contain cropped region centered inside fixed preview thumbnail
                    const fitScale = Math.min(pw / s.crop.w, ph / s.crop.h);
                    const offX = (pw - s.crop.w * fitScale) / 2;
                    const offY = (ph - s.crop.h * fitScale) / 2;
                    pCtx.translate(offX, offY);
                    pCtx.scale(fitScale, fitScale);
                } else {
                    pCtx.scale(pw / s.crop.w, ph / s.crop.h);
                }
                pCtx.translate(-s.crop.x, -s.crop.y);
                drawTransform(pCtx, dispScale, stageW, stageH);
                pCtx.restore();
            });

            onUpdate(computeTelemetry(dispScale), s);
        }

        function setAspectRatio(ratio) {
            s.aspectRatio = (typeof ratio === 'number' && !isNaN(ratio) && ratio > 0) ? ratio : null;
            if (s.img && s.aspectRatio) {
                const { stageW, stageH } = getMetrics();
                const cx = s.crop.x + s.crop.w / 2;
                const cy = s.crop.y + s.crop.h / 2;
                let w = s.crop.w;
                let h = w / s.aspectRatio;
                if (h > stageH - 16) { h = stageH - 16; w = h * s.aspectRatio; }
                if (w > stageW - 16) { w = stageW - 16; h = w / s.aspectRatio; }
                s.crop = clampCrop({ x: cx - w / 2, y: cy - h / 2, w, h });
            }
            render();
        }

        function exportBlob(mime = 'image/webp', quality = 0.90) {
            return new Promise((resolve, reject) => {
                if (!s.img) {
                    reject(new Error('No image loaded to crop.'));
                    return;
                }
                const { stageW, stageH, dispScale } = getMetrics();
                const { outW, outH } = computeTelemetry(dispScale);

                const offCanvas = document.createElement('canvas');
                offCanvas.width = outW;
                offCanvas.height = outH;
                const oCtx = offCanvas.getContext('2d');

                if (mime === 'image/jpeg') {
                    oCtx.fillStyle = '#ffffff';
                    oCtx.fillRect(0, 0, outW, outH);
                }

                try {
                    oCtx.save();
                    oCtx.scale(outW / s.crop.w, outH / s.crop.h);
                    oCtx.translate(-s.crop.x, -s.crop.y);
                    drawTransform(oCtx, dispScale, stageW, stageH);
                    oCtx.restore();

                    offCanvas.toBlob((blob) => {
                        if (!blob) {
                            reject(new Error('Browser could not export this cropped image (cross-origin restriction).'));
                            return;
                        }
                        const realType = blob.type || mime;
                        const extMap = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' };
                        const ext = extMap[realType] || 'png';
                        const baseName = (s.fileName || 'image').replace(/\.[^.]+$/, '');
                        const croppedName = baseName.endsWith('-cropped')
                            ? (baseName + '.' + ext)
                            : (baseName + '-cropped.' + ext);
                        const file = new File([blob], croppedName, { type: realType, lastModified: Date.now() });

                        let dataUrl = '';
                        try { dataUrl = offCanvas.toDataURL(realType, quality); } catch (e) {}

                        resolve({ file, blob, canvas: offCanvas, width: outW, height: outH, dataUrl });
                    }, mime, quality);
                } catch (err) {
                    reject(new Error('Unable to export cropped pixels. External URLs must permit CORS.'));
                }
            });
        }

        // Pointer & wheel bindings
        stageWrap.addEventListener('pointerdown', (e) => {
            if (!s.img || s.locked) return;
            const handleEl = e.target.closest('.xv-crop-handle');
            const inCrop = !handleEl && (e.target === cropBoxEl || cropBoxEl.contains(e.target));

            e.preventDefault();
            stageWrap.setPointerCapture(e.pointerId);

            if (handleEl) {
                s.drag = { mode: 'resize', handle: handleEl.getAttribute('data-handle'), startX: e.clientX, startY: e.clientY, startCrop: { ...s.crop } };
            } else if (inCrop) {
                s.drag = { mode: 'move', startX: e.clientX, startY: e.clientY, startCrop: { ...s.crop } };
            } else {
                s.drag = { mode: 'pan', startX: e.clientX, startY: e.clientY, startPanX: s.panX, startPanY: s.panY };
                stageWrap.classList.add('is-panning');
            }
        });

        stageWrap.addEventListener('pointermove', (e) => {
            if (!s.drag) return;
            const dx = e.clientX - s.drag.startX;
            const dy = e.clientY - s.drag.startY;
            const W = s.stageW;
            const H = s.stageH;
            const minSize = 36;

            if (s.drag.mode === 'pan') {
                s.panX = s.drag.startPanX + dx;
                s.panY = s.drag.startPanY + dy;
                render();
                return;
            }
            if (s.drag.mode === 'move') {
                s.crop = {
                    x: Math.max(0, Math.min(W - s.drag.startCrop.w, s.drag.startCrop.x + dx)),
                    y: Math.max(0, Math.min(H - s.drag.startCrop.h, s.drag.startCrop.y + dy)),
                    w: s.drag.startCrop.w,
                    h: s.drag.startCrop.h,
                };
                render();
                return;
            }
            if (s.drag.mode === 'resize') {
                const sc = s.drag.startCrop;
                const handle = s.drag.handle;
                let left = sc.x, top = sc.y, right = sc.x + sc.w, bottom = sc.y + sc.h;

                if (handle.includes('w')) left = Math.max(0, Math.min(right - minSize, sc.x + dx));
                if (handle.includes('e')) right = Math.min(W, Math.max(left + minSize, sc.x + sc.w + dx));
                if (handle.includes('n')) top = Math.max(0, Math.min(bottom - minSize, sc.y + dy));
                if (handle.includes('s')) bottom = Math.min(H, Math.max(top + minSize, sc.y + sc.h + dy));

                let w = right - left;
                let h = bottom - top;

                if (s.aspectRatio) {
                    const r = s.aspectRatio;
                    if (handle === 'n' || handle === 's') {
                        w = h * r;
                        if (left + w > W) { w = W - left; h = w / r; }
                        if (handle === 'n') top = bottom - h;
                    } else {
                        h = w / r;
                        if (handle.includes('n')) {
                            top = bottom - h;
                            if (top < 0) {
                                top = 0; h = bottom; w = h * r;
                                if (handle.includes('w')) left = right - w;
                            }
                        } else if (top + h > H) {
                            h = H - top; w = h * r;
                            if (handle.includes('w')) left = right - w;
                        }
                    }
                }

                s.crop = clampCrop({ x: left, y: top, w, h });
                render();
            }
        });

        function endDrag() {
            if (!s.drag) return;
            s.drag = null;
            stageWrap.classList.remove('is-panning');
        }
        stageWrap.addEventListener('pointerup', endDrag);
        stageWrap.addEventListener('pointercancel', endDrag);

        stageWrap.addEventListener('wheel', (e) => {
            if (!s.img || s.locked) return;
            e.preventDefault();
            s.zoom = Math.max(0.5, Math.min(3, +(s.zoom + (e.deltaY < 0 ? 0.08 : -0.08)).toFixed(2)));
            render();
        }, { passive: false });

        cropBoxEl.addEventListener('keydown', (e) => {
            if (!s.img || s.locked) return;
            const step = e.shiftKey ? 10 : 2;
            let moved = true;
            if (e.key === 'ArrowLeft') s.crop.x -= step;
            else if (e.key === 'ArrowRight') s.crop.x += step;
            else if (e.key === 'ArrowUp') s.crop.y -= step;
            else if (e.key === 'ArrowDown') s.crop.y += step;
            else moved = false;
            if (moved) {
                e.preventDefault();
                s.crop = clampCrop(s.crop);
                render();
            }
        });

        return {
            state: s,
            async loadSource(source, fileName) {
                let objectUrl = null;
                let srcUrl = '';
                if (source instanceof Blob) {
                    objectUrl = URL.createObjectURL(source);
                    srcUrl = objectUrl;
                } else {
                    srcUrl = String(source || '').trim();
                }
                try {
                    const img = await loadImageElement(srcUrl);
                    s.img = img;
                    if (fileName) s.fileName = fileName;
                    s.zoom = 1;
                    s.panX = 0;
                    s.panY = 0;
                    s.rotate90 = 0;
                    s.straighten = 0;
                    s.flipX = 1;
                    s.flipY = 1;
                    initDefaultCrop();
                    render();
                } finally {
                    if (objectUrl) {
                        setTimeout(() => { try { URL.revokeObjectURL(objectUrl); } catch (e) {} }, 500);
                    }
                }
            },
            render,
            initDefaultCrop,
            setAspectRatio,
            reset() {
                s.zoom = 1; s.panX = 0; s.panY = 0; s.rotate90 = 0; s.straighten = 0; s.flipX = 1; s.flipY = 1;
                initDefaultCrop();
                render();
            },
            zoomBy(delta) {
                s.zoom = Math.max(0.5, Math.min(3, +(s.zoom + delta).toFixed(2)));
                render();
            },
            setZoom(val) {
                s.zoom = Math.max(0.5, Math.min(3, parseFloat(val) || 1));
                render();
            },
            rotateBy(deg, preserveCrop = false) {
                const total = s.rotate90 + s.straighten + deg;
                if (deg % 90 === 0 && s.straighten === 0) {
                    s.rotate90 = ((s.rotate90 + deg) % 360 + 360) % 360;
                    if (!preserveCrop) initDefaultCrop();
                } else {
                    // Arbitrary angle step (e.g. +/-45 deg from studio toolbar)
                    const norm = ((total % 360) + 360) % 360;
                    const q = Math.round(norm / 90) * 90;
                    s.rotate90 = q % 360;
                    s.straighten = norm - q;
                }
                render();
            },
            setStraighten(deg) {
                s.straighten = parseInt(deg || '0', 10);
                render();
            },
            toggleFlipX() {
                s.flipX = s.flipX === 1 ? -1 : 1;
                render();
            },
            toggleFlipY() {
                s.flipY = s.flipY === 1 ? -1 : 1;
                render();
            },
            setCircleMask(flag) {
                s.circleMask = Boolean(flag);
                render();
            },
            exportBlob,
        };
    }

    function isRasterFile(file) {
        if (!file || !file.type) return false;
        return ['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type.toLowerCase());
    }

    function setInputFile(inputEl, file) {
        if (!inputEl || !file || typeof DataTransfer === 'undefined') return false;
        try {
            const dt = new DataTransfer();
            dt.items.add(file);
            inputEl.files = dt.files;
            return true;
        } catch (e) {
            return false;
        }
    }

    window.XivigCropCore = { createStage, isRasterFile, setInputFile };

    // Modal controller wiring
    const modalEl = document.getElementById('xvCropperModal');
    const stageWrap = document.getElementById('xvCropStageWrap');
    const stageCanvas = document.getElementById('xvCropStageCanvas');
    const cropBoxEl = document.getElementById('xvCropBox');
    const previewCanvas = document.getElementById('xvCropLivePreview');

    const titleEl = document.getElementById('xvCropperTitle');
    const subtitleEl = document.getElementById('xvCropperSubtitle');
    const errorEl = document.getElementById('xvCropperError');
    const dimBadgeEl = document.getElementById('xvCropDimensionsBadge');

    const zoomRangeEl = document.getElementById('xvCropZoomRange');
    const zoomLabelEl = document.getElementById('xvCropZoomLabel');
    const rotateLeftBtn = document.getElementById('xvCropRotateLeft');
    const rotateRightBtn = document.getElementById('xvCropRotateRight');
    const flipXBtn = document.getElementById('xvCropFlipX');
    const flipYBtn = document.getElementById('xvCropFlipY');
    const maskToggleBtn = document.getElementById('xvCropMaskToggle');
    const resetBtn = document.getElementById('xvCropResetBtn');
    const zoomInBtn = document.getElementById('xvCropZoomIn');
    const zoomOutBtn = document.getElementById('xvCropZoomOut');

    const straightenRangeEl = document.getElementById('xvCropStraightenRange');
    const angleLabelEl = document.getElementById('xvCropAngleLabel');
    const formatSelectEl = document.getElementById('xvCropFormatSelect');
    const qualitySelectEl = document.getElementById('xvCropQualitySelect');

    const replaceWrapEl = document.getElementById('xvCropReplaceWrap');
    const replaceCheckEl = document.getElementById('xvCropReplaceOriginalCheck');
    const skipBtn = document.getElementById('xvCropSkipBtn');
    const cancelBtn = document.getElementById('xvCropCancelBtn');
    const applyBtn = document.getElementById('xvCropApplyBtn');
    const applyTextEl = document.getElementById('xvCropApplyText');

    let modalOpts = {};
    let modalOriginalFile = null;
    let previousModalEl = null;

    const modalStage = createStage({
        stageWrap,
        stageCanvas,
        cropBox: cropBoxEl,
        previews: [previewCanvas],
        onUpdate(tele, st) {
            dimBadgeEl.textContent = tele.outW + ' × ' + tele.outH + ' px';
            zoomRangeEl.value = String(st.zoom);
            zoomLabelEl.textContent = Math.round(st.zoom * 100) + '%';
            straightenRangeEl.value = String(st.straighten);
            angleLabelEl.textContent = tele.rotate + '°';

            previewCanvas.classList.toggle('is-circle', Boolean(st.circleMask));
            maskToggleBtn.classList.toggle('btn-primary', Boolean(st.circleMask));
            maskToggleBtn.classList.toggle('btn-outline-secondary', !st.circleMask);
            flipXBtn.classList.toggle('btn-primary', st.flipX === -1);
            flipXBtn.classList.toggle('btn-outline-secondary', st.flipX === 1);
            flipYBtn.classList.toggle('btn-primary', st.flipY === -1);
            flipYBtn.classList.toggle('btn-outline-secondary', st.flipY === 1);

            document.querySelectorAll('#xvCropperModal .xv-aspect-btn').forEach(btn => {
                const raw = btn.getAttribute('data-aspect');
                const active = (raw === 'free' && !st.aspectRatio)
                    || (raw !== 'free' && st.aspectRatio && Math.abs(parseFloat(raw) - st.aspectRatio) < 0.01);
                btn.classList.toggle('active', Boolean(active));
            });
        },
    });

    zoomRangeEl.addEventListener('input', () => modalStage.setZoom(zoomRangeEl.value));
    zoomInBtn.addEventListener('click', () => modalStage.zoomBy(0.15));
    zoomOutBtn.addEventListener('click', () => modalStage.zoomBy(-0.15));
    rotateLeftBtn.addEventListener('click', () => modalStage.rotateBy(-90));
    rotateRightBtn.addEventListener('click', () => modalStage.rotateBy(90));
    flipXBtn.addEventListener('click', () => modalStage.toggleFlipX());
    flipYBtn.addEventListener('click', () => modalStage.toggleFlipY());
    maskToggleBtn.addEventListener('click', () => modalStage.setCircleMask(!modalStage.state.circleMask));
    straightenRangeEl.addEventListener('input', () => modalStage.setStraighten(straightenRangeEl.value));
    resetBtn.addEventListener('click', () => modalStage.reset());

    document.querySelectorAll('#xvCropperModal .xv-aspect-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const raw = btn.getAttribute('data-aspect');
            modalStage.setAspectRatio(raw === 'free' ? null : parseFloat(raw));
        });
    });

    function showError(msg) {
        errorEl.textContent = msg || '';
        errorEl.classList.toggle('d-none', !msg);
    }

    function setBusy(busy) {
        modalStage.state.locked = busy;
        applyBtn.disabled = busy;
        skipBtn.disabled = busy;
        cancelBtn.disabled = busy;
        applyTextEl.innerHTML = busy
            ? '<span class="spinner-border spinner-border-sm me-1"></span>Processing...'
            : (modalOpts.confirmLabel || 'Crop & Save');
    }

    function closeModal(restoreParent = false) {
        const inst = window.bootstrap?.Modal?.getOrCreateInstance(modalEl);
        if (inst) inst.hide();
        if (restoreParent && previousModalEl && window.bootstrap?.Modal) {
            const prev = previousModalEl;
            previousModalEl = null;
            setTimeout(() => window.bootstrap.Modal.getOrCreateInstance(prev).show(), 180);
        } else {
            previousModalEl = null;
        }
    }

    modalEl.addEventListener('shown.bs.modal', () => {
        if (modalStage.state.img) {
            modalStage.initDefaultCrop();
            modalStage.render();
        }
    });

    modalEl.addEventListener('hidden.bs.modal', () => {
        showError('');
        setBusy(false);
        if (previousModalEl && window.bootstrap?.Modal) {
            const prev = previousModalEl;
            previousModalEl = null;
            window.bootstrap.Modal.getOrCreateInstance(prev).show();
        }
    });

    window.addEventListener('resize', () => {
        if (modalEl.classList.contains('show') && modalStage.state.img) modalStage.render();
    });

    skipBtn.addEventListener('click', async () => {
        if (modalStage.state.locked || !modalOriginalFile || typeof modalOpts.onSkip !== 'function') return;
        showError('');
        setBusy(true);
        try {
            await modalOpts.onSkip(modalOriginalFile);
            if (!modalOpts.keepParentModalOpen) previousModalEl = null;
            closeModal(Boolean(modalOpts.keepParentModalOpen));
        } catch (err) {
            showError(err?.message || 'Unable to process original file.');
        } finally {
            setBusy(false);
        }
    });

    applyBtn.addEventListener('click', async () => {
        if (modalStage.state.locked || !modalStage.state.img) return;
        showError('');
        setBusy(true);
        try {
            const mime = formatSelectEl.value || 'image/webp';
            const quality = parseFloat(qualitySelectEl.value || '0.90');
            const res = await modalStage.exportBlob(mime, quality);
            if (typeof modalOpts.onConfirm === 'function') {
                await modalOpts.onConfirm(res.file, {
                    width: res.width,
                    height: res.height,
                    blob: res.blob,
                    dataUrl: res.dataUrl,
                    replaceOriginal: Boolean(replaceCheckEl.checked),
                });
            }
            if (!modalOpts.keepParentModalOpen) previousModalEl = null;
            closeModal(Boolean(modalOpts.keepParentModalOpen));
        } catch (err) {
            showError(err?.message || 'Failed to apply crop.');
        } finally {
            setBusy(false);
        }
    });

    window.XivigImageCropper = {
        isRasterFile,
        setInputFile,
        async open(opts = {}) {
            showError('');
            modalOpts = opts;
            modalOriginalFile = opts.source instanceof File ? opts.source : null;
            modalStage.state.fileName = opts.fileName || (modalOriginalFile ? modalOriginalFile.name : 'image.webp');
            modalStage.state.aspectRatio = typeof opts.aspectRatio === 'number' ? opts.aspectRatio : null;
            modalStage.state.circleMask = Boolean(opts.circleMask);
            modalStage.state.maxDimension = opts.maxDimension || 1920;

            titleEl.textContent = opts.title || 'Image Cropper Studio';
            subtitleEl.textContent = opts.subtitle || 'Drag selection, resize handles, zoom, or straighten before saving.';
            applyTextEl.textContent = opts.confirmLabel || 'Crop & Save';
            formatSelectEl.value = opts.format || 'image/webp';
            qualitySelectEl.value = String(opts.quality || '0.90');

            skipBtn.classList.toggle('d-none', !(opts.allowSkip && modalOriginalFile && typeof opts.onSkip === 'function'));
            replaceWrapEl.classList.toggle('d-none', !opts.showReplaceToggle);
            replaceCheckEl.checked = Boolean(opts.replaceDefault);

            const activeOther = Array.from(document.querySelectorAll('.modal.show')).find(m => m !== modalEl);
            previousModalEl = activeOther || null;
            if (previousModalEl && window.bootstrap?.Modal) {
                window.bootstrap.Modal.getOrCreateInstance(previousModalEl).hide();
            }

            try {
                await modalStage.loadSource(opts.source, modalStage.state.fileName);
            } catch (err) {
                if (typeof window.cmsToast === 'function') {
                    window.cmsToast(err.message || 'Could not load image.', 'error', 3000);
                }
                if (previousModalEl && window.bootstrap?.Modal) {
                    window.bootstrap.Modal.getOrCreateInstance(previousModalEl).show();
                    previousModalEl = null;
                }
                return;
            }

            setBusy(false);
            if (window.bootstrap?.Modal) {
                window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
            }
        },
    };
})();
</script>
