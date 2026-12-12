import NotificationService from '../components/sweet-alert.js';

/**
 * Form Wizard Module - XIVIG Elite Full-Width Multi-Step Flow
 */
export const initFormWizard = () => {
    const wizardForm = document.getElementById('wizard-form');
    if (!wizardForm) return;

    const nextBtn = document.getElementById('next-btn');
    const prevBtn = document.getElementById('prev-btn');
    const submitBtn = document.getElementById('submit-btn');
    const progressBar = document.getElementById('wizard-progress');
    const navCircles = document.querySelectorAll('.wizard-circle');
    const steps = document.querySelectorAll('.wizard-step');
    const stepIndicator = document.getElementById('wizardStepIndicator');
    const readinessLabel = document.getElementById('wizReadinessLabel');
    const readinessBar = document.getElementById('wizReadinessBar');

    let currentStep = 0;
    const totalSteps = steps.length;

    const syncLiveSummary = () => {
        const first = document.getElementById('wizFirstName')?.value?.trim() || 'Alex';
        const last = document.getElementById('wizLastName')?.value?.trim() || 'Rivera';
        const email = document.getElementById('wizEmail')?.value?.trim() || 'alex@xivig.dev';
        const role = document.getElementById('wizRole')?.value || 'Architect';
        const workspace = document.getElementById('wizWorkspaceName')?.value?.trim() || 'Xivig Systems Ltd';
        const slug = document.getElementById('wizSlug')?.value?.trim() || 'xivig-cluster';
        const region = document.getElementById('wizRegion')?.value || 'AWS us-east-1';
        const seats = document.getElementById('wizSeats')?.value || '11 - 50 Members';
        const has2fa = document.getElementById('wizEnforce2fa')?.checked;
        const hasCidr = document.getElementById('wizIpAllowlist')?.checked;

        const secParts = [];
        if (has2fa) secParts.push('Enforced 2FA');
        if (hasCidr) secParts.push('CIDR Guard');
        const secText = secParts.length ? secParts.join(' • ') : 'Standard Password Auth';

        const setTxt = (id, v) => {
            const el = document.getElementById(id);
            if (el) el.textContent = v;
        };

        setTxt('wizLiveAdmin', `${first} ${last}`.trim());
        setTxt('wizLiveRole', role);
        setTxt('wizLiveWorkspace', workspace);
        setTxt('wizLiveEndpoint', `${slug}.xivig.dev`);
        setTxt('wizLiveRegion', region);
        setTxt('wizLiveSecurity', secParts.length ? `${secParts.join(' + ')} Active` : 'Basic Auth');

        setTxt('wizRevAdmin', `${first} ${last} • ${email}`);
        setTxt('wizRevNamespace', `https://${slug}.xivig.dev`);
        setTxt('wizRevRegion', `${region} • ${seats}`);
        const revSec = document.getElementById('wizRevSecurity');
        if (revSec) {
            revSec.innerHTML = `<i class="bi bi-shield-check me-1"></i>${secText}`;
        }
    };

    const validateStep = (stepIndex) => {
        const currentStepEl = steps[stepIndex];
        if (!currentStepEl) return true;
        const inputs = currentStepEl.querySelectorAll('input, select, textarea');
        let isValid = true;

        inputs.forEach((input) => {
            const invalid = input.type === 'checkbox'
                ? (input.required && !input.checked)
                : (input.required && !String(input.value || '').trim());
            input.classList.toggle('is-invalid', invalid);
            if (invalid) isValid = false;
        });

        return isValid;
    };

    const updateUI = () => {
        const progressPercent = totalSteps > 1 ? Math.round((currentStep / (totalSteps - 1)) * 100) : 100;
        if (progressBar) {
            progressBar.style.width = `${progressPercent}%`;
            progressBar.classList.toggle('bg-success', currentStep === totalSteps - 1);
            progressBar.classList.toggle('bg-primary', currentStep !== totalSteps - 1);
        }

        if (stepIndicator) {
            stepIndicator.textContent = `Step ${currentStep + 1} of ${totalSteps} • ${progressPercent}%`;
        }
        if (readinessLabel) {
            readinessLabel.textContent = `Step ${currentStep + 1} / ${totalSteps}`;
        }
        if (readinessBar) {
            readinessBar.style.width = `${Math.round(((currentStep + 1) / totalSteps) * 100)}%`;
        }

        navCircles.forEach((circle, index) => {
            const label = circle.nextElementSibling;
            circle.classList.remove(
                'active', 'done', 'disabled',
                'bg-primary', 'text-white', 'bg-white', 'bg-body-tertiary', 'border-primary',
                'bg-success', 'border-success', 'text-muted', 'text-main', 'shadow-sm', 'border'
            );

            if (label) {
                label.classList.remove('text-primary', 'text-dark', 'text-muted', 'text-success', 'text-main');
            }

            if (index < currentStep) {
                circle.classList.add('done', 'bg-success', 'text-white', 'border-success', 'shadow-sm');
                circle.innerHTML = '<i class="bi bi-check-lg"></i>';
                if (label) label.classList.add('text-success');
            } else if (index === currentStep) {
                circle.classList.add('active', 'bg-primary', 'text-white', 'border-primary', 'shadow-sm');
                circle.textContent = String(index + 1);
                if (label) label.classList.add('text-main');
            } else {
                circle.classList.add('bg-body-tertiary', 'text-muted', 'border');
                circle.textContent = String(index + 1);
                if (label) label.classList.add('text-muted');
            }
        });

        steps.forEach((step, index) => {
            step.classList.toggle('d-none', index !== currentStep);
        });

        if (nextBtn) nextBtn.classList.toggle('d-none', currentStep === totalSteps - 1);
        if (submitBtn) submitBtn.classList.toggle('d-none', currentStep !== totalSteps - 1);
        if (prevBtn) prevBtn.classList.toggle('d-none', currentStep === 0);

        syncLiveSummary();
    };

    navCircles.forEach((circle, index) => {
        circle.addEventListener('click', () => {
            if (index <= currentStep) {
                currentStep = index;
                updateUI();
            } else if (validateStep(currentStep)) {
                currentStep = index;
                updateUI();
            }
        });
    });

    wizardForm.addEventListener('input', syncLiveSummary);
    wizardForm.addEventListener('change', syncLiveSummary);

    nextBtn?.addEventListener('click', () => {
        if (validateStep(currentStep) && currentStep < totalSteps - 1) {
            currentStep += 1;
            updateUI();
        }
    });

    prevBtn?.addEventListener('click', () => {
        if (currentStep > 0) {
            currentStep -= 1;
            updateUI();
        }
    });

    wizardForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!validateStep(currentStep)) return;

        if (progressBar) {
            progressBar.style.width = '100%';
            progressBar.classList.replace('bg-primary', 'bg-success');
        }
        if (stepIndicator) {
            stepIndicator.textContent = `Step ${totalSteps} of ${totalSteps} • 100%`;
        }
        if (readinessBar) readinessBar.style.width = '100%';

        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = 'Cluster Launched <i class="bi bi-check-circle-fill ms-2"></i>';
        }

        const lastCircle = navCircles[totalSteps - 1];
        if (lastCircle) {
            lastCircle.classList.add('done', 'bg-success', 'text-white', 'border-success');
            lastCircle.innerHTML = '<i class="bi bi-check-lg"></i>';
        }

        NotificationService.success('Cluster Provisioned!', 'Organization infrastructure configuration verified and queued.');
    });

    updateUI();
};
