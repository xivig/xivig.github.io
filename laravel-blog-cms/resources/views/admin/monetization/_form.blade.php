@if ($errors->any())
    <div class="alert alert-danger alert-dismissible fade show border-0 shadow-sm rounded-4 mb-4" role="alert">
        <div class="fw-bold mb-1"><i class="bi bi-exclamation-circle-fill me-2"></i>Please check the campaign fields:</div>
        <ul class="mb-0 ps-3 small">
            @foreach ($errors->all() as $error)
                <li>{{ $error }}</li>
            @endforeach
        </ul>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
@endif

@php
    $editing = isset($campaign);
    $imageValue = old('image_url', $editing ? ($campaign->normalized_image_url ?? '') : '');
    $startsAtValue = old('starts_at', $editing && $campaign->starts_at ? $campaign->starts_at->format('Y-m-d\TH:i') : '');
    $endsAtValue = old('ends_at', $editing && $campaign->ends_at ? $campaign->ends_at->format('Y-m-d\TH:i') : '');
    $isActiveChecked = old('is_active', $editing ? ($campaign->is_active ? '1' : '0') : '1') === '1';
@endphp

<div class="vstack gap-4">
    <!-- Campaign Essentials -->
    <div class="card card-box border-0 shadow-sm p-4 p-lg-5">
        <div class="pb-3 mb-4 border-bottom border-secondary border-opacity-10">
            <h5 class="fw-black text-main mb-1">Campaign Essentials</h5>
            <p class="text-muted extra-small mb-0">Define the core identity of your sponsored content.</p>
        </div>

        <div class="row g-3">
            <div class="col-12">
                <label for="campaignTitle" class="form-label extra-small fw-bold text-uppercase text-muted ms-2">Campaign Title</label>
                <input
                    id="campaignTitle"
                    type="text"
                    name="title"
                    class="form-control rounded-pill px-4 py-2.5"
                    value="{{ old('title', $editing ? $campaign->title : '') }}"
                    placeholder="e.g. Summer Architectural Sale 2026"
                    required
                >
            </div>

            <div class="col-md-6">
                <label for="campaignAdType" class="form-label extra-small fw-bold text-uppercase text-muted ms-2">Ad Type</label>
                <select id="campaignAdType" name="ad_type" class="form-select rounded-pill px-4 py-2.5" required>
                    @foreach($adTypes as $typeKey => $typeLabel)
                        <option value="{{ $typeKey }}" {{ old('ad_type', $editing ? $campaign->ad_type : 'horizontal_banner') === $typeKey ? 'selected' : '' }}>
                            {{ $typeLabel }}
                        </option>
                    @endforeach
                </select>
            </div>

            <div class="col-md-6">
                <label for="campaignPlacement" class="form-label extra-small fw-bold text-uppercase text-muted ms-2">Placement Target</label>
                <input
                    id="campaignPlacement"
                    type="text"
                    name="placement_target"
                    class="form-control rounded-pill px-4 py-2.5"
                    value="{{ old('placement_target', $editing ? $campaign->placement_target : '') }}"
                    placeholder="e.g. Blog Sidebar, Footer"
                >
            </div>

            <div class="col-12">
                <label for="campaignTargetUrl" class="form-label extra-small fw-bold text-uppercase text-muted ms-2">Destination Target URL</label>
                <input
                    id="campaignTargetUrl"
                    type="url"
                    name="target_url"
                    class="form-control rounded-pill px-4 py-2.5"
                    value="{{ old('target_url', $editing ? $campaign->target_url : '') }}"
                    placeholder="https://example.com/sponsored-offer"
                >
            </div>
        </div>
    </div>

    <!-- Visual Asset & Scheduling/Status -->
    <div class="row g-4">
        <div class="col-lg-6">
            <div class="card card-box border-0 shadow-sm p-4 h-100">
                <h5 class="fw-black text-main pb-3 mb-4 border-bottom border-secondary border-opacity-10">Visual Asset</h5>

                <div class="text-center mb-3">
                    <div id="featured_image_preview_wrap" class="mb-3 {{ $imageValue ? '' : 'd-none' }}">
                        <img
                            id="featured_image_preview"
                            src="{{ $imageValue }}"
                            alt="Campaign artwork preview"
                            class="rounded-4 border shadow-sm object-fit-cover"
                            style="max-height: 150px; width: 100%; max-width: 280px;"
                        >
                    </div>
                    <div id="artworkEmptyPlaceholder" class="mx-auto rounded-4 border border-dashed d-flex flex-column align-items-center justify-content-center text-muted mb-3 {{ $imageValue ? 'd-none' : '' }}" style="height: 130px; max-width: 280px; background: rgba(148,163,184,0.06);">
                        <i class="bi bi-image fs-2 opacity-50 mb-1" aria-hidden="true"></i>
                        <span class="extra-small">No artwork selected</span>
                    </div>

                    <div class="d-flex flex-wrap justify-content-center gap-2 mb-2">
                        <input type="file" id="featuredImageFileInput" class="d-none" accept="image/*">
                        <button type="button" class="btn btn-outline-secondary rounded-pill px-4 py-2 fw-bold extra-small" data-bs-toggle="modal" data-bs-target="#postGalleryModal">
                            <i class="bi bi-cloud-arrow-up me-1" aria-hidden="true"></i> Choose Artwork
                        </button>
                        <button type="button" class="btn btn-outline-primary rounded-pill px-3 py-2 fw-bold extra-small" id="featuredImageUploadBtn">
                            <i class="bi bi-upload me-1" aria-hidden="true"></i> Upload
                        </button>
                        <button type="button" class="btn btn-outline-secondary rounded-pill px-3 py-2 fw-bold extra-small {{ $imageValue ? '' : 'd-none' }}" id="featuredImageCropBtn">
                            <i class="bi bi-crop me-1" aria-hidden="true"></i> Crop
                        </button>
                    </div>
                    <div class="extra-small text-muted mb-3">Recommended: 1200x600px for banners.</div>
                    <div id="featuredImageUploadStatus" class="d-none"></div>
                </div>

                <div>
                    <label for="featured_image" class="form-label extra-small fw-bold text-uppercase text-muted ms-2">Artwork URL / Path</label>
                    <input
                        id="featured_image"
                        type="text"
                        name="image_url"
                        class="form-control rounded-pill px-4 py-2"
                        value="{{ $imageValue }}"
                        placeholder="/storage/uploads/banner.webp"
                    >
                </div>
            </div>
        </div>

        <div class="col-lg-6">
            <div class="card card-box border-0 shadow-sm p-4 h-100">
                <h5 class="fw-black text-main pb-3 mb-4 border-bottom border-secondary border-opacity-10">Scheduling &amp; Status</h5>

                <div class="mb-3">
                    <label for="campaignStartsAt" class="form-label extra-small fw-bold text-uppercase text-muted ms-2">Start Date</label>
                    <input
                        id="campaignStartsAt"
                        type="datetime-local"
                        name="starts_at"
                        class="form-control rounded-pill px-4 py-2.5"
                        value="{{ $startsAtValue }}"
                    >
                </div>

                <div class="mb-4">
                    <label for="campaignEndsAt" class="form-label extra-small fw-bold text-uppercase text-muted ms-2">End Date</label>
                    <input
                        id="campaignEndsAt"
                        type="datetime-local"
                        name="ends_at"
                        class="form-control rounded-pill px-4 py-2.5"
                        value="{{ $endsAtValue }}"
                    >
                </div>

                <div class="d-flex align-items-center justify-content-between pt-2">
                    <label for="campaignActiveSwitch" class="extra-small fw-bold text-uppercase text-muted mb-0">Active Status</label>
                    <div class="form-check form-switch m-0">
                        <input
                            class="form-check-input"
                            type="checkbox"
                            role="switch"
                            id="campaignActiveSwitch"
                            name="is_active"
                            value="1"
                            style="width: 2.75rem; height: 1.45rem; cursor: pointer;"
                            {{ $isActiveChecked ? 'checked' : '' }}
                        >
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Custom Content / Script -->
    <div class="card card-box border-0 shadow-sm p-4 p-lg-5">
        <div class="pb-3 mb-4 border-bottom border-secondary border-opacity-10">
            <h5 class="fw-black text-main mb-1">Custom Content / Script</h5>
            <p class="text-muted extra-small mb-0">Optional promotional copy, CTA description, or safe inline HTML markup rendered in the ad slot.</p>
        </div>

        <textarea
            id="campaignCustomContent"
            name="custom_content"
            class="form-control rounded-4 p-3 font-monospace small"
            rows="4"
            placeholder="Describe the sponsored offer or paste custom promotional HTML..."
        >{{ old('custom_content', $editing ? $campaign->custom_content : '') }}</textarea>
    </div>

    <div class="d-flex justify-content-end gap-2">
        <a href="{{ route('admin.monetization.index') }}" class="btn btn-outline-secondary rounded-pill px-4 py-2 fw-semibold">Cancel</a>
        <button type="submit" class="btn btn-primary rounded-pill px-5 py-2 fw-bold shadow-sm">
            <i class="bi bi-check2-circle me-1" aria-hidden="true"></i> {{ $editing ? 'Update Campaign' : 'Publish Campaign' }}
        </button>
    </div>
</div>
