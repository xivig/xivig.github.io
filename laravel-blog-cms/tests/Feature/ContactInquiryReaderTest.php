<?php

namespace Tests\Feature;

use App\Models\Contact;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ContactInquiryReaderTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_admin_can_read_contact_inquiry_with_elite_layout_navigation_and_status_toggle(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Super Admin');

        $older = Contact::create([
            'name' => 'Older Sender',
            'email' => 'older@example.com',
            'subject' => 'Older Inquiry',
            'message' => 'Older message body content.',
            'ip_address' => '10.0.0.1',
            'status' => 'read',
        ]);

        $target = Contact::create([
            'name' => 'Ms. Heath Adams',
            'email' => 'test@example.com',
            'subject' => 'Curations',
            'message' => "   hi welcome to xivig   \nLine two details.",
            'ip_address' => '127.0.0.1',
            'status' => 'unread',
        ]);

        $newer = Contact::create([
            'name' => 'Newer Sender',
            'email' => 'newer@example.com',
            'subject' => 'Newer Inquiry',
            'message' => 'Newer message body content.',
            'ip_address' => '10.0.0.2',
            'status' => 'unread',
        ]);

        $response = $this->actingAs($admin)->get(route('admin.contacts.show', $target->id));
        $response->assertOk()
            ->assertSee('Contact Inquiry')
            ->assertSee('Curations')
            ->assertSee('Ms. Heath Adams')
            ->assertSee('test@example.com')
            ->assertSee('127.0.0.1')
            ->assertSee('id="contactMessageBody">hi welcome to xivig', false)
            ->assertSee('Reply in Mail Studio')
            ->assertSee(route('admin.contacts.show', $newer->id), false)
            ->assertSee(route('admin.contacts.show', $older->id), false);

        // Opening inquiry marks it read automatically and updates remaining unread count (1 unread left: $newer)
        $this->assertSame('read', $target->fresh()->status);
        $this->actingAs($admin)->getJson(route('admin.live.badges'))
            ->assertOk()
            ->assertJsonPath('unread_contacts', 1);

        // Admin can mark inquiry as unread or replied
        $this->actingAs($admin)->postJson(route('admin.contacts.toggle_status', $target->id), [
            'status' => 'replied',
        ])->assertOk()
            ->assertJson([
                'status' => 'ok',
                'message_status' => 'replied',
            ]);

        $this->assertSame('replied', $target->fresh()->status);

        // Admin can soft-delete the contact inquiry, restore it, and permanently purge it
        $this->actingAs($admin)->delete(route('admin.contacts.destroy', $target->id))
            ->assertRedirect(route('admin.contacts.index'));

        $this->assertSoftDeleted('contacts', ['id' => $target->id]);

        $this->actingAs($admin)->post(route('admin.contacts.restore', $target->id))
            ->assertRedirect(route('admin.contacts.index', ['view' => 'trash']));
        $this->assertDatabaseHas('contacts', ['id' => $target->id, 'deleted_at' => null]);

        $this->actingAs($admin)->delete(route('admin.contacts.destroy', $target->id));
        $this->actingAs($admin)->delete(route('admin.contacts.force_delete', $target->id))
            ->assertRedirect(route('admin.contacts.index', ['view' => 'trash']));
        $this->assertDatabaseMissing('contacts', ['id' => $target->id]);
    }
}
