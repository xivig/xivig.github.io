<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Webhook extends Model
{
    protected $fillable = ['workspace_id', 'name', 'url', 'secret', 'events', 'is_active'];

    protected $casts = [
        'events' => 'array',
        'is_active' => 'boolean',
    ];

    protected $hidden = ['secret'];

    public function deliveries()
    {
        return $this->hasMany(WebhookDelivery::class, 'webhook_id')->latest();
    }
}
