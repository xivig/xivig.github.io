@extends('layouts.admin')

@section('title', 'Create Post')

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
<form action="{{ route('admin.posts.store') }}" method="POST">
    @csrf

    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="h3 fw-bold text-dark mb-1">Create New Post</h1>
            <p class="text-muted small mb-0">Write and publish a new article.</p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.posts.index') }}" class="btn btn-outline-secondary">Cancel</a>
            <button type="submit" class="btn btn-primary">Save Post</button>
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
                    <input type="text" class="form-control form-control-lg" id="title" name="title" required value="{{ old('title') }}" placeholder="Enter post title here..." />
                </div>
                
                <div class="mb-3">
                    <label for="slug" class="form-label small fw-semibold text-muted">Slug (Optional)</label>
                    <input type="text" class="form-control" id="slug" name="slug" value="{{ old('slug') }}" placeholder="auto-generated-slug" />
                </div>
                
                <div class="mb-3 editor-container">
                    <label for="content-editor" class="form-label small fw-semibold text-muted">Content</label>
                    <textarea class="form-control" id="content-editor" name="content" rows="18">{{ old('content') }}</textarea>
                </div>

                <div class="mb-0">
                    <label for="excerpt" class="form-label small fw-semibold text-muted">Excerpt (Summary)</label>
                    <textarea class="form-control" id="excerpt" name="excerpt" rows="3" placeholder="Brief summary of the post...">{{ old('excerpt') }}</textarea>
                </div>
            </div>

            <!-- SEO Card -->
            <div class="card border-0 p-4 bg-white shadow-sm">
                <h5 class="fw-bold mb-3 text-dark"><i class="bi bi-search-heart text-primary me-2"></i> SEO Settings</h5>
                
                <div class="mb-3">
                    <label for="meta_title" class="form-label small fw-semibold text-muted">Meta Title</label>
                    <input type="text" class="form-control" id="meta_title" name="meta_title" value="{{ old('meta_title') }}" placeholder="SEO title (defaults to post title)" />
                </div>

                <div class="mb-3">
                    <label for="meta_description" class="form-label small fw-semibold text-muted">Meta Description</label>
                    <textarea class="form-control" id="meta_description" name="meta_description" rows="3" placeholder="SEO description (defaults to post excerpt)">{{ old('meta_description') }}</textarea>
                </div>

                <div class="row g-3">
                    <div class="col-md-6">
                        <label for="keywords" class="form-label small fw-semibold text-muted">Keywords</label>
                        <input type="text" class="form-control" id="keywords" name="keywords" value="{{ old('keywords') }}" placeholder="comma, separated, keywords" />
                    </div>
                    <div class="col-md-6">
                        <label for="canonical" class="form-label small fw-semibold text-muted">Canonical URL</label>
                        <input type="url" class="form-control" id="canonical" name="canonical" value="{{ old('canonical') }}" placeholder="https://example.com/canonical-url" />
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
                        <option value="draft" selected>Draft</option>
                        <option value="pending">Pending Review</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="published">Published</option>
                        <option value="archived">Archived</option>
                    </select>
                </div>

                <div class="mb-3">
                    <label for="visibility" class="form-label small fw-semibold text-muted">Visibility</label>
                    <select class="form-select" id="visibility" name="visibility" onchange="togglePasswordInput(this.value)">
                        <option value="public" selected>Public</option>
                        <option value="private">Private</option>
                        <option value="password">Password Protected</option>
                    </select>
                </div>

                <div class="mb-3 d-none" id="password-input-wrapper">
                    <label for="post-password" class="form-label small fw-semibold text-muted">Post Password</label>
                    <input type="password" class="form-control" id="post-password" name="password" autocomplete="new-password" placeholder="Enter password" />
                </div>

                <div class="mb-3">
                    <label for="published_at" class="form-label small fw-semibold text-muted">Publish Date / Time</label>
                    <input type="datetime-local" class="form-control" id="published_at" name="published_at" value="{{ old('published_at') }}" />
                    <span class="text-muted small" style="font-size: 0.75rem;">Leave empty to publish immediately. Set future date to schedule.</span>
                </div>

                <div class="mb-3">
                    <label for="expires_at" class="form-label small fw-semibold text-muted">Content Expiration (Optional)</label>
                    <input type="datetime-local" class="form-control" id="expires_at" name="expires_at" value="{{ old('expires_at') }}" />
                    <span class="text-muted small" style="font-size: 0.75rem;">Automatically archives post when expiration arrives.</span>
                </div>

                <div class="mb-3">
                    <label for="locale" class="form-label small fw-semibold text-muted">Content Language</label>
                    <select class="form-select" id="locale" name="locale">
                        @foreach(['en' => 'English (EN)', 'es' => 'Español (ES)', 'fr' => 'Français (FR)', 'de' => 'Deutsch (DE)', 'ar' => 'العربية (AR)', 'bn' => 'বাংলা (BN)'] as $locCode => $locLabel)
                            <option value="{{ $locCode }}" {{ old('locale', 'en') === $locCode ? 'selected' : '' }}>{{ $locLabel }}</option>
                        @endforeach
                    </select>
                </div>

                <div class="mb-3">
                    <label for="assigned_to" class="form-label small fw-semibold text-muted">Assign Editorial Reviewer</label>
                    <select class="form-select" id="assigned_to" name="assigned_to">
                        <option value="">Unassigned</option>
                        @foreach($reviewers ?? [] as $rev)
                            <option value="{{ $rev->id }}" {{ (int) old('assigned_to') === (int) $rev->id ? 'selected' : '' }}>
                                {{ $rev->name }}
                            </option>
                        @endforeach
                    </select>
                </div>

                <div class="mb-3">
                    <label for="review_notes" class="form-label small fw-semibold text-muted">Editorial Review Notes</label>
                    <textarea class="form-control form-control-sm" id="review_notes" name="review_notes" rows="2" placeholder="Optional instructions for reviewer...">{{ old('review_notes') }}</textarea>
                </div>

                <hr/>

                <div class="form-check form-switch mb-2">
                    <input class="form-check-input" type="checkbox" id="featured" name="featured" value="1">
                    <label class="form-check-label small fw-medium" for="featured">Sticky / Featured Post</label>
                </div>

                <div class="form-check form-switch mb-0">
                    <input class="form-check-input" type="checkbox" id="allow_comments" name="allow_comments" value="1" checked>
                    <label class="form-check-label small fw-medium" for="allow_comments">Allow Comments</label>
                </div>
            </div>

            <!-- Featured Image -->
            <div class="card border-0 p-4 bg-white shadow-sm mb-4">
                <h5 class="fw-bold mb-3 text-dark">Featured Image</h5>
                <div class="mb-3">
                    <label for="featured_image" class="form-label small fw-semibold text-muted">Image URL / Path</label>
                    <input type="text" class="form-control" id="featured_image" name="featured_image" value="{{ old('featured_image') }}" placeholder="/storage/uploads/img.webp" />
                </div>
                <div class="mb-3 d-none" id="featured_image_preview_wrap">
                    <img id="featured_image_preview" src="" alt="Preview" class="img-fluid rounded border shadow-sm" style="max-height: 150px; width: 100%; object-fit: cover;" />
                </div>
                <div class="d-flex flex-wrap gap-2 mb-2">
                    <input type="file" id="featuredImageFileInput" class="d-none" accept="image/*">
                    <button type="button" class="btn btn-sm btn-primary rounded-pill px-3" id="featuredImageUploadBtn">
                        <i class="bi bi-cloud-arrow-up me-1"></i> Upload Image
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3" data-bs-toggle="modal" data-bs-target="#postGalleryModal">
                        <i class="bi bi-images me-1"></i> Choose from Gallery
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3 {{ old('featured_image') ? '' : 'd-none' }}" id="featuredImageCropBtn">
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
                        @foreach($categories as $category)
                            <div class="form-check mb-2">
                                <input class="form-check-input" type="checkbox" name="categories[]" value="{{ $category->id }}" id="cat-{{ $category->id }}">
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
            <div class="card border-0 p-4 bg-white shadow-sm">
                <h5 class="fw-bold mb-3 text-dark">Tags</h5>
                <div class="overflow-y-auto" style="max-height: 200px;">
                    @if($tags->count() > 0)
                        @foreach($tags as $tag)
                            <div class="form-check mb-2">
                                <input class="form-check-input" type="checkbox" name="tags[]" value="{{ $tag->id }}" id="tag-{{ $tag->id }}">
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
        </div>
    </div>
</form>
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
</script>
@endsection
