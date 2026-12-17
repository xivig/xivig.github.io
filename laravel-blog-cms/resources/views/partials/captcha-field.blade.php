<div class="mb-4">
    <label for="captchaInput" class="form-label small fw-semibold text-muted">Security Verification</label>
    <div class="d-flex align-items-stretch gap-2 flex-nowrap">
        <div class="auth-captcha-img auth-captcha-pill d-flex align-items-center justify-content-center overflow-hidden rounded-pill border bg-white px-3 flex-shrink-0" style="height: 46px;">
            <img src="{{ captcha_src('flat') }}" alt="Security Captcha" class="rounded-2" style="height: 36px; width: auto;" id="authCaptchaImage">
        </div>
        <button
            type="button"
            class="btn btn-outline-secondary rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0 p-0"
            style="width: 46px; height: 46px;"
            onclick="refreshAuthCaptcha()"
            title="Refresh Captcha"
            aria-label="Refresh Security Captcha"
        >
            <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
        </button>
        <div class="input-group auth-input-group flex-grow-1" style="min-width: 0; height: 46px;">
            <span class="input-group-text"><i class="bi bi-shield-check" aria-hidden="true"></i></span>
            <input
                id="captchaInput"
                type="text"
                name="captcha"
                class="form-control"
                required
                autocomplete="off"
                placeholder="Enter code"
            >
        </div>
    </div>
</div>

<script>
    if (typeof window.refreshAuthCaptcha !== 'function') {
        window.refreshAuthCaptcha = function () {
            var img = document.getElementById('authCaptchaImage');
            if (img) {
                img.src = img.src.split('?')[0] + '?t=' + Date.now();
            }
        };
    }
</script>
