@if ($paginator->hasPages())
    <nav class="xv-pagination-wrap d-flex flex-column flex-sm-row align-items-center justify-content-between gap-3 w-100" aria-label="{{ __('Pagination Navigation') }}">
        <div class="xv-pagination-summary small text-muted">
            Showing
            <span class="fw-bold text-body">{{ number_format($paginator->firstItem() ?? 0) }}</span>&ndash;<span class="fw-bold text-body">{{ number_format($paginator->lastItem() ?? 0) }}</span>
            of
            <span class="fw-bold text-body">{{ number_format($paginator->total()) }}</span>
            results
            <span class="d-none d-md-inline ms-1 text-secondary opacity-75">&bull; Page {{ $paginator->currentPage() }} of {{ $paginator->lastPage() }}</span>
        </div>

        <ul class="xv-pagination pagination mb-0">
            {{-- Previous Page Link --}}
            @if ($paginator->onFirstPage())
                <li class="page-item disabled" aria-disabled="true" aria-label="@lang('pagination.previous')">
                    <span class="page-link xv-page-nav" aria-hidden="true">
                        <i class="bi bi-chevron-left" aria-hidden="true"></i>
                        <span class="d-none d-md-inline ms-1">Prev</span>
                    </span>
                </li>
            @else
                <li class="page-item">
                    <a class="page-link xv-page-nav" href="{{ $paginator->previousPageUrl() }}" rel="prev" aria-label="@lang('pagination.previous')">
                        <i class="bi bi-chevron-left" aria-hidden="true"></i>
                        <span class="d-none d-md-inline ms-1">Prev</span>
                    </a>
                </li>
            @endif

            {{-- Pagination Elements --}}
            @foreach ($elements as $element)
                {{-- "Three Dots" Separator --}}
                @if (is_string($element))
                    <li class="page-item disabled" aria-disabled="true">
                        <span class="page-link xv-page-ellipsis">&hellip;</span>
                    </li>
                @endif

                {{-- Array Of Links --}}
                @if (is_array($element))
                    @foreach ($element as $page => $url)
                        @if ($page == $paginator->currentPage())
                            <li class="page-item active" aria-current="page">
                                <span class="page-link">{{ $page }}</span>
                            </li>
                        @else
                            <li class="page-item">
                                <a class="page-link" href="{{ $url }}">{{ $page }}</a>
                            </li>
                        @endif
                    @endforeach
                @endif
            @endforeach

            {{-- Next Page Link --}}
            @if ($paginator->hasMorePages())
                <li class="page-item">
                    <a class="page-link xv-page-nav" href="{{ $paginator->nextPageUrl() }}" rel="next" aria-label="@lang('pagination.next')">
                        <span class="d-none d-md-inline me-1">Next</span>
                        <i class="bi bi-chevron-right" aria-hidden="true"></i>
                    </a>
                </li>
            @else
                <li class="page-item disabled" aria-disabled="true" aria-label="@lang('pagination.next')">
                    <span class="page-link xv-page-nav" aria-hidden="true">
                        <span class="d-none d-md-inline me-1">Next</span>
                        <i class="bi bi-chevron-right" aria-hidden="true"></i>
                    </span>
                </li>
            @endif
        </ul>
    </nav>
@endif
