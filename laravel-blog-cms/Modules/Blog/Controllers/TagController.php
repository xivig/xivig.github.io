<?php

namespace Modules\Blog\Controllers;

use App\Http\Controllers\Controller;
use App\Support\AuthorizesAdminPermissions;
use Illuminate\Http\Request;
use Modules\Blog\Models\Tag;
use Illuminate\Support\Str;

class TagController extends Controller
{
    use AuthorizesAdminPermissions;

    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage tags'], 'You do not have permission to manage tags.')) {
            return $denied;
        }

        $view = $request->query('view') === 'trash' ? 'trash' : 'active';
        $tags = ($view === 'trash' ? Tag::onlyTrashed() : Tag::query())
            ->latest()
            ->paginate(20)
            ->withQueryString();
        $activeCount = Tag::count();
        $trashCount = Tag::onlyTrashed()->count();

        return view('admin.tags.index', compact('tags', 'view', 'activeCount', 'trashCount'));
    }

    public function store(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage tags'], 'You do not have permission to manage tags.')) {
            return $denied;
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255',
            'description' => 'nullable|string',
        ]);

        $slug = $this->resolveUniqueSlug($request->slug ?: $request->name);

        Tag::create([
            'name' => $request->name,
            'slug' => $slug,
            'description' => $request->description,
        ]);

        return back()->with('success', 'Tag created successfully.');
    }

    public function update(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage tags'], 'You do not have permission to manage tags.')) {
            return $denied;
        }

        $tag = Tag::findOrFail($id);

        $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255',
            'description' => 'nullable|string',
        ]);

        $slug = $this->resolveUniqueSlug($request->slug ?: $request->name, (int) $tag->id);

        $tag->update([
            'name' => $request->name,
            'slug' => $slug,
            'description' => $request->description,
        ]);

        return back()->with('success', 'Tag updated successfully.');
    }

    public function destroy(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage tags'], 'You do not have permission to manage tags.')) {
            return $denied;
        }

        $tag = Tag::findOrFail($id);
        $tag->delete();

        return back()->with('success', 'Tag moved to Trash.');
    }

    public function restore(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage tags'], 'You do not have permission to restore tags.')) {
            return $denied;
        }

        $tag = Tag::onlyTrashed()->findOrFail($id);
        $tag->restore();

        return redirect()->route('admin.tags.index', ['view' => 'trash'])->with('success', 'Tag restored successfully.');
    }

    public function forceDelete(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage tags'], 'You do not have permission to permanently delete tags.')) {
            return $denied;
        }

        $tag = Tag::onlyTrashed()->findOrFail($id);
        $tag->forceDelete();

        return redirect()->route('admin.tags.index', ['view' => 'trash'])->with('success', 'Tag permanently deleted.');
    }

    protected function resolveUniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'tag';
        $candidate = $base;
        $suffix = 2;

        while (
            Tag::withTrashed()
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
