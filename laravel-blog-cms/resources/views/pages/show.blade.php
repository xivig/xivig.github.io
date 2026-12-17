@extends('layouts.frontend')

@section('meta')
    <title>{{ $page->seo->meta_title ?? ($page->title . ' | Enterprise CMS') }}</title>
    <meta name="description" content="{{ $page->seo->meta_description ?? '' }}">
@endsection

@section('content')
@if(in_array($page->slug, ['about-us', 'about'], true))
    @include('pages.partials.about-content')
@elseif(in_array($page->slug, ['contact-us', 'contact'], true))
    @include('pages.partials.contact-content')
@else
    <header class="hero-section mt-0 position-relative overflow-hidden pb-5">
        <div class="hero-ambient-glow hero-ambient-glow--1"></div>
        <div class="hero-ambient-glow hero-ambient-glow--2"></div>
        <div class="container position-relative z-2 py-4 text-center">
            <div class="mb-3">
                <a href="{{ url('/') }}" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold">
                    <i class="bi bi-arrow-left me-1" aria-hidden="true"></i> Back to Home
                </a>
            </div>
            <h1 class="display-4 fw-black text-dark mb-2">{{ $page->title }}</h1>
            @if(!empty($page->seo->meta_description))
                <p class="lead text-secondary mx-auto mb-0" style="max-width: 640px;">{{ $page->seo->meta_description }}</p>
            @endif
        </div>
    </header>

    <section class="py-100 pt-4">
        <div class="container">
            <div class="row justify-content-center">
                <div class="col-12 col-md-10 col-lg-8">
                    <div class="glass-card p-4 p-md-5 border-0 shadow-sm">
                        <!-- Loop over JSON block designs -->
                        @if(!empty($page->content_json) && is_array($page->content_json))
                            @foreach($page->content_json as $blockIdx => $block)
                                @if(($block['type'] ?? '') === 'heading')
                                    @php
                                        $rawLevel = strtolower((string) ($block['level'] ?? 'h1'));
                                        $level = in_array($rawLevel, ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'], true) ? $rawLevel : 'h2';
                                        $headingClass = 'fw-black text-dark mb-4 mt-3';
                                        if($level === 'h1') $headingClass .= ' h2';
                                        elseif($level === 'h2') $headingClass .= ' h3';
                                        elseif($level === 'h3') $headingClass .= ' h4';
                                        else $headingClass .= ' h5';
                                    @endphp
                                    <{{ $level }} class="{{ $headingClass }}">{{ $block['text'] ?? '' }}</{{ $level }}>

                                @elseif(($block['type'] ?? '') === 'paragraph')
                                    <div class="text-secondary mb-4" style="line-height: 1.85; font-size: 1.04rem;">
                                        {!! \App\Support\HtmlSanitizer::sanitize($block['text'] ?? '', 'prose') !!}
                                    </div>

                                @elseif(($block['type'] ?? '') === 'cta')
                                    @php
                                        $ctaUrl = \App\Support\HtmlSanitizer::isSafeUrl($block['button_url'] ?? '', true, true)
                                            ? ($block['button_url'] ?? '#')
                                            : '#';
                                    @endphp
                                    <div class="p-4 p-md-5 my-4 bg-primary bg-opacity-10 rounded-4 border-start border-primary border-4">
                                        <h4 class="fw-bold text-primary mb-2">{{ $block['title'] ?? 'Call to Action' }}</h4>
                                        @if(!empty($block['description']))
                                            <p class="text-secondary mb-3 small">{{ $block['description'] }}</p>
                                        @endif
                                        <a href="{{ $ctaUrl }}" class="btn btn-primary rounded-pill px-4 fw-bold">
                                            {{ $block['button_text'] ?? 'Learn More' }} <i class="bi bi-arrow-right-short ms-1"></i>
                                        </a>
                                    </div>

                                @elseif(($block['type'] ?? '') === 'accordion')
                                    @php
                                        $accId = 'accordionPage-' . $blockIdx;
                                        $colId = 'collapsePage-' . $blockIdx;
                                    @endphp
                                    <div class="accordion my-4 shadow-sm" id="{{ $accId }}">
                                        <div class="accordion-item border-0">
                                            <h2 class="accordion-header">
                                                <button class="accordion-button fw-semibold" type="button" data-bs-toggle="collapse" data-bs-target="#{{ $colId }}">
                                                    {{ $block['title'] ?? 'Details Accordion' }}
                                                </button>
                                            </h2>
                                            <div id="{{ $colId }}" class="accordion-collapse collapse show" data-bs-parent="#{{ $accId }}">
                                                <div class="accordion-body text-secondary small">
                                                    {!! \App\Support\HtmlSanitizer::sanitize($block['content'] ?? '', 'prose') !!}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                @elseif(($block['type'] ?? '') === 'latest_posts')
                                    @php
                                        $latestCount = max(1, min(12, (int) ($block['count'] ?? 3)));
                                        $latestBlockPosts = \Modules\Blog\Models\Post::with(['author', 'categories'])
                                            ->where('status', 'published')
                                            ->where('visibility', 'public')
                                            ->whereNull('deleted_at')
                                            ->latest('published_at')
                                            ->latest()
                                            ->limit($latestCount)
                                            ->get();
                                    @endphp
                                    @if($latestBlockPosts->count() > 0)
                                        <div class="my-4">
                                            <h3 class="h5 fw-bold text-dark mb-3">Latest Articles</h3>
                                            <div class="row g-3">
                                                @foreach($latestBlockPosts as $latestPost)
                                                    <div class="col-md-4">
                                                        <a href="{{ route('frontend.posts.show', $latestPost->slug) }}" class="card h-100 border border-secondary border-opacity-15 text-decoration-none p-3 rounded-4 shadow-xs">
                                                            <div class="extra-small fw-bold text-primary mb-1">{{ $latestPost->categories->first()?->name ?? 'Journal' }}</div>
                                                            <div class="fw-bold text-dark small mb-2">{{ $latestPost->title }}</div>
                                                            <div class="extra-small text-muted mt-auto">{{ ($latestPost->published_at ?? $latestPost->created_at)?->format('M d, Y') }}</div>
                                                        </a>
                                                    </div>
                                                @endforeach
                                            </div>
                                        </div>
                                    @endif
                                @endif
                            @endforeach
                        @else
                            <div class="text-center py-5 text-muted">
                                <i class="bi bi-file-earmark fs-1 text-opacity-50"></i>
                                <h6 class="mt-2 fw-semibold">Empty block template page.</h6>
                            </div>
                        @endif

                        @if($page->slug === 'contact-us')
                            <div class="mt-5 border-top border-secondary border-opacity-15 pt-4">
                                <h4 class="fw-black mb-4 text-dark"><i class="bi bi-envelope-at text-primary me-2"></i> Send us a Message</h4>

                                @if ($errors->any())
                                    <div class="xv-flash-banner xv-flash-banner--danger mb-4 shadow-sm" role="alert">
                                        <ul class="mb-0 ps-3 small">
                                            @foreach ($errors->all() as $error)
                                                <li>{{ $error }}</li>
                                            @endforeach
                                        </ul>
                                    </div>
                                @endif

                                <form action="{{ route('contact.store') }}" method="POST">
                                    @csrf
                                    <div class="row g-3 mb-3">
                                        <div class="col-12 col-md-6">
                                            <label class="form-label small fw-semibold text-muted" for="pageContactName">Your Name</label>
                                            <input id="pageContactName" type="text" name="name" class="form-control" required placeholder="John Doe" value="{{ old('name') }}">
                                        </div>
                                        <div class="col-12 col-md-6">
                                            <label class="form-label small fw-semibold text-muted" for="pageContactEmail">Email Address</label>
                                            <input id="pageContactEmail" type="email" name="email" class="form-control" required placeholder="name@company.com" value="{{ old('email') }}">
                                        </div>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label small fw-semibold text-muted" for="pageContactSubject">Subject</label>
                                        <input id="pageContactSubject" type="text" name="subject" class="form-control" placeholder="Inquiry topic" value="{{ old('subject') }}">
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label small fw-semibold text-muted" for="pageContactMessage">Message</label>
                                        <textarea id="pageContactMessage" name="message" class="form-control" rows="5" required placeholder="Write your message here...">{{ old('message') }}</textarea>
                                    </div>

                                    <!-- Visual Captcha -->
                                    <div class="mb-4">
                                        <label class="form-label extra-small fw-bold text-uppercase text-muted" for="pageContactCaptcha">Security Verification</label>
                                        <div class="d-flex align-items-stretch gap-2 flex-nowrap" style="max-width: 460px;">
                                            <div class="captcha-img d-flex align-items-center justify-content-center border rounded-pill bg-white px-3 flex-shrink-0" style="height: 44px;">
                                                <img src="{{ captcha_src('flat') }}" alt="captcha" class="rounded-2" style="height: 36px; width: auto;" />
                                            </div>
                                            <button type="button" class="btn btn-outline-secondary rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0 p-0" style="width: 44px; height: 44px;" onclick="refreshCaptcha()" title="Refresh Captcha" aria-label="Refresh Captcha">
                                                <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
                                            </button>
                                            <div class="input-group flex-grow-1 rounded-pill overflow-hidden border" style="min-width: 0; height: 44px;">
                                                <span class="input-group-text border-0 bg-transparent ps-3 pe-2"><i class="bi bi-shield-check" aria-hidden="true"></i></span>
                                                <input id="pageContactCaptcha" type="text" name="captcha" class="form-control border-0 bg-transparent px-2" style="border-radius: 0 !important; box-shadow: none;" required autocomplete="off" placeholder="Enter code" />
                                            </div>
                                        </div>
                                    </div>

                                    <script>
                                        function refreshCaptcha() {
                                            const img = document.querySelector('.captcha-img img') || document.querySelector('img[src*="captcha"]');
                                            if (img) {
                                                img.src = img.src.split('?')[0] + '?' + Math.random();
                                            }
                                        }
                                    </script>

                                    <div class="d-flex justify-content-center">
                                        <button type="submit" class="btn btn-primary rounded-pill px-4 py-2 fw-bold shadow-primary d-inline-flex align-items-center">
                                            Send Message <i class="bi bi-send ms-1.5"></i>
                                        </button>
                                    </div>
                                </form>
                            </div>
                        @endif
                    </div>
                </div>
            </div>
        </div>
    </section>
@endif
@endsection
