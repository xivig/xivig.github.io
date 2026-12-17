<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PluginRegistry extends Model
{
    protected $table = 'plugin_registry';

    protected $fillable = ['slug', 'name', 'version', 'author', 'is_enabled', 'manifest'];

    protected $casts = [
        'is_enabled' => 'boolean',
        'manifest' => 'array',
    ];
}
