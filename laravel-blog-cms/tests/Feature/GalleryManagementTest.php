<?php

namespace Tests\Feature;

use App\Models\Gallery;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class GalleryManagementTest extends TestCase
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

    public function test_admin_gallery_index_renders_active_and_trash_views_with_empty_states(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $this->actingAs($admin)
            ->get(route('admin.galleries.index'))
            ->assertOk()
            ->assertSee('Active')
            ->assertSee('Trash')
            ->assertSee('Create New Gallery')
            ->assertSee('No galleries found.');

        $this->actingAs($admin)
            ->get(route('admin.galleries.index', ['view' => 'trash']))
            ->assertOk()
            ->assertSee('No galleries in trash.');
    }

    public function test_admin_can_create_update_trash_restore_and_force_delete_galleries(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        // Create gallery with two items and no explicit cover image (auto-picks first item)
        $createRes = $this->actingAs($admin)->post(route('admin.galleries.store'), [
            'title' => 'Product UI Showcase',
            'description' => 'Curated interface snapshots.',
            'category' => 'UI Design',
            'layout' => 'grid',
            'status' => 'published',
            'is_featured' => '1',
            'items' => [
                [
                    'image_url' => '/assets/dashboard-banner.png',
                    'title' => 'Hero Frame',
                    'caption' => 'Main workspace overview',
                    'link_url' => 'https://example.com/hero',
                ],
                [
                    'image_url' => '/assets/xivig-dashboard-preview.png',
                    'title' => 'Telemetry Card',
                    'caption' => 'Real-time metrics widget',
                    'link_url' => '',
                ],
            ],
        ]);

        $gallery = Gallery::where('title', 'Product UI Showcase')->firstOrFail();
        $createRes->assertRedirect(route('admin.galleries.edit', $gallery->id));
        $this->assertSame('product-ui-showcase', $gallery->slug);
        $this->assertSame('/assets/dashboard-banner.png', $gallery->cover_image);
        $this->assertCount(2, $gallery->items);

        // Update title & items
        $this->actingAs($admin)->put(route('admin.galleries.update', $gallery->id), [
            'title' => 'Product UI Showcase v2',
            'slug' => 'product-ui-showcase-v2',
            'description' => 'Updated gallery album.',
            'category' => 'Web Apps',
            'layout' => 'masonry',
            'status' => 'published',
            'items' => [
                [
                    'image_url' => '/assets/xivig-dashboard-preview.png',
                    'title' => 'Reordered Slide',
                    'caption' => 'Updated order',
                ],
            ],
        ])->assertRedirect(route('admin.galleries.edit', $gallery->id));

        $gallery->refresh();
        $this->assertSame('product-ui-showcase-v2', $gallery->slug);
        $this->assertSame('masonry', $gallery->layout);
        $this->assertCount(1, $gallery->items);

        // Admin visual preview renders cleanly
        $this->actingAs($admin)
            ->get(route('admin.galleries.show', $gallery->id))
            ->assertOk()
            ->assertSee('Product UI Showcase v2')
            ->assertSee('Reordered Slide');

        // Soft delete moves to Trash
        $this->actingAs($admin)
            ->delete(route('admin.galleries.destroy', $gallery->id))
            ->assertRedirect(route('admin.galleries.index'));
        $this->assertSoftDeleted('galleries', ['id' => $gallery->id]);

        $this->actingAs($admin)
            ->get(route('admin.galleries.index', ['view' => 'trash']))
            ->assertOk()
            ->assertSee('Product UI Showcase v2');

        // Restore from Trash
        $this->actingAs($admin)
            ->post(route('admin.galleries.restore', $gallery->id))
            ->assertRedirect(route('admin.galleries.index', ['view' => 'trash']));
        $this->assertDatabaseHas('galleries', ['id' => $gallery->id, 'deleted_at' => null]);

        // Bulk delete & force delete
        $this->actingAs($admin)->post(route('admin.galleries.bulk'), [
            'action' => 'delete',
            'gallery_ids' => [$gallery->id],
        ])->assertRedirect();
        $this->assertSoftDeleted('galleries', ['id' => $gallery->id]);

        $this->actingAs($admin)
            ->delete(route('admin.galleries.force_delete', $gallery->id))
            ->assertRedirect(route('admin.galleries.index', ['view' => 'trash']));
        $this->assertDatabaseMissing('galleries', ['id' => $gallery->id]);
    }

    public function test_public_gallery_showcase_shows_only_published_galleries_and_enforces_rbac_and_safe_urls(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $subscriber = User::factory()->create();
        $subscriber->assignRole('Subscriber');

        // Subscriber cannot access admin gallery manager
        $this->actingAs($subscriber)->get(route('admin.galleries.index'))->assertForbidden();
        $this->actingAs($subscriber)->post(route('admin.galleries.store'), ['title' => 'Nope'])->assertForbidden();

        $published = Gallery::create([
            'title' => 'Public Design System',
            'slug' => 'public-design-system',
            'category' => 'Branding',
            'layout' => 'carousel',
            'status' => 'published',
            'created_by' => $admin->id,
        ]);
        $published->items()->create([
            'image_url' => '/assets/dashboard-banner.png',
            'title' => 'Brand Banner',
            'sort_order' => 0,
        ]);

        $draft = Gallery::create([
            'title' => 'Hidden Internal Album',
            'slug' => 'hidden-internal-album',
            'category' => 'Branding',
            'layout' => 'grid',
            'status' => 'draft',
            'created_by' => $admin->id,
        ]);

        \Illuminate\Support\Facades\Auth::guard('web')->logout();

        $this->get(route('frontend.galleries.index'))
            ->assertOk()
            ->assertSee('Public Design System')
            ->assertDontSee('Hidden Internal Album');

        $this->get(route('frontend.galleries.show', $published->slug))
            ->assertOk()
            ->assertSee('Public Design System')
            ->assertSee('Brand Banner');

        $this->get(route('frontend.galleries.show', $draft->slug))
            ->assertNotFound();
    }
}
