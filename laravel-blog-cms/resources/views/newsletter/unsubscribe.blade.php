@extends('layouts.frontend')

@section('meta')
    <title>Confirm Unsubscribe &mdash; Weekly Architect Digest</title>
    <meta name="robots" content="noindex, nofollow">
@endsection

@section('content')
<main id="main-content" class="py-100" tabindex="-1">
    <div class="container">
        <div class="row justify-content-center">
            <div class="col-md-8 col-lg-5">
                <div class="glass-card p-4 p-md-5 rounded-4 shadow-lg text-center">
                    <div class="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary bg-opacity-10 text-primary mb-3" style="width: 54px; height: 54px;">
                        <i class="bi bi-envelope-check fs-4" aria-hidden="true"></i>
                    </div>
                    <h1 class="h3 fw-black text-dark mb-2">Newsletter Subscription</h1>

                    @if($subscriber->status === 'unsubscribed')
                        <p class="text-secondary small mb-4">
                            <strong>{{ $subscriber->email }}</strong> is already unsubscribed from the Weekly Architect Digest.
                        </p>
                        <a href="{{ url('/') }}" class="btn btn-primary rounded-pill px-4 fw-bold">Return Home</a>
                    @else
                        <p class="text-secondary small mb-4">
                            Confirm that you want to unsubscribe <strong>{{ $subscriber->email }}</strong> from future newsletter digests.
                        </p>
                        <form method="POST" action="{{ $confirmUrl }}">
                            @csrf
                            <div class="d-flex flex-wrap justify-content-center gap-2">
                                <a href="{{ url('/') }}" class="btn btn-outline-secondary rounded-pill px-4 fw-semibold">Keep Subscription</a>
                                <button type="submit" class="btn btn-primary rounded-pill px-4 fw-bold shadow-primary">Confirm Unsubscribe</button>
                            </div>
                        </form>
                    @endif
                </div>
            </div>
        </div>
    </div>
</main>
@endsection
