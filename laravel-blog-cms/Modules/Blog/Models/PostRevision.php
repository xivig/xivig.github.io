<?php

namespace Modules\Blog\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\User;

class PostRevision extends Model
{
    protected $fillable = [
        'post_id',
        'author_id',
        'title',
        'content',
        'excerpt'
    ];

    public function post()
    {
        return $this->belongsTo(Post::class, 'post_id');
    }

    public function author()
    {
        return $this->belongsTo(User::class, 'author_id');
    }
}
