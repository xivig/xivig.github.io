@extends('layouts.admin')

@section('title', 'Admin Dashboard')

@php
    use Illuminate\Support\Facades\Schema;
    use Modules\Blog\Models\Post;
    use App\Models\Contact;
    use Modules\Newsletter\Models\NewsletterSubscriber;

    $totalPosts = $totalPosts ?? 0;
    $pendingComments = $pendingComments ?? 0;
    $systemUsers = $systemUsers ?? 0;
    $totalViews = $totalViews ?? 0;
    $activities = $activities ?? collect();
    $users = $users ?? collect();

    $publishedCount = Schema::hasTable('posts') ? Post::where('status', 'published')->count() : 0;
    $draftCount = Schema::hasTable('posts') ? Post::where('status', 'draft')->count() : 0;
    $scheduledCount = Schema::hasTable('posts') ? Post::where('status', 'scheduled')->count() : 0;
    $unreadContacts = Schema::hasTable('contacts') ? Contact::where('status', 'unread')->count() : 0;
    $subscribersCount = Schema::hasTable('newsletter_subscribers') ? NewsletterSubscriber::where('status', 'subscribed')->count() : 0;
    $recentPosts = Schema::hasTable('posts')
        ? Post::with(['author', 'categories'])->latest()->limit(6)->get()
        : collect();

    $timelineItems = $activities->map(function ($act) {
        $moduleLabel = !empty($act->log_name)
            ? ucfirst((string) $act->log_name)
            : (class_basename($act->subject_type ?? '') ?: 'System');
        $actorName = isset($act->causer) && $act->causer ? $act->causer->name : 'System';
        $eventName = ucfirst(str_replace('_', ' ', (string) ($act->event ?? 'logged')));
        $eventLower = strtolower((string) ($act->event ?? ''));

        $badge = 'primary';
        $icon = 'bi-activity';
        if (str_contains($eventLower, 'delete') || str_contains($eventLower, 'revoke') || str_contains($eventLower, 'prune')) {
            $badge = 'danger';
            $icon = 'bi-trash';
        } elseif (str_contains($eventLower, 'create') || str_contains($eventLower, 'restore') || str_contains($eventLower, 'login')) {
            $badge = 'success';
            $icon = 'bi-plus-circle';
        } elseif (str_contains($eventLower, 'password') || str_contains($eventLower, 'token')) {
            $badge = 'warning';
            $icon = 'bi-shield-lock';
        }

        return [
            'id' => 'act-' . ($act->id ?? uniqid()),
            'title' => $act->description ?? 'System Event',
            'detail' => "{$eventName} • {$moduleLabel} • By {$actorName}",
            'time' => isset($act->created_at) ? \Carbon\Carbon::parse($act->created_at)->diffForHumans() : 'Just now',
            'category' => $moduleLabel,
            'badge' => $badge,
            'icon' => $icon,
        ];
    })->values()->all();

    if (empty($timelineItems)) {
        $timelineItems = [
            [
                'id' => 'act-seed',
                'title' => 'CMS Workspace Ready',
                'detail' => 'Roles, permissions, and content modules initialized cleanly.',
                'time' => 'Just now',
                'category' => 'System',
                'badge' => 'success',
                'icon' => 'bi-shield-check',
            ],
        ];
    }

    $alertItems = [];
    if ($pendingComments > 0) {
        $alertItems[] = [
            'id' => 'alert-comments',
            'title' => $pendingComments . ' Comment' . ($pendingComments === 1 ? '' : 's') . ' Awaiting Moderation',
            'detail' => 'Review pending reader replies in Comments',
            'severity' => 'warning',
            'time' => 'Queue',
        ];
    }
    if ($unreadContacts > 0) {
        $alertItems[] = [
            'id' => 'alert-contacts',
            'title' => $unreadContacts . ' Unread Contact Message' . ($unreadContacts === 1 ? '' : 's'),
            'detail' => 'Check incoming inquiries in Contact Messages',
            'severity' => 'info',
            'time' => 'Inbox',
        ];
    }
    if ($draftCount > 0) {
        $alertItems[] = [
            'id' => 'alert-drafts',
            'title' => $draftCount . ' Draft Article' . ($draftCount === 1 ? '' : 's') . ' in Progress',
            'detail' => 'Continue editing unpublished drafts in Posts',
            'severity' => 'primary',
            'time' => 'Editorial',
        ];
    }
    $alertItems[] = [
        'id' => 'alert-subs',
        'title' => $subscribersCount . ' Active Newsletter Subscriber' . ($subscribersCount === 1 ? '' : 's'),
        'detail' => 'Audience list synced with Newsletter module',
        'severity' => 'success',
        'time' => 'Live',
    ];

    $postSeriesLabels = $recentPosts->count() > 0
        ? $recentPosts->reverse()->map(fn ($p) => \Illuminate\Support\Str::limit($p->title, 14))->values()->all()
        : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    $postViewsSeries = $recentPosts->count() > 0
        ? $recentPosts->reverse()->map(fn ($p) => (int) ($p->views ?? 0))->values()->all()
        : [12, 19, 15, 28, 22, 34];
    $postLikesSeries = $recentPosts->count() > 0
        ? $recentPosts->reverse()->map(fn ($p) => (int) ($p->likes ?? 0) + (int) ($p->shares ?? 0))->values()->all()
        : [4, 7, 5, 11, 9, 14];

    $xivigDashboardData = [
        'meta' => [
            'dashboardId' => 'dashboard-v1',
            'title' => 'Enterprise CMS Overview',
            'dataSource' => 'laravel-db',
        ],
        'kpis' => [
            'revenue' => ['label' => 'Total Posts', 'baseValue' => $totalPosts, 'prefix' => '', 'trend' => $publishedCount . ' live', 'context' => 'content articles'],
            'users' => ['label' => 'System Users', 'baseValue' => $systemUsers, 'prefix' => '', 'trend' => 'Active', 'context' => 'configured accounts'],
            'orders' => ['label' => 'Post Views', 'baseValue' => $totalViews, 'prefix' => '', 'trend' => $subscribersCount . ' subs', 'context' => 'cumulative reads'],
            'projects' => ['label' => 'Pending Comments', 'baseValue' => $pendingComments, 'prefix' => '', 'trend' => $unreadContacts . ' inbox', 'context' => 'moderation queue'],
        ],
        'revenueOrdersSeries' => [
            'labels' => $postSeriesLabels,
            'revenueK' => $postViewsSeries,
            'ordersCount' => $postLikesSeries,
        ],
        'projectStats' => [
            'completed' => $publishedCount,
            'inProgress' => $draftCount,
            'planned' => $scheduledCount,
            'atRisk' => $pendingComments,
            'velocitySparkline' => !empty($postViewsSeries) ? $postViewsSeries : [8, 14, 11, 18, 24, 30],
        ],
        'systemHealth' => [
            'cpuLoad' => 24,
            'memoryUsage' => 46,
            'errorRate' => 1,
            'availability' => 99,
            'latencyMs' => 14,
        ],
        'activityTimeline' => $timelineItems,
        'recentTransactions' => [],
        'notifications' => $alertItems,
    ];

    $userName = Auth::user()?->name ?? 'Admin User';
