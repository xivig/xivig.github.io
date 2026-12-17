@php
    $isTrashView = ($view ?? 'active') === 'trash';
    $activeUrl = $activeUrl ?? url()->current();
    $trashUrl = $trashUrl ?? (url()->current() . '?view=trash');
    $activeLabel = $activeLabel ?? 'Active';
    $trashLabel = $trashLabel ?? 'Trash';
@endphp
<div class="d-inline-flex align-items-center gap-1 p-1 rounded-pill border bg-body shadow-2xs" role="tablist" aria-label="View mode switcher">
    <a href="{{ $activeUrl }}"
       class="btn btn-sm rounded-pill px-3 fw-semibold border-0 {{ !$isTrashView ? 'btn-dark text-white shadow-sm' : 'text-muted' }}"
       role="tab"
       aria-selected="{{ !$isTrashView ? 'true' : 'false' }}">
        <span>{{ $activeLabel }}</span>
        @if(isset($activeCount) && $activeCount > 0)
            <span class="badge rounded-pill ms-1 {{ !$isTrashView ? 'bg-white bg-opacity-20 text-white' : 'bg-secondary-subtle text-secondary' }}" style="font-size: 0.68rem;">{{ $activeCount }}</span>
        @endif
    </a>
    <a href="{{ $trashUrl }}"
       class="btn btn-sm rounded-pill px-3 fw-semibold border-0 {{ $isTrashView ? 'btn-danger text-white shadow-sm' : 'text-muted' }}"
       role="tab"
       aria-selected="{{ $isTrashView ? 'true' : 'false' }}">
        <i class="bi bi-trash3 me-1" aria-hidden="true"></i><span>{{ $trashLabel }}</span>
        @if(isset($trashCount) && $trashCount > 0)
            <span class="badge rounded-pill ms-1 {{ $isTrashView ? 'bg-white bg-opacity-20 text-white' : 'bg-danger-subtle text-danger' }}" style="font-size: 0.68rem;">{{ $trashCount }}</span>
        @endif
    </a>
</div>
