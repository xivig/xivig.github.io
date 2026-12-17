<?php

namespace App\Http\Controllers;

use App\Models\Gallery;
use Illuminate\Http\Request;

class GalleryController extends Controller
{
    public function index(Request $request)
    {
        $activeCategory = trim((string) $request->query('category', ''));
        $search = trim((string) $request->query('q', ''));

        $baseQuery = Gallery::where('status', 'published')
            ->withCount('items')
            ->with(['items' => fn ($q) => $q->limit(4)]);

        $galleryCategories = Gallery::where('status', 'published')
            ->select('category')
            ->distinct()
            ->orderBy('category')
            ->pluck('category');

        if ($activeCategory !== '' && $activeCategory !== 'all') {
            $baseQuery->where('category', $activeCategory);
        }

        if ($search !== '') {
            $baseQuery->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%");
            });
        }

        $galleries = $baseQuery
            ->orderByDesc('is_featured')
            ->latest()
            ->paginate(12)
            ->withQueryString();

        return view('frontend.galleries.index', compact('galleries', 'galleryCategories', 'activeCategory', 'search'));
    }

    public function show(string $slug)
    {
        $gallery = Gallery::where('slug', $slug)
            ->where('status', 'published')
            ->with(['items', 'creator'])
            ->firstOrFail();

        $relatedGalleries = Gallery::where('status', 'published')
            ->where('id', '!=', $gallery->id)
            ->withCount('items')
            ->with(['items' => fn ($q) => $q->limit(1)])
            ->latest()
            ->limit(3)
            ->get();

        return view('frontend.galleries.show', compact('gallery', 'relatedGalleries'));
    }
}
