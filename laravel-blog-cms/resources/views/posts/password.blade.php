@extends('layouts.frontend')

@section('meta')
    <title>Protected Article &mdash; {{ $post->title }}</title>
    <meta name="robots" content="noindex, nofollow">
@endsection

@section('content')
<main id="main-content" class="py-100" tabindex="-1">
    <div class="container">
        <div class="row justify-content-center">
            <div class="col-md-8 col-lg-5">
                <div class="glass-card p-4 p-md-5 shadow-lg rounded-4">
                    <div class="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary bg-opacity-10 text-primary mb-3" style="width: 52px; height: 52px;">
                        <i class="bi bi-lock-fill fs-4" aria-hidden="true"></i>
                    </div>
                    <span class="extra-small fw-bold text-uppercase tracking-wider text-primary d-block mb-1">Password Protected Article</span>
                    <h1 class="h3 fw-black text-dark mb-2">{{ $post->title }}</h1>
                    <p class="text-secondary small mb-4">
                        This article is protected. Enter the editorial password to unlock the full story and discussion.
                    </p>

                    <form method="POST" action="{{ route('frontend.posts.unlock', $post->slug) }}">
                        @csrf
                        <div class="mb-3">
                            <label for="unlockPostPassword" class="form-label extra-small fw-bold text-uppercase text-muted">Article Password</label>
                            <input type="password"
                                   id="unlockPostPassword"
                                   name="password"
                                   class="form-control rounded-pill px-3 @error('password') is-invalid @enderror"
                                   required
                                   autofocus
                                   autocomplete="current-password"
                                   placeholder="Enter article password">
                            @error('password')
                                <div class="invalid-feedback">{{ $message }}</div>
                            @enderror
                        </div>

                        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2">
                            <a href="{{ route('frontend.blog.index') }}" class="btn btn-outline-secondary rounded-pill px-4 fw-semibold">
                                &larr; Back to Journal
                            </a>
                            <button type="submit" class="btn btn-primary rounded-pill px-4 fw-bold shadow-primary d-inline-flex align-items-center gap-2">
                                <i class="bi bi-unlock-fill" aria-hidden="true"></i>
                                <span>Unlock Article</span>
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </div>
</main>
@endsection
