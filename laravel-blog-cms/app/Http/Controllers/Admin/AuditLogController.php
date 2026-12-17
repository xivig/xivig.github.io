<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SecurityEvent;
use App\Models\User;
use App\Support\AuthorizesAdminPermissions;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Spatie\Activitylog\Models\Activity;

class AuditLogController extends Controller
{
    use AuthorizesAdminPermissions;

    /**
     * Display filterable audit log stream and summary KPIs.
     */
    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['view activity logs'], 'You do not have permission to view audit logs.')) {
            return $denied;
        }

        $filters = $this->extractFilters($request);
        $activities = $this->buildFilteredQuery($filters)
            ->with(['causer', 'subject'])
            ->latest()
            ->paginate(20)
            ->withQueryString();

        $totalLogs = Activity::count();
        $todayLogs = Activity::where('created_at', '>=', Carbon::today())->count();
        $uniqueActors = Activity::whereNotNull('causer_id')->distinct('causer_id')->count('causer_id');

        $logNames = Activity::whereNotNull('log_name')
            ->distinct()
            ->orderBy('log_name')
            ->pluck('log_name');

        $events = Activity::whereNotNull('event')
            ->distinct()
            ->orderBy('event')
            ->pluck('event');

        $actors = User::orderBy('name')->get(['id', 'name', 'email']);
        $securityEvents = Schema::hasTable('security_events')
            ? SecurityEvent::with('user')->latest()->limit(8)->get()
            : collect();
        $openSecurityAlertsCount = Schema::hasTable('security_events')
            ? SecurityEvent::whereNull('resolved_at')->whereIn('severity', ['warning', 'critical'])->count()
            : 0;

        return view('admin.audit-logs.index', compact(
            'activities',
            'filters',
            'totalLogs',
            'todayLogs',
            'uniqueActors',
            'logNames',
            'events',
            'actors',
            'securityEvents',
            'openSecurityAlertsCount'
        ));
    }

    /**
     * Mark a recorded security anomaly/event as resolved.
     */
    public function resolveSecurityEvent(Request $request, int $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['view activity logs'], 'You do not have permission to resolve security events.')) {
            return $denied;
        }

        if (Schema::hasTable('security_events')) {
            $event = SecurityEvent::findOrFail($id);
            $event->update(['resolved_at' => now()]);
        }

        return back()->with('success', 'Security alert marked as resolved.');
    }

    /**
     * Show detailed single audit log entry with old/new attribute diff.
     */
    public function show(Request $request, int $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['view activity logs'], 'You do not have permission to view audit log entries.')) {
            return $denied;
        }

        $activity = Activity::with(['causer', 'subject'])->findOrFail($id);

        $props = $activity->properties ? $activity->properties->toArray() : [];
        $newValues = is_array($props['attributes'] ?? null) ? $props['attributes'] : [];
        $oldValues = is_array($props['old'] ?? null) ? $props['old'] : [];
        $extraProps = collect($props)->except(['attributes', 'old'])->all();
        $diffKeys = collect(array_unique(array_merge(array_keys($oldValues), array_keys($newValues))))->values();

        return view('admin.audit-logs.show', compact(
            'activity',
            'oldValues',
            'newValues',
            'extraProps',
            'diffKeys'
        ));
    }

    /**
     * Export filtered audit logs to CSV.
     */
    public function export(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['view activity logs'], 'You do not have permission to export audit logs.')) {
            return $denied;
        }

        $filters = $this->extractFilters($request);
        $rows = $this->buildFilteredQuery($filters)
            ->with('causer')
            ->latest()
            ->limit(2000)
            ->get();

        $dateFormat = config('app.cms_date_format', 'M d, Y');
        $timeFormat = config('app.cms_time_format', 'h:i A');
        $timezone = config('app.timezone', 'UTC');
        $filename = 'audit-logs-' . now()->format('Ymd-His') . '.csv';

        return response()->streamDownload(function () use ($rows, $dateFormat, $timeFormat, $timezone) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['ID', 'Timestamp', 'Module', 'Event', 'Description', 'Actor', 'Actor Email', 'Subject Type', 'Subject ID', 'Properties JSON']);

            foreach ($rows as $row) {
                $ts = $row->created_at
                    ? $row->created_at->copy()->setTimezone($timezone)->format($dateFormat . ' ' . $timeFormat)
                    : '';
                fputcsv($out, [
                    $row->id,
                    $ts,
                    $row->log_name ?? 'default',
                    $row->event ?? 'logged',
                    $row->description,
                    $row->causer?->name ?? 'System',
                    $row->causer?->email ?? '',
                    $row->subject_type ? class_basename($row->subject_type) : '',
                    $row->subject_id ?? '',
                    json_encode($row->properties?->toArray() ?? []),
                ]);
            }
            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * Prune audit logs older than a selected retention window.
     */
    public function clear(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['view activity logs'], 'You do not have permission to prune audit logs.')) {
            return $denied;
        }

        $validated = $request->validate([
            'retention' => ['required', 'in:30,90,all'],
        ]);

        $retention = $validated['retention'];
        if ($retention === 'all') {
            $deleted = Activity::query()->delete();
        } else {
            $cutoff = now()->subDays((int) $retention);
            $deleted = Activity::where('created_at', '<', $cutoff)->delete();
        }

        activity('system')
            ->causedBy($request->user())
            ->withProperties(['retention' => $retention, 'deleted_count' => $deleted])
            ->event('pruned')
            ->log("Pruned {$deleted} audit log " . ($deleted === 1 ? 'entry' : 'entries') . " (retention: {$retention})");

        return redirect()
            ->route('admin.audit_logs.index')
            ->with('success', "Removed {$deleted} audit log " . ($deleted === 1 ? 'entry' : 'entries') . '.');
    }

    protected function extractFilters(Request $request): array
    {
        return [
            'search' => trim((string) $request->query('search', '')),
            'log_name' => trim((string) $request->query('log_name', '')),
            'event' => trim((string) $request->query('event', '')),
            'causer_id' => $request->filled('causer_id') ? (int) $request->query('causer_id') : null,
            'date_from' => trim((string) $request->query('date_from', '')),
            'date_to' => trim((string) $request->query('date_to', '')),
        ];
    }

    protected function buildFilteredQuery(array $filters): Builder
    {
        $query = Activity::query();

        if ($filters['search'] !== '') {
            $search = $filters['search'];
            $query->where(function (Builder $q) use ($search) {
                $q->where('description', 'like', "%{$search}%")
                    ->orWhere('log_name', 'like', "%{$search}%")
                    ->orWhere('event', 'like', "%{$search}%")
                    ->orWhere('subject_type', 'like', "%{$search}%");
            });
        }

        if ($filters['log_name'] !== '') {
            $query->where('log_name', $filters['log_name']);
        }

        if ($filters['event'] !== '') {
            $query->where('event', $filters['event']);
        }

        if (!empty($filters['causer_id'])) {
            $query->where('causer_id', $filters['causer_id']);
        }

        if ($filters['date_from'] !== '') {
            $query->whereDate('created_at', '>=', $filters['date_from']);
        }

        if ($filters['date_to'] !== '') {
            $query->whereDate('created_at', '<=', $filters['date_to']);
        }

        return $query;
    }
}
