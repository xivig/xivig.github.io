<?php

namespace App\Providers;

use App\Models\Setting;
use App\Models\User;
use App\Policies\CommentPolicy;
use App\Policies\MediaPolicy;
use App\Policies\PagePolicy;
use App\Policies\PostPolicy;
use App\Policies\UserPolicy;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Auth\Events\Registered;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Modules\Blog\Models\Post;
use Modules\Comment\Models\Comment;
use Modules\Media\Models\Media;
use Modules\PageBuilder\Models\Page;

class AppServiceProvider extends ServiceProvider
{
  /**
  * Register any application services.
  */
  public function register(): void
  {
    $this->app->singleton('csp_nonce', function () {
      return Str::random(32);
    });
  }

  /**
  * Bootstrap any application services.
  */
  public function boot(): void
  {
    Paginator::defaultView('vendor.pagination.elite');
    Paginator::defaultSimpleView('vendor.pagination.elite-simple');

    Gate::policy(Post::class, PostPolicy::class);
    Gate::policy(Page::class, PagePolicy::class);
    Gate::policy(Media::class, MediaPolicy::class);
    Gate::policy(Comment::class, CommentPolicy::class);
    Gate::policy(User::class, UserPolicy::class);

    // Enforce HTTPS URL generation & guard destructive Artisan DB commands in production
    if ($this->app->isProduction()) {
      DB::prohibitDestructiveCommands();
      if (str_starts_with((string) config('app.url'), 'https://')) {
        URL::forceScheme('https');
      }
    }

    // Apply configured timezone and date/time display formats from settings
    try {
      if (Schema::hasTable('settings')) {
        $dateTimeSettings = Setting::whereIn('key', ['timezone', 'date_format', 'time_format'])
          ->pluck('value', 'key');

        $timezone = $dateTimeSettings->get('timezone');
        if ($timezone && in_array($timezone, timezone_identifiers_list(), true)) {
          Config::set('app.timezone', $timezone);
          date_default_timezone_set($timezone);
        }

        $dateFormat = $dateTimeSettings->get('date_format');
        if ($dateFormat) {
          Config::set('app.cms_date_format', $dateFormat);
        }

        $timeFormat = $dateTimeSettings->get('time_format');
        if ($timeFormat) {
          Config::set('app.cms_time_format', $timeFormat);
        }
      }
    } catch (\Throwable $e) {
      // Skip during early migrations or before DB initialization
    }

    // Implicitly grant "Super Admin" role all non-policy permissions; defer to model policies when present
    Gate::before(function ($user, string $ability, array $arguments = []) {
      if (!empty($arguments) && is_object($arguments[0]) && Gate::getPolicyFor($arguments[0])) {
        return null;
      }

      return $user->hasRole('Super Admin') ? true : null;
    });

    // Define rate limits
    RateLimiter::for('api', function (Request $request) {
      return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
    });

    RateLimiter::for('api-v1', function (Request $request) {
      $defaultLimit = $request->user() ? 180 : 60;
      $configured = Schema::hasTable('settings')
        ? (int) \App\Models\Setting::getValue('api_rate_limit_per_min', (string) $defaultLimit)
        : $defaultLimit;
      $limit = max(10, min(5000, $configured ?: $defaultLimit));
      if ($request->user()) {
        $limit = max($limit, 120);
      }

      return Limit::perMinute($limit)->by($request->user()?->id ?: $request->ip());
    });

    RateLimiter::for('contact', function (Request $request) {
      return Limit::perMinute(5)->by($request->ip());
    });

    // Reflect authentication events in the Audit Log trail
    Event::listen(Login::class, function (Login $event) {
      if (Schema::hasTable('activity_log') && $event->user) {
        activity('auth')
          ->causedBy($event->user)
          ->performedOn($event->user)
          ->withProperties(['ip' => request()?->ip(), 'guard' => $event->guard])
          ->event('login')
          ->log("User \"{$event->user->name}\" signed in");
      }
    });

    Event::listen(Logout::class, function (Logout $event) {
      if (Schema::hasTable('activity_log') && $event->user) {
        activity('auth')
          ->causedBy($event->user)
          ->performedOn($event->user)
          ->withProperties(['ip' => request()?->ip(), 'guard' => $event->guard])
          ->event('logout')
          ->log("User \"{$event->user->name}\" signed out");
      }
    });

    Event::listen(Registered::class, function (Registered $event) {
      if (Schema::hasTable('activity_log') && $event->user) {
        activity('auth')
          ->causedBy($event->user)
          ->performedOn($event->user)
          ->withProperties(['ip' => request()?->ip()])
          ->event('registered')
          ->log("User \"{$event->user->name}\" registered");
      }
    });
  }
}
