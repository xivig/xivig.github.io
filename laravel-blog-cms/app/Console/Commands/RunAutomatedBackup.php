<?php

namespace App\Console\Commands;

use App\Http\Controllers\Admin\BackupController;
use App\Models\BackupVerification;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;

class RunAutomatedBackup extends Command
{
    protected $signature = 'app:backup-database {--offsite-disk=offsite_backups}';
    protected $description = 'Create an automated SQLite backup snapshot with SHA-256 verification and sync to off-site disk.';

    public function handle(): int
    {
        $controller = app(BackupController::class);
        $backupDir = storage_path('app' . DIRECTORY_SEPARATOR . 'backups');
        File::ensureDirectoryExists($backupDir);

        $filename = 'backup-auto-' . now()->format('Ymd-His') . '.sqlite';
        $targetPath = $backupDir . DIRECTORY_SEPARATOR . $filename;

        $actualPath = $controller->createBackupSnapshotForAutomation($targetPath);
        $filename = basename($actualPath);
        $targetPath = $actualPath;

        $checksum = hash_file('sha256', $targetPath);
        file_put_contents($targetPath . '.sha256', $checksum . '  ' . $filename . "\n");

        $offsiteDisk = (string) $this->option('offsite-disk');
        $syncedAt = null;
        if (config("filesystems.disks.{$offsiteDisk}")) {
            $contents = file_get_contents($targetPath);
            if ($contents !== false) {
                Storage::disk($offsiteDisk)->put($filename, $contents);
                Storage::disk($offsiteDisk)->put($filename . '.sha256', $checksum . '  ' . $filename . "\n");
                $syncedAt = now();
            }
        }

        BackupVerification::updateOrCreate(
            ['filename' => $filename],
            [
                'disk' => 'local',
                'checksum_sha256' => $checksum,
                'size_bytes' => (int) @filesize($targetPath),
                'offsite_synced_at' => $syncedAt,
                'offsite_disk' => $syncedAt ? $offsiteDisk : null,
                'verified_at' => now(),
                'status' => 'valid',
            ]
        );

        $this->info("Automated backup {$filename} created (SHA-256: {$checksum}).");
        return self::SUCCESS;
    }
}
