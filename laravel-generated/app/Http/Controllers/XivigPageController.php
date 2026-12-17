<?php

namespace App\Http\Controllers;

use Illuminate\Http\Response;
use Illuminate\View\View;

/**
 * Serves XIVIG Admin, Auth, Error, and Showcase Blade views generated from docs/.
 */
class XivigPageController
{
    /**
     * Map of clean slugs to Blade dot-notation view names.
     */
    public function show(string $view): View
    {
        abort_unless(view()->exists($view), 404);
        return view($view);
    }

    /**
     * Resolves legacy *.html URLs emitted by dynamic SPA modules (e.g. blog-detail.html).
     */
    public function resolveHtml(string $page): View
    {
        $slug = strtolower(trim($page));
        if ($slug === 'summernote-editor') {
            $slug = 'quill-editor';
        }

        $routes = config('xivig_views', []);
        if (isset($routes[$slug]) && view()->exists($routes[$slug])) {
            return view($routes[$slug]);
        }

        abort(404);
    }
}
