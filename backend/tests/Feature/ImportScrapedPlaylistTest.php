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
        $this->assertSame(2, $course->sections()->count());
        $this->assertSame(['الدروس 1–12', 'الدروس 13–24'],
            $course->sections()->orderBy('position_order')->pluck('title')->all());
        $this->assertDatabaseCount('courses', 1);
        $this->assertDatabaseCount('lessons', 24);

        $lessons = Lesson::query()->orderBy('order')->get();
        $this->assertSame(range(1, 24), $lessons->pluck('order')->all());
        $this->assertSame('https://www.youtube.com/watch?v=0gHmLDR2QLY', $lessons->first()->video_url);
        $originalIds = $lessons->pluck('id')->all();

        $this->assertSame(0, Artisan::call('hirfa:import-playlist', $arguments));
        $this->assertDatabaseCount('courses', 1);
        $this->assertDatabaseCount('sections', 2);
        $this->assertDatabaseCount('lessons', 24);
        $this->assertSame($originalIds, Lesson::query()->orderBy('order')->pluck('id')->all());
        $this->assertSame(range(1, 24), $course->orderedLessons()->pluck('order')->all());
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
        $this->assertSame(2, $course->sections()->count());
        $this->assertSame(12, $course->sections()->orderBy('position_order')->firstOrFail()->lessons()->count());

        $lesson = Lesson::query()->orderBy('order')->firstOrFail();
        $this->assertSame(1, $lesson->order);
        $this->assertNotEmpty($lesson->description);
        $this->assertGreaterThan(0, $lesson->duration);
        $this->assertStringStartsWith('https://i.ytimg.com/vi/', $lesson->thumbnail);
        $lessonId = $lesson->id;

        $this->assertSame(0, Artisan::call('hirfa:import-playlist', $arguments));
        $this->assertDatabaseCount('courses', 1);
        $this->assertDatabaseCount('lessons', 14);
        $this->assertDatabaseCount('sections', 2);
        $this->assertSame($lessonId, Lesson::query()->orderBy('order')->firstOrFail()->id);
    }

    public function test_channel_import_creates_one_demo_instructor_and_updates_price_without_duplicates(): void
    {
        $arguments = [
            'file' => 'database/imports/youtube_PLCnU7Cv_Qpv9n3ykfqUiKTRzbqExS_P7A.json',
            '--channel-instructor' => true,
            '--price' => '20',
            '--publish' => true,
        ];

        $this->assertSame(0, Artisan::call('hirfa:import-playlist', $arguments));
        $course = Course::query()->firstOrFail();
        $this->assertSame('published', $course->status);
        $this->assertEquals(20, $course->price);
        $this->assertSame('Crochetbear', $course->instructor->name);
        $this->assertSame('pending', $course->instructor->instructorProfile->approval_status);
        $this->assertDatabaseCount('lessons', 18);
        $this->assertDatabaseCount('sections', 2);

        $this->assertSame(0, Artisan::call('hirfa:import-playlist', $arguments));
        $this->assertDatabaseCount('users', 1);
        $this->assertDatabaseCount('instructor_profiles', 1);
        $this->assertDatabaseCount('courses', 1);
        $this->assertDatabaseCount('lessons', 18);
    }
}
