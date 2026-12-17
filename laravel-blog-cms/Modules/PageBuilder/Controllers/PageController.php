<?php

namespace Modules\PageBuilder\Controllers;

use App\Http\Controllers\Controller;
use App\Support\AuthorizesAdminPermissions;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Modules\PageBuilder\Models\Page;
use Modules\SEO\Models\SEO;
use Illuminate\Support\Str;

class PageController extends Controller
{
    use AuthorizesAdminPermissions;

    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage pages'], 'You do not have permission to manage pages.')) {
            return $denied;
        }

        $view = $request->query('view') === 'trash' ? 'trash' : 'active';
        $query = $view === 'trash' ? Page::onlyTrashed() : Page::query();
        $pages = $query->with('author')->latest()->paginate(15)->withQueryString();
        $activeCount = Page::count();
        $trashCount = Page::onlyTrashed()->count();

        return view('admin.pages.index', compact('pages', 'view', 'activeCount', 'trashCount'));
    }

    public function create(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage pages'], 'You do not have permission to create pages.')) {
            return $denied;
        }

        return view('admin.pages.create');
    }

    public function store(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage pages'], 'You do not have permission to create pages.')) {
            return $denied;
        }

        $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255',
            'layout' => 'required|string|max:255',
            'content_json' => 'required|json',
            'status' => 'required|in:draft,published',
            'template' => 'nullable|string|max:255',
            'featured_image' => 'nullable|string',
        ]);

        $slug = $this->resolveUniqueSlug($request->slug ?: $request->title);

        DB::transaction(function () use ($request, $slug) {
            $page = Page::create([
                'title' => $request->title,
                'slug' => $slug,
                'layout' => $request->layout,
                'content_json' => json_decode($request->content_json, true),
                'status' => $request->status,
                'template' => $request->template ?? 'default',
                'featured_image' => $request->featured_image,
                'author_id' => auth()->id(),
                'published_at' => $request->status === 'published' ? now() : null,
            ]);

            SEO::create([
                'model_type' => Page::class,
                'model_id' => $page->id,
                'meta_title' => $request->input('meta_title') ?? $page->title,
                'meta_description' => $request->input('meta_description') ?? 'Page view: ' . $page->title,
                'keywords' => $request->input('keywords'),
                'canonical' => $request->input('canonical'),
                'og_image' => $page->featured_image,
            ]);
        });

        return redirect()->route('admin.pages.index')->with('success', 'Page created successfully.');
    }

    public function edit(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage pages'], 'You do not have permission to edit pages.')) {
            return $denied;
        }

        $page = Page::with('seo')->findOrFail($id);
        return view('admin.pages.edit', compact('page'));
    }

    public function update(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage pages'], 'You do not have permission to update pages.')) {
            return $denied;
        }

        $page = Page::findOrFail($id);

        $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255',
            'layout' => 'required|string|max:255',
            'content_json' => 'required|json',
            'status' => 'required|in:draft,published',
            'template' => 'nullable|string|max:255',
            'featured_image' => 'nullable|string',
        ]);

        $publishedAt = $page->published_at;
        if ($request->status === 'published' && !$publishedAt) {
            $publishedAt = now();
        } elseif ($request->status === 'draft') {
            $publishedAt = null;
        }

        $slug = $this->resolveUniqueSlug($request->slug ?: $request->title, (int) $page->id);

        DB::transaction(function () use ($request, $page, $slug, $publishedAt) {
            $page->update([
                'title' => $request->title,
                'slug' => $slug,
                'layout' => $request->layout,
                'content_json' => json_decode($request->content_json, true),
                'status' => $request->status,
                'template' => $request->template ?? 'default',
                'featured_image' => $request->featured_image,
                'published_at' => $publishedAt,
            ]);

            $seo = SEO::firstOrNew([
                'model_type' => Page::class,
                'model_id' => $page->id,
            ]);

            $seo->fill([
                'meta_title' => $request->input('meta_title') ?? $page->title,
                'meta_description' => $request->input('meta_description') ?? 'Page view: ' . $page->title,
                'keywords' => $request->input('keywords'),
                'canonical' => $request->input('canonical'),
                'og_image' => $page->featured_image,
            ])->save();
        });

        return redirect()->route('admin.pages.index')->with('success', 'Page updated successfully.');
    }

    public function destroy(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage pages'], 'You do not have permission to delete pages.')) {
            return $denied;
        }

        $page = Page::findOrFail($id);
        $page->delete();

        return back()->with('success', 'Page moved to Trash.');
    }

    public function restore(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage pages'], 'You do not have permission to restore pages.')) {
            return $denied;
        }

        $page = Page::onlyTrashed()->findOrFail($id);
        $page->restore();

        return redirect()->route('admin.pages.index', ['view' => 'trash'])->with('success', 'Page restored successfully.');
    }

    public function forceDelete(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage pages'], 'You do not have permission to permanently delete pages.')) {
            return $denied;
        }

        $page = Page::onlyTrashed()->findOrFail($id);
        SEO::where('model_type', Page::class)->where('model_id', $page->id)->delete();
        $page->forceDelete();

        return redirect()->route('admin.pages.index', ['view' => 'trash'])->with('success', 'Page permanently deleted.');
    }

    /**
     * Export a dynamic page structure and SEO definition as reusable JSON template.
     */
    public function export(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage pages'], 'You do not have permission to export pages.')) {
            return $denied;
        }

        $page = Page::with('seo')->findOrFail($id);

        $payload = [
            'schema' => 'xivig-page-template-v1',
            'title' => $page->title,
            'layout' => $page->layout,
            'template' => $page->template,
            'content_json' => $page->content_json,
            'featured_image' => $page->featured_image,
            'seo' => [
                'meta_title' => $page->seo?->meta_title,
                'meta_description' => $page->seo?->meta_description,
                'keywords' => $page->seo?->keywords,
            ],
        ];

        return response()->json($payload, 200, [
            'Content-Disposition' => 'attachment; filename="' . Str::slug($page->title ?: 'page') . '-template.json"',
        ]);
    }

    /**
     * Import a reusable page JSON template into a new draft page.
     */
    public function import(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage pages'], 'You do not have permission to import pages.')) {
            return $denied;
        }

        $rawJson = trim((string) $request->input('template_json', ''));
        if ($request->hasFile('template_file')) {
            $request->validate([
                'template_file' => ['file', 'mimetypes:application/json,text/plain', 'max:2048'],
            ]);
            $rawJson = trim((string) file_get_contents($request->file('template_file')->getRealPath()));
        } else {
            $request->validate([
                'template_json' => ['required', 'json'],
            ]);
        }

        $decoded = json_decode($rawJson, true);
        if (!is_array($decoded) || empty($decoded['title']) || !isset($decoded['content_json']) || !is_array($decoded['content_json'])) {
            return back()->withErrors(['template_json' => 'Invalid page template JSON payload.']);
        }

        $title = Str::limit(trim((string) $decoded['title']), 240, '');
        $page = Page::create([
            'title' => $title . ' (Imported)',
            'slug' => $this->resolveUniqueSlug($title . '-imported'),
            'layout' => (string) ($decoded['layout'] ?? 'default'),
            'template' => (string) ($decoded['template'] ?? 'default'),
            'content_json' => $decoded['content_json'],
            'featured_image' => $decoded['featured_image'] ?? null,
            'status' => 'draft',
            'author_id' => $request->user()->id,
        ]);

        if (!empty($decoded['seo']) && is_array($decoded['seo'])) {
            SEO::create([
                'model_type' => Page::class,
                'model_id' => $page->id,
                'meta_title' => $decoded['seo']['meta_title'] ?? $page->title,
                'meta_description' => $decoded['seo']['meta_description'] ?? null,
                'keywords' => $decoded['seo']['keywords'] ?? null,
            ]);
        }

        return redirect()->route('admin.pages.edit', $page->id)->with('success', 'Page template imported as draft.');
    }

    protected function resolveUniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'page';
        $candidate = $base;
        $suffix = 2;

        while (
            Page::withTrashed()
                ->where('slug', $candidate)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $candidate = "{$base}-{$suffix}";
            $suffix++;
        }

        return $candidate;
    }
}
