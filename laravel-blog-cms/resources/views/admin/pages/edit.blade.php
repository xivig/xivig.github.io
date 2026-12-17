@extends('layouts.admin')

@section('title', 'Edit Page')

@section('content')
<form action="{{ route('admin.pages.update', $page->id) }}" method="POST" id="page-form">
    @csrf
    @method('PUT')
    
    <!-- Hidden input to store JSON serialization -->
    <input type="hidden" name="content_json" id="content_json" value="" />

    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="h3 fw-bold text-dark mb-1">Edit Block Page</h1>
            <p class="text-muted small mb-0">Modify layouts and edit block details.</p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.pages.export', $page->id) }}" class="btn btn-outline-primary">
                <i class="bi bi-download me-1"></i> Export JSON
            </a>
            <a href="{{ route('admin.pages.index') }}" class="btn btn-outline-secondary">Cancel</a>
            <button type="submit" class="btn btn-primary" onclick="serializeBlocks()">Save Changes</button>
        </div>
    </div>

    @if ($errors->any())
        <div class="alert alert-danger border-0 small shadow-sm mb-4" role="alert">
            <ul class="mb-0">
                @foreach ($errors->all() as $error)
                    <li>{{ $error }}</li>
                @endforeach
            </ul>
        </div>
    @endif

    <div class="row g-4">
        <!-- Left: Page Title, Blocks Builder, SEO -->
        <div class="col-12 col-lg-8">
            <div class="card border-0 p-4 bg-white shadow-sm mb-4">
                <div class="mb-3">
                    <label for="title" class="form-label small fw-semibold text-muted">Page Title</label>
                    <input type="text" class="form-control form-control-lg" id="title" name="title" required value="{{ old('title', $page->title) }}" placeholder="e.g. About Us" />
                </div>
                
                <div class="mb-0">
                    <label for="slug" class="form-label small fw-semibold text-muted">Slug (Optional)</label>
                    <input type="text" class="form-control" id="slug" name="slug" value="{{ old('slug', $page->slug) }}" placeholder="e.g. about-us" />
                </div>
            </div>

            <!-- Block Builder Section -->
            <div class="card border-0 p-4 bg-white shadow-sm mb-4">
                <h5 class="fw-bold mb-3 text-dark">Page Layout Blocks</h5>
                
                <div id="blocks-container" class="d-flex flex-column gap-3 mb-4">
                    <!-- Dynamic Blocks will be inserted here -->
                    <div class="text-center py-5 border rounded bg-light text-muted" id="empty-blocks-state">
                        <i class="bi bi-layout-wtf fs-2 text-opacity-50 mb-2 d-block"></i>
                        No blocks added. Use the buttons below to build your page.
                    </div>
                </div>

                <div class="d-flex flex-wrap gap-2 border-top pt-3">
                    <button type="button" class="btn btn-sm btn-outline-primary" onclick="addBlock('heading')">
                        <i class="bi bi-type-h1 me-1"></i> Heading
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-primary" onclick="addBlock('paragraph')">
                        <i class="bi bi-justify-left me-1"></i> Paragraph
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-primary" onclick="addBlock('cta')">
                        <i class="bi bi-box-arrow-up-right me-1"></i> Call to Action (CTA)
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-primary" onclick="addBlock('accordion')">
                        <i class="bi bi-list-columns-reverse me-1"></i> Accordion
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-primary" onclick="addBlock('latest_posts')">
                        <i class="bi bi-journal-text me-1"></i> Latest Posts Grid
                    </button>
                </div>
            </div>

            <!-- SEO Settings -->
            <div class="card border-0 p-4 bg-white shadow-sm">
                <h5 class="fw-bold mb-3 text-dark"><i class="bi bi-search-heart text-primary me-2"></i> SEO Settings</h5>
                
                <div class="mb-3">
                    <label for="meta_title" class="form-label small fw-semibold text-muted">Meta Title</label>
                    <input type="text" class="form-control" id="meta_title" name="meta_title" value="{{ old('meta_title', $page->seo->meta_title ?? '') }}" placeholder="SEO Page Title" />
                </div>

                <div class="mb-3">
                    <label for="meta_description" class="form-label small fw-semibold text-muted">Meta Description</label>
                    <textarea class="form-control" id="meta_description" name="meta_description" rows="3" placeholder="SEO Page Description">{{ old('meta_description', $page->seo->meta_description ?? '') }}</textarea>
                </div>

                <div class="row g-3">
                    <div class="col-md-6">
                        <label for="keywords" class="form-label small fw-semibold text-muted">Keywords</label>
                        <input type="text" class="form-control" id="keywords" name="keywords" value="{{ old('keywords', $page->seo->keywords ?? '') }}" placeholder="e.g. company info, about us" />
                    </div>
                    <div class="col-md-6">
                        <label for="canonical" class="form-label small fw-semibold text-muted">Canonical URL</label>
                        <input type="url" class="form-control" id="canonical" name="canonical" value="{{ old('canonical', $page->seo->canonical ?? '') }}" placeholder="https://example.com/about" />
                    </div>
                </div>
            </div>
        </div>

        <!-- Right: Template, Settings, Featured Image -->
        <div class="col-12 col-lg-4">
            <!-- Publishing settings -->
            <div class="card border-0 p-4 bg-white shadow-sm mb-4">
                <h5 class="fw-bold mb-3 text-dark">Publish Options</h5>
                
                <div class="mb-3">
                    <label for="status" class="form-label small fw-semibold text-muted">Status</label>
                    <select class="form-select" id="status" name="status">
                        <option value="draft" {{ $page->status === 'draft' ? 'selected' : '' }}>Draft</option>
                        <option value="published" {{ $page->status === 'published' ? 'selected' : '' }}>Published</option>
                    </select>
                </div>

                <div class="mb-3">
                    <label for="layout" class="form-label small fw-semibold text-muted">Layout Wrapper</label>
                    <select class="form-select" id="layout" name="layout">
                        <option value="default" {{ $page->layout === 'default' ? 'selected' : '' }}>Default Blog Layout</option>
                        <option value="fullwidth" {{ $page->layout === 'fullwidth' ? 'selected' : '' }}>Full Width Layout</option>
                        <option value="landing" {{ $page->layout === 'landing' ? 'selected' : '' }}>Minimal Landing Page</option>
                    </select>
                </div>

                <div class="mb-0">
                    <label for="template" class="form-label small fw-semibold text-muted">Blade Template</label>
                    <input type="text" class="form-control" id="template" name="template" value="{{ $page->template }}" placeholder="e.g. pages.about" />
                </div>
            </div>

            <!-- Featured Image -->
            <div class="card border-0 p-4 bg-white shadow-sm">
                <h5 class="fw-bold mb-3 text-dark">Page Banner Image</h5>
                <div class="mb-3">
                    <label for="featured_image" class="form-label small fw-semibold text-muted">Image URL / Path</label>
                    <input type="text" class="form-control" id="featured_image" name="featured_image" value="{{ $page->featured_image }}" placeholder="/storage/uploads/banner.webp" />
                </div>
                @if($page->featured_image)
                    <div class="mb-3">
                        <img src="{{ $page->featured_image }}" alt="Preview" class="img-fluid rounded border shadow-sm" style="max-height: 150px; width: 100%; object-fit: cover;" />
                    </div>
                @endif
                <div class="text-muted small">
                    <i class="bi bi-info-circle me-1"></i> Reference files uploaded inside the <a href="{{ route('admin.media.index') }}" target="_blank" class="text-decoration-none fw-medium">Media Library</a> here.
                </div>
            </div>
        </div>
    </div>
