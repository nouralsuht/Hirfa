<?php

namespace App\Console\Commands;

use App\Models\Course;
use Illuminate\Console\Command;

/**
 * Gives every course without a thumbnail one:
 *   php artisan hirfa:fill-thumbnails
 * Courses that already have a thumbnail are not touched.
 */
class FillCourseThumbnails extends Command
{
    protected $signature = 'hirfa:fill-thumbnails';

    protected $description = 'Give every course without a thumbnail one (first lesson video, or a photo of its craft)';

    public function handle(): int
    {
        $courses = Course::whereNull('thumbnail')->orWhere('thumbnail', '')->get();

        foreach ($courses as $course) {
            $course->fillMissingThumbnail();
            $this->line('#'.$course->id.' '.$course->title.' -> '.$course->thumbnail);
        }

        $this->info($courses->count().' '.($courses->count() === 1 ? 'course' : 'courses').' got a thumbnail.');

        return self::SUCCESS;
    }
}
