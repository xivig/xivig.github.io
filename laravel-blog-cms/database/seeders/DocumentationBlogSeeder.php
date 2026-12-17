<?php

namespace Database\Seeders;

use App\Models\User;
use App\Support\DocumentationPostImporter;
use Illuminate\Database\Seeder;

class DocumentationBlogSeeder extends Seeder
{
    /**
     * Seed all XIVIG documentation manuals into structured blog posts.
     */
    public function run(): void
    {
        $admin = User::where('username', 'admin')->first();

        DocumentationPostImporter::importAll($admin, true);
    }
}
