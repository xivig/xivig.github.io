<?php

namespace Modules\Menu\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Support\HtmlSanitizer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Modules\Blog\Models\Post;
use Modules\Menu\Models\Menu;
use Modules\Menu\Models\MenuItem;
use Modules\PageBuilder\Models\Page;

class MenuController extends Controller
{
    /**
     * Display the Navigation, Dynamic Pages & Footer Customization workspace.
     */
    public function index(Request $request)
    {
        if (!$this->canManageMenus($request)) {
            abort(403, 'You do not have permission to manage menus.');
        }

        $headerMenu = Menu::firstOrCreate(
            ['slug' => 'header-navigation'],
            ['name' => 'Header Navigation']
        );
        $footerMenu = Menu::firstOrCreate(
            ['slug' => 'footer-links'],
            ['name' => 'Footer Links']
        );

        $headerMenu->load(['items.children.page', 'items.children.post', 'items.page', 'items.post']);
        $footerMenu->load(['items.page', 'items.post']);

        $menus = Menu::orderBy('name')->get();
        $selectedMenu = $request->filled('menu_id')
            ? Menu::with('items.children')->find($request->menu_id) ?? $headerMenu
            : $headerMenu;

        $allPages = Page::orderByDesc('id')->get();
        $pages = Page::where('status', 'published')->orderBy('title')->get();
        $posts = Post::where('status', 'published')->orderBy('title')->get();

        $footerSettings = [
            'footer_copyright_html' => Setting::getValue(
                'footer_copyright_html',
                'Copyrights &copy; ' . date('Y') . ' Enterprise CMS. All rights reserved.'
            ),
            'social_github_url' => Setting::getValue('social_github_url', ''),
            'social_facebook_url' => Setting::getValue('social_facebook_url', ''),
            'social_twitter_url' => Setting::getValue('social_twitter_url', ''),
            'social_instagram_url' => Setting::getValue('social_instagram_url', ''),
            'social_linkedin_url' => Setting::getValue('social_linkedin_url', ''),
            'social_discord_url' => Setting::getValue('social_discord_url', ''),
        ];

        $footerSocialLinks = self::resolveFooterSocialLinks(false);
        $socialPresets = self::socialPresets();

        $mapMenuItems = function ($items) use (&$mapMenuItems) {
            return $items->map(function (MenuItem $item) use (&$mapMenuItems) {
                $displayPath = $item->url;
                if (!$displayPath && $item->page) {
                    $displayPath = '/' . ltrim($item->page->slug, '/');
                } elseif (!$displayPath && $item->post) {
                    $displayPath = '/posts/' . ltrim($item->post->slug, '/');
                }

                return [
                    'id' => $item->id,
                    'title' => $item->title,
                    'url' => $item->url,
                    'display_path' => $displayPath ?: '/',
                    'page_id' => $item->page_id,
                    'post_id' => $item->post_id,
                    'target' => $item->target ?? '_self',
                    'children' => $item->relationLoaded('children') ? $mapMenuItems($item->children) : [],
                ];
            })->values()->all();
        };

        $headerItemsData = $mapMenuItems($headerMenu->items);
        $footerItemsData = $mapMenuItems($footerMenu->items);

        return view('admin.menus.index', compact(
            'menus',
            'selectedMenu',
            'headerMenu',
            'footerMenu',
            'headerItemsData',
            'footerItemsData',
            'allPages',
            'pages',
            'posts',
            'footerSettings',
            'footerSocialLinks',
            'socialPresets'
        ));
    }

    /**
     * Store a new menu.
     */
    public function store(Request $request)
    {
        if (!$this->canManageMenus($request)) {
            abort(403, 'You do not have permission to manage menus.');
        }

        $request->validate([
            'name' => 'required|string|max:255|unique:menus,name',
        ]);

        $menu = Menu::create([
            'name' => $request->name,
        ]);

        return redirect()->route('admin.menus.index', ['menu_id' => $menu->id])
            ->with('success', 'Menu created successfully.');
    }

