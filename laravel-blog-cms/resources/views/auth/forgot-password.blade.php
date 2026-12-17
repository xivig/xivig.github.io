@extends('layouts.auth')

@section('title', 'Forgot Password')
@section('hero_icon')
    <i class="bi bi-shield-lock text-primary display-4" aria-hidden="true"></i>
@endsection
@section('heading', 'Forgot Password?')
@section('subheading', 'Enter your registered email address to receive a 6-digit security verification code.')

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

    <form method="POST" action="{{ route('password.email') }}" id="forgotPasswordForm">
        @csrf

        <div class="mb-3">
            <label for="forgotEmail" class="form-label small fw-semibold text-muted">Email Address</label>
            <div class="input-group auth-input-group">
                <span class="input-group-text"><i class="bi bi-envelope" aria-hidden="true"></i></span>
                <input
                    id="forgotEmail"
                    type="email"
                    name="email"
                    value="{{ old('email') }}"
                    class="form-control"
                    placeholder="name@company.com"
                    autocomplete="email"
                    required
                    autofocus
                >
            </div>
        </div>

        @include('partials.captcha-field')

        <div class="d-flex justify-content-center mb-3">
            <button type="submit" class="btn btn-primary px-4 py-2 rounded-pill fw-bold shadow-sm d-inline-flex align-items-center">
                Send Security Code <i class="bi bi-send ms-1.5" aria-hidden="true"></i>
            </button>
        </div>

        <p class="text-center small text-muted mb-0">
            Wait, I remember! <a href="{{ route('login') }}" class="auth-link fw-semibold">Back to Login</a>
        </p>
    </form>
@endsection
