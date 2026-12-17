<?php

namespace App\Support;

use App\Models\SecurityEvent;
use App\Models\User;
use App\Models\WorkspaceNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class SecurityMonitor
{
    public static function record(
        ?int $userId,
        string $eventType,
        string $severity,
        string $summary,
        ?Request $request = null,
        array $metadata = [],
        bool $notifyAdmins = false
    ): ?SecurityEvent {
        if (!Schema::hasTable('security_events')) {
            return null;
        }

        $event = SecurityEvent::create([
            'user_id' => $userId,
            'event_type' => $eventType,
            'severity' => $severity,
            'ip_address' => $request?->ip(),
            'user_agent' => $request ? Str::limit((string) $request->userAgent(), 500, '') : null,
            'summary' => Str::limit($summary, 250, ''),
            'metadata' => $metadata,
        ]);

        if (($notifyAdmins || $severity === 'critical') && Schema::hasTable('workspace_notifications')) {
            $adminIds = User::role(['Super Admin', 'Admin'])->pluck('id')->all();
            if ($userId && !in_array($userId, $adminIds, true)) {
                $adminIds[] = $userId;
            }
            foreach (array_unique($adminIds) as $recipientId) {
                WorkspaceNotification::create([
                    'user_id' => $recipientId,
                    'title' => 'Security Alert: ' . Str::headline($eventType),
                    'message' => $summary,
                    'type' => $severity === 'critical' ? 'danger' : 'warning',
                    'icon' => 'bi-shield-exclamation',
                    'url' => route('admin.audit_logs.index'),
                ]);
            }
        }

        return $event;
    }

    public static function inspectLogin(User $user, Request $request): void
    {
        if (!Schema::hasTable('security_events')) {
            return;
        }

        $ip = (string) $request->ip();
        $ua = (string) $request->userAgent();

        $priorSuccesses = SecurityEvent::where('user_id', $user->id)
            ->whereIn('event_type', ['login_success', 'new_ip_login'])
            ->get(['ip_address', 'user_agent']);

        $knownIp = $priorSuccesses->contains(fn ($e) => $e->ip_address === $ip);
        $knownUa = $priorSuccesses->contains(fn ($e) => $e->user_agent === Str::limit($ua, 500, ''));

        if ($priorSuccesses->isNotEmpty() && !$knownIp) {
            self::record(
                $user->id,
                'new_ip_login',
                'warning',
                "Sign-in for {$user->email} detected from unrecognized IP {$ip}.",
                $request,
                ['known_ip' => false, 'known_device' => $knownUa],
                true
            );
            return;
        }

        self::record(
            $user->id,
            'login_success',
            'info',
            "Successful sign-in for {$user->email}.",
            $request,
            ['known_ip' => true, 'known_device' => $knownUa]
        );
    }

    public static function recordFailedLogin(string $email, Request $request): void
    {
        $key = 'login_failures:' . sha1(strtolower($email) . '|' . (string) $request->ip());
        $attempts = Cache::increment($key);
        Cache::put($key, $attempts, now()->addMinutes(15));

        if ($attempts >= 5) {
            $user = User::where('email', $email)->first();
            self::record(
                $user?->id,
                'failed_login_spike',
                'critical',
                "Repeated failed login attempts ({$attempts}) for {$email} from IP {$request->ip()}.",
                $request,
                ['email' => $email, 'attempts' => $attempts],
                true
            );
        }
    }
}
