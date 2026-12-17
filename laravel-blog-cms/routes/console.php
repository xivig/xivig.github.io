<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::call(function () {
    Cache::put('scheduler:heartbeat', now()->toIso8601String(), now()->addMinutes(10));
})->everyMinute()->name('scheduler-heartbeat');

Schedule::command('posts:publish-scheduled')
    ->everyMinute()
    ->withoutOverlapping();

Schedule::command('app:backup-database')
    ->dailyAt('02:30')
    ->withoutOverlapping();

Schedule::command('app:cleanup-retention')
    ->dailyAt('03:15')
    ->withoutOverlapping();
