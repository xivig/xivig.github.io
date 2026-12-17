<?php

namespace App\Models;

use App\Support\HtmlSanitizer;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

class SponsoredCampaign extends Model
{
    use SoftDeletes, LogsActivity;

    public const AD_TYPES = [
        'horizontal_banner' => 'Horizontal Banner',
        'sidebar_widget' => 'Sidebar Widget',
        'modal_popup' => 'Modal Popup',
        'sponsored_article' => 'Sponsored Article',
    ];

    protected $fillable = [
        'title',
        'ad_type',
        'placement_target',
        'target_url',
        'image_url',
        'custom_content',
        'starts_at',
        'ends_at',
        'is_active',
        'impressions',
        'clicks',
        'created_by',
    ];

    protected $casts = [
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
        'is_active' => 'boolean',
        'impressions' => 'integer',
        'clicks' => 'integer',
    ];

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('monetization')
            ->logOnly(['title', 'ad_type', 'placement_target', 'is_active'])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs()
            ->setDescriptionForEvent(fn (string $eventName) => "Campaign \"{$this->title}\" was {$eventName}");
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Filter campaigns that are currently active and within their scheduled window.
     */
    public function scopeLive(Builder $query): Builder
    {
        $now = now();

        return $query
            ->where('is_active', true)
            ->where(fn (Builder $q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now))
            ->where(fn (Builder $q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', $now));
    }

    public function getAdTypeLabelAttribute(): string
    {
        return self::AD_TYPES[$this->ad_type] ?? Str::title(str_replace('_', ' ', (string) $this->ad_type));
    }

    public function getCtrAttribute(): float
    {
        if ($this->impressions <= 0) {
            return 0.0;
        }

        return round(($this->clicks / $this->impressions) * 100, 2);
    }

    public function getStatusLabelAttribute(): string
    {
        if (!$this->is_active) {
            return 'Paused';
        }

        $now = now();
        if ($this->starts_at && $this->starts_at->isAfter($now)) {
            return 'Scheduled';
        }
        if ($this->ends_at && $this->ends_at->isBefore($now)) {
            return 'Expired';
        }

        return 'Active';
    }

    public function getNormalizedImageUrlAttribute(): ?string
    {
        if (!$this->image_url) {
            return null;
        }

        $clean = preg_replace('#^https?://localhost(?::\d+)?(/(?:storage|media-storage)/)#i', '$1', $this->image_url);
        if ($clean && !preg_match('#^(https?://|data:|/)#i', $clean)) {
            $clean = '/' . ltrim($clean, '/');
        }

        return $clean;
    }

    /**
     * Sanitize custom HTML snippets to allow safe promotional markup while stripping unsafe handlers.
     */
    public static function sanitizeCustomContent(?string $html): string
    {
        return HtmlSanitizer::sanitize($html, 'banner');
    }
}
