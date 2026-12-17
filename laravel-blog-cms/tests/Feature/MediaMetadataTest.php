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

class MediaMetadataTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $manageMedia = Permission::firstOrCreate(['name' => 'manage media', 'guard_name' => 'web']);
        $superAdmin = Role::firstOrCreate(['name' => 'Super Admin', 'guard_name' => 'web']);
        $superAdmin->givePermissionTo([$manageMedia]);

        Role::firstOrCreate(['name' => 'Subscriber', 'guard_name' => 'web']);
    }

    public function test_asset_details_modal_and_metadata_update_work_for_individual_media_items(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $subscriber = User::factory()->create();
        $subscriber->assignRole('Subscriber');

        $uploadRes = $this->actingAs($admin)->postJson(route('admin.media.store'), [
            'file' => UploadedFile::fake()->image('hero-shot.png', 1024, 768),
        ])->assertOk();

        $mediaId = $uploadRes->json('media.id');

        $this->actingAs($admin)
            ->get(route('admin.media.index'))
            ->assertOk()
            ->assertSee('Asset Details')
            ->assertSee('Alt Text')
            ->assertSee('Caption')
            ->assertSee('Description')
            ->assertSee('Save Metadata')
            ->assertSee('Copy URL');

        // Unauthorized user receives 403
        $this->actingAs($subscriber)
            ->postJson(route('admin.media.metadata', $mediaId), [
                'alt_text' => 'Unauthorized edit',
            ])->assertForbidden();

        // Authorized user persists alt_text, caption, and description
        $this->actingAs($admin)
            ->postJson(route('admin.media.metadata', $mediaId), [
                'alt_text' => 'Enterprise dashboard banner preview',
                'caption' => 'Workspace telemetry hero',
                'description' => 'High-resolution visual asset used on the product overview page.',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('media.alt_text', 'Enterprise dashboard banner preview')
            ->assertJsonPath('media.caption', 'Workspace telemetry hero')
            ->assertJsonPath('media.description', 'High-resolution visual asset used on the product overview page.');

        $media = Media::findOrFail($mediaId);
        $this->assertSame('Enterprise dashboard banner preview', $media->alt_text);
        $this->assertSame('Workspace telemetry hero', $media->caption);
        $this->assertSame('High-resolution visual asset used on the product overview page.', $media->description);

        $this->actingAs($admin)
            ->get(route('admin.media.index'))
            ->assertOk()
            ->assertSee('Enterprise dashboard banner preview')
            ->assertSee('Workspace telemetry hero');
    }
}
