@extends('layouts.admin')

@section('title', 'Global Settings')

@section('styles')
<style>
    .settings-section-dot {
        font-size: 0.95rem;
        color: #94a3b8;
    }
    .maintenance-switch {
        width: 2.85rem !important;
        height: 1.55rem !important;
        cursor: pointer;
        border-color: rgba(148, 163, 184, 0.4);
        background-color: #e2e8f0;
        transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }
    [data-bs-theme="dark"] .maintenance-switch {
        background-color: rgba(255, 255, 255, 0.14);
        border-color: rgba(255, 255, 255, 0.2);
    }
    .maintenance-switch:checked {
        background-color: #ef4444;
        border-color: #ef4444;
    }
    .maintenance-switch:focus {
        box-shadow: 0 0 0 0.25rem rgba(239, 68, 68, 0.2);
    }
    .maintenance-warning-box {
        background-color: #fef3c7;
        border: 1px solid rgba(217, 119, 6, 0.2);
        color: #78350f;
    }
    [data-bs-theme="dark"] .maintenance-warning-box {
        background-color: rgba(245, 158, 11, 0.14);
        border-color: rgba(245, 158, 11, 0.28);
        color: #fde68a;
    }
    .maintenance-idle-box {
        background-color: rgba(148, 163, 184, 0.08);
        border: 1px dashed rgba(148, 163, 184, 0.28);
    }
    .integration-pill-input {
        background-color: #f1f5f9;
        border: 1px solid rgba(148, 163, 184, 0.25);
        padding: 0.65rem 1.1rem;
        font-size: 0.9rem;
        color: var(--text-main, #0f172a);
        transition: background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .integration-pill-input:focus {
        background-color: #ffffff;
        border-color: var(--xv-brand, #4059E8);
        box-shadow: 0 0 0 3px rgba(var(--xv-brand-rgb, 64, 89, 232), 0.14);
    }
    [data-bs-theme="dark"] .integration-pill-input {
        background-color: rgba(255, 255, 255, 0.06);
        border-color: rgba(255, 255, 255, 0.12);
        color: #f8fafc;
    }
    [data-bs-theme="dark"] .integration-pill-input:focus {
        background-color: rgba(15, 23, 42, 0.7);
    }
    .btn-sync-integrations {
        background: linear-gradient(135deg, var(--xv-brand, #4059E8) 0%, #3b52d6 100%);
        border: 0;
        color: #ffffff;
        box-shadow: 0 10px 22px -6px rgba(var(--xv-brand-rgb, 64, 89, 232), 0.45);
        transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
    }
    .btn-sync-integrations:hover {
        color: #ffffff;
        filter: brightness(1.05);
        transform: translateY(-1px);
        box-shadow: 0 14px 26px -6px rgba(var(--xv-brand-rgb, 64, 89, 232), 0.52);
    }
    .admin-logo-frame {
        width: 64px;
        height: 64px;
        background-color: #ffffff;
        overflow: hidden;
    }
    [data-bs-theme="dark"] .admin-logo-frame {
        background-color: rgba(15, 23, 42, 0.8);
    }
    .swatch-btn.is-selected {
        outline: 2px solid var(--xv-brand, #4059E8);
        outline-offset: 2px;
        transform: scale(1.08);
    }
    .xv-color-circle {
        width: 40px !important;
        height: 40px !important;
        min-height: 40px !important;
        padding: 3px !important;
        border-radius: 50% !important;
        cursor: pointer;
        overflow: hidden;
    }
    .xv-color-circle::-webkit-color-swatch-wrapper {
        padding: 0;
    }
    .xv-color-circle::-webkit-color-swatch {
        border: 0;
        border-radius: 50%;
    }
    .xv-color-circle::-moz-color-swatch {
        border: 0;
        border-radius: 50%;
    }
</style>
@endsection

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item active" aria-current="page">Settings</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">Global Settings &amp; Date/Time</h1>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2 flex-wrap">
                <a href="{{ route('admin.backups.index') }}" class="btn btn-outline-primary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-database-check me-1" aria-hidden="true"></i> Database Backups
                </a>
                <a href="{{ route('admin.system.index') }}" class="btn btn-outline-secondary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-cpu me-1" aria-hidden="true"></i> System Health
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
@if ($errors->any())
    <div class="alert alert-danger alert-dismissible fade show border-0 shadow-sm rounded-4 mb-4" role="alert">
        <div class="fw-bold mb-1"><i class="bi bi-exclamation-circle-fill me-2"></i>Please check your settings:</div>
        <ul class="mb-0 ps-3 small">
            @foreach ($errors->all() as $error)
                <li>{{ $error }}</li>
            @endforeach
        </ul>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
@endif

<form action="{{ route('admin.settings.save') }}" method="POST">
    @csrf
    <div class="row g-4">
        <div class="col-lg-6">
            <div class="card card-box border-0 p-4 shadow-sm h-100">
                <div class="d-flex align-items-center gap-2 mb-3">
                    <div class="rounded-3 p-2 bg-primary-subtle text-primary"><i class="bi bi-sliders"></i></div>
                    <div>
                        <h5 class="fw-black mb-0 text-main">General Configurations</h5>
                        <span class="extra-small text-muted">Site identity, publishing defaults, and access rules</span>
                    </div>
                </div>

                <div class="mb-3">
                    <label for="site_name" class="form-label extra-small fw-bold text-uppercase text-muted">Site Title</label>
                    <input type="text" class="form-control rounded-3" id="site_name" name="site_name" value="{{ old('site_name', $settings['site_name']) }}" required />
                </div>

                <div class="mb-3">
                    <label for="support_email" class="form-label extra-small fw-bold text-uppercase text-muted">Support Email</label>
                    <input type="email" class="form-control rounded-3" id="support_email" name="support_email" value="{{ old('support_email', $settings['support_email']) }}" required />
                </div>

                <div class="mb-3">
                    <label for="posts_per_page" class="form-label extra-small fw-bold text-uppercase text-muted">Posts per Page</label>
                    <input type="number" class="form-control rounded-3" id="posts_per_page" name="posts_per_page" value="{{ old('posts_per_page', $settings['posts_per_page']) }}" required min="1" max="100" />
                </div>

                <div class="mb-0">
                    <label for="allow_registrations" class="form-label extra-small fw-bold text-uppercase text-muted">Allow Public Registrations</label>
                    <select class="form-select rounded-3" id="allow_registrations" name="allow_registrations">
                        <option value="1" {{ old('allow_registrations', $settings['allow_registrations']) === '1' ? 'selected' : '' }}>Yes, anyone can register</option>
                        <option value="0" {{ old('allow_registrations', $settings['allow_registrations']) === '0' ? 'selected' : '' }}>No, restrict registrations</option>
                    </select>
                </div>
            </div>
        </div>

        <div class="col-lg-6" id="datetime-config">
            <div class="card card-box border-0 p-4 shadow-sm h-100">
                <div class="d-flex align-items-center gap-2 mb-3">
                    <div class="rounded-3 p-2 bg-info-subtle text-info"><i class="bi bi-clock-history"></i></div>
                    <div>
                        <h5 class="fw-black mb-0 text-main">Date &amp; Time Configuration</h5>
                        <span class="extra-small text-muted">Controls server timezone, backup timestamps, and admin clock format</span>
                    </div>
                </div>

                <div class="p-3 rounded-4 border mb-4" style="background: var(--bg-subtle, rgba(148,163,184,0.06));">
                    <div class="extra-small fw-bold text-uppercase text-muted mb-1">Active Server Time Preview</div>
                    <div class="h5 fw-black text-main mb-0" id="settingsDateTimePreview">
                        {{ now()->format($settings['date_format'] . ' • ' . $settings['time_format']) }}
                    </div>
                    <span class="extra-small text-primary fw-semibold">{{ $settings['timezone'] }}</span>
                </div>

                <div class="mb-3">
                    <label for="timezone" class="form-label extra-small fw-bold text-uppercase text-muted">Application Timezone</label>
                    <select class="form-select rounded-3" id="timezone" name="timezone" required>
                        @foreach($timezones as $tz)
                            <option value="{{ $tz }}" {{ old('timezone', $settings['timezone']) === $tz ? 'selected' : '' }}>{{ $tz }}</option>
                        @endforeach
                    </select>
                </div>

                <div class="mb-3">
                    <label for="date_format" class="form-label extra-small fw-bold text-uppercase text-muted">Date Format</label>
                    <select class="form-select rounded-3" id="date_format" name="date_format" required>
                        @foreach($dateFormats as $fmt => $label)
                            <option value="{{ $fmt }}" {{ old('date_format', $settings['date_format']) === $fmt ? 'selected' : '' }}>{{ $label }}</option>
                        @endforeach
                    </select>
                </div>

                <div class="mb-0">
                    <label for="time_format" class="form-label extra-small fw-bold text-uppercase text-muted">Time Format</label>
                    <select class="form-select rounded-3" id="time_format" name="time_format" required>
                        @foreach($timeFormats as $fmt => $label)
                            <option value="{{ $fmt }}" {{ old('time_format', $settings['time_format']) === $fmt ? 'selected' : '' }}>{{ $label }}</option>
                        @endforeach
                    </select>
                </div>
            </div>
        </div>

        <div class="col-12 d-flex justify-content-end">
            <button type="submit" class="btn btn-primary rounded-pill px-5 py-2 fw-bold shadow-sm">
                <i class="bi bi-check2-circle me-1" aria-hidden="true"></i> Save All Settings
            </button>
        </div>
    </div>
</form>

<!-- Site Maintenance & External Integrations -->
<div class="row g-4 mt-2">
    <!-- Site Maintenance -->
    <div class="col-12" id="site-maintenance">
        <div class="card card-box border-0 shadow-sm overflow-hidden">
            <div class="card-body p-4">
                <div class="d-flex align-items-center justify-content-between gap-3 pb-3 border-bottom border-secondary border-opacity-10">
                    <div class="d-flex align-items-start gap-2.5">
                        <i class="bi bi-dash-circle-fill settings-section-dot mt-1" aria-hidden="true"></i>
                        <div>
                            <h5 class="fw-black text-danger mb-0">Site Maintenance</h5>
                            <p class="text-muted extra-small mb-0">Control public access during architectural refinement.</p>
                        </div>
                    </div>
                    <div class="form-check form-switch m-0">
                        <input
                            class="form-check-input maintenance-switch"
                            type="checkbox"
                            role="switch"
                            id="siteMaintenanceToggle"
                            aria-label="Toggle Site Maintenance Mode"
                            {{ $maintenanceMode ? 'checked' : '' }}
                        >
                    </div>
                </div>

                <div class="pt-4">
                    <div
                        id="maintenanceWarningBanner"
                        class="maintenance-warning-box rounded-4 p-3 p-md-4 d-flex align-items-start gap-3 {{ $maintenanceMode ? '' : 'd-none' }}"
                        role="status"
                    >
                        <i class="bi bi-exclamation-triangle-fill fs-5 text-warning flex-shrink-0 mt-0.5" aria-hidden="true"></i>
                        <div>
                            <div class="fw-bold small mb-1">Warning: Public Redirection Active</div>
                            <p class="extra-small mb-0 opacity-90">
                                While active, the public landing page and blog will be inaccessible to standard users. Administrators still have bypass access.
                            </p>
                        </div>
                    </div>

                    <div
                        id="maintenanceIdleBanner"
                        class="maintenance-idle-box rounded-4 p-3 d-flex align-items-center justify-content-between gap-3 {{ $maintenanceMode ? 'd-none' : '' }}"
                    >
                        <div class="d-flex align-items-center gap-2.5">
                            <span class="pulse-beacon-emerald" aria-hidden="true"></span>
                            <span class="small text-muted">
                                <strong class="text-main">Public Access Active:</strong> Visitors can browse the landing page and blog normally. Toggle the switch above to restrict public access.
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- External Integrations -->
    <div class="col-12" id="external-integrations">
        <div class="card card-box border-0 shadow-sm overflow-hidden">
            <div class="card-body p-4">
                <div class="d-flex align-items-center gap-2.5 pb-3 border-bottom border-secondary border-opacity-10 mb-4">
                    <i class="bi bi-dash-circle-fill settings-section-dot" aria-hidden="true"></i>
                    <h5 class="fw-black text-main mb-0">External Integrations</h5>
                </div>

                <form action="{{ route('admin.settings.integrations') }}" method="POST" id="externalIntegrationsForm">
                    @csrf
                    <div class="row g-3 mb-4">
                        <div class="col-md-6">
                            <label for="google_analytics_id" class="form-label extra-small fw-bold text-uppercase text-muted ms-2">
                                Google Analytics G-ID
                            </label>
                            <input
                                type="text"
                                class="form-control rounded-pill integration-pill-input"
                                id="google_analytics_id"
                                name="google_analytics_id"
                                value="{{ old('google_analytics_id', $integrations['google_analytics_id']) }}"
                                placeholder="G-XXXXXXXXXX"
                                autocomplete="off"
                            >
                        </div>

                        <div class="col-md-6">
                            <div class="d-flex align-items-center justify-content-between mx-2 mb-1">
                                <label for="openai_api_key" class="form-label extra-small fw-bold text-uppercase text-muted mb-0">
                                    OpenAI API Key (AI Content)
                                </label>
                                @if($integrations['has_openai_key'])
                                    <span class="badge bg-success-subtle text-success rounded-pill extra-small">Configured</span>
                                @endif
                            </div>
                            <input
                                type="password"
                                class="form-control rounded-pill integration-pill-input"
                                id="openai_api_key"
                                name="openai_api_key"
                                value="{{ old('openai_api_key', $integrations['has_openai_key'] ? $integrations['secret_mask'] : '') }}"
                                placeholder="sk-..."
                                autocomplete="new-password"
                            >
                        </div>

                        <div class="col-md-6">
                            <div class="d-flex align-items-center justify-content-between mx-2 mb-1">
                                <label for="mailchimp_api_key" class="form-label extra-small fw-bold text-uppercase text-muted mb-0">
                                    Mailchimp API Key
                                </label>
                                @if($integrations['has_mailchimp_key'])
                                    <span class="badge bg-success-subtle text-success rounded-pill extra-small">Configured</span>
                                @endif
                            </div>
                            <input
                                type="password"
                                class="form-control rounded-pill integration-pill-input"
                                id="mailchimp_api_key"
                                name="mailchimp_api_key"
                                value="{{ old('mailchimp_api_key', $integrations['has_mailchimp_key'] ? $integrations['secret_mask'] : '') }}"
                                placeholder="••••••••••••••••••••••••"
                                autocomplete="new-password"
                            >
                        </div>

                        <div class="col-md-6">
                            <label for="mailchimp_list_id" class="form-label extra-small fw-bold text-uppercase text-muted ms-2">
                                Mailchimp List ID
                            </label>
                            <input
                                type="text"
                                class="form-control rounded-pill integration-pill-input"
                                id="mailchimp_list_id"
                                name="mailchimp_list_id"
                                value="{{ old('mailchimp_list_id', $integrations['mailchimp_list_id']) }}"
                                placeholder="XXXXXXXXXX"
                                autocomplete="off"
                            >
                        </div>
                    </div>

                    <div class="d-flex justify-content-center">
                        <button type="submit" class="btn btn-sync-integrations rounded-pill px-5 py-2.5 fw-bold">
                            Sync Integrations
                        </button>
                    </div>
                </form>
            </div>
        </div>
    </div>
</div>

<!-- Brand Identity, Shell Behavior & Extensions Runtime -->
<div class="row g-4 mt-2 pb-4">
    <!-- Left Column: Shell Behavior & Extensions Runtime -->
    <div class="col-xl-7">
        <!-- Shell Behavior & Permission Subsystem -->
        <section class="card card-box border-0 shadow-sm p-0 overflow-hidden mb-4" aria-label="Shell Behavior and Permission Subsystem" id="shell-behavior">
            <div class="p-4 border-bottom border-secondary border-opacity-10 d-flex justify-content-between align-items-center gap-2">
                <div>
                    <h5 class="fw-black text-main mb-0">Shell Behavior &amp; Permission Subsystem</h5>
                    <p class="text-muted extra-small mb-0">Simulate demo roles, restricted route policy, and unsaved-changes warnings</p>
                </div>
                <span class="badge bg-info-subtle text-info rounded-pill px-2.5 py-1 extra-small fw-bold">RBAC DEMO</span>
            </div>
            <div class="card-body p-4">
                <div class="row g-3">
                    <div class="col-md-6">
                        <label class="form-label extra-small fw-bold text-uppercase text-muted" for="shellDemoRoleSelect">Active Demo Role</label>
                        <select class="form-select rounded-pill integration-pill-input" id="shellDemoRoleSelect">
                            <option value="admin" {{ ($shellPrefs['demo_role'] ?? 'admin') === 'admin' ? 'selected' : '' }}>Admin (Full Workspace Access)</option>
                            <option value="editor" {{ ($shellPrefs['demo_role'] ?? 'admin') === 'editor' ? 'selected' : '' }}>Editor (Content &amp; Ops Only)</option>
                            <option value="viewer" {{ ($shellPrefs['demo_role'] ?? 'admin') === 'viewer' ? 'selected' : '' }}>Viewer (Read-Only Dashboard)</option>
                            <option value="guest" {{ ($shellPrefs['demo_role'] ?? 'admin') === 'guest' ? 'selected' : '' }}>Guest (Restricted Preview)</option>
                        </select>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label extra-small fw-bold text-uppercase text-muted" for="shellPermissionPolicySelect">Restricted Route Handling</label>
                        <select class="form-select rounded-pill integration-pill-input" id="shellPermissionPolicySelect">
                            <option value="hide" {{ ($shellPrefs['permission_policy'] ?? 'hide') === 'hide' ? 'selected' : '' }}>Hide Unauthorized Items</option>
                            <option value="lock" {{ ($shellPrefs['permission_policy'] ?? 'hide') === 'lock' ? 'selected' : '' }}>Show Items with Lock Badge</option>
                        </select>
                    </div>
                </div>
                <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 pt-3 mt-3 border-top border-secondary border-opacity-10">
                    <div class="form-check form-switch mb-0">
                        <input class="form-check-input" type="checkbox" id="toggleUnsavedGuard" {{ ($shellPrefs['unsaved_guard'] ?? true) ? 'checked' : '' }}>
                        <label class="form-check-label small fw-semibold text-main" for="toggleUnsavedGuard">Warn on Unsaved Form Navigation</label>
                    </div>
                    <div class="d-flex gap-2 flex-wrap">
                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3 extra-small fw-semibold" id="clearNavHistoryBtn">
                            <i class="bi bi-clock-history me-1" aria-hidden="true"></i> Clear Recents
                        </button>
                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3 extra-small fw-semibold" id="clearGroupStatesBtn">
                            <i class="bi bi-arrows-collapse me-1" aria-hidden="true"></i> Reset Open Groups
                        </button>
                    </div>
                </div>
            </div>
        </section>

        <!-- Extensions & Localization Runtime -->
        <section class="card card-box border-0 shadow-sm p-0 overflow-hidden" aria-label="Extension Architecture and Localization" id="extensions-localization">
            <div class="p-4 border-bottom border-secondary border-opacity-10 d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <h5 class="fw-black text-main mb-0">Extensions &amp; Localization Runtime</h5>
                    <p class="text-muted extra-small mb-0">Enable optional workspace plugins and test multi-language + RTL switching</p>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <select class="form-select form-select-sm rounded-pill" id="admin-locale-select" aria-label="Workspace interface locale" style="width: 175px;">
                        <option value="en" {{ ($shellPrefs['locale'] ?? 'en') === 'en' ? 'selected' : '' }}>English (EN)</option>
                        <option value="es" {{ ($shellPrefs['locale'] ?? 'en') === 'es' ? 'selected' : '' }}>Espa&ntilde;ol (ES)</option>
                        <option value="fr" {{ ($shellPrefs['locale'] ?? 'en') === 'fr' ? 'selected' : '' }}>Fran&ccedil;ais (FR)</option>
                        <option value="ar" {{ ($shellPrefs['locale'] ?? 'en') === 'ar' ? 'selected' : '' }}>&#1575;&#1604;&#1593;&#1585;&#1576;&#1610;&#1577; (AR &bull; RTL)</option>
                    </select>
                    <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 extra-small fw-semibold" id="runExtensionHooksBtn">Verify Hooks</button>
                </div>
            </div>
            <div class="card-body px-4 py-2">
                <div id="adminExtensionsList"></div>
                <div class="py-2 extra-small text-muted font-monospace" id="extensionHookStatus">Ready — click Verify Hooks to run active extension diagnostics.</div>
            </div>
        </section>
    </div>

    <!-- Right Column: Brand Identity & Accent -->
    <div class="col-xl-5">
        <section class="card card-box border-0 shadow-sm p-0 overflow-hidden" aria-label="Brand Identity and Accent" id="brand-identity">
            <div class="p-4 border-bottom border-secondary border-opacity-10 d-flex justify-content-between align-items-center gap-2">
                <div>
                    <h5 class="fw-black text-main mb-0">Brand Identity &amp; Accent</h5>
                    <p class="text-muted extra-small mb-0">Customize sidebar brand mark, title, and highlight hue</p>
                </div>
                <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 extra-small fw-semibold" data-bs-toggle="offcanvas" data-bs-target="#rightSidebar" aria-controls="rightSidebar">
                    <i class="bi bi-sliders2 me-1" aria-hidden="true"></i> Studio
                </button>
            </div>
            <div class="card-body p-4">
                <form action="{{ route('admin.settings.branding') }}" method="POST" enctype="multipart/form-data" id="branding-form" data-unsaved-guard="true">
                    @csrf
                    <div class="p-3 rounded-4 border bg-body-tertiary mb-4 d-flex align-items-center gap-3">
                        <div class="position-relative flex-shrink-0">
                            <div class="admin-logo-frame rounded-circle border d-flex align-items-center justify-content-center">
                                <img decoding="async"
                                     src="{{ !empty($branding['brand_logo']) ? $branding['brand_logo'] : asset('assets/logo.png') }}"
                                     id="preview-logo"
                                     class="object-fit-contain"
                                     style="width: 48px; height: 48px;"
                                     alt="Logo Preview">
                            </div>
                            <label for="logo-upload"
                                   class="btn btn-sm btn-primary rounded-circle position-absolute bottom-0 end-0 shadow d-inline-flex align-items-center justify-content-center"
                                   style="width: 30px; height: 30px; padding: 0; cursor: pointer;"
                                   title="Upload Logo"
                                   aria-label="Upload platform logo">
                                <i class="bi bi-camera text-white extra-small" aria-hidden="true"></i>
                            </label>
                            <input type="file" id="logo-upload" name="brand_logo" class="d-none" accept="image/png,image/jpeg,image/webp">
                        </div>
                        <div class="min-width-0 flex-grow-1">
                            <span class="extra-small fw-bold text-uppercase text-muted d-block">Platform Logo</span>
                            <span class="small fw-semibold text-main d-block">PNG, JPG or WebP up to 2 MB</span>
                            <div class="d-flex flex-wrap align-items-center gap-2 mt-1">
                                <span class="extra-small text-muted">Click camera icon to upload &amp; crop</span>
                                <button type="button" class="btn btn-xs btn-outline-secondary rounded-pill px-2 py-0.5 extra-small" id="crop-existing-logo-btn">
                                    <i class="bi bi-crop me-1" aria-hidden="true"></i>Crop Mark
                                </button>
                            </div>
                        </div>
                    </div>

                    <div class="mb-3">
                        <label class="form-label extra-small fw-bold text-uppercase text-muted" for="sidebar-title-input">Brand Name</label>
                        <input type="text"
                               class="form-control rounded-pill integration-pill-input"
                               id="sidebar-title-input"
                               name="brand_name"
                               value="{{ old('brand_name', $branding['brand_name'] ?? 'XIVIG ELITE OS') }}"
                               maxlength="60"
                               required
                               placeholder="Enter brand name">
                    </div>

                    <div class="mb-4">
                        <label class="form-label extra-small fw-bold text-uppercase text-muted" for="accent-color-hex">Accent Theme Color</label>
                        <div class="d-flex align-items-center gap-2 mb-3">
                            <input type="color"
                                   class="form-control form-control-color border rounded-circle flex-shrink-0 xv-color-circle"
                                   id="accent-color"
                                   value="{{ old('accent_color', $branding['accent_color'] ?? '#4059E8') }}"
                                   title="Choose color">
                            <input type="text"
                                   class="form-control font-monospace small rounded-pill integration-pill-input"
                                   id="accent-color-hex"
                                   name="accent_color"
                                   value="{{ old('accent_color', $branding['accent_color'] ?? '#4059E8') }}"
                                   readonly
                                   aria-label="Selected accent hex value">
                        </div>
                        @php
                            $presets = [
                                ['#4059E8', 'Atelier Sapphire'],
                                ['#10B981', 'Cyber Emerald'],
                                ['#8B5CF6', 'Violet Neon'],
                                ['#F43F5E', 'Rose Amber'],
                                ['#06B6D4', 'Electric Cyan'],
                                ['#F59E0B', 'Sunset Gold'],
                            ];
                            $activeAccentUpper = strtoupper($branding['accent_color'] ?? '#4059E8');
                        @endphp
                        <div class="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                            <span class="extra-small text-muted fw-semibold">Quick Presets:</span>
                            <div class="d-flex gap-2">
                                @foreach($presets as [$hex, $label])
                                    <button type="button"
                                            class="swatch-btn btn p-0 rounded-circle border {{ $activeAccentUpper === $hex ? 'is-selected' : '' }}"
                                            data-color="{{ $hex }}"
                                            style="width: 26px; height: 26px; min-height: 26px; background: {{ $hex }};"
                                            title="{{ $label }}"
                                            aria-label="{{ $label }} swatch"></button>
                                @endforeach
                            </div>
                        </div>
                    </div>

                    <button type="submit" id="applyBrandSettingsBtn" class="btn btn-sync-integrations w-100 rounded-pill py-2.5 fw-bold">
                        <i class="bi bi-check2-circle me-1" aria-hidden="true"></i> Apply Brand Settings
                    </button>
                </form>
            </div>
        </section>

        {{-- Configuration Change History & Revert --}}
        <section class="card card-box border-0 shadow-sm p-0 overflow-hidden mt-4" aria-label="Configuration Change History">
            <div class="p-4 border-bottom border-secondary border-opacity-10 d-flex justify-content-between align-items-center gap-2">
                <div>
                    <h5 class="fw-black text-main mb-0">Settings Change History</h5>
                    <p class="text-muted extra-small mb-0">Track configuration updates and revert non-secret keys in one click.</p>
                </div>
                <a href="{{ route('admin.api.docs') }}" class="btn btn-sm btn-outline-primary rounded-pill px-3 extra-small fw-semibold">
                    <i class="bi bi-braces me-1"></i> API v1 Docs
                </a>
            </div>
            <div class="card-body p-3">
                @forelse($settingHistories ?? collect() as $hist)
                    <div class="p-2.5 rounded-3 border border-secondary border-opacity-15 mb-2 d-flex justify-content-between align-items-center gap-2">
                        <div class="min-width-0">
                            <div class="fw-bold small font-monospace text-main text-truncate">{{ $hist->setting_key }}</div>
                            <div class="extra-small text-muted text-truncate">
                                {{ Str::limit((string) ($hist->old_value ?? 'null'), 28) }} &rarr; {{ Str::limit((string) ($hist->new_value ?? 'null'), 28) }}
                            </div>
                            <div class="extra-small text-muted">
                                {{ $hist->changer?->name ?? 'System' }} &bull; {{ $hist->created_at?->diffForHumans() }}
                            </div>
                        </div>
                        @if(!$hist->is_sensitive)
                            <form action="{{ route('admin.settings.history.revert', $hist->id) }}" method="POST" data-confirm="Revert {{ $hist->setting_key }} to previous value?">
                                @csrf
                                <button type="submit" class="btn btn-sm btn-outline-warning rounded-pill px-2.5 extra-small fw-semibold">Revert</button>
                            </form>
                        @endif
                    </div>
                @empty
                    <p class="extra-small text-muted mb-0 p-2">Settings modifications will be recorded here automatically.</p>
                @endforelse
            </div>
        </section>
    </div>
</div>
@endsection

@section('scripts')
<script>
    (function () {
        var toggleEl = document.getElementById('siteMaintenanceToggle');
        if (!toggleEl) return;

        var maintenanceUrl = @json(route('admin.settings.maintenance'));
        var csrfToken = @json(csrf_token());
        var warningBanner = document.getElementById('maintenanceWarningBanner');
        var idleBanner = document.getElementById('maintenanceIdleBanner');

        function applyBannerState(enabled) {
            if (warningBanner) warningBanner.classList.toggle('d-none', !enabled);
            if (idleBanner) idleBanner.classList.toggle('d-none', enabled);
        }

        toggleEl.addEventListener('change', async function () {
            var nextState = Boolean(toggleEl.checked);
            var previousState = !nextState;

            toggleEl.disabled = true;
            applyBannerState(nextState);

            try {
                var response = await fetch(maintenanceUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify({ enabled: nextState })
                });

                var payload = await response.json().catch(function () { return {}; });
                if (!response.ok) {
                    throw new Error(payload.message || 'Unable to update Site Maintenance mode.');
                }

                var confirmedState = Boolean(payload.enabled);
                toggleEl.checked = confirmedState;
                applyBannerState(confirmedState);

                if (typeof window.cmsToast === 'function' && payload.message) {
                    window.cmsToast(payload.message, confirmedState ? 'warning' : 'success', 2800);
                }
            } catch (err) {
                toggleEl.checked = previousState;
                applyBannerState(previousState);

                if (typeof window.cmsToast === 'function') {
                    window.cmsToast(err && err.message ? err.message : 'Failed to toggle Site Maintenance mode.', 'error', 3600);
                }
            } finally {
                toggleEl.disabled = false;
            }
        });
    })();

    (function () {
        var csrfToken = @json(csrf_token());
        var brandingUrl = @json(route('admin.settings.branding'));
        var shellUrl = @json(route('admin.settings.shell'));
        var savedExtStates = @json($shellPrefs['extensions'] ?? []);

        // 1. Brand Identity & Accent interactive controls
        var logoInput = document.getElementById('logo-upload');
        var previewLogo = document.getElementById('preview-logo');
        var titleInput = document.getElementById('sidebar-title-input');
        var colorPicker = document.getElementById('accent-color');
        var colorHex = document.getElementById('accent-color-hex');
        var brandingForm = document.getElementById('branding-form');
        var applyBrandBtn = document.getElementById('applyBrandSettingsBtn');

        function setAccentSelection(hex) {
            var upper = String(hex || '#4059E8').toUpperCase();
            if (colorPicker) colorPicker.value = upper;
            if (colorHex) colorHex.value = upper;
            document.querySelectorAll('.swatch-btn').forEach(function (btn) {
                btn.classList.toggle('is-selected', String(btn.getAttribute('data-color') || '').toUpperCase() === upper);
            });
            if (typeof window.applyCmsBranding === 'function') {
                window.applyCmsBranding({ accent_color: upper });
            }
        }

        function applyLogoPreview(dataUrl) {
            if (!previewLogo || !dataUrl) return;
            previewLogo.src = dataUrl;
            if (typeof window.applyCmsBranding === 'function') {
                window.applyCmsBranding({ brand_logo_url: dataUrl });
            }
        }

        function openLogoCropper(source, fileName) {
            if (!window.XivigImageCropper) return;
            window.XivigImageCropper.open({
                source: source,
                fileName: fileName || 'brand-logo.png',
                title: 'Crop Platform Logo',
                subtitle: 'Square 1:1 mark with transparency support for sidebar & header.',
                aspectRatio: 1,
                format: 'image/png',
                maxDimension: 512,
                allowSkip: source instanceof File,
                confirmLabel: 'Apply Cropped Logo',
                onSkip: function (origFile) {
                    var reader = new FileReader();
                    reader.onload = function (ev) {
                        if (ev.target && ev.target.result) applyLogoPreview(ev.target.result);
                    };
                    reader.readAsDataURL(origFile);
                },
                onConfirm: function (croppedFile, meta) {
                    if (croppedFile.size > 2 * 1024 * 1024) {
                        throw new Error('Cropped logo exceeds 2 MB limit.');
                    }
                    window.XivigImageCropper.setInputFile(logoInput, croppedFile);
                    if (meta && meta.dataUrl) {
                        applyLogoPreview(meta.dataUrl);
                    }
                },
            });
        }

        if (logoInput && previewLogo) {
            logoInput.addEventListener('change', function () {
                var file = logoInput.files && logoInput.files[0];
                if (!file) return;
                if (file.size > 2 * 1024 * 1024) {
                    if (typeof window.cmsToast === 'function') {
                        window.cmsToast('Logo image must be 2 MB or smaller.', 'error', 3000);
                    }
                    logoInput.value = '';
                    return;
                }
                if (window.XivigImageCropper && window.XivigImageCropper.isRasterFile(file)) {
                    openLogoCropper(file, file.name);
                } else {
                    var reader = new FileReader();
                    reader.onload = function (ev) {
                        if (ev.target && ev.target.result) applyLogoPreview(ev.target.result);
                    };
                    reader.readAsDataURL(file);
                }
            });
        }

        var cropExistingLogoBtn = document.getElementById('crop-existing-logo-btn');
        if (cropExistingLogoBtn && previewLogo) {
            cropExistingLogoBtn.addEventListener('click', function () {
                var currentSrc = previewLogo.getAttribute('src');
                if (currentSrc) openLogoCropper(currentSrc, 'brand-logo.png');
            });
        }

        if (titleInput) {
            titleInput.addEventListener('input', function () {
                if (typeof window.applyCmsBranding === 'function') {
                    window.applyCmsBranding({ brand_name: titleInput.value.trim() || 'XIVIG ELITE OS' });
                }
            });
        }

        if (colorPicker) {
            colorPicker.addEventListener('input', function () {
                setAccentSelection(colorPicker.value);
            });
        }

        document.querySelectorAll('.swatch-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var picked = btn.getAttribute('data-color');
                if (picked) setAccentSelection(picked);
            });
        });

        if (brandingForm) {
            brandingForm.addEventListener('submit', async function (e) {
                e.preventDefault();
                var fd = new FormData(brandingForm);
                var originalHtml = applyBrandBtn ? applyBrandBtn.innerHTML : '';
                if (applyBrandBtn) {
                    applyBrandBtn.disabled = true;
                    applyBrandBtn.textContent = 'Applying...';
                }

                try {
                    var res = await fetch(brandingUrl, {
                        method: 'POST',
                        headers: {
                            'Accept': 'application/json',
                            'X-CSRF-TOKEN': csrfToken,
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: fd
                    });
                    var data = await res.json().catch(function () { return {}; });
                    if (!res.ok) {
                        throw new Error(data.message || 'Failed to apply brand settings.');
                    }
                    if (data.branding && typeof window.applyCmsBranding === 'function') {
                        window.applyCmsBranding(data.branding);
                        if (previewLogo && data.branding.brand_logo_url) {
                            previewLogo.src = data.branding.brand_logo_url;
                        }
                    }
                    if (typeof window.cmsToast === 'function') {
                        window.cmsToast(data.message || 'Brand settings saved.', 'success', 2600);
                    }
                } catch (err) {
                    if (typeof window.cmsToast === 'function') {
                        window.cmsToast(err.message || 'Error saving brand settings.', 'error', 3400);
                    }
                } finally {
                    if (applyBrandBtn) {
                        applyBrandBtn.disabled = false;
                        applyBrandBtn.innerHTML = originalHtml;
                    }
                }
            });
        }

        // 2. Shell Behavior & Permission Subsystem + Extensions Persistence
        async function postShellUpdate(payload) {
            try {
                var res = await fetch(shellUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify(payload)
                });
                var data = await res.json().catch(function () { return {}; });
                if (!res.ok) throw new Error(data.message || 'Shell update failed.');
                if (typeof window.cmsToast === 'function' && data.message) {
                    window.cmsToast(data.message, 'success', 2000);
                }
                return data;
            } catch (err) {
                if (typeof window.cmsToast === 'function') {
                    window.cmsToast(err.message || 'Unable to save shell setting.', 'error', 3000);
                }
            }
        }

        var roleSelect = document.getElementById('shellDemoRoleSelect');
        var policySelect = document.getElementById('shellPermissionPolicySelect');
        var unsavedSwitch = document.getElementById('toggleUnsavedGuard');
        var localeSelect = document.getElementById('admin-locale-select');
        var clearRecentsBtn = document.getElementById('clearNavHistoryBtn');
        var clearGroupsBtn = document.getElementById('clearGroupStatesBtn');
        var extContainer = document.getElementById('adminExtensionsList');

        function syncRoleAndPolicy() {
            var r = roleSelect ? roleSelect.value : 'admin';
            var p = policySelect ? policySelect.value : 'hide';
            if (typeof window.applyCmsShellPermissions === 'function') {
                window.applyCmsShellPermissions(r, p);
            }
            postShellUpdate({ shell_demo_role: r, shell_permission_policy: p });
        }

        roleSelect?.addEventListener('change', syncRoleAndPolicy);
        policySelect?.addEventListener('change', syncRoleAndPolicy);

        unsavedSwitch?.addEventListener('change', function () {
            var enabled = Boolean(unsavedSwitch.checked);
            if (typeof window.setupUnsavedChangesGuard === 'function') {
                window.setupUnsavedChangesGuard(enabled);
            }
            postShellUpdate({ unsaved_guard_enabled: enabled });
        });

        localeSelect?.addEventListener('change', function () {
            var code = localeSelect.value;
            if (typeof window.setCmsLocaleAndDirection === 'function') {
                window.setCmsLocaleAndDirection(code);
            }
            postShellUpdate({ app_locale: code });
        });

        clearRecentsBtn?.addEventListener('click', function () {
            try {
                localStorage.removeItem('xivig-nav-history');
                localStorage.removeItem('xivig-recent-pages');
                var quickLinks = document.getElementById('sidebar-quick-links');
                if (quickLinks) {
                    quickLinks.innerHTML = '';
                    quickLinks.classList.add('d-none');
                }
            } catch (e) {}
            postShellUpdate({ action: 'clear_recents' });
        });

        clearGroupsBtn?.addEventListener('click', function () {
            try {
                localStorage.removeItem('xivig-sidebar-groups');
                localStorage.removeItem('xivig-open-groups');
                document.querySelectorAll('#accordion-menu .sidebar__item--has-dropdown').forEach(function (li) {
                    if (!li.hasAttribute('data-laravel-active')) {
                        li.classList.remove('show');
                        var a = li.querySelector(':scope > .sidebar__link');
                        if (a) a.setAttribute('aria-expanded', 'false');
                    }
                });
            } catch (e) {}
            postShellUpdate({ action: 'reset_groups' });
        });

        if (extContainer) {
            extContainer.addEventListener('change', function (e) {
                var toggle = e.target.closest('.js-xivig-ext-toggle');
                if (!toggle) return;
                var stateMap = {};
                extContainer.querySelectorAll('.js-xivig-ext-toggle').forEach(function (el) {
                    var extId = el.getAttribute('data-ext-id');
                    if (extId) stateMap[extId] = Boolean(el.checked);
                });
                if (localeSelect && typeof window.setCmsLocaleAndDirection === 'function') {
                    window.setCmsLocaleAndDirection(localeSelect.value);
                }
                postShellUpdate({ extension_states: stateMap });
            });

            // Sync saved DB extension states once main.js renders #adminExtensionsList
            if (savedExtStates && typeof savedExtStates === 'object' && Object.keys(savedExtStates).length > 0) {
                setTimeout(function () {
                    Object.keys(savedExtStates).forEach(function (extId) {
                        var isEnabled = Boolean(savedExtStates[extId]);
                        if (window.XivigExtensions && typeof window.XivigExtensions.setEnabled === 'function') {
                            window.XivigExtensions.setEnabled(extId, isEnabled);
                        }
                        var toggleEl = document.getElementById('ext-toggle-' + extId);
                        if (toggleEl) toggleEl.checked = isEnabled;
                    });
                    if (localeSelect && typeof window.setCmsLocaleAndDirection === 'function') {
                        window.setCmsLocaleAndDirection(localeSelect.value);
                    }
                }, 250);
            }
        }
    })();
</script>
@endsection
