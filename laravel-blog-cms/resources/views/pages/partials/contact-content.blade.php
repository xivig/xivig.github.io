@php
    $siteName = \Illuminate\Support\Facades\Schema::hasTable('settings')
        ? (\App\Models\Setting::getValue('site_name') ?: config('app.name', 'XIVIG'))
        : config('app.name', 'XIVIG');
    $supportEmail = \Illuminate\Support\Facades\Schema::hasTable('settings')
        ? (\App\Models\Setting::getValue('support_email') ?: 'admin@cms.com')
        : 'admin@cms.com';
    $topics = [
        'Enterprise Licensing',
        'Architecture & Custom Components',
        'Laravel Scaffold Integration',
        'Technical Support',
        'Editorial & Press',
    ];
    $selectedTopic = old('topic', 'Enterprise Licensing');
@endphp

<style>
    .contact-hero-stats {
        display: inline-flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 0.65rem 1.35rem;
        margin-top: 1.25rem;
        padding: 0.65rem 1.35rem;
        border-radius: 999px;
        background: var(--glass-card-bg, rgba(255, 255, 255, 0.78));
        border: 1px solid var(--glass-card-border, rgba(15, 23, 42, 0.08));
        backdrop-filter: blur(12px);
        box-shadow: 0 8px 24px -10px rgba(15, 23, 42, 0.12);
    }
    .contact-hero-stat {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.82rem;
        font-weight: 600;
        color: var(--landing-text-main, #0f172a);
    }
    .contact-card-elite {
        border-radius: 1.75rem !important;
        border: 1px solid var(--glass-card-border, rgba(148, 163, 184, 0.22));
        box-shadow: 0 24px 54px -18px rgba(15, 23, 42, 0.14) !important;
        overflow: hidden;
    }
    .contact-topic-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    .contact-topic-pill {
        border-radius: 999px;
        padding: 0.42rem 0.92rem;
        font-size: 0.78rem;
        font-weight: 600;
        border: 1px solid rgba(148, 163, 184, 0.3);
        background: transparent;
        color: var(--landing-text-muted, #475569);
        cursor: pointer;
        transition: all 0.16s ease;
    }
    .contact-topic-pill:hover {
        border-color: rgba(64, 89, 232, 0.55);
        color: var(--xv-brand, #4059E8);
        background: rgba(64, 89, 232, 0.06);
    }
    .contact-topic-pill.is-selected {
        background: var(--xv-brand, #4059E8);
        border-color: var(--xv-brand, #4059E8);
        color: #ffffff;
        box-shadow: 0 6px 16px -6px rgba(64, 89, 232, 0.55);
    }
    .contact-input-pill-wrap {
        display: flex;
        align-items: center;
        border-radius: 999px;
        border: 1px solid rgba(148, 163, 184, 0.34);
        background: var(--landing-bg, #ffffff);
        padding: 0 0.9rem;
        height: 46px;
        transition: border-color 0.16s ease, box-shadow 0.16s ease;
    }
    .contact-input-pill-wrap:focus-within {
        border-color: var(--xv-brand, #4059E8);
        box-shadow: 0 0 0 3px rgba(64, 89, 232, 0.16);
    }
    .contact-input-pill-wrap .contact-field-icon {
        color: #64748b;
        font-size: 0.95rem;
        margin-right: 0.65rem;
        flex-shrink: 0;
    }
    .contact-input-pill-wrap input,
    .contact-input-pill-wrap select {
        border: 0 !important;
        background: transparent !important;
        box-shadow: none !important;
        padding: 0 !important;
        height: 100%;
        width: 100%;
        font-size: 0.92rem;
        color: var(--landing-text-main, #0f172a) !important;
    }
    .contact-textarea-elite {
        border-radius: 1.25rem !important;
        border: 1px solid rgba(148, 163, 184, 0.34) !important;
        background: var(--landing-bg, #ffffff) !important;
        padding: 0.9rem 1.15rem !important;
        font-size: 0.93rem;
        line-height: 1.65;
        color: var(--landing-text-main, #0f172a) !important;
        transition: border-color 0.16s ease, box-shadow 0.16s ease;
    }
    .contact-textarea-elite:focus {
        border-color: var(--xv-brand, #4059E8) !important;
        box-shadow: 0 0 0 3px rgba(64, 89, 232, 0.16) !important;
    }
    .contact-channel-card {
        border-radius: 1.35rem !important;
        border: 1px solid var(--glass-card-border, rgba(148, 163, 184, 0.2));
        transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
    }
    .contact-channel-card:hover {
        transform: translateY(-2px);
        border-color: rgba(64, 89, 232, 0.35);
        box-shadow: 0 14px 28px -12px rgba(15, 23, 42, 0.14);
    }
    .contact-faq-accordion .accordion-item {
        background: transparent;
        border: 1px solid var(--glass-card-border, rgba(148, 163, 184, 0.22));
        border-radius: 1rem !important;
        overflow: hidden;
        margin-bottom: 0.65rem;
    }
    .contact-faq-accordion .accordion-button {
        background: var(--glass-card-bg, rgba(255, 255, 255, 0.72));
        color: var(--landing-text-main, #0f172a);
        font-weight: 700;
        font-size: 0.88rem;
        box-shadow: none !important;
        padding: 0.95rem 1.15rem;
    }
    .contact-faq-accordion .accordion-button:not(.collapsed) {
        color: var(--xv-brand, #4059E8);
        background: rgba(64, 89, 232, 0.06);
    }
    [data-bs-theme="dark"] .contact-input-pill-wrap,
    [data-bs-theme="dark"] .contact-textarea-elite {
        background: rgba(15, 23, 42, 0.68) !important;
        border-color: rgba(148, 163, 184, 0.24) !important;
        color: #f1f5f9 !important;
    }
    [data-bs-theme="dark"] .contact-topic-pill {
        color: #cbd5e1;
        border-color: rgba(148, 163, 184, 0.28);
    }
    [data-bs-theme="dark"] .contact-topic-pill.is-selected {
        color: #ffffff;
    }
    [data-bs-theme="dark"] .contact-hero-stat,
    [data-bs-theme="dark"] .contact-faq-accordion .accordion-button {
        color: #f1f5f9;
    }
</style>

<header class="hero-section mt-0 position-relative overflow-hidden">
    <div class="hero-ambient-glow hero-ambient-glow--1"></div>
    <div class="hero-ambient-glow hero-ambient-glow--2"></div>
    <div class="container position-relative z-2 text-center">
        <div class="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-20 mb-3">
            <span class="badge bg-primary rounded-pill px-2 py-0.5 extra-small fw-bold">CONTACT CONCIERGE</span>
            <span class="text-primary small fw-bold">Sales, Architecture &amp; Priority Support</span>
        </div>
        <h1 class="display-4 fw-black text-dark mb-3 lh-sm">
            Start a Conversation with <span class="text-gradient">{{ $siteName }}</span>
        </h1>
        <p class="lead text-secondary mx-auto mb-0" style="max-width: 660px;">
            {{ !empty($page->seo->meta_description) && $page->seo->meta_description !== 'Reach out to the support team.' ? $page->seo->meta_description : 'Have questions about enterprise deployment, custom architecture, licensing, or technical support? Reach our engineering & editorial desk directly.' }}
        </p>

        <div class="contact-hero-stats" role="list" aria-label="Service Standards">
            <div class="contact-hero-stat" role="listitem">
                <span class="pulse-beacon-emerald" aria-hidden="true"></span>
                <span>Desk Online &bull; Same-Day Triage</span>
            </div>
            <div class="contact-hero-stat" role="listitem">
                <i class="bi bi-clock-history text-primary" aria-hidden="true"></i>
                <span>&lt; 24h Business SLA</span>
            </div>
            <div class="contact-hero-stat" role="listitem">
                <i class="bi bi-shield-lock-fill text-success" aria-hidden="true"></i>
                <span>Direct Admin Inbox</span>
            </div>
        </div>
    </div>
</header>

<section class="py-100 section-theme-light border-top border-bottom border-secondary border-opacity-10">
    <div class="container">
        <div class="row g-4 g-lg-5 align-items-start">
            <!-- Left: Executive Inquiry Form -->
            <div class="col-lg-7">
                <div class="glass-card contact-card-elite p-4 p-md-5">
                    <div class="d-flex flex-wrap align-items-start justify-content-between gap-3 pb-4 mb-4 border-bottom border-secondary border-opacity-15">
                        <div>
                            <span class="extra-small fw-bold text-uppercase tracking-wider text-primary d-block mb-1">Direct Dispatch</span>
                            <h2 class="h3 fw-black text-dark mb-1">Send an Inquiry</h2>
                            <p class="small text-secondary mb-0">Routed directly to our administrative &amp; architecture inbox with SLA tracking.</p>
                        </div>
                        <span class="badge rounded-pill bg-success bg-opacity-10 text-success border border-success border-opacity-20 px-3 py-1.5 extra-small fw-bold d-inline-flex align-items-center gap-1.5">
                            <i class="bi bi-check-circle-fill" aria-hidden="true"></i>
                            <span>LIVE INBOX</span>
                        </span>
                    </div>

                    @if ($errors->any())
                        <div class="xv-flash-banner xv-flash-banner--danger mb-4 shadow-sm" role="alert">
                            <div>
                                <div class="fw-bold mb-1"><i class="bi bi-exclamation-circle-fill me-2" aria-hidden="true"></i>Please check the highlighted fields:</div>
                                <ul class="mb-0 ps-3 small">
                                    @foreach ($errors->all() as $error)
                                        <li>{{ $error }}</li>
                                    @endforeach
                                </ul>
                            </div>
                        </div>
                    @endif

                    <form id="pageContactForm" action="{{ route('contact.store') }}" method="POST" novalidate>
                        @csrf

                        <!-- Quick-select topic chips -->
                        <div class="mb-4">
                            <span class="form-label extra-small fw-bold text-uppercase tracking-wider text-muted d-block mb-2">
                                How can we help?
                            </span>
                            <div class="contact-topic-pills" role="group" aria-label="Quick topic selector">
                                @foreach($topics as $topicOption)
                                    <button type="button"
                                            class="contact-topic-pill js-contact-topic-pill {{ $selectedTopic === $topicOption ? 'is-selected' : '' }}"
                                            data-topic="{{ $topicOption }}">
                                        {{ $topicOption }}
                                    </button>
                                @endforeach
                            </div>
                        </div>

                        <div class="row g-3">
                            <div class="col-md-6">
                                <label for="pageContactName" class="form-label extra-small fw-bold text-uppercase text-muted ms-2 mb-1">
                                    Full Name <span class="text-danger">*</span>
                                </label>
                                <div class="contact-input-pill-wrap">
                                    <i class="bi bi-person contact-field-icon" aria-hidden="true"></i>
                                    <input type="text" id="pageContactName" name="name" placeholder="Alex Rivera" value="{{ old('name') }}" required autocomplete="name">
                                </div>
                            </div>

                            <div class="col-md-6">
                                <label for="pageContactEmail" class="form-label extra-small fw-bold text-uppercase text-muted ms-2 mb-1">
                                    Work Email <span class="text-danger">*</span>
                                </label>
                                <div class="contact-input-pill-wrap">
                                    <i class="bi bi-envelope contact-field-icon" aria-hidden="true"></i>
                                    <input type="email" id="pageContactEmail" name="email" placeholder="alex@company.com" value="{{ old('email') }}" required autocomplete="email">
                                </div>
                            </div>

                            <div class="col-md-6">
                                <label for="pageContactTopic" class="form-label extra-small fw-bold text-uppercase text-muted ms-2 mb-1">Inquiry Topic</label>
                                <div class="contact-input-pill-wrap">
                                    <i class="bi bi-tags contact-field-icon" aria-hidden="true"></i>
                                    <select id="pageContactTopic" name="topic">
                                        @foreach($topics as $topicOption)
                                            <option value="{{ $topicOption }}" {{ $selectedTopic === $topicOption ? 'selected' : '' }}>{{ $topicOption }}</option>
                                        @endforeach
                                    </select>
                                </div>
                            </div>

                            <div class="col-md-6">
                                <label for="pageContactTeamSize" class="form-label extra-small fw-bold text-uppercase text-muted ms-2 mb-1">Team Size</label>
                                <div class="contact-input-pill-wrap">
                                    <i class="bi bi-people contact-field-icon" aria-hidden="true"></i>
                                    <select id="pageContactTeamSize" name="team_size">
                                        <option value="1-5 Engineers" {{ old('team_size') === '1-5 Engineers' ? 'selected' : '' }}>1&ndash;5 Engineers</option>
                                        <option value="6-25 Engineers" {{ old('team_size') === '6-25 Engineers' ? 'selected' : '' }}>6&ndash;25 Engineers</option>
                                        <option value="26-100 Engineers" {{ old('team_size') === '26-100 Engineers' ? 'selected' : '' }}>26&ndash;100 Engineers</option>
                                        <option value="100+ Engineers" {{ old('team_size') === '100+ Engineers' ? 'selected' : '' }}>100+ Engineers</option>
                                    </select>
                                </div>
                            </div>

                            <div class="col-12">
                                <label for="pageContactSubject" class="form-label extra-small fw-bold text-uppercase text-muted ms-2 mb-1">
                                    Subject <span class="text-muted fw-normal text-lowercase">(optional)</span>
                                </label>
                                <div class="contact-input-pill-wrap">
                                    <i class="bi bi-chat-square-text contact-field-icon" aria-hidden="true"></i>
                                    <input type="text" id="pageContactSubject" name="subject" placeholder="Short summary of your project or question" value="{{ old('subject') }}">
                                </div>
                            </div>

                            <div class="col-12">
                                <div class="d-flex justify-content-between align-items-center ms-2 me-2 mb-1">
                                    <label for="pageContactMessage" class="form-label extra-small fw-bold text-uppercase text-muted mb-0">
                                        Project Scope / Message <span class="text-danger">*</span>
                                    </label>
                                    <span id="contactMsgCounter" class="extra-small text-muted">Minimum 10 characters</span>
                                </div>
                                <textarea id="pageContactMessage"
                                          name="message"
                                          class="form-control contact-textarea-elite"
                                          rows="5"
                                          minlength="10"
                                          placeholder="Tell us about your architecture goals, timeline, and requirements..."
                                          required>{{ old('message') }}</textarea>
                            </div>

                            <div class="col-12">
                                <label class="form-label extra-small fw-bold text-uppercase text-muted ms-2 mb-1" for="pageContactCaptcha">
                                    Security Verification <span class="text-danger">*</span>
                                </label>
                                <div class="d-flex align-items-center gap-2 flex-nowrap">
                                    <div class="captcha-img d-flex align-items-center justify-content-center border rounded-pill bg-white px-3 flex-shrink-0" style="height: 46px;">
                                        <img src="{{ captcha_src('flat') }}" alt="Security captcha image" class="rounded-2" style="height: 36px; width: auto;" />
                                    </div>
                                    <button type="button"
                                            class="btn btn-outline-secondary rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0 p-0"
                                            style="width: 46px; height: 46px;"
                                            onclick="refreshPageCaptcha()"
                                            title="Refresh Captcha"
                                            aria-label="Refresh Captcha">
                                        <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
                                    </button>
                                    <div class="contact-input-pill-wrap flex-grow-1" style="min-width: 0; height: 46px;">
                                        <i class="bi bi-shield-check contact-field-icon" aria-hidden="true"></i>
                                        <input id="pageContactCaptcha" type="text" name="captcha" required autocomplete="off" placeholder="Enter code" aria-label="Security verification code" />
                                    </div>
                                </div>
                            </div>

                            <div class="col-12 pt-3 d-flex justify-content-center">
                                <button type="submit" class="btn btn-primary btn-lg rounded-pill px-5 py-3 shadow-primary fw-bold xv-btn-fit d-inline-flex align-items-center gap-2">
                                    <i class="bi bi-send-fill" aria-hidden="true"></i>
                                    <span>Submit Inquiry</span>
                                </button>
                            </div>

                            <div class="col-12 text-center pt-1">
                                <span class="extra-small text-muted">
                                    <i class="bi bi-lock-fill text-success me-1" aria-hidden="true"></i>
                                    Protected by rate limiting and security verification &bull; Stored strictly for reply triage.
                                </span>
                            </div>
                        </div>
                    </form>
                </div>
            </div>

            <!-- Right: Direct Channels & FAQ -->
            <div class="col-lg-5">
                <div class="d-grid gap-4">
                    <!-- Direct Support Desk Card -->
                    <div class="glass-card contact-channel-card p-4">
                        <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
                            <span class="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-1 extra-small fw-bold">DIRECT CHANNEL</span>
                            <span class="extra-small text-success fw-bold d-inline-flex align-items-center gap-1">
                                <i class="bi bi-circle-fill" style="font-size: 7px;" aria-hidden="true"></i> Active
                            </span>
                        </div>
                        <h3 class="h5 fw-black text-dark mb-1">Engineering &amp; Editorial Desk</h3>
                        <p class="small text-secondary mb-3">Prefer direct email for procurement docs, security disclosures, or RFP attachments?</p>

                        <div class="p-2.5 px-3 rounded-pill border border-secondary border-opacity-20 d-flex align-items-center justify-content-between gap-2 mb-3">
                            <a href="mailto:{{ $supportEmail }}" class="small fw-bold text-primary text-decoration-none text-truncate">
                                <i class="bi bi-envelope-at me-1.5" aria-hidden="true"></i>{{ $supportEmail }}
                            </a>
                            <button type="button"
                                    id="copySupportEmailBtn"
                                    data-email="{{ $supportEmail }}"
                                    class="btn btn-sm btn-outline-secondary rounded-circle btn-icon-circle--sm flex-shrink-0"
                                    title="Copy support email"
                                    aria-label="Copy support email">
                                <i class="bi bi-clipboard" aria-hidden="true"></i>
                            </button>
                        </div>

                        <div class="row g-2 extra-small text-muted">
                            <div class="col-6">
                                <div class="p-2.5 rounded-3 border border-secondary border-opacity-15">
                                    <span class="d-block text-muted">Response SLA</span>
                                    <strong class="text-dark">&lt; 24 Hours</strong>
                                </div>
                            </div>
                            <div class="col-6">
                                <div class="p-2.5 rounded-3 border border-secondary border-opacity-15">
                                    <span class="d-block text-muted">Working Hours</span>
                                    <strong class="text-dark">Mon&ndash;Fri UTC</strong>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Quick Self-Serve Resource Cards -->
                    <div class="glass-card contact-channel-card p-4">
                        <div class="d-flex align-items-center gap-3 mb-2">
                            <div class="icon-shape bg-primary bg-opacity-10 text-primary rounded-3 p-2.5 flex-shrink-0">
                                <i class="bi bi-layers fs-5" aria-hidden="true"></i>
                            </div>
                            <div>
                                <h3 class="h6 fw-bold text-dark mb-0">Capabilities &amp; Learning Tracks</h3>
                                <span class="extra-small text-muted">Explore modules, tokens &amp; architecture guides</span>
                            </div>
                        </div>
                        <div class="d-flex flex-wrap gap-2 mt-3">
                            <a href="{{ route('frontend.features') }}" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold">
                                Features <i class="bi bi-arrow-right ms-1" aria-hidden="true"></i>
                            </a>
                            <a href="{{ route('frontend.learning_paths') }}" class="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-semibold">
                                Learning Paths
                            </a>
                            <a href="{{ route('frontend.blog.index') }}" class="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-semibold">
                                Journal
                            </a>
                        </div>
                    </div>

                    <div class="glass-card contact-channel-card p-4">
                        <div class="d-flex align-items-center gap-3 mb-2">
                            <div class="icon-shape bg-success bg-opacity-10 text-success rounded-3 p-2.5 flex-shrink-0">
                                <i class="bi bi-github fs-5" aria-hidden="true"></i>
                            </div>
                            <div>
                                <h3 class="h6 fw-bold text-dark mb-0">About &amp; Open Source</h3>
                                <span class="extra-small text-muted">Engineering leadership, galleries &amp; releases</span>
                            </div>
                        </div>
                        <div class="d-flex flex-wrap gap-2 mt-3">
                            <a href="{{ url('/about-us') }}" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold">About Us</a>
                            <a href="{{ route('frontend.galleries.index') }}" class="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-semibold">Galleries</a>
                            <a href="https://github.com/xivig/xivig.github.io" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-semibold">
                                GitHub <i class="bi bi-box-arrow-up-right ms-1" aria-hidden="true"></i>
                            </a>
                        </div>
                    </div>

                    <!-- Concierge FAQ -->
                    <div>
                        <span class="extra-small fw-bold text-uppercase tracking-wider text-muted d-block mb-2 ms-1">Common Questions</span>
                        <div class="accordion contact-faq-accordion" id="contactFaqAccordion">
                            <div class="accordion-item">
                                <h3 class="accordion-header">
                                    <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#contactFaqOne" aria-expanded="false" aria-controls="contactFaqOne">
                                        How quickly will your team reply?
                                    </button>
                                </h3>
                                <div id="contactFaqOne" class="accordion-collapse collapse" data-bs-parent="#contactFaqAccordion">
                                    <div class="accordion-body small text-secondary pt-2">
                                        Every message is logged into the CMS Contact Console immediately and triaged by an administrator within one business day.
                                    </div>
                                </div>
                            </div>
                            <div class="accordion-item">
                                <h3 class="accordion-header">
                                    <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#contactFaqTwo" aria-expanded="false" aria-controls="contactFaqTwo">
                                        Can you support custom Laravel integrations?
                                    </button>
                                </h3>
                                <div id="contactFaqTwo" class="accordion-collapse collapse" data-bs-parent="#contactFaqAccordion">
                                    <div class="accordion-body small text-secondary pt-2">
                                        Yes &mdash; select <strong>Laravel Scaffold Integration</strong> or <strong>Architecture &amp; Custom Components</strong> and include your target stack and timeline.
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</section>

<script>
    function refreshPageCaptcha() {
        const img = document.querySelector('#pageContactForm .captcha-img img') || document.querySelector('img[src*="captcha"]');
        if (img) {
            img.src = img.src.split('?')[0] + '?' + Math.random();
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        const topicPills = document.querySelectorAll('.js-contact-topic-pill');
        const topicSelect = document.getElementById('pageContactTopic');
        topicPills.forEach(pill => {
            pill.addEventListener('click', function () {
                const chosen = this.getAttribute('data-topic');
                topicPills.forEach(p => p.classList.toggle('is-selected', p === this));
                if (topicSelect && chosen) {
                    topicSelect.value = chosen;
                    topicSelect.dispatchEvent(new Event('change', { bubbles: true }));
                }
            });
        });

        if (topicSelect) {
            topicSelect.addEventListener('change', function () {
                topicPills.forEach(p => p.classList.toggle('is-selected', p.getAttribute('data-topic') === topicSelect.value));
            });
        }

        const msgBox = document.getElementById('pageContactMessage');
        const counter = document.getElementById('contactMsgCounter');
        const updateCounter = () => {
            if (!msgBox || !counter) return;
            const len = msgBox.value.trim().length;
            if (len === 0) {
                counter.textContent = 'Minimum 10 characters';
                counter.className = 'extra-small text-muted';
            } else if (len < 10) {
                counter.textContent = `${len}/10 chars (${10 - len} more needed)`;
                counter.className = 'extra-small text-warning fw-semibold';
            } else {
                counter.textContent = `${len} characters ready`;
                counter.className = 'extra-small text-success fw-semibold';
            }
        };
        if (msgBox) {
            msgBox.addEventListener('input', updateCounter);
            updateCounter();
        }

        const copyBtn = document.getElementById('copySupportEmailBtn');
        if (copyBtn) {
            copyBtn.addEventListener('click', async function () {
                const email = this.getAttribute('data-email') || '';
                if (!email) return;
                try {
                    await navigator.clipboard.writeText(email);
                } catch (e) {}
                const icon = this.querySelector('i');
                if (icon) {
                    icon.className = 'bi bi-check2 text-success';
                    setTimeout(() => { icon.className = 'bi bi-clipboard'; }, 1800);
                }
                if (typeof window.cmsToast === 'function') {
                    window.cmsToast('Support email copied to clipboard.', 'success', 2000);
                }
            });
        }
    });
</script>
