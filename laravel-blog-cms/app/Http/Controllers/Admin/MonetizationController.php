<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SponsoredCampaign;
use App\Support\AdPlacementManager;
use App\Support\HtmlSanitizer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;

class MonetizationController extends Controller
{
    /**
     * Display Sponsored Content campaigns and performance KPIs.
     */
    public function index(Request $request)
    {
        if (!$this->canManageMonetization($request)) {
            abort(403, 'You do not have permission to view sponsored campaigns.');
        }

        $view = $request->query('view') === 'trash' ? 'trash' : 'active';
        $search = trim((string) $request->query('search', ''));
        $adType = trim((string) $request->query('ad_type', ''));
        $statusFilter = trim((string) $request->query('status', ''));

        $query = $view === 'trash' ? SponsoredCampaign::onlyTrashed() : SponsoredCampaign::query();

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('placement_target', 'like', "%{$search}%");
            });
        }

        if (array_key_exists($adType, SponsoredCampaign::AD_TYPES)) {
            $query->where('ad_type', $adType);
        }

        if ($view !== 'trash') {
            if ($statusFilter === 'active') {
                $query->live();
            } elseif ($statusFilter === 'paused') {
                $query->where('is_active', false);
            }
        }

        $campaigns = $query->latest()->paginate(15)->withQueryString();

        $activeCount = SponsoredCampaign::live()->count();
        $allActiveCount = SponsoredCampaign::count();
        $trashCount = SponsoredCampaign::onlyTrashed()->count();
        $totalImpressions = (int) SponsoredCampaign::sum('impressions');
        $totalClicks = (int) SponsoredCampaign::sum('clicks');
        $avgCtr = $totalImpressions > 0 ? round(($totalClicks / $totalImpressions) * 100, 2) : 0.0;

        return view('admin.monetization.index', [
            'campaigns' => $campaigns,
            'adTypes' => SponsoredCampaign::AD_TYPES,
            'view' => $view,
            'search' => $search,
            'adType' => $adType,
            'statusFilter' => $statusFilter,
            'activeCount' => $activeCount,
            'allActiveCount' => $allActiveCount,
            'trashCount' => $trashCount,
            'totalImpressions' => $totalImpressions,
            'totalClicks' => $totalClicks,
            'avgCtr' => $avgCtr,
            'placementReport' => AdPlacementManager::placementReport(),
            'placementSlots' => AdPlacementManager::PLACEMENT_SLOTS,
        ]);
    }

    /**
     * Export or inspect campaign performance report broken down by placement slot & campaign.
     */
    public function report(Request $request)
    {
        if (!$this->canManageMonetization($request)) {
            abort(403, 'You do not have permission to view campaign reports.');
        }

        $campaigns = SponsoredCampaign::whereNull('deleted_at')->latest()->get();
        $placements = AdPlacementManager::placementReport();

        if ($request->query('export') === 'csv') {
            $filename = 'monetization-report-' . now()->format('Y-m-d-His') . '.csv';
            return response()->streamDownload(function () use ($campaigns) {
                $out = fopen('php://output', 'w');
                fputcsv($out, ['ID', 'Title', 'Ad Type', 'Placement Target', 'Status', 'Impressions', 'Clicks', 'CTR %', 'Starts At', 'Ends At']);
                foreach ($campaigns as $c) {
                    $ctr = $c->impressions > 0 ? round(($c->clicks / $c->impressions) * 100, 2) : 0.0;
                    fputcsv($out, [
                        $c->id,
                        $c->title,
                        $c->ad_type,
                        $c->placement_target ?? 'all',
                        $c->is_active ? 'Active' : 'Paused',
                        (int) $c->impressions,
                        (int) $c->clicks,
                        $ctr,
                        optional($c->starts_at)->toDateTimeString() ?? '',
                        optional($c->ends_at)->toDateTimeString() ?? '',
                    ]);
                }
                fclose($out);
            }, $filename, [
                'Content-Type' => 'text/csv; charset=UTF-8',
            ]);
        }

        return response()->json([
            'status' => 'ok',
            'placements' => $placements,
            'campaigns_count' => $campaigns->count(),
            'total_impressions' => (int) $campaigns->sum('impressions'),
            'total_clicks' => (int) $campaigns->sum('clicks'),
        ]);
    }

    /**
     * Show the create sponsored campaign form.
     */
    public function create(Request $request)
    {
        if (!$this->canManageMonetization($request)) {
            abort(403, 'You do not have permission to create sponsored campaigns.');
        }

        return view('admin.monetization.create', [
            'adTypes' => SponsoredCampaign::AD_TYPES,
        ]);
    }

    /**
     * Store a new sponsored campaign.
     */
    public function store(Request $request)
    {
        if (!$this->canManageMonetization($request)) {
            abort(403, 'You do not have permission to manage sponsored campaigns.');
        }

        $validated = $this->validateCampaign($request);

        $campaign = SponsoredCampaign::create([
            'title' => $validated['title'],
            'ad_type' => $validated['ad_type'],
            'placement_target' => $validated['placement_target'] ?? null,
            'target_url' => $validated['target_url'] ?? null,
            'image_url' => $validated['image_url'] ?? null,
            'custom_content' => $validated['custom_content'] ?? null,
            'starts_at' => $validated['starts_at'] ?? null,
            'ends_at' => $validated['ends_at'] ?? null,
            'is_active' => $request->boolean('is_active'),
            'created_by' => $request->user()?->id,
        ]);

        return redirect()
            ->route('admin.monetization.index')
            ->with('success', "Campaign \"{$campaign->title}\" created successfully.");
    }

    /**
     * Show the edit sponsored campaign form.
     */
    public function edit(Request $request, SponsoredCampaign $campaign)
    {
        if (!$this->canManageMonetization($request)) {
            abort(403, 'You do not have permission to edit sponsored campaigns.');
        }

        return view('admin.monetization.edit', [
            'campaign' => $campaign,
            'adTypes' => SponsoredCampaign::AD_TYPES,
        ]);
    }

    /**
     * Update an existing sponsored campaign.
     */
    public function update(Request $request, SponsoredCampaign $campaign)
    {
        if (!$this->canManageMonetization($request)) {
            abort(403, 'You do not have permission to manage sponsored campaigns.');
        }

        $validated = $this->validateCampaign($request);

        $campaign->update([
            'title' => $validated['title'],
            'ad_type' => $validated['ad_type'],
            'placement_target' => $validated['placement_target'] ?? null,
            'target_url' => $validated['target_url'] ?? null,
            'image_url' => $validated['image_url'] ?? null,
            'custom_content' => $validated['custom_content'] ?? null,
            'starts_at' => $validated['starts_at'] ?? null,
            'ends_at' => $validated['ends_at'] ?? null,
            'is_active' => $request->boolean('is_active'),
        ]);

        return redirect()
            ->route('admin.monetization.index')
            ->with('success', "Campaign \"{$campaign->title}\" updated successfully.");
    }

    /**
     * Toggle active/paused status for a campaign.
     */
    public function toggleStatus(Request $request, SponsoredCampaign $campaign)
    {
        if (!$this->canManageMonetization($request)) {
            return $request->expectsJson()
                ? response()->json(['message' => 'Unauthorized.'], 403)
                : abort(403);
        }

        $campaign->is_active = !$campaign->is_active;
        $campaign->save();

        $msg = $campaign->is_active
            ? "Campaign \"{$campaign->title}\" activated."
            : "Campaign \"{$campaign->title}\" paused.";

        if ($request->expectsJson()) {
            return response()->json([
                'status' => 'ok',
                'is_active' => $campaign->is_active,
                'status_label' => $campaign->status_label,
                'message' => $msg,
            ]);
        }

        return back()->with('success', $msg);
    }

    /**
     * Delete a sponsored campaign.
     */
    public function destroy(Request $request, SponsoredCampaign $campaign)
    {
        if (!$this->canManageMonetization($request)) {
            abort(403, 'You do not have permission to delete sponsored campaigns.');
        }

        $title = $campaign->title;
        $campaign->delete();

        return redirect()
            ->route('admin.monetization.index')
            ->with('success', "Campaign \"{$title}\" moved to Trash.");
    }

    /**
     * Restore a soft-deleted sponsored campaign from Trash.
     */
    public function restore(Request $request, int $id)
    {
        if (!$this->canManageMonetization($request)) {
            abort(403, 'You do not have permission to restore sponsored campaigns.');
        }

        $campaign = SponsoredCampaign::onlyTrashed()->findOrFail($id);
        $campaign->restore();

        return redirect()
            ->route('admin.monetization.index', ['view' => 'trash'])
            ->with('success', "Campaign \"{$campaign->title}\" restored.");
    }

    /**
     * Permanently delete a trashed sponsored campaign.
     */
    public function forceDelete(Request $request, int $id)
    {
        if (!$this->canManageMonetization($request)) {
            abort(403, 'You do not have permission to permanently delete sponsored campaigns.');
        }

        $campaign = SponsoredCampaign::onlyTrashed()->findOrFail($id);
        $title = $campaign->title;
        $campaign->forceDelete();

        return redirect()
            ->route('admin.monetization.index', ['view' => 'trash'])
            ->with('success', "Campaign \"{$title}\" permanently deleted.");
    }

    /**
     * Public click tracker that increments campaign clicks and redirects to target URL.
     */
    public function trackClick(SponsoredCampaign $campaign)
    {
        if (Schema::hasTable('sponsored_campaigns')) {
            $campaign->increment('clicks');
        }

        $destination = trim((string) ($campaign->target_url ?? ''));
        if ($destination !== '' && HtmlSanitizer::isSafeUrl($destination, true, false)) {
            return redirect()->away($destination);
        }

        return redirect('/');
    }

    /**
     * Public impression tracker for rendered ad slots.
     */
    public function trackImpression(SponsoredCampaign $campaign)
    {
        if (Schema::hasTable('sponsored_campaigns') && $campaign->is_active) {
            $campaign->increment('impressions');
        }

        return response()->json([
            'status' => 'ok',
            'impressions' => (int) $campaign->impressions,
        ]);
    }

    protected function validateCampaign(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'ad_type' => ['required', 'string', Rule::in(array_keys(SponsoredCampaign::AD_TYPES))],
            'placement_target' => ['nullable', 'string', 'max:255'],
            'target_url' => ['nullable', 'url', 'max:500'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['nullable', 'boolean'],
            'custom_content' => ['nullable', 'string', 'max:10000'],
        ]);
    }

    protected function canManageMonetization(Request $request): bool
    {
        $user = $request->user();

        return $user !== null
            && ($user->hasRole('Super Admin') || $user->hasRole('Admin') || $user->hasRole('Editor') || $user->can('manage settings'));
    }
}
