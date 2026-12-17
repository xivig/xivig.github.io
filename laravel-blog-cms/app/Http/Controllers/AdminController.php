<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use App\Models\User;
use App\Models\Setting;
use App\Models\SettingHistory;
use App\Support\AuthorizesAdminPermissions;
use App\Support\ScheduledPostPublisher;
use Spatie\Permission\Models\Role;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Modules\Blog\Models\Post;
use Modules\Blog\Models\PostEngagement;

class AdminController extends Controller
{
    use AuthorizesAdminPermissions;

    /**
     * Show Post Analytics & Richer Post Insights page.
     */
    public function analytics(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['view analytics'], 'You do not have permission to view post analytics.')) {
            return $denied;
        }
        $search = trim((string) $request->query('search', ''));
        $status = trim((string) $request->query('status', ''));
        $sort = trim((string) $request->query('sort', 'latest'));

        $allowedStatuses = ['published', 'draft', 'scheduled', 'pending', 'archived'];
        $allowedSorts = ['latest', 'visitors', 'read_time', 'scroll_depth', 'views'];
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = 'latest';
        }

        $hasPosts = Schema::hasTable('posts');
        $hasEngagements = Schema::hasTable('post_engagements');

        $totalViews = $hasPosts ? (int) Post::whereNull('deleted_at')->sum('views') : 0;
        $totalUniqueReaders = $hasEngagements ? (int) PostEngagement::count() : 0;
        $avgReadSeconds = $hasEngagements ? (float) (PostEngagement::avg('read_seconds') ?? 0) : 0.0;
        $avgScrollDepth = $hasEngagements ? (int) round((float) (PostEngagement::avg('max_scroll_depth') ?? 0)) : 0;

        $posts = new \Illuminate\Pagination\LengthAwarePaginator([], 0, 15);

        if ($hasPosts) {
            $query = Post::with('categories')->whereNull('deleted_at');

            if ($hasEngagements) {
                $query
                    ->withCount('engagements as unique_visitors_count')
                    ->withAvg('engagements as avg_read_seconds', 'read_seconds')
                    ->withAvg('engagements as avg_scroll_depth', 'max_scroll_depth');
            }

            if ($search !== '') {
                $query->where(function ($q) use ($search) {
                    $q->where('title', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            }

            if (in_array($status, $allowedStatuses, true)) {
                $query->where('status', $status);
            }

            if ($sort === 'visitors' && $hasEngagements) {
                $query->orderByDesc('unique_visitors_count')->orderByDesc('views');
            } elseif ($sort === 'read_time' && $hasEngagements) {
                $query->orderByDesc('avg_read_seconds')->orderByDesc('views');
            } elseif ($sort === 'scroll_depth' && $hasEngagements) {
                $query->orderByDesc('avg_scroll_depth')->orderByDesc('views');
            } elseif ($sort === 'views') {
                $query->orderByDesc('views');
            } else {
                $query->latest('published_at')->latest();
            }

            $posts = $query->paginate(15)->withQueryString();
        }

        $topReferrers = collect();
        if ($hasEngagements && Schema::hasColumn('post_engagements', 'referrer_host')) {
            $topReferrers = PostEngagement::query()
                ->selectRaw("COALESCE(NULLIF(referrer_host, ''), 'Direct / Internal') as source_host, COUNT(*) as visits_count, ROUND(AVG(read_seconds), 0) as avg_seconds")
                ->groupBy('source_host')
                ->orderByDesc('visits_count')
                ->limit(6)
                ->get();
        }

        $topUtmSources = collect();
        if ($hasEngagements && Schema::hasColumn('post_engagements', 'utm_source')) {
            $topUtmSources = PostEngagement::query()
                ->whereNotNull('utm_source')
                ->where('utm_source', '!=', '')
                ->selectRaw('utm_source, COUNT(*) as visits_count')
                ->groupBy('utm_source')
                ->orderByDesc('visits_count')
                ->limit(6)
                ->get();
        }

        return view('admin.analytics.index', [
            'posts' => $posts,
            'search' => $search,
            'status' => $status,
            'sort' => $sort,
            'totalViews' => $totalViews,
            'totalUniqueReaders' => $totalUniqueReaders,
            'avgReadTimeFormatted' => PostEngagement::formatDuration($avgReadSeconds),
            'avgScrollDepth' => min(100, max(0, $avgScrollDepth)),
            'topReferrers' => $topReferrers,
            'topUtmSources' => $topUtmSources,
        ]);
    }

    /**
     * Stream analytics metrics for matching posts as CSV.
     */
    public function exportAnalytics(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['view analytics'], 'You do not have permission to export analytics.')) {
            return $denied;
        }

        $search = trim((string) $request->query('search', ''));
        $status = trim((string) $request->query('status', ''));
        $allowedStatuses = ['published', 'draft', 'scheduled', 'pending', 'archived'];

        $hasPosts = Schema::hasTable('posts');
        $hasEngagements = Schema::hasTable('post_engagements');

        $rows = collect();
        if ($hasPosts) {
            $query = Post::whereNull('deleted_at');
            if ($hasEngagements) {
                $query->withCount('engagements as unique_visitors_count')
                    ->withAvg('engagements as avg_read_seconds', 'read_seconds')
                    ->withAvg('engagements as avg_scroll_depth', 'max_scroll_depth');
            }
            if ($search !== '') {
                $query->where(function ($q) use ($search) {
                    $q->where('title', 'like', "%{$search}%")->orWhere('slug', 'like', "%{$search}%");
                });
            }
            if (in_array($status, $allowedStatuses, true)) {
                $query->where('status', $status);
            }
            $rows = $query->latest('published_at')->latest()->get();
        }

        $filename = 'analytics-report-' . now()->format('Y-m-d-His') . '.csv';

        return response()->streamDownload(function () use ($rows, $hasEngagements) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Post ID', 'Title', 'Slug', 'Status', 'Published At', 'Total Views', 'Unique Readers', 'Avg Read Seconds', 'Avg Scroll Depth %', 'Top Referrer']);

            $topRefsByPost = [];
            if ($hasEngagements && Schema::hasColumn('post_engagements', 'referrer_host') && $rows->isNotEmpty()) {
                $refRows = PostEngagement::query()
                    ->whereIn('post_id', $rows->pluck('id'))
                    ->whereNotNull('referrer_host')
                    ->where('referrer_host', '!=', '')
                    ->selectRaw('post_id, referrer_host, COUNT(*) as cnt')
                    ->groupBy('post_id', 'referrer_host')
                    ->orderByDesc('cnt')
                    ->get();
                foreach ($refRows as $refRow) {
                    if (!isset($topRefsByPost[$refRow->post_id])) {
                        $topRefsByPost[$refRow->post_id] = $refRow->referrer_host;
                    }
                }
            }

            foreach ($rows as $post) {
                fputcsv($out, [
                    $post->id,
                    $post->title,
                    $post->slug,
                    $post->status,
                    optional($post->published_at)->toDateTimeString() ?? '',
                    (int) $post->views,
                    (int) ($post->unique_visitors_count ?? 0),
                    (int) round((float) ($post->avg_read_seconds ?? 0)),
                    (int) round((float) ($post->avg_scroll_depth ?? 0)),
                    $topRefsByPost[$post->id] ?? 'Direct / Internal',
                ]);
            }
            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * Show widget manager page.
     */
    public function widgets(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage widgets'], 'You do not have permission to manage widgets.')) {
            return $denied;
        }

        // Simple list of dynamic blocks for layouts
        $widgets = [
            ['id' => 1, 'name' => 'Main Sidebar Widget', 'type' => 'Categories & Tags', 'active' => true, 'url' => url('/admin/menus')],
            ['id' => 2, 'name' => 'Footer Quick Info', 'type' => 'Contact details', 'active' => true, 'url' => url('/admin/menus') . '#footerCustomizationForm'],
            ['id' => 3, 'name' => 'Home Page Newsletter Widget', 'type' => 'Marketing signup', 'active' => true, 'url' => url('/admin/newsletter')],
        ];

        return view('admin.widgets.index', compact('widgets'));
    }

    /**
     * Show SEO Settings & Indexing Manager page.
     */
    public function seo(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage seo', 'manage redirects'], 'You do not have permission to access SEO settings.')) {
            return $denied;
        }

        $settings = Schema::hasTable('settings') ? Setting::pluck('value', 'key')->all() : [];
        $defaultRobots = "User-agent: *\nDisallow: /admin\nAllow: /";

        $seoSettings = [
            'seo_meta_title' => $settings['seo_meta_title'] ?? 'XivigApp - Architect OS',
            'seo_meta_description' => $settings['seo_meta_description'] ?? 'The most advanced Laravel Admin Dashboard and Modular Publishing CMS.',
            'seo_meta_keywords' => $settings['seo_meta_keywords'] ?? 'laravel, admin, dashboard, xivig',
            'google_site_verification' => $settings['google_site_verification'] ?? '',
            'bing_site_verification' => $settings['bing_site_verification'] ?? '',
            'seo_robots_txt' => $settings['seo_robots_txt'] ?? $defaultRobots,
        ];

        $seoStats = [
            'published_posts' => Schema::hasTable('posts') ? Post::where('status', 'published')->where('visibility', 'public')->whereNull('deleted_at')->count() : 0,
            'published_pages' => Schema::hasTable('pages') ? DB::table('pages')->where('status', 'published')->count() : 0,
            'redirects_count' => Schema::hasTable('redirects') ? DB::table('redirects')->count() : 0,
        ];

        return view('admin.seo.index', compact('seoSettings', 'seoStats', 'defaultRobots'));
    }

    /**
     * Persist default meta tags, search verification codes, and robots.txt rules.
     */
    public function saveSeoSettings(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage seo'], 'You do not have permission to update SEO settings.')) {
            return $denied;
        }

        $validator = Validator::make($request->all(), [
            'seo_meta_title' => ['required', 'string', 'max:160'],
            'seo_meta_description' => ['nullable', 'string', 'max:500'],
            'seo_meta_keywords' => ['nullable', 'string', 'max:500'],
            'google_site_verification' => ['nullable', 'string', 'max:180', 'regex:/^[A-Za-z0-9._-]+$/'],
            'bing_site_verification' => ['nullable', 'string', 'max:180', 'regex:/^[A-Za-z0-9._-]+$/'],
            'seo_robots_txt' => ['nullable', 'string', 'max:5000'],
        ], [
            'google_site_verification.regex' => 'Google verification token may only contain letters, numbers, dots, underscores, and hyphens.',
            'bing_site_verification.regex' => 'Bing verification token may only contain letters, numbers, dots, underscores, and hyphens.',
        ]);

        if ($validator->fails()) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => $validator->errors()->first() ?: 'Please check the SEO settings fields.',
                    'errors' => $validator->errors(),
                ], 422);
            }

            return back()->withErrors($validator)->withInput();
        }

        $validated = $validator->validated();
        $clean = [
            'seo_meta_title' => trim((string) $validated['seo_meta_title']),
            'seo_meta_description' => trim((string) ($validated['seo_meta_description'] ?? '')),
            'seo_meta_keywords' => trim((string) ($validated['seo_meta_keywords'] ?? '')),
            'google_site_verification' => trim((string) ($validated['google_site_verification'] ?? '')),
            'bing_site_verification' => trim((string) ($validated['bing_site_verification'] ?? '')),
            'seo_robots_txt' => trim(str_replace("\r\n", "\n", (string) ($validated['seo_robots_txt'] ?? ''))),
        ];

        foreach ($clean as $key => $value) {
            Setting::setValue($key, $value !== '' ? $value : null, 'seo');
        }

        // Sync public/robots.txt when present so static web servers serve updated rules too.
        $publicRobotsPath = public_path('robots.txt');
        if ($clean['seo_robots_txt'] !== '' && (!file_exists($publicRobotsPath) || is_writable($publicRobotsPath))) {
            @file_put_contents($publicRobotsPath, $clean['seo_robots_txt'] . "\n");
        }

        if (Schema::hasTable('activity_log')) {
            activity('seo')
                ->causedBy($request->user())
                ->withProperties(['ip' => $request->ip()])
                ->event('seo_updated')
                ->log('Updated global SEO meta tags, site verification, and robots.txt');
        }

        if ($request->expectsJson()) {
            return response()->json([
                'status' => 'ok',
                'message' => 'SEO settings saved successfully.',
                'seo' => $clean,
            ]);
        }

        return back()->with('success', 'SEO settings saved successfully.');
    }

    /**
     * Scan published posts & pages for broken internal article/page links and redirect loop anomalies.
     */
    public function seoDiagnostics(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage seo', 'manage settings'], 'You do not have permission to run SEO diagnostics.')) {
            return $denied;
        }

        $issues = [];
        $scannedSources = 0;

        $publishedPostSlugs = Schema::hasTable('posts')
            ? Post::whereNull('deleted_at')->pluck('status', 'slug')->all()
            : [];
        $publishedPageSlugs = Schema::hasTable('pages')
            ? \Modules\PageBuilder\Models\Page::whereNull('deleted_at')->pluck('status', 'slug')->all()
            : [];

        $scanHtml = function (string $html, string $sourceType, int $sourceId, string $sourceTitle, string $editUrl) use (&$issues, $publishedPostSlugs, $publishedPageSlugs) {
            if ($html === '') {
                return;
            }
            if (!preg_match_all('/href=["\']([^"\'#?]+)["\']/i', $html, $matches)) {
                return;
            }

            foreach (array_unique($matches[1]) as $href) {
                $path = parse_url($href, PHP_URL_PATH);
                $host = parse_url($href, PHP_URL_HOST);
                if ($host && !in_array(strtolower((string) $host), [strtolower((string) request()->getHost()), 'localhost', '127.0.0.1'], true)) {
                    continue;
                }
                if (!is_string($path) || $path === '' || $path === '/') {
                    continue;
                }

                if (preg_match('#^/posts/([^/]+)$#', $path, $m)) {
                    $slug = $m[1];
                    $status = $publishedPostSlugs[$slug] ?? null;
                    if ($status === null) {
                        $issues[] = [
                            'source_type' => $sourceType,
                            'source_id' => $sourceId,
                            'source_title' => $sourceTitle,
                            'edit_url' => $editUrl,
                            'href' => $href,
                            'reason' => 'Target post slug does not exist.',
                        ];
                    } elseif ($status !== 'published') {
                        $issues[] = [
                            'source_type' => $sourceType,
                            'source_id' => $sourceId,
                            'source_title' => $sourceTitle,
                            'edit_url' => $editUrl,
                            'href' => $href,
                            'reason' => "Target post is currently '{$status}' (not published).",
                        ];
                    }
                }
            }
        };

        if (Schema::hasTable('posts')) {
            foreach (Post::whereNull('deleted_at')->select(['id', 'title', 'content'])->cursor() as $post) {
                $scannedSources++;
                $scanHtml(
                    (string) $post->content,
                    'Post',
                    $post->id,
                    $post->title,
                    route('admin.posts.edit', $post->id)
                );
            }
        }

        if (Schema::hasTable('pages')) {
            foreach (\Modules\PageBuilder\Models\Page::whereNull('deleted_at')->select(['id', 'title', 'content_json'])->cursor() as $page) {
                $scannedSources++;
                $blocks = is_array($page->content_json) ? $page->content_json : [];
                $html = '';
                foreach ($blocks as $block) {
                    if (is_array($block)) {
                        $html .= ' ' . json_encode($block);
                    }
                }
                $scanHtml(
                    $html,
                    'Page',
                    $page->id,
                    $page->title,
                    route('admin.pages.edit', $page->id)
                );
            }
        }

        $redirectChains = [];
        if (Schema::hasTable('redirects')) {
            $redirects = \Modules\SEO\Models\Redirect::all(['id', 'old_url', 'new_url']);
            $byOld = $redirects->keyBy(fn ($r) => '/' . ltrim((string) $r->old_url, '/'));
            foreach ($redirects as $r) {
                $targetPath = parse_url((string) $r->new_url, PHP_URL_PATH) ?: (string) $r->new_url;
                $normTarget = '/' . ltrim($targetPath, '/');
                $normOld = '/' . ltrim((string) $r->old_url, '/');
                if ($normTarget === $normOld || $byOld->has($normTarget)) {
                    $redirectChains[] = [
                        'id' => $r->id,
                        'old_url' => $r->old_url,
                        'new_url' => $r->new_url,
                        'reason' => $normTarget === $normOld ? 'Self-referencing redirect loop' : 'Chained redirect target exists as another redirect rule',
                    ];
                }
            }
        }

        return response()->json([
            'status' => 'ok',
            'scanned_sources' => $scannedSources,
            'broken_links_count' => count($issues),
            'broken_links' => $issues,
            'redirect_anomalies_count' => count($redirectChains),
            'redirect_anomalies' => $redirectChains,
        ]);
    }

    /**
     * Supported CMS date format patterns.
     */
    private const DATE_FORMAT_OPTIONS = [
        'M d, Y' => 'M d, Y',
        'd M Y'  => 'd M Y',
        'F j, Y' => 'F j, Y',
        'Y-m-d'  => 'YYYY-MM-DD',
        'm/d/Y'  => 'MM/DD/YYYY',
        'd/m/Y'  => 'DD/MM/YYYY',
    ];

    /**
     * Supported CMS time format patterns.
     */
    private const TIME_FORMAT_OPTIONS = [
        'h:i A'   => '12-Hour',
        'h:i:s A' => '12-Hour w/ Seconds',
        'H:i'     => '24-Hour',
        'H:i:s'   => '24-Hour w/ Seconds',
    ];

    /**
     * Sentinel mask rendered in password inputs when an encrypted API key is stored.
     */
    private const SECRET_MASK = '••••••••••••••••••••••••';

    /**
     * Show global settings manager (General, Date & Time, Site Maintenance, External Integrations).
     */
    public function settings(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage settings'], 'You do not have permission to view global settings.')) {
            return $denied;
        }

        $settings = Setting::pluck('value', 'key')->all();

        $defaults = [
            'site_name' => 'Enterprise Laravel Blog CMS',
            'support_email' => 'admin@cms.com',
            'allow_registrations' => '1',
            'posts_per_page' => '6',
            'timezone' => config('app.timezone', 'UTC'),
            'date_format' => config('app.cms_date_format', 'M d, Y'),
            'time_format' => config('app.cms_time_format', 'h:i A'),
        ];

        $settings = array_merge($defaults, $settings);

        $maintenanceMode = ($settings['maintenance_mode'] ?? '0') === '1';

        $integrations = [
            'google_analytics_id' => $settings['google_analytics_id'] ?? '',
            'mailchimp_list_id' => $settings['mailchimp_list_id'] ?? '',
            'has_openai_key' => !empty($settings['openai_api_key']),
            'has_mailchimp_key' => !empty($settings['mailchimp_api_key']),
            'secret_mask' => self::SECRET_MASK,
        ];

        $branding = [
            'brand_name' => $settings['brand_name'] ?? 'XIVIG ELITE OS',
            'accent_color' => $settings['accent_color'] ?? '#4059E8',
            'brand_logo' => $settings['brand_logo'] ?? '',
        ];

        $decodedExtStates = json_decode((string) ($settings['extension_states'] ?? '{}'), true);
        $shellPrefs = [
            'demo_role' => $settings['shell_demo_role'] ?? 'admin',
            'permission_policy' => $settings['shell_permission_policy'] ?? 'hide',
            'unsaved_guard' => ($settings['unsaved_guard_enabled'] ?? '1') === '1',
            'locale' => $settings['app_locale'] ?? 'en',
            'extensions' => is_array($decodedExtStates) ? $decodedExtStates : [],
        ];

        $timezones = \DateTimeZone::listIdentifiers();
        $dateFormats = [];
        foreach (self::DATE_FORMAT_OPTIONS as $fmt => $label) {
            $dateFormats[$fmt] = now()->format($fmt) . " ({$label})";
        }
        $timeFormats = [];
        foreach (self::TIME_FORMAT_OPTIONS as $fmt => $label) {
            $timeFormats[$fmt] = now()->format($fmt) . " ({$label})";
        }

        $settingHistories = Schema::hasTable('setting_histories')
            ? SettingHistory::with('changer')->latest('created_at')->limit(15)->get()
            : collect();

        return view('admin.settings.index', compact(
            'settings',
            'maintenanceMode',
            'integrations',
            'branding',
            'shellPrefs',
            'timezones',
            'dateFormats',
            'timeFormats',
            'settingHistories'
        ));
    }

    /**
     * Toggle public Site Maintenance mode directly in settings.
     */
    public function toggleMaintenance(Request $request)
    {
        if (!$this->canManageSettings($request)) {
            return $request->expectsJson()
                ? response()->json(['message' => 'You do not have permission to change maintenance mode.'], 403)
                : abort(403, 'You do not have permission to change maintenance mode.');
        }

        $validator = Validator::make($request->all(), [
            'enabled' => ['required', 'boolean'],
        ]);

        if ($validator->fails()) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => $validator->errors()->first() ?: 'Invalid maintenance mode payload.',
                    'errors' => $validator->errors(),
                ], 422);
            }

            return back()->withErrors($validator);
        }

        $enabled = (bool) $validator->validated()['enabled'];

        Setting::setValue('maintenance_mode', $enabled ? '1' : '0', 'maintenance');

        if (Schema::hasTable('activity_log')) {
            activity('settings')
                ->causedBy($request->user())
                ->withProperties(['enabled' => $enabled, 'ip' => $request->ip()])
                ->event($enabled ? 'maintenance_enabled' : 'maintenance_disabled')
                ->log($enabled ? 'Enabled Site Maintenance mode (public access restricted)' : 'Disabled Site Maintenance mode (public access restored)');
        }

        $message = $enabled
            ? 'Site Maintenance mode enabled. Public visitors will see the maintenance screen.'
            : 'Site Maintenance mode disabled. Public site access restored.';

        if ($request->expectsJson()) {
            return response()->json([
                'status' => 'ok',
                'enabled' => $enabled,
                'message' => $message,
            ]);
        }

        return back()->with('success', $message);
    }

    /**
     * Validate, encrypt secrets, and persist External Integrations settings.
     */
    public function saveIntegrations(Request $request)
    {
        if (!$this->canManageSettings($request)) {
            return $request->expectsJson()
                ? response()->json(['message' => 'You do not have permission to update external integrations.'], 403)
                : abort(403, 'You do not have permission to update external integrations.');
        }

        $validator = Validator::make($request->all(), [
            'google_analytics_id' => ['nullable', 'string', 'max:64', 'regex:/^(G-[A-Za-z0-9_-]+|UA-\d+-\d+|GT-[A-Za-z0-9_-]+|AW-[A-Za-z0-9_-]+)$/'],
            'openai_api_key' => ['nullable', 'string', 'max:255'],
            'mailchimp_api_key' => ['nullable', 'string', 'max:255'],
            'mailchimp_list_id' => ['nullable', 'string', 'max:64', 'regex:/^[A-Za-z0-9_-]+$/'],
        ], [
            'google_analytics_id.regex' => 'Google Analytics G-ID must match a valid measurement ID (e.g. G-XXXXXXXXXX).',
            'mailchimp_list_id.regex' => 'Mailchimp List ID may only contain letters, numbers, hyphens, and underscores.',
        ]);

        if ($validator->fails()) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => $validator->errors()->first() ?: 'Please check the integration fields.',
                    'errors' => $validator->errors(),
                ], 422);
            }

            return back()->withErrors($validator)->withInput();
        }

        $validated = $validator->validated();

        $gaId = trim((string) ($validated['google_analytics_id'] ?? ''));
        $mcListId = trim((string) ($validated['mailchimp_list_id'] ?? ''));

        Setting::setValue('google_analytics_id', $gaId !== '' ? $gaId : null, 'integrations');
        Setting::setValue('mailchimp_list_id', $mcListId !== '' ? $mcListId : null, 'integrations');

        foreach (Setting::SECRET_KEYS as $secretKey) {
            $submitted = (string) ($validated[$secretKey] ?? '');
            if ($submitted === self::SECRET_MASK) {
                continue;
            }
            Setting::setSecret($secretKey, $submitted, 'integrations');
        }

        if (Schema::hasTable('activity_log')) {
            activity('settings')
                ->causedBy($request->user())
                ->withProperties([
                    'google_analytics_configured' => $gaId !== '',
                    'openai_configured' => Setting::getSecret('openai_api_key') !== null,
                    'mailchimp_configured' => Setting::getSecret('mailchimp_api_key') !== null && $mcListId !== '',
                    'ip' => $request->ip(),
                ])
                ->event('integrations_synced')
                ->log('Synchronized External Integrations configuration');
        }

        $message = 'External integrations synced successfully.';

        if ($request->expectsJson()) {
            return response()->json([
                'status' => 'ok',
                'message' => $message,
                'has_openai_key' => Setting::getSecret('openai_api_key') !== null,
                'has_mailchimp_key' => Setting::getSecret('mailchimp_api_key') !== null,
            ]);
        }

        return back()->with('success', $message);
    }

    /**
     * Save Brand Identity & Accent (logo upload, sidebar brand title, and theme accent color).
     */
    public function saveBranding(Request $request)
    {
        if (!$this->canManageSettings($request)) {
            return $request->expectsJson()
                ? response()->json(['message' => 'You do not have permission to update brand settings.'], 403)
                : abort(403, 'You do not have permission to update brand settings.');
        }

        $validator = Validator::make($request->all(), [
            'brand_name' => ['required', 'string', 'max:60'],
            'accent_color' => ['required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'brand_logo' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'reset_logo' => ['nullable', 'boolean'],
        ]);

        if ($validator->fails()) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => $validator->errors()->first() ?: 'Please check the brand identity fields.',
                    'errors' => $validator->errors(),
                ], 422);
            }

            return back()->withErrors($validator)->withInput();
        }

        $validated = $validator->validated();
        $brandName = trim((string) $validated['brand_name']);
        $accentColor = strtoupper(trim((string) $validated['accent_color']));

        Setting::setValue('brand_name', $brandName, 'branding');
        Setting::setValue('accent_color', $accentColor, 'branding');

        $logoUrl = Setting::getValue('brand_logo');

        if ($request->boolean('reset_logo')) {
            $this->deleteStoredBrandLogo($logoUrl);
            Setting::setValue('brand_logo', null, 'branding');
            $logoUrl = null;
        } elseif ($request->hasFile('brand_logo')) {
            $this->deleteStoredBrandLogo($logoUrl);
            $path = $request->file('brand_logo')->store('branding', 'public');
            $logoUrl = '/storage/' . ltrim($path, '/');
            Setting::setValue('brand_logo', $logoUrl, 'branding');
        }

        if (Schema::hasTable('activity_log')) {
            activity('settings')
                ->causedBy($request->user())
                ->withProperties([
                    'brand_name' => $brandName,
                    'accent_color' => $accentColor,
                    'has_custom_logo' => !empty($logoUrl),
                    'ip' => $request->ip(),
                ])
                ->event('branding_updated')
                ->log('Updated Brand Identity & Accent settings');
        }

        $payload = [
            'brand_name' => $brandName,
            'accent_color' => $accentColor,
            'brand_logo_url' => $logoUrl ?: asset('assets/logo.png'),
            'has_custom_logo' => !empty($logoUrl),
        ];

        if ($request->expectsJson()) {
            return response()->json([
                'status' => 'ok',
                'message' => 'Brand identity and accent settings applied.',
                'branding' => $payload,
            ]);
        }

        return back()->with('success', 'Brand identity and accent settings applied.');
    }

    /**
     * Save Shell Behavior, RBAC Demo Mode, Extensions & Localization Runtime preferences.
     */
    public function saveShellPreferences(Request $request)
    {
        if (!$this->canManageSettings($request)) {
            return $request->expectsJson()
                ? response()->json(['message' => 'You do not have permission to update shell preferences.'], 403)
                : abort(403, 'You do not have permission to update shell preferences.');
        }

        $validator = Validator::make($request->all(), [
            'shell_demo_role' => ['nullable', Rule::in(['admin', 'editor', 'viewer', 'guest'])],
            'shell_permission_policy' => ['nullable', Rule::in(['hide', 'lock'])],
            'unsaved_guard_enabled' => ['nullable', 'boolean'],
            'app_locale' => ['nullable', Rule::in(['en', 'es', 'fr', 'ar'])],
            'extension_states' => ['nullable', 'array'],
            'action' => ['nullable', Rule::in(['clear_recents', 'reset_groups'])],
        ]);

        if ($validator->fails()) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => $validator->errors()->first() ?: 'Invalid shell configuration payload.',
                    'errors' => $validator->errors(),
                ], 422);
            }

            return back()->withErrors($validator)->withInput();
        }

        $validated = $validator->validated();

        if (array_key_exists('shell_demo_role', $validated) && $validated['shell_demo_role'] !== null) {
            Setting::setValue('shell_demo_role', $validated['shell_demo_role'], 'shell');
        }
        if (array_key_exists('shell_permission_policy', $validated) && $validated['shell_permission_policy'] !== null) {
            Setting::setValue('shell_permission_policy', $validated['shell_permission_policy'], 'shell');
        }
        if (array_key_exists('unsaved_guard_enabled', $validated) && $validated['unsaved_guard_enabled'] !== null) {
            Setting::setValue('unsaved_guard_enabled', $validated['unsaved_guard_enabled'] ? '1' : '0', 'shell');
        }
        if (array_key_exists('app_locale', $validated) && $validated['app_locale'] !== null) {
            Setting::setValue('app_locale', $validated['app_locale'], 'shell');
            app()->setLocale($validated['app_locale']);
        }
        if (array_key_exists('extension_states', $validated) && is_array($validated['extension_states'])) {
            $cleanStates = [];
            foreach ($validated['extension_states'] as $extId => $enabled) {
                $cleanKey = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $extId);
                if ($cleanKey !== '') {
                    $cleanStates[$cleanKey] = (bool) $enabled;
                }
            }
            Setting::setValue('extension_states', json_encode($cleanStates), 'extensions');
        }

        $action = $validated['action'] ?? null;
        if ($action === 'clear_recents') {
            Setting::setValue('shell_recents_cleared_at', now()->toIso8601String(), 'shell');
        } elseif ($action === 'reset_groups') {
            Setting::setValue('shell_groups_reset_at', now()->toIso8601String(), 'shell');
        }

        $message = match ($action) {
            'clear_recents' => 'Recent workspace navigation history cleared.',
            'reset_groups' => 'Sidebar accordion group states reset.',
            default => 'Shell behavior and extension preferences saved.',
        };

        $decodedExt = json_decode((string) (Setting::getValue('extension_states') ?? '{}'), true);

        return response()->json([
            'status' => 'ok',
            'message' => $message,
            'shell' => [
                'demo_role' => Setting::getValue('shell_demo_role', 'admin'),
                'permission_policy' => Setting::getValue('shell_permission_policy', 'hide'),
                'unsaved_guard' => Setting::getValue('unsaved_guard_enabled', '1') === '1',
                'locale' => Setting::getValue('app_locale', 'en'),
                'extensions' => is_array($decodedExt) ? $decodedExt : [],
            ],
        ]);
    }

    protected function deleteStoredBrandLogo(?string $logoUrl): void
    {
        if (!$logoUrl || !Str::startsWith($logoUrl, '/storage/branding/')) {
            return;
        }

        $relativePath = Str::after($logoUrl, '/storage/');
        if ($relativePath !== '' && Storage::disk('public')->exists($relativePath)) {
            Storage::disk('public')->delete($relativePath);
        }
    }

    protected function canManageSettings(Request $request): bool
    {
        $user = $request->user();

        return $user !== null
            && ($user->hasRole('Super Admin') || $user->hasRole('Admin') || $user->can('manage settings'));
    }

    /**
     * Save global settings key-value store.
     */
    public function saveSettings(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage settings'], 'You do not have permission to update global settings.')) {
            return $denied;
        }

        $validated = $request->validate([
            'site_name' => ['required', 'string', 'max:255'],
            'support_email' => ['required', 'email', 'max:255'],
            'posts_per_page' => ['required', 'integer', 'min:1', 'max:100'],
            'allow_registrations' => ['required', Rule::in(['0', '1'])],
            'api_rate_limit_per_min' => ['nullable', 'integer', 'min:10', 'max:5000'],
            'timezone' => ['required', 'timezone'],
            'date_format' => ['required', Rule::in(array_keys(self::DATE_FORMAT_OPTIONS))],
            'time_format' => ['required', Rule::in(array_keys(self::TIME_FORMAT_OPTIONS))],
        ]);

        $dateTimeKeys = ['timezone', 'date_format', 'time_format'];

        foreach ($validated as $key => $value) {
            if ($key === 'api_rate_limit_per_min' && ($value === null || $value === '')) {
                continue;
            }
            $group = in_array($key, $dateTimeKeys, true) ? 'datetime' : ($key === 'api_rate_limit_per_min' ? 'api' : 'general');
            Setting::setValue($key, (string) $value, $group);
        }

        config([
            'app.timezone' => $validated['timezone'],
            'app.cms_date_format' => $validated['date_format'],
            'app.cms_time_format' => $validated['time_format'],
        ]);
        date_default_timezone_set($validated['timezone']);

        return back()->with('success', 'Settings and Date & Time configuration updated successfully.');
    }

    /**
     * Revert a non-sensitive configuration key back to a recorded historical value.
     */
    public function revertSettingHistory(Request $request, int $id)
    {
        if (!$this->canManageSettings($request)) {
            abort(403, 'You do not have permission to revert settings history.');
        }

        $history = SettingHistory::findOrFail($id);
        if ($history->is_sensitive || in_array($history->setting_key, Setting::SECRET_KEYS, true)) {
            return back()->with('error', 'Encrypted integration credentials cannot be auto-reverted from history.');
        }

        Setting::setValue(
            $history->setting_key,
            $history->old_value,
            $history->setting_group ?: 'general'
        );

        return back()->with('success', "Reverted setting \"{$history->setting_key}\" to previous value.");
    }

    /**
     * Show interactive API v1 documentation, OpenAPI spec link, and rate quota info.
     */
    public function apiDocs(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage settings', 'access dashboard'], 'You do not have permission to view API documentation.')) {
            return $denied;
        }

        $apiRateLimit = (int) (Setting::getValue('api_rate_limit_per_min', '60') ?: 60);
        return view('admin.api-docs.index', compact('apiRateLimit'));
    }

    /**
     * Show elite system health & server telemetry dashboard.
     */
    public function system(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['view system health'], 'You do not have permission to view system health diagnostics.')) {
            return $denied;
        }

        $dbPath = config('database.connections.sqlite.database');
        $dbSizeBytes = ($dbPath && is_file($dbPath)) ? (int) @filesize($dbPath) : 0;
        $dateFormat = config('app.cms_date_format', 'M d, Y');
        $timeFormat = config('app.cms_time_format', 'h:i A');

        $diskFreeBytes = (float) (@disk_free_space('.') ?: 0);
        $diskTotalBytes = (float) (@disk_total_space('.') ?: 1);
        $diskUsedBytes = max(0, $diskTotalBytes - $diskFreeBytes);
        $diskUsedPct = $diskTotalBytes > 0 ? round(($diskUsedBytes / $diskTotalBytes) * 100, 1) : 0;

        $memoryUsedMb = round(memory_get_usage(true) / 1048576, 2);
        $memoryPeakMb = round(memory_get_peak_usage(true) / 1048576, 2);
        $memoryLimitRaw = (string) ini_get('memory_limit');
        $memoryLimitMb = $this->parseIniSizeMb($memoryLimitRaw);
        $memoryPct = $memoryLimitMb > 0 ? min(100, round(($memoryPeakMb / $memoryLimitMb) * 100, 1)) : 12;

        $backupDir = storage_path('app' . DIRECTORY_SEPARATOR . 'backups');
        $backupFiles = is_dir($backupDir) ? collect(File::files($backupDir)) : collect();
        $backupsSizeKb = round($backupFiles->sum(fn ($f) => $f->getSize()) / 1024, 1);

        $tableCandidates = [
            ['label' => 'Published & Draft Posts', 'table' => 'posts', 'desc' => 'Blog articles & editorial drafts', 'icon' => 'bi-journal-richtext'],
            ['label' => 'Content Categories', 'table' => 'categories', 'desc' => 'Hierarchical topic taxonomy', 'icon' => 'bi-folder2-open'],
            ['label' => 'CMS Pages', 'table' => 'pages', 'desc' => 'Dynamic frontend landing pages', 'icon' => 'bi-file-earmark-code'],
            ['label' => 'Reader Comments', 'table' => 'comments', 'desc' => 'Moderated discussions & replies', 'icon' => 'bi-chat-left-text'],
            ['label' => 'Registered Users', 'table' => 'users', 'desc' => 'Admins, editors, and authors', 'icon' => 'bi-people'],
            ['label' => 'Media Library Assets', 'table' => 'media', 'desc' => 'WebP & uploaded binary files', 'icon' => 'bi-images'],
            ['label' => 'Active Sessions', 'table' => 'sessions', 'desc' => 'Authenticated browser sessions', 'icon' => 'bi-shield-lock'],
            ['label' => 'Global Settings', 'table' => 'settings', 'desc' => 'Site & date/time config keys', 'icon' => 'bi-sliders'],
        ];

        $tableMetrics = [];
        $maxRows = 1;
        foreach ($tableCandidates as $item) {
            $exists = Schema::hasTable($item['table']);
            $count = $exists ? (int) DB::table($item['table'])->count() : 0;
            $maxRows = max($maxRows, $count);
            $tableMetrics[] = array_merge($item, [
                'exists' => $exists,
                'count' => $count,
            ]);
        }
        foreach ($tableMetrics as &$metric) {
            $metric['pct'] = $metric['count'] > 0 ? max(6, round(($metric['count'] / $maxRows) * 100)) : 0;
        }
        unset($metric);

        $sqliteTablesCount = count(Schema::getTableListing());

        $dbDriver = DB::getDriverName();
        $requiredPdoExt = in_array($dbDriver, ['mysql', 'mariadb'], true) ? 'pdo_mysql' : 'pdo_sqlite';
        $extensions = collect([$requiredPdoExt, 'gd', 'mbstring', 'openssl', 'fileinfo', 'curl', 'json', 'zip'])
            ->unique()
            ->map(fn ($ext) => [
                'name' => $ext,
                'loaded' => extension_loaded($ext),
            ]);

        $directoryChecks = [
            ['label' => 'storage/', 'writable' => is_writable(storage_path())],
            ['label' => 'storage/app/public', 'writable' => is_writable(storage_path('app/public'))],
            ['label' => 'bootstrap/cache', 'writable' => is_writable(base_path('bootstrap/cache'))],
        ];

        $totalChecks = $extensions->count() + count($directoryChecks);
        $passedChecks = $extensions->where('loaded', true)->count() + collect($directoryChecks)->where('writable', true)->count();
        $readinessPct = $totalChecks > 0 ? round(($passedChecks / $totalChecks) * 100) : 100;

        $recentActivities = Schema::hasTable('activity_log')
            ? DB::table('activity_log')->latest()->limit(5)->get()
            : collect();

        $timezone = config('app.timezone', 'UTC');
        $now = \Illuminate\Support\Carbon::now($timezone);
        $scheduledPostsQuery = Schema::hasTable('posts')
            ? Post::query()->where('status', 'scheduled')->whereNull('deleted_at')
            : null;
        $nextScheduledPost = $scheduledPostsQuery
            ? (clone $scheduledPostsQuery)->whereNotNull('published_at')->orderBy('published_at')->first()
            : null;
        $schedulerLastRunAt = Schema::hasTable('settings')
            ? Setting::getValue('scheduler_last_run_at')
            : null;

        $productionChecklist = [
            [
                'label' => 'Production Environment',
                'ok' => app()->isProduction(),
                'current' => app()->environment(),
                'target' => 'APP_ENV=production',
            ],
            [
                'label' => 'Debug Mode Disabled',
                'ok' => ! config('app.debug'),
                'current' => config('app.debug') ? 'Enabled (Unsafe in prod)' : 'Disabled',
                'target' => 'APP_DEBUG=false',
            ],
            [
                'label' => 'Application Key Configured',
                'ok' => ! empty(config('app.key')),
                'current' => ! empty(config('app.key')) ? 'Configured' : 'Missing',
                'target' => 'php artisan key:generate',
            ],
            [
                'label' => 'HTTPS Canonical URL',
                'ok' => str_starts_with((string) config('app.url'), 'https://'),
                'current' => (string) config('app.url'),
                'target' => 'APP_URL=https://yourdomain.com',
            ],
            [
                'label' => 'Mail Transport Configured',
                'ok' => ! in_array((string) config('mail.default'), ['log', 'array'], true),
                'current' => (string) config('mail.default'),
                'target' => 'SMTP / SES / Resend / Postmark',
            ],
            [
                'label' => 'Background Queue Worker',
                'ok' => (string) config('queue.default') !== 'sync',
                'current' => (string) config('queue.default'),
                'target' => 'QUEUE_CONNECTION=database or redis',
            ],
            [
                'label' => 'Session HttpOnly & SameSite',
                'ok' => (bool) config('session.http_only', true),
                'current' => (config('session.http_only', true) ? 'HttpOnly' : 'Exposed') . ' • ' . (config('session.same_site') ?: 'lax'),
                'target' => 'SESSION_HTTP_ONLY=true',
            ],
            [
                'label' => 'Scheduler Cron Heartbeat',
                'ok' => ! empty($schedulerLastRunAt),
                'current' => $schedulerLastRunAt ? 'Active' : 'Waiting for first run',
                'target' => '* * * * * php artisan schedule:run',
            ],
        ];

        $system = [
            'os' => PHP_OS,
            'os_family' => PHP_OS_FAMILY,
            'php_version' => PHP_VERSION,
            'php_sapi' => PHP_SAPI,
            'laravel_version' => app()->version(),
            'environment' => app()->environment(),
            'debug_mode' => (bool) config('app.debug'),
            'cache_driver' => config('cache.default'),
            'session_driver' => config('session.driver'),
            'queue_driver' => config('queue.default'),
            'db_engine' => 'SQLite',
            'db_version' => class_exists(\SQLite3::class) ? \SQLite3::version()['versionString'] : '3.x',
            'db_path' => basename((string) $dbPath),
            'db_size' => $dbSizeBytes ? round($dbSizeBytes / 1024, 1) . ' KB' : '0 KB',
            'tables_count' => $sqliteTablesCount,
            'disk_free' => round($diskFreeBytes / 1073741824, 2) . ' GB',
            'disk_used' => round($diskUsedBytes / 1073741824, 2) . ' GB',
            'disk_total' => round($diskTotalBytes / 1073741824, 2) . ' GB',
            'disk_used_pct' => $diskUsedPct,
            'memory_used_mb' => $memoryUsedMb,
            'memory_peak_mb' => $memoryPeakMb,
            'memory_limit' => $memoryLimitRaw,
            'memory_pct' => $memoryPct,
            'upload_max_filesize' => (string) ini_get('upload_max_filesize'),
            'post_max_size' => (string) ini_get('post_max_size'),
            'max_execution_time' => (string) ini_get('max_execution_time') . 's',
            'backups_count' => $backupFiles->count(),
            'backups_size_kb' => $backupsSizeKb,
            'readiness_pct' => $readinessPct,
            'passed_checks' => $passedChecks,
            'total_checks' => $totalChecks,
            'timezone' => $timezone,
            'server_time' => $now->format($dateFormat . ' • ' . $timeFormat),
            'scheduled_pending_count' => $scheduledPostsQuery ? (clone $scheduledPostsQuery)->count() : 0,
            'scheduled_due_count' => $scheduledPostsQuery
                ? (clone $scheduledPostsQuery)->whereNotNull('published_at')->where('published_at', '<=', $now)->count()
                : 0,
            'next_scheduled_title' => $nextScheduledPost?->title,
            'next_scheduled_at' => $nextScheduledPost?->published_at
                ? $nextScheduledPost->published_at->copy()->setTimezone($timezone)->format($dateFormat . ' • ' . $timeFormat)
                : null,
            'scheduler_last_run_at' => $schedulerLastRunAt,
            'cron_command' => '* * * * * cd ' . base_path() . ' && php artisan schedule:run >> /dev/null 2>&1',
        ];

        return view('admin.system.index', compact(
            'system',
            'tableMetrics',
            'extensions',
            'directoryChecks',
            'recentActivities',
            'productionChecklist',
            'dateFormat',
            'timeFormat'
        ));
    }

    /**
     * Clear compiled views, route cache, config cache, and application cache.
     */
    public function clearSystemCache(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['view system health', 'manage settings'], 'You do not have permission to clear system caches.')) {
            return $denied;
        }

        try {
            Artisan::call('view:clear');
            Artisan::call('route:clear');
            Artisan::call('cache:clear');
            Artisan::call('config:clear');

            activity('system')
                ->causedBy(auth()->user())
                ->event('maintenance')
                ->log('Cleared application, route, config, and compiled view caches');
        } catch (\Throwable $e) {
            return back()->with('error', 'Cache clear encountered an error: ' . $e->getMessage());
        }

        return redirect()
            ->route('admin.system.index')
            ->with('success', 'Application, route, config, and compiled view caches cleared successfully.');
    }

    /**
     * Manually execute the scheduled post publisher and record a scheduler heartbeat.
     */
    public function runScheduler(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['view system health', 'manage settings'], 'You do not have permission to run the post scheduler.')) {
            return $denied;
        }

        $publishedCount = ScheduledPostPublisher::publishDue(true);

        if (Schema::hasTable('activity_log') && function_exists('activity')) {
            activity('system')
                ->causedBy(auth()->user())
                ->event('scheduler')
                ->withProperties(['published_count' => $publishedCount])
                ->log("Executed scheduled post publisher ({$publishedCount} post(s) published)");
        }

        $message = $publishedCount > 0
            ? "Scheduler executed cleanly: {$publishedCount} due post(s) published."
            : 'Scheduler executed cleanly: no scheduled posts were due at this time.';

        return redirect()
            ->route('admin.system.index')
            ->with('success', $message);
    }

    protected function parseIniSizeMb(string $value): float
    {
        $trimmed = trim($value);
        if ($trimmed === '' || $trimmed === '-1') {
            return 0;
        }
        $unit = strtolower(substr($trimmed, -1));
        $num = (float) $trimmed;
        return match ($unit) {
            'g' => $num * 1024,
            'm' => $num,
            'k' => $num / 1024,
            default => $num / 1048576,
        };
    }
}
