@extends('layouts.auth')

@section('title', 'Login')
@section('heading', 'Sign In')
@section('subheading', 'Sign in to access your Enterprise CMS workspace.')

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

    <form method="POST" action="{{ route('login') }}">
        @csrf

        <!-- Email Address -->
        <div class="mb-3">
            <label for="email" class="form-label small fw-semibold text-muted">Email Address</label>
            <div class="input-group auth-input-group">
                <span class="input-group-text"><i class="bi bi-envelope" aria-hidden="true"></i></span>
                <input id="email" class="form-control" type="email" name="email" value="{{ old('email') }}" required autofocus autocomplete="email" placeholder="name@company.com" />
            </div>
        </div>

        <!-- Password -->
        <div class="mb-3">
            <label for="password" class="form-label small fw-semibold text-muted">Password</label>
            <div class="input-group auth-input-group">
                <span class="input-group-text"><i class="bi bi-shield-lock" aria-hidden="true"></i></span>
                <input id="password" class="form-control" type="password" name="password" required autocomplete="current-password" placeholder="••••••••" />
            </div>
        </div>

        <!-- Remember Me & Forgot Password -->
        <div class="d-flex justify-content-between align-items-center mb-3">
            <div class="form-check">
                <input id="remember_me" type="checkbox" class="form-check-input" name="remember" />
                <label for="remember_me" class="form-check-label small text-muted">Remember me</label>
            </div>
            <a href="{{ route('password.request') }}" class="auth-link small fw-semibold text-decoration-none">Forgot password?</a>
        </div>

        @include('partials.captcha-field')

        <div class="d-flex justify-content-center gap-2 flex-wrap mb-3">
            <button type="submit" class="btn btn-primary px-4 py-2 fw-bold rounded-pill d-inline-flex align-items-center">
                Log In <i class="bi bi-arrow-right ms-1.5" aria-hidden="true"></i>
            </button>
            <button type="button" id="loginWithPasskeyBtn" class="btn btn-outline-secondary px-3 py-2 fw-semibold rounded-pill d-inline-flex align-items-center">
                <i class="bi bi-key me-1.5" aria-hidden="true"></i> Passkey
            </button>
        </div>

        <p class="small text-muted text-center mb-0">
            Don't have an account? <a href="{{ route('register') }}" class="auth-link fw-semibold">Sign Up</a>
        </p>
    </form>

    <script>
        document.getElementById('loginWithPasskeyBtn')?.addEventListener('click', async function () {
            if (!window.PublicKeyCredential) {
                alert('WebAuthn passkeys are not supported by this browser.');
                return;
            }
            try {
                const optsRes = await fetch(@json(route('passkey.options')), { headers: { 'Accept': 'application/json' } });
                const opts = await optsRes.json();
                const challengeBytes = Uint8Array.from(atob(opts.challenge), c => c.charCodeAt(0));
                const assertion = await navigator.credentials.get({
                    publicKey: {
                        challenge: challengeBytes,
                        rpId: opts.rpId,
                        timeout: opts.timeout || 60000,
                        userVerification: 'preferred'
                    }
                });
                const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
                const verifyRes = await fetch(@json(route('passkey.login')), {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': @json(csrf_token())
                    },
                    body: JSON.stringify({
                        credential_id: b64(assertion.rawId),
                        client_data_json: b64(assertion.response.clientDataJSON)
                    })
                });
                const result = await verifyRes.json();
                if (verifyRes.ok && result.redirect) {
                    window.location.href = result.redirect;
                } else {
                    alert(result.message || 'Passkey sign-in failed.');
                }
            } catch (e) {
                if (e && e.name !== 'AbortError') {
                    alert('Unable to authenticate with passkey.');
                }
            }
        });
    </script>
@endsection
