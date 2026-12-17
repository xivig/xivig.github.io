<?php

namespace Modules\Comment\Controllers;

use App\Http\Controllers\Controller;
use App\Support\AuthorizesAdminPermissions;
use Illuminate\Http\Request;
use Modules\Blog\Models\Post;
use Modules\Comment\Models\Comment;
use Modules\Comment\Models\CommentReaction;
use Modules\Comment\Services\CommentSpamDetector;
use Illuminate\Support\Facades\Auth;

class CommentController extends Controller
{
    use AuthorizesAdminPermissions;

    /**
     * Admin Index - Moderation Queue.
     */
    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage comments', 'moderate comments'], 'You do not have permission to moderate comments.')) {
            return $denied;
        }

        $query = Comment::with(['post', 'user'])->latest();

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $queueCounts = [
            'all' => Comment::count(),
            'pending' => Comment::where('status', 'pending')->count(),
            'approved' => Comment::where('status', 'approved')->count(),
            'spam' => Comment::where('status', 'spam')->count(),
        ];

        $comments = $query->paginate(20)->withQueryString();
        return view('admin.comments.index', compact('comments', 'queueCounts'));
    }

    /**
     * Frontend - Store comment on a post (registered/authenticated users only).
     */
    public function store(Request $request)
    {
        $userId = Auth::id();
        if (!$userId) {
            return redirect()->route('login')->with('error', 'Only registered users can post comments. Please sign in.');
        }

        $request->validate([
            'post_id' => 'required|exists:posts,id',
            'parent_id' => 'nullable|exists:comments,id',
            'content' => 'required|string|min:1|max:2000',
        ]);

        $post = Post::where('id', $request->post_id)
            ->where('status', 'published')
            ->where('visibility', 'public')
            ->whereNull('deleted_at')
            ->first();

        if (!$post || !$post->allow_comments) {
            return back()->with('error', 'Comments are disabled or unavailable for this article.');
        }

        if ($request->filled('parent_id')) {
            $parentComment = Comment::where('id', $request->parent_id)
                ->where('post_id', $post->id)
                ->first();
            if (!$parentComment) {
                return back()->with('error', 'Invalid parent comment reference.');
            }
        }

        $canModerate = $this->userHasAdminAccess($request, ['moderate comments']);
        $spamAnalysis = app(CommentSpamDetector::class)->analyze(
            (string) $request->content,
            $request->ip(),
            $userId
        );

        $status = $spamAnalysis['is_spam']
            ? 'spam'
            : (($canModerate && $spamAnalysis['score'] < 30) ? 'approved' : 'pending');

        Comment::create([
            'post_id' => $post->id,
            'parent_id' => $request->parent_id,
            'user_id' => $userId,
            'guest_name' => null,
            'guest_email' => null,
            'content' => $request->content,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'status' => $status,
            'spam_score' => $spamAnalysis['score'],
            'spam_reasons' => $spamAnalysis['reasons'],
            'approved_by' => $status === 'approved' ? $userId : null,
            'approved_at' => $status === 'approved' ? now() : null,
        ]);

        $msg = match ($status) {
            'approved' => 'Comment posted successfully.',
            'spam' => 'Comment flagged for automated spam review.',
            default => 'Comment submitted and awaiting moderation review.',
        };

        return back()->with('success', $msg);
    }

    /**
     * Admin - Approve Comment.
     */
    public function approve(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['moderate comments', 'manage comments'], 'You do not have permission to approve comments.')) {
            return $denied;
        }

        $comment = Comment::findOrFail($id);
        $comment->update([
            'status' => 'approved',
            'approved_by' => auth()->id(),
            'approved_at' => now(),
        ]);

        return back()->with('success', 'Comment approved successfully.');
    }

    /**
     * Admin - Mark Comment as Spam.
     */
    public function markSpam(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['moderate comments', 'manage comments'], 'You do not have permission to mark comments as spam.')) {
            return $denied;
        }

        $comment = Comment::findOrFail($id);
        $comment->update([
            'status' => 'spam',
        ]);

        return back()->with('success', 'Comment marked as spam.');
    }

    /**
     * Admin - Delete Comment.
     */
    public function destroy(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['moderate comments', 'manage comments'], 'You do not have permission to delete comments.')) {
            return $denied;
        }

        $comment = Comment::findOrFail($id);
        $comment->delete();

        return back()->with('success', 'Comment deleted successfully.');
    }

    /**
     * Frontend/AJAX - Like/Dislike reaction.
     */
    public function react(Request $request, $id)
    {
        $request->validate([
            'type' => 'required|in:like,dislike'
        ]);

        $comment = Comment::findOrFail($id);
        $userId = Auth::id();

        if (!$userId) {
            return response()->json(['success' => false, 'message' => 'Unauthenticated.'], 401);
        }

        try {
            $reaction = CommentReaction::where('comment_id', $id)
                                       ->where('user_id', $userId)
                                       ->first();

            if ($reaction) {
                if ($reaction->type === $request->type) {
                    // Toggle reaction off
                    $reaction->delete();
                    $comment->decrement($request->type . 's');
                } else {
                    // Change reaction type
                    $oldType = $reaction->type;
                    $reaction->update(['type' => $request->type]);
                    $comment->decrement($oldType . 's');
                    $comment->increment($request->type . 's');
                }
            } else {
                // Create new reaction
                CommentReaction::create([
                    'comment_id' => $id,
                    'user_id' => $userId,
                    'type' => $request->type
                ]);
                $comment->increment($request->type . 's');
            }

            return response()->json([
                'success' => true,
                'likes' => $comment->likes,
                'dislikes' => $comment->dislikes
            ]);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }

    /**
     * Handle bulk actions for comments.
     */
    public function bulk(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['moderate comments', 'manage comments'], 'You do not have permission to bulk moderate comments.')) {
            return $denied;
        }

        $action = $request->input('action');
        $commentIds = $request->input('comment_ids', []);

        if (empty($commentIds)) {
            return back()->with('error', 'No comments selected.');
        }

        $comments = Comment::whereIn('id', $commentIds)->get();

        switch ($action) {
            case 'approve':
                foreach ($comments as $comment) {
                    $comment->update([
                        'status' => 'approved',
                        'approved_by' => auth()->id(),
                        'approved_at' => now(),
                    ]);
                }
                $msg = 'Selected comments approved successfully.';
                break;

            case 'spam':
                foreach ($comments as $comment) {
                    $comment->update(['status' => 'spam']);
                }
                $msg = 'Selected comments marked as spam.';
                break;

            case 'delete':
                foreach ($comments as $comment) {
                    $comment->delete();
                }
                $msg = 'Selected comments deleted successfully.';
                break;

            default:
                return back()->with('error', 'Invalid bulk action.');
        }

        return back()->with('success', $msg);
    }
}
