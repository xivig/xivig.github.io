@extends('layouts.admin')

@section('title', 'Edit Post')

@section('styles')
<!-- TinyMCE CDN -->
<script src="https://cdn.jsdelivr.net/npm/tinymce@6/tinymce.min.js" referrerpolicy="origin"></script>
<style>
    .editor-container .tox-tinymce {
        border-radius: 0.5rem !important;
        border: 1px solid #e2e8f0 !important;
    }
</style>
@endsection

@section('content')
<form action="{{ route('admin.posts.update', $post->id) }}" method="POST">
    @csrf
    @method('PUT')

    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="h3 fw-bold text-dark mb-1">Edit Post</h1>
            <p class="text-muted small mb-0">Modify your article and trace version history.</p>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
            <span id="autosaveStatus" class="badge bg-light text-secondary border rounded-pill px-3 py-2 fw-semibold">Autosave ready</span>
            <a href="{{ route('admin.posts.index') }}" class="btn btn-outline-secondary">Cancel</a>
            <button type="submit" class="btn btn-primary">Save Changes</button>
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
        <!-- Left Column: Content, Excerpt, SEO -->
        <div class="col-12 col-lg-8">
            <!-- Content Card -->
            <div class="card border-0 p-4 bg-white shadow-sm mb-4">
                <div class="mb-3">
                    <label for="title" class="form-label small fw-semibold text-muted">Post Title</label>
                    <input type="text" class="form-control form-control-lg" id="title" name="title" required value="{{ old('title', $post->title) }}" placeholder="Enter post title here..." />
                </div>
                
                <div class="mb-3">
                    <label for="slug" class="form-label small fw-semibold text-muted">Slug (Optional)</label>
                    <input type="text" class="form-control" id="slug" name="slug" value="{{ old('slug', $post->slug) }}" placeholder="auto-generated-slug" />
                </div>
                
                <div class="mb-3 editor-container">
                    <label for="content-editor" class="form-label small fw-semibold text-muted">Content</label>
                    <textarea class="form-control" id="content-editor" name="content" rows="18">{{ old('content', $post->content) }}</textarea>
                </div>

                <div class="mb-0">
                    <label for="excerpt" class="form-label small fw-semibold text-muted">Excerpt (Summary)</label>
                    <textarea class="form-control" id="excerpt" name="excerpt" rows="3" placeholder="Brief summary of the post...">{{ old('excerpt', $post->excerpt) }}</textarea>
                </div>
            </div>

            <!-- SEO Card -->
            <div class="card border-0 p-4 bg-white shadow-sm">
                <h5 class="fw-bold mb-3 text-dark"><i class="bi bi-search-heart text-primary me-2"></i> SEO Settings</h5>
                
                <div class="mb-3">
                    <label for="meta_title" class="form-label small fw-semibold text-muted">Meta Title</label>
                    <input type="text" class="form-control" id="meta_title" name="meta_title" value="{{ old('meta_title', $post->seo->meta_title ?? '') }}" placeholder="SEO title (defaults to post title)" />
                </div>

                <div class="mb-3">
                    <label for="meta_description" class="form-label small fw-semibold text-muted">Meta Description</label>
                    <textarea class="form-control" id="meta_description" name="meta_description" rows="3" placeholder="SEO description (defaults to post excerpt)">{{ old('meta_description', $post->seo->meta_description ?? '') }}</textarea>
                </div>

                <div class="row g-3 mb-3">
                    <div class="col-md-6">
                        <label for="keywords" class="form-label small fw-semibold text-muted">Focus Keywords</label>
                        <input type="text" class="form-control" id="keywords" name="keywords" value="{{ old('keywords', $post->seo->keywords ?? '') }}" placeholder="comma, separated, keywords" />
                    </div>
                    <div class="col-md-6">
                        <label for="canonical" class="form-label small fw-semibold text-muted">Canonical URL</label>
                        <input type="url" class="form-control" id="canonical" name="canonical" value="{{ old('canonical', $post->seo->canonical ?? '') }}" placeholder="https://example.com/canonical-url" />
                    </div>
                </div>

                <!-- Live SEO Score & Search Preview -->
                <div class="p-3 rounded-3 border bg-light bg-opacity-50">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <span class="small fw-bold text-dark">Live SEO Readiness Score</span>
                        <span id="seoScoreBadge" class="badge bg-primary rounded-pill px-2.5">Calculating...</span>
                    </div>
                    <div class="progress mb-2" style="height: 6px;">
                        <div id="seoScoreBar" class="progress-bar bg-primary" style="width: 0%;"></div>
                    </div>
                    <div id="seoScoreChecklist" class="extra-small text-secondary mb-3"></div>
                    <div class="p-2.5 rounded-3 bg-white border">
                        <div class="extra-small text-success text-truncate" id="ogPreviewUrl">{{ url('/posts/' . $post->slug) }}</div>
                        <div class="fw-bold text-primary small text-truncate" id="ogPreviewTitle">{{ $post->seo->meta_title ?? $post->title }}</div>
                        <div class="extra-small text-secondary" id="ogPreviewDesc">{{ Str::limit($post->seo->meta_description ?? $post->excerpt ?? '', 155) }}</div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Right Column: Settings & Taxonomies -->
        <div class="col-12 col-lg-4">
            <!-- Publishing settings -->
            <div class="card border-0 p-4 bg-white shadow-sm mb-4">
                <h5 class="fw-bold mb-3 text-dark">Publish Options</h5>
                
                <div class="mb-3">
                    <label for="status" class="form-label small fw-semibold text-muted">Status</label>
                    <select class="form-select" id="status" name="status">
                        <option value="draft" {{ $post->status === 'draft' ? 'selected' : '' }}>Draft</option>
                        <option value="pending" {{ $post->status === 'pending' ? 'selected' : '' }}>Pending Review</option>
                        <option value="scheduled" {{ $post->status === 'scheduled' ? 'selected' : '' }}>Scheduled</option>
                        <option value="published" {{ $post->status === 'published' ? 'selected' : '' }}>Published</option>
                        <option value="archived" {{ $post->status === 'archived' ? 'selected' : '' }}>Archived</option>
                    </select>
                </div>

                <div class="mb-3">
                    <label for="visibility" class="form-label small fw-semibold text-muted">Visibility</label>
                    <select class="form-select" id="visibility" name="visibility" onchange="togglePasswordInput(this.value)">
                        <option value="public" {{ $post->visibility === 'public' ? 'selected' : '' }}>Public</option>
                        <option value="private" {{ $post->visibility === 'private' ? 'selected' : '' }}>Private</option>
                        <option value="password" {{ $post->visibility === 'password' ? 'selected' : '' }}>Password Protected</option>
                    </select>
                </div>

                <div class="mb-3 {{ $post->visibility === 'password' ? '' : 'd-none' }}" id="password-input-wrapper">
                    <label for="post-password" class="form-label small fw-semibold text-muted">Post Password</label>
                    <input type="password" class="form-control" id="post-password" name="password" value="" autocomplete="new-password" placeholder="{{ $post->password ? 'Leave blank to keep existing password' : 'Enter password' }}" />
                    @if($post->password)
                        <span class="text-muted extra-small d-block mt-1">A hashed password is already stored. Enter a new value only to rotate it.</span>
                    @endif
                </div>

                <div class="mb-3">
                    <label for="published_at" class="form-label small fw-semibold text-muted">Publish Date / Time</label>
                    <input type="datetime-local" class="form-control" id="published_at" name="published_at" value="{{ old('published_at', $post->published_at ? $post->published_at->format('Y-m-d\TH:i') : '') }}" />
                    <span class="text-muted small" style="font-size: 0.75rem;">Leave empty to publish immediately. Set future date to schedule.</span>
                </div>

                <div class="mb-3">
                    <label for="expires_at" class="form-label small fw-semibold text-muted">Content Expiration (Optional)</label>
                    <input type="datetime-local" class="form-control" id="expires_at" name="expires_at" value="{{ old('expires_at', $post->expires_at ? $post->expires_at->format('Y-m-d\TH:i') : '') }}" />
                    <span class="text-muted small" style="font-size: 0.75rem;">Automatically archives post when expiration arrives.</span>
                </div>

                <div class="mb-3">
                    <label for="assigned_to" class="form-label small fw-semibold text-muted">Assigned Editorial Reviewer</label>
                    <select class="form-select" id="assigned_to" name="assigned_to">
                        <option value="">Unassigned</option>
                        @foreach($reviewers ?? [] as $rev)
                            <option value="{{ $rev->id }}" {{ (int) old('assigned_to', $post->assigned_to) === (int) $rev->id ? 'selected' : '' }}>
                                {{ $rev->name }}
                            </option>
                        @endforeach
                    </select>
                </div>

                <div class="mb-3">
                    <label for="review_notes" class="form-label small fw-semibold text-muted">Editorial Review Notes</label>
                    <textarea class="form-control form-control-sm" id="review_notes" name="review_notes" rows="2" placeholder="Reviewer instructions or approval notes...">{{ old('review_notes', $post->review_notes) }}</textarea>
                </div>

                @if($post->approved_at)
                    <div class="alert alert-success py-2 px-3 small mb-3">
                        <i class="bi bi-patch-check-fill me-1"></i> Approved by {{ $post->approver?->name ?? 'Editor' }} ({{ $post->approved_at->format('M d, Y H:i') }})
                    </div>
                @endif

                @if(auth()->user()->hasRole('Super Admin') || auth()->user()->hasRole('Admin') || auth()->user()->can('publish posts'))
                    <div class="d-flex flex-wrap gap-2 mb-3">
                        <button type="submit" form="approvePostForm" class="btn btn-sm btn-success rounded-pill px-3 fw-semibold">
                            <i class="bi bi-check2-circle me-1"></i> Approve &amp; Publish
                        </button>
                        <button type="button" class="btn btn-sm btn-outline-warning rounded-pill px-3 fw-semibold" onclick="submitRequestChanges()">
                            <i class="bi bi-arrow-counterclockwise me-1"></i> Request Changes
                        </button>
                    </div>
                @endif

                <div class="mb-3">
                    <label for="locale" class="form-label small fw-semibold text-muted">Content Language</label>
                    <select class="form-select" id="locale" name="locale">
                        @foreach(['en' => 'English (EN)', 'es' => 'Español (ES)', 'fr' => 'Français (FR)', 'de' => 'Deutsch (DE)', 'ar' => 'العربية (AR)', 'bn' => 'বাংলা (BN)'] as $locCode => $locLabel)
                            <option value="{{ $locCode }}" {{ old('locale', $post->locale ?? 'en') === $locCode ? 'selected' : '' }}>{{ $locLabel }}</option>
                        @endforeach
                    </select>
                </div>

                @if(($translations ?? collect())->isNotEmpty())
                    <div class="mb-3 p-2.5 rounded-3 bg-light border small">
                        <div class="fw-semibold text-muted mb-1">Linked Translations:</div>
                        <div class="d-flex flex-wrap gap-1">
                            @foreach($translations as $tr)
                                <a href="{{ route('admin.posts.edit', $tr->id) }}" class="badge bg-primary-subtle text-primary text-decoration-none rounded-pill px-2 py-1">
                                    {{ strtoupper($tr->locale) }} ({{ ucfirst($tr->status) }})
                                </a>
                            @endforeach
                        </div>
                    </div>
                @endif

                <div class="mb-3">
                    <label class="form-label small fw-semibold text-muted">Create Translation Draft</label>
                    <div class="input-group input-group-sm">
                        <select id="translateTargetLocale" class="form-select">
                            <option value="es">Español (ES)</option>
                            <option value="fr">Français (FR)</option>
                            <option value="de">Deutsch (DE)</option>
                            <option value="ar">العربية (AR)</option>
                            <option value="bn">বাংলা (BN)</option>
                            <option value="en">English (EN)</option>
                        </select>
                        <button type="button" class="btn btn-outline-primary fw-semibold" onclick="submitTranslation()">Create</button>
                    </div>
                </div>

                <hr/>

                <div class="form-check form-switch mb-2">
                    <input class="form-check-input" type="checkbox" id="featured" name="featured" value="1" {{ $post->featured ? 'checked' : '' }}>
                    <label class="form-check-label small fw-medium" for="featured">Sticky / Featured Post</label>
                </div>

                <div class="form-check form-switch mb-0">
                    <input class="form-check-input" type="checkbox" id="allow_comments" name="allow_comments" value="1" {{ $post->allow_comments ? 'checked' : '' }}>
                    <label class="form-check-label small fw-medium" for="allow_comments">Allow Comments</label>
                </div>
            </div>

            <!-- Featured Image -->
            <div class="card border-0 p-4 bg-white shadow-sm mb-4">
                <h5 class="fw-bold mb-3 text-dark">Featured Image</h5>
                <div class="mb-3">
                    <label for="featured_image" class="form-label small fw-semibold text-muted">Image URL / Path</label>
                    <input type="text" class="form-control" id="featured_image" name="featured_image" value="{{ $post->featured_image }}" placeholder="/storage/uploads/img.webp" />
                </div>
                <div class="mb-3 {{ $post->featured_image ? '' : 'd-none' }}" id="featured_image_preview_wrap">
                    <img id="featured_image_preview" src="{{ $post->featured_image }}" alt="Preview" class="img-fluid rounded border shadow-sm" style="max-height: 150px; width: 100%; object-fit: cover;" />
                </div>
                <div class="d-flex flex-wrap gap-2 mb-2">
                    <input type="file" id="featuredImageFileInput" class="d-none" accept="image/*">
                    <button type="button" class="btn btn-sm btn-primary rounded-pill px-3" id="featuredImageUploadBtn">
                        <i class="bi bi-cloud-arrow-up me-1"></i> Upload Image
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3" data-bs-toggle="modal" data-bs-target="#postGalleryModal">
                        <i class="bi bi-images me-1"></i> Choose from Gallery
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3 {{ $post->featured_image ? '' : 'd-none' }}" id="featuredImageCropBtn">
                        <i class="bi bi-crop me-1"></i> Crop
                    </button>
                </div>
                <div id="featuredImageUploadStatus" class="d-none"></div>
            </div>

            <!-- Categories Checklist -->
            <div class="card border-0 p-4 bg-white shadow-sm mb-4">
                <h5 class="fw-bold mb-3 text-dark">Categories</h5>
                <div class="overflow-y-auto" style="max-height: 200px;">
                    @if($categories->count() > 0)
                        @php $assignedCats = $post->categories->pluck('id')->toArray(); @endphp
                        @foreach($categories as $category)
                            <div class="form-check mb-2">
                                <input class="form-check-input" type="checkbox" name="categories[]" value="{{ $category->id }}" id="cat-{{ $category->id }}" {{ in_array($category->id, $assignedCats) ? 'checked' : '' }}>
                                <label class="form-check-label small" for="cat-{{ $category->id }}">
                                    {{ $category->name }}
                                </label>
                            </div>
                        @endforeach
                    @else
                        <span class="text-muted small">No categories active. <a href="{{ route('admin.categories.index') }}">Configure Categories</a>.</span>
                    @endif
                </div>
            </div>

            <!-- Tags Checklist -->
            <div class="card border-0 p-4 bg-white shadow-sm mb-4">
                <h5 class="fw-bold mb-3 text-dark">Tags</h5>
                <div class="overflow-y-auto" style="max-height: 200px;">
                    @if($tags->count() > 0)
                        @php $assignedTags = $post->tags->pluck('id')->toArray(); @endphp
                        @foreach($tags as $tag)
                            <div class="form-check mb-2">
                                <input class="form-check-input" type="checkbox" name="tags[]" value="{{ $tag->id }}" id="tag-{{ $tag->id }}" {{ in_array($tag->id, $assignedTags) ? 'checked' : '' }}>
                                <label class="form-check-label small" for="tag-{{ $tag->id }}">
                                    {{ $tag->name }}
                                </label>
                            </div>
                        @endforeach
                    @else
                        <span class="text-muted small">No tags configured. <a href="{{ route('admin.tags.index') }}">Configure Tags</a>.</span>
                    @endif
                </div>
            </div>

            <!-- Revision History -->
            <div class="card border-0 p-4 bg-white shadow-sm">
                <h5 class="fw-bold mb-3 text-dark"><i class="bi bi-clock-history me-1 text-primary"></i> Revision History</h5>
                <div class="list-group list-group-flush overflow-y-auto small" style="max-height: 250px;">
                    @if($post->revisions->count() > 0)
                        @foreach($post->revisions as $revision)
                            <div class="list-group-item px-0 py-2 border-0 border-bottom">
                                <div class="d-flex justify-content-between align-items-center mb-1">
                                    <span class="fw-bold text-dark">{{ $revision->author?->name ?? 'System' }}</span>
                                    <span class="text-muted text-uppercase" style="font-size: 0.65rem;">{{ $revision->created_at->format('Y-m-d H:i') }}</span>
                                </div>
                                <div class="text-muted text-truncate mb-1" style="font-size: 0.75rem;">
                                    Title: "{{ $revision->title }}"
                                </div>
                                <div class="d-flex gap-2">
                                    <button type="button" class="btn btn-xs btn-outline-primary rounded-pill px-2 py-0.5" style="font-size: 0.7rem;" onclick="openRevisionDiff({{ $revision->id }})">
                                        Compare
                                    </button>
                                    <button type="button" class="btn btn-xs btn-outline-warning rounded-pill px-2 py-0.5" style="font-size: 0.7rem;" onclick="rollbackRevision({{ $revision->id }})">
                                        Rollback
                                    </button>
                                </div>
                            </div>
                        @endforeach
                    @else
                        <div class="text-muted text-center py-3">No revisions saved yet.</div>
                    @endif
                </div>
            </div>
        </div>
    </div>
