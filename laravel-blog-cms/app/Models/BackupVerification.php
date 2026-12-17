<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BackupVerification extends Model
{
    protected $fillable = [
        'filename',
        'disk',
        'checksum_sha256',
        'size_bytes',
        'offsite_synced_at',
        'offsite_disk',
        'verified_at',
        'status',
    ];

    protected $casts = [
        'offsite_synced_at' => 'datetime',
        'verified_at' => 'datetime',
    ];
}
