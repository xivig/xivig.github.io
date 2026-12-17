<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class HealthController extends Controller
{
    public function __invoke()
    {
        $checks = [];
        $healthy = true;

        // 1. Database connectivity
        $dbStart = microtime(true);
        try {
            DB::select('SELECT 1');
            $checks['database'] = [
                'ok' => true,
                'driver' => DB::getDriverName(),
                'latency_ms' => round((microtime(true) - $dbStart) * 1000, 2),
            ];
        } catch (\Throwable $e) {
            $healthy = false;
            $checks['database'] = [
                'ok' => false,
                'error' => 'Database connection failed',
            ];
        }

        // 2. Cache read/write
        try {
            $token = (string) microtime(true);
            Cache::put('health:probe', $token, 15);
            $ok = Cache::get('health:probe') === $token;
            if (!$ok) {
                $healthy = false;
            }
            $checks['cache'] = [
                'ok' => $ok,
                'driver' => config('cache.default'),
            ];
        } catch (\Throwable $e) {
            $healthy = false;
            $checks['cache'] = [
                'ok' => false,
                'driver' => config('cache.default'),
            ];
        }

        // 3. Storage writability
        $storageWritable = is_writable(storage_path());
        if (!$storageWritable) {
            $healthy = false;
        }
        $checks['storage'] = [
            'ok' => $storageWritable,
            'disk' => config('filesystems.default'),
        ];

        // 4. Queue & Scheduler status
        $pendingJobs = Schema::hasTable('jobs') ? (int) DB::table('jobs')->count() : 0;
        $failedJobs = Schema::hasTable('failed_jobs') ? (int) DB::table('failed_jobs')->count() : 0;
        $heartbeat = Cache::get('scheduler:heartbeat')
            ?: (Schema::hasTable('settings') ? Setting::getValue('scheduler_last_run_at') : null);

        $checks['queue'] = [
            'driver' => config('queue.default'),
            'pending_jobs' => $pendingJobs,
            'failed_jobs' => $failedJobs,
        ];

        $checks['scheduler'] = [
            'last_heartbeat' => $heartbeat,
        ];

        return response()->json([
            'status' => $healthy ? 'ok' : 'degraded',
            'environment' => app()->environment(),
            'timestamp' => now()->toIso8601String(),
            'checks' => $checks,
        ], $healthy ? 200 : 503);
    }
}
