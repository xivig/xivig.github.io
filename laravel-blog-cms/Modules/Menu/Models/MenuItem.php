<?php

namespace Modules\Menu\Models;

use Illuminate\Database\Eloquent\Model;
use Modules\PageBuilder\Models\Page;
use Modules\Blog\Models\Post;

class MenuItem extends Model
{
    protected $fillable = [
        'menu_id',
        'parent_id',
        'title',
        'url',
        'page_id',
        'post_id',
        'icon',
        'target',
        'css_class',
        'sort_order'
    ];

    protected $appends = ['computed_url'];

    public function menu()
    {
        return $this->belongsTo(Menu::class);
    }

    public function parent()
    {
        return $this->belongsTo(MenuItem::class, 'parent_id');
    }

    public function children()
    {
        return $this->hasMany(MenuItem::class, 'parent_id')->orderBy('sort_order');
    }

    public function page()
    {
        return $this->belongsTo(Page::class, 'page_id');
    }

    public function post()
    {
        return $this->belongsTo(Post::class, 'post_id');
    }

    /**
     * Compute URL dynamically based on link target type.
     */
    public function getComputedUrlAttribute(): string
    {
        $raw = trim((string) ($this->url ?? ''));

        if ($raw !== '') {
            if (preg_match('#^(javascript|data|vbscript):#i', $raw)) {
                return url('/');
            }

            if (preg_match('#^(https?://|mailto:|tel:)#i', $raw)) {
                return $raw;
            }

            if (str_starts_with($raw, '#')) {
                return $raw === '#contactModal' ? $raw : url('/' . $raw);
            }

            return url('/' . ltrim($raw, '/'));
        }

        if ($this->page_id && $this->page) {
            return url('/' . ltrim($this->page->slug, '/'));
        }

        if ($this->post_id && $this->post) {
            return url('/posts/' . ltrim($this->post->slug, '/'));
        }

        return url('/');
    }
}
