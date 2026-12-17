<?php

namespace App\Http\Middleware;

use App\Models\Setting;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\Response;

class CheckMaintenanceMode
{
    /**
     * Redirect standard public visitors to a 503 maintenance screen when active,
     * while preserving access for administrators, authentication, and core assets.
     */
    public function handle(Request $request, Closure $next): Response
    {
        try {
            if (!Schema::hasTable('settings') || !Setting::isMaintenanceMode()) {
                return $next($request);
            }
        } catch (\Throwable $e) {
            return $next($request);
        }

        if ($this->shouldBypass($request)) {
            return $next($request);
        }

        if ($request->expectsJson() || $request->is('api/*')) {
            return response()->json([
                'message' => 'The site is currently undergoing scheduled maintenance.',
            ], 503, ['Retry-After' => '3600']);
        }

        return response()
            ->view('errors.503', [
                'siteName' => Setting::getValue('site_name', config('app.name', 'Enterprise CMS')),
                'supportEmail' => Setting::getValue('support_email', 'admin@cms.com'),
            ], 503)
            ->header('Retry-After', '3600');
    }

    protected function shouldBypass(Request $request): bool
    {
        if (
            $request->is('admin')
            || $request->is('admin/*')
            || $request->is('login', 'logout', 'register', 'forgot-password', 'verify-otp', 'resend-otp', 'reset-password')
            || $request->is('up', 'media-storage/*', 'storage/*', 'assets/*', 'captcha/*')
        ) {
            return true;
        }

        $user = $request->user();
        if ($user && ($user->hasRole('Super Admin') || $user->hasRole('Admin'))) {
            return true;
        }

        return false;
    }
}
