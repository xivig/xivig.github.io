<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\GalleryController as PublicGalleryController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\ShowcaseController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\BackupController;
use App\Http\Controllers\Admin\ChatController;
use App\Http\Controllers\Admin\GalleryController as AdminGalleryController;
use App\Http\Controllers\Admin\MailController;
use App\Http\Controllers\Admin\MonetizationController;
use App\Http\Controllers\Admin\NotificationController;
use App\Http\Controllers\Admin\ProfileController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\WebhookController;
use App\Http\Controllers\CaptchaController;
use App\Models\User;
use Modules\Comment\Models\Comment;

use Modules\Menu\Models\Menu;
use Modules\Blog\Models\Post;
use Modules\Blog\Models\Category;

use Illuminate\Support\Facades\Schema;

// Frontend home listing blog posts
Route::get('/', function () {
    $menuItems = collect();
    $posts = collect();
    $totalPublishedPosts = 0;
    $categories = collect();

    if (Schema::hasTable('menus')) {
        $menu = Menu::with(['items.children.page', 'items.children.post', 'items.page', 'items.post'])
            ->where('slug', 'header-navigation')
            ->first();
        $menuItems = $menu ? $menu->items : collect();
    }
    
    if (Schema::hasTable('posts')) {
        $publishedQuery = Post::with(['author', 'categories'])
            ->where('status', 'published')
            ->where('visibility', 'public')
            ->notExpired()
            ->whereNull('deleted_at');

        $totalPublishedPosts = (clone $publishedQuery)->count();

        $posts = (clone $publishedQuery)
            ->orderByDesc('featured')
            ->latest('published_at')
            ->latest()
            ->take(6)
            ->get();
    }
                 
    if (Schema::hasTable('categories')) {
        $categories = Category::where('status', 'active')->orderBy('name')->get();
    }

    // Generate Math Captcha numbers
    $num1 = rand(1, 9);
    $num2 = rand(1, 9);
    session([
        'math_captcha_num1' => $num1,
        'math_captcha_num2' => $num2,
        'math_captcha_result' => $num1 + $num2
    ]);

    return view('welcome', compact('menuItems', 'posts', 'totalPublishedPosts', 'categories'));
});

// Public contact submission & CAPTCHA endpoint
Route::post('/contact', [ContactController::class, 'store'])
    ->middleware('throttle:contact')
    ->name('contact.store');
Route::get('/captcha/{config?}', [CaptchaController::class, 'generate'])->name('captcha');

// Public blog listing and single post view pages
Route::get('/features', fn () => view('frontend.features'))->name('frontend.features');
Route::get('/showcase', [ShowcaseController::class, 'index'])->name('frontend.showcase');
Route::get('/standalone-dashboards/{path?}', [ShowcaseController::class, 'serve'])
    ->where('path', '.*')
    ->name('frontend.standalone.serve');
Route::get('/learning-paths', fn () => view('frontend.learning-paths'))->name('frontend.learning_paths');
Route::get('/instructors', fn () => view('frontend.instructors'))->name('frontend.instructors');
Route::get('/docs', fn () => view('frontend.docs'))->name('frontend.docs');
Route::get('/health', HealthController::class)->name('health.check');
Route::get('/search', [SearchController::class, 'index'])->name('frontend.search.index');
Route::get('/blog', [PostController::class, 'index'])->name('frontend.blog.index');
Route::get('/posts/{slug}', [PostController::class, 'show'])->name('frontend.posts.show');
Route::post('/posts/{slug}/unlock', [PostController::class, 'unlock'])
    ->middleware('throttle:10,1')
    ->name('frontend.posts.unlock');
Route::post('/posts/{slug}/engagement', [PostController::class, 'trackEngagement'])
    ->middleware('throttle:120,1')
    ->name('frontend.posts.engagement');
Route::post('/posts/{slug}/like', [PostController::class, 'toggleLike'])
    ->middleware('throttle:60,1')
    ->name('frontend.posts.like');
Route::post('/posts/{slug}/share', [PostController::class, 'trackShare'])
    ->middleware('throttle:60,1')
    ->name('frontend.posts.share');

