<?php

namespace App\Support;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Str;
use Modules\Blog\Models\Category;
use Modules\Blog\Models\Post;
use Modules\Blog\Models\PostRevision;
use Modules\Blog\Models\Tag;
use Modules\SEO\Models\SEO;

class DocumentationPostImporter
{
    public const REPO_BLOB_BASE = 'https://github.com/xivig/xivig.github.io/blob/main';

    public const PORTAL_URL = 'https://xivig.github.io/documentation/index.html';

    /**
     * Ordered catalog matching dist/documentation/guides/ and guides-index.json.
     *
     * @var array<int, array{
     *   file: string,
     *   slug: string,
     *   title: string,
     *   track: string,
     *   cover: string,
     *   tags: array<int, string>,
     *   excerpt?: string
     * }>
     */
    private const GUIDE_CATALOG = [
        [
            'file' => 'README.md',
            'slug' => 'xivig-project-overview-readme',
            'title' => 'XIVIG Admin Panel — Project Overview & Enterprise Architecture (v1.1.4)',
            'track' => 'Start Lean',
            'cover' => '/assets/blog-cover-architecture.svg',
            'tags' => ['XIVIG', 'Documentation', 'Start Lean', 'Bootstrap', 'Vite'],
        ],
        [
            'file' => 'STARTER_PROJECTS.md',
            'slug' => 'xivig-starter-projects',
            'title' => 'XIVIG Starter Projects: Minimal Admin, REST API & Brand Landing',
            'track' => 'Start Lean',
            'cover' => '/assets/blog-cover-architecture.svg',
            'tags' => ['XIVIG', 'Documentation', 'Start Lean', 'Vite', 'Bootstrap'],
        ],
        [
            'file' => 'TEMPLATE_CREATION.md',
            'slug' => 'xivig-template-creation-guide',
            'title' => 'Template Creation & Handlebars Page Authoring Guide',
            'track' => 'Start Lean',
            'cover' => '/assets/blog-cover-themes.svg',
            'tags' => ['XIVIG', 'Documentation', 'Start Lean', 'Vite'],
        ],
        [
            'file' => 'HTML_STRUCTURE.md',
            'slug' => 'xivig-html-directory-structure',
            'title' => 'HTML Directory Structure & Domain Navigation Guide',
            'track' => 'Start Lean',
            'cover' => '/assets/blog-cover-architecture.svg',
            'tags' => ['XIVIG', 'Documentation', 'Start Lean', 'Architecture'],
        ],
        [
            'file' => 'REAL_EXAMPLES.md',
            'slug' => 'xivig-real-world-integration-examples',
            'title' => 'Real-World Integration Examples: REST Tables, Charts & Auth Flows',
            'track' => 'REST & Laravel',
            'cover' => '/assets/blog-cover-devops.svg',
            'tags' => ['XIVIG', 'Documentation', 'REST & Laravel', 'Laravel', 'JavaScript'],
        ],
        [
            'file' => 'API_REFERENCE.md',
            'slug' => 'xivig-javascript-runtime-api-reference',
            'title' => 'XIVIG JavaScript & Runtime API Reference',
            'track' => 'REST & Laravel',
            'cover' => '/assets/blog-cover-devops.svg',
            'tags' => ['XIVIG', 'Documentation', 'REST & Laravel', 'JavaScript', 'API'],
        ],
        [
            'file' => 'LARAVEL_IMPLEMENTATION.md',
            'slug' => 'xivig-laravel-implementation-guide',
            'title' => 'Laravel Implementation Guide for XIVIG Admin & Content Modules',
            'track' => 'REST & Laravel',
            'cover' => '/assets/blog-cover-architecture.svg',
            'tags' => ['XIVIG', 'Documentation', 'REST & Laravel', 'Laravel', 'PHP'],
        ],
        [
            'file' => 'LARAVEL_TEMPLATE_CREATION.md',
            'slug' => 'xivig-laravel-template-creation-process',
            'title' => 'Laravel Blade Template Creation & Generator Pipeline',
            'track' => 'REST & Laravel',
            'cover' => '/assets/blog-cover-architecture.svg',
            'tags' => ['XIVIG', 'Documentation', 'REST & Laravel', 'Laravel', 'Blade'],
        ],
        [
            'file' => 'DESIGN_SYSTEM.md',
            'slug' => 'xivig-unified-design-system-architecture',
            'title' => 'XIVIG Unified Design System & Studio v3 Token Architecture',
            'track' => 'Tokens & Extensions',
            'cover' => '/assets/blog-cover-themes.svg',
            'tags' => ['XIVIG', 'Documentation', 'Tokens & Extensions', 'Design System', 'Bootstrap'],
        ],
        [
            'file' => 'SCSS_ARCHITECTURE.md',
            'slug' => 'xivig-scss-architecture-indexing-guide',
            'title' => 'SCSS 7-1 Architecture, Theme Layers & Indexing Guide',
            'track' => 'Tokens & Extensions',
            'cover' => '/assets/blog-cover-themes.svg',
            'tags' => ['XIVIG', 'Documentation', 'Tokens & Extensions', 'SCSS', 'Design System'],
        ],
        [
            'file' => 'COMPONENT_API.md',
            'slug' => 'xivig-component-api-documentation',
            'title' => 'XIVIG UI Component API: Tables, Modals, Pagination & State',
            'track' => 'Tokens & Extensions',
            'cover' => '/assets/blog-cover-themes.svg',
            'tags' => ['XIVIG', 'Documentation', 'Tokens & Extensions', 'Bootstrap', 'JavaScript'],
        ],
        [
            'file' => 'EXTENSION_SDK.md',
            'slug' => 'xivig-extension-theme-package-sdk',
            'title' => 'Extension & Theme Package SDK with Permission Scopes',
            'track' => 'Tokens & Extensions',
            'cover' => '/assets/blog-cover-security.svg',
            'tags' => ['XIVIG', 'Documentation', 'Tokens & Extensions', 'Security', 'SDK'],
        ],
        [
            'file' => 'MIGRATION_GUIDE.md',
            'slug' => 'xivig-migration-guides',
            'title' => 'XIVIG Migration Guides: From v1.0.x, Gulp & jQuery to Vite 8',
            'track' => 'Tokens & Extensions',
            'cover' => '/assets/blog-cover-devops.svg',
            'tags' => ['XIVIG', 'Documentation', 'Tokens & Extensions', 'Vite', 'Migration'],
        ],
        [
            'file' => 'JS_ARCHITECTURE.md',
            'slug' => 'xivig-javascript-architecture-guide',
            'title' => 'JavaScript ES Module Architecture & Code-Splitting Guide',
            'track' => 'Architecture & QA',
            'cover' => '/assets/blog-cover-architecture.svg',
            'tags' => ['XIVIG', 'Documentation', 'Architecture & QA', 'JavaScript', 'Vite'],
        ],
        [
            'file' => 'BUILD_SYSTEM_GUIDE.md',
            'slug' => 'xivig-build-system-workflow-guide',
            'title' => 'Vite 8 Build System, Reproducible Bundles & Sharp Asset Workflow',
            'track' => 'Architecture & QA',
            'cover' => '/assets/blog-cover-devops.svg',
            'tags' => ['XIVIG', 'Documentation', 'Architecture & QA', 'Vite', 'DevOps'],
        ],
        [
            'file' => 'GULP_WORKFLOW_GUIDE.md',
            'slug' => 'xivig-modern-task-workflow-guide',
            'title' => 'Modern Task Workflow Guide: Replacing Gulp with Vite 8 & Node ESM',
            'track' => 'Architecture & QA',
            'cover' => '/assets/blog-cover-devops.svg',
            'tags' => ['XIVIG', 'Documentation', 'Architecture & QA', 'Vite', 'DevOps'],
        ],
        [
            'file' => 'ACCESSIBILITY_VERIFICATION.md',
            'slug' => 'xivig-wcag-2-2-aa-accessibility-verification',
            'title' => 'XIVIG WCAG 2.2 AA Keyboard & Screen-Reader Verification Guide',
            'track' => 'Architecture & QA',
            'cover' => '/assets/blog-cover-security.svg',
            'tags' => ['XIVIG', 'Documentation', 'Architecture & QA', 'Accessibility', 'QA'],
        ],
        [
            'file' => 'BROWSER_COMPATIBILITY.md',
            'slug' => 'xivig-browser-compatibility-runtime-matrix',
            'title' => 'Browser Compatibility & Cross-Viewport Runtime Matrix',
            'track' => 'Architecture & QA',
            'cover' => '/assets/blog-cover-devops.svg',
            'tags' => ['XIVIG', 'Documentation', 'Architecture & QA', 'QA'],
        ],
        [
            'file' => 'TROUBLESHOOTING.md',
            'slug' => 'xivig-troubleshooting-faq',
            'title' => 'XIVIG Troubleshooting FAQ: Build, Routing, Theme & CORS Fixes',
            'track' => 'Architecture & QA',
            'cover' => '/assets/blog-cover-security.svg',
            'tags' => ['XIVIG', 'Documentation', 'Architecture & QA', 'Troubleshooting'],
        ],
        [
            'file' => 'ROOT_DIRECTORY.md',
            'slug' => 'xivig-root-directory-organization',
            'title' => 'Root Directory Organization & Output Folder Map',
            'track' => 'Architecture & QA',
            'cover' => '/assets/blog-cover-architecture.svg',
            'tags' => ['XIVIG', 'Documentation', 'Architecture & QA', 'Architecture'],
        ],
        [
            'file' => 'UTILITY_SCRIPTS.md',
            'slug' => 'xivig-tasks-utility-scripts',
            'title' => 'Tasks, Automation Audits & Utility Scripts Reference',
            'track' => 'Architecture & QA',
            'cover' => '/assets/blog-cover-devops.svg',
            'tags' => ['XIVIG', 'Documentation', 'Architecture & QA', 'DevOps'],
        ],
        [
            'file' => 'MILESTONE_V1_2_0.md',
            'slug' => 'xivig-v1-2-0-production-readiness-milestone',
            'title' => 'XIVIG v1.2.0 Production Readiness Milestone & 7 Release Gates',
            'track' => 'Architecture & QA',
            'cover' => '/assets/blog-cover-security.svg',
            'tags' => ['XIVIG', 'Documentation', 'Architecture & QA', 'Security', 'DevOps'],
        ],
        [
            'file' => 'RELEASES.md',
            'slug' => 'xivig-release-history-versioned-notes',
            'title' => 'XIVIG Release History & Versioned Changelog (v1.0.1 – v1.1.4)',
            'track' => 'Architecture & QA',
            'cover' => '/assets/blog-cover-devops.svg',
            'tags' => ['XIVIG', 'Documentation', 'Architecture & QA', 'Releases'],
        ],
        [
            'file' => 'GEMINI.md',
            'slug' => 'xivig-ai-assistant-guide',
            'title' => 'XIVIG Admin Template — AI Coding Assistant Architecture Guide',
            'track' => 'Architecture & QA',
            'cover' => '/assets/blog-cover-themes.svg',
            'tags' => ['XIVIG', 'Documentation', 'Architecture & QA', 'AI'],
        ],
    ];