@endphp

@section('head_scripts')
    <style>
        .dashboard-grid .widget-drag-handle,
        .dashboard-grid .dashboard-widget-card > .d-flex:first-child,
        .dashboard-grid .dashboard-widget-card > .card-header {
            cursor: grab;
            user-select: none;
            -webkit-user-select: none;
            touch-action: none;
        }
        .dashboard-grid .dashboard-widget-card > .d-flex:first-child a,
        .dashboard-grid .dashboard-widget-card > .d-flex:first-child button,
        .dashboard-grid .dashboard-widget-card > .d-flex:first-child select,
        .dashboard-grid .dashboard-widget-card > .card-header a,
        .dashboard-grid .dashboard-widget-card > .card-header button,
        .dashboard-grid .dashboard-widget-card > .card-header select {
            cursor: pointer;
            touch-action: auto;
        }
        .dashboard-widget-chosen .dashboard-widget-card {
            box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
        }
        .dashboard-widget-dragging {
            opacity: 0.94 !important;
            cursor: grabbing !important;
            pointer-events: none !important;
            z-index: 1080 !important;
        }
        .dashboard-widget-dragging .dashboard-widget-card {
            box-shadow: 0 22px 44px rgba(15, 23, 42, 0.22) !important;
        }
    </style>
    <script>
        window.XIVIG_DASHBOARD_DATA = { "dashboard-v1": @json($xivigDashboardData) };
    </script>
@endsection

@section('page_header')
    <div class="page-header rounded-4 overflow-hidden position-relative">
        <div class="page-header__inner d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="page-header__left">
                <nav class="page-header__nav mb-1" aria-label="breadcrumb">
                    <ol class="breadcrumb mb-0" id="pageBreadcrumbList">
                        <li class="breadcrumb-item"><a href="{{ url('/') }}">Home</a></li>
                        <li class="breadcrumb-item active" aria-current="page">Admin Dashboard</li>
                    </ol>
                </nav>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <h1 class="page-header__title mb-0" id="pageHeaderTitle">Dashboard</h1>
                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-circle btn-icon-circle--sm page-header__fav-btn" id="pageFavoriteBtn" aria-label="Bookmark or pin current page" aria-pressed="false" title="Bookmark page (Alt+P)">
                        <i class="bi bi-star" aria-hidden="true"></i>
                    </button>
                </div>
            </div>
            <div class="page-header__right d-flex align-items-center gap-2.5 flex-wrap">
                <a href="{{ route('admin.posts.create') }}" class="btn btn-primary shadow-sm rounded-pill px-4 py-2 fw-bold text-decoration-none" id="pagePrimaryActionBtn" data-page-action-handled="true">
                    <i class="bi bi-plus-lg me-1" aria-hidden="true"></i> New Post
                </a>
            </div>
        </div>
    </div>
