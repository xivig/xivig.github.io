@if ($paginator->hasPages())
    <nav class="xv-pagination-wrap d-flex align-items-center justify-content-between gap-3 w-100" aria-label="{{ __('Pagination Navigation') }}">
        <div class="xv-pagination-summary small text-muted">
            Page <span class="fw-bold text-body">{{ $paginator->currentPage() }}</span>
        </div>

        <ul class="xv-pagination pagination mb-0">
            @if ($paginator->onFirstPage())
                <li class="page-item disabled" aria-disabled="true">
                    <span class="page-link xv-page-nav"><i class="bi bi-chevron-left me-1" aria-hidden="true"></i>Prev</span>
                </li>
            @else
                <li class="page-item">
                    <a class="page-link xv-page-nav" href="{{ $paginator->previousPageUrl() }}" rel="prev"><i class="bi bi-chevron-left me-1" aria-hidden="true"></i>Prev</a>
                </li>
            @endif

            @if ($paginator->hasMorePages())
                <li class="page-item">
                    <a class="page-link xv-page-nav" href="{{ $paginator->nextPageUrl() }}" rel="next">Next<i class="bi bi-chevron-right ms-1" aria-hidden="true"></i></a>
                </li>
            @else
                <li class="page-item disabled" aria-disabled="true">
                    <span class="page-link xv-page-nav">Next<i class="bi bi-chevron-right ms-1" aria-hidden="true"></i></span>
                </li>
            @endif
        </ul>
    </nav>
@endif
