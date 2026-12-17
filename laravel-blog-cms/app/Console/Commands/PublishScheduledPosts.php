<?php

namespace App\Console\Commands;

use App\Support\ScheduledPostPublisher;
use Illuminate\Console\Command;

class PublishScheduledPosts extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'posts:publish-scheduled';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Publish all scheduled blog posts whose publish time has arrived';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $publishedCount = ScheduledPostPublisher::publishDue(true);

        $this->info("Published {$publishedCount} scheduled post(s).");

        return self::SUCCESS;
    }
}