@endsection

@section('content')
    <div class="alert alert-info border-0 rounded-4 py-2 px-3 mb-4 d-flex align-items-center justify-content-between flex-wrap gap-2 small" role="note">
        <div class="d-flex align-items-center gap-2">
            <i class="bi bi-info-circle-fill flex-shrink-0" aria-hidden="true"></i>
            <span><strong>Welcome back, {{ $userName }}:</strong> Live overview of your Enterprise Laravel Blog CMS &bull; Current time: <strong>{{ now()->format(config('app.cms_date_format', 'M d, Y') . ' • ' . config('app.cms_time_format', 'h:i A')) }}</strong></span>
        </div>
        <a href="{{ url('/admin/posts') }}" class="fw-bold text-decoration-none small">Manage All Posts <i class="bi bi-arrow-right" aria-hidden="true"></i></a>
    </div>

    <div class="card card-box border-0 shadow-sm rounded-4 p-3 mb-4 dashboard-toolbar" role="region" aria-label="Dashboard controls">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div class="d-flex flex-wrap align-items-center gap-2">
                <div class="d-flex align-items-center gap-1.5">
                    <label for="dashboardDateRange" class="extra-small fw-bold text-muted text-uppercase mb-0">Range</label>
                    <select id="dashboardDateRange" class="form-select form-select-sm rounded-pill fw-semibold" style="width: auto; min-width: 145px;">
                        <option value="7d">Last 7 Days</option>
                        <option value="30d" selected>Last 30 Days</option>
                        <option value="90d">Last 90 Days</option>
                        <option value="ytd">Year to Date</option>
                        <option value="custom">Custom Range</option>
                    </select>
                </div>
                <div id="customDateRangeWrap" class="d-none d-flex flex-wrap align-items-center gap-1.5">
                    <label class="visually-hidden" for="dashboardDateStart">Start date</label>
                    <input type="date" id="dashboardDateStart" class="form-control form-control-sm rounded-pill" style="width: auto;">
                    <span class="text-muted extra-small">to</span>
                    <label class="visually-hidden" for="dashboardDateEnd">End date</label>
                    <input type="date" id="dashboardDateEnd" class="form-control form-control-sm rounded-pill" style="width: auto;">
                    <button type="button" id="applyCustomDateBtn" class="btn btn-sm btn-primary rounded-pill px-3 fw-semibold">Apply</button>
                </div>
                <div class="d-flex align-items-center gap-1.5 ms-md-2">
                    <label for="dashboardLayoutMode" class="extra-small fw-bold text-muted text-uppercase mb-0">Layout</label>
                    <select id="dashboardLayoutMode" class="form-select form-select-sm rounded-pill fw-semibold" style="width: auto;">
                        <option value="standard">Standard Grid</option>
                        <option value="compact">Compact (3-Col)</option>
                        <option value="focus">Wide Focus (1-Col)</option>
                    </select>
                </div>
                <div class="dropdown">
                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill dropdown-toggle fw-semibold px-3" data-bs-toggle="dropdown" aria-expanded="false">
                        <i class="bi bi-layout-wtf me-1" aria-hidden="true"></i> Widgets
                    </button>
                    <div class="dropdown-menu rounded-4 p-2 shadow" style="min-width: 230px;">
                        <div class="dropdown-header extra-small text-uppercase fw-bold px-2">Show / Hide Cards</div>
                        <div id="widgetVisibilityMenu"></div>
                        <hr class="dropdown-divider my-1">
                        <button type="button" id="resetDashboardLayoutBtn" class="dropdown-item text-danger small fw-semibold rounded-3">
                            <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i> Reset Layout &amp; Order
                        </button>
                    </div>
                </div>
            </div>

            <div class="d-flex flex-wrap align-items-center gap-2">
                <div class="dropdown">
                    <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 dropdown-toggle fw-semibold" data-bs-toggle="dropdown" aria-expanded="false">
                        <i class="bi bi-download me-1" aria-hidden="true"></i> Export
                    </button>
                    <ul class="dropdown-menu dropdown-menu-end rounded-4 shadow">
                        <li><button type="button" class="dropdown-item small" id="exportDashboardCsv"><i class="bi bi-filetype-csv me-2 text-primary" aria-hidden="true"></i> Export CSV (.csv)</button></li>
                        <li><button type="button" class="dropdown-item small" id="exportDashboardExcel"><i class="bi bi-file-earmark-spreadsheet me-2 text-success" aria-hidden="true"></i> Export Excel (.xls)</button></li>
                        <li><button type="button" class="dropdown-item small" id="exportDashboardPdf"><i class="bi bi-filetype-pdf me-2 text-danger" aria-hidden="true"></i> Export PDF (.pdf)</button></li>
                    </ul>
                </div>
                <button type="button" id="dashboardRefreshBtn" class="btn btn-sm btn-primary rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1.5">
                    <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
                    <span>Refresh</span>
                </button>
                <span class="extra-small text-muted d-inline-flex align-items-center gap-1" aria-live="polite">
                    <i class="bi bi-clock" aria-hidden="true"></i> Updated: <time id="dashboardLastUpdated" class="fw-semibold text-main">--:--:--</time>
                </span>
            </div>
        </div>
    </div>

    <!-- Live CMS KPI Cards -->
    <div class="row g-4 mb-4" id="dashboardV1Kpis">
        <div class="col-sm-6 col-xl-3">
            <div class="stat-card card-box h-100">
                <div class="stat-card__header">
                    <span class="stat-card__tag">TOTAL POSTS</span>
                    <div class="stat-card__icon stat-card__icon--primary"><i class="bi bi-file-earmark-post" aria-hidden="true"></i></div>
                </div>
                <div class="stat-card__body">
                    <div class="stat-card__info">
                        <h3 class="stat-card__value">{{ $totalPosts }}</h3>
                        <div class="stat-card__label">Published &amp; Draft Articles</div>
                    </div>
                </div>
                <div class="stat-card__footer">
                    <span class="stat-card__trend stat-card__trend--up">{{ $publishedCount }} live</span>
                    <span class="stat-card__context">{{ $draftCount }} drafts &bull; {{ $scheduledCount }} scheduled</span>
                </div>
            </div>
        </div>

        <div class="col-sm-6 col-xl-3">
            <div class="stat-card card-box h-100">
                <div class="stat-card__header">
                    <span class="stat-card__tag">PENDING COMMENTS</span>
                    <div class="stat-card__icon stat-card__icon--warning"><i class="bi bi-chat-left-text" aria-hidden="true"></i></div>
                </div>
                <div class="stat-card__body">
                    <div class="stat-card__info">
                        <h3 class="stat-card__value">{{ $pendingComments }}</h3>
                        <div class="stat-card__label">Moderation Queue</div>
                    </div>
                </div>
                <div class="stat-card__footer">
                    <span class="stat-card__trend {{ $pendingComments > 0 ? 'stat-card__trend--down' : 'stat-card__trend--up' }}">{{ $pendingComments > 0 ? 'Needs review' : 'Clear' }}</span>
                    <span class="stat-card__context"><a href="{{ url('/admin/comments') }}" class="text-decoration-none">Open queue</a></span>
                </div>
            </div>
        </div>

        <div class="col-sm-6 col-xl-3">
            <div class="stat-card card-box h-100">
                <div class="stat-card__header">
                    <span class="stat-card__tag">SYSTEM USERS</span>
                    <div class="stat-card__icon stat-card__icon--success"><i class="bi bi-people-fill" aria-hidden="true"></i></div>
                </div>
                <div class="stat-card__body">
                    <div class="stat-card__info">
                        <h3 class="stat-card__value">{{ $systemUsers }}</h3>
                        <div class="stat-card__label">Configured Accounts</div>
                    </div>
                </div>
                <div class="stat-card__footer">
                    <span class="stat-card__trend stat-card__trend--up">RBAC Active</span>
                    <span class="stat-card__context"><a href="{{ url('/admin/users') }}" class="text-decoration-none">Manage roles</a></span>
                </div>
            </div>
        </div>

        <div class="col-sm-6 col-xl-3">
            <div class="stat-card card-box h-100">
                <div class="stat-card__header">
                    <span class="stat-card__tag">POST VIEWS</span>
                    <div class="stat-card__icon stat-card__icon--info"><i class="bi bi-eye-fill" aria-hidden="true"></i></div>
                </div>
                <div class="stat-card__body">
                    <div class="stat-card__info">
                        <h3 class="stat-card__value">{{ number_format($totalViews) }}</h3>
                        <div class="stat-card__label">Cumulative Article Reads</div>
                    </div>
                </div>
                <div class="stat-card__footer">
                    <span class="stat-card__trend stat-card__trend--up">{{ $subscribersCount }} subs</span>
                    <span class="stat-card__context">{{ $unreadContacts }} unread messages</span>
                </div>
            </div>
        </div>
    </div>

    <!-- Reorderable XIVIG Dashboard Widget Grid -->
    <div class="row g-4 dashboard-grid" id="dashboardV1Grid">
        <div class="col-lg-8 dashboard-widget-col" data-widget-id="revenue-orders" data-widget-title="Article Views & Engagement">
            <section class="card card-box dashboard-widget-card h-100 p-4" aria-label="Article Views and Engagement">
                <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                    <div class="d-flex align-items-center gap-2">
                        <span class="widget-drag-handle" title="Drag to reorder card" aria-hidden="true"><i class="bi bi-grip-vertical"></i></span>
                        <div>
                            <h5 class="mb-0 fw-bold text-main">Article Views &amp; Engagement</h5>
                            <p class="text-muted extra-small mb-0">Live readership and interactions across recent posts</p>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-1">
                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 extra-small widget-table-toggle" aria-expanded="false" aria-label="Toggle data table">
                            <i class="bi bi-table me-1" aria-hidden="true"></i> Table
                        </button>
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-up" title="Move widget up" aria-label="Move up" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-up extra-small" aria-hidden="true"></i></button>
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-down" title="Move widget down" aria-label="Move down" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-down extra-small" aria-hidden="true"></i></button>
                    </div>
                </div>
                <div class="widget-state-layer d-none"></div>
                <div class="widget-body-content">
                    <div id="activities-chart" style="min-height: 310px;" role="img" aria-label="Area chart of article views and engagement"></div>
                    <div class="widget-data-table d-none"></div>
                </div>
            </section>
        </div>

        <div class="col-lg-4 dashboard-widget-col" data-widget-id="system-health" data-widget-title="System Status">
            <section class="card card-box dashboard-widget-card h-100 p-4" aria-label="System Status">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div class="d-flex align-items-center gap-2">
                        <span class="widget-drag-handle" title="Drag to reorder card" aria-hidden="true"><i class="bi bi-grip-vertical"></i></span>
                        <div>
                            <h5 class="mb-0 fw-bold text-main">System Status</h5>
                            <p class="text-muted extra-small mb-0">PHP {{ PHP_VERSION }} &bull; SQLite &bull; Storage Healthy</p>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-1">
                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 extra-small widget-table-toggle" aria-expanded="false" aria-label="Toggle System Health data table">
                            <i class="bi bi-table me-1" aria-hidden="true"></i> Table
                        </button>
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-up" aria-label="Move System Status up" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-up extra-small" aria-hidden="true"></i></button>
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-down" aria-label="Move System Status down" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-down extra-small" aria-hidden="true"></i></button>
                    </div>
                </div>
                <div class="widget-state-layer d-none"></div>
                <div class="widget-body-content">
                    <div id="health-chart" style="min-height: 270px;" role="img" aria-label="Radial gauge chart showing system health metrics"></div>
                    <div class="d-flex justify-content-around text-center pt-2 border-top border-secondary border-opacity-10">
                        <div><span class="d-block extra-small text-muted">PHP</span><strong class="text-primary small">{{ PHP_MAJOR_VERSION }}.{{ PHP_MINOR_VERSION }}</strong></div>
                        <div><span class="d-block extra-small text-muted">Database</span><strong class="text-info small">SQLite</strong></div>
                        <div><span class="d-block extra-small text-muted">Storage</span><strong class="text-success small">Healthy</strong></div>
                    </div>
                    <div class="widget-data-table d-none"></div>
                </div>
            </section>
        </div>

        <div class="col-lg-4 dashboard-widget-col" data-widget-id="project-stats" data-widget-title="Content Breakdown">
            <section class="card card-box dashboard-widget-card h-100 p-4" aria-label="Content Breakdown">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                    <div class="d-flex align-items-center gap-2">
                        <span class="widget-drag-handle" title="Drag to reorder card" aria-hidden="true"><i class="bi bi-grip-vertical"></i></span>
                        <div>
                            <h5 class="mb-0 fw-bold text-main">Content Breakdown</h5>
                            <p class="text-muted extra-small mb-0">Publishing status &amp; reader engagement</p>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-1">
                        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 extra-small widget-table-toggle" aria-expanded="false" aria-label="Toggle Content Breakdown data table">
                            <i class="bi bi-table me-1" aria-hidden="true"></i> Table
                        </button>
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-up" aria-label="Move Content Breakdown up" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-up extra-small" aria-hidden="true"></i></button>
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-down" aria-label="Move Content Breakdown down" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-down extra-small" aria-hidden="true"></i></button>
                    </div>
                </div>
                <div class="widget-state-layer d-none"></div>
                <div class="widget-body-content">
                    <div class="row g-2 mb-3">
                        <div class="col-6"><div class="p-2.5 rounded-3 bg-body-tertiary border"><span class="extra-small text-muted d-block">Published</span><strong class="fs-5 text-success">{{ $publishedCount }}</strong></div></div>
                        <div class="col-6"><div class="p-2.5 rounded-3 bg-body-tertiary border"><span class="extra-small text-muted d-block">Drafts</span><strong class="fs-5 text-primary">{{ $draftCount }}</strong></div></div>
                        <div class="col-6"><div class="p-2.5 rounded-3 bg-body-tertiary border"><span class="extra-small text-muted d-block">Scheduled</span><strong class="fs-5 text-info">{{ $scheduledCount }}</strong></div></div>
                        <div class="col-6"><div class="p-2.5 rounded-3 bg-body-tertiary border"><span class="extra-small text-muted d-block">Pending Queue</span><strong class="fs-5 text-danger">{{ $pendingComments }}</strong></div></div>
                    </div>
                    <div class="d-flex align-items-center justify-content-between pt-2 border-top">
                        <span class="extra-small text-muted fw-semibold">Readership Trend</span>
                        <div id="deployment-chart" style="width: 140px; min-height: 56px;"></div>
                    </div>
                    <div class="widget-data-table d-none"></div>
                </div>
            </section>
        </div>

        <div class="col-lg-4 dashboard-widget-col" data-widget-id="cms-shortcuts" data-widget-title="CMS Modules">
            <section class="card card-box dashboard-widget-card h-100 p-4" aria-label="CMS Modules">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                    <div class="d-flex align-items-center gap-2">
                        <span class="widget-drag-handle" title="Drag to reorder card" aria-hidden="true"><i class="bi bi-grip-vertical"></i></span>
                        <div>
                            <h5 class="mb-0 fw-bold text-main">CMS Modules</h5>
                            <p class="text-muted extra-small mb-0">Modular publishing workflows</p>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-1">
                        <a href="{{ url('/admin/posts') }}" class="btn btn-sm btn-outline-primary rounded-pill px-2.5 extra-small fw-semibold me-1">All Posts</a>
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-up" aria-label="Move CMS Modules up" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-up extra-small" aria-hidden="true"></i></button>
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-down" aria-label="Move CMS Modules down" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-down extra-small" aria-hidden="true"></i></button>
                    </div>
                </div>
                <div class="widget-state-layer d-none"></div>
                <div class="widget-body-content">
                    <div class="row g-3">
                        <div class="col-6"><a class="btn btn-outline-secondary dashboard-quick-action w-100 d-flex flex-column align-items-center justify-content-center gap-1 extra-small fw-semibold" href="{{ url('/admin/categories') }}"><i class="bi bi-tags fs-6" aria-hidden="true"></i><span>Categories</span></a></div>
                        <div class="col-6"><a class="btn btn-outline-secondary dashboard-quick-action w-100 d-flex flex-column align-items-center justify-content-center gap-1 extra-small fw-semibold" href="{{ url('/admin/menus') }}"><i class="bi bi-list-nested fs-6" aria-hidden="true"></i><span>Menu Builder</span></a></div>
                        <div class="col-6"><a class="btn btn-outline-secondary dashboard-quick-action w-100 d-flex flex-column align-items-center justify-content-center gap-1 extra-small fw-semibold" href="{{ route('admin.contacts.index') }}"><i class="bi bi-envelope-open fs-6" aria-hidden="true"></i><span>Contact Inbox</span></a></div>
                        <div class="col-6"><a class="btn btn-outline-secondary dashboard-quick-action w-100 d-flex flex-column align-items-center justify-content-center gap-1 extra-small fw-semibold" href="{{ url('/admin/newsletter') }}"><i class="bi bi-envelope-paper fs-6" aria-hidden="true"></i><span>Newsletter</span></a></div>
                    </div>
                </div>
            </section>
        </div>

        <div class="col-lg-4 dashboard-widget-col" data-widget-id="quick-actions" data-widget-title="Quick Actions">
            <section class="card card-box dashboard-widget-card h-100 p-4" aria-label="Quick Actions">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                    <div class="d-flex align-items-center gap-2">
                        <span class="widget-drag-handle" title="Drag to reorder card" aria-hidden="true"><i class="bi bi-grip-vertical"></i></span>
                        <div>
                            <h5 class="mb-0 fw-bold text-main">Quick Actions</h5>
                            <p class="text-muted extra-small mb-0">CMS editorial shortcuts</p>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-1">
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-up" aria-label="Move Quick Actions up" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-up extra-small" aria-hidden="true"></i></button>
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-down" aria-label="Move Quick Actions down" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-down extra-small" aria-hidden="true"></i></button>
                    </div>
                </div>
                <div class="widget-state-layer d-none"></div>
                <div class="widget-body-content">
                    <div class="row g-3">
                        <div class="col-6"><a href="{{ route('admin.posts.create') }}" class="btn btn-outline-primary dashboard-quick-action w-100 d-flex flex-column align-items-center justify-content-center gap-1 extra-small fw-semibold"><i class="bi bi-plus-circle fs-6" aria-hidden="true"></i><span>New Post</span></a></div>
                        <div class="col-6"><a href="{{ url('/admin/media') }}" class="btn btn-outline-secondary dashboard-quick-action w-100 d-flex flex-column align-items-center justify-content-center gap-1 extra-small fw-semibold"><i class="bi bi-upload fs-6" aria-hidden="true"></i><span>Upload Media</span></a></div>
                        <div class="col-6"><a href="{{ url('/admin/pages') }}" class="btn btn-outline-secondary dashboard-quick-action w-100 d-flex flex-column align-items-center justify-content-center gap-1 extra-small fw-semibold"><i class="bi bi-file-earmark-plus fs-6" aria-hidden="true"></i><span>Create Page</span></a></div>
                        <div class="col-6"><a href="{{ url('/admin/seo/redirects') }}" class="btn btn-outline-info dashboard-quick-action w-100 d-flex flex-column align-items-center justify-content-center gap-1 extra-small fw-semibold"><i class="bi bi-search-heart fs-6" aria-hidden="true"></i><span>SEO Redirects</span></a></div>
                        <div class="col-6"><a href="{{ url('/admin/users') }}" class="btn btn-outline-secondary dashboard-quick-action w-100 d-flex flex-column align-items-center justify-content-center gap-1 extra-small fw-semibold"><i class="bi bi-people fs-6" aria-hidden="true"></i><span>Users &amp; Roles</span></a></div>
                        <div class="col-6"><a href="{{ url('/admin/settings') }}" class="btn btn-outline-secondary dashboard-quick-action w-100 d-flex flex-column align-items-center justify-content-center gap-1 extra-small fw-semibold"><i class="bi bi-sliders fs-6" aria-hidden="true"></i><span>Settings</span></a></div>
                    </div>
                </div>
            </section>
        </div>

        <div class="col-lg-7 dashboard-widget-col" data-widget-id="recent-posts" data-widget-title="Recent Articles">
            <section class="card card-box dashboard-widget-card h-100 p-4" aria-label="Recent Articles">
                <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                    <div class="d-flex align-items-center gap-2">
                        <span class="widget-drag-handle" title="Drag to reorder card" aria-hidden="true"><i class="bi bi-grip-vertical"></i></span>
                        <div>
                            <h5 class="mb-0 fw-bold text-main">Recent Articles</h5>
                            <p class="text-muted extra-small mb-0">Latest posts across published, draft, and scheduled states</p>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-1">
                        <label class="visually-hidden" for="postStatusFilter">Filter posts by status</label>
                        <select id="postStatusFilter" class="form-select form-select-sm rounded-pill" style="width: auto;">
                            <option value="all">All Status</option>
                            <option value="published">Published</option>
                            <option value="draft">Draft</option>
                            <option value="scheduled">Scheduled</option>
                        </select>
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-up" aria-label="Move Recent Articles up" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-up extra-small" aria-hidden="true"></i></button>
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-down" aria-label="Move Recent Articles down" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-down extra-small" aria-hidden="true"></i></button>
                    </div>
                </div>
                <div class="widget-state-layer d-none"></div>
                <div class="widget-body-content">
                    <div class="table-responsive">
                        <table class="table table-hover align-middle mb-0 small">
                            <thead>
                                <tr>
                                    <th scope="col">Title</th>
                                    <th scope="col">Author</th>
                                    <th scope="col">Category</th>
                                    <th scope="col" class="text-end">Views</th>
                                    <th scope="col">Status</th>
                                    <th scope="col" class="text-end">Action</th>
                                </tr>
                            </thead>
                            <tbody id="recentPostsTableBody">
                                @forelse($recentPosts as $p)
                                    @php
                                        $badgeClass = $p->status === 'published'
                                            ? 'bg-success-subtle text-success'
                                            : ($p->status === 'scheduled' ? 'bg-info-subtle text-info' : 'bg-warning-subtle text-warning');
                                    @endphp
                                    <tr data-post-status="{{ $p->status }}">
                                        <td class="fw-semibold text-main">{{ \Illuminate\Support\Str::limit($p->title, 36) }}</td>
                                        <td class="text-muted">{{ $p->author?->name ?? 'System' }}</td>
                                        <td class="text-muted">{{ $p->categories->first()?->name ?? 'General' }}</td>
                                        <td class="text-end fw-bold text-main">{{ number_format($p->views ?? 0) }}</td>
                                        <td><span class="badge rounded-pill {{ $badgeClass }}">{{ ucfirst($p->status) }}</span></td>
                                        <td class="text-end">
                                            <div class="d-inline-flex align-items-center justify-content-end gap-1.5">
                                                @if($p->status === 'published')
                                                    <a href="{{ route('frontend.posts.show', $p->slug) }}" target="_blank" class="btn-elite-icon" title="View live article" aria-label="View {{ $p->title }}">
                                                        <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
                                                    </a>
                                                @endif
                                                <a href="{{ url('/admin/posts/' . $p->id . '/edit') }}" class="btn-elite-edit" title="Edit {{ $p->title }}">
                                                    <i class="bi bi-pencil-square" aria-hidden="true"></i>
                                                    <span>Edit</span>
                                                </a>
                                            </div>
                                        </td>
                                    </tr>
                                @empty
                                    <tr>
                                        <td colspan="6" class="text-center text-muted py-4">No posts found yet.</td>
                                    </tr>
                                @endforelse
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>
        </div>

        <div class="col-lg-5 dashboard-widget-col d-flex flex-column gap-4" data-widget-id="activity-timeline" data-widget-title="Recent Activity &amp; Active Users">
            <section class="card card-box dashboard-widget-card p-4" aria-label="Recent Activity">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                    <div class="d-flex align-items-center gap-2">
                        <span class="widget-drag-handle" title="Drag to reorder card" aria-hidden="true"><i class="bi bi-grip-vertical"></i></span>
                        <div>
                            <h5 class="mb-0 fw-bold text-main">Recent Activity</h5>
                            <p class="text-muted extra-small mb-0">Latest CMS audit log events</p>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-1">
                        <a href="{{ route('admin.audit_logs.index') }}" class="btn btn-sm btn-outline-primary rounded-pill px-2.5 extra-small fw-semibold me-1">All Logs</a>
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-up" aria-label="Move Recent Activity up" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-up extra-small" aria-hidden="true"></i></button>
                        <button type="button" class="btn btn-sm btn-light border rounded-circle widget-move-down" aria-label="Move Recent Activity down" style="width: 28px; height: 28px; padding: 0;"><i class="bi bi-arrow-down extra-small" aria-hidden="true"></i></button>
                    </div>
                </div>
                <div class="widget-state-layer d-none"></div>
                <div class="widget-body-content">
                    <ul class="list-unstyled vstack gap-3 mb-0" id="activityTimelineList"></ul>
                </div>
            </section>

            <section class="card card-box dashboard-widget-card flex-grow-1 p-4" aria-label="Active Users and Alerts">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                    <div class="d-flex align-items-center gap-2">
                        <span class="widget-drag-handle" title="Drag to reorder card" aria-hidden="true"><i class="bi bi-grip-vertical"></i></span>
                        <div>
                            <h5 class="mb-0 fw-bold text-main">Active Users &amp; Alerts</h5>
                            <p class="text-muted extra-small mb-0">Accounts and moderation queues</p>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-1">
                        <a href="{{ url('/admin/users') }}" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5 extra-small">Users</a>
                    </div>
                </div>
                <div class="vstack gap-2.5 mb-3" id="dashboardAlertsList"></div>
                @if($users->count() > 0)
                    <div class="pt-3 border-top border-secondary border-opacity-10">
                        <div class="extra-small fw-bold text-muted text-uppercase mb-2">Active Accounts</div>
                        <div class="vstack gap-2">
                            @foreach($users as $u)
                                <div class="d-flex align-items-center justify-content-between gap-2">
                                    <div class="d-flex align-items-center gap-2 min-width-0">
                                        <div class="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold flex-shrink-0" style="width: 32px; height: 32px; font-size: 0.78rem;">
                                            {{ strtoupper(substr($u->name, 0, 2)) }}
                                        </div>
                                        <div class="min-width-0">
                                            <div class="small fw-semibold text-main text-truncate">{{ $u->name }}</div>
                                            <div class="extra-small text-muted text-truncate">{{ $u->email }}</div>
                                        </div>
                                    </div>
                                    <span class="badge bg-primary-subtle text-primary rounded-pill extra-small">{{ $u->getRoleNames()->first() ?? 'User' }}</span>
                                </div>
                            @endforeach
                        </div>
                    </div>
                @endif
            </section>
        </div>

        <div class="col-lg-12 dashboard-widget-col" data-widget-id="richer-post-insights" data-widget-title="Richer Post Insights">
            @include('admin.partials.richer-post-insights', ['postInsights' => $postInsights ?? collect()])
        </div>
    </div>
@endsection

@section('scripts')
    <script>
        document.addEventListener('DOMContentLoaded', function () {
            const filterSelect = document.getElementById('postStatusFilter');
            if (filterSelect) {
                filterSelect.addEventListener('change', function () {
                    const val = this.value;
                    document.querySelectorAll('#recentPostsTableBody tr[data-post-status]').forEach(row => {
                        row.classList.toggle('d-none', val !== 'all' && row.getAttribute('data-post-status') !== val);
                    });
                });
            }
        });
    </script>
@endsection
