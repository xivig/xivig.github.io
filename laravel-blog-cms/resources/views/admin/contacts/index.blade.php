@extends('layouts.admin')

@section('title', 'Contact Messages')

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
    <div>
        <h1 class="h3 fw-bold text-dark mb-1">Contact Messages</h1>
        <p class="text-muted small mb-0">Read and respond to inquiries submitted by your visitors.</p>
    </div>
    <div>
        @include('admin.partials.trash-toggle', [
            'view' => $view ?? 'active',
            'activeUrl' => route('admin.contacts.index'),
            'trashUrl' => route('admin.contacts.index', ['view' => 'trash']),
            'activeCount' => $activeCount ?? 0,
            'trashCount' => $trashCount ?? 0,
        ])
    </div>
</div>

<div class="card border-0 bg-white shadow-sm">
    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
            <thead class="table-light text-muted small">
                <tr>
                    <th scope="col" class="ps-3">Sender</th>
                    <th scope="col">Subject</th>
                    <th scope="col">Status</th>
                    <th scope="col">Date</th>
                    <th scope="col" class="text-end pe-3">Actions</th>
                </tr>
            </thead>
            <tbody class="small">
                @if($messages->count() > 0)
                    @foreach($messages as $msg)
                        <tr class="{{ $msg->status === 'unread' ? 'fw-semibold bg-light bg-opacity-25' : '' }}">
                            <td class="ps-3">
                                <div class="text-dark">{{ $msg->name }}</div>
                                <div class="text-muted" style="font-size: 0.75rem;">{{ $msg->email }}</div>
                            </td>
                            <td>
                                <span class="text-dark">{{ $msg->subject ?? '(No Subject)' }}</span>
                                <div class="text-muted text-truncate small" style="max-width: 300px;">{{ $msg->message }}</div>
                            </td>
                            <td>
                                @if($msg->status === 'unread')
                                    <span class="badge bg-primary px-2 py-1">New / Unread</span>
                                @elseif($msg->status === 'read')
                                    <span class="badge bg-secondary-subtle text-secondary px-2 py-1">Read</span>
                                @else
                                    <span class="badge bg-success-subtle text-success px-2 py-1">Replied</span>
                                @endif
                            </td>
                            <td class="text-muted">
                                {{ $msg->created_at->format('Y-m-d H:i') }}
                            </td>
                            <td class="text-end pe-3">
                                <div class="d-flex justify-content-end gap-2">
                                    @if(!$msg->trashed())
                                        <a href="{{ route('admin.contacts.show', $msg->id) }}" class="btn btn-sm btn-outline-secondary rounded-circle btn-icon-circle--sm" title="Read Message" aria-label="Read message from {{ $msg->name }}">
                                            <i class="bi bi-eye" aria-hidden="true"></i>
                                        </a>
                                        <form action="{{ route('admin.contacts.destroy', $msg->id) }}" method="POST" data-confirm="Move inquiry to Trash?">
                                            @csrf
                                            @method('DELETE')
                                            <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Move to Trash" aria-label="Move inquiry to Trash">
                                                <i class="bi bi-trash" aria-hidden="true"></i>
                                            </button>
                                        </form>
                                    @else
                                        <form action="{{ route('admin.contacts.restore', $msg->id) }}" method="POST" class="d-inline">
                                            @csrf
                                            <button type="submit" class="btn btn-sm btn-outline-success rounded-pill px-3 fw-semibold" title="Restore">
                                                <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i>Restore
                                            </button>
                                        </form>
                                        <form action="{{ route('admin.contacts.force_delete', $msg->id) }}" method="POST" data-confirm="Permanently delete this inquiry?">
                                            @csrf
                                            @method('DELETE')
                                            <button type="submit" class="btn btn-sm btn-outline-danger rounded-circle btn-icon-circle--sm" title="Delete Forever" aria-label="Delete inquiry forever">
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
                        <td colspan="5" class="text-center py-5 text-muted">
                            <i class="bi bi-chat-right-dots fs-2 text-opacity-50 mb-2 d-block"></i>
                            No contact inquiries submitted yet.
                        </td>
                    </tr>
                @endif
            </tbody>
        </table>
    </div>
    @if($messages->hasPages())
        <div class="card-footer bg-white border-0 py-3">
            {{ $messages->links() }}
        </div>
    @endif
</div>
@endsection
