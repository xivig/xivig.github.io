@extends('layouts.admin')

@section('title', 'Posts')

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
    <div>
        <h1 class="h3 fw-bold text-main mb-1">Posts</h1>
        <p class="text-muted small mb-0">Write, schedule, duplicate, and moderate your articles.</p>
    </div>
    <div class="d-flex flex-wrap align-items-center gap-2">
        <a href="{{ route('admin.posts.calendar') }}" class="btn btn-outline-primary rounded-pill px-3 fw-semibold">
            <i class="bi bi-calendar3 me-1"></i> Calendar
        </a>
        @include('admin.partials.trash-toggle', [
            'view' => ($status ?? '') === 'trash' ? 'trash' : 'active',
            'activeUrl' => route('admin.posts.index'),
            'trashUrl' => route('admin.posts.index', ['status' => 'trash']),
            'activeLabel' => 'Active Posts',
            'trashLabel' => 'Trash Bin',
            'activeCount' => $activeCount ?? 0,
            'trashCount' => $trashCount ?? 0,
        ])
        <a href="{{ route('admin.posts.create') }}" class="btn btn-primary rounded-pill px-4 fw-semibold shadow-sm">
            <i class="bi bi-plus-lg me-1"></i> Add New Post
        </a>
    </div>
</div>

<!-- Hidden form for bulk operations -->
<form id="bulkForm" action="{{ route('admin.posts.bulk') }}" method="POST" class="d-none">
    @csrf
    <input type="hidden" name="action" id="bulkActionInput">
</form>

<!-- Bulk Action bar & Search -->
<div class="card card-box border-0 shadow-sm rounded-4 p-3 mb-4">
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div class="d-flex flex-wrap align-items-center gap-2">
            <select id="bulkActionSelect" class="form-select form-select-sm rounded-pill px-3" style="width: 220px;" required>
                <option value="" disabled selected>Bulk Actions...</option>
                @if(($status ?? '') === 'trash')
                    <option value="restore">Restore Selected</option>
                    <option value="force_delete">Permanently Delete Selected</option>
                @else
                    <option value="publish">Publish Selected</option>
                    <option value="draft">Revert to Draft Selected</option>
                    <option value="delete">Move Selected to Trash</option>
                @endif
            </select>
            <button type="button" id="applyBulkAction" class="btn btn-sm btn-primary rounded-pill px-3 py-1 fw-semibold">Apply</button>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
            <form action="{{ route('admin.posts.index') }}" method="GET" class="d-flex align-items-center gap-2">
                @if(($status ?? '') === 'trash')
                    <input type="hidden" name="status" value="trash">
                @endif
                <div class="input-group input-group-sm" style="width: 220px;">
                    <span class="input-group-text bg-transparent border-end-0 rounded-start-pill ps-3 text-muted">
                        <i class="bi bi-search" aria-hidden="true"></i>
                    </span>
                    <input type="search" name="search" value="{{ request('search') }}" class="form-control border-start-0 rounded-end-pill" placeholder="Search posts...">
                </div>
            </form>
            <span class="badge bg-body-secondary text-main rounded-pill px-3 py-1.5 extra-small fw-semibold">
                {{ ($status ?? '') === 'trash' ? 'Trashed Posts' : 'Active Posts' }}
            </span>
        </div>
    </div>
</div>

