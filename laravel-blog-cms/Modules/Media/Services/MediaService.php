<?php

namespace Modules\Media\Services;

use Modules\Media\Models\Media;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\ImageManager;
use Intervention\Image\Drivers\Gd\Driver;
use Intervention\Image\Format;

class MediaService
{
    protected ImageManager $imageManager;

    public function __construct()
    {
        $this->imageManager = new ImageManager(new Driver());
    }

    /**
     * Store and process uploaded file.
     */
    public function upload(UploadedFile $file, $folderId = null, $userId = null, string $visibility = 'public'): Media
    {
        $uuid = (string) Str::uuid();
        $normalizedVisibility = $visibility === 'private' ? 'private' : 'public';
        $disk = $normalizedVisibility === 'private' ? 'local' : 'public';
        $processed = $this->processUploadedBytes($file, $uuid, $disk);

        return Media::create([
            'uuid' => $uuid,
            'filename' => $processed['filename'],
            'original_name' => $processed['original_name'],
            'disk' => $disk,
            'path' => $processed['path'],
            'mime_type' => $processed['mime_type'],
            'extension' => $processed['extension'],
            'size' => $processed['size'],
            'file_hash' => $processed['file_hash'],
            'width' => $processed['width'],
            'height' => $processed['height'],
            'variants' => $processed['variants'],
            'focal_point' => '50,50',
            'alt_text' => Media::suggestAltText($processed['original_name']),
            'uploaded_by' => $userId ?? auth()->id(),
            'folder_id' => $folderId,
            'visibility' => $normalizedVisibility,
        ]);
    }

    /**
     * Transition a media asset between public and private storage disks cleanly.
     */
    public function setVisibility(Media $media, string $visibility): Media
    {
        $targetVisibility = $visibility === 'private' ? 'private' : 'public';
        $targetDisk = $targetVisibility === 'private' ? 'local' : 'public';
        $currentDisk = $media->disk ?: 'public';

        if ($currentDisk !== $targetDisk && $media->path && Storage::disk($currentDisk)->exists($media->path)) {
            $bytes = Storage::disk($currentDisk)->get($media->path);
            Storage::disk($targetDisk)->put($media->path, $bytes);
            Storage::disk($currentDisk)->delete($media->path);

            foreach ((array) ($media->variants ?? []) as $variantPath) {
                if (is_string($variantPath) && Storage::disk($currentDisk)->exists($variantPath)) {
                    Storage::disk($targetDisk)->put($variantPath, Storage::disk($currentDisk)->get($variantPath));
                    Storage::disk($currentDisk)->delete($variantPath);
                }
            }
        }

        $media->update([
            'disk' => $targetDisk,
            'visibility' => $targetVisibility,
        ]);

        return $media->fresh();
    }

    /**
     * Replace an existing raster Media asset with a newly cropped/edited image file.
     */
    public function replaceImage(Media $media, UploadedFile $file): Media
    {
        $disk = $media->disk ?: 'public';
        $oldPath = $media->path;
        $fileId = (string) Str::uuid();
        $processed = $this->processUploadedBytes($file, $fileId, $disk);

        $media->update([
            'filename' => $processed['filename'],
            'path' => $processed['path'],
            'mime_type' => $processed['mime_type'],
            'extension' => $processed['extension'],
            'size' => $processed['size'],
            'width' => $processed['width'],
            'height' => $processed['height'],
        ]);

        if ($oldPath && $oldPath !== $processed['path'] && Storage::disk($disk)->exists($oldPath)) {
            Storage::disk($disk)->delete($oldPath);
        }

        return $media->fresh();
    }

    /**
     * Validate, optionally optimize raster images to WebP, and write bytes to storage.
     */
    protected function processUploadedBytes(UploadedFile $file, string $targetBaseName, string $disk): array
    {
        $originalName = $file->getClientOriginalName();
        $extension = strtolower($file->getClientOriginalExtension() ?: 'bin');

        if (in_array($extension, ['svg', 'svgz', 'html', 'htm', 'xhtml', 'js', 'mjs', 'php', 'phtml', 'phar', 'exe', 'bat', 'cmd', 'sh', 'xml', 'swf'], true)) {
            throw new \InvalidArgumentException("Executable or active script file type '.{$extension}' is not permitted.");
        }

        $rawBytes = @file_get_contents($file->getPathname());
        if ($rawBytes === false) {
            throw new \RuntimeException('Unable to read uploaded file contents.');
        }
        $finfoMime = class_exists(\finfo::class) ? (new \finfo(FILEINFO_MIME_TYPE))->buffer($rawBytes) : false;
        $mimeType = $finfoMime ?: ($file->getClientMimeType() ?: 'application/octet-stream');
        $size = strlen($rawBytes);
        $fileHash = hash('sha256', $rawBytes);
        $variants = [];

        $width = null;
        $height = null;

        // Check if file is raster image and can be processed to WebP
        if (str_starts_with($mimeType, 'image/') && in_array($extension, ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif'])) {
            try {
                $filename = $targetBaseName . '.webp';
                $path = 'uploads/' . $filename;

                // Process image from binary string using Intervention v4
                $image = $this->imageManager->decodeBinary($rawBytes);

                // Auto-scale to max width 1920 to keep size low
                if ($image->width() > 1920) {
                    $image->scaleDown(width: 1920);
                }

                $width = $image->width();
                $height = $image->height();

                // Encode to webp with 85% quality
                $encoded = (string) $image->encodeUsingFormat(Format::WEBP, quality: 85);

                // Put file in storage
                Storage::disk($disk)->put($path, $encoded);

                // Generate responsive WebP variants (thumb 320px, medium 768px)
                foreach (['thumb' => 320, 'medium' => 768] as $variantKey => $maxWidth) {
                    try {
                        $variantImage = $this->imageManager->decodeBinary($rawBytes);
                        if ($variantImage->width() > $maxWidth) {
                            $variantImage->scaleDown(width: $maxWidth);
                        }
                        $variantPath = "uploads/variants/{$targetBaseName}_{$variantKey}.webp";
                        $variantEncoded = (string) $variantImage->encodeUsingFormat(Format::WEBP, quality: 80);
                        Storage::disk($disk)->put($variantPath, $variantEncoded);
                        $variants[$variantKey] = $variantPath;
                    } catch (\Throwable) {
                        // Variant creation is best-effort.
                    }
                }

                $mimeType = 'image/webp';
                $extension = 'webp';
                $size = strlen($encoded);
            } catch (\Throwable $e) {
                // Fallback to storing raw file if WebP conversion is unsupported for this image
                $filename = $targetBaseName . '.' . $extension;
                $path = 'uploads/' . $filename;
                Storage::disk($disk)->put($path, $rawBytes);
            }
        } else {
            // Non-image or non-raster uploads
            $filename = $targetBaseName . '.' . $extension;
            $path = 'uploads/' . $filename;
            Storage::disk($disk)->put($path, $rawBytes);
        }

        return [
            'filename' => $filename,
            'original_name' => $originalName,
            'path' => $path,
            'mime_type' => $mimeType,
            'extension' => $extension,
            'size' => $size,
            'file_hash' => $fileHash,
            'width' => $width,
            'height' => $height,
            'variants' => $variants ?: null,
        ];
    }
}
