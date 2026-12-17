<style>
    div:where(.swal2-container),
    .swal2-container {
        z-index: 10050 !important;
    }
    .swal2-container.swal2-top-end {
        padding-top: 1rem !important;
    }
    .xivig-swal-popup {
        border-radius: 1.25rem !important;
        border: 1px solid var(--card-border, rgba(148, 163, 184, 0.22)) !important;
        box-shadow: 0 24px 48px -12px rgba(15, 23, 42, 0.22) !important;
    }
    [data-bs-theme="dark"] .xivig-swal-popup {
        background: #141824 !important;
        color: #f1f5f9 !important;
        border-color: rgba(148, 163, 184, 0.2) !important;
    }
    [data-bs-theme="dark"] .xivig-swal-popup .swal2-title,
    [data-bs-theme="dark"] .xivig-swal-popup .swal2-html-container {
        color: #f1f5f9 !important;
    }
</style>

<script type="module">
    import { t as XivigSwal } from "{{ asset('assets/sweet-alert.js') }}";

    window.CmsAlert = XivigSwal;

    window.cmsToast = function (message, icon = 'info', timer = 3000) {
        return XivigSwal.toast(message, icon, timer);
    };

    window.cmsNotify = function (title, text = '', icon = 'info') {
        if (icon === 'success') return XivigSwal.success(title, text);
        if (icon === 'error') return XivigSwal.error(title, text);
        return XivigSwal.basic(title, text);
    };

    window.cmsConfirm = async function (text, title = 'Please Confirm', confirmText = 'Yes, proceed!', isDanger = true) {
        try {
            const res = await XivigSwal.confirm(title, text, confirmText);
            if (isDanger) {
                // Ensure confirmed styling worked; result has isConfirmed boolean
            }
            return Boolean(res && res.isConfirmed);
        } catch (err) {
            return window.confirm(text);
        }
    };

    @if (session('success'))
        XivigSwal.toast(@json(session('success')), 'success', 3200);
    @endif

    @if (session('error'))
        XivigSwal.toast(@json(session('error')), 'error', 4200);
    @endif
</script>

<script>
    (function () {
        if (window.__cmsSwalDelegated) return;
        window.__cmsSwalDelegated = true;

        document.addEventListener('submit', async function (e) {
            var form = e.target;
            if (!form || !form.matches || !form.matches('form[data-confirm]')) {
                return;
            }
            if (form.dataset.swalConfirmed === '1') {
                return;
            }
            e.preventDefault();

            var message = form.getAttribute('data-confirm') || 'Are you sure you want to proceed?';
            var title = form.getAttribute('data-confirm-title') || 'Confirm Action';
            var confirmText = form.getAttribute('data-confirm-btn') || 'Yes, proceed';

            if (typeof window.cmsConfirm === 'function') {
                var ok = await window.cmsConfirm(message, title, confirmText, true);
                if (ok) {
                    form.dataset.swalConfirmed = '1';
                    HTMLFormElement.prototype.submit.call(form);
                }
            } else if (window.confirm(message)) {
                HTMLFormElement.prototype.submit.call(form);
            }
        });
    })();
</script>