<!-- Posts List -->
<div class="card card-box p-0 border-0 shadow-sm rounded-4 overflow-hidden">
    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
            <thead class="table-light text-muted small">
                <tr>
                    <th style="width: 40px;" class="ps-3"><input type="checkbox" id="selectAll" class="form-check-input"></th>
                    <th style="width: 60px;">#</th>
                    <th scope="col" style="width: 80px;">Image</th>
                    <th scope="col">Title</th>
                    <th scope="col">Author</th>
                    <th scope="col">Categories</th>
                    <th scope="col">Status</th>
                    <th scope="col">Published At</th>
                    <th scope="col" class="text-end pe-3">Actions</th>
                </tr>
            </thead>
            <tbody class="small">
                @forelse($posts as $post)
                    <tr>
                        <td class="ps-3">
                            <input type="checkbox" name="post_ids[]" value="{{ $post->id }}" form="bulkForm" class="form-check-input post-checkbox">
                        </td>
                        <td class="small text-muted fw-bold">
                            {{ $posts->firstItem() + $loop->index }}
                        </td>
                        <td>
                            @if($post->featured_image)
                                <img src="{{ $post->featured_image }}" alt="Thumb" class="rounded border" style="width: 50px; height: 35px; object-fit: cover;" />
                            @else
                                <div class="rounded bg-light border text-muted d-flex align-items-center justify-content-center" style="width: 50px; height: 35px;">
                                    <i class="bi bi-image" style="font-size: 0.8rem;"></i>
                                </div>
                            @endif
                        </td>
                        <td>
                            @if(!$post->trashed())
                                <div class="fw-semibold text-dark">{{ $post->title }}</div>
                                <span class="text-muted" style="font-size: 0.75rem;">/{{ $post->slug }}</span>
                            @else
                                <div class="text-muted text-decoration-line-through">{{ $post->title }}</div>
                                <span class="text-muted" style="font-size: 0.75rem;">/{{ $post->slug }}</span>
                            @endif
                        </td>
                        <td>{{ $post->author?->name ?? 'Editorial Team' }}</td>
                        <td>
                            @if($post->categories->count() > 0)
                                @foreach($post->categories as $category)
                                    <span class="badge bg-light text-dark border">{{ $category->name }}</span>
                                @endforeach
                            @else
                                <span class="text-muted italic">—</span>
                            @endif
                        </td>
                        <td>
                            @if(!$post->trashed())
                                @if($post->status === 'published')
                                    <span class="badge bg-success-subtle text-success px-2 py-1">Published</span>
                                @elseif($post->status === 'draft')
                                    <span class="badge bg-secondary-subtle text-secondary px-2 py-1">Draft</span>
                                @elseif($post->status === 'scheduled')
                                    <span class="badge bg-primary-subtle text-primary px-2 py-1">Scheduled</span>
                                @elseif($post->status === 'pending')
                                    <span class="badge bg-warning-subtle text-warning px-2 py-1">Pending</span>
                                @else
                                    <span class="badge bg-dark-subtle text-dark px-2 py-1">Archived</span>
                                @endif
                            @else
                                <span class="badge bg-danger-subtle text-danger px-2 py-1">Trashed</span>
                            @endif
                        </td>
                        <td class="text-muted">
                            {{ $post->published_at ? $post->published_at->format('Y-m-d H:i') : '—' }}
                        </td>
                        <td class="text-end pe-3">
                            <div class="d-inline-flex align-items-center justify-content-end gap-1.5 flex-nowrap">
                                @if(!$post->trashed())
                                    <!-- Copy Action -->
                                    <form action="{{ route('admin.posts.copy', $post->id) }}" method="POST" class="d-inline">
                                        @csrf
                                        <button type="submit" class="btn btn-sm btn-outline-secondary rounded-circle btn-icon-circle--sm" title="Copy / Duplicate" aria-label="Copy / Duplicate">
                                            <i class="bi bi-copy" aria-hidden="true"></i>
                                        </button>
                                    </form>

                                    <a href="{{ route('admin.posts.show', $post->id) }}" class="btn btn-sm btn-outline-info rounded-circle btn-icon-circle--sm" title="View Preview" aria-label="View Preview">
                                        <i class="bi bi-eye" aria-hidden="true"></i>
                                    </a>
                                    <a href="{{ route('admin.posts.edit', $post->id) }}" class="btn-elite-edit" title="Edit Post">
                                        <i class="bi bi-pencil-square" aria-hidden="true"></i>
                                        <span>Edit</span>
                                    </a>
                                    <form action="{{ route('admin.posts.destroy', $post->id) }}" method="POST" class="d-inline" data-confirm="Move post '{{ $post->title }}' to Trash?">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Move to Trash" aria-label="Move to Trash">
                                            <i class="bi bi-trash" aria-hidden="true"></i>
                                        </button>
                                    </form>
                                @else
                                    <!-- Trashed Actions -->
                                    <form action="{{ route('admin.posts.bulk') }}" method="POST" class="d-inline">
                                        @csrf
                                        <input type="hidden" name="action" value="restore">
                                        <input type="hidden" name="post_ids[]" value="{{ $post->id }}">
                                        <button type="submit" class="btn btn-sm btn-outline-success rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1 text-nowrap" title="Restore Post">
                                            <i class="bi bi-arrow-counterclockwise"></i>
                                            <span>Restore</span>
                                        </button>
                                    </form>

                                    <form action="{{ route('admin.posts.bulk') }}" method="POST" class="d-inline" data-confirm="Permanently delete '{{ $post->title }}'? This cannot be undone.">
                                        @csrf
                                        <input type="hidden" name="action" value="force_delete">
                                        <input type="hidden" name="post_ids[]" value="{{ $post->id }}">
                                        <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Delete Forever" aria-label="Delete Forever">
                                            <i class="bi bi-x-circle" aria-hidden="true"></i>
                                        </button>
                                    </form>
                                @endif
                            </div>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="9" class="text-center py-5 text-muted">
                            <i class="bi bi-journal-text fs-2 text-opacity-50 mb-2 d-block"></i>
                            {{ ($status ?? '') === 'trash' ? 'No items in the Trash Bin.' : 'No posts found.' }}
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>
    @if($posts->hasPages())
        <div class="card-footer bg-transparent border-top border-secondary border-opacity-10 py-3 px-4">
            {{ $posts->links() }}
        </div>
    @endif
</div>
@endsection

@section('scripts')
<script nonce="{{ app('csp_nonce') }}">
    document.addEventListener('DOMContentLoaded', () => {
        const selectAll = document.getElementById('selectAll');
        const checkboxes = document.querySelectorAll('.post-checkbox');
        const applyBulkAction = document.getElementById('applyBulkAction');
        const bulkActionSelect = document.getElementById('bulkActionSelect');
        const bulkForm = document.getElementById('bulkForm');
        const bulkActionInput = document.getElementById('bulkActionInput');

        if (selectAll) {
            selectAll.addEventListener('change', () => {
                checkboxes.forEach(cb => {
                    cb.checked = selectAll.checked;
                });
            });
        }

        if (applyBulkAction) {
            applyBulkAction.addEventListener('click', async () => {
                const action = bulkActionSelect.value;
                if (!action) {
                    window.cmsNotify ? window.cmsNotify('Select Action', 'Please select a bulk action first.', 'error') : alert('Please select a bulk action first.');
                    return;
                }

                const checkedCount = Array.from(checkboxes).filter(cb => cb.checked).length;
                if (checkedCount === 0) {
                    window.cmsNotify ? window.cmsNotify('No Posts Selected', 'Please select at least one post.', 'error') : alert('Please select at least one post.');
                    return;
                }

                const confirmed = window.cmsConfirm
                    ? await window.cmsConfirm(`Perform "${action}" on ${checkedCount} selected posts?`, 'Bulk Action Confirmation', 'Yes, apply action')
                    : confirm(`Are you sure you want to perform this bulk action on ${checkedCount} posts?`);

                if (confirmed) {
                    bulkActionInput.value = action;
                    bulkForm.submit();
                }
            });
        }
    });
</script>
@endsection
