@extends('layouts.auth')

@section('title', 'Reset Password')
@section('hero_icon')
    <i class="bi bi-key text-primary display-4" aria-hidden="true"></i>
@endsection
@section('heading', 'Reset Password')
@section('subheading', 'Security code verified! Enter a strong new password below.')

@section('content')
    <div class="text-center mb-3">
        <span class="badge bg-success-subtle text-success rounded-pill px-3 py-1.5 small fw-semibold">
            <i class="bi bi-patch-check-fill me-1" aria-hidden="true"></i>Verified: {{ $email }}
        </span>
    </div>

    @if ($errors->any())
        <div class="alert alert-danger border-0 small rounded-3 mb-3" role="alert">
            <ul class="mb-0 ps-3">
                @foreach ($errors->all() as $error)
                    <li>{{ $error }}</li>
                @endforeach
            </ul>
        </div>
    @endif

    <form method="POST" action="{{ route('password.update') }}" id="resetPasswordForm">
        @csrf

        <div class="mb-3">
            <label for="resetNewPassword" class="form-label small fw-semibold text-muted">New Password</label>
            <div class="input-group auth-input-group">
                <span class="input-group-text"><i class="bi bi-shield-lock" aria-hidden="true"></i></span>
                <input
                    id="resetNewPassword"
                    type="password"
                    name="password"
                    class="form-control"
                    placeholder="Minimum 8 characters"
                    autocomplete="new-password"
                    minlength="8"
                    required
                    autofocus
                >
                <button type="button" class="auth-eye-btn" data-toggle-target="resetNewPassword" aria-label="Toggle password visibility">
                    <i class="bi bi-eye" aria-hidden="true"></i>
                </button>
            </div>
        </div>

        <div class="mb-3">
            <label for="resetConfirmPassword" class="form-label small fw-semibold text-muted">Confirm Password</label>
            <div class="input-group auth-input-group">
                <span class="input-group-text"><i class="bi bi-shield-check" aria-hidden="true"></i></span>
                <input
                    id="resetConfirmPassword"
                    type="password"
                    name="password_confirmation"
                    class="form-control"
                    placeholder="Repeat new password"
                    autocomplete="new-password"
                    minlength="8"
                    required
                >
                <button type="button" class="auth-eye-btn" data-toggle-target="resetConfirmPassword" aria-label="Toggle confirm password visibility">
                    <i class="bi bi-eye" aria-hidden="true"></i>
                </button>
            </div>
        </div>

        @include('partials.captcha-field')

        <div class="d-flex justify-content-center mb-3">
            <button type="submit" class="btn btn-primary px-4 py-2 rounded-pill fw-bold shadow-sm d-inline-flex align-items-center">
                Update Password <i class="bi bi-check2-circle ms-1.5" aria-hidden="true"></i>
            </button>
        </div>

        <p class="text-center small text-muted mb-0">
            Changed your mind? <a href="{{ route('login') }}" class="auth-link fw-semibold">Back to Login</a>
        </p>
    </form>
@endsection

@section('scripts')
<script>
    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('.auth-eye-btn[data-toggle-target]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var target = document.getElementById(this.getAttribute('data-toggle-target'));
                if (!target) return;
                var icon = this.querySelector('i');
                var nextType = target.type === 'password' ? 'text' : 'password';
                target.type = nextType;
                if (icon) {
                    icon.classList.toggle('bi-eye', nextType === 'password');
                    icon.classList.toggle('bi-eye-slash', nextType === 'text');
                }
            });
        });
    });
</script>
@endsection