</form>

<!-- Editorial Workflow & Revision Forms (non-nested) -->
<form id="approvePostForm" action="{{ route('admin.posts.approve', $post->id) }}" method="POST" class="d-none">
    @csrf
</form>
<form id="requestChangesForm" action="{{ route('admin.posts.request_changes', $post->id) }}" method="POST" class="d-none">
    @csrf
    <input type="hidden" name="review_notes" id="requestChangesNotesInput">
</form>
<form id="rollbackRevisionForm" action="" method="POST" class="d-none">
    @csrf
</form>
<form id="translatePostForm" action="{{ route('admin.posts.translate', $post->id) }}" method="POST" class="d-none">
    @csrf
    <input type="hidden" name="locale" id="translatePostLocaleInput">
</form>

<!-- Revision Diff Modal -->
<div class="modal fade" id="revisionDiffModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-scrollable">
        <div class="modal-content border-0 shadow-lg rounded-4">
            <div class="modal-header border-bottom">
                <div>
                    <h5 class="modal-title fw-bold mb-0">Revision Comparison</h5>
                    <small class="text-muted" id="revisionDiffMeta"></small>
                </div>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-4">
                <div class="mb-3 small" id="revisionDiffTitleCompare"></div>
                <div id="revisionDiffLines" class="border rounded-3 p-3 bg-light font-monospace small" style="max-height: 360px; overflow-y: auto;"></div>
            </div>
        </div>
    </div>
