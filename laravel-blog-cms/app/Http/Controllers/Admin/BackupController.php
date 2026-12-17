<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BackupVerification;
use App\Support\AuthorizesAdminPermissions;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class BackupController extends Controller
{
    use AuthorizesAdminPermissions;

    /**
     * Display the Database Backup & Recovery console.
     */
    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage backups'], 'You do not have permission to view database backups.')) {
            return $denied;
        }

        $backupDir = $this->backupDirectory();
        File::ensureDirectoryExists($backupDir);

        $dateFormat = config('app.cms_date_format', 'M d, Y');
        $timeFormat = config('app.cms_time_format', 'h:i A');
        $timezone = config('app.timezone', 'UTC');

        $verifications = Schema::hasTable('backup_verifications')
            ? BackupVerification::all()->keyBy('filename')
            : collect();

        $backups = collect(File::files($backupDir))
            ->filter(fn (\SplFileInfo $file) => in_array(strtolower($file->getExtension()), ['sqlite', 'sql'], true))
            ->map(function (\SplFileInfo $file) use ($dateFormat, $timeFormat, $timezone, $verifications) {
                $mtime = Carbon::createFromTimestamp($file->getMTime())->setTimezone($timezone);
                $ext = strtolower($file->getExtension());
                $ver = $verifications->get($file->getFilename());
                return [
                    'filename' => $file->getFilename(),
                    'format' => strtoupper($ext),
                    'extension' => $ext,
                    'size_bytes' => $file->getSize(),
                    'size_human' => $this->formatBytes($file->getSize()),
                    'created_at' => $mtime,
                    'created_formatted' => $mtime->format($dateFormat . ' • ' . $timeFormat),
                    'created_diff' => $mtime->diffForHumans(),
                    'is_safety' => str_starts_with($file->getFilename(), 'pre-restore-'),
                    'checksum' => $ver?->checksum_sha256,
                    'verified_status' => $ver?->status,
                    'verified_at' => $ver?->verified_at,
                    'offsite_synced_at' => $ver?->offsite_synced_at,
                    'offsite_disk' => $ver?->offsite_disk,
                ];
            })
            ->sortByDesc(fn (array $item) => $item['created_at']->timestamp)
            ->values();

        $dbPath = $this->sqliteDatabasePath();
        $dbSizeBytes = ($dbPath && is_file($dbPath)) ? (int) @filesize($dbPath) : 0;

        $tables = collect(Schema::getTableListing())->sort()->values();

        $recordStats = [
            'Posts' => Schema::hasTable('posts') ? DB::table('posts')->count() : 0,
            'Categories' => Schema::hasTable('categories') ? DB::table('categories')->count() : 0,
            'Users' => Schema::hasTable('users') ? DB::table('users')->count() : 0,
            'Comments' => Schema::hasTable('comments') ? DB::table('comments')->count() : 0,
            'Media' => Schema::hasTable('media') ? DB::table('media')->count() : 0,
            'Settings' => Schema::hasTable('settings') ? DB::table('settings')->count() : 0,
        ];

        $totalBackupBytes = (int) $backups->sum('size_bytes');

        return view('admin.backups.index', [
            'backups' => $backups,
            'dbPath' => $dbPath ? basename($dbPath) : 'database.sqlite',
            'dbSizeHuman' => $this->formatBytes($dbSizeBytes),
            'tablesCount' => $tables->count(),
            'recordStats' => $recordStats,
            'totalBackupSize' => $this->formatBytes($totalBackupBytes),
            'timezone' => $timezone,
            'serverDateTime' => now()->format($dateFormat . ' • ' . $timeFormat),
        ]);
    }

    /**
     * Create a new SQLite snapshot (.sqlite) or portable SQL dump (.sql).
     */
    public function store(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage backups'], 'You do not have permission to create database backups.')) {
            return $denied;
        }

        $validated = $request->validate([
            'format' => ['required', 'in:sqlite,sql'],
            'label' => ['nullable', 'string', 'max:40'],
        ]);

        $backupDir = $this->backupDirectory();
        File::ensureDirectoryExists($backupDir);

        $slugLabel = trim((string) ($validated['label'] ?? ''));
        $labelPart = $slugLabel !== '' ? Str::slug($slugLabel) . '-' : '';
        $timestamp = now()->format('Ymd-His');
        $format = $validated['format'];
        if ($format === 'sqlite' && DB::getDriverName() !== 'sqlite') {
            $format = 'sql';
        }
        $filename = "backup-{$labelPart}{$timestamp}.{$format}";
        $targetPath = $backupDir . DIRECTORY_SEPARATOR . $filename;

        if ($format === 'sqlite') {
            $this->createSqliteSnapshot($targetPath);
        } else {
            $this->createSqlDump($targetPath);
        }

        $checksum = @hash_file('sha256', $targetPath) ?: '';
        if ($checksum !== '') {
            @file_put_contents($targetPath . '.sha256', $checksum . '  ' . $filename . "\n");
            if (Schema::hasTable('backup_verifications')) {
                BackupVerification::updateOrCreate(
                    ['filename' => $filename],
                    [
                        'disk' => 'local',
                        'checksum_sha256' => $checksum,
                        'size_bytes' => (int) @filesize($targetPath),
                        'verified_at' => now(),
                        'status' => 'valid',
                    ]
                );
            }
        }

        activity('backups')
            ->causedBy($request->user())
            ->withProperties(['filename' => $filename, 'format' => strtoupper($format)])
            ->event('created')
            ->log("Created database backup \"{$filename}\"");

        return redirect()
            ->route('admin.backups.index')
            ->with('success', "Database backup \"{$filename}\" created successfully.");
    }

    /**
     * Download an existing backup file safely.
     */
    public function download(Request $request, string $filename)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage backups'], 'You do not have permission to download database backups.')) {
            return $denied;
        }

        $fullPath = $this->resolveBackupPath($filename);
        $safeName = basename($fullPath);

        if (is_readable($fullPath)) {
            return response()->download($fullPath, $safeName);
        }

        $contents = @file_get_contents($fullPath);
        if ($contents === false) {
            abort(500, 'Unable to read backup file.');
        }

        return response($contents, 200, [
            'Content-Type' => 'application/octet-stream',
            'Content-Disposition' => 'attachment; filename="' . $safeName . '"',
            'Content-Length' => (string) strlen($contents),
        ]);
    }

    /**
     * Restore the active SQLite database from a chosen backup file.
     */
    public function restore(Request $request, string $filename)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage backups'], 'You do not have permission to restore database backups.')) {
            return $denied;
        }

        $sourcePath = $this->resolveBackupPath($filename);
        $dbPath = $this->sqliteDatabasePath();
        if (!$dbPath) {
            return redirect()->route('admin.backups.index')->with('error', 'SQLite database path is not configured.');
        }

        $ext = strtolower(pathinfo($sourcePath, PATHINFO_EXTENSION));
        $backupDir = $this->backupDirectory();
        File::ensureDirectoryExists($backupDir);

        // Save an automatic pre-restore safety snapshot before overwriting live data
        $safetyFilename = 'pre-restore-' . now()->format('Ymd-His') . '.sqlite';
        $this->createSqliteSnapshot($backupDir . DIRECTORY_SEPARATOR . $safetyFilename);

        if ($ext === 'sqlite') {
            $header = @file_get_contents($sourcePath, false, null, 0, 16);
            if ($header !== "SQLite format 3\0") {
                return redirect()->route('admin.backups.index')->with('error', 'Selected file is not a valid SQLite 3 database snapshot.');
            }

            DB::purge('sqlite');
            DB::disconnect('sqlite');
            gc_collect_cycles();

            foreach ([$dbPath . '-wal', $dbPath . '-shm'] as $sidecar) {
                if (is_file($sidecar)) {
                    @unlink($sidecar);
                }
            }

            if (!@copy($sourcePath, $dbPath)) {
                DB::reconnect('sqlite');
                return redirect()->route('admin.backups.index')->with('error', 'Failed to write backup contents over active SQLite file.');
            }

            DB::reconnect('sqlite');
        } elseif ($ext === 'sql') {
            $sql = @file_get_contents($sourcePath);
            if ($sql === false || trim($sql) === '') {
                return redirect()->route('admin.backups.index')->with('error', 'SQL backup file is empty or unreadable.');
            }

            $pdo = DB::connection()->getPdo();
            $existingTables = collect(Schema::getTableListing())->all();

            if (DB::getDriverName() === 'sqlite') {
                $pdo->exec('PRAGMA foreign_keys = OFF;');
                foreach ($existingTables as $table) {
                    $escaped = str_replace('"', '""', $table);
                    $pdo->exec("DROP TABLE IF EXISTS \"{$escaped}\";");
                }
                $pdo->exec($sql);
                $pdo->exec('PRAGMA foreign_keys = ON;');
            } else {
                $pdo->exec('SET FOREIGN_KEY_CHECKS=0;');
                foreach ($existingTables as $table) {
                    $escaped = str_replace('`', '``', $table);
                    $pdo->exec("DROP TABLE IF EXISTS `{$escaped}`;");
                }
                $pdo->exec($sql);
                $pdo->exec('SET FOREIGN_KEY_CHECKS=1;');
            }
        } else {
            return redirect()->route('admin.backups.index')->with('error', 'Unsupported backup format.');
        }

        activity('backups')
            ->causedBy(auth()->user())
            ->withProperties(['filename' => $filename, 'safety_snapshot' => $safetyFilename])
            ->event('restored')
            ->log("Restored SQLite database from \"{$filename}\"");

        return redirect()
            ->route('admin.backups.index')
            ->with('success', "Database restored from \"{$filename}\". A safety snapshot (\"{$safetyFilename}\") was saved beforehand.");
    }

    /**
     * Delete a stored backup file.
     */
    public function destroy(Request $request, string $filename)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage backups'], 'You do not have permission to delete database backups.')) {
            return $denied;
        }

        $fullPath = $this->resolveBackupPath($filename);
        @unlink($fullPath);
        @unlink($fullPath . '.sha256');
        if (Schema::hasTable('backup_verifications')) {
            BackupVerification::where('filename', basename($fullPath))->delete();
        }

        activity('backups')
            ->causedBy(auth()->user())
            ->withProperties(['filename' => $filename])
            ->event('deleted')
            ->log("Deleted database backup \"{$filename}\"");

        return redirect()
            ->route('admin.backups.index')
            ->with('success', "Backup \"{$filename}\" deleted.");
    }

    /**
     * Verify SHA-256 checksum and SQLite PRAGMA integrity on a stored backup file.
     */
    public function verify(Request $request, string $filename)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage backups'], 'You do not have permission to verify database backups.')) {
            return $denied;
        }

        $fullPath = $this->resolveBackupPath($filename);
        $safeName = basename($fullPath);
        $actualSha = @hash_file('sha256', $fullPath) ?: '';
        $record = Schema::hasTable('backup_verifications')
            ? BackupVerification::where('filename', $safeName)->first()
            : null;

        $status = 'valid';
        $details = 'Checksum and archive structure verified.';

        if ($record && !empty($record->checksum_sha256) && !hash_equals($record->checksum_sha256, $actualSha)) {
            $status = 'corrupted';
            $details = 'SHA-256 checksum mismatch detected.';
        } elseif (strtolower(pathinfo($safeName, PATHINFO_EXTENSION)) === 'sqlite') {
            try {
                $pdo = new \PDO('sqlite:' . $fullPath);
                $check = (string) $pdo->query('PRAGMA integrity_check')->fetchColumn();
                if (strtolower($check) !== 'ok') {
                    $status = 'corrupted';
                    $details = 'SQLite PRAGMA integrity_check failed: ' . $check;
                }
            } catch (\Throwable $e) {
                $status = 'corrupted';
                $details = 'Unable to open SQLite snapshot for verification.';
            }
        }

        if (Schema::hasTable('backup_verifications')) {
            BackupVerification::updateOrCreate(
                ['filename' => $safeName],
                [
                    'disk' => 'local',
                    'checksum_sha256' => $record?->checksum_sha256 ?: $actualSha,
                    'size_bytes' => (int) @filesize($fullPath),
                    'verified_at' => now(),
                    'status' => $status,
                ]
            );
        }

        if ($request->expectsJson()) {
            return response()->json([
                'status' => $status,
                'checksum_sha256' => $actualSha,
                'message' => $details,
            ], $status === 'valid' ? 200 : 422);
        }

        return back()->with($status === 'valid' ? 'success' : 'error', "{$safeName}: {$details}");
    }

    /**
     * Copy backup and SHA-256 manifest to the configured off-site storage disk.
     */
    public function syncOffsite(Request $request, string $filename)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage backups'], 'You do not have permission to sync backups off-site.')) {
            return $denied;
        }

        $fullPath = $this->resolveBackupPath($filename);
        $safeName = basename($fullPath);
        $diskName = (string) env('BACKUP_OFFSITE_DISK', 'offsite_backups');
        if (!config("filesystems.disks.{$diskName}")) {
            $diskName = 'offsite_backups';
        }

        $bytes = @file_get_contents($fullPath);
        if ($bytes === false) {
            abort(500, 'Unable to read local backup file.');
        }

        $sha = @hash('sha256', $bytes);
        Storage::disk($diskName)->put($safeName, $bytes);
        Storage::disk($diskName)->put($safeName . '.sha256', $sha . '  ' . $safeName . "\n");

        if (Schema::hasTable('backup_verifications')) {
            BackupVerification::updateOrCreate(
                ['filename' => $safeName],
                [
                    'disk' => 'local',
                    'checksum_sha256' => $sha,
                    'size_bytes' => strlen($bytes),
                    'offsite_disk' => $diskName,
                    'offsite_synced_at' => now(),
                    'status' => 'valid',
                ]
            );
        }

        return back()->with('success', "Backup \"{$safeName}\" replicated to off-site disk ({$diskName}).");
    }

    public function createBackupSnapshotForAutomation(string $targetPath): string
    {
        try {
            $this->createSqliteSnapshot($targetPath);
            return $targetPath;
        } catch (\Throwable $e) {
            if (config('database.connections.sqlite.database') === ':memory:') {
                $sqlPath = preg_replace('/\.sqlite$/i', '.sql', $targetPath);
                $this->createSqlDump($sqlPath);
                return $sqlPath;
            }
            throw $e;
        }
    }

    /**
     * Create a consistent SQLite snapshot using VACUUM INTO with copy fallback.
     */
    protected function createSqliteSnapshot(string $targetPath): void
    {
        try {
            $pdo = DB::connection('sqlite')->getPdo();
            $normalizedTarget = str_replace('\\', '/', $targetPath);
            $pdo->exec('VACUUM INTO ' . $pdo->quote($normalizedTarget));
            if (is_file($targetPath) && filesize($targetPath) > 0) {
                return;
            }
        } catch (\Throwable $e) {
            // Fall through to checkpoint + file copy fallback
        }

        $dbPath = $this->sqliteDatabasePath();
        if (!$dbPath || !is_file($dbPath)) {
            throw new \RuntimeException('Active SQLite database file not found.');
        }

        try {
            DB::connection('sqlite')->getPdo()->exec('PRAGMA wal_checkpoint(TRUNCATE);');
        } catch (\Throwable $e) {
        }

        if (!@copy($dbPath, $targetPath)) {
            throw new \RuntimeException('Unable to copy SQLite database file to backup storage.');
        }
    }

    /**
     * Generate a portable SQLite schema + data dump file.
     */
    protected function createSqlDump(string $targetPath): void
    {
        $driver = DB::getDriverName();
        $pdo = DB::connection()->getPdo();
        $isSqlite = $driver === 'sqlite';

        $lines = [
            '-- Enterprise CMS Portable SQL Backup (' . strtoupper($driver) . ')',
            '-- Generated at: ' . now()->toIso8601String() . ' (' . config('app.timezone', 'UTC') . ')',
            $isSqlite ? 'PRAGMA foreign_keys = OFF;' : 'SET FOREIGN_KEY_CHECKS=0;',
            $isSqlite ? 'BEGIN TRANSACTION;' : 'START TRANSACTION;',
            '',
        ];

        $quoteIdent = fn (string $id) => $isSqlite
            ? '"' . str_replace('"', '""', $id) . '"'
            : '`' . str_replace('`', '``', $id) . '`';

        if ($isSqlite) {
            $tables = DB::select("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
        } else {
            $tables = collect(Schema::getTableListing())->sort()->map(function ($name) use ($pdo, $quoteIdent) {
                $row = $pdo->query('SHOW CREATE TABLE ' . $quoteIdent($name))->fetch(\PDO::FETCH_NUM);
                return (object) ['name' => $name, 'sql' => $row[1] ?? null];
            })->all();
        }

        foreach ($tables as $table) {
            if (!empty($table->sql)) {
                $lines[] = $table->sql . ';';
            }

            $qTable = $quoteIdent($table->name);
            $rows = $pdo->query("SELECT * FROM {$qTable}")->fetchAll(\PDO::FETCH_ASSOC);

            foreach ($rows as $row) {
                $columns = array_map($quoteIdent, array_keys($row));
                $values = array_map(function ($val) use ($pdo) {
                    if ($val === null) {
                        return 'NULL';
                    }
                    if (is_int($val) || is_float($val)) {
                        return (string) $val;
                    }
                    return $pdo->quote((string) $val);
                }, array_values($row));

                $lines[] = sprintf(
                    'INSERT INTO %s (%s) VALUES (%s);',
                    $qTable,
                    implode(', ', $columns),
                    implode(', ', $values)
                );
            }
            $lines[] = '';
        }

        if ($isSqlite) {
            $indexes = DB::select("SELECT sql FROM sqlite_master WHERE type IN ('index', 'trigger', 'view') AND sql IS NOT NULL AND name NOT LIKE 'sqlite_%'");
            foreach ($indexes as $idx) {
                $lines[] = $idx->sql . ';';
            }
        }

        $lines[] = 'COMMIT;';
        $lines[] = $isSqlite ? 'PRAGMA foreign_keys = ON;' : 'SET FOREIGN_KEY_CHECKS=1;';

        File::put($targetPath, implode("\n", $lines) . "\n");
    }

    protected function backupDirectory(): string
    {
        return storage_path('app' . DIRECTORY_SEPARATOR . 'backups');
    }

    protected function sqliteDatabasePath(): ?string
    {
        $path = config('database.connections.sqlite.database');
        return is_string($path) && $path !== '' ? $path : null;
    }

    protected function resolveBackupPath(string $filename): string
    {
        if (!preg_match('/^[A-Za-z0-9._-]+\.(sqlite|sql)$/i', $filename)) {
            abort(404);
        }

        $baseDir = realpath($this->backupDirectory());
        $fullPath = $baseDir ? realpath($baseDir . DIRECTORY_SEPARATOR . $filename) : false;

        if (!$baseDir || !$fullPath || !str_starts_with($fullPath, $baseDir . DIRECTORY_SEPARATOR) || !is_file($fullPath)) {
            abort(404);
        }

        return $fullPath;
    }

    protected function formatBytes(int $bytes): string
    {
        if ($bytes < 1024) {
            return $bytes . ' B';
        }
        if ($bytes < 1048576) {
            return round($bytes / 1024, 1) . ' KB';
        }
        return round($bytes / 1048576, 2) . ' MB';
    }
}