    /**
     * Return guide catalog definitions.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function catalog(): array
    {
        return self::GUIDE_CATALOG;
    }

    /**
     * Import all documentation Markdown guides one by one into blog posts.
     *
     * @return array{
     *   created: int,
     *   updated: int,
     *   skipped: int,
     *   missing: array<int, string>,
     *   items: array<int, array{file: string, slug: string, title: string, action: string}>
     * }
     */
    public static function importAll(?User $defaultAuthor = null, bool $updateExisting = true, ?string $docsRoot = null): array
    {
        $root = $docsRoot ? rtrim($docsRoot, '/\\') : base_path('dist/documentation');
        $guidesDir = $root . DIRECTORY_SEPARATOR . 'guides';
        $indexMeta = self::loadIndexMetadata($root . DIRECTORY_SEPARATOR . 'guides-index.json');

        $author = $defaultAuthor
            ?? User::where('username', 'admin')->first()
            ?? User::orderBy('id')->first()
            ?? User::factory()->create([
                'name' => 'System Administrator',
                'username' => 'admin',
                'email' => 'admin@cms.com',
                'status' => 'active',
                'email_verified_at' => now(),
            ]);

        $docCategory = Category::firstOrCreate(
            ['slug' => 'documentation'],
            [
                'name' => 'Documentation',
                'description' => 'Official XIVIG architecture manuals, integration guides, API references, and release engineering notes.',
                'sort_order' => 4,
                'status' => 'active',
            ]
        );

        $slugMap = self::buildGuideSlugMap();
        $total = count(self::GUIDE_CATALOG);

        $stats = [
            'created' => 0,
            'updated' => 0,
            'skipped' => 0,
            'missing' => [],
            'items' => [],
        ];

        foreach (self::GUIDE_CATALOG as $index => $entry) {
            $filePath = $guidesDir . DIRECTORY_SEPARATOR . $entry['file'];
            if (!is_file($filePath)) {
                $stats['missing'][] = $entry['file'];
                continue;
            }

            $rawMarkdown = (string) file_get_contents($filePath);
            $meta = $indexMeta[$entry['file']] ?? [];

            $prevGuide = $index > 0 ? self::GUIDE_CATALOG[$index - 1] : null;
            $nextGuide = $index < ($total - 1) ? self::GUIDE_CATALOG[$index + 1] : null;

            $htmlContent = self::convertGuideMarkdownToHtml(
                $rawMarkdown,
                $entry,
                $meta,
                $slugMap,
                $prevGuide,
                $nextGuide
            );

            $excerpt = self::buildExcerpt($rawMarkdown, $entry);
            $publishedAt = self::resolvePublishedAt($meta['lastUpdated'] ?? null, $index, $total);

            $existing = Post::withTrashed()->where('slug', $entry['slug'])->first();

            if ($existing && !$updateExisting) {
                $stats['skipped']++;
                $stats['items'][] = [
                    'file' => $entry['file'],
                    'slug' => $entry['slug'],
                    'title' => $existing->title,
                    'action' => 'skipped',
                ];
                continue;
            }

            $payload = [
                'title' => $entry['title'],
                'slug' => $entry['slug'],
                'excerpt' => $excerpt,
                'content' => $htmlContent,
                'featured_image' => $entry['cover'],
                'status' => 'published',
                'visibility' => 'public',
                'published_at' => $publishedAt,
                'author_id' => $existing?->author_id ?: $author->id,
                'allow_comments' => true,
            ];

            if ($existing) {
                if ($existing->trashed()) {
                    $existing->restore();
                }
                $existing->update($payload);
                $post = $existing;
                $action = 'updated';
                $stats['updated']++;
            } else {
                $post = Post::create(array_merge($payload, [
                    'featured' => false,
                    'views' => 45 + (($total - $index) * 3),
                    'likes' => 6 + max(0, 10 - intdiv($index, 2)),
                    'shares' => 2 + max(0, 5 - intdiv($index, 4)),
                ]));
                $action = 'created';
                $stats['created']++;
            }

            $post->categories()->sync([$docCategory->id]);

            $tagIds = [];
            foreach ($entry['tags'] as $tagName) {
                $tagSlug = Str::slug($tagName);
                $tag = Tag::firstOrCreate(
                    ['slug' => $tagSlug],
                    ['name' => $tagName]
                );
                $tagIds[] = $tag->id;
            }
            $post->tags()->sync($tagIds);

            SEO::updateOrCreate(
                [
                    'model_type' => Post::class,
                    'model_id' => $post->id,
                ],
                [
                    'meta_title' => Str::limit($entry['title'], 62, '') . ' | XIVIG Docs',
                    'meta_description' => $excerpt,
                    'keywords' => implode(', ', $entry['tags']),
                    'canonical' => url('/posts/' . $entry['slug']),
                ]
            );

            if ($post->revisions()->count() === 0) {
                PostRevision::create([
                    'post_id' => $post->id,
                    'author_id' => $author->id,
                    'title' => $post->title,
                    'content' => $post->content,
                ]);
            }

            $stats['items'][] = [
                'file' => $entry['file'],
                'slug' => $entry['slug'],
                'title' => $post->title,
                'action' => $action,
            ];
        }

        return $stats;
    }