</div>
@endsection

@section('scripts')
@include('admin.partials.media-picker')
<script>
    // TinyMCE initialization
    if (typeof tinymce !== 'undefined') {
        tinymce.init({
            selector: '#content-editor',
            plugins: 'anchor autolink charmap codesample emoticons image link lists media searchreplace table visualblocks wordcount',
            toolbar: 'undo redo | blocks fontfamily fontsize | bold italic underline strikethrough | link image media table | align lineheight | numlist bullist indent outdent | emoticons charmap | removeformat',
            height: 500,
            menubar: false,
            images_upload_handler: (blobInfo) => new Promise((resolve, reject) => {
                const fd = new FormData();
                fd.append('file', blobInfo.blob(), blobInfo.filename());
                fetch("{{ route('admin.media.store') }}", {
                    method: 'POST',
                    headers: {
                        'X-CSRF-TOKEN': "{{ csrf_token() }}",
                        'Accept': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: fd
                })
                .then(res => res.json())
                .then(data => {
                    if (data.success && (data.location || data.media?.url)) {
                        resolve(data.location || data.media.url);
                    } else {
                        reject(data.message || 'Image upload failed');
                    }
                })
                .catch(err => reject(err.message || 'Image upload failed'));
            }),
        });
    }

    /**
     * Show password input box if visibility is password protected.
     */
    function togglePasswordInput(val) {
        const wrapper = document.getElementById('password-input-wrapper');
        if (val === 'password') {
            wrapper.classList.remove('d-none');
        } else {
            wrapper.classList.add('d-none');
        }
    }

    function submitTranslation() {
        const sel = document.getElementById('translateTargetLocale');
        const input = document.getElementById('translatePostLocaleInput');
        const form = document.getElementById('translatePostForm');
        if (sel && input && form) {
            input.value = sel.value;
            form.submit();
        }
    }

    function submitRequestChanges() {
        const notes = document.getElementById('review_notes')?.value?.trim() || 'Needs further editorial review.';
        document.getElementById('requestChangesNotesInput').value = notes;
        document.getElementById('requestChangesForm').submit();
    }

    function rollbackRevision(revId) {
        const form = document.getElementById('rollbackRevisionForm');
        form.action = "{{ url('/admin/posts/' . $post->id . '/revisions') }}/" + revId + "/rollback";
        form.submit();
    }

    async function openRevisionDiff(revId) {
        const res = await fetch("{{ url('/admin/posts/' . $post->id . '/revisions') }}/" + revId, {
            headers: { 'Accept': 'application/json' }
        });
        const data = await res.json();
        document.getElementById('revisionDiffMeta').textContent = `${data.author} · Saved ${data.created_at}`;
        document.getElementById('revisionDiffTitleCompare').innerHTML =
            `<div><strong>Revision Title:</strong> ${data.revision_title}</div><div><strong>Current Title:</strong> ${data.current_title}</div>`;
        const box = document.getElementById('revisionDiffLines');
        box.innerHTML = (data.diff || []).map(row => {
            if (row.type === 'added') return `<div class="text-success">+ ${row.text}</div>`;
            if (row.type === 'removed') return `<div class="text-danger">- ${row.text}</div>`;
            return `<div class="text-secondary">&nbsp; ${row.text}</div>`;
        }).join('') || '<div class="text-muted">No plain-text line differences detected.</div>';
        if (window.bootstrap?.Modal) {
            window.bootstrap.Modal.getOrCreateInstance(document.getElementById('revisionDiffModal')).show();
        }
    }

    // Live SEO Analyzer & OpenGraph preview
    function computeSeoScore() {
        const title = document.getElementById('title')?.value || '';
        const metaTitle = document.getElementById('meta_title')?.value || title;
        const metaDesc = document.getElementById('meta_description')?.value || document.getElementById('excerpt')?.value || '';
        const keywords = (document.getElementById('keywords')?.value || '').split(',').map(k => k.trim().toLowerCase()).filter(Boolean);
        const bodyText = (window.tinymce?.get('content-editor')?.getContent({ format: 'text' }) || document.getElementById('content-editor')?.value || '').trim();

        let score = 0;
        const tips = [];
        if (metaTitle.length >= 20 && metaTitle.length <= 65) score += 25; else tips.push('Meta title ideal 20-65 chars');
        if (metaDesc.length >= 70 && metaDesc.length <= 165) score += 25; else tips.push('Meta description ideal 70-165 chars');
        if (bodyText.split(/\s+/).filter(Boolean).length >= 120) score += 25; else tips.push('Add 120+ words of content');
        if (keywords.length > 0 && keywords.some(k => metaTitle.toLowerCase().includes(k) || bodyText.toLowerCase().includes(k))) score += 25; else tips.push('Include focus keyword in title or copy');

        const badge = document.getElementById('seoScoreBadge');
        const bar = document.getElementById('seoScoreBar');
        const list = document.getElementById('seoScoreChecklist');
        if (badge && bar) {
            badge.textContent = `${score}/100`;
            bar.style.width = `${score}%`;
            bar.className = 'progress-bar ' + (score >= 75 ? 'bg-success' : (score >= 50 ? 'bg-warning' : 'bg-danger'));
        }
        if (list) list.textContent = tips.length ? 'Tips: ' + tips.join(' · ') : 'Great on-page SEO coverage.';
        const ogT = document.getElementById('ogPreviewTitle');
        const ogD = document.getElementById('ogPreviewDesc');
        if (ogT) ogT.textContent = metaTitle || 'Untitled Article';
        if (ogD) ogD.textContent = (metaDesc || 'Add a meta description...').slice(0, 155);
    }

    ['title', 'meta_title', 'meta_description', 'excerpt', 'keywords'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', computeSeoScore);
    });
    computeSeoScore();

    // Background draft autosave (every 15s on edits)
    let autosaveTimer = null;
    function scheduleAutosave() {
        clearTimeout(autosaveTimer);
        autosaveTimer = setTimeout(async () => {
            const title = document.getElementById('title')?.value?.trim();
            const content = window.tinymce?.get('content-editor')?.getContent() || document.getElementById('content-editor')?.value || '';
            if (!title || !content.trim()) return;
            const statusEl = document.getElementById('autosaveStatus');
            if (statusEl) statusEl.textContent = 'Saving...';
            try {
                const res = await fetch("{{ route('admin.posts.autosave') }}", {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': "{{ csrf_token() }}",
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({
                        post_id: {{ (int) $post->id }},
                        title,
                        excerpt: document.getElementById('excerpt')?.value || '',
                        content
                    })
                });
                const json = await res.json();
                if (json.success && statusEl) {
                    statusEl.textContent = 'Saved ' + json.saved_at;
                }
            } catch (e) {}
        }, 12000);
    }
    ['title', 'excerpt', 'content-editor'].forEach(id => document.getElementById(id)?.addEventListener('input', scheduleAutosave));
</script>
@endsection
