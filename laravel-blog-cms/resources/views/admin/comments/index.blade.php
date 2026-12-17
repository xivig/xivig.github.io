@extends('layouts.admin')

@section('title', 'Comments Moderation')

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
    <div>
        <h1 class="h3 fw-bold text-dark mb-1">Comments Moderation Queue</h1>
        <p class="text-muted small mb-0">Approve comments, review queued items, and triage automated spam detections.</p>
    </div>
    <div class="d-flex flex-wrap gap-2">
        <a href="{{ route('admin.comments.index') }}" class="btn btn-sm {{ !request('status') ? 'btn-primary' : 'btn-outline-secondary' }} rounded-pill px-3">All ({{ $queueCounts['all'] ?? 0 }})</a>
        <a href="{{ route('admin.comments.index', ['status' => 'pending']) }}" class="btn btn-sm {{ request('status') === 'pending' ? 'btn-warning' : 'btn-outline-warning' }} rounded-pill px-3">Pending ({{ $queueCounts['pending'] ?? 0 }})</a>
        <a href="{{ route('admin.comments.index', ['status' => 'approved']) }}" class="btn btn-sm {{ request('status') === 'approved' ? 'btn-success' : 'btn-outline-success' }} rounded-pill px-3">Approved ({{ $queueCounts['approved'] ?? 0 }})</a>
        <a href="{{ route('admin.comments.index', ['status' => 'spam']) }}" class="btn btn-sm {{ request('status') === 'spam' ? 'btn-danger' : 'btn-outline-danger' }} rounded-pill px-3">Spam ({{ $queueCounts['spam'] ?? 0 }})</a>
    </div>
</div>

<!-- Hidden Form for Bulk Comments Actions -->
<form id="bulkCommentsForm" action="{{ route('admin.comments.bulk') }}" method="POST" class="d-none">
    @csrf
    <input type="hidden" name="action" id="bulkCommentsActionInput">
</form>

<!-- Filters & Bulk Actions -->
<div class="card border-0 bg-white p-3 shadow-sm mb-4">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
        <!-- Status Filter -->
        <form action="{{ route('admin.comments.index') }}" method="GET" class="d-flex align-items-center gap-2">
            <span class="small fw-semibold text-muted">Filter by Status:</span>
            <select name="status" class="form-select form-select-sm" onchange="this.form.submit()">
                <option value="">All Comments</option>
                <option value="pending" {{ request('status') === 'pending' ? 'selected' : '' }}>Pending</option>
                <option value="approved" {{ request('status') === 'approved' ? 'selected' : '' }}>Approved</option>
                <option value="spam" {{ request('status') === 'spam' ? 'selected' : '' }}>Spam</option>
            </select>
        </form>

        <!-- Bulk Actions Control -->
        <div class="d-flex align-items-center gap-2">
            <select id="bulkCommentsActionSelect" class="form-select form-select-sm rounded-pill px-3" style="max-width: 240px;" required>
                <option value="" disabled selected>Bulk Actions...</option>
                <option value="approve">Approve Selected</option>
                <option value="spam">Mark Selected as Spam</option>
                <option value="delete">Delete Selected</option>
            </select>
            <button type="button" id="applyBulkCommentsAction" class="btn btn-sm btn-primary rounded-pill px-3 py-1 fw-semibold">Apply</button>
        </div>
    </div>
</div>

