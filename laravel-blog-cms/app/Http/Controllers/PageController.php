<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Modules\PageBuilder\Models\Page;
use Modules\Menu\Models\Menu;

class PageController extends Controller
{
    /**
     * Show single static page on frontend.
     */
    public function show($slug)
    {
        $normalizedSlug = match ($slug) {
            'about' => 'about-us',
            'contact' => 'contact-us',
            default => $slug,
        };

        // 1. Fetch published page by exact slug or canonical alias
        $page = Page::with('seo')
                    ->where('slug', $slug)
                    ->where('status', 'published')
                    ->first();

        if (! $page && $normalizedSlug !== $slug) {
            $page = Page::with('seo')
                ->where('slug', $normalizedSlug)
                ->where('status', 'published')
                ->first();
        }

        if (! $page && in_array($slug, ['about', 'about-us', 'contact', 'contact-us'], true)) {
            $isContact = in_array($slug, ['contact', 'contact-us'], true);
            $page = new Page([
                'title' => $isContact ? 'Contact Us' : 'About Us',
                'slug' => $isContact ? 'contact-us' : 'about-us',
                'layout' => 'default',
                'status' => 'published',
                'content_json' => [],
            ]);
        }

        if (! $page) {
            abort(404);
        }

        // 2. Fetch header menu items
        $menu = Menu::with(['items.children.page', 'items.children.post', 'items.page', 'items.post'])
            ->where('slug', 'header-navigation')
            ->first();
        $menuItems = $menu ? $menu->items : collect();

        // 3. Generate Math Captcha numbers
        $num1 = rand(1, 9);
        $num2 = rand(1, 9);
        session([
            'math_captcha_num1' => $num1,
            'math_captcha_num2' => $num2,
            'math_captcha_result' => $num1 + $num2
        ]);

        return view('pages.show', compact('page', 'menuItems'));
    }
}
