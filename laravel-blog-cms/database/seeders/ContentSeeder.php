<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Modules\Blog\Models\Category;
use Modules\Blog\Models\Tag;
use Modules\Blog\Models\Post;
use Modules\Blog\Models\PostRevision;
use Modules\Comment\Models\Comment;
use Modules\Comment\Models\CommentReaction;
use Modules\PageBuilder\Models\Page;
use Modules\Menu\Models\Menu;
use Modules\Menu\Models\MenuItem;
use Modules\SEO\Models\SEO;
use Modules\SEO\Models\Redirect;
use Modules\Newsletter\Models\NewsletterSubscriber;
use App\Models\Contact;
use App\Models\User;
use Illuminate\Support\Str;

class ContentSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Fetch default users
        $admin = User::where('username', 'admin')->first() ?? User::factory()->create(['name' => 'Admin User', 'email' => 'admin@cms.com']);
        $editor = User::where('username', 'john_editor')->first() ?? User::factory()->create(['name' => 'John Editor', 'email' => 'editor@cms.com']);
        $author = User::where('username', 'jane_author')->first() ?? User::factory()->create(['name' => 'Jane Author', 'email' => 'author@cms.com']);

        // 2. Seed Categories
        $tech = Category::create([
            'name' => 'Technology',
            'slug' => 'technology',
            'description' => 'Latest updates in the technological space.',
            'sort_order' => 1,
            'status' => 'active'
        ]);

        $webDev = Category::create([
            'name' => 'Web Development',
            'slug' => 'web-development',
            'description' => 'Coding, tutorials, and tips for developers.',
            'parent_id' => $tech->id,
            'sort_order' => 1,
            'status' => 'active'
        ]);

        $ai = Category::create([
            'name' => 'AI & Machine Learning',
            'slug' => 'ai-ml',
            'description' => 'Artificial intelligence advancements and coding models.',
            'parent_id' => $tech->id,
            'sort_order' => 2,
            'status' => 'active'
        ]);

        $design = Category::create([
            'name' => 'Design',
            'slug' => 'design',
            'description' => 'UI/UX best practices and graphic design trends.',
            'sort_order' => 2,
            'status' => 'active'
        ]);

        $lifestyle = Category::create([
            'name' => 'Lifestyle',
            'slug' => 'lifestyle',
            'description' => 'Articles about work-life balance and personal growth.',
            'sort_order' => 3,
            'status' => 'active'
        ]);

        // 3. Seed Tags
        $tagLaravel = Tag::create(['name' => 'Laravel', 'slug' => 'laravel']);
        $tagBootstrap = Tag::create(['name' => 'Bootstrap', 'slug' => 'bootstrap']);
        $tagPHP = Tag::create(['name' => 'PHP', 'slug' => 'php']);
        $tagVite = Tag::create(['name' => 'Vite', 'slug' => 'vite']);
        $tagCMS = Tag::create(['name' => 'CMS', 'slug' => 'cms']);
        $tagAI = Tag::create(['name' => 'AI', 'slug' => 'ai']);

        // 4. Seed Posts
        // Post 1
        $post1 = Post::create([
            'title' => 'Getting Started with Laravel 13 and Bootstrap 5',
            'slug' => 'getting-started-with-laravel-13-and-bootstrap-5',
            'excerpt' => 'A step-by-step developer tutorial for setting up a modern, high-performance publishing platform.',
            'content' => '<h2>Introduction</h2><p>Laravel 13 introduces a faster rendering cycle and native tools for modular asset compilation. Combined with Bootstrap 5.3, developers can create robust publishing interfaces with minimal custom CSS requirements.</p><h3>Setting up Vite</h3><p>Configure Vite in your project root to handle Sass compilation. This eliminates dependencies on heavy Tailwind configurations and gives you complete control over your theme stylesheets.</p><pre><code>npm install bootstrap sass --save-dev</code></pre><h2>Conclusion</h2><p>Modular design leads to better code organization and maintainability in enterprise blogs.</p>',
            'featured_image' => 'https://picsum.photos/id/1/800/450',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now()->subDays(5),
            'author_id' => $admin->id,
            'featured' => true,
            'allow_comments' => true,
            'views' => 124,
            'likes' => 34,
            'shares' => 12
        ]);
        $post1->categories()->sync([$webDev->id]);
        $post1->tags()->sync([$tagLaravel->id, $tagPHP->id, $tagBootstrap->id]);

        // Post 2
        $post2 = Post::create([
            'title' => 'The Future of AI in Modern CMS Development',
            'slug' => 'the-future-of-ai-in-modern-cms-development',
            'excerpt' => 'How machine learning models are transforming text autocompletion, translation, and SEO mapping.',
            'content' => '<h2>The Shift to Intelligent CMS</h2><p>The role of a Content Management System is expanding from simple storage and template rendering to intelligent co-authoring. With OpenAI, Gemini, and local LLM integrations, editors can now draft, translate, and optimize content instantly.</p><h3>Contextual SEO Generation</h3><p>By reading the block layout structure of a page, AI engines can dynamically generate open-graph titles, description snippets, and canonical metadata tags directly matching target keyword patterns.</p>',
            'featured_image' => 'https://picsum.photos/id/2/800/450',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now()->subDays(2),
            'author_id' => $editor->id,
            'featured' => false,
            'allow_comments' => true,
            'views' => 89,
            'likes' => 15,
            'shares' => 4
        ]);
        $post2->categories()->sync([$ai->id]);
        $post2->tags()->sync([$tagAI->id, $tagCMS->id]);

        // Post 3
        $post3 = Post::create([
            'title' => 'Designing UI Gradients that Wow the User',
            'slug' => 'designing-ui-gradients-that-wow-the-user',
            'excerpt' => 'Learn how to construct curated, harmonious colors using Bootstrap HSL tokens instead of raw hex constants.',
            'content' => '<h2>Unlocking High-End Aesthetics</h2><p>Enterprise platforms should feel premium. Ditch generic colors like primary blue or green. Instead, use soft HSL custom variables. Curate smooth multi-stop linear gradients to construct modern header banners and login cards.</p>',
            'featured_image' => 'https://picsum.photos/id/3/800/450',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => now()->subDay(),
            'author_id' => $author->id,
            'featured' => false,
            'allow_comments' => true,
            'views' => 45,
            'likes' => 9,
            'shares' => 1
        ]);
        $post3->categories()->sync([$design->id]);
        $post3->tags()->sync([$tagBootstrap->id]);

        // Post 4 (Draft)
        $post4 = Post::create([
            'title' => 'Understanding Caching Strategies in Redis',
            'slug' => 'understanding-caching-strategies-in-redis',
            'excerpt' => 'Draft details about query cache tagging, route caching, and preventing N+1 ORM database calls.',
            'content' => '<p>This is a draft post covering Redis cache keys and query optimization tactics.</p>',
            'status' => 'draft',
            'visibility' => 'public',
            'author_id' => $admin->id,
            'allow_comments' => false
        ]);

        // Post 5 (Scheduled)
        $post5 = Post::create([
            'title' => 'Upcoming Features in the Next PHP Release',
            'slug' => 'upcoming-features-in-the-next-php-release',
            'excerpt' => 'A preview of deprecations, syntax improvements, and engine performance updates.',
            'content' => '<p>Scheduled post content about upcoming changes in PHP v8.4+ and syntax updates.</p>',
            'status' => 'scheduled',
            'visibility' => 'public',
            'published_at' => now()->addDays(2),
            'author_id' => $editor->id,
            'allow_comments' => true
        ]);

        // 5. Seed SEO polymorphic meta
        foreach ([$post1, $post2, $post3] as $p) {
            SEO::create([
                'model_type' => Post::class,
                'model_id' => $p->id,
                'meta_title' => $p->title . ' | Enterprise Blog',
                'meta_description' => $p->excerpt,
                'keywords' => 'laravel, bootstrap, blogging',
                'canonical' => url('/posts/' . $p->slug),
            ]);
        }

        // 6. Seed Revisions
        foreach ([$post1, $post2] as $p) {
            PostRevision::create([
                'post_id' => $p->id,
                'author_id' => $p->author_id,
                'title' => $p->title . ' (Original Draft)',
                'content' => '<p>Original seeded backup version.</p>',
            ]);
        }

        // 7. Seed Comments & Threaded Replies
        $c1 = Comment::create([
            'post_id' => $post1->id,
            'user_id' => null,
            'guest_name' => 'Alice Guest',
            'guest_email' => 'alice@gmail.com',
            'content' => 'This is a fantastic guide! The modular structure makes so much sense.',
            'ip_address' => '127.0.0.1',
            'status' => 'approved',
            'likes' => 5,
            'approved_by' => $admin->id,
            'approved_at' => now()->subDays(4),
        ]);

        // Reply to Comment 1
        Comment::create([
            'post_id' => $post1->id,
            'user_id' => $admin->id,
            'parent_id' => $c1->id,
            'content' => 'Thanks, Alice! We are planning a deep dive on Media Library WebP processes soon.',
            'ip_address' => '127.0.0.1',
            'status' => 'approved',
            'approved_by' => $admin->id,
            'approved_at' => now()->subDays(3),
        ]);

        $c2 = Comment::create([
            'post_id' => $post1->id,
            'user_id' => $editor->id,
            'content' => 'Can you show how to configure custom route bindings for this module setup?',
            'ip_address' => '127.0.0.1',
            'status' => 'approved',
            'likes' => 2,
            'approved_by' => $admin->id,
            'approved_at' => now()->subDays(2),
        ]);

        // Reply to Comment 2
        Comment::create([
            'post_id' => $post1->id,
            'user_id' => $admin->id,
            'parent_id' => $c2->id,
            'content' => 'Sure, we cover the ModuleServiceProvider details in the system routing files!',
            'ip_address' => '127.0.0.1',
            'status' => 'approved',
            'approved_by' => $admin->id,
            'approved_at' => now()->subDays(1),
        ]);

        // Pending moderation comment
        Comment::create([
            'post_id' => $post2->id,
            'user_id' => null,
            'guest_name' => 'Spam Bot',
            'guest_email' => 'spambot@scam.com',
            'content' => 'Buy cheap coins at scamlink.com!',
            'ip_address' => '192.168.1.5',
            'status' => 'pending'
        ]);

        // 8. Seed Pages (with JSON blocks layout)
        $aboutPage = Page::create([
            'title' => 'About Us',
            'slug' => 'about-us',
            'layout' => 'default',
            'content_json' => [
                [
                    'type' => 'heading',
                    'level' => 'h1',
                    'text' => 'About Our Publishing Engine'
                ],
                [
                    'type' => 'paragraph',
                    'text' => '<p>We build production-ready CMS configurations utilizing native Laravel structures. Our goal is to empower enterprise teams to publish performant content easily.</p>'
                ],
                [
                    'type' => 'cta',
                    'title' => 'Want to collaborate?',
                    'button_text' => 'Get in Touch',
                    'button_url' => '/contact-us'
                ]
            ],
            'status' => 'published',
            'author_id' => $admin->id,
            'published_at' => now()
        ]);

        $contactPage = Page::create([
            'title' => 'Contact Us',
            'slug' => 'contact-us',
            'layout' => 'default',
            'content_json' => [
                [
                    'type' => 'heading',
                    'level' => 'h1',
                    'text' => 'Get in Touch'
                ],
                [
                    'type' => 'paragraph',
                    'text' => '<p>Submit the form below, and our administrator team will get back to you inside 24 hours.</p>'
                ]
            ],
            'status' => 'published',
            'author_id' => $admin->id,
            'published_at' => now()
        ]);

        // Page SEO
        SEO::create([
            'model_type' => Page::class,
            'model_id' => $aboutPage->id,
            'meta_title' => 'About Us | Enterprise CMS',
            'meta_description' => 'Learn about our publishing framework.',
        ]);

        SEO::create([
            'model_type' => Page::class,
            'model_id' => $contactPage->id,
            'meta_title' => 'Contact Us | Enterprise CMS',
            'meta_description' => 'Reach out to the support team.',
        ]);

        // 9. Seed Menu Builder
        $mainMenu = Menu::create([
            'name' => 'Header Navigation',
            'slug' => 'header-navigation'
        ]);

        MenuItem::create([
            'menu_id' => $mainMenu->id,
            'title' => 'Home',
            'url' => '/',
            'sort_order' => 0
        ]);

        // 10. Seed SEO Redirects
        Redirect::create([
            'old_url' => '/old-about-us',
            'new_url' => '/about-us',
            'type' => 301
        ]);

        // 11. Seed Newsletter Subscribers
        NewsletterSubscriber::create(['email' => 'subscriber1@gmail.com', 'status' => 'subscribed']);
        NewsletterSubscriber::create(['email' => 'subscriber2@yahoo.com', 'status' => 'subscribed']);

        // 12. Seed Contacts
        Contact::create([
            'name' => 'Sophia Developer',
            'email' => 'sophia@code.com',
            'subject' => 'Sanctum API integration query',
            'message' => 'I would like to inquire if your REST API documentation maps all fields for headless content uploads using custom auth tokens.',
            'ip_address' => '127.0.0.1',
            'status' => 'unread'
        ]);

        Contact::create([
            'name' => 'Liam Designer',
            'email' => 'liam@design.com',
            'subject' => 'UI gradients feedback',
            'message' => 'The login card styling is excellent! The Bootstrap custom variables look very premium.',
            'ip_address' => '127.0.0.1',
            'status' => 'read'
        ]);

        // 13. Seed XIVIG documentation guides as structured blog posts
        $this->call(DocumentationBlogSeeder::class);
    }
}
