@extends('layouts.frontend')

@section('body_class', 'home-layout public-journal home-brand-page')

@section('meta')
    <title>{{ $post->seo->meta_title ?? ($post->title . ' | Enterprise CMS') }}</title>
    <meta name="description" content="{{ $post->seo->meta_description ?? $post->excerpt }}">
    @if($post->seo && $post->seo->keywords)
        <meta name="keywords" content="{{ $post->seo->keywords }}">
    @endif
    @if($post->seo && $post->seo->canonical)
        <link rel="canonical" href="{{ $post->seo->canonical }}">
    @endif
    @php
        $schemaArticle = [
            '@context' => 'https://schema.org',
            '@type' => 'BlogPosting',
            'headline' => $post->seo->meta_title ?? $post->title,
            'description' => $post->seo->meta_description ?? $post->excerpt,
            'datePublished' => optional($post->published_at ?? $post->created_at)->toIso8601String(),
            'dateModified' => optional($post->updated_at)->toIso8601String(),
            'mainEntityOfPage' => url()->current(),
            'author' => [
                '@type' => 'Person',
                'name' => $post->author->name ?? config('app.name', 'XIVIG Editorial'),
            ],
        ];
        if (!empty($post->featured_image)) {
            $schemaArticle['image'] = [str_starts_with($post->featured_image, 'http') ? $post->featured_image : url($post->featured_image)];
        }
        $schemaBreadcrumb = [
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => [
                ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => url('/')],
                ['@type' => 'ListItem', 'position' => 2, 'name' => 'Blog', 'item' => route('frontend.blog.index')],
                ['@type' => 'ListItem', 'position' => 3, 'name' => $post->title, 'item' => url()->current()],
            ],
        ];
    @endphp
    <script type="application/ld+json">{!! json_encode($schemaArticle, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
    <script type="application/ld+json">{!! json_encode($schemaBreadcrumb, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
    <link rel="alternate" hreflang="{{ $post->locale ?? 'en' }}" href="{{ route('frontend.posts.show', $post->slug) }}">
    @foreach($translations ?? [] as $tr)
        <link rel="alternate" hreflang="{{ $tr->locale }}" href="{{ route('frontend.posts.show', $tr->slug) }}">
    @endforeach
@endsection

@section('styles')
<style>
    .journal-hero-media {
        border-radius: 1.5rem;
        overflow: hidden;
        aspect-ratio: 16 / 10;
    }
    .journal-hero-media img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
    }
    .journal-prose img {
        max-width: 100%;
        height: auto;
        border-radius: 1rem;
        margin: 1.25rem 0;
    }
    .journal-prose pre {
        background: #0f172a;
        color: #e2e8f0;
        padding: 1rem 1.25rem;
        border-radius: .85rem;
        overflow-x: auto;
        font-size: 0.875rem;
        line-height: 1.65;
    }
    .journal-prose :not(pre) > code {
        background: rgba(64, 89, 232, 0.08);
        color: #3146c7;
        padding: 0.14rem 0.42rem;
        border-radius: 0.4rem;
        font-size: 0.87em;
        word-break: break-word;
    }
    .journal-prose blockquote {
        border-left: 3px solid var(--xv-brand, #4059e8);
        padding: 0.65rem 1rem;
        margin: 1.25rem 0;
        background: rgba(64, 89, 232, 0.05);
        border-radius: 0 0.75rem 0.75rem 0;
        color: var(--text-muted, #475569);
    }
    .journal-prose blockquote > p:last-child {
        margin-bottom: 0;
    }
    .journal-prose h2,
    .journal-prose h3,
    .journal-prose h4 {
        margin-top: 1.65rem;
        margin-bottom: 0.75rem;
        font-weight: 800;
        letter-spacing: -0.02em;
    }
    .journal-prose table th {
        font-size: 0.78rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        background: rgba(148, 163, 184, 0.08);
    }
    [data-bs-theme="dark"] .journal-prose :not(pre) > code {
        background: rgba(129, 140, 248, 0.16);
        color: #c7d2fe;
    }
    [data-bs-theme="dark"] .journal-prose blockquote {
        background: rgba(64, 89, 232, 0.12);
        color: #cbd5e1;
    }
    [data-bs-theme="dark"] .journal-prose .alert-light,
    [data-bs-theme="dark"] .journal-prose .bg-light {
        background-color: rgba(30, 41, 59, 0.65) !important;
        color: #e2e8f0 !important;
        border-color: rgba(148, 163, 184, 0.2) !important;
    }
    .doc-series-nav {
        padding: 1.5rem;
        border-radius: 1.25rem;
        border: 1px solid rgba(148, 163, 184, 0.24);
        background: linear-gradient(135deg, rgba(64, 89, 232, 0.04) 0%, rgba(248, 250, 252, 0.9) 100%);
    }
    .doc-series-nav__head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.85rem;
        margin-bottom: 1.1rem;
    }
    .doc-series-nav__meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.55rem;
    }
    .doc-series-nav__kicker {
        font-size: 0.72rem;
        font-weight: 800;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #475569;
    }
    .doc-series-nav__badge {
        display: inline-flex;
        align-items: center;
        padding: 0.22rem 0.65rem;
        border-radius: 999px;
        font-size: 0.72rem;
        font-weight: 700;
        color: var(--xv-brand, #4059e8);
        background: rgba(64, 89, 232, 0.1);
        border: 1px solid rgba(64, 89, 232, 0.18);
    }
    .doc-series-nav__actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
    }
    .doc-series-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        padding: 0.42rem 0.85rem;
        border-radius: 999px;
        font-size: 0.78rem;
        font-weight: 700;
        text-decoration: none !important;
        color: #1e293b;
        background: #ffffff;
        border: 1px solid rgba(148, 163, 184, 0.3);
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
        transition: all 0.16s ease;
    }
    .doc-series-pill:hover {
        border-color: var(--xv-brand, #4059e8);
        color: var(--xv-brand, #4059e8);
        transform: translateY(-1px);
    }
    .doc-series-nav__grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.85rem;
    }
    .doc-series-card {
        display: flex;
        align-items: center;
        gap: 0.85rem;
        padding: 0.95rem 1.05rem;
        border-radius: 1rem;
        background: #ffffff;
        border: 1px solid rgba(148, 163, 184, 0.24);
        text-decoration: none !important;
        transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
        min-width: 0;
    }
    .doc-series-card--next {
        justify-content: space-between;
        text-align: right;
        margin-left: auto;
        width: 100%;
    }
    .doc-series-card:hover {
        transform: translateY(-2px);
        border-color: var(--xv-brand, #4059e8);
        box-shadow: 0 10px 24px -12px rgba(64, 89, 232, 0.45);
    }
    .doc-series-card__icon {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        background: rgba(64, 89, 232, 0.1);
        color: var(--xv-brand, #4059e8);
        font-size: 0.95rem;
        transition: background-color 0.18s ease, color 0.18s ease;
    }
    .doc-series-card:hover .doc-series-card__icon {
        background: var(--xv-brand, #4059e8);
        color: #ffffff;
    }
    .doc-series-card__body {
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
        min-width: 0;
        flex: 1 1 auto;
    }
    .doc-series-card__label {
        font-size: 0.68rem;
        font-weight: 800;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: #64748b;
    }
    .doc-series-card__title {
        font-size: 0.88rem;
        font-weight: 700;
        line-height: 1.35;
        color: #0f172a;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
    }
    [data-bs-theme="dark"] .doc-series-nav {
        background: linear-gradient(135deg, rgba(64, 89, 232, 0.12) 0%, rgba(15, 23, 42, 0.8) 100%);
        border-color: rgba(148, 163, 184, 0.2);
    }
    [data-bs-theme="dark"] .doc-series-nav__kicker,
    [data-bs-theme="dark"] .doc-series-card__label {
        color: #94a3b8;
    }
    [data-bs-theme="dark"] .doc-series-pill,
    [data-bs-theme="dark"] .doc-series-card {
        background: rgba(30, 41, 59, 0.85);
        border-color: rgba(148, 163, 184, 0.22);
        color: #e2e8f0;
    }
    [data-bs-theme="dark"] .doc-series-card__title {
        color: #f8fafc;
    }
    @media (max-width: 767.98px) {
        .doc-series-nav__grid {
            grid-template-columns: 1fr;
        }
        .doc-series-card--next {
            text-align: left;
            flex-direction: row-reverse;
        }
    }
    .journal-tag-link {
        display: inline-flex;
        align-items: center;
        gap: .3rem;
        padding: .35rem .8rem;
        border-radius: 999px;
        font-size: .78rem;
        font-weight: 600;
        text-decoration: none;
        background: rgba(64, 89, 232, 0.08);
        color: var(--xv-brand, #4059e8);
        border: 1px solid rgba(64, 89, 232, 0.16);
        transition: all .18s ease;
    }
    .journal-tag-link:hover {
        background: var(--xv-brand, #4059e8);
        color: #fff;
    }
    .journal-upnext-item {
        text-decoration: none;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: .75rem;
        padding: .85rem 1rem;
        border-radius: 1rem;
        border: 1px solid rgba(148, 163, 184, 0.2);
        transition: transform .18s ease, border-color .18s ease;
    }
    .journal-upnext-item:hover {
        transform: translateY(-2px);
        border-color: var(--xv-brand, #4059e8);
    }
    .journal-byline-avatar {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%);
        border: 1px solid rgba(64, 89, 232, 0.22);
        color: #3146c7;
        font-weight: 800;
        font-size: 0.95rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
    }
    .journal-share-circle {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        border: 1px solid rgba(148, 163, 184, 0.3);
        background: #ffffff;
        color: #0f172a;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.95rem;
        text-decoration: none;
        transition: all 0.16s ease;
    }
    .journal-share-circle:hover {
        border-color: var(--xv-brand, #4059e8);
        color: var(--xv-brand, #4059e8);
        transform: translateY(-1px);
        box-shadow: 0 4px 10px rgba(15, 23, 42, 0.08);
    }
    .journal-like-pill {
        height: 38px;
        padding: 0 18px;
        border-radius: 999px;
        border: 1px solid #4059e8;
        background: #4059e8;
        color: #ffffff;
        font-weight: 700;
        font-size: 0.9rem;
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        box-shadow: 0 4px 12px rgba(64, 89, 232, 0.24);
        transition: all 0.16s ease;
        cursor: pointer;
    }
    .journal-like-pill:hover {
        background: #3146c7;
        border-color: #3146c7;
        color: #ffffff;
        transform: translateY(-1px);
    }
    .journal-like-pill.is-liked {
        background: #3146c7;
        border-color: #2536a5;
        box-shadow: 0 6px 14px rgba(49, 70, 199, 0.32);
    }
    [data-bs-theme="dark"] .journal-byline-avatar {
        background: rgba(64, 89, 232, 0.2);
        color: #a5b4fc;
        border-color: rgba(129, 140, 248, 0.35);
    }
    [data-bs-theme="dark"] .journal-share-circle {
        background: rgba(30, 41, 59, 0.85);
        color: #e2e8f0;
        border-color: rgba(148, 163, 184, 0.25);
    }
    [data-bs-theme="dark"] .journal-share-circle:hover {
        color: #818cf8;
        border-color: #818cf8;
    }
    .journal-sidebar-cat {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.55rem 0.75rem;
        border-radius: 0.75rem;
        text-decoration: none;
        color: var(--text-main, #0f172a);
        font-weight: 600;
        font-size: 0.88rem;
        transition: background-color 0.15s ease, color 0.15s ease;
    }
    .journal-sidebar-cat:hover,
    .journal-sidebar-cat.is-active {
        background: rgba(64, 89, 232, 0.08);
        color: var(--xv-brand, #4059e8);
    }
    .sidebar-newsletter-group .landing-footer__input {
        padding: 0.45rem 0.5rem 0.45rem 0.9rem;
        font-size: 0.86rem;
    }
    .sidebar-newsletter-group .landing-footer__submit-btn {
        padding: 0.5rem 0.95rem;
        font-size: 0.8rem;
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

    $postImg = $normalizeImg($post->featured_image);
    $primaryCategory = $post->categories->first();
    $authorName = $post->author?->name ?? 'Editorial Team';
    $authorInitial = strtoupper(substr($authorName, 0, 1));
    $authorSubtitle = trim((string) ($post->author?->bio ?? ''));
    if ($authorSubtitle !== '') {
        $authorSubtitle = \Illuminate\Support\Str::limit($authorSubtitle, 38);
    } else {
        $authorSubtitle = $post->author?->roles?->first()?->name;
    }
    $postDate = $post->published_at ? $post->published_at->format('M d, Y') : $post->created_at->format('M d, Y');
    $readingTime = max(1, (int) $post->reading_time);
    $shareUrl = route('frontend.posts.show', $post->slug);
    $encodedShareUrl = urlencode($shareUrl);
    $encodedShareTitle = urlencode($post->title);
    $isPostLiked = (bool) ($hasLiked ?? false);
@endphp

<main id="main-content" tabindex="-1">
    <header class="hero-section">
        <div class="hero-bg-grid" aria-hidden="true"></div>
        <div class="hero-glow-orb hero-glow-orb--primary" aria-hidden="true"></div>
        <div class="hero-glow-orb hero-glow-orb--cyan" aria-hidden="true"></div>
        <div class="container position-relative z-2">
            <nav class="journal-breadcrumb" aria-label="Breadcrumb">
                <a href="{{ url('/') }}">Home</a>
                <span aria-hidden="true">/</span>
                <a href="{{ route('frontend.blog.index') }}">Blog</a>
                @if($primaryCategory)
                    <span aria-hidden="true">/</span>
                    <a href="{{ route('frontend.blog.index', ['category' => $primaryCategory->slug]) }}#journal-archive">{{ $primaryCategory->name }}</a>
                @endif
                <span aria-hidden="true">/</span>
                <span class="text-truncate" style="max-width: 280px;">{{ $post->title }}</span>
            </nav>

            <div class="row align-items-center g-5">
                <div class="col-lg-7">
                    <div class="d-flex flex-wrap gap-2 mb-3">
                        @forelse($post->categories as $cat)
                            <a href="{{ route('frontend.blog.index', ['category' => $cat->slug]) }}#journal-archive" class="badge rounded-pill bg-primary bg-opacity-10 text-primary border border-primary border-opacity-20 px-3 py-1.5 fw-bold text-decoration-none">
                                {{ $cat->name }}
                            </a>
                        @empty
                            <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary border border-primary border-opacity-20 px-3 py-1.5 fw-bold">Journal</span>
                        @endforelse
                    </div>

                    <h1 class="display-5 fw-black text-dark mb-3 lh-sm">{{ $post->title }}</h1>

                    @if($post->excerpt)
                        <p class="lead text-secondary mb-4">{{ $post->excerpt }}</p>
                    @endif

                    <div class="journal-byline pt-3 border-top border-secondary border-opacity-10 d-flex flex-wrap align-items-center justify-content-between gap-3">
                        <div class="d-flex align-items-center gap-3">
                            @if($post->author?->avatar)
                                <img src="{{ $normalizeImg($post->author->avatar) }}" alt="{{ $authorName }}" class="rounded-circle object-fit-cover flex-shrink-0" width="44" height="44">
                            @else
                                <span class="journal-byline-avatar">{{ $authorInitial }}</span>
                            @endif
                            <div>
                                <div class="fw-bold text-dark">{{ $authorName }}</div>
                                <div class="small text-secondary">
                                    @if($authorSubtitle)
                                        {{ $authorSubtitle }} &middot;
                                    @endif
                                    {{ $postDate }} &middot; {{ $readingTime }} min read &middot; {{ number_format($post->views) }} views
                                </div>
                            </div>
                        </div>
                        <div class="d-flex align-items-center gap-2">
                            <a href="https://twitter.com/intent/tweet?url={{ $encodedShareUrl }}&amp;text={{ $encodedShareTitle }}"
                               target="_blank"
                               rel="noopener noreferrer"
                               class="journal-share-circle js-post-share-link"
                               data-platform="twitter"
                               aria-label="Share on X / Twitter"
                               title="Share on X / Twitter">
                                <i class="bi bi-twitter-x" aria-hidden="true"></i>
                            </a>
                            <a href="https://www.linkedin.com/sharing/share-offsite/?url={{ $encodedShareUrl }}"
                               target="_blank"
                               rel="noopener noreferrer"
                               class="journal-share-circle js-post-share-link"
                               data-platform="linkedin"
                               aria-label="Share on LinkedIn"
                               title="Share on LinkedIn">
                                <i class="bi bi-linkedin" aria-hidden="true"></i>
                            </a>
                            <a href="https://wa.me/?text={{ $encodedShareTitle }}%20{{ $encodedShareUrl }}"
                               target="_blank"
                               rel="noopener noreferrer"
                               class="journal-share-circle js-post-share-link"
                               data-platform="whatsapp"
                               aria-label="Share on WhatsApp"
                               title="Share on WhatsApp">
                                <i class="bi bi-whatsapp" aria-hidden="true"></i>
                            </a>
                            <button type="button"
                                    id="postLikeBtn"
                                    class="journal-like-pill {{ $isPostLiked ? 'is-liked' : '' }}"
                                    aria-pressed="{{ $isPostLiked ? 'true' : 'false' }}"
                                    aria-label="Like article">
                                <i class="bi bi-heart-fill" aria-hidden="true"></i>
                                <span id="postLikesCount">{{ (int) $post->likes }}</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div class="col-lg-5">
                    <div class="journal-hero-media glass-card shadow-lg">
                        <img src="{{ $postImg ?: asset('assets/dashboard-banner.png') }}" alt="{{ $post->title }}" loading="eager">
                    </div>
                </div>
            </div>
        </div>
    </header>

    <section class="journal-article-wrap py-100 pt-5">
        <div class="container">
            <div class="row g-4 g-lg-5">
                <!-- Left: Article Prose, Tags & Comments -->
                <div class="col-12 col-lg-8">
                    <article class="journal-prose glass-card p-4 p-md-5 mb-4" id="articleProse">
                        {!! \App\Support\HtmlSanitizer::sanitize($post->content, 'prose') !!}

                        @if($post->tags->count() > 0 || $post->categories->count() > 0)
                            <div class="journal-tags pt-4 mt-4 border-top border-secondary border-opacity-15 d-flex flex-wrap align-items-center gap-2">
                                <span class="extra-small fw-bold text-uppercase text-secondary me-1">Topics:</span>
                                @foreach($post->categories as $cat)
                                    <a href="{{ route('frontend.blog.index', ['category' => $cat->slug]) }}#journal-archive" class="journal-tag-link">
                                        {{ $cat->name }}
                                    </a>
                                @endforeach
                                @foreach($post->tags as $tag)
                                    <a href="{{ route('frontend.blog.index', ['tag' => $tag->slug]) }}#journal-archive" class="journal-tag-link">
                                        #{{ $tag->name }}
                                    </a>
                                @endforeach
                            </div>
                        @endif
                    </article>

                    <!-- Comments Moderation & Discussion Section -->
                    <section class="journal-comments glass-card p-4 p-md-5 mb-5" id="comments">
                        <div class="journal-comments__heading mb-4">
                            <span class="journal-kicker">CONVERSATION</span>
                            <h2 class="h3 fw-black text-dark mb-1">
                                <i class="bi bi-chat-left-text text-primary me-2" aria-hidden="true"></i>Discussion ({{ $comments->count() }})
                            </h2>
                            <p class="text-secondary small mb-0">Share your perspective or ask a question below.</p>
                        </div>

                        <!-- Write Comment form (Registered Users Only) -->
                        <div class="p-4 rounded-4 border border-secondary border-opacity-15 mb-4">
                            @auth
                                <div class="d-flex align-items-center justify-content-between mb-3">
                                    <h3 class="h6 fw-bold text-dark mb-0">Leave a comment</h3>
                                    <span class="extra-small text-muted">Signed in as <strong class="text-dark">{{ Auth::user()->name }}</strong></span>
                                </div>
                                <form action="{{ route('comments.store') }}" method="POST" class="journal-comment-form">
                                    @csrf
                                    <input type="hidden" name="post_id" value="{{ $post->id }}">

                                    <div class="mb-3">
                                        <label class="form-label small fw-semibold text-muted" for="commentContent">Comment</label>
                                        <textarea id="commentContent" name="content" class="form-control" rows="4" required placeholder="Write your comment here...">{{ old('content') }}</textarea>
                                    </div>

                                    <button type="submit" class="btn btn-primary rounded-pill px-4 fw-bold">
                                        Submit Comment <i class="bi bi-arrow-up-right ms-1" aria-hidden="true"></i>
                                    </button>
                                </form>
                            @else
                                <div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
                                    <div>
                                        <h3 class="h6 fw-bold text-dark mb-1">Registered Members Only</h3>
                                        <p class="small text-secondary mb-0">Please sign in or create an account to post a comment or reply to this article.</p>
                                    </div>
                                    <div class="d-flex align-items-center gap-2 flex-shrink-0">
                                        <a href="{{ route('login') }}" class="btn btn-outline-primary rounded-pill px-4 fw-bold">
                                            <i class="bi bi-box-arrow-in-right me-1" aria-hidden="true"></i>Log In
                                        </a>
                                        <a href="{{ route('register') }}" class="btn btn-primary rounded-pill px-4 fw-bold">
                                            Register
                                        </a>
                                    </div>
                                </div>
                            @endauth
                        </div>

                        <!-- Threaded Comments List -->
                        <div class="journal-comment-list comments-container">
                            @if($comments->count() > 0)
                                @foreach($comments as $comment)
                                    @php
                                        $commentAuthor = $comment->user ? $comment->user->name : $comment->guest_name;
                                        $commentInitial = strtoupper(substr($commentAuthor ?: 'G', 0, 1));
                                    @endphp
                                    <div class="journal-comment card glass-card border border-secondary border-opacity-15 p-4 shadow-sm mb-3">
                                        <div class="journal-comment__meta d-flex justify-content-between align-items-center mb-2 border-bottom border-secondary border-opacity-10 pb-2">
                                            <div class="d-flex align-items-center gap-2">
                                                <span class="journal-avatar journal-avatar--small">{{ $commentInitial }}</span>
                                                <span class="fw-bold text-dark">{{ $commentAuthor }}</span>
                                                @if(!$comment->user)
                                                    <span class="badge bg-secondary bg-opacity-10 text-secondary border ms-1" style="font-size: 0.65rem;">Guest</span>
                                                @endif
                                            </div>
                                            <span class="text-muted small">{{ $comment->created_at->diffForHumans() }}</span>
                                        </div>
                                        <div class="text-secondary mb-3">{{ $comment->content }}</div>

                                        <!-- Comment Reactions & Reply links -->
                                        <div class="d-flex align-items-center gap-3">
                                            <button type="button" class="btn btn-sm btn-link text-decoration-none text-muted p-0 react-btn" data-id="{{ $comment->id }}" data-type="like">
                                                <i class="bi bi-hand-thumbs-up"></i> <span class="likes-count">{{ $comment->likes }}</span>
                                            </button>
                                            <button type="button" class="btn btn-sm btn-link text-decoration-none text-muted p-0 react-btn" data-id="{{ $comment->id }}" data-type="dislike">
                                                <i class="bi bi-hand-thumbs-down"></i> <span class="dislikes-count">{{ $comment->dislikes }}</span>
                                            </button>
                                            @auth
                                                <button type="button" class="btn btn-sm btn-link text-decoration-none text-primary p-0 fw-semibold" onclick="showReplyForm({{ $comment->id }})">
                                                    <i class="bi bi-reply"></i> Reply
                                                </button>
                                            @endauth
                                        </div>

                                        @auth
                                            <!-- Hidden Reply form box -->
                                            <form action="{{ route('comments.store') }}" method="POST" id="reply-form-{{ $comment->id }}" class="mt-3 d-none reply-box p-3 rounded-3 border border-secondary border-opacity-15">
                                                @csrf
                                                <input type="hidden" name="post_id" value="{{ $post->id }}">
                                                <input type="hidden" name="parent_id" value="{{ $comment->id }}">
                                                <div class="mb-2">
                                                    <textarea name="content" class="form-control form-control-sm" rows="2" placeholder="Write a reply..." required></textarea>
                                                </div>
                                                <button type="submit" class="btn btn-sm btn-primary rounded-pill px-3">Submit Reply</button>
                                                <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3" onclick="hideReplyForm({{ $comment->id }})">Cancel</button>
                                            </form>
                                        @endauth

                                        <!-- Render replies tree (Level 1) -->
                                        @if($comment->replies->count() > 0)
                                            <div class="border-start border-2 border-primary border-opacity-25 ps-3 mt-3">
                                                @foreach($comment->replies as $reply)
                                                    <div class="p-3 rounded-3 border border-secondary border-opacity-10 mb-2">
                                                        <div class="d-flex justify-content-between mb-1" style="font-size: 0.8rem;">
                                                            <span class="fw-semibold text-dark">
                                                                {{ $reply->user ? $reply->user->name : $reply->guest_name }}
                                                                @if(!$reply->user)
                                                                    <span class="badge bg-secondary bg-opacity-10 text-secondary border ms-1" style="font-size: 0.6rem;">Guest</span>
                                                                @endif
                                                            </span>
                                                            <span class="text-muted">{{ $reply->created_at->diffForHumans() }}</span>
                                                        </div>
                                                        <div class="text-secondary small">{{ $reply->content }}</div>
                                                    </div>
                                                @endforeach
                                            </div>
                                        @endif
                                    </div>
                                @endforeach
                            @else
                                <div class="journal-no-comments border border-secondary border-opacity-15 rounded-4 p-4 text-center text-muted">
                                    <i class="bi bi-chat-left-dots fs-3 mb-2 d-block"></i> No comments on this article yet. Be the first to share your thoughts!
                                </div>
                            @endif
                        </div>
                    </section>
                </div>

                <!-- Right Sidebar: TOC, Search, Newsletter, Categories, Tags, Author & Related Articles -->
                <div class="col-12 col-lg-4">
                    <aside class="journal-article-sidebar">
                        <!-- Sidebar Table of Contents (First Widget) -->
                        <div class="learner-side-card glass-card p-4 mb-4">
                            <span class="academy-kicker d-block mb-2">ON THIS PAGE</span>
                            <div class="learner-side-card__progress mb-3">
                                <div class="learner-side-card__progress-ring" id="readingProgressRing" style="--learner-progress: 15%">
                                    <span id="readingProgressText">15%</span>
                                </div>
                                <div>
                                    <div class="fw-bold text-dark small">{{ $readingTime }} min read</div>
                                    <div class="extra-small text-secondary" id="readingSectionCount">Article guide</div>
                                </div>
                            </div>
                            <nav class="journal-side-nav" id="articleTocNav" aria-label="Article table of contents">
                                <a href="#articleProse">Overview</a>
                                <a href="#comments">Discussion ({{ $comments->count() }})</a>
                            </nav>
                        </div>

                        <!-- Sidebar Search Widget -->
                        <div class="learner-side-card glass-card p-4 mb-4">
                            <span class="academy-kicker d-block mb-2">SEARCH</span>
                            <h3 class="h6 fw-black text-dark mb-3">Search Articles</h3>
                            <form action="{{ route('frontend.blog.index') }}#journal-archive" method="GET" role="search">
                                <div class="input-group">
                                    <label for="sidebarSearchInput" class="visually-hidden">Search articles</label>
                                    <input type="search"
                                           id="sidebarSearchInput"
                                           name="search"
                                           class="form-control rounded-start-pill border-end-0 ps-3"
                                           placeholder="Search topics, keywords...">
                                    <button type="submit" class="btn btn-primary rounded-end-pill px-3" aria-label="Search">
                                        <i class="bi bi-search" aria-hidden="true"></i>
                                    </button>
                                </div>
                            </form>
                        </div>

                        <!-- Sidebar Newsletter Widget -->
                        <div class="learner-side-card glass-card p-4 mb-4">
                            <span class="academy-kicker d-block mb-2">NEWSLETTER</span>
                            <h3 class="h6 fw-black text-dark mb-1">Weekly Architect Digest</h3>
                            <p class="extra-small text-secondary mb-3">Get new tutorials, release notes, and curated articles delivered directly to your inbox.</p>
                            <form id="sidebarNewsletterForm" action="{{ route('newsletter.subscribe') }}" method="POST">
                                @csrf
                                <div class="landing-footer__input-group sidebar-newsletter-group">
                                    <label for="sidebarNewsletterEmail" class="visually-hidden">Email address</label>
                                    <input type="email"
                                           id="sidebarNewsletterEmail"
                                           name="email"
                                           class="form-control landing-footer__input"
                                           placeholder="name@company.com"
                                           maxlength="255"
                                           required
                                           autocomplete="email">
                                    <button type="submit" id="sidebarNewsletterBtn" class="btn landing-footer__submit-btn d-inline-flex align-items-center justify-content-center gap-1.5 flex-shrink-0">
                                        <span>Subscribe</span>
                                        <i class="bi bi-arrow-right" aria-hidden="true"></i>
                                    </button>
                                </div>
                                <div id="sidebarNewsletterStatus" class="extra-small mt-2 d-none" role="status"></div>
                            </form>
                        </div>

                        <!-- Sidebar Categories Widget -->
                        <div class="learner-side-card glass-card p-4 mb-4">
                            <span class="academy-kicker d-block mb-2">CATEGORIES</span>
                            <h3 class="h6 fw-black text-dark mb-3">Browse Categories</h3>
                            @if($categories->count() > 0)
                                <div class="d-flex flex-column gap-1">
                                    @foreach($categories as $cat)
                                        @php
                                            $isCurrentCat = $post->categories->contains('id', $cat->id);
                                        @endphp
                                        <a href="{{ route('frontend.blog.index', ['category' => $cat->slug]) }}#journal-archive"
                                           class="journal-sidebar-cat {{ $isCurrentCat ? 'is-active' : '' }}">
                                            <span class="text-truncate">{{ $cat->name }}</span>
                                            <span class="badge rounded-pill {{ $isCurrentCat ? 'bg-primary text-white' : 'bg-secondary bg-opacity-10 text-secondary' }}">
                                                {{ (int) ($cat->posts_count ?? 0) }}
                                            </span>
                                        </a>
                                    @endforeach
                                </div>
                            @else
                                <span class="text-muted small">No active categories available.</span>
                            @endif
                        </div>

                        <!-- Sidebar Tags Widget -->
                        <div class="learner-side-card glass-card p-4 mb-4">
                            <span class="academy-kicker d-block mb-2">TAGS</span>
                            <h3 class="h6 fw-black text-dark mb-3">Popular Tags</h3>
                            @if(isset($sidebarTags) && $sidebarTags->count() > 0)
                                <div class="d-flex flex-wrap gap-2">
                                    @foreach($sidebarTags as $sTag)
                                        <a href="{{ route('frontend.blog.index', ['tag' => $sTag->slug]) }}#journal-archive" class="journal-tag-link">
                                            #{{ $sTag->name }}
                                        </a>
                                    @endforeach
                                </div>
                            @else
                                <span class="text-muted small">No tags published yet.</span>
                            @endif
                        </div>

                        <div class="learner-side-card glass-card p-4 mb-4">
                            <span class="academy-kicker d-block mb-2">ABOUT THE AUTHOR</span>
                            <div class="d-flex align-items-center gap-3 mb-3">
                                @if($post->author?->avatar)
                                    <img src="{{ $normalizeImg($post->author->avatar) }}" alt="{{ $authorName }}" class="rounded-circle object-fit-cover" width="46" height="46">
                                @else
                                    <span class="journal-avatar">{{ $authorInitial }}</span>
                                @endif
                                <div>
                                    <h3 class="h6 fw-black text-dark mb-0">{{ $authorName }}</h3>
                                    <span class="extra-small text-secondary">{{ $primaryCategory?->name ?? 'XIVIG Contributor' }}</span>
                                </div>
                            </div>
                            <p class="small text-secondary mb-3">
                                {{ $post->author?->bio ?: 'Publishing insights on Laravel 13, modular CMS architecture, and enterprise interfaces.' }}
                            </p>
                            <div class="d-flex flex-wrap gap-2">
                                @if($post->author)
                                    <a href="{{ route('frontend.blog.index', ['author' => $post->author->id]) }}#journal-archive" class="btn btn-sm btn-primary rounded-pill px-3 fw-semibold">
                                        Author posts
                                    </a>
                                @endif
                                <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold" id="copyArticleLink">
                                    <i class="bi bi-link-45deg me-1" aria-hidden="true"></i>Copy link
                                </button>
                            </div>
                        </div>

                        @include('partials.sponsored-slot', ['slotType' => 'sidebar_widget'])

                        <div class="learner-side-card glass-card p-4 mb-4">
                            <span class="academy-kicker d-block mb-2">UP NEXT</span>
                            <h3 class="h5 fw-black text-dark mb-3">Related Articles</h3>
                            @if($relatedPosts->count() > 0)
                                <div class="d-flex flex-column gap-3">
                                    @foreach($relatedPosts as $rel)
                                        <a href="{{ route('frontend.posts.show', $rel->slug) }}" class="journal-upnext-item">
                                            <div class="min-width-0">
                                                <div class="extra-small text-primary fw-bold mb-1">
                                                    {{ $rel->categories->first()?->name ?? 'Journal' }} &bull; {{ max(1, (int) $rel->reading_time) }} min read
                                                </div>
                                                <div class="fw-bold text-dark small">{{ $rel->title }}</div>
                                                <div class="text-muted extra-small mt-1">{{ $rel->published_at ? $rel->published_at->format('M d, Y') : $rel->created_at->format('M d, Y') }}</div>
                                            </div>
                                            <i class="bi bi-arrow-up-right text-primary flex-shrink-0 mt-1" aria-hidden="true"></i>
                                        </a>
                                    @endforeach
                                </div>
                            @else
                                <span class="text-muted small">No related articles found.</span>
                            @endif
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    </section>
</main>
@endsection

@section('scripts')
    <script>
        function showReplyForm(id) {
            document.getElementById('reply-form-' + id).classList.remove('d-none');
        }
        function hideReplyForm(id) {
            document.getElementById('reply-form-' + id).classList.add('d-none');
        }

        document.addEventListener("DOMContentLoaded", function() {
            const copyBtn = document.getElementById('copyArticleLink');
            if (copyBtn) {
                copyBtn.addEventListener('click', async function() {
                    try {
                        await navigator.clipboard.writeText(window.location.href);
                        copyBtn.innerHTML = '<i class="bi bi-check2 me-1" aria-hidden="true"></i>Copied';
                    } catch (e) {}
                });
            }

            // Build article Table of Contents from headings inside #articleProse
            const proseEl = document.getElementById('articleProse');
            const tocNav = document.getElementById('articleTocNav');
            const sectionCountEl = document.getElementById('readingSectionCount');
            if (proseEl && tocNav) {
                const headings = Array.from(proseEl.querySelectorAll('h2, h3, h4'));
                if (headings.length > 0) {
                    const frag = document.createDocumentFragment();
                    headings.forEach(function(h, idx) {
                        if (!h.id) {
                            const slug = h.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || ('section-' + (idx + 1));
                            h.id = slug + '-' + (idx + 1);
                        }
                        const link = document.createElement('a');
                        link.href = '#' + h.id;
                        link.textContent = h.textContent.trim();
                        frag.appendChild(link);
                    });
                    const commentsLink = document.createElement('a');
                    commentsLink.href = '#comments';
                    commentsLink.textContent = 'Discussion ({{ $comments->count() }})';
                    frag.appendChild(commentsLink);

                    tocNav.innerHTML = '';
                    tocNav.appendChild(frag);
                    if (sectionCountEl) {
                        sectionCountEl.textContent = headings.length + ' sections';
                    }
                }
            }

            // Update reading progress ring & Richer Post Insights telemetry on scroll
            const ringEl = document.getElementById('readingProgressRing');
            const progressTextEl = document.getElementById('readingProgressText');
            const engagementUrl = @json(route('frontend.posts.engagement', $post->slug));
            const engagementToken = @json(csrf_token());
            let activeReadSeconds = 0;
            let maxScrollDepth = 0;
            let lastSentSeconds = -1;
            let lastSentScroll = -1;

            const computeScrollDepth = function() {
                if (!proseEl) return 0;
                const rect = proseEl.getBoundingClientRect();
                const viewportH = window.innerHeight || document.documentElement.clientHeight || 800;
                const articleHeight = Math.max(1, proseEl.offsetHeight);
                const visibleBottom = viewportH - rect.top;
                const rawPct = Math.round((visibleBottom / articleHeight) * 100);
                return Math.min(100, Math.max(0, rawPct));
            };

            const sendEngagement = function() {
                if (activeReadSeconds === lastSentSeconds && maxScrollDepth === lastSentScroll) {
                    return;
                }
                lastSentSeconds = activeReadSeconds;
                lastSentScroll = maxScrollDepth;

                try {
                    fetch(engagementUrl, {
                        method: 'POST',
                        keepalive: true,
                        headers: {
                            'Content-Type': 'application/json',
                            'Accept': 'application/json',
                            'X-CSRF-TOKEN': engagementToken,
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: JSON.stringify({
                            read_seconds: activeReadSeconds,
                            scroll_depth: maxScrollDepth
                        })
                    }).catch(function () {});
                } catch (e) {}
            };

            if (proseEl && ringEl && progressTextEl) {
                const updateProgress = function() {
                    const rect = proseEl.getBoundingClientRect();
                    const total = Math.max(1, proseEl.offsetHeight - window.innerHeight * 0.5);
                    const scrolled = Math.min(total, Math.max(0, -rect.top + window.innerHeight * 0.25));
                    const pct = Math.min(100, Math.max(10, Math.round((scrolled / total) * 100)));
                    ringEl.style.setProperty('--learner-progress', pct + '%');
                    progressTextEl.textContent = pct + '%';

                    const depth = computeScrollDepth();
                    if (depth > maxScrollDepth) {
                        maxScrollDepth = depth;
                    }
                };
                window.addEventListener('scroll', updateProgress, { passive: true });
                updateProgress();
            }

            setInterval(function () {
                if (document.visibilityState === 'visible') {
                    activeReadSeconds += 1;
                    if (activeReadSeconds % 10 === 0) {
                        sendEngagement();
                    }
                }
            }, 1000);

            document.addEventListener('visibilitychange', function () {
                if (document.visibilityState === 'hidden') {
                    sendEngagement();
                }
            });
            window.addEventListener('pagehide', sendEngagement);

            document.querySelectorAll('.js-post-share-link').forEach(link => {
                link.addEventListener('click', function () {
                    const platform = this.getAttribute('data-platform') || 'share';
                    fetch(@json(route('frontend.posts.share', $post->slug)), {
                        method: 'POST',
                        keepalive: true,
                        headers: {
                            'Content-Type': 'application/json',
                            'Accept': 'application/json',
                            'X-CSRF-TOKEN': engagementToken,
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: JSON.stringify({ platform: platform })
                    }).catch(function () {});
                });
            });

            const postLikeBtn = document.getElementById('postLikeBtn');
            const postLikesCount = document.getElementById('postLikesCount');
            if (postLikeBtn) {
                postLikeBtn.addEventListener('click', async function () {
                    if (postLikeBtn.disabled) return;
                    postLikeBtn.disabled = true;
                    try {
                        const res = await fetch(@json(route('frontend.posts.like', $post->slug)), {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Accept': 'application/json',
                                'X-CSRF-TOKEN': engagementToken,
                                'X-Requested-With': 'XMLHttpRequest'
                            },
                            body: JSON.stringify({})
                        });
                        if (res.ok) {
                            const data = await res.json();
                            if (postLikesCount && typeof data.likes !== 'undefined') {
                                postLikesCount.textContent = String(data.likes);
                            }
                            postLikeBtn.classList.toggle('is-liked', !!data.liked);
                            postLikeBtn.setAttribute('aria-pressed', data.liked ? 'true' : 'false');
                        }
                    } catch (e) {
                        console.error(e);
                    } finally {
                        postLikeBtn.disabled = false;
                    }
                });
            }

            const sidebarNewsletterForm = document.getElementById('sidebarNewsletterForm');
            const sidebarNewsletterBtn = document.getElementById('sidebarNewsletterBtn');
            const sidebarNewsletterStatus = document.getElementById('sidebarNewsletterStatus');
            if (sidebarNewsletterForm) {
                sidebarNewsletterForm.addEventListener('submit', async function (e) {
                    e.preventDefault();
                    const emailInput = document.getElementById('sidebarNewsletterEmail');
                    const email = (emailInput?.value || '').trim();
                    if (!email || !sidebarNewsletterBtn) return;

                    const originalHtml = sidebarNewsletterBtn.innerHTML;
                    sidebarNewsletterBtn.disabled = true;
                    sidebarNewsletterBtn.textContent = 'Subscribing...';
                    if (sidebarNewsletterStatus) {
                        sidebarNewsletterStatus.className = 'extra-small mt-2 d-none';
                    }

                    try {
                        const res = await fetch(sidebarNewsletterForm.action, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Accept': 'application/json',
                                'X-CSRF-TOKEN': engagementToken,
                                'X-Requested-With': 'XMLHttpRequest'
                            },
                            body: JSON.stringify({ email: email })
                        });
                        const data = await res.json().catch(() => ({}));
                        if (!res.ok) {
                            throw new Error(data.message || 'Unable to subscribe right now.');
                        }
                        if (sidebarNewsletterStatus) {
                            sidebarNewsletterStatus.textContent = data.message || 'Subscribed!';
                            sidebarNewsletterStatus.className = 'extra-small mt-2 fw-semibold ' + (data.status === 'exists' ? 'text-warning' : 'text-success');
                        }
                        if (data.status === 'ok' && emailInput) {
                            emailInput.value = '';
                        }
                    } catch (err) {
                        if (sidebarNewsletterStatus) {
                            sidebarNewsletterStatus.textContent = err.message || 'Please enter a valid email address.';
                            sidebarNewsletterStatus.className = 'extra-small mt-2 fw-semibold text-danger';
                        }
                    } finally {
                        sidebarNewsletterBtn.disabled = false;
                        sidebarNewsletterBtn.innerHTML = originalHtml;
                    }
                });
            }

            document.querySelectorAll('.react-btn').forEach(button => {
                button.addEventListener('click', function(e) {
                    e.preventDefault();

                    const commentId = this.getAttribute('data-id');
                    const reactType = this.getAttribute('data-type');
                    const reactUrl = `{{ url('/comments') }}/${commentId}/react`;

                    fetch(reactUrl, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-CSRF-TOKEN': '{{ csrf_token() }}'
                        },
                        body: JSON.stringify({ type: reactType })
                    })
                    .then(res => {
                        if (res.status === 401) {
                            if (window.cmsNotify) {
                                window.cmsNotify('Sign In Required', 'Please log in to like or dislike comments.', 'info');
                            } else {
                                alert('Please log in to like/dislike comments.');
                            }
                            throw new Error('Unauthenticated');
                        }
                        return res.json();
                    })
                    .then(data => {
                        if (data.success) {
                            const parentCard = button.closest('.journal-comment, .card');
                            const likeCount = parentCard.querySelector('.react-btn[data-type="like"] .likes-count');
                            const dislikeCount = parentCard.querySelector('.react-btn[data-type="dislike"] .dislikes-count');

                            if (likeCount) likeCount.textContent = data.likes;
                            if (dislikeCount) dislikeCount.textContent = data.dislikes;
                        }
                    })
                    .catch(err => console.error(err));
                });
            });
        });
    </script>
@endsection
