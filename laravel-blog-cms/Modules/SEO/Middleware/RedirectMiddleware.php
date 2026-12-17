<?php

namespace Modules\SEO\Middleware;

use App\Support\HtmlSanitizer;
use Closure;
use Illuminate\Http\Request;
use Modules\SEO\Models\Redirect;
use Illuminate\Support\Facades\Schema;

class RedirectMiddleware
{
    /**
     * Intercept and check for custom database redirects.
     */
    public function handle(Request $request, Closure $next)
    {
        if (!Schema::hasTable('redirects')) {
            return $next($request);
        }

        $path = $request->path();
        
        // Match relative path or leading slash path
        $redirect = Redirect::where('old_url', $path)
                            ->orWhere('old_url', '/' . $path)
                            ->first();

        if ($redirect && HtmlSanitizer::isSafeUrl($redirect->new_url, true, false)) {
            return redirect($redirect->new_url, $redirect->type);
        }

        return $next($request);
    }
}
