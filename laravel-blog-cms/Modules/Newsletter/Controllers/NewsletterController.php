<?php

namespace Modules\Newsletter\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Support\AuthorizesAdminPermissions;
use App\Support\HtmlSanitizer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\URL;
use Modules\Newsletter\Models\NewsletterCampaign;
use Modules\Newsletter\Models\NewsletterSubscriber;
use Illuminate\Support\Str;

class NewsletterController extends Controller
{
    use AuthorizesAdminPermissions;

    /**
     * Admin Index - List Subscribers.
     */
    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage newsletter'], 'You do not have permission to view newsletter subscribers.')) {
            return $denied;
        }

        $subscribers = NewsletterSubscriber::latest()->paginate(25)->withQueryString();
        $campaigns = Schema::hasTable('newsletter_campaigns')
            ? NewsletterCampaign::with('sender')->latest()->limit(15)->get()
            : collect();
        $doubleOptInEnabled = Schema::hasTable('settings')
            && Setting::getValue('newsletter_double_opt_in') === '1';

        return view('admin.newsletter.index', compact('subscribers', 'campaigns', 'doubleOptInEnabled'));
    }

    /**
     * Frontend - Store email subscription (supports immediate or signed Double Opt-In flow).
     */
    public function subscribe(Request $request)
    {
        $request->validate([
            'email' => 'required|email|max:255',
        ]);

        $useDoubleOptIn = $request->boolean('double_opt_in')
            || (Schema::hasTable('settings') && Setting::getValue('newsletter_double_opt_in') === '1');

        $subscriber = NewsletterSubscriber::where('email', $request->email)->first();

        if ($subscriber && $subscriber->status === 'subscribed') {
            if ($request->expectsJson()) {
                return response()->json([
                    'status' => 'exists',
                    'message' => 'You are already subscribed to our newsletter.',
                ], 200);
            }

            return back()->with('error', 'You are already subscribed to our newsletter.');
        }

        if ($useDoubleOptIn) {
            $verificationToken = Str::random(48);
            if ($subscriber) {
                $subscriber->update([
                    'status' => 'pending',
                    'verification_token' => $verificationToken,
                    'unsubscribed_at' => null,
                    'locale' => app()->getLocale(),
                ]);
            } else {
                $subscriber = NewsletterSubscriber::create([
                    'email' => $request->email,
                    'status' => 'pending',
                    'verification_token' => $verificationToken,
                    'locale' => app()->getLocale(),
                ]);
            }

            $confirmUrl = URL::temporarySignedRoute(
                'newsletter.confirm',
                now()->addHours(24),
                ['token' => $verificationToken]
            );

            try {
                Mail::raw(
                    "Please confirm your newsletter subscription by visiting:\n\n{$confirmUrl}\n",
                    fn ($m) => $m->to($subscriber->email)->subject('Confirm your newsletter subscription')
                );
            } catch (\Throwable) {
                // Swallow mail transport failures gracefully in local/offline environments.
            }

            $msg = 'Please check your inbox to confirm your newsletter subscription.';
            if ($request->expectsJson()) {
                return response()->json([
                    'status' => 'pending_verification',
                    'message' => $msg,
                    'confirm_url' => app()->environment(['local', 'testing']) ? $confirmUrl : null,
                ], 200);
            }

            return back()->with('success', $msg);
        }

        if ($subscriber) {
            $subscriber->update([
                'status' => 'subscribed',
                'confirmed_at' => $subscriber->confirmed_at ?? now(),
                'unsubscribed_at' => null,
            ]);
            if ($request->expectsJson()) {
                return response()->json([
                    'status' => 'ok',
                    'message' => 'Thank you for re-subscribing!',
                ], 200);
            }

            return back()->with('success', 'Thank you for re-subscribing!');
        }

        NewsletterSubscriber::create([
            'email' => $request->email,
            'status' => 'subscribed',
            'confirmed_at' => now(),
            'locale' => app()->getLocale(),
        ]);

        if ($request->expectsJson()) {
            return response()->json([
                'status' => 'ok',
                'message' => 'Thank you for subscribing to our newsletter!',
            ], 200);
        }

        return back()->with('success', 'Thank you for subscribing to our newsletter!');
    }

    /**
     * Public - Complete Double Opt-In subscription via signed URL.
     */
    public function confirmSubscription($token)
    {
        $subscriber = NewsletterSubscriber::where('verification_token', $token)->firstOrFail();
        $subscriber->update([
            'status' => 'subscribed',
            'verification_token' => null,
            'confirmed_at' => now(),
            'unsubscribed_at' => null,
        ]);

        return redirect('/')->with('success', 'Your newsletter subscription is now confirmed!');
    }

    /**
     * Public - Render confirmation page so email link scanners do not auto-unsubscribe users.
     */
    public function unsubscribe($token)
    {
        $subscriber = NewsletterSubscriber::where('token', $token)->firstOrFail();

        $confirmUrl = URL::temporarySignedRoute(
            'newsletter.unsubscribe.confirm',
            now()->addMinutes(30),
            ['token' => $subscriber->token]
        );

        return view('newsletter.unsubscribe', compact('subscriber', 'confirmUrl'));
    }

    /**
     * Public - Confirmed POST unsubscribe via signed, expiring URL.
     */
    public function confirmUnsubscribe($token)
    {
        $subscriber = NewsletterSubscriber::where('token', $token)->firstOrFail();
        $subscriber->update([
            'status' => 'unsubscribed',
            'unsubscribed_at' => now(),
        ]);

        return redirect('/')->with('success', 'You have been successfully unsubscribed from our newsletter.');
    }

    /**
     * Admin - Toggle Double Opt-In verification mode.
     */
    public function toggleDoubleOptIn(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage newsletter'], 'You do not have permission to update newsletter settings.')) {
            return $denied;
        }

        $enabled = Setting::getValue('newsletter_double_opt_in') === '1';
        Setting::setValue('newsletter_double_opt_in', $enabled ? '0' : '1', 'newsletter');

        return back()->with('success', $enabled ? 'Double opt-in verification disabled.' : 'Double opt-in verification enabled.');
    }

    /**
     * Admin - Create a draft newsletter campaign.
     */
    public function storeCampaign(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage newsletter'], 'You do not have permission to create newsletter campaigns.')) {
            return $denied;
        }

        $validated = $request->validate([
            'subject' => ['required', 'string', 'max:200'],
            'preview_text' => ['nullable', 'string', 'max:255'],
            'body_html' => ['required', 'string'],
        ]);

        NewsletterCampaign::create([
            'subject' => trim($validated['subject']),
            'preview_text' => filled($validated['preview_text'] ?? null) ? trim((string) $validated['preview_text']) : null,
            'body_html' => HtmlSanitizer::sanitize((string) $validated['body_html']),
            'status' => 'draft',
            'sent_by' => $request->user()?->id,
        ]);

        return back()->with('success', 'Newsletter campaign draft saved.');
    }

    /**
     * Admin - Dispatch a newsletter campaign to confirmed active subscribers.
     */
    public function sendCampaign(Request $request, int $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage newsletter'], 'You do not have permission to dispatch newsletter campaigns.')) {
            return $denied;
        }

        $campaign = NewsletterCampaign::findOrFail($id);
        $subscribers = NewsletterSubscriber::where('status', 'subscribed')->get();
        $delivered = 0;

        foreach ($subscribers as $sub) {
            try {
                $unsubscribeUrl = route('newsletter.unsubscribe', $sub->token);
                $body = strip_tags(str_replace(['</p>', '<br>', '<br/>'], "\n", $campaign->body_html))
                    . "\n\n---\nUnsubscribe: {$unsubscribeUrl}";
                Mail::raw($body, fn ($m) => $m->to($sub->email)->subject($campaign->subject));
                $delivered++;
            } catch (\Throwable) {
                // Continue sending remaining recipients if one fails.
            }
        }

        $campaign->update([
            'status' => 'sent',
            'recipient_count' => $subscribers->count(),
            'sent_by' => $request->user()?->id,
            'sent_at' => now(),
        ]);

        return back()->with('success', "Campaign \"{$campaign->subject}\" dispatched to {$subscribers->count()} subscriber(s) ({$delivered} delivered).");
    }

    /**
     * Admin - Remove Subscriber.
     */
    public function destroy(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage newsletter'], 'You do not have permission to remove newsletter subscribers.')) {
            return $denied;
        }

        $subscriber = NewsletterSubscriber::findOrFail($id);
        $subscriber->delete();

        return back()->with('success', 'Subscriber removed successfully.');
    }
}
