<?php

namespace App\Models;

use App\Support\HtmlSanitizer;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Modules\Media\Models\Media;

class GalleryItem extends Model
{
    protected $fillable = [
        'gallery_id',
        'media_id',
        'image_url',
        'title',
        'caption',
        'link_url',
        'sort_order',
    ];

    public function gallery(): BelongsTo
    {
        return $this->belongsTo(Gallery::class);
    }

    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class);
    }

    public function getSafeImageUrlAttribute(): string
    {
        if (HtmlSanitizer::isSafeUrl($this->image_url)) {
            return $this->image_url;
        }

        return asset('assets/gallery-item-01.jpg');
    }

    public function getSafeLinkUrlAttribute(): ?string
    {
        if (!$this->link_url || !HtmlSanitizer::isSafeUrl($this->link_url)) {
            return null;
        }

        return $this->link_url;
    }
}
