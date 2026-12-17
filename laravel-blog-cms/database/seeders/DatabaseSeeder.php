<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Seed Roles and Permissions
        $this->call(RolesAndPermissionsSeeder::class);

        // Seed default Super Admin
        $admin = User::create([
            'name' => 'System Administrator',
            'username' => 'admin',
            'email' => 'admin@cms.com',
            'password' => bcrypt('admin123'),
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $admin->assignRole('Super Admin');

        // Create some dummy authors/users
        $editor = User::create([
            'name' => 'John Editor',
            'username' => 'john_editor',
            'email' => 'editor@cms.com',
            'password' => bcrypt('editor123'),
            'status' => 'active',
            'email_verified_at' => now(),
        ]);
        $editor->assignRole('Editor');

        $author = User::create([
            'name' => 'Jane Author',
            'username' => 'jane_author',
            'email' => 'author@cms.com',
            'password' => bcrypt('author123'),
            'status' => 'active',
            'email_verified_at' => now(),
        ]);
        $author->assignRole('Author');

        // Seed sample CMS content
        $this->call(ContentSeeder::class);
    }
}