    /**
     * Load metadata entries keyed by filename from guides-index.json.
     *
     * @return array<string, array<string, mixed>>
     */
    private static function loadIndexMetadata(string $indexPath): array
    {
        if (!is_file($indexPath)) {
            return [];
        }

        $decoded = json_decode((string) file_get_contents($indexPath), true);
        if (!is_array($decoded)) {
            return [];
        }

        $mapped = [];
        foreach ($decoded as $item) {
            if (is_array($item) && !empty($item['file'])) {
                $mapped[(string) $item['file']] = $item;
            }
        }

        return $mapped;
    }

    /**
     * Build filename-to-slug lookup for internal cross-guide links.
     *
     * @return array<string, string>
     */
    private static function buildGuideSlugMap(): array
    {
        $map = [];
        foreach (self::GUIDE_CATALOG as $entry) {
            $map[strtoupper($entry['file'])] = $entry['slug'];
        }
        $map['CHANGELOG.MD'] = 'xivig-release-history-versioned-notes';

        return $map;
    }

    /**
     * Convert guide Markdown into safe HTML tailored for HtmlSanitizer ('prose').
     *
     * @param  array<string, mixed>  $entry
     * @param  array<string, mixed>  $meta
     * @param  array<string, string>  $slugMap
     * @param  array<string, mixed>|null  $prevGuide
     * @param  array<string, mixed>|null  $nextGuide
     */
    public static function convertGuideMarkdownToHtml(
        string $rawMarkdown,
        array $entry,
        array $meta,
        array $slugMap,
        ?array $prevGuide,
        ?array $nextGuide
    ): string {
        $normalized = str_replace(["\r\n", "\r"], "\n", $rawMarkdown);

        // Remove HTML build comments such as <!-- PAGE_INVENTORY:START -->
        $normalized = (string) preg_replace('/<!--.*?-->/s', '', $normalized);

        // Remove the top Markdown H1 line because posts/show renders title in the hero H1.
        $normalized = (string) preg_replace('/\A\s*#\s+[^\n]+\n*/u', '', $normalized, 1);

        // Replace stacked shields.io external SVG badges in README with an offline-safe pill summary.
        $normalized = (string) preg_replace(
            '/^(?:\[!\[[^\]]+\]\(https:\/\/img\.shields\.io\/[^)]+\)\]\([^)]+\)\s*\n)+/m',
            "> **Platform Stack:** Release `v1.1.4` · Vite 8 · Node + Sharp · Bootstrap 5.3 · Handlebars · Sass 7-1\n\n",
            $normalized
        );

        // Expand <details><summary>Heading</summary>...</details> so HtmlSanitizer preserves headings cleanly.
        $normalized = (string) preg_replace_callback(
            '/<details>\s*<summary>(.*?)<\/summary>(.*?)<\/details>/is',
            static function (array $matches): string {
                $heading = trim(strip_tags($matches[1]));
                $body = trim($matches[2]);

                return "\n### " . $heading . "\n\n" . $body . "\n";
            },
            $normalized
        );

        // Rewrite relative Markdown links inside the body to blog routes or GitHub repo blobs.
        $normalized = self::rewriteMarkdownLinks($normalized, $slugMap);

        $versionLabel = e((string) ($meta['version'] ?? 'v1.1.4'));
        $trackLabel = e((string) ($entry['track'] ?? 'Documentation'));
        $sourceFile = e((string) $entry['file']);

        $preamble = '<div class="alert alert-light border rounded-4 p-3 p-md-4 mb-4">'
            . '<div class="small fw-bold text-uppercase text-primary mb-1">XIVIG Documentation Track &middot; ' . $trackLabel . '</div>'
            . '<p class="small text-secondary mb-0">Adapted from canonical guide <code>docs/guides/' . $sourceFile . '</code> (' . $versionLabel . ') in the XIVIG repository and documentation portal.</p>'
            . '</div>';

        $bodyHtml = Str::markdown($normalized, [
            'html_input' => 'allow',
            'allow_unsafe_links' => false,
        ]);

        // Wrap markdown tables inside Bootstrap .table-responsive for clean mobile & desktop overflow.
        $bodyHtml = str_replace(
            ['<table>', '</table>'],
            ['<div class="table-responsive my-4"><table class="table table-bordered align-middle mb-0">', '</table></div>'],
            $bodyHtml
        );

        $guideCards = '';
        if ($prevGuide) {
            $guideCards .= '<a href="/posts/' . e($prevGuide['slug']) . '" class="doc-series-card doc-series-card--prev">'
                . '<span class="doc-series-card__icon"><i class="bi bi-arrow-left" aria-hidden="true"></i></span>'
                . '<span class="doc-series-card__body">'
                . '<span class="doc-series-card__label">Previous Guide</span>'
                . '<strong class="doc-series-card__title">' . e($prevGuide['title']) . '</strong>'
                . '</span>'
                . '</a>';
        }
        if ($nextGuide) {
            $guideCards .= '<a href="/posts/' . e($nextGuide['slug']) . '" class="doc-series-card doc-series-card--next">'
                . '<span class="doc-series-card__body">'
                . '<span class="doc-series-card__label">Next Guide</span>'
                . '<strong class="doc-series-card__title">' . e($nextGuide['title']) . '</strong>'
                . '</span>'
                . '<span class="doc-series-card__icon"><i class="bi bi-arrow-right" aria-hidden="true"></i></span>'
                . '</a>';
        }

        $footer = '<div class="doc-series-nav mt-5">'
            . '<div class="doc-series-nav__head">'
            . '<div class="doc-series-nav__meta">'
            . '<span class="doc-series-nav__kicker">Documentation Series Navigation</span>'
            . '<span class="doc-series-nav__badge">' . $trackLabel . ' &middot; ' . $versionLabel . '</span>'
            . '</div>'
            . '<div class="doc-series-nav__actions">'
            . '<a href="' . e(self::PORTAL_URL) . '" target="_blank" rel="noopener noreferrer" class="doc-series-pill">'
            . '<i class="bi bi-journal-code" aria-hidden="true"></i>'
            . '<span>Docs Portal</span>'
            . '<i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>'
            . '</a>'
            . '<a href="' . e(self::REPO_BLOB_BASE . '/docs/guides/' . $entry['file']) . '" target="_blank" rel="noopener noreferrer" class="doc-series-pill">'
            . '<i class="bi bi-github" aria-hidden="true"></i>'
            . '<span>Source on GitHub</span>'
            . '<i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>'
            . '</a>'
            . '</div>'
            . '</div>'
            . ($guideCards !== '' ? '<div class="doc-series-nav__grid">' . $guideCards . '</div>' : '')
            . '</div>';

        return $preamble . "\n" . trim($bodyHtml) . "\n" . $footer;
    }

