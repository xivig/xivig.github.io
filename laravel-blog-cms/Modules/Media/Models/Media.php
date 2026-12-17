<?php

namespace Modules\Media\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;
use App\Models\User;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

class Media extends Model
{
    use SoftDeletes, LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('media')
            ->logOnly(['filename', 'original_name', 'mime_type', 'folder_id', 'visibility', 'alt_text', 'caption', 'description'])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs()
            ->setDescriptionForEvent(fn (string $eventName) => "Media file \"{$this->original_name}\" was {$eventName}");
    }
    protected $fillable = [
        'uuid',
        'filename',
        'original_name',
        'disk',
        'path',
        'mime_type',
        'extension',
        'size',
        'file_hash',
        'width',
        'height',
        'variants',
        'focal_point',
        'duration',
        'alt_text',
        'caption',
        'description',
        'uploaded_by',
        'folder_id',
        'visibility'
    ];

    protected $casts = [
        'variants' => 'array',
    ];

    protected $appends = ['url', 'thumb_url', 'formatted_size', 'is_image'];

    protected static function booted()
    {
        static::creating(function ($media) {
            $media->uuid = (string) Str::uuid();
        });
    }

    public function folder()
    {
        return $this->belongsTo(MediaFolder::class, 'folder_id');
    }

    public function uploader()
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    /**
     * Get authorized asset URL (private media always routes through authenticated download).
     */
    public function getUrlAttribute(): string
    {
        if ($this->visibility === 'private' || $this->disk !== 'public') {
            return route('admin.media.download', $this->uuid);
        }

        return '/media-storage/' . ltrim($this->path, '/');
    }

    public function getThumbUrlAttribute(): string
    {
        if (is_array($this->variants) && !empty($this->variants['thumb']) && $this->visibility === 'public' && $this->disk === 'public') {
            return '/media-storage/' . ltrim((string) $this->variants['thumb'], '/');
        }

        return $this->url;
    }

    /**
     * Suggest clean human-readable alt text from filename.
     */
    public static function suggestAltText(?string $originalName): string
    {
        $base = pathinfo((string) $originalName, PATHINFO_FILENAME);
        $clean = trim((string) preg_replace('/[-_]+/', ' ', $base));

        return $clean !== '' ? Str::ucfirst($clean) : 'Uploaded image asset';
    }

    /**
     * Determine if file is an image.
     */
    public function getIsImageAttribute(): bool
    {
        return str_starts_with($this->mime_type, 'image/');
    }

    /**
     * Human-readable file size.
     */
    public function getFormattedSizeAttribute(): string
    {
        $bytes = $this->size;
        $units = ['B', 'KB', 'MB', 'GB', 'TB'];
        for ($i = 0; $bytes >= 1024 && $i < count($units) - 1; $i++) {
            $bytes /= 1024;
        }
        return round($bytes, 2) . ' ' . $units[$i];
    }
}
