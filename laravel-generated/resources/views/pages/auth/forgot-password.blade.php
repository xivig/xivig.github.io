@extends('layouts.auth')
@section('title', 'Forgot Password | Xivig UI')
@section('meta_description', 'Demo password recovery interface for the Xivig template.')
@section('main_attrs', 'id="main-content" tabindex="-1" class="auth-card"')

@section('content')
<div class="text-center"><div class="mb-4"><i class="bi bi-shield-lock text-primary display-4" aria-hidden="true"></i></div><h1 class="auth-card__title h2">Forgot Password?</h1><p class="auth-card__subtitle">Enter an email address to preview the password reset workflow.</p></div><div class="alert alert-info py-2 px-3 small border-0 rounded-3 mb-4 d-flex align-items-center" role="note"><i class="bi bi-info-circle me-2 flex-shrink-0" aria-hidden="true"></i><span><strong>Demo Mode:</strong> No email is dispatched in this static template preview.</span></div><form action="#" method="get" id="forgotPasswordForm" data-auth-mode="demo" novalidate><div class="mb-4"><label class="visually-hidden" for="forgotEmail">Email Address</label><div class="input-group auth-input-group"><span class="input-group-text"><i class="bi bi-envelope" aria-hidden="true"></i></span><input type="email" id="forgotEmail" name="email" class="form-control" placeholder="demo@example.com" autocomplete="email" required></div></div><button type="submit" class="btn btn-primary w-100 py-3 rounded-3 fw-bold shadow-sm mb-4"> Preview Reset Flow </button><p class="text-center small text-muted mb-0"> Wait, I remember! <a href="{{ url('/login') }}" class="auth-link">Back to Login</a></p></form>
@endsection
