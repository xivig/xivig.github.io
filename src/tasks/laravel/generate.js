import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { getPackageMeta, resolveBuildTimestamp } from '../lib/build-meta.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../..');

const SHARED_STYLES_ALLOWLIST = new Set([
    'vendor-core.css',
    'main.css',
    'auth.css',
    'home.css',
]);

/**
 * Escapes existing Blade template delimiters (`{{`, `}}`, `{!!`) in static HTML before
 * injecting authentic Blade expressions so compiled PHP views never fail syntax checks.
 */
function escapeRawBladeSyntax(html) {
    return html
        .replace(/\{\{/g, '@{{')
        .replace(/\{!!/g, '@{!!');
}

/**
 * Normalizes a flat `.html` filename (plus optional query/hash) to a clean Laravel URI.
 */
function htmlTargetToLaravelPath(htmlFilename, suffix = '') {
    if (!htmlFilename || htmlFilename === 'index.html') return `/${suffix}`;
    if (htmlFilename === 'documentation/index.html') return `/documentation/index.html${suffix}`;
    const slug = htmlFilename.replace(/\.html$/i, '');
    return `/${slug}${suffix}`;
}

/**
 * Rewrites static relative asset/data/image paths and internal `.html` links to Laravel Blade helpers.
 */
function rewriteHtmlForBlade(rawHtml) {
    let out = escapeRawBladeSyntax(rawHtml);

    // Strip file:// / Vite root markers
    out = out.replace(/<script>\s*window\.XIVIG_ROOT\s*=\s*["'][^"']*["'];\s*<\/script>\s*/g, '');

    // Rewrite relative ./assets/, ./images/, ./data/ references to asset()
    out = out.replace(
        /(href|src|poster|data-src)=(['"])(?:\.\/)?assets\/([^"'?#]+)(\?[^'"]*)?(['"])/gi,
        (_m, attr, q, file, _qstr, qEnd) => `${attr}=${q}{{ asset('assets/${file}') }}${qEnd}`
    );
    out = out.replace(
        /(href|src|poster|data-src)=(['"])(?:\.\/)?images\/([^"'?#]+)(\?[^'"]*)?(['"])/gi,
        (_m, attr, q, file, _qstr, qEnd) => `${attr}=${q}{{ asset('images/${file}') }}${qEnd}`
    );
    out = out.replace(
        /(href|src|poster|data-src)=(['"])(?:\.\/)?data\/([^"'?#]+)(\?[^'"]*)?(['"])/gi,
        (_m, attr, q, file, _qstr, qEnd) => `${attr}=${q}{{ asset('data/${file}') }}${qEnd}`
    );

    // Rewrite internal .html anchor links to clean Laravel routes via url()
    out = out.replace(
        /href=(['"])(?:\.\/)?([A-Za-z0-9_-]+\.html|documentation\/index\.html|home\/[A-Za-z0-9_-]+\.html)([?#][^'"]*)?(['"])/gi,
        (_m, q, target, suffix = '', qEnd) => {
            if (target.toLowerCase() === 'summernote-editor.html') {
                return `href=${q}{{ url('/quill-editor${suffix || ''}') }}${qEnd}`;
            }
            if (target.startsWith('home/')) {
                return `href=${q}{{ url('/${target}${suffix || ''}') }}${qEnd}`;
            }
            const routePath = htmlTargetToLaravelPath(target, suffix || '');
            return `href=${q}{{ url('${routePath}') }}${qEnd}`;
        }
    );

    return out;
}

/**
 * Builds a category lookup map (slug -> categoryFolder) from the HTML sidebar DOM plus known module rules.
 */
function buildCategoryMap(sidebarHtml = '') {
    const map = new Map();
    if (sidebarHtml) {
        const groupMatches = sidebarHtml.matchAll(/<li\b[^>]*class=["'][^"']*sidebar__item[^"']*["'][^>]*>([\s\S]*?)(?=<li\b[^>]*class=["'][^"']*sidebar__item(?:\s|["'])|<\/nav>)/gi);
        for (const groupMatch of groupMatches) {
            const block = groupMatch[1] || '';
            const labelMatch = block.match(/<span\b[^>]*class=["'][^"']*sidebar__text[^"']*["'][^>]*>([^<]+)<\/span>/i);
            const sectionSlug = (labelMatch ? labelMatch[1] : 'general')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '') || 'general';

            for (const linkMatch of block.matchAll(/href=["'](?:\.\/)?([A-Za-z0-9_-]+\.html)["']/gi)) {
                const slug = path.basename(linkMatch[1], '.html');
                if (!map.has(slug)) map.set(slug, sectionSlug);
            }
        }
    }

    const prefixRules = [
        [/^ecommerce-|^create-order$|^edit-order$|^store-settings$/, 'ecommerce'],
        [/^blog-|^course-/, 'content'],
        [/^calendar$|^chat$|^kanban$|^task-manager$|^file-manager$|^inbox$|^compose$|^video-player$/, 'apps'],
        [/^project-/, 'projects'],
        [/^user-/, 'users'],
        [/^deployment-|^build-history$|^releases$/, 'deployments'],
        [/^overview$|^system-metrics$/, 'analytics'],
        [/^form-|^quill-editor$|^advanced-components$|^image-/, 'forms'],
        [/^basic-table$|^datatable$/, 'tables'],
        [/^ui-|^bootstrap-icon$|^font-awesome$/, 'ui-elements'],
        [/^apexcharts$|^chartjs$|^e-chart$|^highchart$|^jtvector-map$/, 'charts'],
        [/^login$|^register$|^forgot-password$|^reset-password$|^two-factor-authentication$|^multi-step-account-onboarding$|^lockscreen$/, 'auth'],
        [/^(400|403|404|500|503)$|^error-|^maintenance/, 'errors'],
        [/^dashboard/, 'dashboards'],
    ];

    return {
        resolve(slug) {
            if (slug === 'index') return '';
            for (const [pattern, folder] of prefixRules) {
                if (pattern.test(slug)) return folder;
            }
            const fromSidebar = map.get(slug);
            if (fromSidebar && fromSidebar !== 'general') return fromSidebar;
            return 'pages';
        },
    };
}

function detectLayout(html) {
    if (html.includes('assets/auth.js') || html.includes('assets/auth.css')) return 'auth';
    if (html.includes('assets/home.js') || html.includes('assets/home.css')) return 'home';
    return 'admin';
}

function extractHeadMeta(headHtml) {
    const titleMatch = headHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : 'XIVIG Admin';

    const descMatch = headHtml.match(/<meta\b[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i);
    const description = descMatch ? descMatch[1].trim() : '';

    const stylesheetTags = headHtml.match(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi) || [];
    const extraStyles = [];
    for (const tag of stylesheetTags) {
        const hrefMatch = tag.match(/\bhref=["']([^"']+)["']/i);
        if (!hrefMatch) continue;
        const href = hrefMatch[1];
        const base = path.basename(href.split('?')[0]);
        if (SHARED_STYLES_ALLOWLIST.has(base)) continue;
        if (
            href.includes('fonts.googleapis.com') ||
            href.includes('font-awesome') ||
            href.includes('bootstrap-icons.min.css') ||
            href.includes('aos.css')
        ) {
            continue;
        }
        extraStyles.push(rewriteHtmlForBlade(tag));
    }

    return { title, description, extraStyles };
}

function extractMainBlock(html) {
    const match = html.match(/<main\b([^>]*)>([\s\S]*?)<\/main>/i);
    if (!match) return { mainAttrs: 'id="main-content" tabindex="-1"', mainInner: '' };
    return {
        mainAttrs: match[1].trim() || 'id="main-content" tabindex="-1"',
        mainInner: match[2],
    };
}

/**
 * Strips Vite's inline dev/dual loader script from <head> cleanly for Laravel layout output.
 */
function stripViteDualLoader(headHtml) {
    return headHtml.replace(/<script>\(function\(\)\{var list=window\.location\.protocol==="file:"[\s\S]*?<\/script>\s*/g, '');
}

function sanitizeBladeSectionArg(str) {
    return String(str || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function buildAdminLayoutAndPartials(sampleIndexHtml) {
    const headMatch = sampleIndexHtml.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
    const bodyMatch = sampleIndexHtml.match(/<body([^>]*)>([\s\S]*)<\/body>/i);
    let headRaw = stripViteDualLoader(headMatch ? headMatch[1] : '');

    // Remove per-page stylesheets that belong in @stack('styles')
    headRaw = headRaw
        .replace(/<title[^>]*>[\s\S]*?<\/title>/i, "<title>@yield('title', 'Dashboard') | XIVIG</title>")
        .replace(
            /<meta\b[^>]*name=["']description["'][^>]*content=["'][^"']*["'][^>]*>/i,
            '<meta name="description" content="@yield(\'meta_description\', \'XIVIG Enterprise Admin Template\')">'
        );

    const headBlade = rewriteHtmlForBlade(headRaw)
        .replace(
            '<meta charset="UTF-8">',
            '<meta charset="UTF-8">\n    <meta name="csrf-token" content="{{ csrf_token() }}">'
        )
        .concat(
            `\n    <script>window.XIVIG_ROOT = "{{ url('/') }}/";</script>\n    @stack('styles')\n`
        );

    const bodyAttrs = bodyMatch ? bodyMatch[1] : '';
    const bodyRaw = bodyMatch ? bodyMatch[2] : '';

    const headerMatch = bodyRaw.match(/(<header\b[^>]*class=["'][^"']*header[^"']*["'][^>]*>[\s\S]*?<\/header>)/i);
    const sidebarMatch = bodyRaw.match(/(<aside\b[^>]*id=["']sidebar["'][^>]*>[\s\S]*?<\/aside>)/i);
    const mainIdx = bodyRaw.search(/<main\b[^>]*id=["']main-content["']/i);
    const mainEndIdx = bodyRaw.indexOf('</main>', mainIdx) + '</main>'.length;
    const footerMatch = bodyRaw.slice(mainEndIdx).match(/(<footer\b[^>]*class=["'][^"']*footer[^"']*["'][^>]*>[\s\S]*?<\/footer>)/i);

    const asideEndIdx = sidebarMatch ? bodyRaw.indexOf(sidebarMatch[1]) + sidebarMatch[1].length : -1;
    const rightSidebarRaw = asideEndIdx >= 0 && mainIdx > asideEndIdx ? bodyRaw.slice(asideEndIdx, mainIdx).trim() : '';

    const headerStartIdx = headerMatch ? bodyRaw.indexOf(headerMatch[1]) : 0;
    const prefixRaw = bodyRaw.slice(0, headerStartIdx).trim();

    const afterFooterStart = footerMatch ? mainEndIdx + bodyRaw.slice(mainEndIdx).indexOf(footerMatch[1]) + footerMatch[1].length : mainEndIdx;
    const suffixRaw = bodyRaw.slice(afterFooterStart).trim();

    const headerBlade = headerMatch ? rewriteHtmlForBlade(headerMatch[1]) : '';
    const sidebarBlade = sidebarMatch ? rewriteHtmlForBlade(sidebarMatch[1]) : '';
    const rightSidebarBlade = rightSidebarRaw ? rewriteHtmlForBlade(rightSidebarRaw) : '';
    const footerBlade = footerMatch ? rewriteHtmlForBlade(footerMatch[1]) : '';

    const layoutBlade = `<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>${headBlade}</head>
<body${bodyAttrs}>
${rewriteHtmlForBlade(prefixRaw)}
@include('partials.header')
@include('partials.sidebar')
@include('partials.right-sidebar')

<main class="main" id="main-content" tabindex="-1">
    @yield('content')
</main>

@include('partials.footer')
${rewriteHtmlForBlade(suffixRaw)}
@stack('scripts')
<script type="module" src="{{ asset('assets/main.js') }}"></script>
</body>
</html>
`;

    return {
        layout: layoutBlade,
        partials: {
            'header.blade.php': headerBlade,
            'sidebar.blade.php': sidebarBlade,
            'right-sidebar.blade.php': rightSidebarBlade,
            'footer.blade.php': footerBlade,
        },
    };
}

function buildMinimalShellLayout(sampleHtml, entryAsset, defaultTitle) {
    const headMatch = sampleHtml.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
    const bodyMatch = sampleHtml.match(/<body([^>]*)>([\s\S]*)<\/body>/i);
    let headRaw = stripViteDualLoader(headMatch ? headMatch[1] : '');

    headRaw = headRaw
        .replace(/<title[^>]*>[\s\S]*?<\/title>/i, `<title>@yield('title', '${defaultTitle}') | XIVIG</title>`)
        .replace(
            /<meta\b[^>]*name=["']description["'][^>]*content=["'][^"']*["'][^>]*>/i,
            '<meta name="description" content="@yield(\'meta_description\', \'XIVIG UI Framework\')">'
        );

    const headBlade = rewriteHtmlForBlade(headRaw)
        .replace(
            '<meta charset="UTF-8">',
            '<meta charset="UTF-8">\n    <meta name="csrf-token" content="{{ csrf_token() }}">'
        )
        .concat(`\n    <script>window.XIVIG_ROOT = "{{ url('/') }}/";</script>\n    @stack('styles')\n`);

    const bodyAttrs = bodyMatch ? bodyMatch[1] : '';
    const bodyRaw = bodyMatch ? bodyMatch[2] : '';

    const mainIdx = bodyRaw.search(/<main\b[^>]*>/i);
    const mainEndIdx = bodyRaw.indexOf('</main>', mainIdx) + '</main>'.length;
    const prefixRaw = mainIdx >= 0 ? bodyRaw.slice(0, mainIdx).trim() : '';
    const suffixRaw = mainIdx >= 0 ? bodyRaw.slice(mainEndIdx).trim() : '';

    return `<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>${headBlade}</head>
<body${bodyAttrs}>
${rewriteHtmlForBlade(prefixRaw)}
<main @yield('main_attrs', 'id="main-content" tabindex="-1"')>
    @yield('content')
</main>
${rewriteHtmlForBlade(suffixRaw)}
@stack('scripts')
<script type="module" src="{{ asset('assets/${entryAsset}') }}"></script>
</body>
</html>
`;
}

function generateControllerPhp() {
    return `<?php

namespace App\\Http\\Controllers;

use Illuminate\\Http\\Response;
use Illuminate\\View\\View;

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
`;
}

function generateRoutesPhp(pageEntries) {
    const bySection = new Map();
    for (const entry of pageEntries) {
        const section = entry.category || 'general';
        if (!bySection.has(section)) bySection.set(section, []);
        bySection.get(section).push(entry);
    }

    const lines = [
        '<?php',
        '',
        'use App\\Http\\Controllers\\XivigPageController;',
        'use Illuminate\\Support\\Facades\\Route;',
        '',
        '/*',
        '|--------------------------------------------------------------------------',
        '| XIVIG Generated Web Routes (Built automatically from docs/)',
        '|--------------------------------------------------------------------------',
        '| Registers clean Laravel URLs, named routes (`xivig.*`), legacy `.html`',
        '| module link compatibility, and 301/404 fallbacks.',
        '*/',
        '',
    ];

    const sortedSections = [...bySection.keys()].sort((a, b) => {
        if (a === 'home') return -1;
        if (b === 'home') return 1;
        return a.localeCompare(b);
    });

    for (const section of sortedSections) {
        lines.push(`// --- ${section.toUpperCase()} ---`);
        const entries = bySection.get(section).sort((a, b) => a.slug.localeCompare(b.slug));
        for (const e of entries) {
            const uri = e.slug === 'index' ? '/' : `/${e.slug}`;
            const routeName = `xivig.${e.slug.replace(/[^a-z0-9]+/gi, '.')}`;
            lines.push(
                `Route::get('${uri}', [XivigPageController::class, 'show'])` +
                `->defaults('view', '${e.viewName}')->name('${routeName}');`
            );
        }
        lines.push('');
    }

    lines.push('// --- LEGACY REDIRECT & SPA HTML BRIDGE ---');
    lines.push("Route::redirect('/summernote-editor', '/quill-editor', 301);");
    lines.push("Route::redirect('/summernote-editor.html', '/quill-editor', 301);");
    lines.push(
        "Route::get('/{page}.html', [XivigPageController::class, 'resolveHtml'])" +
        "->where('page', '[A-Za-z0-9_-]+')->name('xivig.html.bridge');"
    );
    lines.push('');

    const notFoundEntry = pageEntries.find((e) => e.slug === '404');
    if (notFoundEntry) {
        lines.push('// --- 404 FALLBACK ---');
        lines.push(`Route::fallback(fn () => response()->view('${notFoundEntry.viewName}', [], 404));`);
    }

    lines.push('');
    return lines.join('\n');
}

function generateConfigViewsPhp(pageEntries) {
    const lines = [
        '<?php',
        '',
        'return [',
    ];
    for (const e of pageEntries.sort((a, b) => a.slug.localeCompare(b.slug))) {
        lines.push(`    '${e.slug}' => '${e.viewName}',`);
    }
    lines.push('];', '');
    return lines.join('\n');
}

function generateApiControllerPhp() {
    return `<?php

namespace App\\Http\\Controllers\\Api;

use App\\Http\\Controllers\\Controller;
use Illuminate\\Http\\JsonResponse;
use Illuminate\\Http\\Request;

class XivigApiController extends Controller
{
    public function health(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'service' => 'xivig-laravel-api',
            'timestamp' => now()->toIso8601String(),
        ]);
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'min:6'],
        ]);

        // Replace with Auth::attempt($credentials) or Sanctum token issuance
        return response()->json([
            'user' => ['email' => $credentials['email']],
            'redirect' => url('/'),
        ]);
    }

    public function index(Request $request, string $resource): JsonResponse
    {
        // Replace with Eloquent query / API Resource pagination per $resource
        return response()->json([
            'resource' => $resource,
            'query' => $request->query('q', ''),
            'items' => [],
        ]);
    }

    public function store(Request $request, string $resource): JsonResponse
    {
        $payload = $request->all();

        // Replace with FormRequest validation & Model::create($payload)
        return response()->json([
            'resource' => $resource,
            'created' => $payload,
        ], 201);
    }

    public function update(Request $request, string $resource, string $id): JsonResponse
    {
        // Replace with Model::findOrFail($id)->update(...)
        return response()->json([
            'resource' => $resource,
            'id' => $id,
            'updated' => $request->all(),
        ]);
    }

    public function destroy(string $resource, string $id): JsonResponse
    {
        // Replace with Model::findOrFail($id)->delete()
        return response()->json([
            'resource' => $resource,
            'deleted' => $id,
        ]);
    }
}
`;
}

function generateApiRoutesPhp() {
    return `<?php

use App\\Http\\Controllers\\Api\\XivigApiController;
use Illuminate\\Support\\Facades\\Route;

/*
|--------------------------------------------------------------------------
| XIVIG Generated API Routes (Compatible with window.XIVIG_DATA_CONFIG)
|--------------------------------------------------------------------------
| Pair with XivigDataAdapter (mode: 'rest') and XIVIG_AUTH_CONFIG.
*/

Route::get('/health', [XivigApiController::class, 'health'])->name('xivig.api.health');
Route::post('/auth/login', [XivigApiController::class, 'login'])->name('xivig.api.login');

Route::prefix('{resource}')
    ->where('resource', 'orders|products|courses|posts|projects|users')
    ->group(function () {
        Route::get('/', [XivigApiController::class, 'index'])->name('xivig.api.index');
        Route::post('/', [XivigApiController::class, 'store'])->name('xivig.api.store');
        Route::put('/{id}', [XivigApiController::class, 'update'])->name('xivig.api.update');
        Route::delete('/{id}', [XivigApiController::class, 'destroy'])->name('xivig.api.destroy');
    });
`;
}

export async function generateLaravelFromDist(options = {}) {
    const sourceDir = path.resolve(rootDir, options.sourceDir || options.docsDir || 'dist');
    const outputDir = path.resolve(rootDir, options.outputDir || 'laravel-generated');

    if (!fs.existsSync(sourceDir)) {
        throw new Error(`Compiled dist/ directory not found at ${sourceDir}. Run "npm run build" first.`);
    }

    const htmlFiles = (await fsp.readdir(sourceDir))
        .filter((f) => f.endsWith('.html') && f !== 'summernote-editor.html')
        .sort();

    if (htmlFiles.length === 0) {
        throw new Error(`No flattened HTML files found inside ${sourceDir}.`);
    }

    await fsp.rm(outputDir, { recursive: true, force: true });
    await Promise.all([
        fsp.mkdir(path.join(outputDir, 'app/Http/Controllers/Api'), { recursive: true }),
        fsp.mkdir(path.join(outputDir, 'config'), { recursive: true }),
        fsp.mkdir(path.join(outputDir, 'routes'), { recursive: true }),
        fsp.mkdir(path.join(outputDir, 'resources/views/layouts'), { recursive: true }),
        fsp.mkdir(path.join(outputDir, 'resources/views/partials'), { recursive: true }),
        fsp.mkdir(path.join(outputDir, 'resources/views/pages'), { recursive: true }),
        fsp.mkdir(path.join(outputDir, 'public/assets'), { recursive: true }),
        fsp.mkdir(path.join(outputDir, 'public/data'), { recursive: true }),
        fsp.mkdir(path.join(outputDir, 'public/images'), { recursive: true }),
    ]);

    const parsedPages = new Map();
    for (const file of htmlFiles) {
        parsedPages.set(file, await fsp.readFile(path.join(sourceDir, file), 'utf8'));
    }
    const categoryResolver = buildCategoryMap(parsedPages.get('index.html') || '');

    // 1. Build Layouts & Partials from canonical docs samples
    const adminSample = parsedPages.get('index.html');
    const authSample = parsedPages.get('login.html');
    const homeSample = parsedPages.get('400.html');

    if (adminSample) {
        const admin = buildAdminLayoutAndPartials(adminSample);
        await fsp.writeFile(path.join(outputDir, 'resources/views/layouts/admin.blade.php'), admin.layout, 'utf8');
        for (const [pName, pContent] of Object.entries(admin.partials)) {
            await fsp.writeFile(path.join(outputDir, 'resources/views/partials', pName), pContent, 'utf8');
        }
    }
    if (authSample) {
        await fsp.writeFile(
            path.join(outputDir, 'resources/views/layouts/auth.blade.php'),
            buildMinimalShellLayout(authSample, 'auth.js', 'Authentication'),
            'utf8'
        );
    }
    if (homeSample) {
        await fsp.writeFile(
            path.join(outputDir, 'resources/views/layouts/home.blade.php'),
            buildMinimalShellLayout(homeSample, 'home.js', 'XIVIG Showcase'),
            'utf8'
        );
    }

    // 2. Convert every flattened docs/*.html page into categorized Blade view
    const pageEntries = [];
    for (const [file, html] of parsedPages.entries()) {
        const slug = path.basename(file, '.html');
        const layout = detectLayout(html);
        const category = slug === 'index' ? 'home' : categoryResolver.resolve(slug);
        const relViewSubdir = slug === 'index' ? '' : category;
        const viewRelPath = relViewSubdir ? `${relViewSubdir}/${slug}.blade.php` : `${slug}.blade.php`;
        const viewName = relViewSubdir ? `pages.${relViewSubdir}.${slug}` : `pages.${slug}`;

        const headBlock = (html.match(/<head[^>]*>([\s\S]*?)<\/head>/i) || [])[1] || '';
        const { title, description, extraStyles } = extractHeadMeta(headBlock);
        const { mainAttrs, mainInner } = extractMainBlock(html);

        const sections = [
            `@extends('layouts.${layout}')`,
            `@section('title', '${sanitizeBladeSectionArg(title)}')`,
        ];
        if (description) {
            sections.push(`@section('meta_description', '${sanitizeBladeSectionArg(description)}')`);
        }
        if (layout !== 'admin' && mainAttrs) {
            sections.push(`@section('main_attrs', '${sanitizeBladeSectionArg(mainAttrs)}')`);
        }
        if (extraStyles.length > 0) {
            sections.push('', "@push('styles')", ...extraStyles, '@endpush');
        }
        sections.push('', "@section('content')", rewriteHtmlForBlade(mainInner.trim()), '@endsection', '');

        const destBlade = path.join(outputDir, 'resources/views/pages', viewRelPath);
        await fsp.mkdir(path.dirname(destBlade), { recursive: true });
        await fsp.writeFile(destBlade, sections.join('\n'), 'utf8');

        pageEntries.push({
            slug,
            file,
            layout,
            category,
            viewName,
            viewPath: `resources/views/pages/${viewRelPath}`,
            uri: slug === 'index' ? '/' : `/${slug}`,
        });
    }

    // 3. Write Laravel Controller, Config Map & Routes
    await fsp.writeFile(
        path.join(outputDir, 'app/Http/Controllers/XivigPageController.php'),
        generateControllerPhp(),
        'utf8'
    );
    await fsp.writeFile(
        path.join(outputDir, 'app/Http/Controllers/Api/XivigApiController.php'),
        generateApiControllerPhp(),
        'utf8'
    );
    await fsp.writeFile(
        path.join(outputDir, 'config/xivig_views.php'),
        generateConfigViewsPhp(pageEntries),
        'utf8'
    );
    await fsp.writeFile(
        path.join(outputDir, 'routes/web.php'),
        generateRoutesPhp(pageEntries),
        'utf8'
    );
    await fsp.writeFile(
        path.join(outputDir, 'routes/api.php'),
        generateApiRoutesPhp(),
        'utf8'
    );

    // 4. Mirror built assets, images, and Laravel-routed JSON data feeds
    const distAssetsDir = path.join(sourceDir, 'assets');
    if (fs.existsSync(distAssetsDir)) {
        const assetEntries = await fsp.readdir(distAssetsDir, { withFileTypes: true });
        for (const item of assetEntries) {
            // Skip .classic.js files only needed for file:// double-click static execution
            if (item.name.endsWith('.classic.js')) continue;
            const src = path.join(distAssetsDir, item.name);
            const dst = path.join(outputDir, 'public/assets', item.name);
            await fsp.cp(src, dst, { recursive: true, force: true });
        }
    }

    const distImagesDir = path.join(sourceDir, 'images');
    if (fs.existsSync(distImagesDir)) {
        await fsp.cp(distImagesDir, path.join(outputDir, 'public/images'), { recursive: true, force: true });
    }

    const distHomeDir = path.join(sourceDir, 'home');
    if (fs.existsSync(distHomeDir)) {
        await fsp.cp(distHomeDir, path.join(outputDir, 'public/home'), { recursive: true, force: true });
    }

    const distDataDir = path.join(sourceDir, 'data');
    if (fs.existsSync(distDataDir)) {
        const dataFiles = await fsp.readdir(distDataDir);
        for (const df of dataFiles) {
            if (df.endsWith('.js') || df === 'sidebar-config.json') continue;
            const srcPath = path.join(distDataDir, df);
            const destPath = path.join(outputDir, 'public/data', df);
            if (df === 'routes-manifest.json') {
                const cleanRoutes = pageEntries.map((p) => p.uri).sort();
                await fsp.writeFile(destPath, JSON.stringify(cleanRoutes, null, 2), 'utf8');
            } else {
                await fsp.copyFile(srcPath, destPath);
            }
        }
    }

    const pkgMeta = getPackageMeta(rootDir);
    const manifest = {
        version: pkgMeta.version,
        generatedAt: await resolveBuildTimestamp(rootDir),
        sourceDistDir: path.relative(rootDir, sourceDir) || 'dist',
        viewsCount: pageEntries.length,
        layouts: ['layouts.admin', 'layouts.auth', 'layouts.home'],
        partials: ['partials.header', 'partials.sidebar', 'partials.right-sidebar', 'partials.footer'],
        routesFile: 'routes/web.php',
        apiRoutesFile: 'routes/api.php',
        controller: 'app/Http/Controllers/XivigPageController.php',
        apiController: 'app/Http/Controllers/Api/XivigApiController.php',
    };
    await fsp.writeFile(path.join(outputDir, 'artisan-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

    const readmeLines = [
        '# XIVIG Generated Laravel Scaffold',
        '',
        `Generated directly from compiled \`dist/\` (${pageEntries.length} Blade views, layouts, partials, routes, controller, and public assets).`,
        '',
        '## Installation into a Laravel 11/12 Project',
        '',
        '1. Copy the generated directories into your Laravel project root:',
        '   - `app/Http/Controllers/XivigPageController.php` -> `app/Http/Controllers/`',
        '   - `app/Http/Controllers/Api/XivigApiController.php` -> `app/Http/Controllers/Api/`',
        '   - `config/xivig_views.php` -> `config/`',
        '   - `resources/views/*` -> `resources/views/`',
        '   - `public/*` -> `public/`',
        '   - Merge `routes/web.php` and `routes/api.php` into your application routes.',
        '',
        '2. Ensure your Laravel `.env` `APP_URL` matches your local dev server (`php artisan serve`).',
        '',
        '3. Regenerate after building `dist/` via:',
        '   ```bash',
        '   npm run build:all',
        '   ```',
        '',
    ];
    await fsp.writeFile(path.join(outputDir, 'README.md'), readmeLines.join('\n'), 'utf8');

    return manifest;
}

export const generateLaravelFromDocs = generateLaravelFromDist;

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    generateLaravelFromDist()
        .then((res) => {
            console.log(`🐘 Laravel scaffold generated from dist/ into laravel-generated/ (${res.viewsCount} Blade views, routes/web.php, XivigPageController, layouts & assets).`);
            process.exit(0);
        })
        .catch((err) => {
            console.error('❌ Laravel generation failed:', err);
            process.exit(1);
        });
}
