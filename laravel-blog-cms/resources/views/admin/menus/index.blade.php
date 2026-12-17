@extends('layouts.admin')

@section('title', 'Menus, Pages & Footer')

@section('styles')
<style>
    .nav-studio-card {
        border-radius: var(--xv-radius-lg, 1rem);
    }
    .nav-studio-btn-dark {
        background-color: #0f172a;
        border-color: #0f172a;
        color: #ffffff;
        transition: transform 0.15s ease, opacity 0.15s ease;
    }
    .nav-studio-btn-dark:hover {
        background-color: #1e293b;
        border-color: #1e293b;
        color: #ffffff;
        transform: translateY(-1px);
    }
    [data-bs-theme="dark"] .nav-studio-btn-dark {
        background-color: rgba(255, 255, 255, 0.14);
        border-color: rgba(255, 255, 255, 0.22);
        color: #f8fafc;
    }
    .nav-item-row {
        border: 1px solid rgba(148, 163, 184, 0.24);
        border-radius: 0.85rem;
        background-color: var(--card-bg, #ffffff);
        padding: 0.78rem 1rem;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .nav-item-row:hover {
        border-color: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.35);
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);
    }
    .nav-drag-handle {
        cursor: grab;
        color: #94a3b8;
    }
    .nav-drag-handle:active {
        cursor: grabbing;
    }
    .nav-circle-btn {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 1px solid rgba(148, 163, 184, 0.32);
        background: transparent;
        color: #64748b;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.8rem;
        transition: all 0.15s ease;
    }
    .nav-circle-btn:hover {
        color: var(--xv-brand, #4059E8);
        border-color: var(--xv-brand, #4059E8);
        background: rgba(var(--xv-brand-rgb, 64, 89, 232), 0.08);
    }
    .nav-circle-btn--danger:hover {
        color: #dc2626;
        border-color: rgba(220, 38, 38, 0.45);
        background: rgba(220, 38, 38, 0.08);
    }
    .nav-child-list {
        margin-left: 1.75rem;
        margin-top: 0.5rem;
        padding-left: 0.85rem;
        border-left: 2px solid rgba(148, 163, 184, 0.22);
    }
    .footer-pill-input {
        background-color: #f1f5f9;
        border: 1px solid rgba(148, 163, 184, 0.24);
        padding: 0.58rem 1rem;
        font-size: 0.86rem;
        color: var(--text-main, #0f172a);
    }
    .footer-pill-input:focus {
        background-color: #ffffff;
        border-color: var(--xv-brand, #4059E8);
        box-shadow: 0 0 0 3px rgba(var(--xv-brand-rgb, 64, 89, 232), 0.14);
    }
    [data-bs-theme="dark"] .footer-pill-input {
        background-color: rgba(255, 255, 255, 0.06);
        border-color: rgba(255, 255, 255, 0.12);
        color: #f8fafc;
    }
    .page-layout-pill {
        background-color: #0f172a;
        color: #ffffff;
        font-size: 0.66rem;
        letter-spacing: 0.05em;
    }
    [data-bs-theme="dark"] .page-layout-pill {
        background-color: rgba(255, 255, 255, 0.16);
        color: #f8fafc;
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
                        <li class="breadcrumb-item active" aria-current="page">Menus &amp; Navigation</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0">Navigation, Pages &amp; Footer</h1>
                    <span class="badge bg-success-subtle text-success rounded-pill px-2.5 py-1 extra-small fw-bold" id="menuSyncBadge">
                        Live Sync
                    </span>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2 flex-wrap">
                <a href="{{ url('/') }}" target="_blank" class="btn btn-outline-secondary rounded-pill px-3 py-2 fw-bold extra-small">
                    <i class="bi bi-eye me-1" aria-hidden="true"></i> View Public Site
                </a>
                <a href="{{ route('admin.pages.create') }}" class="btn btn-primary shadow-sm rounded-pill px-4 py-2 fw-bold extra-small">
                    <i class="bi bi-file-earmark-plus me-1" aria-hidden="true"></i> Create Page
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
@if ($errors->any())
    <div class="alert alert-danger alert-dismissible fade show border-0 shadow-sm rounded-4 mb-4" role="alert">
        <div class="fw-bold mb-1"><i class="bi bi-exclamation-circle-fill me-2"></i>Please check the inputs:</div>
        <ul class="mb-0 ps-3 small">
            @foreach ($errors->all() as $error)
                <li>{{ $error }}</li>
            @endforeach
        </ul>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
@endif

<div class="row g-4 align-items-start">
    <!-- Left Column: Header Navigation + Dynamic Pages -->
    <div class="col-12 col-lg-8 vstack gap-4">
        <!-- Header Navigation Card -->
        <div class="card card-box border-0 shadow-sm p-4 nav-studio-card">
            <div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 pb-3 mb-3 border-bottom border-secondary border-opacity-10">
                <div>
                    <h5 class="fw-black text-main mb-1">Header Navigation</h5>
                    <p class="text-muted extra-small mb-0">Drag and drop to reorder the elite site navigation</p>
                </div>
                <div class="d-flex align-items-center gap-2 flex-shrink-0">
                    <a href="{{ url('/') }}" target="_blank" class="btn btn-sm nav-studio-btn-dark rounded-pill px-3 py-1.5 extra-small fw-bold d-inline-flex align-items-center gap-1.5">
                        <i class="bi bi-eye" aria-hidden="true"></i>
                        <span>View Site</span>
                    </a>
                    <button
                        type="button"
                        class="btn btn-sm nav-studio-btn-dark rounded-pill px-3 py-1.5 extra-small fw-bold d-inline-flex align-items-center gap-1.5"
                        onclick="openAddNavItemModal('header')"
                    >
                        <i class="bi bi-plus-lg" aria-hidden="true"></i>
                        <span>Add Item</span>
                    </button>
                </div>
            </div>

            <div id="header-nav-list" class="vstack gap-2.5"></div>
            <div id="header-nav-empty" class="text-center py-4 text-muted small d-none">
                No header navigation links yet. Click <strong>+ Add Item</strong> to add one.
            </div>
        </div>

        <!-- Dynamic Pages Card -->
        <div class="card card-box border-0 shadow-sm overflow-hidden nav-studio-card">
            <div class="card-header bg-transparent border-bottom border-secondary border-opacity-10 p-4">
                <div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
                    <div>
                        <h5 class="fw-black text-main mb-1">Dynamic Pages</h5>
                        <p class="text-muted extra-small mb-0">Create and manage elite pages with specialized layouts</p>
                    </div>
                    <a href="{{ route('admin.pages.create') }}" class="btn btn-primary rounded-pill px-3.5 py-2 extra-small fw-bold shadow-sm d-inline-flex align-items-center gap-1.5">
                        <i class="bi bi-file-earmark-plus" aria-hidden="true"></i>
                        <span>Create Page</span>
                    </a>
                </div>
            </div>

            <div class="table-responsive">
                <table class="table table-hover align-middle mb-0" aria-label="Dynamic Pages Table">
                    <thead class="border-bottom border-secondary border-opacity-10">
                        <tr class="text-muted text-uppercase" style="font-size: 0.68rem; letter-spacing: 0.06em;">
                            <th scope="col" class="ps-4 py-3 fw-bold">Page Title</th>
                            <th scope="col" class="py-3 fw-bold">Slug</th>
                            <th scope="col" class="py-3 fw-bold">Layout</th>
                            <th scope="col" class="pe-4 py-3 fw-bold text-end">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="small">
                        @forelse($allPages as $page)
                            <tr>
                                <td class="ps-4 py-3 fw-bold text-main">{{ $page->title }}</td>
                                <td class="py-3">
                                    @if($page->status === 'published')
                                        <a href="{{ url('/' . ltrim($page->slug, '/')) }}" target="_blank" class="font-monospace text-primary text-decoration-none extra-small">
                                            /{{ ltrim($page->slug, '/') }}
                                        </a>
                                    @else
                                        <span class="font-monospace text-muted extra-small">/{{ ltrim($page->slug, '/') }}</span>
                                    @endif
                                </td>
                                <td class="py-3">
                                    <span class="badge rounded-pill px-2.5 py-1 fw-bold page-layout-pill">
                                        {{ strtoupper($page->layout ?: 'HOME') }}
                                    </span>
                                </td>
                                <td class="pe-4 py-3 text-end">
                                    <div class="d-inline-flex align-items-center gap-1.5">
                                        <a href="{{ route('admin.pages.edit', $page->id) }}" class="nav-circle-btn text-decoration-none" title="Edit {{ $page->title }}" aria-label="Edit {{ $page->title }}">
                                            <i class="bi bi-pencil-square" aria-hidden="true"></i>
                                        </a>
                                        <form action="{{ route('admin.pages.destroy', $page->id) }}" method="POST" class="d-inline" data-confirm="Delete page {{ $page->title }}?">
                                            @csrf
                                            @method('DELETE')
                                            <button type="submit" class="nav-circle-btn nav-circle-btn--danger" title="Delete {{ $page->title }}" aria-label="Delete {{ $page->title }}">
                                                <i class="bi bi-trash" aria-hidden="true"></i>
                                            </button>
                                        </form>
                                    </div>
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="4" class="text-center py-5 text-muted">
                                    No dynamic pages created yet. <a href="{{ route('admin.pages.create') }}">Create Page</a>
                                </td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>
    </div>

    <!-- Right Column: Footer Links + Footer Customization -->
    <div class="col-12 col-lg-4 vstack gap-4">
        <!-- Footer Links Card -->
        <div class="card card-box border-0 shadow-sm p-4 nav-studio-card">
            <div class="d-flex align-items-center justify-content-between gap-2 pb-3 mb-3 border-bottom border-secondary border-opacity-10">
                <h5 class="fw-black text-main mb-0">Footer Links</h5>
                <button
                    type="button"
                    class="nav-circle-btn"
                    onclick="openAddNavItemModal('footer')"
                    title="Add Footer Link"
                    aria-label="Add Footer Link"
                >
                    <i class="bi bi-plus-lg" aria-hidden="true"></i>
                </button>
            </div>

            <div id="footer-links-list" class="vstack gap-2"></div>
            <div id="footer-links-empty" class="text-center py-4 text-muted extra-small d-none">
                No footer links configured yet. Click <strong>+</strong> above to add one.
            </div>
        </div>

        <!-- Footer Customization Card -->
        <div class="card card-box border-0 shadow-sm p-4 nav-studio-card">
            <h5 class="fw-black text-main pb-3 mb-3 border-bottom border-secondary border-opacity-10">
                Footer Customization
            </h5>

            <form action="{{ route('admin.menus.footer_customization') }}" method="POST" id="footerCustomizationForm">
                @csrf
                <div class="mb-4">
                    <label for="footer_copyright_html" class="form-label extra-small fw-bold text-uppercase text-muted">
                        Copyright Text / HTML
                    </label>
                    <textarea
                        id="footer_copyright_html"
                        name="footer_copyright_html"
                        class="form-control rounded-4 footer-pill-input"
                        rows="3"
                        placeholder="Copyrights &copy; {{ date('Y') }} Enterprise CMS. All rights reserved."
                    >{{ old('footer_copyright_html', $footerSettings['footer_copyright_html']) }}</textarea>
                </div>

                <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                    <div class="d-flex align-items-center gap-2">
                        <i class="bi bi-share text-muted" aria-hidden="true"></i>
                        <h6 class="fw-bold text-main mb-0">Social &amp; Sharing Icons</h6>
                    </div>
                    <button type="button" id="addFooterSocialBtn" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold">
                        <i class="bi bi-plus-lg me-1"></i>Add Icon
                    </button>
                </div>

                <p class="extra-small text-muted mb-2">
                    Drag to reorder, toggle visibility, or add custom platforms shown in the public footer.
                </p>

                <div class="d-flex align-items-center flex-wrap gap-2 mb-3 p-2.5 rounded-3 bg-body-secondary bg-opacity-50" id="footerSocialPreview" aria-label="Footer Sharing Icons Preview">
                    <span class="extra-small text-muted me-1">Preview:</span>
                </div>

                <input type="hidden" name="social_links" id="footerSocialLinksInput" value="">

                <div id="footer-social-list" class="vstack gap-2.5 mb-2"></div>
                <div id="footer-social-empty" class="text-center text-muted small py-3 border border-dashed rounded-3 mb-3 d-none">
                    No sharing icons configured. Click <strong>Add Icon</strong> to add one.
                </div>

                <button type="submit" id="saveFooterCustomizationBtn" class="btn btn-primary w-100 rounded-pill py-2.5 fw-bold shadow-sm mt-3">
                    Save Footer Customization
                </button>
            </form>
        </div>
    </div>
</div>

<!-- Add Navigation Item Modal -->
<div class="modal fade" id="addNavItemModal" tabindex="-1" aria-labelledby="addNavItemModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow rounded-4">
            <div class="modal-header border-bottom border-secondary border-opacity-10">
                <h5 class="modal-title fw-black" id="addNavItemModalLabel">Add Navigation Item</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <form id="addNavItemForm">
                <div class="modal-body vstack gap-3">
                    <input type="hidden" id="navModalMenuTarget" value="header">
                    <input type="hidden" id="navModalParentIndex" value="">

                    <div>
                        <label for="navModalSourceType" class="form-label extra-small fw-bold text-uppercase text-muted">Link Source</label>
                        <select id="navModalSourceType" class="form-select rounded-3">
                            <option value="custom">Custom URL</option>
                            <option value="page">Dynamic Page</option>
                            <option value="post">Published Post</option>
                        </select>
                    </div>

                    <div id="navModalPageWrap" class="d-none">
                        <label for="navModalPageSelect" class="form-label extra-small fw-bold text-uppercase text-muted">Select Page</label>
                        <select id="navModalPageSelect" class="form-select rounded-3">
                            @foreach($pages as $p)
                                <option value="{{ $p->id }}" data-title="{{ $p->title }}" data-slug="/{{ ltrim($p->slug, '/') }}">{{ $p->title }} (/{{ ltrim($p->slug, '/') }})</option>
                            @endforeach
                        </select>
                    </div>

                    <div id="navModalPostWrap" class="d-none">
                        <label for="navModalPostSelect" class="form-label extra-small fw-bold text-uppercase text-muted">Select Post</label>
                        <select id="navModalPostSelect" class="form-select rounded-3">
                            @foreach($posts as $post)
                                <option value="{{ $post->id }}" data-title="{{ $post->title }}" data-slug="/posts/{{ ltrim($post->slug, '/') }}">{{ $post->title }}</option>
                            @endforeach
                        </select>
                    </div>

                    <div>
                        <label for="navModalTitle" class="form-label extra-small fw-bold text-uppercase text-muted">Label</label>
                        <input type="text" id="navModalTitle" class="form-control rounded-3" placeholder="e.g. About" required>
                    </div>

                    <div id="navModalUrlWrap">
                        <label for="navModalUrl" class="form-label extra-small fw-bold text-uppercase text-muted">URL / Path</label>
                        <input type="text" id="navModalUrl" class="form-control rounded-3" placeholder="/about or https://...">
                    </div>
                </div>
                <div class="modal-footer border-top border-secondary border-opacity-10">
                    <button type="button" class="btn btn-outline-secondary rounded-pill px-3" data-bs-dismiss="modal">Cancel</button>
                    <button type="submit" class="btn btn-primary rounded-pill px-4 fw-bold">Add to Menu</button>
                </div>
            </form>
        </div>
    </div>
</div>
@endsection

@section('scripts')
<script src="https://cdn.jsdelivr.net/npm/sortablejs@1.15.2/Sortable.min.js"></script>
<script>
    let headerItems = @json($headerItemsData);
    let footerItems = @json($footerItemsData);
    let footerSocialLinks = @json($footerSocialLinks ?? []);
    const socialPresets = @json($socialPresets ?? []);

    const headerSaveUrl = @json(route('admin.menus.items.save', $headerMenu->id));
    const footerSaveUrl = @json(route('admin.menus.items.save', $footerMenu->id));
    const footerCustomizationSaveUrl = @json(route('admin.menus.footer_customization'));
    const csrfToken = @json(csrf_token());

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function setSyncBadge(saving) {
        const badge = document.getElementById('menuSyncBadge');
        if (!badge) return;
        badge.textContent = saving ? 'Saving...' : 'Live Sync';
    }

    async function persistMenu(target) {
        const url = target === 'footer' ? footerSaveUrl : headerSaveUrl;
        const items = target === 'footer' ? footerItems : headerItems;

        setSyncBadge(true);
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify({ items: items })
            });
            const payload = await res.json().catch(() => ({}));
            if (!res.ok || !payload.success) {
                throw new Error(payload.message || 'Failed to save menu items.');
            }
            if (typeof window.cmsToast === 'function') {
                window.cmsToast(payload.message, 'success', 2000);
            }
        } catch (err) {
            if (typeof window.cmsToast === 'function') {
                window.cmsToast(err.message || 'Failed to save menu.', 'error', 3400);
            }
        } finally {
            setSyncBadge(false);
        }
    }

    function renderHeaderItems() {
        const listEl = document.getElementById('header-nav-list');
        const emptyEl = document.getElementById('header-nav-empty');
        if (!listEl) return;

        listEl.innerHTML = '';
        if (emptyEl) emptyEl.classList.toggle('d-none', headerItems.length > 0);

        headerItems.forEach((item, index) => {
            const wrapper = document.createElement('div');
            wrapper.dataset.index = index;

            const pathText = item.display_path || item.url || '/';
            let childrenHtml = '';
            if (Array.isArray(item.children) && item.children.length > 0) {
                childrenHtml = '<div class="nav-child-list vstack gap-2">' + item.children.map((child, childIndex) => {
                    const childPath = child.display_path || child.url || '/';
                    return `
                        <div class="nav-item-row d-flex align-items-center justify-content-between gap-2 py-2">
                            <div class="d-flex align-items-center gap-2.5 min-width-0">
                                <i class="bi bi-corner-down-right text-muted small" aria-hidden="true"></i>
                                <div class="min-width-0">
                                    <div class="fw-semibold text-main small text-truncate">${escapeHtml(child.title)}</div>
                                    <div class="extra-small text-muted font-monospace text-truncate">${escapeHtml(childPath)}</div>
                                </div>
                            </div>
                            <button type="button" class="nav-circle-btn nav-circle-btn--danger" onclick="removeHeaderChild(${index}, ${childIndex})" title="Remove sub-item" aria-label="Remove ${escapeHtml(child.title)}">
                                <i class="bi bi-trash" aria-hidden="true"></i>
                            </button>
                        </div>
                    `;
                }).join('') + '</div>';
            }

            wrapper.innerHTML = `
                <div class="nav-item-row d-flex align-items-center justify-content-between gap-3">
                    <div class="d-flex align-items-center gap-3 min-width-0">
                        <span class="nav-drag-handle" title="Drag to reorder"><i class="bi bi-grip-vertical fs-5" aria-hidden="true"></i></span>
                        <div class="min-width-0">
                            <div class="fw-bold text-main small text-truncate">${escapeHtml(item.title)}</div>
                            <div class="extra-small text-muted font-monospace text-truncate">${escapeHtml(pathText)}</div>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-1.5 flex-shrink-0">
                        <button type="button" class="nav-circle-btn" onclick="openAddNavItemModal('header', ${index})" title="Add sub-item" aria-label="Add sub-item under ${escapeHtml(item.title)}">
                            <i class="bi bi-plus-lg" aria-hidden="true"></i>
                        </button>
                        <button type="button" class="nav-circle-btn nav-circle-btn--danger" onclick="removeHeaderItem(${index})" title="Remove item" aria-label="Remove ${escapeHtml(item.title)}">
                            <i class="bi bi-trash" aria-hidden="true"></i>
                        </button>
                    </div>
                </div>
                ${childrenHtml}
            `;
            listEl.appendChild(wrapper);
        });
    }

    function renderFooterItems() {
        const listEl = document.getElementById('footer-links-list');
        const emptyEl = document.getElementById('footer-links-empty');
        if (!listEl) return;

        listEl.innerHTML = '';
        if (emptyEl) emptyEl.classList.toggle('d-none', footerItems.length > 0);

        footerItems.forEach((item, index) => {
            const row = document.createElement('div');
            row.className = 'nav-item-row d-flex align-items-center justify-content-between gap-2';
            row.dataset.index = index;
            row.innerHTML = `
                <div class="d-flex align-items-center gap-2.5 min-width-0">
                    <span class="nav-drag-handle" title="Drag to reorder"><i class="bi bi-grip-vertical" aria-hidden="true"></i></span>
                    <span class="fw-semibold text-main small text-truncate" title="${escapeHtml(item.display_path || item.url || '/')}">${escapeHtml(item.title)}</span>
                </div>
                <button type="button" class="btn btn-sm btn-link text-danger p-0 border-0" onclick="removeFooterItem(${index})" title="Remove ${escapeHtml(item.title)}" aria-label="Remove ${escapeHtml(item.title)}">
                    <i class="bi bi-x-circle fs-6" aria-hidden="true"></i>
                </button>
            `;
            listEl.appendChild(row);
        });
    }

    window.removeHeaderItem = function (index) {
        headerItems.splice(index, 1);
        renderHeaderItems();
        persistMenu('header');
    };

    window.removeHeaderChild = function (parentIndex, childIndex) {
        if (headerItems[parentIndex] && Array.isArray(headerItems[parentIndex].children)) {
            headerItems[parentIndex].children.splice(childIndex, 1);
            renderHeaderItems();
            persistMenu('header');
        }
    };

    window.removeFooterItem = function (index) {
        footerItems.splice(index, 1);
        renderFooterItems();
        persistMenu('footer');
    };

    window.openAddNavItemModal = function (target, parentIndex = null) {
        const modalEl = document.getElementById('addNavItemModal');
        const titleEl = document.getElementById('addNavItemModalLabel');
        document.getElementById('navModalMenuTarget').value = target;
        document.getElementById('navModalParentIndex').value = parentIndex !== null ? String(parentIndex) : '';
        document.getElementById('navModalSourceType').value = 'custom';
        document.getElementById('navModalTitle').value = '';
        document.getElementById('navModalUrl').value = '/';
        syncModalSourceFields();

        if (titleEl) {
            if (parentIndex !== null && headerItems[parentIndex]) {
                titleEl.textContent = 'Add Sub-item under ' + headerItems[parentIndex].title;
            } else {
                titleEl.textContent = target === 'footer' ? 'Add Footer Link' : 'Add Header Navigation Item';
            }
        }

        if (window.bootstrap && window.bootstrap.Modal) {
            window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
        }
    };

    function syncModalSourceFields() {
        const source = document.getElementById('navModalSourceType').value;
        const pageWrap = document.getElementById('navModalPageWrap');
        const postWrap = document.getElementById('navModalPostWrap');
        const urlWrap = document.getElementById('navModalUrlWrap');
        const titleInput = document.getElementById('navModalTitle');

        pageWrap.classList.toggle('d-none', source !== 'page');
        postWrap.classList.toggle('d-none', source !== 'post');
        urlWrap.classList.toggle('d-none', source !== 'custom');

        if (source === 'page') {
            const opt = document.getElementById('navModalPageSelect').selectedOptions[0];
            if (opt && !titleInput.value) titleInput.value = opt.getAttribute('data-title') || '';
        } else if (source === 'post') {
            const opt = document.getElementById('navModalPostSelect').selectedOptions[0];
            if (opt && !titleInput.value) titleInput.value = opt.getAttribute('data-title') || '';
        }
    }

    function syncFooterSocialHidden() {
        const input = document.getElementById('footerSocialLinksInput');
        if (input) {
            input.value = JSON.stringify(footerSocialLinks);
        }
    }

    function renderFooterSocialPreview() {
        const previewEl = document.getElementById('footerSocialPreview');
        if (!previewEl) return;
        const active = footerSocialLinks.filter(item => item.enabled !== false && (item.url || '').trim() !== '');
        if (!active.length) {
            previewEl.innerHTML = '<span class="extra-small text-muted">Preview: <em>No active sharing icons</em></span>';
            return;
        }
        previewEl.innerHTML = '<span class="extra-small text-muted me-1">Preview:</span>' + active.map(item => {
            const safeIcon = /^bi-[a-z0-9-]+$/i.test(item.icon || '') ? item.icon : 'bi-share-fill';
            return `<span class="d-inline-flex align-items-center justify-content-center rounded-circle border bg-white text-dark shadow-xs" style="width: 32px; height: 32px;" title="${escapeHtml(item.label || '')}"><i class="bi ${escapeHtml(safeIcon)}"></i></span>`;
        }).join('');
    }

    function renderFooterSocialLinks() {
        const listEl = document.getElementById('footer-social-list');
        const emptyEl = document.getElementById('footer-social-empty');
        if (!listEl) return;

        syncFooterSocialHidden();
        renderFooterSocialPreview();

        listEl.innerHTML = '';
        if (emptyEl) emptyEl.classList.toggle('d-none', footerSocialLinks.length > 0);

        footerSocialLinks.forEach((item, idx) => {
            const preset = socialPresets.find(p => p.platform === item.platform) || socialPresets[socialPresets.length - 1] || { placeholder: 'https://...' };
            const safeIcon = /^bi-[a-z0-9-]+$/i.test(item.icon || '') ? item.icon : 'bi-share-fill';
            const row = document.createElement('div');
            row.className = 'nav-item-row p-2.5';
            row.dataset.index = idx;

            const optionsHtml = socialPresets.map(p =>
                `<option value="${escapeHtml(p.platform)}" ${item.platform === p.platform ? 'selected' : ''}>${escapeHtml(p.label)}</option>`
            ).join('');

            row.innerHTML = `
                <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                    <div class="d-flex align-items-center gap-2 min-width-0">
                        <i class="bi bi-grip-vertical nav-drag-handle" aria-hidden="true" title="Drag to reorder"></i>
                        <span class="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary bg-opacity-10 text-primary flex-shrink-0" style="width: 30px; height: 30px;">
                            <i class="bi ${escapeHtml(safeIcon)} js-social-icon-preview" aria-hidden="true"></i>
                        </span>
                        <select class="form-select form-select-sm rounded-pill js-social-platform" data-idx="${idx}" aria-label="Platform">
                            ${optionsHtml}
                        </select>
                    </div>
                    <div class="d-flex align-items-center gap-2 flex-shrink-0">
                        <div class="form-check form-switch m-0" title="Show in footer">
                            <input class="form-check-input js-social-enabled" type="checkbox" role="switch" data-idx="${idx}" ${item.enabled !== false ? 'checked' : ''} aria-label="Enable sharing icon">
                        </div>
                        <button type="button" class="nav-circle-btn nav-circle-btn--danger js-social-remove" data-idx="${idx}" title="Remove icon" aria-label="Remove icon">
                            <i class="bi bi-x-lg" style="font-size: 0.72rem;"></i>
                        </button>
                    </div>
                </div>
                <div class="row g-2">
                    <div class="col-6">
                        <input type="text" class="form-control form-control-sm rounded-pill footer-pill-input js-social-label" data-idx="${idx}" value="${escapeHtml(item.label || '')}" placeholder="Label (e.g. YouTube)" required>
                    </div>
                    <div class="col-6">
                        <input type="text" class="form-control form-control-sm rounded-pill footer-pill-input js-social-icon" data-idx="${idx}" value="${escapeHtml(safeIcon)}" placeholder="bi-youtube" title="Bootstrap Icon class (e.g. bi-youtube)" required>
                    </div>
                    <div class="col-12">
                        <input type="url" class="form-control form-control-sm rounded-pill footer-pill-input js-social-url" data-idx="${idx}" value="${escapeHtml(item.url || '')}" placeholder="${escapeHtml(preset.placeholder || 'https://...')}" ${item.enabled !== false ? 'required' : ''}>
                    </div>
                </div>
            `;
            listEl.appendChild(row);
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        renderHeaderItems();
        renderFooterItems();
        renderFooterSocialLinks();

        const headerListEl = document.getElementById('header-nav-list');
        if (headerListEl && typeof Sortable !== 'undefined') {
            new Sortable(headerListEl, {
                animation: 150,
                handle: '.nav-drag-handle',
                onEnd: function () {
                    const ordered = [];
                    headerListEl.querySelectorAll(':scope > div[data-index]').forEach((el) => {
                        const idx = parseInt(el.dataset.index, 10);
                        if (!isNaN(idx) && headerItems[idx]) ordered.push(headerItems[idx]);
                    });
                    headerItems = ordered;
                    renderHeaderItems();
                    persistMenu('header');
                }
            });
        }

        const footerListEl = document.getElementById('footer-links-list');
        if (footerListEl && typeof Sortable !== 'undefined') {
            new Sortable(footerListEl, {
                animation: 150,
                handle: '.nav-drag-handle',
                onEnd: function () {
                    const ordered = [];
                    footerListEl.querySelectorAll(':scope > div[data-index]').forEach((el) => {
                        const idx = parseInt(el.dataset.index, 10);
                        if (!isNaN(idx) && footerItems[idx]) ordered.push(footerItems[idx]);
                    });
                    footerItems = ordered;
                    renderFooterItems();
                    persistMenu('footer');
                }
            });
        }

        document.getElementById('navModalSourceType')?.addEventListener('change', syncModalSourceFields);
        document.getElementById('navModalPageSelect')?.addEventListener('change', function () {
            const opt = this.selectedOptions[0];
            if (opt) document.getElementById('navModalTitle').value = opt.getAttribute('data-title') || '';
        });
        document.getElementById('navModalPostSelect')?.addEventListener('change', function () {
            const opt = this.selectedOptions[0];
            if (opt) document.getElementById('navModalTitle').value = opt.getAttribute('data-title') || '';
        });

        document.getElementById('addNavItemForm')?.addEventListener('submit', function (e) {
            e.preventDefault();
            const target = document.getElementById('navModalMenuTarget').value;
            const parentIdxRaw = document.getElementById('navModalParentIndex').value;
            const source = document.getElementById('navModalSourceType').value;
            const title = document.getElementById('navModalTitle').value.trim();

            if (!title) return;

            let newItem = {
                title: title,
                url: null,
                display_path: '/',
                page_id: null,
                post_id: null,
                target: '_self',
                children: []
            };

            if (source === 'page') {
                const pageSelect = document.getElementById('navModalPageSelect');
                const opt = pageSelect.selectedOptions[0];
                if (!opt) return;
                newItem.page_id = parseInt(opt.value, 10);
                newItem.display_path = opt.getAttribute('data-slug') || '/';
            } else if (source === 'post') {
                const postSelect = document.getElementById('navModalPostSelect');
                const opt = postSelect.selectedOptions[0];
                if (!opt) return;
                newItem.post_id = parseInt(opt.value, 10);
                newItem.display_path = opt.getAttribute('data-slug') || '/';
            } else {
                const urlVal = document.getElementById('navModalUrl').value.trim() || '/';
                newItem.url = urlVal;
                newItem.display_path = urlVal;
            }

            if (target === 'footer') {
                footerItems.push(newItem);
                renderFooterItems();
                persistMenu('footer');
            } else if (parentIdxRaw !== '' && headerItems[parseInt(parentIdxRaw, 10)]) {
                const pIdx = parseInt(parentIdxRaw, 10);
                if (!Array.isArray(headerItems[pIdx].children)) headerItems[pIdx].children = [];
                headerItems[pIdx].children.push(newItem);
                renderHeaderItems();
                persistMenu('header');
            } else {
                headerItems.push(newItem);
                renderHeaderItems();
                persistMenu('header');
            }

            if (window.bootstrap && window.bootstrap.Modal) {
                window.bootstrap.Modal.getOrCreateInstance(document.getElementById('addNavItemModal')).hide();
            }
        });

        const socialListEl = document.getElementById('footer-social-list');
        if (socialListEl && typeof Sortable !== 'undefined') {
            new Sortable(socialListEl, {
                animation: 150,
                handle: '.nav-drag-handle',
                onEnd: function () {
                    const ordered = [];
                    socialListEl.querySelectorAll(':scope > div[data-index]').forEach((el) => {
                        const idx = parseInt(el.dataset.index, 10);
                        if (!isNaN(idx) && footerSocialLinks[idx]) ordered.push(footerSocialLinks[idx]);
                    });
                    footerSocialLinks = ordered;
                    renderFooterSocialLinks();
                }
            });
        }

        document.getElementById('addFooterSocialBtn')?.addEventListener('click', function () {
            const usedPlatforms = new Set(footerSocialLinks.map(i => i.platform));
            const nextPreset = socialPresets.find(p => !usedPlatforms.has(p.platform)) || socialPresets[socialPresets.length - 1] || {
                platform: 'custom',
                label: 'Custom Link',
                icon: 'bi-share-fill',
                placeholder: 'https://...'
            };
            footerSocialLinks.push({
                platform: nextPreset.platform,
                label: nextPreset.label,
                icon: nextPreset.icon,
                url: '',
                enabled: true
            });
            renderFooterSocialLinks();
            const urlInputs = document.querySelectorAll('#footer-social-list .js-social-url');
            if (urlInputs.length) urlInputs[urlInputs.length - 1].focus();
        });

        socialListEl?.addEventListener('change', function (e) {
            const target = e.target;
            const idx = parseInt(target.dataset?.idx ?? '', 10);
            if (isNaN(idx) || !footerSocialLinks[idx]) return;

            if (target.classList.contains('js-social-platform')) {
                const preset = socialPresets.find(p => p.platform === target.value);
                footerSocialLinks[idx].platform = target.value;
                if (preset) {
                    footerSocialLinks[idx].label = preset.label;
                    footerSocialLinks[idx].icon = preset.icon;
                }
                renderFooterSocialLinks();
            } else if (target.classList.contains('js-social-enabled')) {
                footerSocialLinks[idx].enabled = target.checked;
                renderFooterSocialLinks();
            }
        });

        socialListEl?.addEventListener('input', function (e) {
            const target = e.target;
            const idx = parseInt(target.dataset?.idx ?? '', 10);
            if (isNaN(idx) || !footerSocialLinks[idx]) return;

            if (target.classList.contains('js-social-label')) {
                footerSocialLinks[idx].label = target.value;
            } else if (target.classList.contains('js-social-icon')) {
                footerSocialLinks[idx].icon = target.value.trim();
                const row = target.closest('.nav-item-row');
                const iconEl = row?.querySelector('.js-social-icon-preview');
                if (iconEl) {
                    const cls = /^bi-[a-z0-9-]+$/i.test(footerSocialLinks[idx].icon) ? footerSocialLinks[idx].icon : 'bi-share-fill';
                    iconEl.className = 'bi ' + cls + ' js-social-icon-preview';
                }
            } else if (target.classList.contains('js-social-url')) {
                footerSocialLinks[idx].url = target.value.trim();
            }
            syncFooterSocialHidden();
            renderFooterSocialPreview();
        });

        socialListEl?.addEventListener('click', function (e) {
            const removeBtn = e.target.closest('.js-social-remove');
            if (!removeBtn) return;
            const idx = parseInt(removeBtn.dataset.idx ?? '', 10);
            if (isNaN(idx)) return;
            footerSocialLinks.splice(idx, 1);
            renderFooterSocialLinks();
        });

        const footerForm = document.getElementById('footerCustomizationForm');
        footerForm?.addEventListener('submit', async function (e) {
            e.preventDefault();
            syncFooterSocialHidden();

            const submitBtn = document.getElementById('saveFooterCustomizationBtn');
            const originalLabel = submitBtn ? submitBtn.textContent : '';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Saving...';
            }

            try {
                const res = await fetch(footerCustomizationSaveUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify({
                        footer_copyright_html: document.getElementById('footer_copyright_html')?.value ?? '',
                        social_links: footerSocialLinks
                    })
                });
                const payload = await res.json().catch(() => ({}));
                if (!res.ok || !payload.success) {
                    throw new Error(payload.message || 'Failed to save footer customization.');
                }
                if (Array.isArray(payload.social_links)) {
                    footerSocialLinks = payload.social_links;
                    renderFooterSocialLinks();
                }
                if (typeof window.cmsToast === 'function') {
                    window.cmsToast(payload.message || 'Footer customization saved successfully.', 'success', 2400);
                }
            } catch (err) {
                if (typeof window.cmsToast === 'function') {
                    window.cmsToast(err.message || 'Failed to save footer customization.', 'error', 3600);
                }
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalLabel;
                }
            }
        });
    });
</script>
@endsection
