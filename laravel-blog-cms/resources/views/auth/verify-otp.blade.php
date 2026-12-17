@extends('layouts.auth')

@section('title', 'Security Code Verification')
@section('hero_icon')
    <i class="bi bi-shield-check text-primary display-4 opacity-75" aria-hidden="true"></i>
@endsection
@section('heading', 'Security Code Verification')
@section('subheading', 'Enter the 6-digit security verification code dispatched to your inbox.')

@section('content')
    <div class="text-center mb-3">
        <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-1.5 small fw-semibold">
            <i class="bi bi-envelope-check me-1" aria-hidden="true"></i>{{ $email }}
        </span>
    </div>

    @if (session('otp_dev_preview'))
        <div class="alert alert-info py-2 px-3 small border-0 rounded-3 mb-3 d-flex align-items-center justify-content-between gap-2" role="note">
            <span><i class="bi bi-terminal me-1" aria-hidden="true"></i> <strong>Local Mail Log OTP:</strong></span>
            <code class="fw-bold fs-6">{{ session('otp_dev_preview') }}</code>
        </div>
    @endif

    @if ($errors->any())
        <div class="alert alert-danger border-0 small rounded-3 mb-3" role="alert">
            <ul class="mb-0 ps-3">
                @foreach ($errors->all() as $error)
                    <li>{{ $error }}</li>
                @endforeach
            </ul>
        </div>
    @endif

    <form method="POST" action="{{ route('password.otp.verify') }}" id="otpVerifyForm" class="text-center">
        @csrf
        <input type="hidden" name="email" value="{{ $email }}">
        <input type="hidden" name="otp" id="otpCombinedInput" value="{{ old('otp') }}">

        <div class="d-flex justify-content-center gap-2 my-4" role="group" aria-label="6-digit security verification code">
            @for ($i = 0; $i < 6; $i++)
                <input
                    type="text"
                    inputmode="numeric"
                    pattern="[0-9]"
                    maxlength="1"
                    class="form-control otp-input otp-digit-box text-center fw-bold"
                    aria-label="Verification digit {{ $i + 1 }}"
                    autocomplete="{{ $i === 0 ? 'one-time-code' : 'off' }}"
                    @if($i === 0) autofocus @endif
                >
            @endfor
        </div>

        <div class="d-flex justify-content-center mb-3">
            <button type="submit" class="btn btn-primary px-4 py-2 rounded-pill fw-bold shadow-sm d-inline-flex align-items-center">
                Verify Security Code <i class="bi bi-shield-check ms-1.5" aria-hidden="true"></i>
            </button>
        </div>
    </form>

    <div class="text-center small text-muted mb-2">
        Didn't receive a code?
        <form method="POST" action="{{ route('password.otp.resend') }}" class="d-inline">
            @csrf
            <button type="submit" class="btn btn-link p-0 auth-link fw-bold small align-baseline">Resend Code</button>
        </form>
    </div>

    <p class="text-center small text-muted mb-0">
        Wrong email? <a href="{{ route('password.request') }}" class="auth-link fw-semibold">Start Over</a>
    </p>
@endsection

@section('scripts')
<script>
    document.addEventListener('DOMContentLoaded', function () {
        var boxes = Array.from(document.querySelectorAll('.otp-digit-box'));
        var hiddenInput = document.getElementById('otpCombinedInput');
        var form = document.getElementById('otpVerifyForm');

        function syncHidden() {
            var joined = boxes.map(function (b) {
                var val = b.value.replace(/\D/g, '').slice(0, 1);
                b.classList.toggle('is-filled', val.length === 1);
                return val;
            }).join('');
            if (hiddenInput) {
                hiddenInput.value = joined;
            }
            return joined;
        }

        // Pre-populate digit boxes from old('otp') if returning after validation feedback
        var initialOtp = (hiddenInput ? hiddenInput.value : '').replace(/\D/g, '');
        if (initialOtp.length > 0) {
            initialOtp.split('').slice(0, boxes.length).forEach(function (ch, idx) {
                if (boxes[idx]) boxes[idx].value = ch;
            });
            syncHidden();
        }

        boxes.forEach(function (box, idx) {
            box.addEventListener('input', function () {
                var clean = this.value.replace(/\D/g, '');
                if (clean.length > 1) {
                    clean.split('').slice(0, boxes.length).forEach(function (ch, i) {
                        if (boxes[i]) boxes[i].value = ch;
                    });
                    syncHidden();
                    var nextFocus = Math.min(clean.length, boxes.length - 1);
                    boxes[nextFocus].focus();
                    return;
                }
                this.value = clean;
                syncHidden();
                if (clean.length === 1 && idx < boxes.length - 1) {
                    boxes[idx + 1].focus();
                }
            });

            box.addEventListener('keydown', function (e) {
                if (e.key === 'Backspace' && !this.value && idx > 0) {
                    boxes[idx - 1].focus();
                } else if (e.key === 'ArrowLeft' && idx > 0) {
                    e.preventDefault();
                    boxes[idx - 1].focus();
                } else if (e.key === 'ArrowRight' && idx < boxes.length - 1) {
                    e.preventDefault();
                    boxes[idx + 1].focus();
                }
            });

            box.addEventListener('focus', function () {
                this.select();
            });

            box.addEventListener('paste', function (e) {
                e.preventDefault();
                var pasted = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '');
                pasted.split('').slice(0, boxes.length).forEach(function (ch, i) {
                    if (boxes[i]) boxes[i].value = ch;
                });
                syncHidden();
                var targetIdx = Math.min(pasted.length, boxes.length - 1);
                if (boxes[targetIdx]) boxes[targetIdx].focus();
            });
        });

        if (form) {
            form.addEventListener('submit', syncHidden);
        }
    });
</script>
@endsection
