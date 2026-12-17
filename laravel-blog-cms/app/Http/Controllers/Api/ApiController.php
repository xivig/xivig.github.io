<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\AuthorizesAdminPermissions;
use Illuminate\Http\Request;
use Modules\Blog\Models\Post;
use Modules\Blog\Models\Category;
use Modules\Comment\Models\Comment;
use Modules\Media\Services\MediaService;
use App\Http\Resources\PostResource;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\CommentResource;
use App\Http\Resources\MediaResource;

class ApiController extends Controller
{
    use AuthorizesAdminPermissions;

    /**
     * Get list of published posts.
     */
    public function getPosts(Request $request)
    {
        $query = Post::with(['author', 'categories'])
                     ->where('status', 'published')
                     ->where('visibility', 'public')
                     ->notExpired();

        if ($request->filled('locale')) {
            $query->where('locale', trim((string) $request->query('locale')));
        }

        $posts = $query->latest('published_at')->latest()->paginate(10);

        return PostResource::collection($posts);
    }

    /**
     * Full-text search across published posts (v1).
     */
    public function searchPosts(Request $request)
    {
        $q = trim((string) $request->query('q', ''));
        $locale = trim((string) $request->query('locale', ''));
        $category = trim((string) $request->query('category', ''));

        $filter = function ($builder) use ($locale, $category) {
            $builder->with(['author', 'categories'])
                ->where('status', 'published')
                ->where('visibility', 'public')
                ->notExpired();

            if ($locale !== '') {
                $builder->where('locale', $locale);
            }
            if ($category !== '') {
                $builder->whereHas('categories', fn ($cq) => $cq->where('slug', $category));
            }
        };

        if ($q !== '' && config('scout.driver') !== 'null') {
            $posts = Post::search($q)->query($filter)->paginate(10);
        } else {
            $builder = Post::query();
            $filter($builder);
            if ($q !== '') {
                $builder->where('title', 'like', "%{$q}%");
            }
            $posts = $builder->latest('published_at')->paginate(10);
        }

        return PostResource::collection($posts);
    }

    /**
     * Machine-readable OpenAPI 3.0.3 schema for API v1.
     */
    public function openApiSpec(Request $request)
    {
        return response()->json([
            'openapi' => '3.0.3',
            'info' => [
                'title' => config('app.name', 'XIVIG CMS') . ' REST API',
                'version' => '1.0.0',
                'description' => 'Versioned content, full-text search, comments, and media API protected by per-user/IP rate quotas and Sanctum bearer tokens.',
            ],
            'servers' => [
                ['url' => url('/api/v1'), 'description' => 'Version 1 Production Endpoint'],
            ],
            'paths' => [
                '/posts' => ['get' => ['summary' => 'List published posts', 'responses' => ['200' => ['description' => 'Paginated posts JSON']]]],
                '/posts/{slug}' => ['get' => ['summary' => 'Fetch single post by slug', 'responses' => ['200' => ['description' => 'Post resource']]]],
                '/search' => ['get' => ['summary' => 'Full-text Scout search', 'responses' => ['200' => ['description' => 'Matching posts']]]],
                '/categories' => ['get' => ['summary' => 'List active categories', 'responses' => ['200' => ['description' => 'Categories array']]]],
                '/posts/{postId}/comments' => ['get' => ['summary' => 'List approved post comments', 'responses' => ['200' => ['description' => 'Threaded comments']]]],
                '/user' => ['get' => ['summary' => 'Authenticated Sanctum user profile', 'responses' => ['200' => ['description' => 'User payload']]]],
                '/media' => ['post' => ['summary' => 'Upload media binary (Sanctum)', 'responses' => ['201' => ['description' => 'Created media object']]]],
            ],
        ]);
    }

    /**
     * Get single post detail by slug.
     */
    public function getPost($slug)
    {
        $post = Post::with(['author', 'categories'])
                    ->where('slug', $slug)
                    ->where('status', 'published')
                    ->where('visibility', 'public')
                    ->firstOrFail();

        return new PostResource($post);
    }

    /**
     * Get active categories.
     */
    public function getCategories()
    {
        $categories = Category::where('status', 'active')->orderBy('sort_order')->get();
        return CategoryResource::collection($categories);
    }

    /**
     * Get approved, threaded comments for a post.
     */
    public function getComments($postId)
    {
        $post = Post::where('id', $postId)
            ->where('status', 'published')
            ->where('visibility', 'public')
            ->firstOrFail();

        $comments = Comment::with(['user', 'replies.user'])
                           ->where('post_id', $post->id)
                           ->whereNull('parent_id')
                           ->where('status', 'approved')
                           ->orderBy('created_at', 'desc')
                           ->get();

        return CommentResource::collection($comments);
    }

    /**
     * Get authenticated user profile (Sanctum).
     */
    public function getProfile(Request $request)
    {
        return response()->json([
            'id' => $request->user()->id,
            'name' => $request->user()->name,
            'username' => $request->user()->username,
            'email' => $request->user()->email,
            'roles' => $request->user()->getRoleNames(),
        ]);
    }

    /**
     * Upload media asset via API (Sanctum).
     */
    public function uploadMedia(Request $request, MediaService $mediaService)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to upload media assets.')) {
            return $denied;
        }

        $request->validate([
            'file' => 'required|file|mimes:jpg,jpeg,png,gif,webp,avif,pdf,txt,csv,doc,docx,xls,xlsx,zip,mp4,webm,mp3|max:20480',
        ]);

        try {
            $media = $mediaService->upload($request->file('file'), null, $request->user()->id);
            return new MediaResource($media);
        } catch (\Throwable $e) {
            report($e);

            return response()->json([
                'error' => true,
                'message' => config('app.debug')
                    ? $e->getMessage()
                    : 'Unable to process media upload at this time.',
            ], 500);
        }
    }
}
