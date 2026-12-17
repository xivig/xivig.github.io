<?php

namespace Tests\Feature;

use App\Models\ChatConversation;
use App\Models\MailMessage;
use App\Models\User;
use App\Models\WorkspaceNotification;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CommunicationsSystemTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_chat_system_end_to_end_with_attachment_notifications_and_isolation(): void
    {
        Storage::fake('public');

        $alice = User::factory()->create(['name' => 'Alice Admin']);
        $alice->assignRole('Super Admin');

        $bob = User::factory()->create(['name' => 'Bob Editor']);
        $bob->assignRole('Editor');

        $eve = User::factory()->create(['name' => 'Eve Outsider']);
        $eve->assignRole('Author');

        // Alice opens chat page and starts a conversation with Bob
        $chatPage = $this->actingAs($alice)->get(route('admin.chat.index'));
        $chatPage->assertOk()
            ->assertSee('Team Chat')
            ->assertSee('laravelChatRoot')
            ->assertSee('laravel-chat-row')
            ->assertDontSee('id="chatAppRoot"', false);

        $startRes = $this->actingAs($alice)->postJson(route('admin.chat.start'), [
            'recipient_id' => $bob->id,
        ]);
        $startRes->assertOk()->assertJsonPath('thread.name', 'Bob Editor');
        $convId = $startRes->json('thread.id');

        // Alice sends a message with an attachment
        $file = UploadedFile::fake()->create('spec.pdf', 24, 'application/pdf');
        $sendRes = $this->actingAs($alice)->post(route('admin.chat.send', $convId), [
            'body' => 'Please review the attached spec.',
            'attachment' => $file,
        ]);
        $sendRes->assertOk()->assertJsonPath('status', 'ok');
        $messageId = $sendRes->json('message_id');

        // Bob received a workspace notification
        $this->assertDatabaseHas('workspace_notifications', [
            'user_id' => $bob->id,
            'category' => 'Chat',
        ]);

        // Bob sees 1 unread message, downloads attachment, and opening conversation marks it read
        Auth::logout();
        $this->app['auth']->forgetGuards();

        $threadsRes = $this->actingAs($bob)->getJson(route('admin.chat.threads'));
        $threadsRes->assertOk()->assertJsonPath('threads.0.unreadCount', 1);

        $this->actingAs($bob)->get(route('admin.chat.attachment', $messageId))->assertOk();

        $showRes = $this->actingAs($bob)->getJson(route('admin.chat.show', $convId));
        $showRes->assertOk()->assertJsonPath('thread.unreadCount', 0);

        // Toggle unread works
        $this->actingAs($bob)->postJson(route('admin.chat.toggle_read', $convId))
            ->assertOk()
            ->assertJsonPath('thread.unreadCount', 1);

        // Eve cannot read or send into Alice/Bob conversation
        Auth::logout();
        $this->app['auth']->forgetGuards();

        $conv = ChatConversation::findOrFail($convId);
        $this->actingAs($eve)->getJson(route('admin.chat.show', $conv))->assertForbidden();
        $this->actingAs($eve)->postJson(route('admin.chat.send', $conv), ['body' => 'Intrude'])->assertForbidden();
    }

    public function test_notification_system_stream_bulk_actions_and_preferences(): void
    {
        $alice = User::factory()->create();
        $alice->assignRole('Admin');

        $bob = User::factory()->create();
        $bob->assignRole('Editor');

        $this->actingAs($alice)->get(route('admin.notifications.index'))
            ->assertOk()
            ->assertSee('Notification Activity Stream');

        // Simulate alert
        $simRes = $this->actingAs($alice)->postJson(route('admin.notifications.simulate'));
        $simRes->assertOk()->assertJsonPath('stats.total', 1)->assertJsonPath('stats.unread', 1);
        $notifId = $simRes->json('notification.id');

        // Bob cannot modify Alice's notification
        Auth::logout();
        $this->app['auth']->forgetGuards();
        $this->actingAs($bob)->postJson(route('admin.notifications.toggle_read', $notifId))->assertForbidden();

        // Alice toggles read, seeds samples, marks all read, updates preferences, and bulk deletes
        Auth::logout();
        $this->app['auth']->forgetGuards();

        $this->actingAs($alice)->postJson(route('admin.notifications.toggle_read', $notifId))
            ->assertOk()
            ->assertJsonPath('unread', false)
            ->assertJsonPath('stats.unread', 0);

        $resetRes = $this->actingAs($alice)->postJson(route('admin.notifications.reset'));
        $resetRes->assertOk()->assertJsonPath('stats.total', 4)->assertJsonPath('stats.unread', 3);

        $this->actingAs($alice)->postJson(route('admin.notifications.mark_all_read'))
            ->assertOk()
            ->assertJsonPath('stats.unread', 0);

        $this->actingAs($alice)->postJson(route('admin.notifications.preferences'), [
            'toasts' => true,
            'security' => true,
            'deployments' => false,
            'billing' => true,
        ])->assertOk()->assertJsonPath('stats.active_channels', 3);

        $ids = WorkspaceNotification::where('user_id', $alice->id)->pluck('id')->all();
        $this->actingAs($alice)->postJson(route('admin.notifications.bulk'), [
            'action' => 'delete',
            'ids' => $ids,
        ])->assertOk()->assertJsonPath('stats.total', 0);
    }

    public function test_mail_system_compose_draft_send_read_attachments_and_isolation(): void
    {
        Storage::fake('public');

        $sender = User::factory()->create(['name' => 'Sender One', 'email' => 'sender@cms.test']);
        $sender->assignRole('Super Admin');

        $recipient = User::factory()->create(['name' => 'Recipient Two', 'email' => 'recipient@cms.test']);
        $recipient->assignRole('Editor');

        $this->actingAs($sender)->get(route('admin.mail.inbox'))->assertOk()->assertSee('Mail Inbox');
        $this->actingAs($sender)->get(route('admin.mail.compose'))->assertOk()->assertSee('New Message');

        // Save Draft
        $this->actingAs($sender)->post(route('admin.mail.send'), [
            'is_draft' => '1',
            'recipient_email' => $recipient->email,
            'subject' => 'Release Checklist Draft',
            'body' => 'Initial draft notes',
        ])->assertRedirect(route('admin.mail.inbox', ['folder' => 'drafts']));

        $draft = MailMessage::where('owner_id', $sender->id)->where('folder', 'drafts')->firstOrFail();

        // Send Draft with Attachment -> removes draft, creates Sent copy for sender and Inbox copy + Notification for recipient
        $att = UploadedFile::fake()->create('release-notes.txt', 10, 'text/plain');
        $this->actingAs($sender)->post(route('admin.mail.send'), [
            'is_draft' => '0',
            'draft_id' => $draft->id,
            'recipient_email' => $recipient->email,
            'subject' => 'Release Checklist Final',
            'body' => 'All systems green.',
            'label' => 'Release',
            'attachments' => [$att],
        ])->assertRedirect(route('admin.mail.inbox', ['folder' => 'sent']));

        $this->assertDatabaseMissing('mail_messages', ['id' => $draft->id]);
        $this->assertDatabaseHas('mail_messages', [
            'owner_id' => $sender->id,
            'folder' => 'sent',
            'subject' => 'Release Checklist Final',
        ]);

        $inboxCopy = MailMessage::where('owner_id', $recipient->id)
            ->where('folder', 'inbox')
            ->firstOrFail();
        $this->assertTrue($inboxCopy->is_unread);

        $this->assertDatabaseHas('workspace_notifications', [
            'user_id' => $recipient->id,
            'category' => 'Mail',
        ]);

        // Sender cannot open recipient's inbox copy
        $this->actingAs($sender)->get(route('admin.mail.read', $inboxCopy))->assertForbidden();

        // Recipient reads mail, downloads attachment, stars it, and archives it
        Auth::logout();
        $this->app['auth']->forgetGuards();

        $this->actingAs($recipient)->get(route('admin.mail.read', $inboxCopy))
            ->assertOk()
            ->assertSee('Release Checklist Final')
            ->assertSee('release-notes.txt');

        $this->assertFalse($inboxCopy->fresh()->is_unread);

        $this->actingAs($recipient)->get(route('admin.mail.attachment', [$inboxCopy, 0]))->assertOk();

        $this->actingAs($recipient)->postJson(route('admin.mail.star', $inboxCopy))
            ->assertOk()
            ->assertJson(['is_starred' => true]);

        $this->actingAs($recipient)->postJson(route('admin.mail.bulk'), [
            'target_folder' => 'archive',
            'ids' => [$inboxCopy->id],
        ])->assertOk();

        $this->assertSame('archive', $inboxCopy->fresh()->folder);
    }

    public function test_realtime_chat_live_delta_typing_indicator_presence_sse_and_badges(): void
    {
        $alice = User::factory()->create(['name' => 'Alice Real']);
        $alice->assignRole('Super Admin');

        $bob = User::factory()->create(['name' => 'Bob Real']);
        $bob->assignRole('Editor');

        $startRes = $this->actingAs($alice)->postJson(route('admin.chat.start'), [
            'recipient_id' => $bob->id,
        ])->assertOk();
        $convId = $startRes->json('thread.id');

        // Alice sends a message
        $sendRes = $this->actingAs($alice)->postJson(route('admin.chat.send', $convId), [
            'body' => 'Live ping!',
        ])->assertOk();
        $msgId = $sendRes->json('message_id');
        $this->assertFalse($sendRes->json('message.seen'));

        // Alice starts typing
        $this->actingAs($alice)->postJson(route('admin.chat.typing', $convId), [
            'typing' => true,
        ])->assertOk()->assertJson(['typing' => true]);

        // Bob checks live delta endpoint -> receives Alice's typing state, online presence, and new message
        Auth::logout();
        $this->app['auth']->forgetGuards();

        $badgesBefore = $this->actingAs($bob)->getJson(route('admin.live.badges'));
        $badgesBefore->assertOk()
            ->assertJsonPath('chat_unread', 1)
            ->assertJsonPath('workspace_notifications', 1);

        $liveRes = $this->actingAs($bob)->getJson(route('admin.chat.live', [
            'active_id' => $convId,
            'since_id' => 0,
            'mark_read' => 1,
        ]));
        $liveRes->assertOk()
            ->assertJsonPath('typing_users.0.name', 'Alice Real')
            ->assertJsonPath('new_messages.0.id', $msgId)
            ->assertJsonPath('new_messages.0.text', 'Live ping!')
            ->assertJsonPath('threads.0.status', 'online');

        // Because Bob marked read via live sync, Alice sees seen=true on her message
        Auth::logout();
        $this->app['auth']->forgetGuards();

        $aliceShow = $this->actingAs($alice)->getJson(route('admin.chat.show', $convId));
        $aliceShow->assertOk()->assertJsonPath('thread.messages.0.seen', true);

        // SSE stream endpoint responds with text/event-stream
        $sseRes = $this->actingAs($alice)->get(route('admin.chat.stream', ['active_id' => $convId]));
        $sseRes->assertOk();
        $this->assertStringStartsWith('text/event-stream', (string) $sseRes->headers->get('Content-Type'));
    }

    public function test_viewing_notifications_chat_and_mail_dismisses_header_and_sidebar_badges(): void
    {
        $sender = User::factory()->create(['name' => 'Sender User']);
        $sender->assignRole('Super Admin');

        $recipient = User::factory()->create(['name' => 'Recipient User']);
        $recipient->assignRole('Super Admin');

        // 1. Viewing /admin/notifications marks unread workspace notifications read and hides badges
        $startRes = $this->actingAs($sender)->postJson(route('admin.chat.start'), [
            'recipient_id' => $recipient->id,
        ])->assertOk();
        $convId = $startRes->json('thread.id');

        $this->actingAs($sender)->postJson(route('admin.chat.send', $convId), [
            'body' => 'Ping for notification center',
        ])->assertOk();

        Auth::logout();
        $this->app['auth']->forgetGuards();

        $this->actingAs($recipient)->getJson(route('admin.live.badges'))
            ->assertOk()
            ->assertJsonPath('workspace_notifications', 1)
            ->assertJsonPath('header_bell', 1)
            ->assertJsonPath('recent_notifications.0.title', 'New message from Sender User')
            ->assertJsonPath('recent_notifications.0.message', 'Ping for notification center')
            ->assertJsonPath('recent_notifications.0.unread', true);

        // Header bell dropdown in admin pages renders the notification details before dismissal
        $dashboardPage = $this->actingAs($recipient)->get(route('admin.chat.index'));
        $dashboardPage->assertOk()
            ->assertSee('id="headerNotificationItems"', false)
            ->assertSee('New message from Sender User')
            ->assertSee('Ping for notification center');

        $notifPage = $this->actingAs($recipient)->get(route('admin.notifications.index'));
        $notifPage->assertOk();
        $notifPage->assertSee('id="header-notification-badge" class="badge rounded-pill bg-danger position-absolute top-0 start-100 translate-middle d-none"', false);
        $notifPage->assertSee('id="sidebarNotifBadge"', false);

        $this->actingAs($recipient)->getJson(route('admin.live.badges'))
            ->assertOk()
            ->assertJsonPath('workspace_notifications', 0)
            ->assertJsonPath('header_bell', 0);

        // 2. Viewing chat via query parameter / show / live sync marks matching Chat notification read
        Auth::logout();
        $this->app['auth']->forgetGuards();

        $this->actingAs($sender)->postJson(route('admin.chat.send', $convId), [
            'body' => 'Second ping for chat view',
        ])->assertOk();

        Auth::logout();
        $this->app['auth']->forgetGuards();

        $this->actingAs($recipient)->getJson(route('admin.live.badges'))
            ->assertOk()
            ->assertJsonPath('workspace_notifications', 1);

        $this->actingAs($recipient)->get(route('admin.chat.index', ['conversation' => $convId]))->assertOk();

        $this->actingAs($recipient)->getJson(route('admin.live.badges'))
            ->assertOk()
            ->assertJsonPath('workspace_notifications', 0)
            ->assertJsonPath('chat_unread', 0)
            ->assertJsonPath('header_bell', 0);

        // 3. Viewing a mail marks matching Mail notification read
        Auth::logout();
        $this->app['auth']->forgetGuards();

        $this->actingAs($sender)->post(route('admin.mail.send'), [
            'is_draft' => '0',
            'recipient_email' => $recipient->email,
            'subject' => 'Badge Dismissal Mail',
            'body' => '<p>Checking mail badge dismissal</p>',
        ])->assertRedirect(route('admin.mail.inbox', ['folder' => 'sent']));

        $inboxMail = MailMessage::where('owner_id', $recipient->id)
            ->where('folder', 'inbox')
            ->where('subject', 'Badge Dismissal Mail')
            ->firstOrFail();

        Auth::logout();
        $this->app['auth']->forgetGuards();

        $this->actingAs($recipient)->getJson(route('admin.live.badges'))
            ->assertOk()
            ->assertJsonPath('workspace_notifications', 1)
            ->assertJsonPath('mail_inbox', 1)
            ->assertJsonPath('recent_notifications.0.title', 'New mail from Sender User')
            ->assertJsonPath('recent_notifications.0.message', 'Badge Dismissal Mail');

        $this->actingAs($recipient)->get(route('admin.mail.read', $inboxMail))->assertOk();

        $this->actingAs($recipient)->getJson(route('admin.live.badges'))
            ->assertOk()
            ->assertJsonPath('workspace_notifications', 0)
            ->assertJsonPath('mail_inbox', 0)
            ->assertJsonPath('header_bell', 0);
    }
}