// Public gallery showcase & albums
Route::get('/galleries', [PublicGalleryController::class, 'index'])->name('frontend.galleries.index');
Route::get('/galleries/{slug}', [PublicGalleryController::class, 'show'])->name('frontend.galleries.show');

// Sponsored Content click & impression tracking
Route::get('/sponsor/go/{campaign}', [MonetizationController::class, 'trackClick'])->name('sponsor.click');
Route::post('/sponsor/impression/{campaign}', [MonetizationController::class, 'trackImpression'])
    ->middleware('throttle:120,1')
    ->name('sponsor.impression');

// Admin panel dashboard routes
Route::middleware(['auth'])->prefix('admin')->group(function () {
    Route::get('/', function (\Illuminate\Http\Request $request) {
        $user = $request->user();
        if (!$user || (!$user->hasRole('Super Admin') && !$user->hasRole('Admin') && !$user->can('access dashboard'))) {
            abort(403, 'You do not have permission to access the admin dashboard.');
        }

        $totalPosts = Schema::hasTable('posts') ? Post::count() : 0;
        $pendingComments = Schema::hasTable('comments') ? Comment::where('status', 'pending')->count() : 0;
        $systemUsers = User::count();
        $totalViews = Schema::hasTable('posts') ? Post::sum('views') : 0;

        $activities = collect();
        if (Schema::hasTable('activity_log')) {
            $activities = \Spatie\Activitylog\Models\Activity::with('causer')
                ->latest()
                ->limit(6)
                ->get();
        }

        $users = User::limit(5)->get();

        $postInsights = collect();
        if (Schema::hasTable('posts')) {
            $postInsightsQuery = Post::with('categories')->whereNull('deleted_at');
            if (Schema::hasTable('post_engagements')) {
                $postInsightsQuery
                    ->withCount('engagements as unique_visitors_count')
                    ->withAvg('engagements as avg_read_seconds', 'read_seconds')
                    ->withAvg('engagements as avg_scroll_depth', 'max_scroll_depth');
            }
            $postInsights = $postInsightsQuery->latest('published_at')->latest()->limit(8)->get();
        }

        return view('admin.dashboard', compact(
            'totalPosts',
            'pendingComments',
            'systemUsers',
            'totalViews',
            'activities',
            'users',
            'postInsights'
        ));
    })->name('admin.dashboard');

    // Authenticated user profile management
    Route::prefix('profile')->name('admin.profile.')->group(function () {
        Route::get('/', [ProfileController::class, 'index'])->name('index');
        Route::put('/', [ProfileController::class, 'update'])->name('update');
        Route::post('/avatar', [ProfileController::class, 'updateAvatar'])->name('avatar');
        Route::delete('/avatar', [ProfileController::class, 'removeAvatar'])->name('avatar.remove');
        Route::put('/password', [ProfileController::class, 'updatePassword'])->name('password');
        Route::delete('/sessions', [ProfileController::class, 'revokeOtherSessions'])->name('sessions.revoke');
        Route::delete('/sessions/{id}', [ProfileController::class, 'revokeSession'])->name('sessions.revoke_one');
        Route::post('/mfa/setup', [ProfileController::class, 'setupMfa'])->name('mfa.setup');
        Route::post('/mfa/confirm', [ProfileController::class, 'confirmMfa'])->name('mfa.confirm');
        Route::delete('/mfa', [ProfileController::class, 'disableMfa'])->name('mfa.disable');
        Route::post('/passkeys/challenge', [ProfileController::class, 'passkeyChallenge'])->name('passkeys.challenge');
        Route::post('/passkeys', [ProfileController::class, 'storePasskey'])->name('passkeys.store');
        Route::delete('/passkeys/{id}', [ProfileController::class, 'destroyPasskey'])->name('passkeys.destroy');
        Route::post('/tokens', [ProfileController::class, 'storeToken'])->name('tokens.store');
        Route::delete('/tokens/{id}', [ProfileController::class, 'destroyToken'])->name('tokens.destroy');
    });

    // Access Control (Users & Roles CRUD + Live RBAC Matrix)
    Route::prefix('users')->name('admin.users.')->group(function () {
        Route::get('/', [UserController::class, 'index'])->name('index');
        Route::post('/permissions/toggle', [UserController::class, 'togglePermission'])->name('permissions.toggle');
        Route::get('/create', [UserController::class, 'create'])->name('create');
        Route::post('/', [UserController::class, 'store'])->name('store');
        Route::post('/{id}/restore', [UserController::class, 'restore'])->name('restore');
        Route::delete('/{id}/force-delete', [UserController::class, 'forceDelete'])->name('force_delete');
        Route::get('/{user}', [UserController::class, 'show'])->name('show');
        Route::get('/{user}/edit', [UserController::class, 'edit'])->name('edit');
        Route::put('/{user}', [UserController::class, 'update'])->name('update');
        Route::delete('/{user}', [UserController::class, 'destroy'])->name('destroy');
    });

    // Post Analytics & Reader Engagement Insights
    Route::get('/analytics', [AdminController::class, 'analytics'])->name('admin.analytics.index');
    Route::get('/analytics/export', [AdminController::class, 'exportAnalytics'])->name('admin.analytics.export');

    // Monetization & Sponsored Content
    Route::prefix('monetization')->name('admin.monetization.')->group(function () {
        Route::get('/', [MonetizationController::class, 'index'])->name('index');
        Route::get('/report', [MonetizationController::class, 'report'])->name('report');
        Route::get('/create', [MonetizationController::class, 'create'])->name('create');
        Route::post('/', [MonetizationController::class, 'store'])->name('store');
        Route::post('/{id}/restore', [MonetizationController::class, 'restore'])->name('restore');
        Route::delete('/{id}/force-delete', [MonetizationController::class, 'forceDelete'])->name('force_delete');
        Route::get('/{campaign}/edit', [MonetizationController::class, 'edit'])->name('edit');
        Route::put('/{campaign}', [MonetizationController::class, 'update'])->name('update');
        Route::post('/{campaign}/toggle', [MonetizationController::class, 'toggleStatus'])->name('toggle');
        Route::delete('/{campaign}', [MonetizationController::class, 'destroy'])->name('destroy');
    });

    // Galleries Manager (Albums, Curated Assets, Active & Trash)
    Route::prefix('galleries')->name('admin.galleries.')->group(function () {
        Route::get('/', [AdminGalleryController::class, 'index'])->name('index');
        Route::get('/create', [AdminGalleryController::class, 'create'])->name('create');
        Route::post('/', [AdminGalleryController::class, 'store'])->name('store');
        Route::post('/bulk', [AdminGalleryController::class, 'bulk'])->name('bulk');
        Route::get('/{id}/edit', [AdminGalleryController::class, 'edit'])->name('edit');
        Route::put('/{id}', [AdminGalleryController::class, 'update'])->name('update');
        Route::get('/{id}', [AdminGalleryController::class, 'show'])->name('show');
        Route::delete('/{id}', [AdminGalleryController::class, 'destroy'])->name('destroy');
        Route::post('/{id}/restore', [AdminGalleryController::class, 'restore'])->name('restore');
        Route::delete('/{id}/force-delete', [AdminGalleryController::class, 'forceDelete'])->name('force_delete');
    });

    // Widgets Manager
    Route::get('/widgets', [AdminController::class, 'widgets'])->name('admin.widgets.index');

    // SEO Manager & Global SEO Settings
    Route::get('/seo', [AdminController::class, 'seo'])->name('admin.seo.index');
    Route::post('/seo/settings', [AdminController::class, 'saveSeoSettings'])->name('admin.seo.settings.save');
    Route::get('/seo/diagnostics', [AdminController::class, 'seoDiagnostics'])->name('admin.seo.diagnostics');

    // Global site settings
    Route::get('/settings', [AdminController::class, 'settings'])->name('admin.settings.index');
    Route::post('/settings', [AdminController::class, 'saveSettings'])->name('admin.settings.save');
    Route::post('/settings/history/{id}/revert', [AdminController::class, 'revertSettingHistory'])->name('admin.settings.history.revert');
    Route::post('/settings/maintenance', [AdminController::class, 'toggleMaintenance'])->name('admin.settings.maintenance');
    Route::post('/settings/integrations', [AdminController::class, 'saveIntegrations'])->name('admin.settings.integrations');
    Route::post('/settings/branding', [AdminController::class, 'saveBranding'])->name('admin.settings.branding');
    Route::post('/settings/shell', [AdminController::class, 'saveShellPreferences'])->name('admin.settings.shell');
    Route::get('/api-docs', [AdminController::class, 'apiDocs'])->name('admin.api.docs');

    // Outbound Webhooks & Delivery History
    Route::prefix('webhooks')->name('admin.webhooks.')->group(function () {
        Route::get('/', [WebhookController::class, 'index'])->name('index');
        Route::post('/', [WebhookController::class, 'store'])->name('store');
        Route::post('/{id}/ping', [WebhookController::class, 'ping'])->name('ping');
        Route::post('/deliveries/{deliveryId}/retry', [WebhookController::class, 'retryDelivery'])->name('retry');
        Route::delete('/{id}', [WebhookController::class, 'destroy'])->name('destroy');
    });

    // System Status & Cache Maintenance
    Route::get('/system', [AdminController::class, 'system'])->name('admin.system.index');
    Route::post('/system/clear-cache', [AdminController::class, 'clearSystemCache'])->name('admin.system.clear_cache');
    Route::post('/system/run-scheduler', [AdminController::class, 'runScheduler'])->name('admin.system.run_scheduler');

    // Database Backups & Restore
    Route::prefix('backups')->name('admin.backups.')->group(function () {
        Route::get('/', [BackupController::class, 'index'])->name('index');
        Route::post('/', [BackupController::class, 'store'])->name('store');
        Route::post('/{filename}/verify', [BackupController::class, 'verify'])->name('verify');
        Route::post('/{filename}/sync-offsite', [BackupController::class, 'syncOffsite'])->name('sync_offsite');
        Route::get('/{filename}/download', [BackupController::class, 'download'])->name('download');
        Route::post('/{filename}/restore', [BackupController::class, 'restore'])->name('restore');
        Route::delete('/{filename}', [BackupController::class, 'destroy'])->name('destroy');
    });

    // Search Index Rebuild
    Route::post('/posts/reindex-search', [SearchController::class, 'reindex'])->name('admin.posts.reindex_search');

    // Audit Logs & Activity History
    Route::prefix('audit-logs')->name('admin.audit_logs.')->group(function () {
        Route::get('/', [AuditLogController::class, 'index'])->name('index');
        Route::get('/export', [AuditLogController::class, 'export'])->name('export');
        Route::delete('/clear', [AuditLogController::class, 'clear'])->name('clear');
        Route::post('/security/{id}/resolve', [AuditLogController::class, 'resolveSecurityEvent'])->name('security.resolve');
        Route::get('/{id}', [AuditLogController::class, 'show'])->name('show');
    });

    // Contact moderation
    Route::prefix('contacts')->group(function () {
        Route::get('/', [ContactController::class, 'index'])->name('admin.contacts.index');
        Route::post('/{id}/restore', [ContactController::class, 'restore'])->name('admin.contacts.restore');
        Route::delete('/{id}/force-delete', [ContactController::class, 'forceDelete'])->name('admin.contacts.force_delete');
        Route::get('/{id}', [ContactController::class, 'show'])->name('admin.contacts.show');
        Route::post('/{id}/toggle-status', [ContactController::class, 'toggleStatus'])->name('admin.contacts.toggle_status');
        Route::delete('/{id}', [ContactController::class, 'destroy'])->name('admin.contacts.destroy');
    });

    // Team Chat System
    Route::prefix('chat')->name('admin.chat.')->group(function () {
        Route::get('/', [ChatController::class, 'index'])->name('index');
        Route::get('/threads', [ChatController::class, 'threads'])->name('threads');
        Route::get('/live', [ChatController::class, 'live'])->name('live');
        Route::get('/stream', [ChatController::class, 'stream'])->name('stream');
        Route::post('/start', [ChatController::class, 'start'])->name('start');
        Route::get('/attachments/{message}', [ChatController::class, 'downloadAttachment'])->name('attachment');
        Route::get('/{conversation}', [ChatController::class, 'show'])->name('show');
        Route::post('/{conversation}/messages', [ChatController::class, 'sendMessage'])->name('send');
        Route::post('/{conversation}/typing', [ChatController::class, 'typing'])->name('typing');
        Route::post('/{conversation}/toggle-read', [ChatController::class, 'toggleRead'])->name('toggle_read');
    });

    // Global live unread badges across Communications & Alerts
    Route::get('/live/badges', [NotificationController::class, 'badges'])->name('admin.live.badges');

    // Notifications Center
    Route::prefix('notifications')->name('admin.notifications.')->group(function () {
        Route::get('/', [NotificationController::class, 'index'])->name('index');
        Route::get('/feed', [NotificationController::class, 'feed'])->name('feed');
        Route::post('/simulate', [NotificationController::class, 'simulate'])->name('simulate');
        Route::post('/reset', [NotificationController::class, 'resetDefaults'])->name('reset');
        Route::post('/mark-all-read', [NotificationController::class, 'markAllRead'])->name('mark_all_read');
        Route::post('/bulk', [NotificationController::class, 'bulkAction'])->name('bulk');
        Route::post('/preferences', [NotificationController::class, 'updatePreferences'])->name('preferences');
        Route::post('/{notification}/toggle-read', [NotificationController::class, 'toggleRead'])->name('toggle_read');
        Route::delete('/{notification}', [NotificationController::class, 'destroy'])->name('destroy');
    });

    // Mail System (Inbox, Compose, Read)
    Route::prefix('mail')->name('admin.mail.')->group(function () {
        Route::get('/', [MailController::class, 'inbox'])->name('inbox');
        Route::get('/compose', [MailController::class, 'compose'])->name('compose');
        Route::post('/send', [MailController::class, 'send'])->name('send');
        Route::post('/bulk', [MailController::class, 'bulkMove'])->name('bulk');
        Route::get('/attachments/{mail}/{index}', [MailController::class, 'downloadAttachment'])->name('attachment');
        Route::post('/{mail}/star', [MailController::class, 'toggleStar'])->name('star');
        Route::post('/{mail}/toggle-read', [MailController::class, 'toggleRead'])->name('read_toggle');
        Route::get('/{mail}', [MailController::class, 'read'])->name('read');
    });
});

