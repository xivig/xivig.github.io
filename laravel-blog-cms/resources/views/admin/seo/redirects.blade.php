@extends('layouts.admin')

@section('title', 'Redirect Manager')

@section('content')
<div class="d-flex justify-content-between align-items-center mb-4">
    <div>
        <h1 class="h3 fw-bold text-dark mb-1">Redirect Manager</h1>
        <p class="text-muted small mb-0">Manage 301 and 302 URL redirects to preserve SEO rankings.</p>
    </div>
</div>

<div class="row g-4">
    <!-- Left Column: Add Redirect Mapping -->
    <div class="col-12 col-lg-4">
        <div class="card border-0 p-4 bg-white shadow-sm">
            <h5 class="fw-bold mb-3 text-dark">Add Redirect Link</h5>
            
            <form action="{{ route('admin.seo.redirects.store') }}" method="POST">
                @csrf
                
                <div class="mb-3">
                    <label for="old_url" class="form-label small fw-semibold text-muted">Old URL Path</label>
                    <input type="text" class="form-control" id="old_url" name="old_url" required placeholder="e.g. /old-blog-post" />
                    <span class="text-muted small" style="font-size: 0.7rem;">Enter the relative URL path to intercept.</span>
                </div>
                
                <div class="mb-3">
                    <label for="new_url" class="form-label small fw-semibold text-muted">New URL / Destination</label>
                    <input type="text" class="form-control" id="new_url" name="new_url" required placeholder="e.g. /posts/new-improved-slug" />
                    <span class="text-muted small" style="font-size: 0.7rem;">Enter the absolute destination link or relative path.</span>
                </div>
                
                <div class="mb-4">
                    <label for="type" class="form-label small fw-semibold text-muted">Redirect Status Code</label>
                    <select class="form-select" id="type" name="type">
                        <option value="301" selected>301 Moved Permanently (Recommended)</option>
                        <option value="302">302 Found / Temporary Redirect</option>
                    </select>
                </div>
                
                <button type="submit" class="btn btn-primary w-100">Add Mapping</button>
            </form>
        </div>
    </div>

    <!-- Right Column: Redirects List -->
    <div class="col-12 col-lg-8">
        <div class="card border-0 bg-white shadow-sm">
            <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                    <thead class="table-light text-muted small">
                        <tr>
                            <th scope="col" class="ps-3">Old Path</th>
                            <th scope="col">Destination URL</th>
                            <th scope="col">Type</th>
                            <th scope="col" class="text-end pe-3">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="small">
                        @if($redirects->count() > 0)
                            @foreach($redirects as $redirect)
                                <tr>
                                    <td class="fw-semibold ps-3 text-dark">{{ $redirect->old_url }}</td>
                                    <td>
                                        <span class="text-muted">{{ $redirect->new_url }}</span>
                                    </td>
                                    <td>
                                        @if($redirect->type === 301)
                                            <span class="badge bg-success-subtle text-success px-2 py-1">301 Permanent</span>
                                        @else
                                            <span class="badge bg-warning-subtle text-warning px-2 py-1">302 Temporary</span>
                                        @endif
                                    </td>
                                    <td class="text-end pe-3">
                                        <div class="d-flex justify-content-end gap-2">
                                            <!-- Edit Trigger -->
                                            <button class="btn btn-sm btn-outline-secondary rounded-circle btn-icon-circle--sm" data-bs-toggle="modal" data-bs-target="#editModal{{ $redirect->id }}" title="Edit" aria-label="Edit redirect">
                                                <i class="bi bi-pencil" aria-hidden="true"></i>
                                            </button>
                                            
                                            <!-- Delete Form -->
                                            <form action="{{ route('admin.seo.redirects.destroy', $redirect->id) }}" method="POST" data-confirm="Are you sure you want to delete this redirect?">
                                                @csrf
                                                @method('DELETE')
                                                <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Delete" aria-label="Delete redirect">
                                                    <i class="bi bi-trash" aria-hidden="true"></i>
                                                </button>
                                            </form>
                                        </div>
                                    </td>
                                </tr>
                            @endforeach
                        @else
                            <tr>
                                <td colspan="4" class="text-center py-4 text-muted">No custom redirect mappings defined yet.</td>
                            </tr>
                        @endif
                    </tbody>
                </table>
            </div>
            @if($redirects->hasPages())
                <div class="card-footer bg-white border-0 py-3">
                    {{ $redirects->links() }}
                </div>
            @endif
        </div>
    </div>
</div>

@foreach($redirects as $redirect)
    <!-- Edit Modal -->
    <div class="modal fade" id="editModal{{ $redirect->id }}" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <form action="{{ route('admin.seo.redirects.update', $redirect->id) }}" method="POST" class="modal-content border-0 shadow">
                @csrf
                @method('PUT')
                <div class="modal-header">
                    <h5 class="modal-title fw-bold">Edit Redirect</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <div class="mb-3">
                        <label class="form-label small fw-semibold text-muted">Old URL Path</label>
                        <input type="text" class="form-control" name="old_url" value="{{ $redirect->old_url }}" required />
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold text-muted">Destination URL</label>
                        <input type="text" class="form-control" name="new_url" value="{{ $redirect->new_url }}" required />
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold text-muted">Redirect Type</label>
                        <select class="form-select" name="type">
                            <option value="301" {{ $redirect->type === 301 ? 'selected' : '' }}>301 Moved Permanently</option>
                            <option value="302" {{ $redirect->type === 302 ? 'selected' : '' }}>302 Temporary Redirect</option>
                        </select>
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
