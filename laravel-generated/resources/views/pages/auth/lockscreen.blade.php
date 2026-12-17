@extends('layouts.auth')
@section('title', 'Lockscreen | Xivig UI')
@section('meta_description', 'Demo lockscreen interface for the Xivig template.')
@section('main_attrs', 'id="main-content" tabindex="-1" class="auth-card"')

@section('content')
<div class="lockscreen-card__avatar mx-auto mb-4 text-center"><img loading="lazy" decoding="async" src="{{ asset('assets/avatar-01.jpg') }}" alt="Alex Carter" class="rounded-circle border border-3 border-white shadow-sm" style="width: 100px; height: 100px; object-fit: cover;"></div><h1 class="auth-card__title h3 text-center">Welcome Back</h1><p class="auth-card__subtitle text-center small mb-3">Enter any password to preview unlocking this demo screen</p><div class="alert alert-info py-2 px-3 small border-0 rounded-3 mb-4 d-flex align-items-center" role="note"><i class="bi bi-info-circle me-2 flex-shrink-0" aria-hidden="true"></i><span><strong>Demo Mode:</strong> Visual lockscreen only — connect real session locking on your server.</span></div><form action="#" method="get" id="lockscreenForm" data-auth-mode="demo" class="mb-4" novalidate><div class="input-group rounded-pill overflow-hidden shadow-sm mb-3 border"><label class="visually-hidden" for="lockInput">Password</label><input type="password" class="form-control border-0 py-3 px-4 shadow-none" placeholder="Enter Password" autocomplete="current-password" required id="lockInput"><button class="btn border-0 px-3 d-flex align-items-center justify-content-center" type="submit" aria-label="Unlock demo screen" style="background: transparent;"><i class="bi bi-arrow-right-circle-fill fs-2 text-primary" aria-hidden="true"></i></button></div><div class="text-center"><a href="{{ url('/login') }}" class="auth-link small fw-bold"> Sign in as a different user </a></div></form><div class="text-center"><span class="extra-small text-muted text-uppercase tracking-wider"> &copy; 2026 Xivig UI Template </span></div> <script>
            (function () {
                var input = document.getElementById('lockInput');
                if (input) input.focus();
            })();
        </script>
@endsection
