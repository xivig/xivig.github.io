@extends('layouts.frontend')

@section('meta')
    <title>Search Articles &amp; Documentation | XIVIG</title>
    <meta name="description" content="Full-text faceted search across XIVIG engineering guides, tutorials, and articles.">
@endsection

@section('content')
<section class="py-5">
    <div class="container py-3">
        <div class="text-center mb-4">
            <span class="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-1.5 small fw-bold mb-2">
                Full-Text Search Index
            </span>
            <h1 class="display-6 fw-black mb-2">Search Articles &amp; Guides</h1>
            <p class="text-muted mb-0">Filter by keyword, category, tag, author, locale, or publication date.</p>
        </div>

        <form action="{{ route('frontend.search.index') }}" method="GET" class="card border-0 shadow-sm rounded-4 p-4 mb-5">
            <div class="row g-3 align-items-end">
                <div class="col-12 col-lg-5">
                    <label for="searchQueryInput" class="form-label small fw-semibold">Keyword</label>
                    <input id="searchQueryInput" type="search" name="q" value="{{ $query }}" class="form-control rounded-pill px-3" placeholder="Search titles, topics, or code examples...">
                </div>
                <div class="col-6 col-md-3 col-lg-2">
                    <label for="searchCategory" class="form-label small fw-semibold">Category</label>
                    <select id="searchCategory" name="category" class="form-select rounded-pill">
                        <option value="">All Categories</option>
                        @foreach($categories as $cat)
                            <option value="{{ $cat->slug }}" {{ $categorySlug === $cat->slug ? 'selected' : '' }}>{{ $cat->name }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="col-6 col-md-3 col-lg-2">
                    <label for="searchTag" class="form-label small fw-semibold">Tag</label>
                    <select id="searchTag" name="tag" class="form-select rounded-pill">
                        <option value="">All Tags</option>
                        @foreach($tags as $t)
                            <option value="{{ $t->slug }}" {{ $tagSlug === $t->slug ? 'selected' : '' }}>#{{ $t->name }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="col-6 col-md-3 col-lg-1">
                    <label for="searchLocale" class="form-label small fw-semibold">Lang</label>
                    <select id="searchLocale" name="locale" class="form-select rounded-pill">
                        <option value="">All</option>
                        @foreach($availableLocales as $loc)
                            <option value="{{ $loc }}" {{ $locale === $loc ? 'selected' : '' }}>{{ strtoupper($loc) }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="col-6 col-md-3 col-lg-2 d-flex gap-2">
                    <button type="submit" class="btn btn-primary rounded-pill w-100 fw-bold">Search</button>
                </div>
            </div>
            <div class="row g-3 mt-1 align-items-end">
                <div class="col-6 col-md-3">
                    <label for="searchAuthor" class="form-label small fw-semibold">Author</label>
                    <select id="searchAuthor" name="author" class="form-select form-select-sm rounded-pill">
                        <option value="">Any Author</option>
                        @foreach($authors as $a)
                            <option value="{{ $a->id }}" {{ (int) $authorId === (int) $a->id ? 'selected' : '' }}>{{ $a->name }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="col-6 col-md-3">
                    <label for="searchDateFrom" class="form-label small fw-semibold">Published After</label>
                    <input id="searchDateFrom" type="date" name="date_from" value="{{ $dateFrom }}" class="form-control form-control-sm rounded-pill">
                </div>
                <div class="col-6 col-md-3">
                    <label for="searchDateTo" class="form-label small fw-semibold">Published Before</label>
                    <input id="searchDateTo" type="date" name="date_to" value="{{ $dateTo }}" class="form-control form-control-sm rounded-pill">
                </div>
                <div class="col-6 col-md-3">
                    <label for="searchSort" class="form-label small fw-semibold">Sort</label>
                    <select id="searchSort" name="sort" class="form-select form-select-sm rounded-pill">
                        <option value="latest" {{ $sort === 'latest' ? 'selected' : '' }}>Latest Published</option>
                        <option value="popular" {{ $sort === 'popular' || $sort === 'views' ? 'selected' : '' }}>Most Viewed</option>
                    </select>
                </div>
            </div>
        </form>

        <div class="d-flex justify-content-between align-items-center mb-3">
            <span class="small text-muted">Showing <strong>{{ $posts->total() }}</strong> matching article(s)</span>
            @if($query !== '' || $categorySlug !== '' || $tagSlug !== '' || $locale !== '' || $authorId || $dateFrom !== '' || $dateTo !== '')
                <a href="{{ route('frontend.search.index') }}" class="small fw-semibold text-decoration-none">Clear all filters</a>
            @endif
        </div>

        <div class="row g-4">
            @forelse($posts as $post)
                <div class="col-md-6 col-lg-4">
                    <article class="card h-100 border-0 shadow-sm rounded-4 overflow-hidden p-4">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="badge bg-primary bg-opacity-10 text-primary rounded-pill px-2.5 py-1 extra-small fw-bold">
                                {{ $post->categories->first()?->name ?? 'Engineering' }}
                            </span>
                            <span class="extra-small text-muted text-uppercase fw-bold">{{ strtoupper($post->locale ?? 'en') }}</span>
                        </div>
                        <h2 class="h5 fw-bold mb-2">
                            <a href="{{ route('frontend.posts.show', $post->slug) }}" class="text-decoration-none text-reset">
                                {{ $post->title }}
                            </a>
                        </h2>
                        <p class="small text-muted mb-3">{{ \Illuminate\Support\Str::limit(strip_tags((string) ($post->excerpt ?: $post->content)), 120) }}</p>
                        <div class="mt-auto d-flex justify-content-between align-items-center extra-small text-muted">
                            <span>{{ $post->author?->name ?? 'Editorial Team' }}</span>
                            <span>{{ optional($post->published_at ?? $post->created_at)->format('M d, Y') }}</span>
                        </div>
                    </article>
                </div>
            @empty
                <div class="col-12">
                    <div class="card border-0 shadow-sm rounded-4 p-5 text-center">
                        <i class="bi bi-search fs-1 text-muted opacity-50 mb-2"></i>
                        <h3 class="h5 fw-bold mb-1">No matching articles found</h3>
                        <p class="small text-muted mb-0">Try broadening your search terms or clearing active filters.</p>
                    </div>
                </div>
            @endforelse
        </div>

        @if($posts->hasPages())
            <div class="mt-4 d-flex justify-content-center">
                {{ $posts->links() }}
            </div>
        @endif
    </div>
</section>
@endsection
