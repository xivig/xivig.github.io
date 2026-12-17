<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ChatConversation;
use App\Models\ChatMessage;
use App\Models\ChatParticipant;
use App\Models\User;
use App\Models\WorkspaceNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ChatController extends Controller
{
    /**
     * Render Team Chat interface and load workspace contacts & threads.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $this->markUserOnline($user->id);

        $contacts = User::with('roles')
            ->where('id', '!=', $user->id)
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'avatar', 'status']);

        $threads = $this->buildThreadsPayload($user);
        $initialChatId = $request->filled('conversation') ? (int) $request->query('conversation') : null;
        if ($initialChatId) {
            $participant = ChatParticipant::where('conversation_id', $initialChatId)
                ->where('user_id', $user->id)
                ->first();
            if ($participant) {
                $participant->update(['last_read_at' => now(), 'marked_unread' => false]);
                $this->markChatNotificationsRead($user->id, $initialChatId);
                $threads = $this->buildThreadsPayload($user);
            }
        }

        return view('admin.chat.index', [
            'threads' => $threads,
            'contacts' => $contacts,
            'currentUserId' => $user->id,
            'initialChatId' => $initialChatId,
        ]);
    }

    /**
     * JSON feed of current user's conversations and messages.
     */
    public function threads(Request $request)
    {
        $user = $request->user();
        $this->markUserOnline($user->id);

        return response()->json([
            'status' => 'ok',
            'threads' => $this->buildThreadsPayload($user),
        ]);
    }

    /**
     * Lightweight real-time delta endpoint for active messages, typing indicators, presence, and read receipts.
     */
    public function live(Request $request)
    {
        $user = $request->user();
        $this->markUserOnline($user->id);

        return response()->json($this->buildLiveDeltaPayload($request, $user));
    }

    /**
     * Server-Sent Events (SSE) stream endpoint emitting live chat delta snapshots.
     */
    public function stream(Request $request)
    {
        $user = $request->user();
        $this->markUserOnline($user->id);

        if ($request->hasSession()) {
            $request->session()->save();
        }
        if (session_status() === PHP_SESSION_ACTIVE) {
            @session_write_close();
        }

        $payload = $this->buildLiveDeltaPayload($request, $user);

        return response()->stream(function () use ($payload) {
            echo "retry: 1000\n";
            echo "event: sync\n";
            echo 'data: ' . json_encode($payload) . "\n\n";
            if (ob_get_level() > 0) {
                @ob_flush();
            }
            @flush();
        }, 200, [
            'Content-Type' => 'text/event-stream',
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
            'X-Accel-Buffering' => 'no',
        ]);
    }

    /**
     * Broadcast ephemeral typing state for the current user inside a conversation.
     */
    public function typing(Request $request, ChatConversation $conversation)
    {
        $user = $request->user();
        $this->authorizeParticipant($user, $conversation);
        $this->markUserOnline($user->id);

        $isTyping = $request->boolean('typing', true);
        $cacheKey = "chat_typing:{$conversation->id}:{$user->id}";

        if ($isTyping) {
            Cache::put($cacheKey, [
                'id' => $user->id,
                'name' => $user->name,
            ], now()->addSeconds(4));
        } else {
            Cache::forget($cacheKey);
        }

        return response()->json(['status' => 'ok', 'typing' => $isTyping]);
    }

    /**
     * Fetch messages for a conversation and mark it read for the current user.
     */
    public function show(Request $request, ChatConversation $conversation)
    {
        $user = $request->user();
        $this->markUserOnline($user->id);

        $participant = $this->authorizeParticipant($user, $conversation);
        $participant->update([
            'last_read_at' => now(),
            'marked_unread' => false,
        ]);
        $this->markChatNotificationsRead($user->id, $conversation->id);

        return response()->json([
            'status' => 'ok',
            'thread' => $this->formatThread($conversation->fresh(['users.roles', 'messages.sender', 'participants']), $user),
        ]);
    }

    /**
     * Start or open an existing 1-to-1 conversation with another workspace user.
     */
    public function start(Request $request)
    {
        $user = $request->user();
        $this->markUserOnline($user->id);

        $validated = $request->validate([
            'recipient_id' => ['required', 'integer', 'exists:users,id', 'not_in:' . $user->id],
        ]);

        $recipient = User::findOrFail($validated['recipient_id']);

        $existing = ChatConversation::where('is_group', false)
            ->whereHas('participants', fn ($q) => $q->where('user_id', $user->id))
            ->whereHas('participants', fn ($q) => $q->where('user_id', $recipient->id))
            ->first();

        if (!$existing) {
            $existing = DB::transaction(function () use ($user, $recipient) {
                $conv = ChatConversation::create([
                    'is_group' => false,
                    'created_by' => $user->id,
                    'last_message_at' => now(),
                ]);

                ChatParticipant::create([
                    'conversation_id' => $conv->id,
                    'user_id' => $user->id,
                    'last_read_at' => now(),
                ]);

                ChatParticipant::create([
                    'conversation_id' => $conv->id,
                    'user_id' => $recipient->id,
                    'last_read_at' => null,
                ]);

                return $conv;
            });
        }

        $existing->load(['users.roles', 'messages.sender', 'participants']);

        return response()->json([
            'status' => 'ok',
            'thread' => $this->formatThread($existing, $user),
        ]);
    }

    /**
     * Send a message (and optional attachment) into a conversation.
     */
    public function sendMessage(Request $request, ChatConversation $conversation)
    {
        $user = $request->user();
        $this->markUserOnline($user->id);
        $participant = $this->authorizeParticipant($user, $conversation);

        $validated = $request->validate([
            'body' => ['nullable', 'string', 'max:5000'],
            'attachment' => ['nullable', 'file', 'max:10240'],
        ]);

        $body = trim((string) ($validated['body'] ?? ''));
        if ($body === '' && !$request->hasFile('attachment')) {
            return response()->json([
                'message' => 'Enter a message or attach a file.',
            ], 422);
        }

        $attachmentMeta = [
            'name' => null,
            'path' => null,
            'size_kb' => null,
            'mime' => null,
        ];

        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $storedName = Str::uuid()->toString() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $file->getClientOriginalName());
            $path = $file->storeAs('chat-attachments', $storedName, 'public');
            $attachmentMeta = [
                'name' => $file->getClientOriginalName(),
                'path' => $path,
                'size_kb' => max(1, (int) round($file->getSize() / 1024)),
                'mime' => $file->getClientMimeType() ?: 'application/octet-stream',
            ];
        }

        $message = DB::transaction(function () use ($conversation, $user, $participant, $body, $attachmentMeta) {
            $msg = ChatMessage::create([
                'conversation_id' => $conversation->id,
                'sender_id' => $user->id,
                'body' => $body !== '' ? $body : null,
                'attachment_name' => $attachmentMeta['name'],
                'attachment_path' => $attachmentMeta['path'],
                'attachment_size_kb' => $attachmentMeta['size_kb'],
                'attachment_mime' => $attachmentMeta['mime'],
            ]);

            $conversation->update(['last_message_at' => now()]);
            $participant->update([
                'last_read_at' => now(),
                'marked_unread' => false,
            ]);

            return $msg;
        });

        Cache::forget("chat_typing:{$conversation->id}:{$user->id}");

        // Notify other participants in the workspace notification stream
        $otherParticipants = $conversation->participants()->where('user_id', '!=', $user->id)->get();
        foreach ($otherParticipants as $other) {
            WorkspaceNotification::dispatchForUser($other->user_id, [
                'title' => "New message from {$user->name}",
                'message' => $body !== '' ? Str::limit($body, 120) : "Sent attachment: {$attachmentMeta['name']}",
                'category' => 'Chat',
                'severity' => 'primary',
                'icon' => 'bi-chat-dots-fill',
                'action_url' => route('admin.chat.index', ['conversation' => $conversation->id]),
            ]);
        }

        $conversation->load(['users.roles', 'messages.sender', 'participants']);

        return response()->json([
            'status' => 'ok',
            'message_id' => $message->id,
            'message' => $this->formatMessage($message, $user, $this->getPeerReadTimestamp($conversation, $user)),
            'thread' => $this->formatThread($conversation, $user),
        ]);
    }

    /**
     * Toggle read/unread status for the current user in a conversation.
     */
    public function toggleRead(Request $request, ChatConversation $conversation)
    {
        $user = $request->user();
        $participant = $this->authorizeParticipant($user, $conversation);

        $currentlyUnread = $this->computeUnreadCount($conversation, $participant, $user) > 0;

        if ($currentlyUnread) {
            $participant->update([
                'last_read_at' => now(),
                'marked_unread' => false,
            ]);
        } else {
            $participant->update([
                'marked_unread' => true,
            ]);
        }

        $conversation->load(['users.roles', 'messages.sender', 'participants']);

        return response()->json([
            'status' => 'ok',
            'thread' => $this->formatThread($conversation, $user),
        ]);
    }

    /**
     * Download a chat message attachment if the user is a conversation participant.
     */
    public function downloadAttachment(Request $request, ChatMessage $message)
    {
        $this->authorizeParticipant($request->user(), $message->conversation);

        if (!$message->attachment_path || !Storage::disk('public')->exists($message->attachment_path)) {
            abort(404, 'Attachment not found.');
        }

        $contents = Storage::disk('public')->get($message->attachment_path);

        return response($contents, 200, [
            'Content-Type' => $message->attachment_mime ?: 'application/octet-stream',
            'Content-Disposition' => 'attachment; filename="' . addslashes($message->attachment_name ?: 'attachment') . '"',
        ]);
    }

    protected function buildLiveDeltaPayload(Request $request, User $user): array
    {
        $activeId = $request->filled('active_id') ? (int) $request->query('active_id') : null;
        $sinceId = max(0, (int) $request->query('since_id', 0));
        $markRead = $request->boolean('mark_read', false);

        if ($activeId) {
            $activeParticipant = ChatParticipant::where('conversation_id', $activeId)
                ->where('user_id', $user->id)
                ->first();

            if ($activeParticipant && $markRead) {
                $activeParticipant->update([
                    'last_read_at' => now(),
                    'marked_unread' => false,
                ]);
                $this->markChatNotificationsRead($user->id, $activeId);
            }
        }

        $threads = $this->buildThreadsPayload($user);
        $typingUsers = [];
        $newMessages = [];

        if ($activeId) {
            $activeConv = ChatConversation::with(['participants.user', 'messages.sender'])
                ->whereHas('participants', fn ($q) => $q->where('user_id', $user->id))
                ->find($activeId);

            if ($activeConv) {
                $peerReadAt = $this->getPeerReadTimestamp($activeConv, $user);
                foreach ($activeConv->participants as $p) {
                    if ($p->user_id !== $user->id) {
                        $typing = Cache::get("chat_typing:{$activeConv->id}:{$p->user_id}");
                        if (is_array($typing)) {
                            $typingUsers[] = $typing;
                        }
                    }
                }

                $newMessages = $activeConv->messages
                    ->where('id', '>', $sinceId)
                    ->map(fn (ChatMessage $msg) => $this->formatMessage($msg, $user, $peerReadAt))
                    ->values()
                    ->all();
            }
        }

        return [
            'status' => 'ok',
            'server_ts' => now()->timestamp,
            'active_id' => $activeId,
            'typing_users' => $typingUsers,
            'new_messages' => $newMessages,
            'threads' => $threads,
        ];
    }

    protected function markChatNotificationsRead(int $userId, int $conversationId): void
    {
        if (!\Illuminate\Support\Facades\Schema::hasTable('workspace_notifications')) {
            return;
        }

        $convUrl = route('admin.chat.index', ['conversation' => $conversationId]);
        $baseUrl = route('admin.chat.index');

        WorkspaceNotification::where('user_id', $userId)
            ->whereNull('read_at')
            ->where('category', 'Chat')
            ->where(function ($q) use ($convUrl, $baseUrl) {
                $q->where('action_url', $convUrl)
                    ->orWhere('action_url', $baseUrl)
                    ->orWhereNull('action_url');
            })
            ->update(['read_at' => now()]);
    }

    protected function authorizeParticipant(User $user, ChatConversation $conversation): ChatParticipant
    {
        $participant = ChatParticipant::where('conversation_id', $conversation->id)
            ->where('user_id', $user->id)
            ->first();

        if (!$participant) {
            abort(403, 'You are not a participant in this conversation.');
        }

        return $participant;
    }

    protected function buildThreadsPayload(User $user): array
    {
        $conversations = ChatConversation::with(['users.roles', 'messages.sender', 'participants'])
            ->whereHas('participants', fn ($q) => $q->where('user_id', $user->id))
            ->orderByDesc('last_message_at')
            ->orderByDesc('id')
            ->get();

        return $conversations->map(fn (ChatConversation $conv) => $this->formatThread($conv, $user))->values()->all();
    }

    protected function formatThread(ChatConversation $conversation, User $currentUser): array
    {
        $peer = $conversation->users->firstWhere('id', '!=', $currentUser->id) ?? $currentUser;
        $participant = $conversation->participants->firstWhere('user_id', $currentUser->id);
        $unreadCount = $participant ? $this->computeUnreadCount($conversation, $participant, $currentUser) : 0;
        $peerReadAt = $this->getPeerReadTimestamp($conversation, $currentUser);

        $avatarUrl = $peer->avatar
            ? preg_replace('#^https?://localhost(?::\d+)?(/(?:storage|media-storage)/)#i', '$1', $peer->avatar)
            : null;
        if ($avatarUrl && !preg_match('#^(https?://|data:|/)#i', $avatarUrl)) {
            $avatarUrl = '/' . ltrim($avatarUrl, '/');
        }

        $isPeerOnline = $this->isUserOnline($peer->id);

        return [
            'id' => $conversation->id,
            'name' => $conversation->is_group && $conversation->title ? $conversation->title : $peer->name,
            'role' => $peer->roles->first()?->name ?? 'Team Member',
            'status' => $isPeerOnline ? 'online' : 'away',
            'avatar' => $avatarUrl,
            'initials' => strtoupper(substr($peer->name ?: 'U', 0, 2)),
            'unreadCount' => $unreadCount,
            'messages' => $conversation->messages->map(fn (ChatMessage $msg) => $this->formatMessage($msg, $currentUser, $peerReadAt))->values()->all(),
        ];
    }

    protected function formatMessage(ChatMessage $msg, User $currentUser, ?\Carbon\Carbon $peerReadAt = null): array
    {
        $dateTimeFmt = config('app.cms_time_format', 'h:i A');
        $isSelf = $msg->sender_id === $currentUser->id;
        $isSeen = $isSelf && $peerReadAt && $msg->created_at && $peerReadAt->greaterThanOrEqualTo($msg->created_at);

        return [
            'id' => $msg->id,
            'sender' => $isSelf ? 'self' : 'peer',
            'senderName' => $msg->sender?->name ?? 'User',
            'text' => $msg->body ?? '',
            'time' => $msg->created_at ? $msg->created_at->format($dateTimeFmt) : '',
            'seen' => (bool) $isSeen,
            'attachment' => $msg->attachment_name ? [
                'name' => $msg->attachment_name,
                'sizeKb' => (int) ($msg->attachment_size_kb ?? 1),
                'mime' => $msg->attachment_mime ?? 'application/octet-stream',
                'url' => route('admin.chat.attachment', $msg->id),
            ] : null,
        ];
    }

    protected function getPeerReadTimestamp(ChatConversation $conversation, User $currentUser): ?\Carbon\Carbon
    {
        $peerParticipant = $conversation->participants
            ->where('user_id', '!=', $currentUser->id)
            ->sortByDesc('last_read_at')
            ->first();

        return $peerParticipant?->last_read_at;
    }

    protected function computeUnreadCount(ChatConversation $conversation, ChatParticipant $participant, User $currentUser): int
    {
        $query = $conversation->messages->where('sender_id', '!=', $currentUser->id);
        if ($participant->last_read_at) {
            $query = $query->where('created_at', '>', $participant->last_read_at);
        }

        $count = $query->count();
        if ($count === 0 && $participant->marked_unread) {
            return 1;
        }

        return $count;
    }

    protected function markUserOnline(int $userId): void
    {
        Cache::put("chat_user_online:{$userId}", now()->timestamp, now()->addSeconds(40));
    }

    protected function isUserOnline(int $userId): bool
    {
        return Cache::has("chat_user_online:{$userId}");
    }
}
