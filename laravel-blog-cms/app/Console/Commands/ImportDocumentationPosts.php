<?php

namespace App\Console\Commands;

use App\Support\DocumentationPostImporter;
use Illuminate\Console\Command;

class ImportDocumentationPosts extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'blog:import-docs {--fresh-only : Create missing documentation posts without overwriting existing entries}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Import XIVIG documentation guides one by one from dist/documentation/guides/ into blog posts';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $updateExisting = !$this->option('fresh-only');
        $result = DocumentationPostImporter::importAll(null, $updateExisting);

        foreach ($result['items'] as $idx => $item) {
            $num = str_pad((string) ($idx + 1), 2, '0', STR_PAD_LEFT);
            $this->line(sprintf('[%s] %-7s %s -> /posts/%s', $num, strtoupper($item['action']), $item['file'], $item['slug']));
        }

        if (!empty($result['missing'])) {
            $this->warn('Missing guide files: ' . implode(', ', $result['missing']));
        }

        $this->info(sprintf(
            'Documentation import complete: %d created, %d updated, %d skipped (%d total processed).',
            $result['created'],
            $result['updated'],
            $result['skipped'],
            count($result['items'])
        ));

        return self::SUCCESS;
    }
}
