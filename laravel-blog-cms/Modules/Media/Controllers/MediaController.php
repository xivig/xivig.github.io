<?php

namespace Modules\Media\Controllers;

use App\Http\Controllers\Controller;
use App\Support\AuthorizesAdminPermissions;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Modules\Media\Models\Media;
use Modules\Media\Models\MediaFolder;
use Modules\Media\Services\MediaService;
use Illuminate\Support\Facades\Storage;

class MediaController extends Controller
{
    use AuthorizesAdminPermissions;

    protected MediaService $mediaService;

    public function __construct(MediaService $mediaService)
    {
        $this->mediaService = $mediaService;
    }

    /**
     * Display a listing of media assets and folders.
     */
    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to manage media.')) {
            return $denied;
        }

        $view = $request->query('view') === 'trash' ? 'trash' : 'active';
        $folderId = $view === 'trash' ? null : $request->query('folder_id');
        $currentFolder = null;

        if ($folderId) {
            $currentFolder = MediaFolder::with('parent')->findOrFail($folderId);
        }

        // Fetch folders in current directory
        $folders = $view === 'trash'
            ? collect()
            : MediaFolder::where('parent_id', $folderId)->orderBy('name')->get();

        // Fetch media in current directory or Trash
        $media = ($view === 'trash'
            ? Media::onlyTrashed()
            : Media::where('folder_id', $folderId))
            ->latest()
            ->paginate(24)
            ->withQueryString();

        // All folders for moving files or directory dropdown
        $allFolders = MediaFolder::orderBy('name')->get();
        $activeMediaCount = Media::count();
        $trashMediaCount = Media::onlyTrashed()->count();

        return view('admin.media.index', compact(
            'media',
            'folders',
            'currentFolder',
            'allFolders',
            'view',
            'activeMediaCount',
            'trashMediaCount'
        ));
    }

    /**
     * Display the dedicated Elite Image Cropper Studio workspace.
     */
    public function cropper(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media', 'create posts', 'edit posts', 'edit any posts', 'manage pages'], 'You do not have permission to access the Image Cropper Studio.')) {
            return $denied;
        }

        $selectedMedia = null;
        if ($request->filled('media_id')) {
            $candidate = Media::find($request->query('media_id'));
            if ($candidate && $candidate->is_image) {
                $selectedMedia = $candidate;
            }
        }

        $recentImages = Media::where('mime_type', 'like', 'image/%')
            ->latest()
            ->limit(24)
            ->get();

        $canManageMedia = $this->userHasAdminAccess($request, ['manage media']);

        return view('admin.media.cropper', compact('selectedMedia', 'recentImages', 'canManageMedia'));
    }

    /**
     * JSON gallery endpoint for post editor & image picker modals.
     */
    public function gallery(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media', 'create posts', 'edit posts', 'edit any posts', 'manage pages'], 'You do not have permission to browse the media gallery.')) {
            return $denied;
        }

        $query = Media::latest();

        if ($request->query('type') === 'image') {
            $query->where('mime_type', 'like', 'image/%');
        }

        if ($request->filled('search')) {
            $search = $request->query('search');
            $query->where('original_name', 'like', "%{$search}%");
        }

        $items = $query->limit(60)->get();

        return response()->json([
            'success' => true,
            'items' => $items,
        ]);
    }

    /**
     * Upload a new media asset (supports single `file` or multi `files[]`, AJAX & standard POST).
     */
    public function store(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to upload media files.')) {
            return $denied;
        }

        $allowedMimes = 'jpg,jpeg,png,gif,webp,avif,pdf,txt,csv,doc,docx,xls,xlsx,zip,mp4,webm,mp3';

        if ($request->hasFile('files')) {
            $request->validate([
                'files' => 'required|array',
                'files.*' => "file|mimes:{$allowedMimes}|max:20480",
                'folder_id' => 'nullable|exists:media_folders,id',
                'visibility' => 'nullable|in:public,private',
            ]);
            $uploadedFiles = $request->file('files');
        } else {
            $request->validate([
                'file' => "required|file|mimes:{$allowedMimes}|max:20480", // Max 20MB
                'folder_id' => 'nullable|exists:media_folders,id',
                'visibility' => 'nullable|in:public,private',
            ]);
            $uploadedFiles = [$request->file('file')];
        }

        $visibility = $request->input('visibility', 'public') === 'private' ? 'private' : 'public';

        try {
            $created = [];
            $duplicates = [];
            foreach ($uploadedFiles as $uploadedFile) {
                $existingHash = @hash_file('sha256', $uploadedFile->getPathname());
                $dup = $existingHash ? Media::where('file_hash', $existingHash)->first() : null;

                $saved = $this->mediaService->upload(
                    $uploadedFile,
                    $request->input('folder_id'),
                    $request->user()?->id,
                    $visibility
                );
                $created[] = $saved;
                if ($dup) {
                    $duplicates[] = [
                        'uploaded_id' => $saved->id,
                        'duplicate_of_id' => $dup->id,
                        'original_name' => $dup->original_name,
                    ];
                }
            }

            $first = $created[0] ?? null;

            if ($request->expectsJson() || $request->ajax()) {
                return response()->json([
                    'success' => true,
                    'media' => $first,
                    'items' => $created,
                    'duplicates' => $duplicates,
                    'location' => $first?->url,
                ]);
            }

            return back()->with('success', count($created) . ' file(s) uploaded successfully.');
        } catch (\Exception $e) {
            if ($request->expectsJson() || $request->ajax()) {
                return response()->json([
                    'success' => false,
                    'message' => $e->getMessage()
                ], 500);
            }

            return back()->with('error', 'Upload failed: ' . $e->getMessage());
        }
    }

    /**
     * Save a cropped replacement (or cropped copy) of an existing image asset.
     */
    public function crop(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to crop media files.')) {
            return $denied;
        }

        $media = Media::findOrFail($id);

        if (!$media->is_image) {
            return response()->json([
                'success' => false,
                'message' => 'Only image assets can be cropped.',
            ], 422);
        }

        $request->validate([
            'file' => 'required|file|image|mimes:jpg,jpeg,png,webp|max:20480',
            'mode' => 'nullable|in:replace,copy',
        ]);

        try {
            $mode = $request->input('mode', 'copy');
            if ($mode === 'replace') {
                $updated = $this->mediaService->replaceImage($media, $request->file('file'));
            } else {
                $updated = $this->mediaService->upload($request->file('file'), $media->folder_id, $request->user()?->id);
            }

            return response()->json([
                'success' => true,
                'mode' => $mode,
                'media' => $updated,
                'location' => $updated->url,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Update SEO alt text, caption, and description metadata for a media asset.
     */
    public function updateMetadata(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to edit media metadata.')) {
            return $denied;
        }

        $media = Media::findOrFail($id);

        $validated = $request->validate([
            'alt_text' => ['nullable', 'string', 'max:255'],
            'caption' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'focal_point' => ['nullable', 'string', 'regex:/^(?:100|[1-9]?\d),(?:100|[1-9]?\d)$/'],
            'visibility' => ['nullable', 'in:public,private'],
        ]);

        $media->update([
            'alt_text' => filled($validated['alt_text'] ?? null) ? trim((string) $validated['alt_text']) : null,
            'caption' => filled($validated['caption'] ?? null) ? trim((string) $validated['caption']) : null,
            'description' => filled($validated['description'] ?? null) ? trim((string) $validated['description']) : null,
            'focal_point' => $validated['focal_point'] ?? ($media->focal_point ?: '50,50'),
        ]);

        if (!empty($validated['visibility'])) {
            $this->mediaService->setVisibility($media, $validated['visibility']);
        }

        $fresh = $media->fresh();

        if ($request->expectsJson() || $request->ajax()) {
            return response()->json([
                'success' => true,
                'message' => 'Asset metadata saved.',
                'media' => $fresh,
            ]);
        }

        return back()->with('success', 'Asset metadata updated.');
    }

    /**
     * Detect orphaned media assets not referenced across posts, pages, or galleries.
     */
    public function orphaned(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to audit orphaned media.')) {
            return $denied;
        }

        $postRefs = \Illuminate\Support\Facades\DB::table('posts')->select(['featured_image', 'content'])->get();
        $pageRefs = \Illuminate\Support\Facades\DB::table('pages')->select(['featured_image', 'content_json'])->get();
        $galleryRefs = \Illuminate\Support\Facades\Schema::hasTable('galleries')
            ? \Illuminate\Support\Facades\DB::table('galleries')->pluck('cover_image')->all()
            : [];
        $galleryItemRefs = \Illuminate\Support\Facades\Schema::hasTable('gallery_items')
            ? \Illuminate\Support\Facades\DB::table('gallery_items')->pluck('image_path')->all()
            : [];

        $corpus = implode("\n", array_filter([
            ...$postRefs->pluck('featured_image')->all(),
            ...$postRefs->pluck('content')->all(),
            ...$pageRefs->pluck('featured_image')->all(),
            ...$pageRefs->pluck('content_json')->all(),
            ...$galleryRefs,
            ...$galleryItemRefs,
        ]));

        $orphans = Media::latest()->get()->filter(function (Media $item) use ($corpus) {
            return !str_contains($corpus, (string) $item->path) && !str_contains($corpus, (string) $item->uuid);
        })->values();

        return response()->json([
            'success' => true,
            'count' => $orphans->count(),
            'items' => $orphans->take(100),
        ]);
    }

    /**
     * Serve private (or any authorized) media asset cleanly through the authorized controller.
     */
    public function download(Request $request, string $uuid)
    {
        $media = Media::where('uuid', $uuid)->firstOrFail();

        if (!Gate::forUser($request->user())->allows('view', $media)) {
            abort(403, 'You do not have permission to access this private media asset.');
        }

        $disk = $media->disk ?: 'public';
        if (!Storage::disk($disk)->exists($media->path)) {
            abort(404);
        }

        $safeInline = str_starts_with((string) $media->mime_type, 'image/')
            || in_array((string) $media->mime_type, ['application/pdf', 'video/mp4', 'video/webm', 'audio/mpeg'], true);

        $headers = [
            'Content-Type' => $media->mime_type ?: 'application/octet-stream',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => $media->visibility === 'private' ? 'private, no-store' : 'public, max-age=31536000',
        ];

        $disposition = $safeInline ? 'inline' : 'attachment';

        return Storage::disk($disk)->response($media->path, $media->original_name, $headers, $disposition);
    }

    /**
     * Create a new folder.
     */
    public function createFolder(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to create media folders.')) {
            return $denied;
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'parent_id' => 'nullable|exists:media_folders,id',
        ]);

        MediaFolder::create([
            'name' => $request->name,
            'parent_id' => $request->parent_id,
        ]);

        return back()->with('success', 'Folder created successfully.');
    }

    /**
     * Soft-delete a media asset to Trash (preserves file on disk until permanent deletion).
     */
    public function destroy(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to delete media files.')) {
            return $denied;
        }

        $media = Media::findOrFail($id);
        $media->delete();

        return back()->with('success', 'Media file moved to Trash.');
    }

    /**
     * Restore a soft-deleted media asset from Trash.
     */
    public function restore(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to restore media files.')) {
            return $denied;
        }

        $media = Media::onlyTrashed()->findOrFail($id);
        $media->restore();

        return redirect()->route('admin.media.index', ['view' => 'trash'])
            ->with('success', 'Media file restored successfully.');
    }

    /**
     * Permanently delete a trashed media asset and remove its physical file from storage.
     */
    public function forceDelete(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to permanently delete media files.')) {
            return $denied;
        }

        $media = Media::onlyTrashed()->findOrFail($id);

        if (Storage::disk($media->disk)->exists($media->path)) {
            Storage::disk($media->disk)->delete($media->path);
        }
        foreach ((array) ($media->variants ?? []) as $variantPath) {
            if (is_string($variantPath) && Storage::disk($media->disk)->exists($variantPath)) {
                Storage::disk($media->disk)->delete($variantPath);
            }
        }

        $media->forceDelete();

        return redirect()->route('admin.media.index', ['view' => 'trash'])
            ->with('success', 'Media file permanently deleted.');
    }

    /**
     * Delete a folder and move its files cleanly to Trash.
     */
    public function destroyFolder(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage media'], 'You do not have permission to delete media folders.')) {
            return $denied;
        }

        $folder = MediaFolder::findOrFail($id);

        $allMedia = Media::where('folder_id', $id)->get();
        foreach ($allMedia as $media) {
            $media->update(['folder_id' => null]);
            $media->delete();
        }

        $folder->delete();

        return back()->with('success', 'Folder deleted and its files moved to Trash.');
    }
}
