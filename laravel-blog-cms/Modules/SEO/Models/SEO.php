<?php

namespace Modules\SEO\Models;

use Illuminate\Database\Eloquent\Model;

class SEO extends Model
{
    protected $table = 'seo';

    protected $fillable = [
        'model_type',
        'model_id',
        'meta_title',
        'meta_description',
        'keywords',
        'robots',
        'canonical',
        'schema',
        'og_image',
    ];

    protected $casts = [
        'schema' => 'array',
    ];

    public function seoable()
    {
        return $this->morphTo('model');
    }
}
