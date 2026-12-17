<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NotificationPreference extends Model
{
    protected $fillable = [
        'user_id',
        'toasts',
        'security',
        'deployments',
        'billing',
        'quiet_hours',
        'retention_days',
    ];

    protected $casts = [
        'toasts' => 'boolean',
        'security' => 'boolean',
        'deployments' => 'boolean',
        'billing' => 'boolean',
        'retention_days' => 'integer',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
