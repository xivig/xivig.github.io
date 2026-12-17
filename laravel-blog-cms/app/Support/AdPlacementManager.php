<?php

namespace App\Support;

use App\Models\SponsoredCampaign;
use Illuminate\Support\Facades\Schema;

class AdPlacementManager
{
    public const PLACEMENT_SLOTS = [
        'header_banner' => 'Global Header Banner',
        'article_inline' => 'In-Article Inline Slot',
        'sidebar_card' => 'Blog Sidebar Sponsor Card',
        'footer_banner' => 'Pre-Footer Promotion Slot',
    ];

    /**
     * Resolve the highest-priority active campaign for a given placement slot.
     */
    public static function resolve(string $placement): ?SponsoredCampaign
    {
        if (!Schema::hasTable('sponsored_campaigns')) {
            return null;
        }

        return SponsoredCampaign::live()
            ->where(function ($q) use ($placement) {
                $q->where('placement_target', $placement)
                    ->orWhere('placement_target', 'all');
            })
            ->latest()
            ->first();
    }

    /**
     * Summarize campaign reporting metrics grouped by placement slot.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function placementReport(): array
    {
        if (!Schema::hasTable('sponsored_campaigns')) {
            return [];
        }

        $rows = SponsoredCampaign::whereNull('deleted_at')
            ->selectRaw("COALESCE(NULLIF(placement_target, ''), 'unassigned') as slot, COUNT(*) as campaigns_count, SUM(impressions) as impressions_sum, SUM(clicks) as clicks_sum")
            ->groupBy('slot')
            ->orderByDesc('impressions_sum')
            ->get();

        return $rows->map(function ($row) {
            $impressions = (int) $row->impressions_sum;
            $clicks = (int) $row->clicks_sum;
            return [
                'slot' => $row->slot,
                'label' => self::PLACEMENT_SLOTS[$row->slot] ?? ucfirst(str_replace('_', ' ', (string) $row->slot)),
                'campaigns_count' => (int) $row->campaigns_count,
                'impressions' => $impressions,
                'clicks' => $clicks,
                'ctr' => $impressions > 0 ? round(($clicks / $impressions) * 100, 2) : 0.0,
            ];
        })->all();
    }
}
