@extends('layouts.auth')

@section('title', 'Register')
@section('heading', 'Create Account')
@section('subheading', 'Register a new account for Enterprise CMS.')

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

    <form method="POST" action="{{ route('register') }}">
        @csrf

        <!-- Full Name -->
        <div class="mb-3">
            <label for="name" class="form-label small fw-semibold text-muted">Full Name</label>
            <div class="input-group auth-input-group">
                <span class="input-group-text"><i class="bi bi-person" aria-hidden="true"></i></span>
                <input id="name" class="form-control" type="text" name="name" value="{{ old('name') }}" required autofocus placeholder="John Doe" />
            </div>
        </div>

        <!-- Username -->
        <div class="mb-3">
            <label for="username" class="form-label small fw-semibold text-muted">Username</label>
            <div class="input-group auth-input-group">
                <span class="input-group-text"><i class="bi bi-at" aria-hidden="true"></i></span>
                <input id="username" class="form-control" type="text" name="username" value="{{ old('username') }}" required placeholder="johndoe" />
            </div>
        </div>

        <!-- Email Address -->
        <div class="mb-3">
            <label for="email" class="form-label small fw-semibold text-muted">Email Address</label>
            <div class="input-group auth-input-group">
                <span class="input-group-text"><i class="bi bi-envelope" aria-hidden="true"></i></span>
                <input id="email" class="form-control" type="email" name="email" value="{{ old('email') }}" required autocomplete="email" placeholder="name@company.com" />
            </div>
        </div>

        <!-- Password -->
        <div class="mb-3">
            <label for="password" class="form-label small fw-semibold text-muted">Password</label>
            <div class="input-group auth-input-group">
                <span class="input-group-text"><i class="bi bi-shield-lock" aria-hidden="true"></i></span>
                <input id="password" class="form-control" type="password" name="password" required autocomplete="new-password" placeholder="••••••••" />
            </div>
        </div>

        <!-- Confirm Password -->
        <div class="mb-3">
            <label for="password_confirmation" class="form-label small fw-semibold text-muted">Confirm Password</label>
            <div class="input-group auth-input-group">
                <span class="input-group-text"><i class="bi bi-lock-fill" aria-hidden="true"></i></span>
                <input id="password_confirmation" class="form-control" type="password" name="password_confirmation" required autocomplete="new-password" placeholder="••••••••" />
            </div>
        </div>

        @include('partials.captcha-field')

        <div class="d-flex justify-content-center mb-3">
            <button type="submit" class="btn btn-primary px-4 py-2 fw-bold rounded-pill d-inline-flex align-items-center">
                Sign Up <i class="bi bi-check-circle-fill ms-1.5" aria-hidden="true"></i>
            </button>
        </div>

        <p class="small text-muted text-center mb-0">
            Already have an account? <a href="{{ route('login') }}" class="auth-link fw-semibold">Log In</a>
        </p>
    </form>
@endsection