    /**
     * Rewrite relative Markdown links cleanly for blog navigation.
     *
     * @param  array<string, string>  $slugMap
     */
    private static function rewriteMarkdownLinks(string $markdown, array $slugMap): string
    {
        return (string) preg_replace_callback(
            '/(\[[^\]]+\]\()([^)\s]+)(\))/',
            static function (array $matches) use ($slugMap): string {
                $prefix = $matches[1];
                $href = $matches[2];
                $suffix = $matches[3];

                if (
                    str_starts_with($href, 'http://')
                    || str_starts_with($href, 'https://')
                    || str_starts_with($href, '#')
                    || str_starts_with($href, '/')
                    || str_starts_with($href, 'mailto:')
                ) {
                    return $matches[0];
                }

                [$pathPart, $fragment] = array_pad(explode('#', $href, 2), 2, '');
                $anchorSuffix = $fragment !== '' ? '#' . $fragment : '';

                $basenameUpper = strtoupper(basename($pathPart));

                if (str_contains($pathPart, 'starters/') && isset($slugMap['STARTER_PROJECTS.MD'])) {
                    return $prefix . '/posts/' . $slugMap['STARTER_PROJECTS.MD'] . $anchorSuffix . $suffix;
                }

                if (isset($slugMap[$basenameUpper])) {
                    return $prefix . '/posts/' . $slugMap[$basenameUpper] . $anchorSuffix . $suffix;
                }

                $cleanRepoPath = ltrim(preg_replace('/^(?:\.\.\/)+|\.\/+/', '', $pathPart), '/');

                return $prefix . self::REPO_BLOB_BASE . '/' . $cleanRepoPath . $anchorSuffix . $suffix;
            },
            $markdown
        );
    }

