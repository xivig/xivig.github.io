@extends('layouts.admin')

@section('title', 'Widgets Manager')

@section('content')
<div class="d-flex justify-content-between align-items-center mb-4">
    <div>
        <h1 class="h3 fw-bold text-dark mb-1">Widgets</h1>
        <p class="text-muted small mb-0">Enable, configure, and reorder sidebar or footer widgets.</p>
    </div>
</div>

<div class="card border-0 bg-white shadow-sm">
    <div class="card-header bg-white border-0 py-3">
        <h5 class="fw-bold mb-0 text-dark">Active System Widgets</h5>
    </div>
    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
            <thead class="table-light text-muted small">
                <tr>
                    <th scope="col" class="ps-3">Widget Name</th>
                    <th scope="col">Type</th>
                    <th scope="col">Status</th>
                    <th scope="col" class="text-end pe-3">Actions</th>
                </tr>
            </thead>
            <tbody class="small">
                @foreach($widgets as $widget)
                    <tr>
                        <td class="ps-3 fw-semibold text-dark">{{ $widget['name'] }}</td>
                        <td class="text-muted">{{ $widget['type'] }}</td>
                        <td>
                            <span class="badge bg-success-subtle text-success px-2 py-1">Active</span>
                        </td>
                        <td class="text-end pe-3">
                            <a href="{{ $widget['url'] ?? url('/admin/menus') }}" class="btn btn-sm btn-outline-secondary">Configure</a>
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>
</div>
@endsection
