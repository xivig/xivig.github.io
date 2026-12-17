@extends('layouts.auth')

@section('title', 'Two-Factor Verification')
@section('heading', 'Two-Factor Verification')
@section('subheading', 'Enter your 6-digit authenticator code or a single-use recovery code.')

@section('content')
    @if ($errors->any())
        <div class="alert alert-danger border-0 small rounded-3 mb-3" role="alert">
            <ul class="mb-0 ps-3">
                @foreach ($errors->all() as $error)
                    <li>{{ $error }}</li>
                @endforeach
            </ul>
        </div>
    @endif

    <form method="POST" action="{{ route('mfa.verify') }}">
        @csrf

        <div class="mb-3">
            <label for="code" class="form-label small fw-semibold text-muted">Authenticator or Recovery Code</label>
            <div class="input-group auth-input-group">
                <span class="input-group-text"><i class="bi bi-shield-check" aria-hidden="true"></i></span>
                <input
                    id="code"
                    type="text"
                    name="code"
                    class="form-control font-monospace"
                    placeholder="123456 or ABCD12-EF34"
                    required
                    autofocus
                    autocomplete="one-time-code"
                />
            </div>
        </div>

        <div class="d-flex justify-content-center mb-3">
            <button type="submit" class="btn btn-primary px-4 py-2 fw-bold rounded-pill d-inline-flex align-items-center">
                Verify &amp; Continue <i class="bi bi-arrow-right ms-1.5" aria-hidden="true"></i>
            </button>
        </div>

        <p class="small text-muted text-center mb-0">
            <a href="{{ route('login') }}" class="auth-link fw-semibold">Back to Sign In</a>
        </p>
    </form>
@endsection
