<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ChatParticipant;
use App\Models\Contact;
use App\Models\MailMessage;
use App\Models\NotificationPreference;
use App\Models\WorkspaceNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Modules\Comment\Models\Comment;

class NotificationController extends Controller
{
    /**
     * Render Notification Activity Stream & Preferences center.
     * Viewing the notifications center marks unread alerts as read so header/sidebar badges dismiss.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $prefs = $this->getOrCreatePreferences($user->id);

        if (!$request->boolean('keep_unread')) {
            WorkspaceNotification::where('user_id', $user->id)
                ->whereNull('read_at')
                ->update(['read_at' => now()]);
        }

        return view('admin.notifications.index', [
            'preferences' => $prefs,
            'initialFeed' => $this->buildFeedPayload($user->id, $prefs),
        ]);
    }

    /**
     * Return JSON notification feed, KPI stats, and channel preferences.
     */
    public function feed(Request $request)
    {
        $user = $request->user();
        $prefs = $this->getOrCreatePreferences($user->id);

        return response()->json([
            'status' => 'ok',
            ...$this->buildFeedPayload($user->id, $prefs),
        ]);
    }

    /**
     * Lightweight live unread badge counts across Chat, Mail, Notifications, and CMS queues.
     */
    public function badges(Request $request)
    {
        $user = $request->user();

        $workspaceNotifs = Schema::hasTable('workspace_notifications')
            ? WorkspaceNotification::where('user_id', $user->id)->whereNull('read_at')->count()
            : 0;

        $unreadMail = Schema::hasTable('mail_messages')
            ? MailMessage::where('owner_id', $user->id)->where('folder', 'inbox')->where('is_unread', true)->count()
            : 0;

        $unreadChats = (Schema::hasTable('chat_participants') && Schema::hasTable('chat_messages'))
            ? ChatParticipant::where('user_id', $user->id)
                ->where(function ($q) use ($user) {
                    $q->where('marked_unread', true)
                        ->orWhereHas('conversation.messages', function ($mq) use ($user) {
                            $mq->where('sender_id', '!=', $user->id)
                                ->whereRaw('chat_messages.created_at > COALESCE(chat_participants.last_read_at, "1970-01-01 00:00:00")');
                        });
                })
                ->count()
            : 0;

        $pendingComments = Schema::hasTable('comments') ? Comment::where('status', 'pending')->count() : 0;
        $unreadContacts = Schema::hasTable('contacts') ? Contact::where('status', 'unread')->count() : 0;
        $recentNotifications = Schema::hasTable('workspace_notifications')
            ? WorkspaceNotification::where('user_id', $user->id)
                ->orderByRaw('CASE WHEN read_at IS NULL THEN 0 ELSE 1 END')
                ->latest()
                ->limit(6)
                ->get()
                ->map(fn (WorkspaceNotification $n) => $this->formatNotification($n))
                ->values()
                ->all()
            : [];

        return response()->json([
            'status' => 'ok',
            'workspace_notifications' => $workspaceNotifs,
            'mail_inbox' => $unreadMail,
            'chat_unread' => $unreadChats,
            'pending_comments' => $pendingComments,
            'unread_contacts' => $unreadContacts,
            'header_bell' => $pendingComments + $unreadContacts + $workspaceNotifs,
            'recent_notifications' => $recentNotifications,
        ]);
    }

    /**
     * Create a simulated workspace alert in the database for testing/demonstration.
     */
    public function simulate(Request $request)
    {
        $user = $request->user();
        $notification = WorkspaceNotification::create([
            'user_id' => $user->id,
            'title' => 'Edge telemetry threshold check passed',
            'message' => 'Live workspace alert dispatched and persisted to your database.',
            'category' => 'Security',
            'severity' => 'primary',
            'icon' => 'bi-activity',
        ]);

        $prefs = $this->getOrCreatePreferences($user->id);

        return response()->json([
            'status' => 'ok',
            'notification' => $this->formatNotification($notification),
            ...$this->buildFeedPayload($user->id, $prefs),
        ]);
    }

    /**
     * Restore starter system alerts for the authenticated user.
     */
    public function resetDefaults(Request $request)
    {
        $user = $request->user();
        WorkspaceNotification::where('user_id', $user->id)->delete();

        $samples = [
            [
                'title' => 'Security policy & RBAC matrix synchronized',
                'message' => 'Role-based permissions verified across workspace roles.',
                'category' => 'Security',
                'severity' => 'danger',
                'icon' => 'bi-shield-exclamation',
                'read_at' => null,
            ],
            [
                'title' => 'CMS telemetry & insights pipeline active',
                'message' => 'Reader engagement tracking and analytics modules initialized cleanly.',
                'category' => 'Deployments',
                'severity' => 'success',
                'icon' => 'bi-rocket-takeoff',
                'read_at' => null,
            ],
            [
                'title' => 'Unified Design System tokens published',
                'message' => 'Inter typography and Indigo brand palette are active across Admin UI.',
                'category' => 'Deployments',
                'severity' => 'primary',
                'icon' => 'bi-palette2',
                'read_at' => null,
            ],
            [
                'title' => 'Monthly compute & billing ledger ready',
                'message' => 'Billing statement #INV-2026-12 is archived in workspace exports.',
                'category' => 'Billing',
                'severity' => 'info',
                'icon' => 'bi-receipt',
                'read_at' => now(),
            ],
        ];

        foreach ($samples as $sample) {
            WorkspaceNotification::create(array_merge($sample, ['user_id' => $user->id]));
        }

        $prefs = $this->getOrCreatePreferences($user->id);

        return response()->json([
            'status' => 'ok',
            ...$this->buildFeedPayload($user->id, $prefs),
        ]);
    }