</form>
@endsection

@section('scripts')
<script>
    // Load pre-existing blocks array from JSON
    let blocks = @json($page->content_json ?? []);

    document.addEventListener("DOMContentLoaded", function() {
        // Reconstruct loaded blocks
        if (blocks.length > 0) {
            document.getElementById('empty-blocks-state').classList.add('d-none');
            blocks.forEach(block => {
                // Assign a temporary front-end runtime ID
                block.id = 'block_' + Math.floor(Math.random() * 100000000);
                renderBlockHtml(block);
            });
        }
    });

    /**
     * Add a block to the stack and render it.
     */
    function addBlock(type) {
        document.getElementById('empty-blocks-state').classList.add('d-none');
        
        const blockId = 'block_' + Date.now() + '_' + Math.floor(Math.random() * 100);
        let blockData = { id: blockId, type: type };

        // Default configurations
        if (type === 'heading') {
            blockData.level = 'h2';
            blockData.text = '';
        } else if (type === 'paragraph') {
            blockData.text = '';
        } else if (type === 'cta') {
            blockData.title = '';
            blockData.button_text = '';
            blockData.button_url = '';
        } else if (type === 'accordion') {
            blockData.title = '';
            blockData.content = '';
        } else if (type === 'latest_posts') {
            blockData.count = 3;
        }

        blocks.push(blockData);
        renderBlockHtml(blockData);
    }

    function escapeAttrHtml(val) {
        return String(val ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /**
     * Render block fields inside HTML wrapper.
     */
    function renderBlockHtml(block) {
        const container = document.getElementById('blocks-container');
        const card = document.createElement('div');
        card.className = 'card border p-3 bg-white block-card';
        card.id = block.id;

        let contentHtml = '';
        let headerLabel = '';

        if (block.type === 'heading') {
            headerLabel = '<i class="bi bi-type-h1 text-primary me-2"></i> Heading Block';
            contentHtml = `
                <div class="row g-2">
                    <div class="col-3 col-md-2">
                        <select class="form-select form-select-sm" onchange="updateBlockField('${block.id}', 'level', this.value)">
                            <option value="h1" ${block.level === 'h1' ? 'selected' : ''}>H1</option>
                            <option value="h2" ${block.level === 'h2' ? 'selected' : ''}>H2</option>
                            <option value="h3" ${block.level === 'h3' ? 'selected' : ''}>H3</option>
                            <option value="h4" ${block.level === 'h4' ? 'selected' : ''}>H4</option>
                        </select>
                    </div>
                    <div class="col-9 col-md-10">
                        <input type="text" class="form-control form-control-sm" value="${escapeAttrHtml(block.text)}" placeholder="Enter heading text..." oninput="updateBlockField('${block.id}', 'text', this.value)" />
                    </div>
                </div>
            `;
        } else if (block.type === 'paragraph') {
            headerLabel = '<i class="bi bi-justify-left text-success me-2"></i> Paragraph Block';
            contentHtml = `
                <textarea class="form-control form-control-sm" rows="3" placeholder="Enter HTML/Markdown text here..." oninput="updateBlockField('${block.id}', 'text', this.value)">${escapeAttrHtml(block.text)}</textarea>
            `;
        } else if (block.type === 'cta') {
            headerLabel = '<i class="bi bi-box-arrow-up-right text-info me-2"></i> Call to Action (CTA) Block';
            contentHtml = `
                <div class="row g-2">
                    <div class="col-12 col-md-4">
                        <input type="text" class="form-control form-control-sm" value="${escapeAttrHtml(block.title)}" placeholder="CTA Title/Header" oninput="updateBlockField('${block.id}', 'title', this.value)" />
                    </div>
                    <div class="col-6 col-md-4">
                        <input type="text" class="form-control form-control-sm" value="${escapeAttrHtml(block.button_text)}" placeholder="Button Text" oninput="updateBlockField('${block.id}', 'button_text', this.value)" />
                    </div>
                    <div class="col-6 col-md-4">
                        <input type="text" class="form-control form-control-sm" value="${escapeAttrHtml(block.button_url)}" placeholder="Button URL" oninput="updateBlockField('${block.id}', 'button_url', this.value)" />
                    </div>
                </div>
            `;
        } else if (block.type === 'accordion') {
            headerLabel = '<i class="bi bi-list-columns-reverse text-warning me-2"></i> Accordion/FAQ Block';
            contentHtml = `
                <div class="row g-2">
                    <div class="col-12">
                        <input type="text" class="form-control form-control-sm mb-2" value="${escapeAttrHtml(block.title)}" placeholder="Accordion Title (e.g. What is your refund policy?)" oninput="updateBlockField('${block.id}', 'title', this.value)" />
                    </div>
                    <div class="col-12">
                        <textarea class="form-control form-control-sm" rows="2" placeholder="Answer content..." oninput="updateBlockField('${block.id}', 'content', this.value)">${escapeAttrHtml(block.content)}</textarea>
                    </div>
                </div>
            `;
        } else if (block.type === 'latest_posts') {
            headerLabel = '<i class="bi bi-journal-text text-danger me-2"></i> Latest Posts Grid';
            contentHtml = `
                <div class="d-flex align-items-center gap-3">
                    <span class="small text-muted">Number of posts to display:</span>
                    <input type="number" class="form-control form-control-sm" style="width: 80px;" value="${block.count || 3}" min="1" max="12" onchange="updateBlockField('${block.id}', 'count', this.value)" />
                </div>
            `;
        }

        card.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-3">
                <span class="fw-bold small text-dark">${headerLabel}</span>
                <button type="button" class="btn btn-sm btn-link text-danger p-0" onclick="removeBlock('${block.id}')">
                    <i class="bi bi-x-circle-fill"></i> Remove
                </button>
            </div>
            <div>${contentHtml}</div>
        `;

        container.appendChild(card);
    }

    /**
     * Update block field value dynamically.
     */
    function updateBlockField(blockId, field, value) {
        let blockObj = blocks.find(b => b.id === blockId);
        if (blockObj) {
            blockObj[field] = value;
        }
    }

    /**
     * Delete block.
     */
    function removeBlock(blockId) {
        blocks = blocks.filter(b => b.id !== blockId);
        document.getElementById(blockId).remove();
        if (blocks.length === 0) {
            document.getElementById('empty-blocks-state').classList.remove('d-none');
        }
    }

    /**
     * Serialize blocks array to JSON on form submission.
     */
    function serializeBlocks() {
        // Strip temporary rendering IDs
        const serialized = blocks.map(({ id, ...rest }) => rest);
        document.getElementById('content_json').value = JSON.stringify(serialized);
    }

    document.getElementById('page-form')?.addEventListener('submit', function () {
        serializeBlocks();
    });
</script>
@endsection
