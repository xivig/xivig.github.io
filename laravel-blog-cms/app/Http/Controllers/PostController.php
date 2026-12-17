<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use App\Models\User;
use App\Support\AuthorizesAdminPermissions;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Modules\Blog\Models\Category;
use Modules\Blog\Models\Post;
use Modules\Blog\Models\PostEngagement;
use Modules\Blog\Models\Tag;
use Modules\Comment\Models\Comment;
use Modules\Menu\Models\Menu;

class PostController extends Controller
{
    use AuthorizesAdminPermissions;

    /**
     * Show public blog archive / journal listing page.
     */
    public function index(Request $request)
    {
        $search = trim((string) $request->query('search', ''));
        $activeCategory = trim((string) $request->query('category', ''));
        $activeTag = trim((string) $request->query('tag', ''));
        $activeAuthorId = $request->filled('author') ? (int) $request->query('author') : null;

        $baseQuery = Post::with(['author', 'categories', 'tags'])
            ->where('status', 'published')
            ->where('visibility', 'public')
            ->notExpired()
            ->whereNull('deleted_at');

        $allPublishedPosts = (clone $baseQuery)
            ->orderByDesc('featured')
            ->latest('published_at')
            ->latest()
            ->get();

        $featuredPost = $allPublishedPosts->firstWhere('featured', true) ?? $allPublishedPosts->first();
        $totalPostsCount = $allPublishedPosts->count();
        $totalReadingMinutes = (int) $allPublishedPosts->sum('reading_time');

        $filteredQuery = clone $baseQuery;

        if ($activeCategory !== '' && $activeCategory !== 'all') {
            $filteredQuery->whereHas('categories', function ($query) use ($activeCategory) {
                $query->where('slug', $activeCategory);
            });
        }

        if ($activeTag !== '') {
            $filteredQuery->whereHas('tags', function ($query) use ($activeTag) {
                $query->where('slug', $activeTag);
            });
        }

        if ($activeAuthorId) {
            $filteredQuery->where('author_id', $activeAuthorId);
        }

        if ($search !== '') {
            $filteredQuery->where(function ($query) use ($search) {
                $query->where('title', 'like', "%{$search}%")
                    ->orWhere('excerpt', 'like', "%{$search}%")
                    ->orWhere('content', 'like', "%{$search}%")
                    ->orWhereHas('author', function ($authorQuery) use ($search) {
                        $authorQuery->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('categories', function ($categoryQuery) use ($search) {
                        $categoryQuery->where('name', 'like', "%{$search}%");
                    });
            });
        }

        $perPage = Schema::hasTable('settings')
            ? max(1, min(100, (int) Setting::getValue('posts_per_page', 6)))
            : 6;

        $posts = $filteredQuery
            ->orderByDesc('featured')
            ->latest('published_at')
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        $categories = Schema::hasTable('categories')
            ? Category::where('status', 'active')
                ->withCount(['posts' => fn ($query) => $query->where('status', 'published')->whereNull('deleted_at')])
                ->orderBy('name')
                ->get()
            : collect();

        $authorCounts = $allPublishedPosts->groupBy('author_id')->map->count();
        $contributors = User::whereIn('id', $authorCounts->keys()->filter()->values())
            ->get()
            ->map(function ($user) use ($authorCounts, $allPublishedPosts) {
                $user->published_posts_count = (int) ($authorCounts[$user->id] ?? 0);
                $userPosts = $allPublishedPosts->where('author_id', $user->id);
                $user->total_reading_minutes = (int) $userPosts->sum('reading_time');
                $user->top_category = $userPosts->flatMap->categories->first()?->name ?? 'Editorial';
                return $user;
            })
            ->sortByDesc('published_posts_count')
            ->values();

        $activeAuthor = $activeAuthorId ? $contributors->firstWhere('id', $activeAuthorId) : null;

        $menu = Schema::hasTable('menus')
            ? Menu::with(['items.children.page', 'items.children.post', 'items.page', 'items.post'])
                ->where('slug', 'header-navigation')
                ->first()
            : null;
        $menuItems = $menu ? $menu->items : collect();

        return view('blog.index', compact(
            'posts',
            'featuredPost',
            'totalPostsCount',
            'totalReadingMinutes',
            'categories',
            'contributors',
            'search',
            'activeCategory',
            'activeTag',
            'activeAuthorId',
            'activeAuthor',
            'menuItems'
        ));
    }

    /**
     * Show single blog post on frontend.
     */
    public function show(Request $request, $slug)
    {
        // 1. Fetch post with author, categories, tags, and seo
        $post = Post::with(['author.roles', 'categories', 'tags', 'seo'])
                    ->where('slug', $slug)
                    ->where('status', 'published')
                    ->notExpired()
                    ->firstOrFail();

        if ($post->visibility === 'private') {
            $viewer = $request->user();
            $canBypass = $viewer && ($viewer->id === $post->author_id || $this->userHasAdminAccess($request, ['edit any posts', 'publish posts']));
            if (!$canBypass) {
                abort(404);
            }
        } elseif ($post->visibility === 'password') {
            $viewer = $request->user();
            $canBypass = $viewer && ($viewer->id === $post->author_id || $this->userHasAdminAccess($request, ['edit any posts', 'publish posts']));
            $unlocked = $request->hasSession() ? (array) $request->session()->get('unlocked_posts', []) : [];
            $expectedDigest = hash('sha256', (string) $post->password);
            $isUnlocked = !empty($post->password)
                && !empty($unlocked[$post->id])
                && hash_equals($expectedDigest, (string) $unlocked[$post->id]);

            if (!$canBypass && !$isUnlocked) {
                return response()->view('posts.password', compact('post'));
            }
        }

        // 2. Increment views and record unique visitor engagement row
        $post->increment('views');
        $this->recordVisitEngagement($request, $post);

        // 3. Fetch approved root comments (no parent_id)
        $comments = Comment::with(['user', 'replies.user'])
                           ->where('post_id', $post->id)
                           ->whereNull('parent_id')
                           ->where('status', 'approved')
                           ->orderBy('created_at', 'desc')
                           ->get();

        // 4. Fetch related posts (same categories first, falling back to recent posts excluding self)
        $categoryIds = $post->categories->pluck('id');
        $relatedPosts = Post::with(['author', 'categories'])
                            ->whereHas('categories', function ($query) use ($categoryIds) {
                                $query->whereIn('categories.id', $categoryIds);
                            })
                            ->where('id', '!=', $post->id)
                            ->where('status', 'published')
                            ->where('visibility', 'public')
                            ->latest('published_at')
                            ->latest()
                            ->limit(3)
                            ->get();

        if ($relatedPosts->isEmpty()) {
            $relatedPosts = Post::with(['author', 'categories'])
                                ->where('id', '!=', $post->id)
                                ->where('status', 'published')
                                ->where('visibility', 'public')
                                ->latest('published_at')
                                ->latest()
                                ->limit(3)
                                ->get();
        }

        // 5. Fetch header menu items and footer categories
        $menu = Schema::hasTable('menus')
            ? Menu::with(['items.children.page', 'items.children.post', 'items.page', 'items.post'])
                ->where('slug', 'header-navigation')
                ->first()
            : null;
        $menuItems = $menu ? $menu->items : collect();

        $categories = Schema::hasTable('categories')
            ? Category::where('status', 'active')
                ->withCount(['posts' => fn ($query) => $query->where('status', 'published')->whereNull('deleted_at')])
                ->orderBy('name')
                ->get()
            : collect();

        $sidebarTags = Schema::hasTable('tags')
            ? Tag::withCount(['posts' => fn ($query) => $query->where('status', 'published')->whereNull('deleted_at')])
                ->orderByDesc('posts_count')
                ->orderBy('name')
                ->limit(18)
                ->get()
            : collect();

        $likedPostIds = $request->hasSession() ? (array) $request->session()->get('liked_post_ids', []) : [];
        $hasLiked = in_array($post->id, $likedPostIds, true);

        $translations = $post->translation_group
            ? Post::where('translation_group', $post->translation_group)
                ->where('id', '!=', $post->id)
                ->where('status', 'published')
                ->where('visibility', 'public')
                ->notExpired()
                ->get(['id', 'title', 'slug', 'locale'])
            : collect();

        return view('posts.show', compact('post', 'comments', 'relatedPosts', 'menuItems', 'categories', 'sidebarTags', 'hasLiked', 'translations'));
    }

    /**
     * Verify password and authorize session access for a password-protected article.
     */
    public function unlock(Request $request, string $slug)
    {
        $post = Post::where('slug', $slug)
            ->where('status', 'published')
            ->firstOrFail();

        if ($post->visibility !== 'password') {
            return redirect()->route('frontend.posts.show', $post->slug);
        }

        $validated = $request->validate([
            'password' => ['required', 'string'],
        ]);

        if (empty($post->password) || !Hash::check((string) $validated['password'], (string) $post->password)) {
            return back()->withErrors([
                'password' => 'Incorrect password for this protected article.',
            ]);
        }

        $unlocked = (array) $request->session()->get('unlocked_posts', []);
        $unlocked[$post->id] = hash('sha256', (string) $post->password);
        $request->session()->put('unlocked_posts', $unlocked);

        return redirect()->route('frontend.posts.show', $post->slug);
    }

    /**
     * Record reader engagement telemetry (active read time and max scroll depth).
     */
    public function trackEngagement(Request $request, string $slug)
    {
        if (!Schema::hasTable('post_engagements')) {
            return response()->json(['status' => 'skipped'], 200);
        }

        $post = Post::where('slug', $slug)
            ->where('status', 'published')
            ->where('visibility', 'public')
            ->firstOrFail();

        $validator = Validator::make($request->all(), [
            'read_seconds' => ['required', 'integer', 'min:0', 'max:7200'],
            'scroll_depth' => ['required', 'integer', 'min:0', 'max:100'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => $validator->errors()->first() ?: 'Invalid engagement payload.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $validated = $validator->validated();
        $visitorHash = $this->resolveVisitorHash($request);

        $engagement = PostEngagement::firstOrNew([
            'post_id' => $post->id,
            'visitor_hash' => $visitorHash,
        ]);

        $engagement->user_id = $request->user()?->id ?? $engagement->user_id;
        $engagement->read_seconds = max((int) ($engagement->read_seconds ?? 0), (int) $validated['read_seconds']);
        $engagement->max_scroll_depth = max((int) ($engagement->max_scroll_depth ?? 0), (int) $validated['scroll_depth']);
        $engagement->last_engaged_at = now();
        $engagement->save();

        $stats = PostEngagement::where('post_id', $post->id)
            ->selectRaw('COUNT(*) as unique_visitors, COALESCE(AVG(read_seconds), 0) as avg_read_seconds, COALESCE(AVG(max_scroll_depth), 0) as avg_scroll_depth')
            ->first();

        return response()->json([
            'status' => 'ok',
            'unique_visitors' => (int) ($stats->unique_visitors ?? 0),
            'avg_read_seconds' => (int) round((float) ($stats->avg_read_seconds ?? 0)),
            'avg_scroll_depth' => (int) round((float) ($stats->avg_scroll_depth ?? 0)),
        ]);
    }

    /**
     * Toggle a visitor like on a published post and persist session state.
     */
    public function toggleLike(Request $request, string $slug)
    {
        $post = Post::where('slug', $slug)
            ->where('status', 'published')
            ->where('visibility', 'public')
            ->firstOrFail();

        $likedIds = $request->hasSession() ? (array) $request->session()->get('liked_post_ids', []) : [];
        $alreadyLiked = in_array($post->id, $likedIds, true);

        if ($alreadyLiked) {
            $likedIds = array_values(array_filter($likedIds, fn ($id) => (int) $id !== (int) $post->id));
            if ((int) $post->likes > 0) {
                $post->decrement('likes');
            }
            $liked = false;
        } else {
            $likedIds[] = $post->id;
            $post->increment('likes');
            $liked = true;
        }

        if ($request->hasSession()) {
            $request->session()->put('liked_post_ids', array_values(array_unique($likedIds)));
        }

        return response()->json([
            'status' => 'ok',
            'liked' => $liked,
            'likes' => (int) $post->fresh()->likes,
        ]);
    }

    /**
     * Increment share counter when a reader clicks a social share action.
     */
    public function trackShare(Request $request, string $slug)
    {
        $post = Post::where('slug', $slug)
            ->where('status', 'published')
            ->where('visibility', 'public')
            ->firstOrFail();

        $post->increment('shares');

        return response()->json([
            'status' => 'ok',
            'shares' => (int) $post->fresh()->shares,
        ]);
    }

    protected function recordVisitEngagement(Request $request, Post $post): void
    {
        if (!Schema::hasTable('post_engagements')) {
            return;
        }

        $visitorHash = $this->resolveVisitorHash($request);
        $engagement = PostEngagement::firstOrNew([
            'post_id' => $post->id,
            'visitor_hash' => $visitorHash,
        ]);

        if (!$engagement->exists) {
            $engagement->read_seconds = 0;
            $engagement->max_scroll_depth = 0;
        }

        $refererHeader = trim((string) $request->headers->get('referer', ''));
        $referrerHost = $refererHeader !== '' ? strtolower((string) parse_url($refererHeader, PHP_URL_HOST)) : '';
        if ($referrerHost !== '' && Schema::hasColumn('post_engagements', 'referrer_host') && empty($engagement->referrer_host)) {
            $engagement->referrer_host = Str::limit($referrerHost, 120, '');
        }

        $utmSource = trim((string) $request->query('utm_source', ''));
        if ($utmSource !== '' && Schema::hasColumn('post_engagements', 'utm_source') && empty($engagement->utm_source)) {
            $engagement->utm_source = Str::limit(preg_replace('/[^A-Za-z0-9._-]/', '', $utmSource), 80, '');
        }

        $engagement->user_id = $request->user()?->id ?? $engagement->user_id;
        $engagement->last_engaged_at = now();
        $engagement->save();
    }

    protected function resolveVisitorHash(Request $request): string
    {
        if ($request->user()) {
            return hash('sha256', 'user:' . $request->user()->id);
        }

        if ($request->hasSession()) {
            $uid = $request->session()->get('cms_visitor_uid');
            if (!$uid) {
                $uid = 'guest:' . ($request->ip() ?? '0.0.0.0') . '|' . substr((string) $request->userAgent(), 0, 120) . '|' . $request->session()->getId();
                $request->session()->put('cms_visitor_uid', $uid);
            }

            return hash('sha256', (string) $uid);
        }

        return hash('sha256', 'guest:' . ($request->ip() ?? '0.0.0.0') . '|' . substr((string) $request->userAgent(), 0, 120));
    }
}
