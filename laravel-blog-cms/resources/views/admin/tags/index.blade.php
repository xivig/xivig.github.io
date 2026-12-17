@extends('layouts.admin')

@section('title', 'Tags')

@section('content')
<div class="d-flex justify-content-between align-items-center mb-4">
    <div>
        <h1 class="h3 fw-bold text-dark mb-1">Tags</h1>
        <p class="text-muted small mb-0">Manage keyword tags to help users discover related blog posts.</p>
    </div>
</div>

<div class="row g-4">
    <!-- Left Column: Add New Tag -->
    <div class="col-12 col-lg-4">
        <div class="card border-0 p-4 bg-white shadow-sm">
            <h5 class="fw-bold mb-3 text-dark">Add New Tag</h5>
            
            <form action="{{ route('admin.tags.store') }}" method="POST">
                @csrf
                
                <div class="mb-3">
                    <label for="name" class="form-label small fw-semibold text-muted">Name</label>
                    <input type="text" class="form-control" id="name" name="name" required placeholder="e.g. Tutorials" />
                </div>
                
                <div class="mb-3">
                    <label for="slug" class="form-label small fw-semibold text-muted">Slug (Optional)</label>
                    <input type="text" class="form-control" id="slug" name="slug" placeholder="e.g. tutorials" />
                </div>
                
                <div class="mb-3">
                    <label for="description" class="form-label small fw-semibold text-muted">Description</label>
                    <textarea class="form-control" id="description" name="description" rows="3" placeholder="Tag description..."></textarea>
                </div>
                
                <button type="submit" class="btn btn-primary w-100">Add Tag</button>
            </form>
        </div>
    </div>

    <!-- Right Column: Tags List -->
    <div class="col-12 col-lg-8">
        <div class="d-flex justify-content-between align-items-center mb-3">
            @include('admin.partials.trash-toggle', [
                'view' => $view ?? 'active',
                'activeUrl' => route('admin.tags.index'),
                'trashUrl' => route('admin.tags.index', ['view' => 'trash']),
                'activeCount' => $activeCount ?? 0,
                'trashCount' => $trashCount ?? 0,
            ])
        </div>
        <div class="card border-0 bg-white shadow-sm">
            <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                    <thead class="table-light text-muted small">
                        <tr>
                            <th scope="col" class="ps-3" style="width: 60px;">#</th>
                            <th scope="col">Name</th>
                            <th scope="col">Slug</th>
                            <th scope="col">Description</th>
                            <th scope="col" class="text-end pe-3">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="small">
                        @if($tags->count() > 0)
                            @foreach($tags as $tag)
                                <tr>
                                    <td class="ps-3 small text-muted fw-bold">
                                        {{ $tags->firstItem() + $loop->index }}
                                    </td>
                                    <td class="fw-semibold">{{ $tag->name }}</td>
                                    <td class="text-muted">{{ $tag->slug }}</td>
                                    <td class="text-truncate" style="max-width: 250px;">{{ $tag->description ?? '—' }}</td>
                                    <td class="text-end pe-3">
                                        <div class="d-flex justify-content-end gap-2">
                                            @if(!$tag->trashed())
                                                <button class="btn btn-sm btn-outline-secondary rounded-circle btn-icon-circle--sm" data-bs-toggle="modal" data-bs-target="#editModal{{ $tag->id }}" title="Edit Tag" aria-label="Edit {{ $tag->name }}">
                                                    <i class="bi bi-pencil" aria-hidden="true"></i>
                                                </button>
                                                <form action="{{ route('admin.tags.destroy', $tag->id) }}" method="POST" data-confirm="Move tag '{{ $tag->name }}' to Trash?">
                                                    @csrf
                                                    @method('DELETE')
                                                    <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Move to Trash" aria-label="Move {{ $tag->name }} to Trash">
                                                        <i class="bi bi-trash" aria-hidden="true"></i>
                                                    </button>
                                                </form>
                                            @else
                                                <form action="{{ route('admin.tags.restore', $tag->id) }}" method="POST" class="d-inline">
                                                    @csrf
                                                    <button type="submit" class="btn btn-sm btn-outline-success rounded-pill px-3 fw-semibold" title="Restore">
                                                        <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i>Restore
                                                    </button>
                                                </form>
                                                <form action="{{ route('admin.tags.force_delete', $tag->id) }}" method="POST" data-confirm="Permanently delete '{{ $tag->name }}'?">
                                                    @csrf
                                                    @method('DELETE')
                                                    <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Delete Forever" aria-label="Delete {{ $tag->name }} forever">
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
                                <td colspan="5" class="text-center py-4 text-muted">No tags configured yet.</td>
                            </tr>
                        @endif
                    </tbody>
                </table>
            </div>
            @if($tags->hasPages())
                <div class="card-footer bg-white border-0 py-3">
                    {{ $tags->links() }}
                </div>
            @endif
        </div>
    </div>
</div>

@foreach($tags as $tag)
    <!-- Edit Tag Modal -->
    <div class="modal fade" id="editModal{{ $tag->id }}" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <form action="{{ route('admin.tags.update', $tag->id) }}" method="POST" class="modal-content border-0 shadow">
                @csrf
                @method('PUT')
                <div class="modal-header">
                    <h5 class="modal-title fw-bold">Edit Tag: {{ $tag->name }}</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <div class="mb-3">
                        <label class="form-label small fw-semibold text-muted">Name</label>
                        <input type="text" class="form-control" name="name" value="{{ $tag->name }}" required />
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold text-muted">Slug</label>
                        <input type="text" class="form-control" name="slug" value="{{ $tag->slug }}" />
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold text-muted">Description</label>
                        <textarea class="form-control" name="description" rows="3">{{ $tag->description }}</textarea>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
                    <button type="submit" class="btn btn-primary">Save Changes</button>
                </div>
            </form>
        </div>
    </div>
@endforeach
@endsection
