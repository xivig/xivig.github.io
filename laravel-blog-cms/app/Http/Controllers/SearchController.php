<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schema;
use Modules\Blog\Models\Category;
use Modules\Blog\Models\Post;
use Modules\Blog\Models\Tag;

class SearchController extends Controller
{
    public function index(Request $request)
    {
        $query = trim((string) $request->query('q', $request->query('search', '')));
        $categorySlug = trim((string) $request->query('category', ''));
        $tagSlug = trim((string) $request->query('tag', ''));
        $locale = trim((string) $request->query('locale', ''));
        $authorId = $request->filled('author') ? (int) $request->query('author') : null;
        $dateFrom = trim((string) $request->query('date_from', ''));
        $dateTo = trim((string) $request->query('date_to', ''));
        $sort = trim((string) $request->query('sort', 'latest'));

        $baseFilter = function ($q) use ($categorySlug, $tagSlug, $locale, $authorId, $dateFrom, $dateTo) {
            $q->with(['author', 'categories', 'tags'])
                ->where('status', 'published')
                ->where('visibility', 'public')
                ->notExpired();

            if ($categorySlug !== '') {
                $q->whereHas('categories', fn ($cq) => $cq->where('slug', $categorySlug));
            }
            if ($tagSlug !== '') {
                $q->whereHas('tags', fn ($tq) => $tq->where('slug', $tagSlug));
            }
            if ($locale !== '') {
                $q->where('locale', $locale);
            }
            if (!empty($authorId)) {
                $q->where('author_id', $authorId);
            }
            if ($dateFrom !== '') {
                $q->whereDate('published_at', '>=', $dateFrom);
            }
            if ($dateTo !== '') {
                $q->whereDate('published_at', '<=', $dateTo);
            }
        };

        if ($query !== '' && config('scout.driver') !== 'null') {
            $scoutBuilder = Post::search($query)->query(function ($q) use ($baseFilter, $sort) {
                $baseFilter($q);
                if ($sort === 'popular' || $sort === 'views') {
                    $q->orderByDesc('views');
                } else {
                    $q->latest('published_at');
                }
            });
            $posts = $scoutBuilder->paginate(9)->withQueryString();
        } else {
            $builder = Post::query();
            $baseFilter($builder);

            if ($query !== '') {
                $builder->where(function ($sub) use ($query) {
                    $sub->where('title', 'like', "%{$query}%")
                        ->orWhere('excerpt', 'like', "%{$query}%")
                        ->orWhere('content', 'like', "%{$query}%");
                });
            }

            if ($sort === 'popular' || $sort === 'views') {
                $builder->orderByDesc('views');
            } else {
                $builder->latest('published_at');
            }

            $posts = $builder->paginate(9)->withQueryString();
        }

        $categories = Schema::hasTable('categories')
            ? Category::where('status', 'active')->orderBy('name')->get(['id', 'name', 'slug'])
            : collect();
        $tags = Schema::hasTable('tags')
            ? Tag::orderBy('name')->get(['id', 'name', 'slug'])
            : collect();
        $authors = Schema::hasTable('users')
            ? User::whereIn('id', Post::where('status', 'published')->select('author_id'))->orderBy('name')->get(['id', 'name'])
            : collect();
        $availableLocales = Schema::hasColumn('posts', 'locale')
            ? Post::where('status', 'published')->distinct()->pluck('locale')->filter()->values()
            : collect(['en']);

        return view('frontend.search.index', compact(
            'posts',
            'query',
            'categorySlug',
            'tagSlug',
            'locale',
            'authorId',
            'dateFrom',
            'dateTo',
            'sort',
            'categories',
            'tags',
            'authors',
            'availableLocales'
        ));
    }

    public function reindex(Request $request)
    {
        $user = $request->user();
        if (!$user || (!$user->hasAnyRole(['Super Admin', 'Admin', 'Editor']) && !$user->can('edit any posts'))) {
            abort(403, 'You do not have permission to trigger search indexing.');
        }

        Artisan::call('scout:import', ['model' => Post::class]);

        return back()->with('success', 'Full-text search index refreshed cleanly.');
    }
}
