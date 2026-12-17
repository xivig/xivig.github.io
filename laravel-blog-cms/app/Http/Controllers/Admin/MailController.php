<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MailMessage;
use App\Models\User;
use App\Models\WorkspaceNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class MailController extends Controller
{
    /**
     * Render Mail Inbox / Folder view with search, label filter, and preview pane.
     */
    public function inbox(Request $request)
    {
        $user = $request->user();
        $folder = trim((string) $request->query('folder', 'inbox'));
        if (!array_key_exists($folder, MailMessage::FOLDERS)) {
            $folder = 'inbox';
        }
        $search = trim((string) $request->query('q', ''));
        $labelFilter = trim((string) $request->query('label', ''));
        $selectedId = $request->filled('open') ? (int) $request->query('open') : null;

        $query = MailMessage::where('owner_id', $user->id);

        if ($labelFilter !== '') {
            $query->where('label', $labelFilter)->whereNotIn('folder', ['trash', 'spam']);
        } elseif ($folder === 'starred') {
            $query->where('is_starred', true)->where('folder', '!=', 'trash');
        } else {
            $query->where('folder', $folder);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('subject', 'like', "%{$search}%")
                    ->orWhere('body', 'like', "%{$search}%")
                    ->orWhere('sender_name', 'like', "%{$search}%")
                    ->orWhere('sender_email', 'like', "%{$search}%")
                    ->orWhere('recipient_email', 'like', "%{$search}%");
            });
        }

        $messages = $query->latest('sent_at')->latest('id')->paginate(20)->withQueryString();
        $previewMail = $selectedId
            ? ($messages->firstWhere('id', $selectedId) ?? MailMessage::where('owner_id', $user->id)->find($selectedId))
            : $messages->first();

        $folderCounts = $this->computeFolderCounts($user->id);

        return view('admin.mail.inbox', [
            'messages' => $messages,
            'previewMail' => $previewMail,
            'folder' => $folder,
            'folderMeta' => MailMessage::FOLDERS[$folder],
            'folders' => MailMessage::FOLDERS,
            'labels' => MailMessage::LABELS,
            'folderCounts' => $folderCounts,
            'search' => $search,
            'labelFilter' => $labelFilter,
        ]);
    }

    /**
     * Render Compose Mail view (supports reply/forward prefill or editing an existing draft).
     */
    public function compose(Request $request)
    {
        $user = $request->user();
        $draft = null;
        if ($request->filled('draft_id')) {
            $draft = MailMessage::where('owner_id', $user->id)
                ->where('folder', 'drafts')
                ->find($request->query('draft_id'));
        }

        $to = $draft?->recipient_email ?? (string) $request->query('to', '');
        $subject = $draft?->subject ?? (string) $request->query('subject', '');
        $body = $draft?->body ?? (string) $request->query('body', '');
        $label = $draft?->label ?? (string) $request->query('label', '');

        $contacts = User::where('id', '!=', $user->id)->orderBy('name')->get(['id', 'name', 'email']);

        return view('admin.mail.compose', [
            'draft' => $draft,
            'prefillTo' => $to,
            'prefillSubject' => $subject,
            'prefillBody' => $body,
            'prefillLabel' => $label,
            'contacts' => $contacts,
            'folders' => MailMessage::FOLDERS,
            'labels' => MailMessage::LABELS,
            'folderCounts' => $this->computeFolderCounts($user->id),
        ]);
    }

    /**
     * Render full Mail Reader view for a single message owned by the user.
     */
    public function read(Request $request, MailMessage $mail)
    {
        $this->authorizeMailOwner($request->user(), $mail);

        if ($mail->is_unread) {
            $mail->update(['is_unread' => false]);
        }

        if (\Illuminate\Support\Facades\Schema::hasTable('workspace_notifications')) {
            WorkspaceNotification::where('user_id', $request->user()->id)
                ->whereNull('read_at')
                ->where('category', 'Mail')
                ->where(function ($q) use ($mail) {
                    $q->where('action_url', route('admin.mail.read', $mail))
                        ->orWhere('action_url', route('admin.mail.inbox'))
                        ->orWhereNull('action_url');
                })
                ->update(['read_at' => now()]);
        }

        return view('admin.mail.read', [
            'mail' => $mail,
            'folders' => MailMessage::FOLDERS,
            'labels' => MailMessage::LABELS,
            'folderCounts' => $this->computeFolderCounts($request->user()->id),
        ]);
    }

    /**
     * Send a message (delivers to internal recipient mailbox + dispatches Laravel Mail) or save as draft.
     */
    public function send(Request $request)
    {
        $user = $request->user();
        $isDraft = $request->boolean('is_draft');

        $validated = $request->validate([
            'recipient_email' => [$isDraft ? 'nullable' : 'required', 'email', 'max:255'],
            'subject' => [$isDraft ? 'nullable' : 'required', 'string', 'max:255'],
            'body' => ['nullable', 'string', 'max:20000'],
            'label' => ['nullable', 'string', 'max:60'],
            'draft_id' => ['nullable', 'integer'],
            'attachments' => ['nullable', 'array', 'max:5'],
            'attachments.*' => ['file', 'max:10240'],
        ]);

        $attachments = [];
        if ($request->hasFile('attachments')) {
            foreach ($request->file('attachments') as $file) {
                $storedName = Str::uuid()->toString() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $file->getClientOriginalName());
                $path = $file->storeAs('mail-attachments', $storedName, 'public');
                $attachments[] = [
                    'name' => $file->getClientOriginalName(),
                    'path' => $path,
                    'size_kb' => max(1, (int) round($file->getSize() / 1024)),
                    'mime' => $file->getClientMimeType() ?: 'application/octet-stream',
                ];
            }
        }

        $subject = trim((string) ($validated['subject'] ?? '')) ?: 'Draft Message';
        $recipientEmail = trim((string) ($validated['recipient_email'] ?? ''));
        $body = (string) ($validated['body'] ?? '');
        $label = trim((string) ($validated['label'] ?? '')) ?: null;

        if ($isDraft) {
            $draft = null;
            if (!empty($validated['draft_id'])) {
                $draft = MailMessage::where('owner_id', $user->id)
                    ->where('folder', 'drafts')
                    ->find($validated['draft_id']);
            }

            if ($draft) {
                $draft->update([
                    'recipient_email' => $recipientEmail ?: null,
                    'subject' => $subject,
                    'body' => $body,
                    'label' => $label,
                    'attachments_json' => !empty($attachments) ? array_merge($draft->attachments_json ?? [], $attachments) : $draft->attachments_json,
                ]);
            } else {
                $draft = MailMessage::create([
                    'owner_id' => $user->id,
                    'sender_id' => $user->id,
                    'sender_name' => $user->name,
                    'sender_email' => $user->email,
                    'recipient_email' => $recipientEmail ?: null,
                    'subject' => $subject,
                    'body' => $body,
                    'folder' => 'drafts',
                    'label' => $label,
                    'is_unread' => false,
                    'attachments_json' => $attachments,
                ]);
            }

            return redirect()
                ->route('admin.mail.inbox', ['folder' => 'drafts'])
                ->with('success', 'Saved message to Drafts.');
        }

        DB::transaction(function () use ($user, $recipientEmail, $subject, $body, $label, $attachments, $validated) {
            if (!empty($validated['draft_id'])) {
                MailMessage::where('owner_id', $user->id)
                    ->where('folder', 'drafts')
                    ->where('id', $validated['draft_id'])
                    ->delete();
            }

            // Save sender's Sent copy
            MailMessage::create([
                'owner_id' => $user->id,
                'sender_id' => $user->id,
                'sender_name' => $user->name,
                'sender_email' => $user->email,
                'recipient_email' => $recipientEmail,
                'subject' => $subject,
                'body' => $body,
                'folder' => 'sent',
                'label' => $label,
                'is_unread' => false,
                'attachments_json' => $attachments,
                'sent_at' => now(),
            ]);

            // Deliver directly into recipient's workspace inbox if recipient is a registered user
            $recipientUser = User::where('email', $recipientEmail)->first();
            if ($recipientUser) {
                $delivered = MailMessage::create([
                    'owner_id' => $recipientUser->id,
                    'sender_id' => $user->id,
                    'sender_name' => $user->name,
                    'sender_email' => $user->email,
                    'recipient_email' => $recipientEmail,
                    'subject' => $subject,
                    'body' => $body,
                    'folder' => 'inbox',
                    'label' => $label,
                    'is_unread' => true,
                    'attachments_json' => $attachments,
                    'sent_at' => now(),
                ]);

                WorkspaceNotification::dispatchForUser($recipientUser->id, [
                    'title' => "New mail from {$user->name}",
                    'message' => $subject,
                    'category' => 'Mail',
                    'severity' => 'info',
                    'icon' => 'bi-envelope-fill',
                    'action_url' => route('admin.mail.read', $delivered),
                ]);
            }
        });

        // Dispatch outbound email via configured Laravel mailer without failing if local mailer is log/array
        try {
            Mail::raw($body, function ($message) use ($recipientEmail, $subject, $user) {
                $message->to($recipientEmail)
                    ->subject($subject)
                    ->replyTo($user->email, $user->name);
            });
        } catch (\Throwable $e) {
            // Internal workspace delivery already succeeded; ignore transport errors in offline/dev setups
        }

        return redirect()
            ->route('admin.mail.inbox', ['folder' => 'sent'])
            ->with('success', "Message sent to {$recipientEmail}.");
    }

    /**
     * Toggle starred state on a message.
     */
    public function toggleStar(Request $request, MailMessage $mail)
    {
        $this->authorizeMailOwner($request->user(), $mail);

        $mail->is_starred = !$mail->is_starred;
        $mail->save();

        if ($request->expectsJson()) {
            return response()->json([
                'status' => 'ok',
                'is_starred' => $mail->is_starred,
                'folder_counts' => $this->computeFolderCounts($request->user()->id),
            ]);
        }

        return back();
    }

    /**
     * Toggle unread/read state on a message.
     */
    public function toggleRead(Request $request, MailMessage $mail)
    {
        $this->authorizeMailOwner($request->user(), $mail);

        $mail->is_unread = !$mail->is_unread;
        $mail->save();

        if ($request->expectsJson()) {
            return response()->json([
                'status' => 'ok',
                'is_unread' => $mail->is_unread,
                'folder_counts' => $this->computeFolderCounts($request->user()->id),
            ]);
        }

        return back();
    }

    /**
     * Move selected messages to a target folder or permanently delete from trash.
     */
    public function bulkMove(Request $request)
    {
        $user = $request->user();
        $validated = $request->validate([
            'target_folder' => ['required', 'in:inbox,archive,spam,trash,delete_forever'],
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer'],
        ]);

        $query = MailMessage::where('owner_id', $user->id)
            ->whereIn('id', $validated['ids']);

        if ($validated['target_folder'] === 'delete_forever') {
            $count = $query->delete();
            $msg = "Permanently deleted {$count} message(s).";
        } else {
            $count = $query->update(['folder' => $validated['target_folder']]);
            $label = MailMessage::FOLDERS[$validated['target_folder']]['label'] ?? ucfirst($validated['target_folder']);
            $msg = "Moved {$count} message(s) to {$label}.";
        }

        if ($request->expectsJson()) {
            return response()->json([
                'status' => 'ok',
                'message' => $msg,
                'folder_counts' => $this->computeFolderCounts($user->id),
            ]);
        }

        return back()->with('success', $msg);
    }

    /**
     * Download an attachment from a mail message owned by the user.
     */
    public function downloadAttachment(Request $request, MailMessage $mail, int $index)
    {
        $this->authorizeMailOwner($request->user(), $mail);

        $attachments = $mail->attachments_json ?? [];
        $fileMeta = $attachments[$index] ?? null;

        if (!$fileMeta || empty($fileMeta['path']) || !Storage::disk('public')->exists($fileMeta['path'])) {
            abort(404, 'Attachment not found.');
        }

        $contents = Storage::disk('public')->get($fileMeta['path']);

        return response($contents, 200, [
            'Content-Type' => $fileMeta['mime'] ?? 'application/octet-stream',
            'Content-Disposition' => 'attachment; filename="' . addslashes($fileMeta['name'] ?? 'attachment') . '"',
        ]);
    }

    protected function authorizeMailOwner(User $user, MailMessage $mail): void
    {
        if ($mail->owner_id !== $user->id) {
            abort(403, 'You do not have access to this mailbox message.');
        }
    }

    protected function computeFolderCounts(int $ownerId): array
    {
        $all = MailMessage::where('owner_id', $ownerId)->get(['folder', 'is_unread', 'is_starred']);

        return [
            'inbox' => $all->where('folder', 'inbox')->where('is_unread', true)->count(),
            'starred' => $all->where('is_starred', true)->where('folder', '!=', 'trash')->count(),
            'sent' => $all->where('folder', 'sent')->count(),
            'drafts' => $all->where('folder', 'drafts')->count(),
            'archive' => $all->where('folder', 'archive')->count(),
            'spam' => $all->where('folder', 'spam')->count(),
            'trash' => $all->where('folder', 'trash')->count(),
        ];
    }
}
