<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

class RolesAndPermissionsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Reset cached roles and permissions
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // Create permissions
        $permissions = [
            'access dashboard',
            'manage settings',
            'manage users',
            'manage roles',
            
            // Blog Permissions
            'create posts',
            'edit posts',
            'edit any posts',
            'delete posts',
            'delete any posts',
            'publish posts',
            'manage categories',
            'manage tags',
            
            // Media Permissions
            'manage media',
            
            // Comment Permissions
            'manage comments',
            'moderate comments',
            
            // Appearance Permissions
            'manage menus',
            'manage widgets',
            'manage pages',
            
            // Marketing & SEO
            'manage newsletter',
            'manage seo',
            'manage redirects',
            'view analytics',
            
            // System
            'view system health',
            'view activity logs',
            'manage backups'
        ];

        foreach ($permissions as $permission) {
            Permission::findOrCreate($permission);
        }

        // Create roles and assign created permissions

        // 1. Super Admin
        $superAdmin = Role::findOrCreate('Super Admin');
        $superAdmin->givePermissionTo(Permission::all());

        // 2. Admin
        $admin = Role::findOrCreate('Admin');
        $admin->givePermissionTo(Permission::all());

        // 3. Editor
        $editor = Role::findOrCreate('Editor');
        $editor->givePermissionTo([
            'access dashboard',
            'create posts',
            'edit posts',
            'edit any posts',
            'delete posts',
            'delete any posts',
            'publish posts',
            'manage categories',
            'manage tags',
            'manage media',
            'manage comments',
            'moderate comments',
            'manage pages',
            'manage seo'
        ]);

        // 4. Author
        $author = Role::findOrCreate('Author');
        $author->givePermissionTo([
            'access dashboard',
            'create posts',
            'edit posts',
            'delete posts',
            'manage media'
        ]);

        // 5. Moderator
        $moderator = Role::findOrCreate('Moderator');
        $moderator->givePermissionTo([
            'access dashboard',
            'manage comments',
            'moderate comments'
        ]);

        // 6. Subscriber
        $subscriber = Role::findOrCreate('Subscriber');
        // Subscriber has no special admin permissions by default
    }
}
