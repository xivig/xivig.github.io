<?php

namespace Modules\Comment\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\User;

class CommentReaction extends Model
{
    protected $fillable = ['comment_id', 'user_id', 'type'];

    public function comment()
    {
        return $this->belongsTo(Comment::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
