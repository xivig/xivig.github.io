<?php

namespace Modules\Comment\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class CommentSpamDetector
{
    /**
     * Evaluate a comment payload and return a 0-100 spam likelihood score and reasons.
     *
     * @return array{score: int, reasons: array<int, string>, is_spam: bool}
     */
    public function analyze(string $content, ?string $ipAddress = null, ?int $userId = null): array
    {
        $score = 0;
        $reasons = [];
        $lower = strtolower($content);

        // 1. Link density check
        preg_match_all('#https?://|www\.#i', $content, $urlMatches);
        $urlCount = count($urlMatches[0] ?? []);
        if ($urlCount >= 3) {
            $score += 50;
            $reasons[] = "High link density ({$urlCount} URLs)";
        } elseif ($urlCount >= 1) {
            $score += 20;
            $reasons[] = 'Contains external URL';
        }

        // 2. Common spam phrases
        $spamKeywords = [
            'buy followers', 'free money', 'crypto giveaway', 'work from home',
            'casino bonus', 'poker online', 'viagra', 'cialis', 'seo backlinks',
            'whatsapp me', 'telegram @', 'earn $', 'guaranteed profit', 'click here',
        ];
        foreach ($spamKeywords as $kw) {
            if (str_contains($lower, $kw)) {
                $score += 35;
                $reasons[] = "Matched spam phrase: {$kw}";
            }
        }

        // 3. Excessive uppercase or repeated characters
        $alpha = preg_replace('/[^a-zA-Z]/', '', $content);
        if (strlen($alpha) >= 16) {
            $upper = preg_replace('/[^A-Z]/', '', $alpha);
            if ((strlen($upper) / strlen($alpha)) > 0.7) {
                $score += 20;
                $reasons[] = 'Excessive uppercase text';
            }
        }

        if (preg_match('/(.)\1{6,}/', $content)) {
            $score += 20;
            $reasons[] = 'Repeated character flooding';
        }

        // 4. Duplicate recent comment body from same user or IP
        if (Schema::hasTable('comments') && ($ipAddress || $userId)) {
            $recentDup = DB::table('comments')
                ->whereNull('deleted_at')
                ->where('created_at', '>=', now()->subMinutes(10))
                ->where('content', $content)
                ->where(function ($q) use ($ipAddress, $userId) {
                    if ($userId) {
                        $q->where('user_id', $userId);
                    }
                    if ($ipAddress) {
                        $q->orWhere('ip_address', $ipAddress);
                    }
                })
                ->exists();

            if ($recentDup) {
                $score += 45;
                $reasons[] = 'Duplicate comment posted within 10 minutes';
            }
        }

        $finalScore = min(100, $score);

        return [
            'score' => $finalScore,
            'reasons' => array_values(array_unique($reasons)),
            'is_spam' => $finalScore >= 60,
        ];
    }
}
