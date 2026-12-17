@php
    $requestedType = $slotType ?? 'horizontal_banner';
    $liveCampaign = null;
    try {
        if (\Illuminate\Support\Facades\Schema::hasTable('sponsored_campaigns')) {
            $liveCampaign = \App\Models\SponsoredCampaign::live()
                ->where('ad_type', $requestedType)
                ->latest()
                ->first();
        }
    } catch (\Throwable $e) {
        $liveCampaign = null;
    }
@endphp

@if($liveCampaign)
    @php
        $clickUrl = route('sponsor.click', $liveCampaign->id);
        $impressionUrl = route('sponsor.impression', $liveCampaign->id);
        $safeContent = \App\Models\SponsoredCampaign::sanitizeCustomContent($liveCampaign->custom_content);
    @endphp
    <aside
        class="glass-card rounded-4 p-3 p-md-4 mb-4 border border-primary border-opacity-15 position-relative"
        data-sponsor-impression-url="{{ $impressionUrl }}"
        aria-label="Sponsored Content: {{ $liveCampaign->title }}"
    >
        <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
            <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 extra-small fw-bold text-uppercase">
                Sponsored
            </span>
            @if($liveCampaign->placement_target)
                <span class="extra-small text-muted">{{ $liveCampaign->placement_target }}</span>
            @endif
        </div>

        @if($requestedType === 'horizontal_banner')
            <div class="row g-3 align-items-center">
                @if($liveCampaign->normalized_image_url)
                    <div class="col-md-4">
                        <a href="{{ $clickUrl }}" target="_blank" rel="noopener noreferrer sponsored" class="d-block overflow-hidden rounded-3">
                            <img src="{{ $liveCampaign->normalized_image_url }}" alt="{{ $liveCampaign->title }}" class="img-fluid w-100 object-fit-cover" style="max-height: 150px;">
                        </a>
                    </div>
                @endif
                <div class="{{ $liveCampaign->normalized_image_url ? 'col-md-8' : 'col-12' }}">
                    <h3 class="h5 fw-bold text-dark mb-1">{{ $liveCampaign->title }}</h3>
                    @if($safeContent !== '')
                        <div class="small text-secondary mb-3">{!! $safeContent !!}</div>
                    @endif
                    @if($liveCampaign->target_url)
                        <a href="{{ $clickUrl }}" target="_blank" rel="noopener noreferrer sponsored" class="btn btn-sm btn-primary rounded-pill px-3 fw-semibold">
                            Learn More <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i>
                        </a>
                    @endif
                </div>
            </div>
        @else
            @if($liveCampaign->normalized_image_url)
                <a href="{{ $clickUrl }}" target="_blank" rel="noopener noreferrer sponsored" class="d-block overflow-hidden rounded-3 mb-3">
                    <img src="{{ $liveCampaign->normalized_image_url }}" alt="{{ $liveCampaign->title }}" class="img-fluid w-100 object-fit-cover" style="max-height: 160px;">
                </a>
            @endif
            <h4 class="h6 fw-bold text-dark mb-1">{{ $liveCampaign->title }}</h4>
            @if($safeContent !== '')
                <div class="extra-small text-secondary mb-3">{!! $safeContent !!}</div>
            @endif
            @if($liveCampaign->target_url)
                <a href="{{ $clickUrl }}" target="_blank" rel="noopener noreferrer sponsored" class="btn btn-sm btn-primary rounded-pill w-100 fw-semibold">
                    Explore Offer <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i>
                </a>
            @endif
        @endif
    </aside>

    <script>
        (function () {
            if (!window.__sponsorImpressionTracked) window.__sponsorImpressionTracked = new Set();
            var key = @json($impressionUrl);
            if (window.__sponsorImpressionTracked.has(key)) return;
            window.__sponsorImpressionTracked.add(key);

            try {
                fetch(key, {
                    method: 'POST',
                    keepalive: true,
                    headers: {
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': @json(csrf_token()),
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                }).catch(function () {});
            } catch (e) {}
        })();
    </script>
@endif