    /**
     * Toggle read/unread state for a single notification owned by the current user.
     */
    public function toggleRead(Request $request, WorkspaceNotification $notification)
    {
        if ($notification->user_id !== $request->user()->id) {
            abort(403, 'Unauthorized notification access.');
        }

        $notification->read_at = $notification->read_at ? null : now();
        $notification->save();

        $prefs = $this->getOrCreatePreferences($request->user()->id);

        return response()->json([
            'status' => 'ok',
            'unread' => $notification->read_at === null,
            ...$this->buildFeedPayload($request->user()->id, $prefs),
        ]);
    }

    /**
     * Mark all notifications as read for the authenticated user.
     */
    public function markAllRead(Request $request)
    {
        $user = $request->user();
        WorkspaceNotification::where('user_id', $user->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        $prefs = $this->getOrCreatePreferences($user->id);

        return response()->json([
            'status' => 'ok',
            ...$this->buildFeedPayload($user->id, $prefs),
        ]);
    }

    /**
     * Execute bulk read or delete on selected notification IDs owned by the current user.
     */
    public function bulkAction(Request $request)
    {
        $user = $request->user();
        $validated = $request->validate([
            'action' => ['required', 'in:read,delete'],
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer'],
        ]);

        $query = WorkspaceNotification::where('user_id', $user->id)
            ->whereIn('id', $validated['ids']);

        if ($validated['action'] === 'read') {
            $query->update(['read_at' => now()]);
        } else {
            $query->delete();
        }

        $prefs = $this->getOrCreatePreferences($user->id);

        return response()->json([
            'status' => 'ok',
            ...$this->buildFeedPayload($user->id, $prefs),
        ]);
    }

    /**
     * Dismiss a single notification owned by the current user.
     */
    public function destroy(Request $request, WorkspaceNotification $notification)
    {
        if ($notification->user_id !== $request->user()->id) {
            abort(403, 'Unauthorized notification access.');
        }

        $notification->delete();
        $prefs = $this->getOrCreatePreferences($request->user()->id);

        return response()->json([
            'status' => 'ok',
            ...$this->buildFeedPayload($request->user()->id, $prefs),
        ]);
    }

    /**
     * Persist notification channel delivery preferences.
     */
    public function updatePreferences(Request $request)
    {
        $user = $request->user();
        $validated = $request->validate([
            'toasts' => ['required', 'boolean'],
            'security' => ['required', 'boolean'],
            'deployments' => ['required', 'boolean'],
            'billing' => ['required', 'boolean'],
        ]);

        $prefs = $this->getOrCreatePreferences($user->id);
        $prefs->update($validated);

        return response()->json([
            'status' => 'ok',
            ...$this->buildFeedPayload($user->id, $prefs->fresh()),
        ]);
    }

    protected function getOrCreatePreferences(int $userId): NotificationPreference
    {
        return NotificationPreference::firstOrCreate(
            ['user_id' => $userId],
            [
                'toasts' => true,
                'security' => true,
                'deployments' => true,
                'billing' => false,
            ]
        );
    }

    protected function buildFeedPayload(int $userId, NotificationPreference $prefs): array
    {
        $items = WorkspaceNotification::where('user_id', $userId)
            ->latest()
            ->get();

        $unreadCount = $items->whereNull('read_at')->count();
        $criticalCount = $items->filter(fn (WorkspaceNotification $n) => $n->severity === 'danger' || $n->category === 'Security')->count();
        $activeChannels = collect([$prefs->toasts, $prefs->security, $prefs->deployments, $prefs->billing])->filter()->count();

        return [
            'notifications' => $items->map(fn (WorkspaceNotification $n) => $this->formatNotification($n))->values()->all(),
            'stats' => [
                'total' => $items->count(),
                'unread' => $unreadCount,
                'critical' => $criticalCount,
                'active_channels' => $activeChannels,
                'total_channels' => 4,
            ],
            'preferences' => [
                'toasts' => (bool) $prefs->toasts,
                'security' => (bool) $prefs->security,
                'deployments' => (bool) $prefs->deployments,
                'billing' => (bool) $prefs->billing,
            ],
        ];
    }

    protected function formatNotification(WorkspaceNotification $notification): array
    {
        return [
            'id' => $notification->id,
            'title' => $notification->title,
            'message' => $notification->message,
            'category' => $notification->category,
            'severity' => $notification->severity,
            'icon' => $notification->icon,
            'action_url' => $notification->action_url,
            'unread' => $notification->read_at === null,
            'time' => $notification->created_at ? $notification->created_at->diffForHumans() : 'Just now',
        ];
    }
}
