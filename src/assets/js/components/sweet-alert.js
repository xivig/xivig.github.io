// scripts/NotificationService.js — Lazy-loads SweetAlert2 + CSS on first trigger
let swalPromise = null;

async function getSwal() {
    if (!swalPromise) {
        swalPromise = Promise.all([
            import('sweetalert2'),
            import('sweetalert2/dist/sweetalert2.min.css'),
        ]).then(([mod]) => {
            if (typeof window !== 'undefined' && !window.Swal) {
                window.Swal = mod.default;
            }
            return mod.default;
        });
    }
    return swalPromise;
}

export default class NotificationService {
    static baseConfig = {
        confirmButtonColor: '#6366f1',
        cancelButtonColor: '#94a3b8',
        customClass: {
            popup: 'xivig-swal-popup',
            title: 'xivig-swal-title',
            confirmButton: 'swal2-confirm-modern'
        },
        buttonsStyling: true
    };

    static async basic(title, text) {
        const Swal = await getSwal();
        return Swal.fire({
            ...this.baseConfig,
            title,
            text
        });
    }

    static async success(title, text) {
        const Swal = await getSwal();
        return Swal.fire({
            ...this.baseConfig,
            icon: 'success',
            title,
            text,
            showConfirmButton: false,
            timer: 2000,
            timerProgressBar: true
        });
    }

    static async error(title, text) {
        const Swal = await getSwal();
        return Swal.fire({
            ...this.baseConfig,
            icon: 'error',
            title,
            text,
            confirmButtonColor: '#ef4444'
        });
    }

    static async toast(message, icon = 'info', timer = 2600) {
        try {
            const Swal = await getSwal();
            const safeIcon = ['success', 'error', 'warning', 'info', 'question'].includes(icon) ? icon : 'info';
            return Swal.fire({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer,
                timerProgressBar: true,
                icon: safeIcon,
                title: String(message || ''),
                customClass: {
                    popup: 'xivig-swal-popup xivig-swal-toast',
                    title: 'xivig-swal-title'
                },
                didOpen: (toast) => {
                    toast.addEventListener('mouseenter', Swal.stopTimer);
                    toast.addEventListener('mouseleave', Swal.resumeTimer);
                }
            });
        } catch {
            return null;
        }
    }

    static async confirm(title, text, confirmText = 'Yes, proceed!') {
        const Swal = await getSwal();
        return Swal.fire({
            ...this.baseConfig,
            title,
            text,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: confirmText,
            reverseButtons: true
        });
    }

    static async prompt(title, { inputValue = '', inputPlaceholder = '', confirmText = 'Save', validator = null } = {}) {
        const Swal = await getSwal();
        return Swal.fire({
            ...this.baseConfig,
            title,
            input: 'text',
            inputValue,
            inputPlaceholder,
            showCancelButton: true,
            confirmButtonText: confirmText,
            confirmButtonColor: '#4059E8',
            ...(validator ? { inputValidator: validator } : {}),
        });
    }

    static async loader(title, html, action) {
        const Swal = await getSwal();
        Swal.fire({
            ...this.baseConfig,
            title,
            html,
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        try {
            const result = await action();
            await this.success('Completed', 'The operation was successful.');
            return result;
        } catch (err) {
            this.error('Failed', err.message || 'An error occurred.');
            throw err;
        }
    }
}