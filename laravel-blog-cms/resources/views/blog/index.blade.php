@extends('layouts.frontend')

@section('meta')
    <title>XIVIG Journal — Published Articles &amp; Engineering Insights</title>
    <meta name="description" content="Explore published articles, technical deep dives, architecture notes, and editorial guides on the XIVIG Enterprise Laravel CMS." />
@endsection

@section('body_class', 'home-layout public-journal home-brand-page')

@section('styles')
<style>
    .journal-filters a.journal-filter-link {
        color: #475569;
        background: #fff;
        border: 1px solid #e2e8f0;
        border-radius: 999px;
        padding: .5rem .9rem;
        font-size: .82rem;
        font-weight: 650;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: .35rem;
        transition: all .18s;
    }
    .journal-filters a.journal-filter-link:hover,
    .journal-filters a.journal-filter-link.is-active {
        border-color: var(--xv-brand, #4059e8);
        background: var(--xv-brand, #4059e8);
        color: #fff;
    }
    html[data-bs-theme="dark"] .journal-filters a.journal-filter-link {
        color: #cbd5e1;
        background-color: #171e2d;
        border-color: #30384a;
    }
    html[data-bs-theme="dark"] .journal-filters a.journal-filter-link:hover,
    html[data-bs-theme="dark"] .journal-filters a.journal-filter-link.is-active {
        border-color: var(--xv-brand, #4059e8);
        background: var(--xv-brand, #4059e8);
        color: #fff;
    }
    .journal-featured-card {
        border-radius: 1.5rem;
        overflow: hidden;
        transition: transform .22s ease, box-shadow .22s ease;
    }
    .journal-featured-card:hover {
        transform: translateY(-4px);
    }
    .journal-featured-card__media {
        display: block;
        position: relative;
        aspect-ratio: 16 / 9;
        overflow: hidden;
    }
    .journal-featured-card__media img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
    }
    .journal-featured-card__badge {
        position: absolute;
        top: 1rem;
        left: 1rem;
        background: rgba(15, 23, 42, 0.78);
        color: #fff;
        backdrop-filter: blur(8px);
        padding: .35rem .8rem;
        border-radius: 999px;
        font-size: .75rem;
        font-weight: 700;
        letter-spacing: .04em;
        text-transform: uppercase;
    }
    .journal-pagination-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        margin-top: 2rem;
    }
    .journal-pagination-bar .journal-count {
        margin: 0;
        text-align: left;
    }
    .journal-active-chip {
        display: inline-flex;
        align-items: center;
        gap: .45rem;
        padding: .35rem .8rem;
        border-radius: 999px;
        background: rgba(64, 89, 232, 0.1);
        color: var(--xv-brand, #4059e8);
        font-size: .8rem;
        font-weight: 600;
        text-decoration: none;
    }
    .journal-card__footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
    }
    .journal-author {
        display: inline-flex;
        align-items: center;
        gap: 0.6rem;
        min-width: 0;
        flex: 1 1 auto;
    }
    .journal-card__footer a.journal-read-link {
        width: auto;
        height: auto;
        border-radius: 9999px;
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        padding: 0.4rem 0.9rem;
        white-space: nowrap;
        flex-shrink: 0;
        line-height: 1.2;
    }
    .journal-search {
        border-radius: 999px !important;
        padding: 0.38rem 0.42rem 0.38rem 1.05rem !important;
        background: var(--landing-bg, #ffffff) !important;
        border: 1px solid var(--glass-card-border, #e2e8f0) !important;
        box-shadow: 0 4px 16px -6px rgba(15, 23, 42, 0.08);
        transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
    }
    .journal-search:focus-within {
        border-color: var(--xv-brand, #4059e8) !important;
        box-shadow: 0 0 0 3px rgba(var(--xv-brand-rgb, 64, 89, 232), 0.2) !important;
    }
    .journal-search .journal-search__input,
    html[data-bs-theme="dark"] .journal-search .journal-search__input,
    .journal-search input {
        border: 0 !important;
        outline: none !important;
        box-shadow: none !important;
        background: transparent !important;
        background-color: transparent !important;
        padding: 0.35rem 0.25rem !important;
        min-width: 0;
        flex: 1 1 auto;
        color: var(--landing-text-main, #0f172a) !important;
    }
    .journal-search .journal-search__input:focus,
    .journal-search .journal-search__input:focus-visible,
    .journal-search input:focus,
    .journal-search input:focus-visible {
        border: 0 !important;
        outline: none !important;
        box-shadow: none !important;
    }
    .journal-search .journal-search__input::placeholder,
    .journal-search input::placeholder {
        color: var(--landing-text-muted, #64748b) !important;
        opacity: 0.85;
    }
    html[data-bs-theme="dark"] .journal-search {
        background: rgba(15, 23, 42, 0.78) !important;
        border-color: rgba(148, 163, 184, 0.26) !important;
        color: #f1f5f9 !important;
    }
    html[data-bs-theme="dark"] .journal-search .journal-search__input,
    html[data-bs-theme="dark"] .journal-search input {
        color: #f8fafc !important;
    }
    html[data-bs-theme="dark"] .journal-search .journal-search__input::placeholder,
    html[data-bs-theme="dark"] .journal-search input::placeholder {
        color: #94a3b8 !important;
    }
</style>
@endsection

@section('content')
@php
    $normalizeImg = function (?string $url): ?string {
        if (!$url) {
            return null;
        }
        $clean = preg_replace('#^https?://localhost(?::\d+)?(/(?:storage|media-storage)/)#i', '$1', $url);
        if (!preg_match('#^(https?://|data:|/)#i', $clean)) {
            $clean = '/' . ltrim($clean, '/');
        }
        return $clean;
    };

    $featuredImg = $featuredPost ? ($normalizeImg($featuredPost->featured_image) ?: asset('assets/dashboard-banner.png')) : asset('assets/dashboard-banner.png');
    $featuredDate = $featuredPost ? ($featuredPost->published_at ? $featuredPost->published_at->format('M d, Y') : $featuredPost->created_at->format('M d, Y')) : '';
    $hasFilters = $search !== '' || ($activeCategory !== '' && $activeCategory !== 'all') || $activeTag !== '' || $activeAuthorId;
@endphp

<main id="main-content" tabindex="-1">
    <section class="hero-section">
        <div class="hero-bg-grid" aria-hidden="true"></div>
        <div class="hero-glow-orb hero-glow-orb--primary" aria-hidden="true"></div>
        <div class="hero-glow-orb hero-glow-orb--cyan" aria-hidden="true"></div>
        <div class="container">
            <div class="row align-items-center g-5">
                <div class="col-lg-7">
                    <div class="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 text-primary fw-bold extra-small mb-3">
                        <span class="journal-hero__dot" aria-hidden="true"></span>
                        <span>XIVIG Journal &amp; Engineering Notes</span>
                    </div>
                    <h1 class="display-4 fw-black mb-3">Design systems, Laravel craft &amp; shipping notes.</h1>
                    <p class="lead text-secondary mb-4" style="max-width: 620px;">
                        Practical deep dives on modular Laravel architecture, editorial workflows, responsive typography, and high-trust product engineering written straight from our live CMS.
                    </p>
                    <div class="d-flex flex-wrap align-items-center gap-3 mb-4">
                        <a href="#journal-archive" class="btn btn-primary btn-lg rounded-pill px-4 fw-bold shadow-primary d-inline-flex align-items-center gap-2">
                            <span>Browse Articles</span>
                            <i class="bi bi-arrow-down-short fs-5" aria-hidden="true"></i>
                        </a>
                        <a href="{{ url('/') }}" class="btn btn-outline-secondary btn-lg rounded-pill px-4 fw-semibold d-inline-flex align-items-center gap-2">
                            <i class="bi bi-house" aria-hidden="true"></i>
                            <span>Back to Home</span>
                        </a>
                    </div>
                    <div class="row g-3 pt-2" style="max-width: 540px;">
                        <div class="col-4">
                            <div class="glass-card p-3 rounded-4 h-100">
                                <div class="fs-4 fw-black text-dark">{{ $totalPostsCount }}</div>
                                <div class="extra-small text-secondary fw-semibold">Published stories</div>
                            </div>
                        </div>
                        <div class="col-4">
                            <div class="glass-card p-3 rounded-4 h-100">
                                <div class="fs-4 fw-black text-dark">{{ $categories->count() }}</div>
                                <div class="extra-small text-secondary fw-semibold">Active categories</div>
                            </div>
                        </div>
                        <div class="col-4">
                            <div class="glass-card p-3 rounded-4 h-100">
                                <div class="fs-4 fw-black text-dark">{{ $totalReadingMinutes }} min</div>
                                <div class="extra-small text-secondary fw-semibold">Reading library</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="col-lg-5">
                    @if($featuredPost)
                        <article class="journal-featured-card glass-card shadow-lg">
                            <a href="{{ route('frontend.posts.show', $featuredPost->slug) }}" class="journal-featured-card__media">
                                <img src="{{ $featuredImg }}" alt="{{ $featuredPost->title }}" loading="eager">
                                <span class="journal-featured-card__badge">
                                    {{ $featuredPost->featured ? 'Featured Story' : 'Latest Dispatch' }}
                                </span>
                            </a>
                            <div class="p-4">
                                <div class="journal-meta mb-2">
                                    <span>{{ $featuredPost->categories->first()?->name ?? 'Journal' }}</span>
                                    <span>&bull;</span>
                                    <span>{{ $featuredDate }}</span>
                                    <span>&bull;</span>
                                    <span>{{ max(1, (int) $featuredPost->reading_time) }} min read</span>
                                </div>
                                <h2 class="h4 fw-bold mb-2">
                                    <a href="{{ route('frontend.posts.show', $featuredPost->slug) }}" class="text-decoration-none text-dark">
                                        {{ $featuredPost->title }}
                                    </a>
                                </h2>
                                <p class="text-secondary small mb-3">
                                    {{ $featuredPost->excerpt ?: Str::limit(strip_tags($featuredPost->content), 140) }}
                                </p>
                                <div class="d-flex align-items-center justify-content-between pt-2 border-top border-secondary border-opacity-10">
                                    <div class="journal-author">
                                        <span class="journal-avatar journal-avatar--small">
                                            {{ strtoupper(substr($featuredPost->author->name ?? 'A', 0, 1)) }}
                                        </span>
                                        <span class="small fw-semibold">{{ $featuredPost->author->name ?? 'Editorial Team' }}</span>
                                    </div>
                                    <a href="{{ route('frontend.posts.show', $featuredPost->slug) }}" class="btn btn-sm btn-primary rounded-pill px-3 fw-bold">
                                        Read story <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i>
                                    </a>
                                </div>
                            </div>
                        </article>
                    @else
                        <div class="glass-card p-5 rounded-4 text-center">
                            <i class="bi bi-journal-richtext fs-1 text-primary d-block mb-3"></i>
                            <h2 class="h5 fw-bold mb-2">Editorial Archive Ready</h2>
                            <p class="text-secondary small mb-0">Publish your first article in the CMS to highlight featured dispatches here.</p>
                        </div>
                    @endif
                </div>
            </div>
        </div>
    </section>

    <section id="journal-archive" class="journal-listing py-100">
        <div class="container">
            @include('partials.sponsored-slot', ['slotType' => 'horizontal_banner'])
            <div class="journal-listing__heading d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <div class="journal-kicker">Journal Archive</div>
                    <h2 class="display-6 fw-black mb-1">All published articles</h2>
                    <p class="text-secondary mb-0">Filter by category, search topics, or explore stories by contributor.</p>
                </div>
                @if($hasFilters)
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        @if($activeTag !== '')
                            <span class="journal-active-chip">Tag: #{{ $activeTag }}</span>
                        @endif
                        @if($activeAuthor)
                            <span class="journal-active-chip">Author: {{ $activeAuthor->name }}</span>
                        @endif
                        <a href="{{ route('frontend.blog.index') }}#journal-archive" class="btn btn-sm btn-outline-secondary rounded-pill px-3">
                            <i class="bi bi-x-circle me-1"></i>Reset filters
                        </a>
                    </div>
                @endif
            </div>

            <form action="{{ route('frontend.blog.index') }}#journal-archive" method="GET" class="journal-search glass-card mb-4">
                @if($activeCategory !== '' && $activeCategory !== 'all')
                    <input type="hidden" name="category" value="{{ $activeCategory }}">
                @endif
                @if($activeTag !== '')
                    <input type="hidden" name="tag" value="{{ $activeTag }}">
                @endif
                @if($activeAuthorId)
                    <input type="hidden" name="author" value="{{ $activeAuthorId }}">
                @endif
                <span class="d-inline-flex align-items-center text-secondary ps-2" aria-hidden="true">
                    <i class="bi bi-search"></i>
                </span>
                <label for="journalSearchInput" class="visually-hidden">Search articles</label>
                <input
                    id="journalSearchInput"
                    type="search"
                    name="search"
                    value="{{ $search }}"
                    class="journal-search__input"
                    placeholder="Search articles by title, keyword, topic, or author..."
                    autocomplete="off"
                >
                <button type="submit" class="btn btn-primary rounded-pill px-4 py-2 fw-bold flex-shrink-0">Search</button>
            </form>

            @if($categories->count() > 0)
                <div class="journal-filters mb-4" role="navigation" aria-label="Filter articles by category">
                    <a
                        href="{{ route('frontend.blog.index', array_filter(['search' => $search ?: null])) }}#journal-archive"
                        class="journal-filter-link {{ ($activeCategory === '' || $activeCategory === 'all') && !$activeTag && !$activeAuthorId ? 'is-active' : '' }}"
                    >
                        All ({{ $totalPostsCount }})
                    </a>
                    @foreach($categories as $category)
                        <a
                            href="{{ route('frontend.blog.index', array_filter(['category' => $category->slug, 'search' => $search ?: null])) }}#journal-archive"
                            class="journal-filter-link {{ $activeCategory === $category->slug ? 'is-active' : '' }}"
                        >
                            <span>{{ $category->name }}</span>
                            <span>({{ $category->posts_count }})</span>
                        </a>
                    @endforeach
                </div>
            @endif

            @if($posts->count() > 0)
                <div class="row g-4">
                    @foreach($posts as $post)
                        @php
                            $primaryCategory = $post->categories->first()?->name ?? 'Journal';
                            $postDate = $post->published_at ? $post->published_at->format('M d, Y') : $post->created_at->format('M d, Y');
                            $postImg = $normalizeImg($post->featured_image) ?: asset('assets/dashboard-banner.png');
                            $authorName = $post->author->name ?? 'Editorial Team';
                            $authorInitial = strtoupper(substr($authorName, 0, 1));
                        @endphp
                        <div class="col-md-6 col-xl-4">
                            <article class="journal-card glass-card h-100">
                                <a class="journal-card__image" href="{{ route('frontend.posts.show', $post->slug) }}">
                                    <img src="{{ $postImg }}" alt="{{ $post->title }}" loading="lazy">
                                    <span>{{ $primaryCategory }}</span>
                                </a>
                                <div class="journal-card__body">
                                    <div class="journal-meta">
                                        <span>{{ $postDate }}</span>
                                        <span>{{ max(1, (int) $post->reading_time) }} min read</span>
                                    </div>
                                    <h2>
                                        <a href="{{ route('frontend.posts.show', $post->slug) }}">{{ $post->title }}</a>
                                    </h2>
                                    <p>{{ $post->excerpt ?: Str::limit(strip_tags($post->content), 128) }}</p>
                                    <div class="journal-card__footer">
                                        <div class="journal-author">
                                            <span class="journal-avatar journal-avatar--small flex-shrink-0">{{ $authorInitial }}</span>
                                            <span class="text-truncate">{{ $authorName }}</span>
                                        </div>
                                        <a href="{{ route('frontend.posts.show', $post->slug) }}" class="journal-read-link text-primary fw-bold small text-decoration-none">
                                            <span>Read</span> <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
                                        </a>
                                    </div>
                                </div>
                            </article>
                        </div>
                    @endforeach
                </div>

                <div class="journal-pagination-bar">
                    @if($posts->hasPages())
                        {{ $posts->fragment('journal-archive')->links() }}
                    @else
                        <p class="journal-count">
                            Showing {{ $posts->firstItem() }}–{{ $posts->lastItem() }} of {{ $posts->total() }} published {{ Str::plural('article', $posts->total()) }}
                        </p>
                    @endif
                </div>
            @else
                <div class="journal-empty glass-card text-center p-5 rounded-4">
                    <i class="bi bi-search fs-1 text-primary d-block mb-3"></i>
                    <h3 class="h4 fw-bold mb-2">No articles matched your filter</h3>
                    <p class="text-secondary mb-4">
                        @if($hasFilters)
                            Try clearing your search query or switching to another category.
                        @else
                            Publish your first article in the CMS admin dashboard to populate the journal.
                        @endif
                    </p>
                    <a href="{{ route('frontend.blog.index') }}#journal-archive" class="btn btn-primary rounded-pill px-4">View all articles</a>
                </div>
            @endif
        </div>
    </section>

    @if($contributors->count() > 0)
        <section class="py-100 border-top border-secondary border-opacity-10">
            <div class="container">
                <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                    <div>
                        <div class="journal-kicker">Editorial Team</div>
                        <h2 class="h2 fw-black mb-1">Meet the XIVIG Contributors</h2>
                        <p class="text-secondary mb-0">Filter the archive by author to explore all articles from a specific writer.</p>
                    </div>
                    <a href="{{ url('/') }}#journal" class="btn btn-outline-primary rounded-pill px-4">
                        <i class="bi bi-house me-1" aria-hidden="true"></i>Home Journal Highlight
                    </a>
                </div>

                <div class="row g-4">
                    @foreach($contributors->take(6) as $contributor)
                        @php $isAuthorSelected = (string) request('author') === (string) $contributor->id; @endphp
                        <div class="col-md-6 col-lg-4">
                            <article class="elite-section-card elite-author-card {{ $isAuthorSelected ? 'is-active' : '' }}" onclick="window.location.href='{{ $isAuthorSelected ? route('frontend.blog.index') . '#journal-archive' : route('frontend.blog.index', ['author' => $contributor->id]) . '#journal-archive' }}'">
                                <div>
                                    <div class="elite-section-card__top">
                                        <span class="badge rounded-pill {{ $isAuthorSelected ? 'bg-primary text-white' : 'bg-primary bg-opacity-10 text-primary' }} extra-small fw-bold px-2.5 py-1">
                                            {{ $isAuthorSelected ? 'ACTIVE FILTER' : ($contributor->top_category ?: 'Editorial Staff') }}
                                        </span>
                                        <span class="elite-section-card__meta-pill">
                                            <i class="bi bi-journal-text text-primary" aria-hidden="true"></i>
                                            <span>{{ $contributor->published_posts_count }} {{ Str::plural('Article', $contributor->published_posts_count) }}</span>
                                        </span>
                                    </div>
                                    <div class="d-flex align-items-center gap-3 mb-3">
                                        <div class="elite-author-card__avatar-wrap">
                                            @if($contributor->avatar)
                                                <img src="{{ $normalizeImg($contributor->avatar) }}" alt="{{ $contributor->name }}" class="elite-author-card__avatar" width="58" height="58">
                                            @else
                                                <span class="journal-avatar" style="width: 58px; height: 58px; font-size: 1.2rem;">
                                                    {{ strtoupper(substr($contributor->name, 0, 1)) }}
                                                </span>
                                            @endif
                                            <span class="elite-author-card__status-dot" title="Active Contributor"></span>
                                        </div>
                                        <div class="min-width-0">
                                            <h3 class="h6 fw-black text-dark mb-0 text-truncate">{{ $contributor->name }}</h3>
                                            <span class="extra-small text-primary fw-bold">{{ $contributor->top_category ?: 'Contributor' }}</span>
                                        </div>
                                    </div>
                                    <p class="text-secondary small mb-0" style="line-height: 1.65;">
                                        {{ $contributor->bio ?: 'Publishing technical tutorials, architectural patterns, and design guidance on XIVIG CMS.' }}
                                    </p>
                                    <div class="elite-author-card__stats">
                                        <span class="elite-section-card__meta-pill">
                                            <i class="bi bi-clock text-info" aria-hidden="true"></i> {{ $contributor->total_reading_minutes }} min read
                                        </span>
                                        <span class="elite-section-card__meta-pill">
                                            <i class="bi bi-award text-warning" aria-hidden="true"></i> Verified Author
                                        </span>
                                    </div>
                                </div>
                                <div class="elite-section-card__footer">
                                    <span class="extra-small text-secondary fw-semibold">
                                        {{ $isAuthorSelected ? 'Showing contributor archive' : 'Explore authored posts' }}
                                    </span>
                                    <a href="{{ $isAuthorSelected ? route('frontend.blog.index') . '#journal-archive' : route('frontend.blog.index', ['author' => $contributor->id]) . '#journal-archive' }}" class="elite-section-card__action" onclick="event.stopPropagation()">
                                        {{ $isAuthorSelected ? 'Clear Filter' : 'Filter Posts' }}
                                    </a>
                                </div>
                            </article>
                        </div>
                    @endforeach
                </div>
            </div>
        </section>
    @endif
</main>
@endsection