// Serve public media files cleanly without requiring an OS symlink
$servePublicMedia = function (string $path) {
    $basePath = realpath(storage_path('app/public'));
    $normalizedPath = trim(str_replace('\\', '/', $path), '/');
    $normalized = str_replace(['/', '\\'], DIRECTORY_SEPARATOR, ltrim($path, '/\\'));
    $fullPath = $basePath ? realpath($basePath . DIRECTORY_SEPARATOR . $normalized) : false;

    if (!$basePath || !$fullPath || !str_starts_with($fullPath, $basePath . DIRECTORY_SEPARATOR) || !is_file($fullPath)) {
        abort(404);
    }

    if (
        \Illuminate\Support\Facades\Schema::hasTable('media')
        && \Modules\Media\Models\Media::withTrashed()
            ->where('path', $normalizedPath)
            ->where('visibility', '!=', 'public')
            ->exists()
    ) {
        abort(404);
    }

    $ext = strtolower(pathinfo($fullPath, PATHINFO_EXTENSION));
    $safeInline = in_array($ext, ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'pdf', 'mp4', 'webm', 'mp3'], true);
    $headers = [
        'X-Content-Type-Options' => 'nosniff',
        'Cache-Control' => 'public, max-age=31536000',
    ];
    if (!$safeInline) {
        $headers['Content-Disposition'] = 'attachment; filename="' . basename($fullPath) . '"';
    }

    if (is_readable($fullPath)) {
        return response()->file($fullPath, $headers);
    }

    $mime = @mime_content_type($fullPath) ?: 'application/octet-stream';
    $headers['Content-Type'] = $safeInline ? $mime : 'application/octet-stream';
    return response(file_get_contents($fullPath), 200, $headers);
};

Route::get('/media-storage/{path}', fn (string $path) => $servePublicMedia($path))
    ->where('path', '.*')
    ->name('media.storage');

Route::get('/storage/uploads/{path}', fn (string $path) => $servePublicMedia('uploads/' . ltrim($path, '/')))
    ->where('path', '.*')
    ->name('media.storage_uploads');

// Dynamic fallback page route (must be last!)
Route::get('/{slug}', [\App\Http\Controllers\PageController::class, 'show'])->name('frontend.pages.show');
