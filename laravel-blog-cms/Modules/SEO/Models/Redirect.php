<?php

namespace Modules\SEO\Models;

use Illuminate\Database\Eloquent\Model;

class Redirect extends Model
{
    protected $fillable = ['old_url', 'new_url', 'type'];
}
