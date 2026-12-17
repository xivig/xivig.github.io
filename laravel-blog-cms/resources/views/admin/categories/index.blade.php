@extends('layouts.admin')

@section('title', 'Categories')

@section('content')
<div class="d-flex justify-content-between align-items-center mb-4">
    <div>
        <h1 class="h3 fw-bold text-dark mb-1">Categories</h1>
        <p class="text-muted small mb-0">Organize your blog posts into unlimited hierarchical categories.</p>
    </div>
</div>

<div class="row g-4">
    <!-- Left Column: Add New Category -->
    <div class="col-12 col-lg-4">
        <div class="card border-0 p-4 bg-white shadow-sm">
            <h5 class="fw-bold mb-3 text-dark">Add New Category</h5>
            
            <form action="{{ route('admin.categories.store') }}" method="POST">
                @csrf
                
                <div class="mb-3">
                    <label for="name" class="form-label small fw-semibold text-muted">Name</label>
                    <input type="text" class="form-control" id="name" name="name" required placeholder="e.g. Technology" />
                </div>
                
                <div class="mb-3">
                    <label for="slug" class="form-label small fw-semibold text-muted">Slug (Optional)</label>
                    <input type="text" class="form-control" id="slug" name="slug" placeholder="e.g. tech-news" />
                </div>
                
                <div class="mb-3">
                    <label for="parent_id" class="form-label small fw-semibold text-muted">Parent Category</label>
                    <select class="form-select" id="parent_id" name="parent_id">
                        <option value="">None (Root Category)</option>
                        @foreach($parentCategories as $parent)
                            <option value="{{ $parent->id }}">{{ $parent->name }}</option>
                        @endforeach
                    </select>
                </div>
                
                <div class="mb-3">
                    <label for="sort_order" class="form-label small fw-semibold text-muted">Sort Order</label>
                    <input type="number" class="form-control" id="sort_order" name="sort_order" value="0" />
                </div>
                
                <div class="mb-3">
                    <label for="description" class="form-label small fw-semibold text-muted">Description</label>
                    <textarea class="form-control" id="description" name="description" rows="3" placeholder="Category description..."></textarea>
                </div>
                
                <button type="submit" class="btn btn-primary w-100">Add Category</button>
            </form>
        </div>
    </div>

    <!-- Right Column: Categories List -->
    <div class="col-12 col-lg-8">
        <div class="d-flex justify-content-between align-items-center mb-3">
            @include('admin.partials.trash-toggle', [
                'view' => $view ?? 'active',
                'activeUrl' => route('admin.categories.index'),
                'trashUrl' => route('admin.categories.index', ['view' => 'trash']),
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
                            <th scope="col">Parent</th>
                            <th scope="col">Sort</th>
                            <th scope="col">Status</th>
                            <th scope="col" class="text-end pe-3">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="small">
                        @if($categories->count() > 0)
                            @foreach($categories as $category)
                                <tr>
                                    <td class="ps-3 small text-muted fw-bold">{{ $loop->iteration }}</td>
                                    <td class="fw-semibold">{{ $category->name }}</td>
                                    <td class="text-muted">{{ $category->slug }}</td>
                                    <td>
                                        @if($category->parent)
                                            <span class="badge bg-light text-dark border">{{ $category->parent->name }}</span>
                                        @else
                                            <span class="text-muted italic">—</span>
                                        @endif
                                    </td>
                                    <td>{{ $category->sort_order }}</td>
                                    <td>
                                        @if($category->status === 'active')
                                            <span class="badge bg-success-subtle text-success px-2 py-1">Active</span>
                                        @else
                                            <span class="badge bg-secondary-subtle text-secondary px-2 py-1">Inactive</span>
                                        @endif
                                    </td>
                                    <td class="text-end pe-3">
                                        <div class="d-flex justify-content-end gap-2">
                                            @if(!$category->trashed())
                                                <button class="btn btn-sm btn-outline-secondary rounded-circle btn-icon-circle--sm" data-bs-toggle="modal" data-bs-target="#editModal{{ $category->id }}" title="Edit Category" aria-label="Edit {{ $category->name }}">
                                                    <i class="bi bi-pencil" aria-hidden="true"></i>
                                                </button>
                                                <form action="{{ route('admin.categories.destroy', $category->id) }}" method="POST" data-confirm="Move category '{{ $category->name }}' to Trash?">
                                                    @csrf
                                                    @method('DELETE')
                                                    <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Move to Trash" aria-label="Move {{ $category->name }} to Trash">
                                                        <i class="bi bi-trash" aria-hidden="true"></i>
                                                    </button>
                                                </form>
                                            @else
                                                <form action="{{ route('admin.categories.restore', $category->id) }}" method="POST" class="d-inline">
                                                    @csrf
                                                    <button type="submit" class="btn btn-sm btn-outline-success rounded-pill px-3 fw-semibold" title="Restore">
                                                        <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i>Restore
                                                    </button>
                                                </form>
                                                <form action="{{ route('admin.categories.force_delete', $category->id) }}" method="POST" data-confirm="Permanently delete '{{ $category->name }}'?">
                                                    @csrf
                                                    @method('DELETE')
                                                    <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Delete Forever" aria-label="Delete {{ $category->name }} forever">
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
                                <td colspan="7" class="text-center py-4 text-muted">No categories configured yet.</td>
                            </tr>
                        @endif
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</div>

@foreach($categories as $category)
    <!-- Edit Category Modal -->
    <div class="modal fade" id="editModal{{ $category->id }}" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <form action="{{ route('admin.categories.update', $category->id) }}" method="POST" class="modal-content border-0 shadow">
                @csrf
                @method('PUT')
                <div class="modal-header">
                    <h5 class="modal-title fw-bold">Edit Category: {{ $category->name }}</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <div class="mb-3">
                        <label class="form-label small fw-semibold text-muted">Name</label>
                        <input type="text" class="form-control" name="name" value="{{ $category->name }}" required />
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold text-muted">Slug</label>
                        <input type="text" class="form-control" name="slug" value="{{ $category->slug }}" />
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold text-muted">Parent Category</label>
                        <select class="form-select" name="parent_id">
                            <option value="">None (Root Category)</option>
                            @foreach($parentCategories as $parent)
                                @if($parent->id !== $category->id)
                                    <option value="{{ $parent->id }}" {{ $category->parent_id == $parent->id ? 'selected' : '' }}>
                                        {{ $parent->name }}
                                    </option>
                                @endif
                            @endforeach
                        </select>
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold text-muted">Sort Order</label>
                        <input type="number" class="form-control" name="sort_order" value="{{ $category->sort_order }}" />
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold text-muted">Status</label>
                        <select class="form-select" name="status">
                            <option value="active" {{ $category->status === 'active' ? 'selected' : '' }}>Active</option>
                            <option value="inactive" {{ $category->status === 'inactive' ? 'selected' : '' }}>Inactive</option>
                        </select>
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold text-muted">Description</label>
                        <textarea class="form-control" name="description" rows="3">{{ $category->description }}</textarea>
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
