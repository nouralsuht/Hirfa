<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

class ImportScrapedPlaylistTest extends TestCase
{
    use RefreshDatabase;

    public function test_import_keeps_lesson_order_and_does_not_duplicate_records(): void
    {
        $instructor = User::factory()->create(['role' => 'instructor']);
        $arguments = [
            'file' => 'database/imports/hirfa_crochet_playlist.json',
            '--instructor' => $instructor->email,
        ];

        $this->assertSame(0, Artisan::call('hirfa:import-playlist', $arguments));
        $course = Course::query()->firstOrFail();
        $this->assertSame('draft', $course->status);
        $this->assertSame('beginner', $course->level);
        $this->assertSame(1, $course->sections()->count());
        $this->assertDatabaseCount('courses', 1);
        $this->assertDatabaseCount('lessons', 24);

        $lessons = Lesson::query()->orderBy('order')->get();
        $this->assertSame(range(1, 24), $lessons->pluck('order')->all());
        $this->assertSame('https://www.youtube.com/watch?v=0gHmLDR2QLY', $lessons->first()->video_url);
        $originalIds = $lessons->pluck('id')->all();

        $this->assertSame(0, Artisan::call('hirfa:import-playlist', $arguments));
        $this->assertDatabaseCount('courses', 1);
        $this->assertDatabaseCount('sections', 1);
        $this->assertDatabaseCount('lessons', 24);
        $this->assertSame($originalIds, Lesson::query()->orderBy('order')->pluck('id')->all());
    }
}
