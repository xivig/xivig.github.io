<?php

namespace Modules\Blog\Controllers;

use App\Http\Controllers\Controller;
use App\Support\AuthorizesAdminPermissions;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Modules\Blog\Models\Category;
use Illuminate\Support\Str;

class CategoryController extends Controller
{
    use AuthorizesAdminPermissions;

    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage categories'], 'You do not have permission to manage categories.')) {
            return $denied;
        }

        $view = $request->query('view') === 'trash' ? 'trash' : 'active';
        $categories = ($view === 'trash' ? Category::onlyTrashed() : Category::query())
            ->with('parent')
            ->orderBy('sort_order')
            ->get();
        // Load parent choices (flat list)
        $parentCategories = Category::whereNull('parent_id')->orderBy('name')->get();
        $activeCount = Category::count();
        $trashCount = Category::onlyTrashed()->count();

        return view('admin.categories.index', compact('categories', 'parentCategories', 'view', 'activeCount', 'trashCount'));
    }

    public function store(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage categories'], 'You do not have permission to manage categories.')) {
            return $denied;
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255',
            'parent_id' => 'nullable|exists:categories,id',
            'description' => 'nullable|string',
            'sort_order' => 'nullable|integer',
        ]);

        $slug = $this->resolveUniqueSlug($request->slug ?: $request->name);

        Category::create([
            'name' => $request->name,
            'slug' => $slug,
            'parent_id' => $request->parent_id,
            'description' => $request->description,
            'sort_order' => $request->sort_order ?? 0,
        ]);

        return back()->with('success', 'Category created successfully.');
    }

    public function update(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage categories'], 'You do not have permission to manage categories.')) {
            return $denied;
        }

        $category = Category::findOrFail($id);

        $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255',
            'parent_id' => ['nullable', 'exists:categories,id', Rule::notIn([(int) $id])],
            'description' => 'nullable|string',
            'sort_order' => 'nullable|integer',
            'status' => 'required|in:active,inactive',
        ]);

        $slug = $this->resolveUniqueSlug($request->slug ?: $request->name, (int) $category->id);

        $category->update([
            'name' => $request->name,
            'slug' => $slug,
            'parent_id' => $request->parent_id,
            'description' => $request->description,
            'sort_order' => $request->sort_order ?? 0,
            'status' => $request->status,
        ]);

        return back()->with('success', 'Category updated successfully.');
    }

    public function destroy(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage categories'], 'You do not have permission to manage categories.')) {
            return $denied;
        }

        $category = Category::findOrFail($id);
        $category->delete();

        return back()->with('success', 'Category moved to Trash.');
    }

    public function restore(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage categories'], 'You do not have permission to restore categories.')) {
            return $denied;
        }

        $category = Category::onlyTrashed()->findOrFail($id);
        $category->restore();

        return redirect()->route('admin.categories.index', ['view' => 'trash'])->with('success', 'Category restored successfully.');
    }

    public function forceDelete(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage categories'], 'You do not have permission to permanently delete categories.')) {
            return $denied;
        }

        $category = Category::onlyTrashed()->findOrFail($id);
        Category::withTrashed()->where('parent_id', $id)->update(['parent_id' => $category->parent_id]);
        $category->forceDelete();

        return redirect()->route('admin.categories.index', ['view' => 'trash'])->with('success', 'Category permanently deleted.');
    }

    protected function resolveUniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'category';
        $candidate = $base;
        $suffix = 2;

        while (
            Category::withTrashed()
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
