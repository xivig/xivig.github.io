<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class PruneRetentionData extends Command
{
    protected $signature = 'app:cleanup-retention {--days-logs=180} {--days-deliveries=30} {--days-security=90} {--days-trash=90}';
    protected $description = 'Apply automated data retention and storage cleanup policies across logs, webhook deliveries, security alerts, and trash.';

    public function handle(): int
    {
        $now = now();
        $deletedCounts = [];

        if (Schema::hasTable('webhook_deliveries')) {
            $cutoff = $now->copy()->subDays((int) $this->option('days-deliveries'));
            $deletedCounts['webhook_deliveries'] = DB::table('webhook_deliveries')
                ->where('created_at', '<', $cutoff)
                ->delete();
        }

        if (Schema::hasTable('security_events')) {
            $cutoff = $now->copy()->subDays((int) $this->option('days-security'));
            $deletedCounts['security_events'] = DB::table('security_events')
                ->whereNotNull('resolved_at')
                ->where('resolved_at', '<', $cutoff)
                ->delete();
        }

        if (Schema::hasTable('activity_log')) {
            $cutoff = $now->copy()->subDays((int) $this->option('days-logs'));
            $deletedCounts['activity_log'] = DB::table('activity_log')
                ->where('created_at', '<', $cutoff)
                ->delete();
        }

        if (Schema::hasTable('personal_access_tokens')) {
            $deletedCounts['expired_tokens'] = DB::table('personal_access_tokens')
                ->whereNotNull('expires_at')
                ->where('expires_at', '<', $now)
                ->delete();
        }

        $trashCutoff = $now->copy()->subDays((int) $this->option('days-trash'));
        foreach (['posts', 'pages', 'comments'] as $tbl) {
            if (Schema::hasTable($tbl) && Schema::hasColumn($tbl, 'deleted_at')) {
                $deletedCounts["trashed_{$tbl}"] = DB::table($tbl)
                    ->whereNotNull('deleted_at')
                    ->where('deleted_at', '<', $trashCutoff)
                    ->delete();
            }
        }

        $total = array_sum($deletedCounts);
        $this->info("Retention cleanup complete ({$total} stale rows removed).");

        return self::SUCCESS;
    }
}
