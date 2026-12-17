<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Schema;
use Spatie\Activitylog\Contracts\Activity;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

class Setting extends Model
{
    use LogsActivity;

    public const SECRET_KEYS = [
        'openai_api_key',
        'mailchimp_api_key',
    ];

    protected $fillable = ['key', 'value', 'group'];

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('settings')
            ->logOnly(['key', 'value', 'group'])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs()
            ->setDescriptionForEvent(fn (string $eventName) => "Setting \"{$this->key}\" was {$eventName}");
    }

    /**
     * Redact sensitive credential values before persisting activity logs.
     */
    public function tapActivity(Activity $activity, string $eventName): void
    {
        if (!in_array($this->key, self::SECRET_KEYS, true)) {
            return;
        }

        $props = $activity->properties ? $activity->properties->toArray() : [];
        foreach (['attributes', 'old'] as $bucket) {
            if (isset($props[$bucket]['value']) && $props[$bucket]['value'] !== null) {
                $props[$bucket]['value'] = '[REDACTED]';
            }
        }
        $activity->properties = collect($props);
    }

    public static function getValue(string $key, ?string $default = null): ?string
    {
        if (!Schema::hasTable('settings')) {
            return $default;
        }

        $value = static::query()->where('key', $key)->value('value');

        return $value !== null ? (string) $value : $default;
    }

    public static function setValue(string $key, ?string $value, string $group = 'general'): self
    {
        $existing = static::query()->where('key', $key)->first();
        $oldValue = $existing?->value;

        $setting = static::query()->updateOrCreate(
            ['key' => $key],
            ['value' => $value, 'group' => $group]
        );

        if ($oldValue !== $value && Schema::hasTable('setting_histories')) {
            $sensitive = in_array($key, self::SECRET_KEYS, true);
            SettingHistory::create([
                'setting_key' => $key,
                'setting_group' => $group,
                'old_value' => $sensitive ? ($oldValue !== null ? '[REDACTED]' : null) : $oldValue,
                'new_value' => $sensitive ? ($value !== null ? '[REDACTED]' : null) : $value,
                'is_sensitive' => $sensitive,
                'changed_by' => auth()->id(),
                'ip_address' => request()?->ip(),
                'created_at' => now(),
            ]);
        }

        return $setting;
    }

    public static function getSecret(string $key): ?string
    {
        $raw = static::getValue($key);
        if ($raw === null || $raw === '') {
            return null;
        }

        try {
            return Crypt::decryptString($raw);
        } catch (\Throwable $e) {
            return null;
        }
    }

    public static function setSecret(string $key, ?string $plainValue, string $group = 'integrations'): self
    {
        $trimmed = $plainValue !== null ? trim($plainValue) : '';
        $stored = $trimmed !== '' ? Crypt::encryptString($trimmed) : null;

        return static::setValue($key, $stored, $group);
    }

    public static function isMaintenanceMode(): bool
    {
        return static::getValue('maintenance_mode', '0') === '1';
    }
}