    /**
     * Extract a crisp plain-text excerpt from guide Markdown.
     *
     * @param  array<string, mixed>  $entry
     */
    private static function buildExcerpt(string $rawMarkdown, array $entry): string
    {
        if (!empty($entry['excerpt'])) {
            return Str::limit(trim((string) $entry['excerpt']), 195);
        }

        $clean = str_replace(["\r\n", "\r"], "\n", $rawMarkdown);
        $clean = (string) preg_replace('/<!--.*?-->/s', '', $clean);

        $lines = explode("\n", $clean);
        $candidates = [];

        foreach ($lines as $line) {
            $trim = trim($line);
            if ($trim === '' || str_starts_with($trim, '#') || str_starts_with($trim, '[![') || str_starts_with($trim, '---') || str_starts_with($trim, '|') || str_starts_with($trim, '```')) {
                continue;
            }
            $plain = trim(strip_tags(preg_replace('/\[([^\]]+)\]\([^)]+\)/', '$1', $trim)));
            $plain = str_replace(['**', '__', '`', '> '], '', $plain);
            if (mb_strlen($plain) >= 35) {
                $candidates[] = $plain;
                if (mb_strlen(implode(' ', $candidates)) >= 150) {
                    break;
                }
            }
        }

        $summary = trim(implode(' ', $candidates));
        if ($summary === '') {
            $summary = $entry['title'] . ' — Official XIVIG documentation guide for developers and architects.';
        }

        return Str::limit($summary, 195);
    }

    /**
     * Compute a deterministic chronological timestamp preserving logical guide order.
     */
    private static function resolvePublishedAt(?string $isoDate, int $index, int $total): Carbon
    {
        if ($isoDate) {
            try {
                return Carbon::parse($isoDate)->subMinutes($index * 5);
            } catch (\Throwable) {
                // Fall back to staggered offset below.
            }
        }

        return now()->subDays(max(1, $total - $index));
    }
}
