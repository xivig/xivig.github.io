<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;

class ShowcaseController extends Controller
{
    /**
     * Resolve compiled standalone-dashboards root across standalone app or monorepo layout.
     */
    private static function resolveStandaloneRoot(): ?string
    {
        $candidates = [
            base_path('dist/standalone-dashboards'),
            dirname(base_path()) . DIRECTORY_SEPARATOR . 'dist' . DIRECTORY_SEPARATOR . 'standalone-dashboards',
            dirname(base_path()) . DIRECTORY_SEPARATOR . 'standalone-dashboards',
        ];

        foreach ($candidates as $candidate) {
            $real = realpath($candidate);
            if ($real !== false && is_dir($real)) {
                return $real;
            }
        }

        return null;
    }

    /**
     * Fallback metadata if manifest.json is missing.
     *
     * @return array<string, mixed>
     */
    private static function loadManifest(): array
    {
        $standaloneRoot = self::resolveStandaloneRoot();
        $manifestPath = $standaloneRoot ? $standaloneRoot . DIRECTORY_SEPARATOR . 'manifest.json' : null;
        if ($manifestPath && is_file($manifestPath)) {
            $decoded = json_decode((string) file_get_contents($manifestPath), true);
            if (is_array($decoded) && !empty($decoded['modules'])) {
                return $decoded;
            }
        }

        return [
            'version' => '1.2.0',
            'totalModules' => 7,
            'totalCompiledViews' => 568,
            'modules' => [],
        ];
    }

    /**
     * Category grouping matching dist/standalone-dashboards/index.html filters.
     */
    private static function resolveCategory(string $id): string
    {
        return match ($id) {
            'general', 'projects' => 'ops',
            'ecommerce', 'blog', 'course' => 'commerce',
            default => 'engineering',
        };
    }

    /**
     * Expose manifest modules cleanly for shared menus and showcase cards.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function modules(): array
    {
        $manifest = self::loadManifest();
        $modules = [];

        foreach ($manifest['modules'] ?? [] as $index => $mod) {
            if (!is_array($mod) || empty($mod['folder'])) {
                continue;
            }

            $folder = trim((string) $mod['folder'], '/');
            $mod['number'] = str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT);
            $mod['category'] = self::resolveCategory((string) ($mod['id'] ?? ''));
            $mod['launchUrl'] = url('/standalone-dashboards/' . $folder . '/index.html');
            $modules[] = $mod;
        }

        return $modules;
    }

    /**
     * Render the Standalone Dashboards Showcase Hub (/showcase).
     */
    public function index()
    {
        $manifest = self::loadManifest();
        $modules = self::modules();

        return view('frontend.showcase', [
            'version' => (string) ($manifest['version'] ?? '1.2.0'),
            'totalModules' => (int) ($manifest['totalModules'] ?? count($modules)),
            'totalCompiledViews' => (int) ($manifest['totalCompiledViews'] ?? 568),
            'modules' => $modules,
        ]);
    }

    /**
     * Safely serve compiled standalone dashboard packages and assets from dist/standalone-dashboards.
     */
    public function serve(Request $request, ?string $path = null): Response|BinaryFileResponse
    {
        $cleanPath = trim(str_replace('\\', '/', (string) $path), '/');

        if ($cleanPath === '' || $cleanPath === 'index.html') {
            return redirect()->route('frontend.showcase');
        }

        // Reject directory traversal, null bytes, or hidden dotfiles (.nojekyll, .git, etc.).
        if (str_contains($cleanPath, "\0") || str_contains($cleanPath, '..')) {
            abort(404);
        }

        foreach (explode('/', $cleanPath) as $segment) {
            if ($segment === '' || str_starts_with($segment, '.')) {
                abort(404);
            }
        }

        $rootReal = self::resolveStandaloneRoot();
        if ($rootReal === null || !is_dir($rootReal)) {
            abort(404);
        }

        $candidate = $rootReal . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $cleanPath);

        // Ensure directory URLs resolve cleanly to index.html so relative ./assets/ links work.
        if (is_dir($candidate)) {
            if (!str_ends_with($request->getPathInfo(), '/')) {
                return redirect($request->getPathInfo() . '/index.html');
            }
            $candidate .= DIRECTORY_SEPARATOR . 'index.html';
        }

        $resolved = realpath($candidate);
        if (
            $resolved === false
            || !is_file($resolved)
            || !str_starts_with($resolved, $rootReal . DIRECTORY_SEPARATOR)
        ) {
            abort(404);
        }

        $ext = strtolower(pathinfo($resolved, PATHINFO_EXTENSION));
        $mime = match ($ext) {
            'html', 'htm' => 'text/html; charset=UTF-8',
            'js', 'mjs' => 'application/javascript; charset=UTF-8',
            'css' => 'text/css; charset=UTF-8',
            'json' => 'application/json; charset=UTF-8',
            'webmanifest' => 'application/manifest+json; charset=UTF-8',
            'svg' => 'image/svg+xml',
            'png' => 'image/png',
            'jpg', 'jpeg' => 'image/jpeg',
            'gif' => 'image/gif',
            'webp' => 'image/webp',
            'ico' => 'image/x-icon',
            'woff2' => 'font/woff2',
            'woff' => 'font/woff',
            'ttf' => 'font/ttf',
            default => 'application/octet-stream',
        };

        return response()->file($resolved, [
            'Content-Type' => $mime,
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
