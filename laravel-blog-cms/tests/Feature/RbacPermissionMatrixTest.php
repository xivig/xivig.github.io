<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Activitylog\Models\Activity;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class RbacPermissionMatrixTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_users_index_displays_live_rbac_permission_matrix(): void
    {
        $superAdmin = User::factory()->create();
        $superAdmin->assignRole('Super Admin');

        $response = $this->actingAs($superAdmin)->get(route('admin.users.index'));

        $response->assertOk();
        $response->assertSee('Live Database RBAC Permission Matrix');
        $response->assertSee('role_has_permissions');
        $response->assertSee('Live Database');
        $response->assertSee('Manage Users');
        $response->assertSee('manage users');
        $response->assertSee('Access Dashboard');
    }

    public function test_super_admin_can_toggle_role_permission_in_database_and_log_activity(): void
    {
        $superAdmin = User::factory()->create();
        $superAdmin->assignRole('Super Admin');

        $authorRole = Role::findByName('Author');
        $publishPermission = Permission::findByName('publish posts');

        $this->assertFalse($authorRole->hasPermissionTo('publish posts'));

        $grantResponse = $this->actingAs($superAdmin)->postJson(route('admin.users.permissions.toggle'), [
            'role_id' => $authorRole->id,
            'permission_id' => $publishPermission->id,
            'enabled' => true,
        ]);

        $grantResponse->assertOk()
            ->assertJson([
                'status' => 'ok',
                'role_id' => $authorRole->id,
                'permission_id' => $publishPermission->id,
                'enabled' => true,
            ]);

        $this->assertDatabaseHas('role_has_permissions', [
            'role_id' => $authorRole->id,
            'permission_id' => $publishPermission->id,
        ]);

        app(PermissionRegistrar::class)->forgetCachedPermissions();
        $this->assertTrue($authorRole->fresh()->hasPermissionTo('publish posts'));

        $this->assertDatabaseHas('activity_log', [
            'log_name' => 'rbac',
            'event' => 'permission_granted',
            'causer_id' => $superAdmin->id,
        ]);

        $revokeResponse = $this->actingAs($superAdmin)->postJson(route('admin.users.permissions.toggle'), [
            'role_id' => $authorRole->id,
            'permission_id' => $publishPermission->id,
            'enabled' => false,
        ]);

        $revokeResponse->assertOk()
            ->assertJson([
                'status' => 'ok',
                'enabled' => false,
            ]);

        $this->assertDatabaseMissing('role_has_permissions', [
            'role_id' => $authorRole->id,
            'permission_id' => $publishPermission->id,
        ]);

        $this->assertSame(2, Activity::where('log_name', 'rbac')->count());
    }

    public function test_unauthorized_role_cannot_toggle_permissions(): void
    {
        $author = User::factory()->create();
        $author->assignRole('Author');

        $editorRole = Role::findByName('Editor');
        $manageUsers = Permission::findByName('manage users');

        $response = $this->actingAs($author)->postJson(route('admin.users.permissions.toggle'), [
            'role_id' => $editorRole->id,
            'permission_id' => $manageUsers->id,
            'enabled' => true,
        ]);

        $response->assertForbidden();
        $this->assertDatabaseMissing('role_has_permissions', [
            'role_id' => $editorRole->id,
            'permission_id' => $manageUsers->id,
        ]);

        $pageResponse = $this->actingAs($author)->get(route('admin.users.index'));
        $pageResponse->assertOk()->assertSee('Read-Only');
    }

    public function test_super_admin_role_cannot_be_restricted(): void
    {
        $superAdmin = User::factory()->create();
        $superAdmin->assignRole('Super Admin');

        $superAdminRole = Role::findByName('Super Admin');
        $manageUsers = Permission::findByName('manage users');

        $response = $this->actingAs($superAdmin)->postJson(route('admin.users.permissions.toggle'), [
            'role_id' => $superAdminRole->id,
            'permission_id' => $manageUsers->id,
            'enabled' => false,
        ]);

        $response->assertStatus(422);
        $this->assertDatabaseHas('role_has_permissions', [
            'role_id' => $superAdminRole->id,
            'permission_id' => $manageUsers->id,
        ]);
    }

    public function test_admin_cannot_revoke_manage_roles_from_own_role(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('Admin');

        $adminRole = Role::findByName('Admin');
        $manageRoles = Permission::findByName('manage roles');

        $response = $this->actingAs($admin)->postJson(route('admin.users.permissions.toggle'), [
            'role_id' => $adminRole->id,
            'permission_id' => $manageRoles->id,
            'enabled' => false,
        ]);

        $response->assertStatus(422);
        $this->assertDatabaseHas('role_has_permissions', [
            'role_id' => $adminRole->id,
            'permission_id' => $manageRoles->id,
        ]);
    }

    public function test_invalid_payload_fails_validation(): void
    {
        $superAdmin = User::factory()->create();
        $superAdmin->assignRole('Super Admin');

        $response = $this->actingAs($superAdmin)->postJson(route('admin.users.permissions.toggle'), [
            'role_id' => 999999,
            'permission_id' => 999999,
            'enabled' => 'not-a-boolean',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['role_id', 'permission_id', 'enabled']);
    }
}