    /**
     * Save menu items layout (AJAX handler).
     */
    public function saveItems(Request $request, $id)
    {
        if (!$this->canManageMenus($request)) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to update navigation menus.',
            ], 403);
        }

        $menu = Menu::findOrFail($id);
        $items = $request->input('items', []);

        if (is_string($items)) {
            $items = json_decode($items, true);
        }

        if (!is_array($items)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid menu items payload.',
            ], 422);
        }

        DB::transaction(function () use ($menu, $items) {
            MenuItem::where('menu_id', $menu->id)->delete();
            $this->saveMenuItemsRecursive($items, $menu->id);
        });

        if (Schema::hasTable('activity_log')) {
            activity('menus')
                ->causedBy($request->user())
                ->performedOn($menu)
                ->withProperties(['menu' => $menu->slug, 'item_count' => count($items)])
                ->event('updated')
                ->log("Updated navigation items for \"{$menu->name}\"");
        }

        return response()->json([
            'success' => true,
            'message' => "{$menu->name} layout saved successfully.",
        ]);
    }

    /**
     * Save Footer Customization (copyright text/HTML and social links).
     */
    public function saveFooterCustomization(Request $request)
    {
        if (!$this->canManageMenus($request)) {
            return $request->expectsJson()
                ? response()->json(['message' => 'You do not have permission to customize the footer.'], 403)
                : abort(403, 'You do not have permission to customize the footer.');
        }

        $legacyKeys = [
            'social_github_url' => 'github',
            'social_facebook_url' => 'facebook',
            'social_twitter_url' => 'twitter',
            'social_instagram_url' => 'instagram',
            'social_linkedin_url' => 'linkedin',
            'social_discord_url' => 'discord',
        ];

        $validator = Validator::make($request->all(), [
            'footer_copyright_html' => ['nullable', 'string', 'max:1000'],
            'social_github_url' => ['nullable', 'url', 'max:255'],
            'social_facebook_url' => ['nullable', 'url', 'max:255'],
            'social_twitter_url' => ['nullable', 'url', 'max:255'],
            'social_instagram_url' => ['nullable', 'url', 'max:255'],
            'social_linkedin_url' => ['nullable', 'url', 'max:255'],
            'social_discord_url' => ['nullable', 'url', 'max:255'],
        ]);

        $hasDynamicSocialLinks = $request->has('social_links');
        $parsedSocialLinks = null;

        if ($hasDynamicSocialLinks) {
            $rawLinks = $request->input('social_links');
            if (is_string($rawLinks)) {
                $decoded = json_decode($rawLinks, true);
                if (!is_array($decoded)) {
                    $validator->after(function ($v) {
                        $v->errors()->add('social_links', 'Invalid social links payload format.');
                    });
                } else {
                    $parsedSocialLinks = $decoded;
                }
            } elseif (is_array($rawLinks)) {
                $parsedSocialLinks = $rawLinks;
            } else {
                $parsedSocialLinks = [];
            }

            if (is_array($parsedSocialLinks)) {
                $linksValidator = Validator::make(['social_links' => $parsedSocialLinks], [
                    'social_links' => ['array', 'max:20'],
                    'social_links.*.platform' => ['nullable', 'string', 'max:40'],
                    'social_links.*.label' => ['required', 'string', 'max:60'],
                    'social_links.*.icon' => ['required', 'string', 'max:60', 'regex:/^bi-[a-z0-9-]+$/i'],
                    'social_links.*.url' => ['nullable', 'url', 'max:255'],
                    'social_links.*.enabled' => ['nullable', 'boolean'],
                ]);

                if ($linksValidator->fails()) {
                    $validator->after(function ($v) use ($linksValidator) {
                        foreach ($linksValidator->errors()->messages() as $field => $messages) {
                            foreach ($messages as $message) {
                                $v->errors()->add($field, $message);
                            }
                        }
                    });
                }

                foreach ($parsedSocialLinks as $idx => $item) {
                    $isEnabled = array_key_exists('enabled', $item) ? filter_var($item['enabled'], FILTER_VALIDATE_BOOLEAN) : true;
                    $urlVal = trim((string) ($item['url'] ?? ''));
                    if ($isEnabled && $urlVal === '') {
                        $validator->after(function ($v) use ($idx) {
                            $v->errors()->add("social_links.{$idx}.url", 'Each active sharing icon requires a valid URL.');
                        });
                    }
                }
            }
        }

        if ($validator->fails()) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => $validator->errors()->first() ?: 'Please check the footer customization fields.',
                    'errors' => $validator->errors(),
                ], 422);
            }

            return back()->withErrors($validator)->withInput();
        }

        $validated = $validator->validated();

        $copyrightSanitized = self::sanitizeCopyrightHtml($validated['footer_copyright_html'] ?? '');
        Setting::setValue('footer_copyright_html', $copyrightSanitized !== '' ? $copyrightSanitized : null, 'footer');

        if ($hasDynamicSocialLinks && is_array($parsedSocialLinks)) {
            $normalizedLinks = collect($parsedSocialLinks)
                ->map(function (array $item) {
                    $platform = trim((string) ($item['platform'] ?? 'custom')) ?: 'custom';
                    $label = trim((string) ($item['label'] ?? 'Social Link'));
                    $icon = trim((string) ($item['icon'] ?? 'bi-share-fill'));
                    $url = trim((string) ($item['url'] ?? ''));
                    $enabled = array_key_exists('enabled', $item)
                        ? filter_var($item['enabled'], FILTER_VALIDATE_BOOLEAN)
                        : true;

                    return [
                        'platform' => $platform,
                        'label' => $label,
                        'icon' => $icon,
                        'url' => $url,
                        'enabled' => $enabled,
                    ];
                })
                ->values()
                ->all();

            Setting::setValue('footer_social_links', json_encode($normalizedLinks), 'footer');

            foreach ($legacyKeys as $settingKey => $platformKey) {
                $match = collect($normalizedLinks)->first(
                    fn (array $item) => $item['platform'] === $platformKey && $item['enabled'] && $item['url'] !== ''
                );
                Setting::setValue($settingKey, $match['url'] ?? null, 'footer');
            }
        } else {
            $legacyToDynamic = [];
            $presetsByKey = collect(self::socialPresets())->keyBy('platform');

            foreach (array_keys($legacyKeys) as $socialKey) {
                $val = trim((string) ($validated[$socialKey] ?? ''));
                Setting::setValue($socialKey, $val !== '' ? $val : null, 'footer');
                if ($val !== '') {
                    $platformKey = $legacyKeys[$socialKey];
                    $preset = $presetsByKey->get($platformKey);
                    $legacyToDynamic[] = [
                        'platform' => $platformKey,
                        'label' => $preset['label'] ?? ucfirst($platformKey),
                        'icon' => $preset['icon'] ?? 'bi-share-fill',
                        'url' => $val,
                        'enabled' => true,
                    ];
                }
            }

            if ($request->hasAny(array_keys($legacyKeys))) {
                Setting::setValue('footer_social_links', json_encode($legacyToDynamic), 'footer');
            }
        }

        if (Schema::hasTable('activity_log')) {
            activity('menus')
                ->causedBy($request->user())
                ->withProperties(['ip' => $request->ip()])
                ->event('footer_updated')
                ->log('Updated Footer Customization copyright and social links');
        }

        $savedLinks = self::resolveFooterSocialLinks(false);

        if ($request->expectsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Footer customization saved successfully.',
                'social_links' => $savedLinks,
            ]);
        }

        return back()->with('success', 'Footer customization saved successfully.');
    }

    /**
     * Preset platforms and Bootstrap Icons for dynamic Footer Social / Sharing links.
     */
    public static function socialPresets(): array
    {
        return [
            ['platform' => 'github', 'label' => 'GitHub', 'icon' => 'bi-github', 'placeholder' => 'https://github.com/yourorg'],
            ['platform' => 'facebook', 'label' => 'Facebook', 'icon' => 'bi-facebook', 'placeholder' => 'https://facebook.com/yourpage'],
            ['platform' => 'twitter', 'label' => 'X / Twitter', 'icon' => 'bi-twitter-x', 'placeholder' => 'https://x.com/yourhandle'],
            ['platform' => 'instagram', 'label' => 'Instagram', 'icon' => 'bi-instagram', 'placeholder' => 'https://instagram.com/yourprofile'],
            ['platform' => 'linkedin', 'label' => 'LinkedIn', 'icon' => 'bi-linkedin', 'placeholder' => 'https://linkedin.com/company/yourcompany'],
            ['platform' => 'discord', 'label' => 'Discord', 'icon' => 'bi-discord', 'placeholder' => 'https://discord.gg/yourinvite'],
            ['platform' => 'youtube', 'label' => 'YouTube', 'icon' => 'bi-youtube', 'placeholder' => 'https://youtube.com/@yourchannel'],
            ['platform' => 'tiktok', 'label' => 'TikTok', 'icon' => 'bi-tiktok', 'placeholder' => 'https://tiktok.com/@yourhandle'],
            ['platform' => 'threads', 'label' => 'Threads', 'icon' => 'bi-threads', 'placeholder' => 'https://threads.net/@yourhandle'],
            ['platform' => 'telegram', 'label' => 'Telegram', 'icon' => 'bi-telegram', 'placeholder' => 'https://t.me/yourchannel'],
            ['platform' => 'whatsapp', 'label' => 'WhatsApp', 'icon' => 'bi-whatsapp', 'placeholder' => 'https://wa.me/1234567890'],
            ['platform' => 'reddit', 'label' => 'Reddit', 'icon' => 'bi-reddit', 'placeholder' => 'https://reddit.com/r/yourcommunity'],
            ['platform' => 'rss', 'label' => 'RSS Feed', 'icon' => 'bi-rss-fill', 'placeholder' => 'https://yoursite.com/feed'],
            ['platform' => 'custom', 'label' => 'Custom Link', 'icon' => 'bi-share-fill', 'placeholder' => 'https://...'],
        ];
    }

    /**
     * Resolve dynamic footer sharing icons from database settings with legacy fallback.
     */
    public static function resolveFooterSocialLinks(bool $onlyActive = false): array
    {
        if (!Schema::hasTable('settings')) {
            return self::defaultFooterSocialLinks();
        }

        $rawJson = Setting::getValue('footer_social_links');
        if ($rawJson !== null) {
            $decoded = json_decode($rawJson, true);
            if (is_array($decoded)) {
                $normalized = collect($decoded)
                    ->filter(fn ($item) => is_array($item))
                    ->map(function (array $item) {
                        $icon = trim((string) ($item['icon'] ?? 'bi-share-fill'));
                        if (!preg_match('/^bi-[a-z0-9-]+$/i', $icon)) {
                            $icon = 'bi-share-fill';
                        }

                        return [
                            'platform' => trim((string) ($item['platform'] ?? 'custom')) ?: 'custom',
                            'label' => trim((string) ($item['label'] ?? 'Social Link')) ?: 'Social Link',
                            'icon' => $icon,
                            'url' => trim((string) ($item['url'] ?? '')),
                            'enabled' => array_key_exists('enabled', $item) ? (bool) $item['enabled'] : true,
                        ];
                    });

                if ($onlyActive) {
                    $normalized = $normalized->filter(fn (array $item) => $item['enabled'] && $item['url'] !== '');
                }

                return $normalized->values()->all();
            }
        }

        $legacyMap = [
            ['key' => 'social_github_url', 'platform' => 'github', 'icon' => 'bi-github', 'label' => 'GitHub'],
            ['key' => 'social_facebook_url', 'platform' => 'facebook', 'icon' => 'bi-facebook', 'label' => 'Facebook'],
            ['key' => 'social_twitter_url', 'platform' => 'twitter', 'icon' => 'bi-twitter-x', 'label' => 'X / Twitter'],
            ['key' => 'social_instagram_url', 'platform' => 'instagram', 'icon' => 'bi-instagram', 'label' => 'Instagram'],
            ['key' => 'social_linkedin_url', 'platform' => 'linkedin', 'icon' => 'bi-linkedin', 'label' => 'LinkedIn'],
            ['key' => 'social_discord_url', 'platform' => 'discord', 'icon' => 'bi-discord', 'label' => 'Discord'],
        ];

        $configured = collect($legacyMap)
            ->map(function (array $entry) {
                return [
                    'platform' => $entry['platform'],
                    'label' => $entry['label'],
                    'icon' => $entry['icon'],
                    'url' => trim((string) Setting::getValue($entry['key'], '')),
                    'enabled' => true,
                ];
            })
            ->filter(fn (array $item) => $item['url'] !== '')
            ->values()
            ->all();

        if (!empty($configured)) {
            return $configured;
        }

        return self::defaultFooterSocialLinks();
    }

    /**
     * Default sharing icons shown before any custom footer links are saved.
     */
    public static function defaultFooterSocialLinks(): array
    {
        return [
            ['platform' => 'github', 'url' => 'https://github.com', 'icon' => 'bi-github', 'label' => 'GitHub', 'enabled' => true],
            ['platform' => 'twitter', 'url' => 'https://twitter.com', 'icon' => 'bi-twitter-x', 'label' => 'X / Twitter', 'enabled' => true],
            ['platform' => 'linkedin', 'url' => 'https://linkedin.com', 'icon' => 'bi-linkedin', 'label' => 'LinkedIn', 'enabled' => true],
            ['platform' => 'discord', 'url' => 'https://discord.com', 'icon' => 'bi-discord', 'label' => 'Discord', 'enabled' => true],
        ];
    }

    /**
     * Sanitize copyright HTML to preserve safe inline tags and entities while blocking XSS.
     */
    public static function sanitizeCopyrightHtml(?string $html): string
    {
        return HtmlSanitizer::sanitize($html, 'inline');
    }

    /**
     * Recursively save menu items with correct parent hierarchy.
     */
    private function saveMenuItemsRecursive(array $items, $menuId, $parentId = null)
    {
        foreach ($items as $index => $item) {
            if (!is_array($item)) {
                continue;
            }

            $pageId = !empty($item['page_id']) ? (int) $item['page_id'] : null;
            $postId = !empty($item['post_id']) ? (int) $item['post_id'] : null;
            $rawUrl = trim((string) ($item['url'] ?? ''));

            // Prevent javascript: URLs in menu links
            if (preg_match('/^\s*(?:javascript|data|vbscript):/i', $rawUrl)) {
                $rawUrl = '#';
            }

            $target = $item['target'] ?? '_self';

            $newItem = MenuItem::create([
                'menu_id' => $menuId,
                'parent_id' => $parentId,
                'title' => trim((string) ($item['title'] ?? 'Link')) ?: 'Link',
                'url' => (!$pageId && !$postId) ? ($rawUrl !== '' ? $rawUrl : '/') : null,
                'page_id' => $pageId,
                'post_id' => $postId,
                'icon' => $item['icon'] ?? null,
                'target' => in_array($target, ['_self', '_blank'], true) ? $target : '_self',
                'css_class' => $item['css_class'] ?? null,
                'sort_order' => (int) $index,
            ]);

            if (!empty($item['children']) && is_array($item['children'])) {
                $this->saveMenuItemsRecursive($item['children'], $menuId, $newItem->id);
            }
        }
    }

    /**
     * Delete a menu.
     */
    public function destroy(Request $request, $id)
    {
        if (!$this->canManageMenus($request)) {
            abort(403, 'You do not have permission to delete menus.');
        }

        $menu = Menu::findOrFail($id);
        if (in_array($menu->slug, ['header-navigation', 'footer-links'], true)) {
            return redirect()->route('admin.menus.index')
                ->with('error', 'Core Header Navigation and Footer Links menus cannot be deleted.');
        }

        $menu->delete();

        return redirect()->route('admin.menus.index')
            ->with('success', 'Menu deleted successfully.');
    }

    protected function canManageMenus(Request $request): bool
    {
        $user = $request->user();

        return $user !== null
            && ($user->hasRole('Super Admin') || $user->hasRole('Admin') || $user->hasRole('Editor') || $user->can('manage menus'));
    }
}
