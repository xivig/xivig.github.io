<?php

namespace App\Http\Controllers;

use App\Models\Contact;
use App\Support\AuthorizesAdminPermissions;
use Illuminate\Http\Request;

class ContactController extends Controller
{
    use AuthorizesAdminPermissions;

    /**
     * Admin Index - List contact messages.
     */
    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['moderate comments', 'manage settings'], 'You do not have permission to view contact inquiries.')) {
            return $denied;
        }

        $view = $request->query('view') === 'trash' ? 'trash' : 'active';
        $messages = ($view === 'trash' ? Contact::onlyTrashed() : Contact::query())
            ->latest()
            ->paginate(20)
            ->withQueryString();
        $activeCount = Contact::count();
        $trashCount = Contact::onlyTrashed()->count();

        return view('admin.contacts.index', compact('messages', 'view', 'activeCount', 'trashCount'));
    }

    /**
     * Public - Submit contact form.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'subject' => 'nullable|string|max:255',
            'topic' => 'nullable|string|max:120',
            'team_size' => 'nullable|string|max:60',
            'message' => 'required|string|min:10',
            'captcha' => 'required|captcha',
        ], [
            'captcha.captcha' => 'Incorrect security verification code. Please try again.',
        ]);

        $subject = trim((string) $request->input('subject', ''));
        $topic = trim((string) $request->input('topic', ''));
        $teamSize = trim((string) $request->input('team_size', ''));
        if ($subject === '' && ($topic !== '' || $teamSize !== '')) {
            $subject = trim($topic . ($teamSize !== '' ? " ({$teamSize})" : ''));
        }

        Contact::create([
            'name' => $request->name,
            'email' => $request->email,
            'subject' => $subject !== '' ? $subject : null,
            'message' => $request->message,
            'ip_address' => $request->ip(),
            'status' => 'unread',
        ]);

        return back()->with('success', 'Your message has been sent successfully. We will get back to you shortly.');
    }

    /**
     * Admin - Show message details (mark as read).
     */
    public function show(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['moderate comments', 'manage settings'], 'You do not have permission to view contact inquiries.')) {
            return $denied;
        }

        $message = Contact::findOrFail($id);

        if ($message->status === 'unread') {
            $message->update(['status' => 'read']);
            $message->refresh();
        }

        $previousMessage = Contact::where('id', '>', $message->id)
            ->orderBy('id')
            ->first(['id', 'name', 'subject']);
        $nextMessage = Contact::where('id', '<', $message->id)
            ->orderByDesc('id')
            ->first(['id', 'name', 'subject']);
        $unreadCount = Contact::where('status', 'unread')->count();

        return view('admin.contacts.show', compact('message', 'previousMessage', 'nextMessage', 'unreadCount'));
    }

    /**
     * Admin - Toggle contact inquiry status between read and unread (or mark replied).
     */
    public function toggleStatus(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['moderate comments', 'manage settings'], 'You do not have permission to update contact inquiries.')) {
            return $denied;
        }

        $message = Contact::findOrFail($id);

        $requested = $request->input('status');
        if (in_array($requested, ['unread', 'read', 'replied'], true)) {
            $nextStatus = $requested;
        } else {
            $nextStatus = $message->status === 'unread' ? 'read' : 'unread';
        }

        $message->update(['status' => $nextStatus]);

        if ($request->expectsJson()) {
            return response()->json([
                'status' => 'ok',
                'message_status' => $nextStatus,
                'unread_count' => Contact::where('status', 'unread')->count(),
            ]);
        }

        $label = match ($nextStatus) {
            'unread' => 'Marked inquiry as Unread.',
            'replied' => 'Marked inquiry as Replied.',
            default => 'Marked inquiry as Read.',
        };

        return back()->with('success', $label);
    }

    /**
     * Admin - Delete contact message.
     */
    public function destroy(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['moderate comments', 'manage settings'], 'You do not have permission to delete contact inquiries.')) {
            return $denied;
        }

        $message = Contact::findOrFail($id);
        $message->delete();

        return redirect()->route('admin.contacts.index')->with('success', 'Message moved to Trash.');
    }

    /**
     * Admin - Restore trashed contact message.
     */
    public function restore(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['moderate comments', 'manage settings'], 'You do not have permission to restore contact inquiries.')) {
            return $denied;
        }

        $message = Contact::onlyTrashed()->findOrFail($id);
        $message->restore();

        return redirect()->route('admin.contacts.index', ['view' => 'trash'])->with('success', 'Contact inquiry restored.');
    }

    /**
     * Admin - Permanently delete a trashed contact message.
     */
    public function forceDelete(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['moderate comments', 'manage settings'], 'You do not have permission to permanently delete contact inquiries.')) {
            return $denied;
        }

        $message = Contact::onlyTrashed()->findOrFail($id);
        $message->forceDelete();

        return redirect()->route('admin.contacts.index', ['view' => 'trash'])->with('success', 'Contact inquiry permanently deleted.');
    }
}
