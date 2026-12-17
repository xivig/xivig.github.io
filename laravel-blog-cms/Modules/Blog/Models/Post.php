<?php

namespace Modules\Blog\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;
use App\Models\User;
use Modules\SEO\Models\SEO;
use Laravel\Scout\Searchable;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

class Post extends Model
{
    use SoftDeletes, Searchable, LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('posts')
            ->logOnly(['title', 'slug', 'status', 'visibility', 'featured'])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs()
            ->setDescriptionForEvent(fn (string $eventName) => "Post \"{$this->title}\" was {$eventName}");
    }

    protected $fillable = [
        'uuid',
        'title',
        'slug',
        'excerpt',
        'content',
        'featured_image',
        'status',
        'visibility',
        'locale',
        'translation_group',
        'password',
        'published_at',
        'expires_at',
        'author_id',
        'assigned_to',
        'approved_by',
        'approved_at',
        'review_notes',
        'template',
        'reading_time',
        'featured',
        'allow_comments',
        'views',
        'likes',
        'shares'
    ];

    protected $hidden = [
        'password',
    ];

    protected $casts = [
        'published_at' => 'datetime',
        'approved_at' => 'datetime',
        'expires_at' => 'datetime',
        'featured' => 'boolean',
        'allow_comments' => 'boolean',
    ];

    protected static function booted()
    {
        static::creating(function ($post) {
            $post->uuid = (string) Str::uuid();
            
            if (empty($post->slug)) {
                $post->slug = Str::slug($post->title);
            }
            
            $post->reading_time = static::calculateReadingTime($post->content);
        });

        static::updating(function ($post) {
            if (empty($post->slug)) {
                $post->slug = Str::slug($post->title);
            }
            
            $post->reading_time = static::calculateReadingTime($post->content);
        });
    }

    /**
     * Calculate reading time based on word count (200 words per minute).
     */
    public static function calculateReadingTime(?string $content): int
    {
        if (empty($content)) {
            return 0;
        }
        
        $wordCount = str_word_count(strip_tags($content));
        $minutes = ceil($wordCount / 200);
        
        return (int) max(1, $minutes);
    }

    public function author()
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function assignee()
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function scopeNotExpired($query)
    {
        return $query->where(function ($q) {
            $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
        });
    }

    public function categories()
    {
        return $this->belongsToMany(Category::class, 'category_post');
    }

    public function tags()
    {
        return $this->belongsToMany(Tag::class, 'post_tag');
    }

    public function revisions()
    {
        return $this->hasMany(PostRevision::class, 'post_id')->latest();
    }

    public function seo()
    {
        return $this->morphOne(SEO::class, 'model', 'model_type', 'model_id');
    }

    public function engagements()
    {
        return $this->hasMany(PostEngagement::class, 'post_id');
    }

    public function translations()
    {
        return $this->hasMany(self::class, 'translation_group', 'translation_group')
            ->where('id', '!=', $this->id);
    }

    public function shouldBeSearchable(): bool
    {
        return $this->status === 'published' && $this->visibility === 'public' && !$this->trashed();
    }

    /**
     * Get the indexable data array for the model.
     */
    public function toSearchableArray(): array
    {
        return [
            'id' => (int) $this->id,
            'title' => $this->title,
            'excerpt' => $this->excerpt,
            'content' => strip_tags((string) $this->content),
            'locale' => $this->locale ?? 'en',
        ];
    }
}
