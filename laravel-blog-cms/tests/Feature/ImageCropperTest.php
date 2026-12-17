<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Modules\Media\Models\Media;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ImageCropperTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $manageMedia = Permission::firstOrCreate(['name' => 'manage media', 'guard_name' => 'web']);
        $createPosts = Permission::firstOrCreate(['name' => 'create posts', 'guard_name' => 'web']);
        $manageSettings = Permission::firstOrCreate(['name' => 'manage settings', 'guard_name' => 'web']);

        $superAdmin = Role::firstOrCreate(['name' => 'Super Admin', 'guard_name' => 'web']);
        $superAdmin->givePermissionTo([$manageMedia, $createPosts, $manageSettings]);

        $author = Role::firstOrCreate(['name' => 'Author', 'guard_name' => 'web']);
        $author->givePermissionTo([$createPosts]);

        Role::firstOrCreate(['name' => 'Subscriber', 'guard_name' => 'web']);
    }

    public function test_cropper_studio_renders_and_preloads_selected_media(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $author = User::factory()->create();
        $author->assignRole('Author');

        $subscriber = User::factory()->create();
        $subscriber->assignRole('Subscriber');

        $original = UploadedFile::fake()->image('hero.png', 800, 450);
        $storeRes = $this->actingAs($admin)->postJson(route('admin.media.store'), [
            'file' => $original,
        ])->assertOk()->assertJsonPath('success', true);

        $mediaId = $storeRes->json('media.id');
        $mediaUrl = $storeRes->json('media.url');

        $this->actingAs($admin)
            ->get(route('admin.media.cropper', ['media_id' => $mediaId]))
            ->assertOk()
            ->assertSee('Elite Image Cropper Studio')
            ->assertSee('Live Responsive Previews')
            ->assertSee('Boundary Telemetry')
            ->assertSee('Rendered Result')
            ->assertSee($mediaUrl, false);

        // Author with create posts can open cropper studio
        $this->actingAs($author)
            ->get(route('admin.media.cropper'))
            ->assertOk()
            ->assertSee('Elite Image Cropper Studio');

        // Subscriber cannot access cropper studio
        $this->actingAs($subscriber)
            ->get(route('admin.media.cropper'))
            ->assertForbidden();
    }

    public function test_media_crop_endpoint_creates_cropped_copy_and_supports_inplace_replacement(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $origFile = UploadedFile::fake()->image('banner.jpg', 1200, 800);
        $uploadRes = $this->actingAs($admin)->postJson(route('admin.media.store'), [
            'file' => $origFile,
        ])->assertOk();

        $media = Media::findOrFail($uploadRes->json('media.id'));
        $originalPath = $media->path;
        Storage::disk('public')->assertExists($originalPath);

        // 1. Copy mode keeps original and creates a cropped sibling record
        $copyCropFile = UploadedFile::fake()->image('banner-cropped.webp', 640, 360);
        $copyRes = $this->actingAs($admin)->postJson(route('admin.media.crop', $media->id), [
            'file' => $copyCropFile,
            'mode' => 'copy',
        ])->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('mode', 'copy');

        $copyId = $copyRes->json('media.id');
        $this->assertNotEquals($media->id, $copyId);
        $this->assertSame(640, $copyRes->json('media.width'));
        $this->assertSame(360, $copyRes->json('media.height'));
        Storage::disk('public')->assertExists($originalPath);

        // 2. Replace mode updates existing media metadata/dimensions and removes the previous file on disk
        $replaceCropFile = UploadedFile::fake()->image('banner-cropped.png', 500, 500);
        $replaceRes = $this->actingAs($admin)->postJson(route('admin.media.crop', $media->id), [
            'file' => $replaceCropFile,
            'mode' => 'replace',
        ])->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('mode', 'replace')
            ->assertJsonPath('media.id', $media->id);

        $media->refresh();
        $this->assertSame(500, $media->width);
        $this->assertSame(500, $media->height);
        $this->assertNotEquals($originalPath, $media->path);
        Storage::disk('public')->assertMissing($originalPath);
        Storage::disk('public')->assertExists($media->path);
    }

    public function test_media_crop_endpoint_enforces_permissions_and_rejects_non_images(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $author = User::factory()->create();
        $author->assignRole('Author');

        $imgRes = $this->actingAs($admin)->postJson(route('admin.media.store'), [
            'file' => UploadedFile::fake()->image('pic.png', 300, 300),
        ])->assertOk();
        $imageMediaId = $imgRes->json('media.id');

        $pdfRes = $this->actingAs($admin)->postJson(route('admin.media.store'), [
            'file' => UploadedFile::fake()->create('doc.pdf', 20, 'application/pdf'),
        ])->assertOk();
        $pdfMediaId = $pdfRes->json('media.id');

        // Author without `manage media` cannot call /crop endpoint
        $this->actingAs($author)->postJson(route('admin.media.crop', $imageMediaId), [
            'file' => UploadedFile::fake()->image('hack.png', 100, 100),
        ])->assertForbidden();

        // Non-image media cannot be cropped
        $this->actingAs($admin)->postJson(route('admin.media.crop', $pdfMediaId), [
            'file' => UploadedFile::fake()->image('crop.png', 100, 100),
        ])->assertStatus(422);
    }

    public function test_global_cropper_modal_is_loaded_across_admin_upload_pages(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        foreach ([
            route('admin.media.index'),
            route('admin.posts.create'),
            route('admin.profile.index'),
            route('admin.settings.index'),
        ] as $url) {
            $this->actingAs($admin)
                ->get($url)
                ->assertOk()
                ->assertSee('xvCropperModal', false)
                ->assertSee('window.XivigImageCropper', false);
        }
    }
}
