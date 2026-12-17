<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Gallery;
use App\Support\AuthorizesAdminPermissions;
use App\Support\HtmlSanitizer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Modules\Media\Models\Media;

class GalleryController extends Controller
{
    use AuthorizesAdminPermissions;

    public const CATEGORIES = [
        'UI Design',
        'Web Apps',
        'Branding',
        'Photography',
        'Editorial',
        'Product Showcase',
    ];

    public const LAYOUTS = [
        'grid' => 'Grid Showcase',
        'masonry' => 'Masonry Stagger',
        'carousel' => 'Interactive Slider',
    ];

    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to manage galleries.')) {
            return $denied;
        }

        $view = $request->query('view', 'active') === 'trash' ? 'trash' : 'active';
        $search = trim((string) $request->query('search', ''));
        $statusFilter = trim((string) $request->query('status', ''));

        $query = $view === 'trash' ? Gallery::onlyTrashed() : Gallery::query();
        $query->withCount('items')->with(['items' => fn ($q) => $q->limit(3), 'creator']);

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%");
            });
        }

        if ($view === 'active' && in_array($statusFilter, ['published', 'draft'], true)) {
            $query->where('status', $statusFilter);
        }

        $galleries = $query->latest()->paginate(15)->withQueryString();
        $activeCount = Gallery::count();
        $trashCount = Gallery::onlyTrashed()->count();

        return view('admin.galleries.index', compact(
            'galleries',
            'view',
            'search',
            'statusFilter',
            'activeCount',
            'trashCount'
        ));
    }

    public function create(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to create galleries.')) {
            return $denied;
        }

        $categories = self::CATEGORIES;
        $layouts = self::LAYOUTS;
        $mediaImages = Media::where('mime_type', 'like', 'image/%')->latest()->limit(36)->get();

        return view('admin.galleries.create', compact('categories', 'layouts', 'mediaImages'));
    }

    public function store(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to create galleries.')) {
            return $denied;
        }

        $validated = $this->validateGalleryPayload($request);
        $slugSource = trim((string) ($validated['slug'] ?? '')) !== '' ? $validated['slug'] : $validated['title'];
        $slug = Gallery::generateUniqueSlug($slugSource);

        $gallery = DB::transaction(function () use ($request, $validated, $slug) {
            $items = $this->normalizeItems($validated['items'] ?? []);
            $coverImage = $this->sanitizeOptionalUrl($validated['cover_image'] ?? null)
                ?: ($items[0]['image_url'] ?? null);

            $gallery = Gallery::create([
                'title' => $validated['title'],
                'slug' => $slug,
                'description' => $validated['description'] ?? null,
                'category' => $validated['category'],
                'layout' => $validated['layout'],
                'cover_image' => $coverImage,
                'status' => $validated['status'],
                'is_featured' => $request->boolean('is_featured'),
                'created_by' => $request->user()?->id,
            ]);

            foreach ($items as $index => $item) {
                $gallery->items()->create([
                    'media_id' => $item['media_id'],
                    'image_url' => $item['image_url'],
                    'title' => $item['title'],
                    'caption' => $item['caption'],
                    'link_url' => $item['link_url'],
                    'sort_order' => $index,
                ]);
            }

            return $gallery;
        });

        return redirect()
            ->route('admin.galleries.edit', $gallery->id)
            ->with('success', 'Gallery "' . $gallery->title . '" created with ' . $gallery->items()->count() . ' asset(s).');
    }

    public function show(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to preview galleries.')) {
            return $denied;
        }

        $gallery = Gallery::withTrashed()->with(['items', 'creator'])->findOrFail($id);

        return view('admin.galleries.show', compact('gallery'));
    }

    public function edit(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to edit galleries.')) {
            return $denied;
        }

        $gallery = Gallery::with('items')->findOrFail($id);
        $categories = self::CATEGORIES;
        $layouts = self::LAYOUTS;
        $mediaImages = Media::where('mime_type', 'like', 'image/%')->latest()->limit(36)->get();

        return view('admin.galleries.edit', compact('gallery', 'categories', 'layouts', 'mediaImages'));
    }

    public function update(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to edit galleries.')) {
            return $denied;
        }

        $gallery = Gallery::findOrFail($id);
        $validated = $this->validateGalleryPayload($request);
        $slugSource = trim((string) ($validated['slug'] ?? '')) !== '' ? $validated['slug'] : $validated['title'];
        $slug = Gallery::generateUniqueSlug(Str::slug($slugSource) ?: $validated['title'], $gallery->id);

        DB::transaction(function () use ($request, $gallery, $validated, $slug) {
            $items = $this->normalizeItems($validated['items'] ?? []);
            $coverImage = $this->sanitizeOptionalUrl($validated['cover_image'] ?? null)
                ?: ($items[0]['image_url'] ?? null);

            $gallery->update([
                'title' => $validated['title'],
                'slug' => $slug,
                'description' => $validated['description'] ?? null,
                'category' => $validated['category'],
                'layout' => $validated['layout'],
                'cover_image' => $coverImage,
                'status' => $validated['status'],
                'is_featured' => $request->boolean('is_featured'),
            ]);

            $gallery->items()->delete();
            foreach ($items as $index => $item) {
                $gallery->items()->create([
                    'media_id' => $item['media_id'],
                    'image_url' => $item['image_url'],
                    'title' => $item['title'],
                    'caption' => $item['caption'],
                    'link_url' => $item['link_url'],
                    'sort_order' => $index,
                ]);
            }
        });

        return redirect()
            ->route('admin.galleries.edit', $gallery->id)
            ->with('success', 'Gallery "' . $gallery->title . '" updated successfully.');
    }

    public function destroy(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to delete galleries.')) {
            return $denied;
        }

        $gallery = Gallery::findOrFail($id);
        $gallery->delete();

        return redirect()
            ->route('admin.galleries.index')
            ->with('success', 'Gallery "' . $gallery->title . '" moved to Trash.');
    }

    public function restore(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to restore galleries.')) {
            return $denied;
        }

        $gallery = Gallery::onlyTrashed()->findOrFail($id);
        $gallery->restore();

        return redirect()
            ->route('admin.galleries.index', ['view' => 'trash'])
            ->with('success', 'Gallery "' . $gallery->title . '" restored.');
    }

    public function forceDelete(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to permanently delete galleries.')) {
            return $denied;
        }

        $gallery = Gallery::onlyTrashed()->findOrFail($id);
        $title = $gallery->title;
        $gallery->forceDelete();

        return redirect()
            ->route('admin.galleries.index', ['view' => 'trash'])
            ->with('success', 'Gallery "' . $title . '" permanently deleted.');
    }

    public function bulk(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to perform bulk gallery actions.')) {
            return $denied;
        }

        $validated = $request->validate([
            'action' => ['required', 'in:publish,draft,delete,restore,force_delete'],
            'gallery_ids' => ['required', 'array', 'min:1'],
            'gallery_ids.*' => ['integer'],
        ]);

        $ids = $validated['gallery_ids'];
        $action = $validated['action'];

        match ($action) {
            'publish' => Gallery::whereIn('id', $ids)->update(['status' => 'published']),
            'draft' => Gallery::whereIn('id', $ids)->update(['status' => 'draft']),
            'delete' => Gallery::whereIn('id', $ids)->get()->each->delete(),
            'restore' => Gallery::onlyTrashed()->whereIn('id', $ids)->get()->each->restore(),
            'force_delete' => Gallery::onlyTrashed()->whereIn('id', $ids)->get()->each->forceDelete(),
        };

        return back()->with('success', 'Bulk gallery action completed.');
    }

    /**
     * @return array<string, mixed>
     */
    protected function validateGalleryPayload(Request $request): array
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'category' => ['required', 'string', 'max:80'],
            'layout' => ['required', 'in:grid,masonry,carousel'],
            'cover_image' => ['nullable', 'string', 'max:500'],
            'status' => ['required', 'in:published,draft'],
            'is_featured' => ['nullable', 'boolean'],
            'items' => ['nullable', 'array'],
            'items.*.media_id' => ['nullable', 'integer', 'exists:media,id'],
            'items.*.image_url' => ['required', 'string', 'max:500'],
            'items.*.title' => ['nullable', 'string', 'max:255'],
            'items.*.caption' => ['nullable', 'string', 'max:1000'],
            'items.*.link_url' => ['nullable', 'string', 'max:500'],
        ]);

        if (!empty($validated['cover_image']) && !HtmlSanitizer::isSafeUrl($validated['cover_image'])) {
            throw ValidationException::withMessages(['cover_image' => 'Cover image URL must be a safe http(s) or relative path.']);
        }

        return $validated;
    }

    /**
     * @param  array<int, array<string, mixed>>  $rawItems
     * @return array<int, array<string, mixed>>
     */
    protected function normalizeItems(array $rawItems): array
    {
        $clean = [];
        foreach ($rawItems as $item) {
            $imgUrl = trim((string) ($item['image_url'] ?? ''));
            if ($imgUrl === '' || !HtmlSanitizer::isSafeUrl($imgUrl)) {
                continue;
            }

            $linkUrl = $this->sanitizeOptionalUrl($item['link_url'] ?? null);
            $clean[] = [
                'media_id' => !empty($item['media_id']) ? (int) $item['media_id'] : null,
                'image_url' => $imgUrl,
                'title' => filled($item['title'] ?? null) ? trim((string) $item['title']) : null,
                'caption' => filled($item['caption'] ?? null) ? trim((string) $item['caption']) : null,
                'link_url' => $linkUrl,
            ];
        }

        return $clean;
    }

    protected function sanitizeOptionalUrl(?string $url): ?string
    {
        $trimmed = trim((string) ($url ?? ''));
        if ($trimmed === '' || !HtmlSanitizer::isSafeUrl($trimmed)) {
            return null;
        }

        return $trimmed;
    }
}
