<?php

namespace App\Support;

use App\Models\Webhook;
use App\Models\WebhookDelivery;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;

class WebhookDispatcher
{
    public static function dispatch(string $eventName, array $data): int
    {
        if (!Schema::hasTable('webhooks') || !Schema::hasTable('webhook_deliveries')) {
            return 0;
        }

        $hooks = Webhook::where('is_active', true)->get()->filter(function (Webhook $hook) use ($eventName) {
            $events = is_array($hook->events) ? $hook->events : [];
            return in_array('*', $events, true) || in_array($eventName, $events, true);
        });

        $count = 0;
        foreach ($hooks as $hook) {
            $payload = [
                'event' => $eventName,
                'timestamp' => now()->toIso8601String(),
                'data' => $data,
            ];

            $delivery = WebhookDelivery::create([
                'webhook_id' => $hook->id,
                'event_name' => $eventName,
                'payload' => $payload,
                'attempt' => 1,
                'status' => 'pending',
            ]);

            self::deliver($hook, $delivery);
            $count++;
        }

        return $count;
    }

    public static function deliver(Webhook $hook, WebhookDelivery $delivery): WebhookDelivery
    {
        $json = json_encode($delivery->payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?: '{}';
        $signature = hash_hmac('sha256', $json, (string) $hook->secret);

        if (!HtmlSanitizer::isSafeUrl($hook->url, true, false)) {
            $delivery->update([
                'response_status' => 422,
                'response_body' => 'Blocked unsafe webhook target URL.',
                'status' => 'failed',
                'next_retry_at' => null,
            ]);
            return $delivery;
        }

        try {
            $response = Http::timeout(5)
                ->withHeaders([
                    'Content-Type' => 'application/json',
                    'User-Agent' => 'XIVIG-Webhooks/1.0',
                    'X-XIVIG-Event' => $delivery->event_name,
                    'X-XIVIG-Signature' => 'sha256=' . $signature,
                ])
                ->withBody($json, 'application/json')
                ->post($hook->url);

            $ok = $response->successful();
            $delivery->update([
                'response_status' => $response->status(),
                'response_body' => mb_substr((string) $response->body(), 0, 1000),
                'status' => $ok ? 'delivered' : 'failed',
                'delivered_at' => $ok ? now() : null,
                'next_retry_at' => $ok ? null : now()->addMinutes(5 * max(1, (int) $delivery->attempt)),
            ]);
        } catch (\Throwable $e) {
            $delivery->update([
                'response_status' => 0,
                'response_body' => mb_substr($e->getMessage(), 0, 1000),
                'status' => 'failed',
                'next_retry_at' => now()->addMinutes(5 * max(1, (int) $delivery->attempt)),
            ]);
        }

        return $delivery;
    }

    public static function retry(WebhookDelivery $delivery): WebhookDelivery
    {
        $delivery->increment('attempt');
        return self::deliver($delivery->webhook, $delivery->fresh());
    }
}
