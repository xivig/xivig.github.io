@extends('layouts.admin')

@section('title', 'Pages')

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
    <div>
        <h1 class="h3 fw-bold text-dark mb-1">Pages</h1>
        <p class="text-muted small mb-0">Manage custom block pages for your site layout.</p>
    </div>
    <div class="d-flex flex-wrap align-items-center gap-2">
        @include('admin.partials.trash-toggle', [
            'view' => $view ?? 'active',
            'activeUrl' => route('admin.pages.index'),
            'trashUrl' => route('admin.pages.index', ['view' => 'trash']),
            'activeCount' => $activeCount ?? 0,
            'trashCount' => $trashCount ?? 0,
        ])
        <button type="button" class="btn btn-outline-primary rounded-pill px-3" data-bs-toggle="modal" data-bs-target="#importPageTemplateModal">
            <i class="bi bi-upload me-1"></i> Import JSON
        </button>
        <a href="{{ route('admin.pages.create') }}" class="btn btn-primary rounded-pill px-3">
            <i class="bi bi-plus-lg me-1"></i> Add New Page
        </a>
    </div>
</div>

<!-- Pages List -->
<div class="card border-0 bg-white shadow-sm">
    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
            <thead class="table-light text-muted small">
                <tr>
                    <th scope="col" class="ps-3" style="width: 60px;">#</th>
                    <th scope="col">Title</th>
                    <th scope="col">Slug</th>
                    <th scope="col">Author</th>
                    <th scope="col">Layout</th>
                    <th scope="col">Status</th>
                    <th scope="col">Published At</th>
                    <th scope="col" class="text-end pe-3">Actions</th>
                </tr>
            </thead>
            <tbody class="small">
                @if($pages->count() > 0)
                    @foreach($pages as $page)
                        <tr>
                            <td class="ps-3 small text-muted fw-bold">
                                {{ $pages->firstItem() + $loop->index }}
                            </td>
                            <td class="fw-semibold text-dark">{{ $page->title }}</td>
                            <td class="text-muted">/{{ $page->slug }}</td>
                            <td>{{ $page->author?->name ?? 'Editorial Team' }}</td>
                            <td>
                                <span class="badge bg-light text-dark border">{{ $page->layout }}</span>
                            </td>
                            <td>
                                @if($page->status === 'published')
                                    <span class="badge bg-success-subtle text-success px-2 py-1">Published</span>
                                @else
                                    <span class="badge bg-secondary-subtle text-secondary px-2 py-1">Draft</span>
                                @endif
                            </td>
                            <td class="text-muted">
                                {{ $page->published_at ? $page->published_at->format('Y-m-d H:i') : '—' }}
                            </td>
                            <td class="text-end pe-3">
                                <div class="d-flex justify-content-end gap-2">
                                    @if(!$page->trashed())
                                        <a href="{{ route('admin.pages.export', $page->id) }}" class="btn btn-sm btn-outline-primary rounded-circle btn-icon-circle--sm" title="Export JSON Template" aria-label="Export {{ $page->title }}">
                                            <i class="bi bi-download" aria-hidden="true"></i>
                                        </a>
                                        <a href="{{ route('admin.pages.edit', $page->id) }}" class="btn btn-sm btn-outline-secondary rounded-circle btn-icon-circle--sm" title="Edit Page" aria-label="Edit {{ $page->title }}">
                                            <i class="bi bi-pencil" aria-hidden="true"></i>
                                        </a>
                                        <form action="{{ route('admin.pages.destroy', $page->id) }}" method="POST" data-confirm="Move page '{{ $page->title }}' to Trash?">
                                            @csrf
                                            @method('DELETE')
                                            <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Move to Trash" aria-label="Move {{ $page->title }} to Trash">
                                                <i class="bi bi-trash" aria-hidden="true"></i>
                                            </button>
                                        </form>
                                    @else
                                        <form action="{{ route('admin.pages.restore', $page->id) }}" method="POST" class="d-inline">
                                            @csrf
                                            <button type="submit" class="btn btn-sm btn-outline-success rounded-pill px-3 fw-semibold" title="Restore">
                                                <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i>Restore
                                            </button>
                                        </form>
                                        <form action="{{ route('admin.pages.force_delete', $page->id) }}" method="POST" data-confirm="Permanently delete '{{ $page->title }}'? This cannot be undone.">
                                            @csrf
                                            @method('DELETE')
                                            <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Delete Forever" aria-label="Delete {{ $page->title }} forever">
                                                <i class="bi bi-x-circle" aria-hidden="true"></i>
                                            </button>
                                        </form>
                                    @endif
                                </div>
                            </td>
                        </tr>
                    @endforeach
                @else
                    <tr>
                        <td colspan="8" class="text-center py-5 text-muted">
                            <i class="bi bi-file-earmark-richtext fs-2 text-opacity-50 mb-2 d-block"></i>
                            @if(($view ?? 'active') === 'trash')
                                No trashed pages found.
                            @else
                                No pages found. <a href="{{ route('admin.pages.create') }}">Create your first page</a>.
                            @endif
                        </td>
                    </tr>
                @endif
            </tbody>
        </table>
    </div>
    @if($pages->hasPages())
        <div class="card-footer bg-white border-0 py-3">
            {{ $pages->links() }}
        </div>
    @endif
</div>

<!-- Import Page JSON Modal -->
<div class="modal fade" id="importPageTemplateModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
        <form action="{{ route('admin.pages.import') }}" method="POST" enctype="multipart/form-data" class="modal-content border-0 shadow">
            @csrf
            <div class="modal-header border-0 pb-0">
                <h5 class="modal-title fw-bold">Import Page Template (JSON)</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <label class="form-label small fw-semibold">Template File (.json)</label>
                <input type="file" name="template_file" accept=".json,application/json" class="form-control mb-3">
                <label class="form-label small fw-semibold">Or Paste JSON Payload</label>
                <textarea name="template_json" rows="5" class="form-control font-monospace small" placeholder='{"title":"Landing Page","layout":"default","blocks":[]}'></textarea>
            </div>
            <div class="modal-footer border-0 pt-0">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-3" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-primary rounded-pill px-4">Import Draft Page</button>
            </div>
        </form>
    </div>
</div>
@endsection
