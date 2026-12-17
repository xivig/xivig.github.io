<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Modules\Blog\Models\Category;
use Modules\Blog\Models\Tag;
use Modules\Media\Models\Media;
use Modules\PageBuilder\Models\Page;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class SoftDeletesLifecycleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        foreach ([
            'manage pages',
            'manage categories',
            'manage tags',
            'manage media',
            'manage users',
        ] as $perm) {
            Permission::firstOrCreate(['name' => $perm, 'guard_name' => 'web']);
        }

        $superAdmin = Role::firstOrCreate(['name' => 'Super Admin', 'guard_name' => 'web']);
        $superAdmin->syncPermissions(Permission::all());

        Role::firstOrCreate(['name' => 'Subscriber', 'guard_name' => 'web']);
    }

    public function test_pages_categories_tags_support_soft_delete_restore_and_slug_uniqueness(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        // 1. Page soft delete + unique slug avoidance against trashed rows + restore + forceDelete
        $this->actingAs($admin)->post(route('admin.pages.store'), [
            'title' => 'Architecture Overview',
            'slug' => 'architecture-overview',
            'layout' => 'default',
            'content_json' => '[]',
            'status' => 'published',
        ])->assertRedirect(route('admin.pages.index'));

        $page = Page::where('slug', 'architecture-overview')->firstOrFail();
        $this->actingAs($admin)->delete(route('admin.pages.destroy', $page->id))->assertRedirect();
        $this->assertSoftDeleted('pages', ['id' => $page->id]);

        // Creating another page with same title gets suffixed slug cleanly instead of unique SQL error
        $this->actingAs($admin)->post(route('admin.pages.store'), [
            'title' => 'Architecture Overview',
            'slug' => 'architecture-overview',
            'layout' => 'default',
            'content_json' => '[]',
            'status' => 'draft',
        ])->assertRedirect(route('admin.pages.index'));
        $this->assertDatabaseHas('pages', ['slug' => 'architecture-overview-2']);

        $this->actingAs($admin)->get(route('admin.pages.index', ['view' => 'trash']))
            ->assertOk()
            ->assertSee('Architecture Overview');

        $this->actingAs($admin)->post(route('admin.pages.restore', $page->id))
            ->assertRedirect(route('admin.pages.index', ['view' => 'trash']));
        $this->assertDatabaseHas('pages', ['id' => $page->id, 'deleted_at' => null]);

        $this->actingAs($admin)->delete(route('admin.pages.destroy', $page->id));
        $this->actingAs($admin)->delete(route('admin.pages.force_delete', $page->id));
        $this->assertDatabaseMissing('pages', ['id' => $page->id]);

        // 2. Category soft delete + restore + forceDelete
        $this->actingAs($admin)->post(route('admin.categories.store'), [
            'name' => 'Engineering',
            'slug' => 'engineering',
        ])->assertRedirect();
        $category = Category::where('slug', 'engineering')->firstOrFail();

        $this->actingAs($admin)->delete(route('admin.categories.destroy', $category->id));
        $this->assertSoftDeleted('categories', ['id' => $category->id]);

        $this->actingAs($admin)->post(route('admin.categories.restore', $category->id))
            ->assertRedirect(route('admin.categories.index', ['view' => 'trash']));
        $this->assertDatabaseHas('categories', ['id' => $category->id, 'deleted_at' => null]);

        $this->actingAs($admin)->delete(route('admin.categories.destroy', $category->id));
        $this->actingAs($admin)->delete(route('admin.categories.force_delete', $category->id));
        $this->assertDatabaseMissing('categories', ['id' => $category->id]);

        // 3. Tag soft delete + restore + forceDelete
        $this->actingAs($admin)->post(route('admin.tags.store'), [
            'name' => 'Laravel',
            'slug' => 'laravel',
        ])->assertRedirect();
        $tag = Tag::where('slug', 'laravel')->firstOrFail();

        $this->actingAs($admin)->delete(route('admin.tags.destroy', $tag->id));
        $this->assertSoftDeleted('tags', ['id' => $tag->id]);

        $this->actingAs($admin)->post(route('admin.tags.restore', $tag->id))
            ->assertRedirect(route('admin.tags.index', ['view' => 'trash']));
        $this->assertDatabaseHas('tags', ['id' => $tag->id, 'deleted_at' => null]);

        $this->actingAs($admin)->delete(route('admin.tags.destroy', $tag->id));
        $this->actingAs($admin)->delete(route('admin.tags.force_delete', $tag->id));
        $this->assertDatabaseMissing('tags', ['id' => $tag->id]);
    }

    public function test_media_and_users_soft_delete_preserve_assets_prevent_trashed_login_and_support_restore(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $subscriber = User::factory()->create([
            'email' => 'recoverable@example.com',
            'status' => 'active',
        ]);
        $subscriber->assignRole('Subscriber');

        // 1. Media soft delete preserves file on disk until forceDelete
        $uploadRes = $this->actingAs($admin)->postJson(route('admin.media.store'), [
            'file' => UploadedFile::fake()->image('cover.png', 400, 300),
        ])->assertOk();

        $media = Media::findOrFail($uploadRes->json('media.id'));
        $path = $media->path;
        Storage::disk('public')->assertExists($path);

        $this->actingAs($admin)->delete(route('admin.media.destroy', $media->id));
        $this->assertSoftDeleted('media', ['id' => $media->id]);
        Storage::disk('public')->assertExists($path);

        $this->actingAs($admin)->post(route('admin.media.restore', $media->id))
            ->assertRedirect(route('admin.media.index', ['view' => 'trash']));
        $this->assertDatabaseHas('media', ['id' => $media->id, 'deleted_at' => null]);

        $this->actingAs($admin)->delete(route('admin.media.destroy', $media->id));
        $this->actingAs($admin)->delete(route('admin.media.force_delete', $media->id));
        $this->assertDatabaseMissing('media', ['id' => $media->id]);
        Storage::disk('public')->assertMissing($path);

        // 2. User soft delete blocks authentication while trashed and restores cleanly
        $this->actingAs($admin)->delete(route('admin.users.destroy', $subscriber))
            ->assertRedirect(route('admin.users.index'));
        $this->assertSoftDeleted('users', ['id' => $subscriber->id]);

        $this->assertFalse(\Illuminate\Support\Facades\Auth::attempt([
            'email' => 'recoverable@example.com',
            'password' => 'password',
        ]));

        $this->actingAs($admin)->post(route('admin.users.restore', $subscriber->id))
            ->assertRedirect(route('admin.users.index', ['view' => 'trash']));
        $this->assertDatabaseHas('users', ['id' => $subscriber->id, 'deleted_at' => null]);

        $this->actingAs($admin)->delete(route('admin.users.destroy', $subscriber->fresh()));
        $this->actingAs($admin)->delete(route('admin.users.force_delete', $subscriber->id));
        $this->assertDatabaseMissing('users', ['id' => $subscriber->id]);
    }
}
