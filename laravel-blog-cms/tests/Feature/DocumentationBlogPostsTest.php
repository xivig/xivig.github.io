<?php

namespace Tests\Feature;

use App\Support\DocumentationPostImporter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Blog\Models\Category;
use Modules\Blog\Models\Post;
use Tests\TestCase;

class DocumentationBlogPostsTest extends TestCase
{
    use RefreshDatabase;

    public function test_documentation_guides_import_one_by_one_idempotently_and_render_cleanly(): void
    {
        $this->artisan('blog:import-docs')->assertSuccessful();

        $catalogCount = count(DocumentationPostImporter::catalog());
        $this->assertSame(24, $catalogCount);
        $this->assertSame(24, Post::whereHas('categories', fn ($q) => $q->where('slug', 'documentation'))->count());

        $docCategory = Category::where('slug', 'documentation')->first();
        $this->assertNotNull($docCategory);

        // Re-running update mode must be idempotent without duplicating records.
        $this->artisan('blog:import-docs')->assertSuccessful();
        $this->assertSame(24, Post::count());

        // Re-running --fresh-only must skip all existing guides cleanly.
        $freshResult = DocumentationPostImporter::importAll(null, false);
        $this->assertSame(0, $freshResult['created']);
        $this->assertSame(0, $freshResult['updated']);
        $this->assertSame(24, $freshResult['skipped']);
        $this->assertSame([], $freshResult['missing']);

        // Every imported guide renders at /posts/{slug} with rewritten links and SEO metadata.
        foreach (DocumentationPostImporter::catalog() as $entry) {
            $post = Post::with(['categories', 'tags', 'seo', 'revisions'])
                ->where('slug', $entry['slug'])
                ->first();

            $this->assertNotNull($post, "Missing imported post for {$entry['file']}");
            $this->assertSame('published', $post->status);
            $this->assertNotNull($post->seo);
            $this->assertGreaterThan(0, $post->revisions->count());
            $this->assertStringNotContainsString('](./', $post->content);
            $this->assertStringNotContainsString('img.shields.io', $post->content);

            $response = $this->get(route('frontend.posts.show', $post->slug));
            $response->assertOk();
            $response->assertSee($post->title);
            $response->assertSee('doc-series-nav', false);
            $response->assertDontSee('&amp;nearr;', false);
            $response->assertDontSee('&nearr;', false);
        }

        // Verify sidebar ordering: ON THIS PAGE is first and Explore More Stories is removed.
        $sidebarSample = $this->get(route('frontend.posts.show', 'xivig-project-overview-readme'));
        $sidebarSample->assertOk();
        $sidebarSample->assertDontSee('Explore More Stories');
        $body = $sidebarSample->getContent();
        $asidePos = strpos($body, 'class="journal-article-sidebar"');
        $onThisPagePos = strpos($body, 'ON THIS PAGE', $asidePos ?: 0);
        $searchPos = strpos($body, 'Search Articles', $asidePos ?: 0);
        $this->assertNotFalse($asidePos);
        $this->assertNotFalse($onThisPagePos);
        $this->assertNotFalse($searchPos);
        $this->assertLessThan($searchPos, $onThisPagePos);

        // Cross-links inside README and Milestone resolve to /posts/{slug} URLs.
        $readme = Post::where('slug', 'xivig-project-overview-readme')->firstOrFail();
        $this->assertStringContainsString('/posts/xivig-starter-projects', $readme->content);
        $this->assertStringContainsString('/posts/xivig-v1-2-0-production-readiness-milestone', $readme->content);

        // Public blog archive filters documentation posts cleanly.
        $blogResponse = $this->get(route('frontend.blog.index', ['category' => 'documentation']));
        $blogResponse->assertOk();
        $blogResponse->assertSee('Documentation');
    }
}
