@extends('layouts.admin')

@section('title', 'Newsletter Subscribers')

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
    <div>
        <h1 class="h3 fw-bold text-dark mb-1">Newsletter &amp; Campaigns</h1>
        <p class="text-muted small mb-0">Manage confirmed subscribers, double opt-in compliance, and broadcast campaigns.</p>
    </div>
    <div class="d-flex align-items-center gap-2 flex-wrap">
        <form action="{{ route('admin.newsletter.double_opt_in.toggle') }}" method="POST">
            @csrf
            <button type="submit" class="btn {{ ($doubleOptInEnabled ?? false) ? 'btn-success' : 'btn-outline-secondary' }} rounded-pill px-3 btn-sm fw-bold">
                <i class="bi bi-shield-check me-1"></i>
                Double Opt-In: {{ ($doubleOptInEnabled ?? false) ? 'ON' : 'OFF' }}
            </button>
        </form>
        <button type="button" class="btn btn-primary rounded-pill px-3 btn-sm fw-bold" data-bs-toggle="modal" data-bs-target="#newCampaignModal">
            <i class="bi bi-send-plus me-1"></i> Compose Campaign
        </button>
    </div>
</div>

@if(($campaigns ?? collect())->isNotEmpty())
<div class="card border-0 bg-white shadow-sm mb-4">
    <div class="card-header bg-white border-bottom py-3 d-flex justify-content-between align-items-center">
        <h5 class="fw-bold mb-0 small text-uppercase text-muted">Recent Campaigns</h5>
    </div>
    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0 small">
            <thead class="table-light text-muted">
                <tr>
                    <th class="ps-3">Subject</th>
                    <th>Status</th>
                    <th>Recipients</th>
                    <th class="text-end pe-3">Dispatch</th>
                </tr>
            </thead>
            <tbody>
                @foreach($campaigns as $campaign)
                    <tr>
                        <td class="ps-3 fw-semibold">{{ $campaign->subject }}</td>
                        <td>
                            <span class="badge {{ $campaign->status === 'sent' ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning' }} px-2 py-1">{{ ucfirst($campaign->status) }}</span>
                        </td>
                        <td>{{ number_format((int) $campaign->recipient_count) }}</td>
                        <td class="text-end pe-3">
                            @if($campaign->status !== 'sent')
                                <form action="{{ route('admin.newsletter.campaigns.send', $campaign->id) }}" method="POST" data-confirm="Send campaign '{{ $campaign->subject }}' to all subscribed recipients?">
                                    @csrf
                                    <button type="submit" class="btn btn-sm btn-primary rounded-pill px-3 fw-semibold">Send Now</button>
                                </form>
                            @else
                                <span class="text-muted extra-small">Sent {{ $campaign->sent_at?->diffForHumans() }}</span>
                            @endif
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>
</div>
@endif

<div class="card border-0 bg-white shadow-sm">
    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
            <thead class="table-light text-muted small">
                <tr>
                    <th scope="col" class="ps-3">Email Address</th>
                    <th scope="col">Status</th>
                    <th scope="col">Subscribed At</th>
                    <th scope="col" class="text-end pe-3">Actions</th>
                </tr>
            </thead>
            <tbody class="small">
                @if($subscribers->count() > 0)
                    @foreach($subscribers as $subscriber)
                        <tr>
                            <td class="ps-3 fw-medium text-dark">{{ $subscriber->email }}</td>
                            <td>
                                @if($subscriber->status === 'subscribed')
                                    <span class="badge bg-success-subtle text-success px-2 py-1">Confirmed Subscriber</span>
                                @elseif($subscriber->status === 'pending')
                                    <span class="badge bg-warning-subtle text-warning px-2 py-1">Pending Opt-In</span>
                                @else
                                    <span class="badge bg-secondary-subtle text-secondary px-2 py-1">Unsubscribed</span>
                                @endif
                            </td>
                            <td class="text-muted">
                                {{ $subscriber->created_at->format('Y-m-d H:i') }}
                            </td>
                            <td class="text-end pe-3">
                                <form action="{{ route('admin.newsletter.destroy', $subscriber->id) }}" method="POST" data-confirm="Are you sure you want to remove this subscriber?">
                                    @csrf
                                    @method('DELETE')
                                    <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Remove" aria-label="Remove {{ $subscriber->email }}">
                                        <i class="bi bi-trash" aria-hidden="true"></i>
                                    </button>
                                </form>
                            </td>
                        </tr>
                    @endforeach
                @else
                    <tr>
                        <td colspan="4" class="text-center py-5 text-muted">
                            <i class="bi bi-envelope-paper fs-2 text-opacity-50 mb-2 d-block"></i>
                            No subscribers registered yet.
                        </td>
                    </tr>
                @endif
            </tbody>
        </table>
    </div>
    @if($subscribers->hasPages())
        <div class="card-footer bg-white border-0 py-3">
            {{ $subscribers->links() }}
        </div>
    @endif
</div>

<!-- Compose Newsletter Campaign Modal -->
<div class="modal fade" id="newCampaignModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered">
        <form action="{{ route('admin.newsletter.campaigns.store') }}" method="POST" class="modal-content border-0 shadow">
            @csrf
            <div class="modal-header border-0 pb-0">
                <h5 class="modal-title fw-bold">Compose Newsletter Campaign</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <div class="mb-3">
                    <label class="form-label small fw-semibold">Subject Line</label>
                    <input type="text" name="subject" class="form-control" required maxlength="200" placeholder="Weekly Architecture Digest">
                </div>
                <div class="mb-3">
                    <label class="form-label small fw-semibold">Preview Text</label>
                    <input type="text" name="preview_text" class="form-control" maxlength="255" placeholder="Highlights from this week...">
                </div>
                <div class="mb-0">
                    <label class="form-label small fw-semibold">Campaign Body (HTML supported)</label>
                    <textarea name="body_html" rows="6" class="form-control" required placeholder="<p>Hello readers...</p>"></textarea>
                </div>
            </div>
            <div class="modal-footer border-0 pt-0">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-3" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-primary rounded-pill px-4 fw-bold">Save Campaign Draft</button>
            </div>
        </form>
    </div>
</div>
@endsection
