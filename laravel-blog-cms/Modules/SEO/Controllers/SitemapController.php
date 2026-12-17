<?php

namespace Modules\SEO\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Gallery;
use Illuminate\Http\Request;
use Modules\Blog\Models\Post;
use Modules\PageBuilder\Models\Page;
use Spatie\Sitemap\Sitemap;
use Spatie\Sitemap\Tags\Url;
use Illuminate\Support\Facades\Schema;
use App\Models\Setting;
use Response;

class SitemapController extends Controller
{
    /**
     * Generate main XML sitemap.
     */
    public function index(Request $request)
    {
        $sitemap = Sitemap::create();

        // Add home & archive entry points
        $sitemap->add(Url::create('/')
            ->setPriority(1.0)
            ->setChangeFrequency(Url::CHANGE_FREQUENCY_DAILY));

        $sitemap->add(Url::create('/blog')
            ->setPriority(0.9)
            ->setChangeFrequency(Url::CHANGE_FREQUENCY_DAILY));

        $sitemap->add(Url::create('/features')
            ->setPriority(0.8)
            ->setChangeFrequency(Url::CHANGE_FREQUENCY_WEEKLY));

        $sitemap->add(Url::create('/showcase')
            ->setPriority(0.8)
            ->setChangeFrequency(Url::CHANGE_FREQUENCY_WEEKLY));

        $sitemap->add(Url::create('/learning-paths')
            ->setPriority(0.8)
            ->setChangeFrequency(Url::CHANGE_FREQUENCY_WEEKLY));

        $sitemap->add(Url::create('/instructors')
            ->setPriority(0.7)
            ->setChangeFrequency(Url::CHANGE_FREQUENCY_WEEKLY));

        $sitemap->add(Url::create('/docs')
            ->setPriority(0.8)
            ->setChangeFrequency(Url::CHANGE_FREQUENCY_WEEKLY));

        // Add published public posts
        Post::where('status', 'published')
            ->where('visibility', 'public')
            ->whereNull('deleted_at')
            ->get()
            ->each(function (Post $post) use ($sitemap) {
                $sitemap->add(Url::create('/posts/' . $post->slug)
                    ->setLastModificationDate($post->updated_at)
                    ->setPriority(0.8)
                    ->setChangeFrequency(Url::CHANGE_FREQUENCY_WEEKLY));
            });

        // Add published pages
        Page::where('status', 'published')
            ->get()
            ->each(function (Page $page) use ($sitemap) {
                $sitemap->add(Url::create('/' . $page->slug)
                    ->setLastModificationDate($page->updated_at)
                    ->setPriority(0.6)
                    ->setChangeFrequency(Url::CHANGE_FREQUENCY_MONTHLY));
            });

        // Add published galleries
        if (Schema::hasTable('galleries')) {
            $sitemap->add(Url::create('/galleries')
                ->setPriority(0.7)
                ->setChangeFrequency(Url::CHANGE_FREQUENCY_WEEKLY));

            Gallery::where('status', 'published')
                ->whereNull('deleted_at')
                ->get()
                ->each(function (Gallery $gallery) use ($sitemap) {
                    $sitemap->add(Url::create('/galleries/' . $gallery->slug)
                        ->setLastModificationDate($gallery->updated_at)
                        ->setPriority(0.6)
                        ->setChangeFrequency(Url::CHANGE_FREQUENCY_MONTHLY));
                });
        }

        return $sitemap->toResponse($request);
    }

    /**
     * Generate dynamic RSS feed.
     */
    public function rss()
    {
        $posts = Post::where('status', 'published')
                     ->where('visibility', 'public')
                     ->whereNull('deleted_at')
                     ->latest()
                     ->take(20)
                     ->get();

        $content = view('seo::rss', compact('posts'))->render();

        return Response::make($content, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8'
        ]);
    }

    /**
     * Serve dynamic robots.txt rules configured in SEO Settings.
     */
    public function robots()
    {
        $defaultRobots = "User-agent: *\nDisallow: /admin\nAllow: /\nSitemap: " . url('/sitemap.xml');
        $content = Schema::hasTable('settings')
            ? (Setting::getValue('seo_robots_txt') ?: $defaultRobots)
            : $defaultRobots;

        return Response::make(trim($content) . "\n", 200, [
            'Content-Type' => 'text/plain; charset=UTF-8',
        ]);
    }
}
