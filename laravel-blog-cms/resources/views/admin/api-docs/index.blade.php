@extends('layouts.admin')

@section('title', 'API Documentation & Quotas')

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item active" aria-current="page">API Docs (v1)</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">REST API v1 Reference &amp; Quotas</h1>
                    <span class="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1 extra-small fw-bold">OpenAPI 3.0.3</span>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2 flex-wrap">
                <a href="{{ route('api.v1.openapi') }}" target="_blank" class="btn btn-outline-primary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-filetype-json me-1"></i> OpenAPI JSON Spec
                </a>
                <a href="{{ route('admin.profile.index', ['tab' => 'tokens']) }}" class="btn btn-primary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-key me-1"></i> Manage API Tokens
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
<div class="row g-4 mb-4">
    <div class="col-md-4">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <span class="extra-small fw-bold text-uppercase text-muted">Base Prefix</span>
            <div class="h5 fw-black text-main font-monospace mt-1 mb-1">/api/v1</div>
            <span class="extra-small text-muted">Backward-compatible aliases kept at <code>/api/*</code></span>
        </div>
    </div>
    <div class="col-md-4">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <span class="extra-small fw-bold text-uppercase text-muted">Active Rate Quota</span>
            <div class="h5 fw-black text-primary mt-1 mb-1">{{ $apiRateLimit }} req / min</div>
            <span class="extra-small text-muted">Configurable in Global Settings (<code>X-RateLimit-Remaining</code>)</span>
        </div>
    </div>
    <div class="col-md-4">
        <div class="card card-box border-0 shadow-sm p-4 h-100">
            <span class="extra-small fw-bold text-uppercase text-muted">Authentication</span>
            <div class="h5 fw-black text-success mt-1 mb-1">Laravel Sanctum</div>
            <span class="extra-small text-muted">Bearer token required for write/profile endpoints</span>
        </div>
    </div>
</div>

<div class="card card-box border-0 shadow-sm overflow-hidden">
    <div class="card-header bg-transparent border-bottom p-4 d-flex justify-content-between align-items-center">
        <h5 class="fw-black text-main mb-0">Versioned Endpoints (/api/v1)</h5>
        <button type="button" id="testApiV1Btn" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold">
            <i class="bi bi-play-circle me-1"></i> Live Probe <code>GET /api/v1/posts</code>
        </button>
    </div>
    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0 small">
            <thead class="table-light text-muted">
                <tr>
                    <th class="ps-4">Method</th>
                    <th>Endpoint</th>
                    <th>Auth</th>
                    <th>Description</th>
                </tr>
            </thead>
            <tbody>
                <tr><td class="ps-4"><span class="badge bg-success-subtle text-success">GET</span></td><td class="font-monospace">/api/v1/posts</td><td>Public</td><td>Paginated published posts (supports <code>?locale=</code>)</td></tr>
                <tr><td class="ps-4"><span class="badge bg-success-subtle text-success">GET</span></td><td class="font-monospace">/api/v1/posts/{slug}</td><td>Public</td><td>Single published post payload</td></tr>
                <tr><td class="ps-4"><span class="badge bg-success-subtle text-success">GET</span></td><td class="font-monospace">/api/v1/search?q=...</td><td>Public</td><td>Full-text Scout search with optional category/locale filters</td></tr>
                <tr><td class="ps-4"><span class="badge bg-success-subtle text-success">GET</span></td><td class="font-monospace">/api/v1/categories</td><td>Public</td><td>Active content categories</td></tr>
                <tr><td class="ps-4"><span class="badge bg-success-subtle text-success">GET</span></td><td class="font-monospace">/api/v1/posts/{postId}/comments</td><td>Public</td><td>Approved threaded comments for a post</td></tr>
                <tr><td class="ps-4"><span class="badge bg-success-subtle text-success">GET</span></td><td class="font-monospace">/api/v1/openapi.json</td><td>Public</td><td>Machine-readable OpenAPI 3.0.3 schema</td></tr>
                <tr><td class="ps-4"><span class="badge bg-info-subtle text-info">GET</span></td><td class="font-monospace">/api/v1/user</td><td>Bearer Token</td><td>Authenticated user profile and roles</td></tr>
                <tr><td class="ps-4"><span class="badge bg-warning-subtle text-warning">POST</span></td><td class="font-monospace">/api/v1/media</td><td>Bearer Token</td><td>Upload media asset via API</td></tr>
            </tbody>
        </table>
    </div>
    <div id="apiProbeOutput" class="p-4 border-top d-none">
        <div class="extra-small fw-bold text-uppercase text-muted mb-2">Live Response Preview</div>
        <pre id="apiProbePre" class="p-3 rounded-3 bg-body-secondary small mb-0" style="max-height: 240px; overflow: auto;"></pre>
    </div>
</div>
@endsection

@section('scripts')
<script>
document.getElementById('testApiV1Btn')?.addEventListener('click', async function () {
    const out = document.getElementById('apiProbeOutput');
    const pre = document.getElementById('apiProbePre');
    const res = await fetch(@json(url('/api/v1/posts')), { headers: { 'Accept': 'application/json' } });
    const limit = res.headers.get('X-RateLimit-Limit') || 'N/A';
    const remaining = res.headers.get('X-RateLimit-Remaining') || 'N/A';
    const json = await res.json();
    out.classList.remove('d-none');
    pre.textContent = 'HTTP ' + res.status + ' | X-RateLimit-Limit: ' + limit + ' | Remaining: ' + remaining + "\n\n" + JSON.stringify(json, null, 2);
});
</script>
@endsection
