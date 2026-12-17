@extends('layouts.admin')

@section('title', 'Webhooks & Integrations')

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
    <div>
        <h1 class="h3 fw-bold text-dark mb-1">Outbound Webhooks</h1>
        <p class="text-muted small mb-0">Dispatch HMAC-SHA256 signed event payloads with automated delivery retry history.</p>
    </div>
    <button type="button" class="btn btn-primary rounded-pill px-4 fw-bold btn-sm" data-bs-toggle="modal" data-bs-target="#newWebhookModal">
        <i class="bi bi-plus-lg me-1"></i> Register Webhook
    </button>
</div>

<div class="card border-0 bg-white shadow-sm mb-4">
    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0 small">
            <thead class="table-light text-muted">
                <tr>
                    <th class="ps-3">Name</th>
                    <th>Endpoint URL</th>
                    <th>Events</th>
                    <th>Status</th>
                    <th class="text-end pe-3">Actions</th>
                </tr>
            </thead>
            <tbody>
                @forelse($webhooks as $hook)
                    <tr>
                        <td class="ps-3 fw-semibold">{{ $hook->name }}</td>
                        <td class="font-monospace text-muted">{{ $hook->url }}</td>
                        <td>
                            @foreach((array) $hook->events as $ev)
                                <span class="badge bg-primary-subtle text-primary rounded-pill px-2 py-0.5">{{ $ev }}</span>
                            @endforeach
                        </td>
                        <td>
                            <span class="badge {{ $hook->is_active ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-muted' }} px-2 py-1">{{ $hook->is_active ? 'Active' : 'Paused' }}</span>
                        </td>
                        <td class="text-end pe-3">
                            <div class="d-inline-flex gap-1">
                                <form action="{{ route('admin.webhooks.ping', $hook->id) }}" method="POST">
                                    @csrf
                                    <button type="submit" class="btn btn-sm btn-outline-primary rounded-pill px-2.5">Test Ping</button>
                                </form>
                                <form action="{{ route('admin.webhooks.destroy', $hook->id) }}" method="POST" data-confirm="Delete webhook '{{ $hook->name }}'?">
                                    @csrf
                                    @method('DELETE')
                                    <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" aria-label="Delete webhook"><i class="bi bi-trash"></i></button>
                                </form>
                            </div>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="text-center py-4 text-muted">No outbound webhooks registered yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>

@if($recentDeliveries->isNotEmpty())
<div class="card border-0 bg-white shadow-sm">
    <div class="card-header bg-white border-bottom py-3">
        <h6 class="fw-bold mb-0 small text-uppercase text-muted">Delivery &amp; Retry Log</h6>
    </div>
    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0 small">
            <thead class="table-light text-muted">
                <tr>
                    <th class="ps-3">Event</th>
                    <th>Webhook</th>
                    <th>HTTP Status</th>
                    <th>Attempt</th>
                    <th>Status</th>
                    <th class="text-end pe-3">Retry</th>
                </tr>
            </thead>
            <tbody>
                @foreach($recentDeliveries as $del)
                    <tr>
                        <td class="ps-3 font-monospace">{{ $del->event_name }}</td>
                        <td>{{ $del->webhook?->name ?? 'Removed' }}</td>
                        <td>{{ $del->response_status ?? '—' }}</td>
                        <td>#{{ $del->attempt }}</td>
                        <td>
                            <span class="badge {{ $del->status === 'delivered' ? 'bg-success-subtle text-success' : ($del->status === 'failed' ? 'bg-danger-subtle text-danger' : 'bg-warning-subtle text-warning') }}">{{ ucfirst($del->status) }}</span>
                        </td>
                        <td class="text-end pe-3">
                            @if($del->status === 'failed')
                                <form action="{{ route('admin.webhooks.retry', $del->id) }}" method="POST">
                                    @csrf
                                    <button type="submit" class="btn btn-sm btn-outline-warning rounded-pill px-2.5">Retry</button>
                                </form>
                            @else
                                <span class="text-muted extra-small">{{ $del->delivered_at?->diffForHumans() }}</span>
                            @endif
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>
</div>
@endif

<div class="modal fade" id="newWebhookModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
        <form action="{{ route('admin.webhooks.store') }}" method="POST" class="modal-content border-0 shadow">
            @csrf
            <div class="modal-header border-0 pb-0">
                <h5 class="modal-title fw-bold">Register Outbound Webhook</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <div class="mb-3">
                    <label class="form-label small fw-semibold">Integration Name</label>
                    <input type="text" name="name" class="form-control" required maxlength="120" placeholder="CI Rebuild Hook">
                </div>
                <div class="mb-3">
                    <label class="form-label small fw-semibold">Payload URL</label>
                    <input type="url" name="url" class="form-control" required maxlength="500" placeholder="https://hooks.example.com/cms">
                </div>
                <div class="mb-0">
                    <label class="form-label small fw-semibold">Subscribed Events</label>
                    <div class="d-flex flex-wrap gap-2">
                        @foreach(['*' => 'All Events (*)', 'post.published' => 'post.published', 'comment.created' => 'comment.created', 'backup.completed' => 'backup.completed'] as $evKey => $evLabel)
                            <div class="form-check">
                                <input class="form-check-input" type="checkbox" name="events[]" value="{{ $evKey }}" id="ev_{{ Str::slug($evKey) }}" {{ $evKey === '*' ? 'checked' : '' }}>
                                <label class="form-check-label small" for="ev_{{ Str::slug($evKey) }}">{{ $evLabel }}</label>
                            </div>
                        @endforeach
                    </div>
                </div>
            </div>
            <div class="modal-footer border-0 pt-0">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-3" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-primary rounded-pill px-4 fw-bold">Save Webhook</button>
            </div>
        </form>
    </div>
</div>
@endsection
