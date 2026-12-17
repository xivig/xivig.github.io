<?php

namespace App\Support;

class AcademyCatalog
{
    /**
     * Structured Learning Paths aligned with dist/home/learning-paths.html.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function learningPaths(): array
    {
        return [
            [
                'id' => 'path-design-systems',
                'track' => 'Design & UI Systems',
                'badge' => 'TRACK 01 · DESIGN SYSTEMS',
                'tone' => 'primary',
                'title' => 'Design Tokens & Accessible UI Architecture',
                'level' => 'Intermediate',
                'duration' => '6–8 hours',
                'summary' => 'Master 4px optical spacing scales, Porcelain Light & Obsidian Dark tokens, and WCAG 2.2 AA interactive primitives.',
                'categories' => ['UI/UX Design', 'Data Visualization'],
                'milestones' => [
                    'Audit semantic surface & contrast tokens across light and dark polarities',
                    'Implement keyboard-trapped modals, focus restoration, and RTL mirroring',
                    'Build multi-engine chart widgets with viewport-gated lazy loading',
                ],
            ],
            [
                'id' => 'path-frontend-runtime',
                'track' => 'Frontend & Visualization',
                'badge' => 'TRACK 02 · VANILLA JS',
                'tone' => 'info',
                'title' => 'Zero-Dependency ES2022 Engineering',
                'level' => 'Intermediate',
                'duration' => '5–7 hours',
                'summary' => 'Ship instantaneous dashboards without virtual DOM overhead using modular ES2022 controllers, BroadcastChannel sync, and tree-shaken visualization.',
                'categories' => ['Vanilla JS & DOM', 'Data Visualization'],
                'milestones' => [
                    'Replace runtime bloat with conditional ES module loading and DOM-first hydration',
                    'Harden dynamic UI templates against DOM XSS with escapeHtml & sanitizeUrl',
                    'Synchronize user preferences and CMS/Commerce state across browser tabs',
                ],
            ],
            [
                'id' => 'path-cloud-devops',
                'track' => 'Cloud & DevOps',
                'badge' => 'TRACK 03 · BUILD & CLOUD',
                'tone' => 'success',
                'title' => 'Deterministic Vite 8 & Edge CI/CD Pipelines',
                'level' => 'Advanced',
                'duration' => '4–6 hours',
                'summary' => 'Engineer reproducible static distributions, WebP/AVIF asset pipelines, Playwright responsive matrices, and zero-broken-link quality gates.',
                'categories' => ['Cloud Architecture', 'Full-Stack Laravel'],
                'milestones' => [
                    'Split ES2022 and classic IIFE fallback bundles for HTTP + file:// parity',
                    'Enforce SOURCE_DATE_EPOCH reproducibility and SHA-256 build diffing',
                    'Automate link/asset integrity and standalone package generation in CI',
                ],
            ],
            [
                'id' => 'path-security-fullstack',
                'track' => 'Security & Full-Stack',
                'badge' => 'TRACK 04 · SECURITY & LARAVEL',
                'tone' => 'warning',
                'title' => 'Hardened Extensions & Enterprise Laravel Delivery',
                'level' => 'Advanced',
                'duration' => '5–6 hours',
                'summary' => 'Pair capability-scoped plugin sandboxes and compiled bundle scanning with automated Laravel Blade and controller scaffolding.',
                'categories' => ['Application Security', 'Full-Stack Laravel'],
                'milestones' => [
                    'Enforce least-privilege capability scopes with frozen ExtensionRegistry contexts',
                    'Audit compiled HTML/JS/CSS outputs for unsafe URIs and unallowlisted CDNs',
                    'Generate categorized Laravel Blade views, routes, and REST API bridges cleanly',
                ],
            ],
        ];
    }

    /**
     * Featured portfolio modules aligned with dist/home/features.html.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function showcaseModules(): array
    {
        return [
            [
                'badge' => 'CORE APPS',
                'tone' => 'primary',
                'icon' => 'bi-speedometer2',
                'title' => 'Editorial Command Center',
                'summary' => 'Real-time publishing telemetry, widget ordering, quick actions, and live activity logs powered by Laravel.',
                'bullets' => [
                    'Modular Admin Studio with Light & Dark polarities',
                    'Scheduled Post Publisher & 1-Minute Cron Monitor',
                    'Live Health & Production Readiness Diagnostics',
                ],
                'cta_label' => 'Open Dashboard',
                'cta_route' => 'admin.dashboard',
                'admin_route' => 'admin.dashboard',
                'github_admin_url' => 'https://xivig.github.io/blog-dashboard.html',
                'admin_label' => 'Admin Panel',
                'github_url' => 'https://xivig.github.io/documentation/',
                'github_label' => 'GitHub Page',
            ],
            [
                'badge' => 'ANALYTICS',
                'tone' => 'info',
                'icon' => 'bi-pie-chart-fill',
                'title' => 'Post Insights & Reader Telemetry',
                'summary' => 'Track unique visitors, read-time averages, scroll completion depth, shares, and campaign CTR across articles.',
                'bullets' => [
                    'Unique Visitor & Engagement Breakdown per Post',
                    'Trending Tag & Category Performance Rankings',
                    'Sponsored Impressions & Click-Through Attribution',
                ],
                'cta_label' => 'View Analytics',
                'cta_route' => 'admin.analytics.index',
                'admin_route' => 'admin.analytics.index',
                'github_admin_url' => 'https://xivig.github.io/blog-analytics.html',
                'admin_label' => 'Admin Panel',
                'github_url' => 'https://xivig.github.io/overview.html',
                'github_label' => 'GitHub Page',
            ],
            [
                'badge' => 'PUBLISHING',
                'tone' => 'success',
                'icon' => 'bi-journal-richtext',
                'title' => 'Journal, Galleries & Media Studio',
                'summary' => 'Multi-author editorial publishing with revisions, image cropper studio, visual albums, and lightbox showcase.',
                'bullets' => [
                    'Built-In Image Cropper & Aspect Preset Pipeline',
                    'Curated Visual Galleries with Theme-Aware Lightbox',
                    'SoftDeletes Trash Recovery Across All Entities',
                ],
                'cta_label' => 'Browse Journal',
                'cta_route' => 'frontend.blog.index',
                'admin_route' => 'admin.media.index',
                'github_admin_url' => 'https://xivig.github.io/blog-media.html',
                'admin_label' => 'Admin Panel',
                'github_url' => 'https://xivig.github.io/gallery.html',
                'github_label' => 'GitHub Page',
            ],
            [
                'badge' => 'COLLABORATION',
                'tone' => 'warning',
                'icon' => 'bi-chat-dots-fill',
                'title' => 'Team Chat, Inbox & Notifications',
                'summary' => 'Real-time workspace chat, database-backed admin mail client, and live notification bell with unread sync.',
                'bullets' => [
                    'Live Thread Chat with Attachments & Presence',
                    'Foldered Internal Mail Reader & Composer',
                    'Instant Mark-Read Workspace Notification Bell',
                ],
                'cta_label' => 'Browse Galleries',
                'cta_route' => 'frontend.galleries.index',
                'admin_route' => 'admin.chat.index',
                'github_admin_url' => 'https://xivig.github.io/chat.html',
                'admin_label' => 'Admin Panel',
                'github_url' => 'https://xivig.github.io/home/about.html',
                'github_label' => 'GitHub Page',
            ],
            [
                'badge' => 'GROWTH & SEO',
                'tone' => 'danger',
                'icon' => 'bi-graph-up-arrow',
                'title' => 'SEO Engine & Monetization',
                'summary' => 'Dynamic XML sitemap, custom robots.txt, 301/302 redirects, newsletter digest capture, and sponsored placements.',
                'bullets' => [
                    'Per-Post OpenGraph, Canonical & Schema Metadata',
                    'Auto-Updated XML Sitemap & RSS Feed',
                    'Sponsored Content Banners & Campaign Tracking',
                ],
                'cta_label' => 'Contact Team',
                'cta_url' => '/contact-us',
                'admin_route' => 'admin.seo.index',
                'github_admin_url' => 'https://xivig.github.io/blog-campaigns.html',
                'admin_label' => 'Admin Panel',
                'github_url' => 'https://xivig.github.io/home/pricing.html',
                'github_label' => 'GitHub Page',
            ],
            [
                'badge' => 'SECURITY',
                'tone' => 'primary',
                'icon' => 'bi-shield-lock-fill',
                'title' => 'RBAC, OTP Reset & Hardening',
                'summary' => 'Spatie permission matrix, 6-digit OTP password reset, visual CAPTCHA guards, HTTP security headers, and backups.',
                'bullets' => [
                    'Live Role & Permission Matrix Governance',
                    'Sanctum REST API & Personal Access Tokens',
                    'SQLite WAL Snapshots & Pre-Restore Safety',
                ],
                'cta_label' => 'About Architecture',
                'cta_url' => '/about-us',
                'admin_route' => 'admin.users.index',
                'github_admin_url' => 'https://xivig.github.io/user-roles.html',
                'admin_label' => 'Admin Panel',
                'github_url' => 'https://github.com/xivig/xivig.github.io',
                'github_label' => 'GitHub Page',
            ],
        ];
    }

    /**
     * Faculty directory aligned with dist/home/instructors.html.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function instructors(): array
    {
        return [
            [
                'id' => 'inst-1',
                'name' => 'Prof. Devonne Wallbridge',
                'specialty' => 'UI/UX Architecture & Design Systems',
                'bio' => '14+ years building enterprise design token architectures, optical 4px grids, and WCAG 2.2 AA component primitives.',
                'rating' => 4.9,
                'students_count' => 1420,
                'avatar' => 'assets/avatar-jane.jpg',
                'track' => 'Design & UI Systems',
                'courses' => [
                    'UI/UX Basic Fundamentals & Design Systems',
                ],
            ],
            [
                'id' => 'inst-2',
                'name' => 'Dr. Julian Mercer',
                'specialty' => 'Distributed Cloud & Edge CI/CD',
                'bio' => 'Former principal systems architect specializing in multi-region edge caching, Vite 8 bundling, and deterministic releases.',
                'rating' => 4.8,
                'students_count' => 980,
                'avatar' => 'assets/avatar-01.jpg',
                'track' => 'Cloud & DevOps',
                'courses' => [
                    'Distributed Cloud Architecture & Edge CI/CD',
                ],
            ],
            [
                'id' => 'inst-3',
                'name' => 'Aria Montgomery',
                'specialty' => 'Vanilla JS & DOM Performance',
                'bio' => 'Web runtime optimization specialist and tooling author focused on zero-dependency ES2022 state engines.',
                'rating' => 4.9,
                'students_count' => 1210,
                'avatar' => 'assets/avatar-05.jpg',
                'track' => 'Frontend & Visualization',
                'courses' => [
                    'Vanilla JS & Zero-Dependency DOM Engineering',
                ],
            ],
            [
                'id' => 'inst-4',
                'name' => 'Marcus Vance',
                'specialty' => 'Application Security & Hardening',
                'bio' => 'Leads capability-scoped extension sandboxes, DOM XSS sanitization, and SPDX provenance pipelines.',
                'rating' => 4.9,
                'students_count' => 860,
                'avatar' => 'assets/avatar-02.jpg',
                'track' => 'Security & Full-Stack',
                'courses' => [
                    'Hardened Extensions & Security Auditing',
                ],
            ],
            [
                'id' => 'inst-5',
                'name' => 'Elena Rostova',
                'specialty' => 'Data Visualization & Telemetry',
                'bio' => 'Architects tree-shaken ECharts, ApexCharts, and viewport-gated analytics dashboards for high-density consoles.',
                'rating' => 4.8,
                'students_count' => 740,
                'avatar' => 'assets/avatar-03.jpg',
                'track' => 'Design & UI Systems',
                'courses' => [
                    'Viewport-Gated Telemetry & Chart Architecture',
                ],
            ],
            [
                'id' => 'inst-6',
                'name' => 'Daniel Okafor',
                'specialty' => 'Laravel & Full-Stack Integration',
                'bio' => 'Maintains static-to-Blade generators, REST API bridges, and enterprise portal deployment patterns.',
                'rating' => 4.9,
                'students_count' => 690,
                'avatar' => 'assets/avatar-john.jpg',
                'track' => 'Security & Full-Stack',
                'courses' => [
                    'Enterprise Laravel CMS & Sanctum API Delivery',
                ],
            ],
        ];
    }
}
