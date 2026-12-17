<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SettingHistory extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'setting_key',
        'setting_group',
        'old_value',
        'new_value',
        'is_sensitive',
        'changed_by',
        'ip_address',
        'created_at',
    ];

    protected $casts = [
        'is_sensitive' => 'boolean',
        'created_at' => 'datetime',
    ];

    public function changer()
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