<!-- Comments List -->
<div class="card border-0 bg-white shadow-sm">
    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
            <thead class="table-light text-muted small">
                <tr>
                    <th style="width: 40px;" class="ps-3"><input type="checkbox" id="selectAll" class="form-check-input"></th>
                    <th style="width: 60px;">#</th>
                    <th scope="col">Commenter</th>
                    <th scope="col">Comment Content</th>
                    <th scope="col">Post</th>
                    <th scope="col">Status</th>
                    <th scope="col">Date</th>
                    <th scope="col" class="text-end pe-3">Actions</th>
                </tr>
            </thead>
            <tbody class="small">
                @forelse($comments as $comment)
                    <tr>
                        <td class="ps-3">
                            <input type="checkbox" name="comment_ids[]" value="{{ $comment->id }}" form="bulkCommentsForm" class="form-check-input comment-checkbox">
                        </td>
                        <td class="small text-muted fw-bold">
                            {{ $comments->firstItem() + $loop->index }}
                        </td>
                        <td>
                            @if($comment->user)
                                <div class="fw-semibold text-dark">{{ $comment->user->name }}</div>
                                <div class="text-muted" style="font-size: 0.75rem;">@user: {{ $comment->user->username }}</div>
                            @else
                                <div class="fw-semibold text-dark">{{ $comment->guest_name }}</div>
                                <div class="text-muted" style="font-size: 0.75rem;">Guest: {{ $comment->guest_email }}</div>
                            @endif
                            <div class="text-muted mt-1" style="font-size: 0.65rem;">IP: {{ $comment->ip_address }}</div>
                        </td>
                        <td style="max-width: 300px;">
                            <div class="text-wrap">{{ $comment->content }}</div>
                        </td>
                        <td>
                            @if($comment->post)
                                <a href="{{ route('admin.posts.edit', $comment->post->id) }}" class="text-decoration-none fw-medium text-truncate d-block" style="max-width: 150px;" title="{{ $comment->post->title }}">
                                    {{ $comment->post->title }}
                                </a>
                            @else
                                <span class="text-muted small fst-italic">Unavailable post</span>
                            @endif
                        </td>
                        <td>
                            @if($comment->status === 'approved')
                                <span class="badge bg-success-subtle text-success px-2 py-1">Approved</span>
                            @elseif($comment->status === 'pending')
                                <span class="badge bg-warning-subtle text-warning px-2 py-1">Pending</span>
                            @elseif($comment->status === 'spam')
                                <span class="badge bg-danger-subtle text-danger px-2 py-1">Spam</span>
                            @else
                                <span class="badge bg-secondary-subtle text-secondary px-2 py-1">Trash</span>
                            @endif
                            @if(($comment->spam_score ?? 0) > 0)
                                <div class="extra-small {{ ($comment->spam_score ?? 0) >= 60 ? 'text-danger fw-bold' : 'text-muted' }} mt-1">
                                    Spam Score: {{ $comment->spam_score }}/100
                                </div>
                            @endif
                        </td>
                        <td class="text-muted">
                            {{ $comment->created_at->format('Y-m-d H:i') }}
                        </td>
                        <td class="text-end pe-3">
                            <div class="d-flex justify-content-end gap-2">
                                @if($comment->status === 'pending')
                                    <form action="{{ route('admin.comments.approve', $comment->id) }}" method="POST" class="d-inline">
                                        @csrf
                                        <button type="submit" class="btn btn-sm btn-outline-success rounded-circle btn-icon-circle--sm" title="Approve" aria-label="Approve comment">
                                            <i class="bi bi-check-lg" aria-hidden="true"></i>
                                        </button>
                                    </form>
                                @endif
                                
                                @if($comment->status !== 'spam')
                                    <form action="{{ route('admin.comments.spam', $comment->id) }}" method="POST" class="d-inline">
                                        @csrf
                                        <button type="submit" class="btn btn-sm btn-outline-warning rounded-circle btn-icon-circle--sm" title="Spam" aria-label="Mark comment as spam">
                                            <i class="bi bi-exclamation-octagon" aria-hidden="true"></i>
                                        </button>
                                    </form>
                                @endif

                                <form action="{{ route('admin.comments.destroy', $comment->id) }}" method="POST" class="d-inline" data-confirm="Are you sure you want to delete this comment?">
                                    @csrf
                                    @method('DELETE')
                                    <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Delete" aria-label="Delete comment">
                                        <i class="bi bi-trash" aria-hidden="true"></i>
                                    </button>
                                </form>
                            </div>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="8" class="text-center py-5 text-muted">
                            <i class="bi bi-chat-left-text fs-2 text-opacity-50 mb-2 d-block"></i>
                            No comments found matching the filters.
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>
    @if($comments->hasPages())
        <div class="card-footer bg-white border-0 py-3">
            {{ $comments->links() }}
        </div>
    @endif
</div>
@endsection

@section('scripts')
<script nonce="{{ app('csp_nonce') }}">
    document.addEventListener('DOMContentLoaded', () => {
        const selectAll = document.getElementById('selectAll');
        const checkboxes = document.querySelectorAll('.comment-checkbox');
        const applyBulk = document.getElementById('applyBulkCommentsAction');
        const bulkSelect = document.getElementById('bulkCommentsActionSelect');
        const bulkForm = document.getElementById('bulkCommentsForm');
        const bulkInput = document.getElementById('bulkCommentsActionInput');

        if (selectAll) {
            selectAll.addEventListener('change', () => {
                checkboxes.forEach(cb => {
                    cb.checked = selectAll.checked;
                });
            });
        }

        if (applyBulk) {
            applyBulk.addEventListener('click', async () => {
                const action = bulkSelect.value;
                if (!action) {
                    window.cmsNotify ? window.cmsNotify('Select Action', 'Please select a bulk action first.', 'error') : alert('Please select a bulk action first.');
                    return;
                }

                const checkedCount = Array.from(checkboxes).filter(cb => cb.checked).length;
                if (checkedCount === 0) {
                    window.cmsNotify ? window.cmsNotify('No Comments Selected', 'Please select at least one comment.', 'error') : alert('Please select at least one comment.');
                    return;
                }

                const confirmed = window.cmsConfirm
                    ? await window.cmsConfirm(`Perform "${action}" on ${checkedCount} selected comments?`, 'Bulk Action Confirmation', 'Yes, apply action')
                    : confirm(`Are you sure you want to perform this bulk action on ${checkedCount} comments?`);

                if (confirmed) {
                    bulkInput.value = action;
                    bulkForm.submit();
                }
            });
        }
    });
</script>
@endsection
