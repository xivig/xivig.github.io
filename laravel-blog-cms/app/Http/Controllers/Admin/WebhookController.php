<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Webhook;
use App\Models\WebhookDelivery;
use App\Support\AuthorizesAdminPermissions;
use App\Support\WebhookDispatcher;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class WebhookController extends Controller
{
    use AuthorizesAdminPermissions;

    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage settings'], 'You do not have permission to manage outbound webhooks.')) {
            return $denied;
        }

        $webhooks = Webhook::with(['deliveries' => fn ($q) => $q->limit(5)])->latest()->get();
        $recentDeliveries = WebhookDelivery::with('webhook')->latest()->limit(20)->get();

        return view('admin.webhooks.index', compact('webhooks', 'recentDeliveries'));
    }

    public function store(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage settings'], 'You do not have permission to create webhooks.')) {
            return $denied;
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'url' => ['required', 'url', 'max:500'],
            'events' => ['nullable', 'array'],
            'events.*' => ['string', 'max:80'],
        ]);

        Webhook::create([
            'name' => trim($validated['name']),
            'url' => trim($validated['url']),
            'secret' => Str::random(40),
            'events' => !empty($validated['events']) ? array_values($validated['events']) : ['*'],
            'is_active' => true,
        ]);

        return back()->with('success', 'Outbound webhook endpoint created.');
    }

    public function ping(Request $request, int $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage settings'], 'You do not have permission to test webhooks.')) {
            return $denied;
        }

        $hook = Webhook::findOrFail($id);
        $delivery = WebhookDelivery::create([
            'webhook_id' => $hook->id,
            'event_name' => 'webhook.ping',
            'payload' => [
                'event' => 'webhook.ping',
                'timestamp' => now()->toIso8601String(),
                'data' => ['webhook_id' => $hook->id, 'name' => $hook->name],
            ],
            'attempt' => 1,
            'status' => 'pending',
        ]);

        WebhookDispatcher::deliver($hook, $delivery);

        return back()->with('success', "Ping dispatched ({$delivery->status}).");
    }

    public function retryDelivery(Request $request, int $deliveryId)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage settings'], 'You do not have permission to retry webhook deliveries.')) {
            return $denied;
        }

        $delivery = WebhookDelivery::with('webhook')->findOrFail($deliveryId);
        WebhookDispatcher::retry($delivery);

        return back()->with('success', "Webhook delivery retried (attempt #{$delivery->attempt}).");
    }

    public function destroy(Request $request, int $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage settings'], 'You do not have permission to delete webhooks.')) {
            return $denied;
        }

        Webhook::findOrFail($id)->delete();
        return back()->with('success', 'Webhook removed.');
    }
}
