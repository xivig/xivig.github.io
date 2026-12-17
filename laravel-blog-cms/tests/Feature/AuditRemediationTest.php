<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Modules\Blog\Models\Post;
use Modules\Media\Models\Media;
use Modules\Newsletter\Models\NewsletterSubscriber;
use Tests\TestCase;

class AuditRemediationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_password_protected_post_hashes_secret_hides_in_edit_and_requires_session_unlock(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $this->actingAs($admin)->post(route('admin.posts.store'), [
            'title' => 'Confidential Briefing',
            'slug' => 'confidential-briefing',
            'content' => '<p>Top secret editorial body.</p>',
            'status' => 'published',
            'visibility' => 'password',
            'password' => 'UltraSecret!2027',
        ])->assertRedirect(route('admin.posts.index'));

        $post = Post::where('slug', 'confidential-briefing')->firstOrFail();

        // Password must be hashed in DB and never rendered verbatim in edit screen or JSON.
        $this->assertNotSame('UltraSecret!2027', $post->password);
        $this->assertTrue(Hash::check('UltraSecret!2027', $post->password));
        $this->assertArrayNotHasKey('password', $post->toArray());

        $editScreen = $this->actingAs($admin)->get(route('admin.posts.edit', $post->id));
        $editScreen->assertOk()
            ->assertDontSee('UltraSecret!2027', false)
            ->assertDontSee($post->password, false);

        // Log out visitor -> article shows password prompt and does not leak content.
        auth()->logout();
        $this->get(route('frontend.posts.show', $post->slug))
            ->assertOk()
            ->assertSee('Unlock Article')
            ->assertDontSee('Top secret editorial body.');

        // Wrong password returns validation error and keeps post locked.
        $this->post(route('frontend.posts.unlock', $post->slug), ['password' => 'wrong-pass'])
            ->assertSessionHasErrors('password');

        // Correct password unlocks session cleanly.
        $this->post(route('frontend.posts.unlock', $post->slug), ['password' => 'UltraSecret!2027'])
            ->assertRedirect(route('frontend.posts.show', $post->slug));

        $this->get(route('frontend.posts.show', $post->slug))
            ->assertOk()
            ->assertSee('Top secret editorial body.');
    }

    public function test_unsigned_newsletter_unsubscribe_post_is_rejected(): void
    {
        $sub = NewsletterSubscriber::create([
            'email' => 'scanner@example.com',
            'status' => 'subscribed',
        ]);

        // Unauthenticated unsigned POST must be rejected (403 InvalidSignatureException).
        $this->post(route('newsletter.unsubscribe.confirm', $sub->token))
            ->assertForbidden();

        $this->assertSame('subscribed', $sub->fresh()->status);
    }

    public function test_private_media_is_stored_on_local_disk_blocked_publicly_and_authorized_on_download(): void
    {
        Storage::fake('public');
        Storage::fake('local');

        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $subscriber = User::factory()->create();
        $subscriber->assignRole('Subscriber');

        $file = UploadedFile::fake()->create('internal-brief.pdf', 32, 'application/pdf');

        $response = $this->actingAs($admin)->postJson(route('admin.media.store'), [
            'file' => $file,
            'visibility' => 'private',
        ]);

        $response->assertOk()->assertJson(['success' => true]);

        $media = Media::latest('id')->firstOrFail();
        $this->assertSame('private', $media->visibility);
        $this->assertSame('local', $media->disk);
        Storage::disk('local')->assertExists($media->path);
        Storage::disk('public')->assertMissing($media->path);

        // Public /media-storage endpoint must never serve private media.
        $this->get('/media-storage/' . ltrim($media->path, '/'))->assertNotFound();

        // Unauthorized subscriber gets 403 on authenticated download endpoint.
        $this->actingAs($subscriber)->get(route('admin.media.download', $media->uuid))
            ->assertForbidden();

        // Authorized uploader/admin receives private asset with nosniff header.
        $this->actingAs($admin)->get(route('admin.media.download', $media->uuid))
            ->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff');
    }

    public function test_centralized_policies_enforce_rbac_and_ownership_boundaries(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $authorA = User::factory()->create();
        $authorA->assignRole('Author');

        $authorB = User::factory()->create();
        $authorB->assignRole('Author');

        $postA = Post::create([
            'title' => 'Author A Post',
            'slug' => 'author-a-post',
            'content' => '<p>Body</p>',
            'status' => 'draft',
            'visibility' => 'public',
            'author_id' => $authorA->id,
        ]);

        $this->assertTrue(Gate::forUser($authorA)->allows('update', $postA));
        $this->assertFalse(Gate::forUser($authorB)->allows('update', $postA));
        $this->assertTrue(Gate::forUser($admin)->allows('update', $postA));
        $this->assertFalse(Gate::forUser($authorA)->allows('publish', $postA));
        $this->assertTrue(Gate::forUser($admin)->allows('publish', $postA));

        $this->assertFalse(Gate::forUser($authorA)->allows('delete', $admin));
        $this->assertFalse(Gate::forUser($admin)->allows('delete', $admin));
    }

    public function test_release_gitignore_excludes_sqlite_logs_and_private_storage(): void
    {
        $gitignore = file_get_contents(base_path('.gitignore'));
        $this->assertNotFalse($gitignore);
        $this->assertStringContainsString('/database/*.sqlite', $gitignore);
        $this->assertStringContainsString('/storage/logs/*.log', $gitignore);
        $this->assertStringContainsString('/storage/app/private/*', $gitignore);

        $envExample = file_get_contents(base_path('.env.example'));
        $this->assertNotFalse($envExample);
        $this->assertStringContainsString('APP_ENV=production', $envExample);
        $this->assertStringContainsString('APP_DEBUG=false', $envExample);
    }
}
