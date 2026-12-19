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

    public function test_import_saves_video_metadata_and_updates_without_duplicates(): void
    {
        $instructor = User::factory()->create(['role' => 'instructor']);
        $arguments = [
            'file' => 'database/imports/youtube_PL92V10d6rdFDQn6a89faPDJvknkWJSA-T.json',
            '--instructor' => $instructor->email,
        ];

        $this->assertSame(0, Artisan::call('hirfa:import-playlist', $arguments));
        $course = Course::query()->firstOrFail();
        $this->assertSame('candle-making', $course->category->slug);
        $this->assertNotEmpty($course->description);
        $this->assertStringStartsWith('https://i.ytimg.com/vi/', $course->thumbnail);
        $this->assertSame(14, $course->sections()->firstOrFail()->lessons()->count());

        $lesson = Lesson::query()->orderBy('order')->firstOrFail();
        $this->assertSame(1, $lesson->order);
        $this->assertNotEmpty($lesson->description);
        $this->assertGreaterThan(0, $lesson->duration);
        $this->assertStringStartsWith('https://i.ytimg.com/vi/', $lesson->thumbnail);
        $lessonId = $lesson->id;

        $this->assertSame(0, Artisan::call('hirfa:import-playlist', $arguments));
        $this->assertDatabaseCount('courses', 1);
        $this->assertDatabaseCount('lessons', 14);
        $this->assertSame($lessonId, Lesson::query()->orderBy('order')->firstOrFail()->id);
    }
}
