<?php

namespace App\Console\Commands;

use App\Models\Category;
use App\Models\Course;
use App\Models\InstructorProfile;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use JsonException;

class ImportScrapedPlaylist extends Command
{
    private const LESSONS_PER_SECTION = 12;

    protected $signature = 'hirfa:import-playlist {file}
        {--instructor= : Existing instructor email}
        {--channel-instructor : Create or reuse a local demo instructor for the source channel}
        {--price= : Course price in app currency}
        {--publish : Publish the course}
        {--reassign-instructor : Allow an existing course to move to the selected instructor}';

    protected $description = 'Import a scraped playlist as a course with ordered lesson sections';

    public function handle(): int
    {
        $path = $this->argument('file');
        if (! is_file($path)) {
            $path = base_path($path);
        }
        if (! is_file($path)) {
            $this->error('Playlist file not found.');

            return self::FAILURE;
        }

        if ((bool) $this->option('channel-instructor') === (bool) $this->option('instructor')) {
            $this->error('Choose either --channel-instructor or --instructor=email.');

            return self::FAILURE;
        }
        $price = $this->option('price');
        if ($price !== null && (! is_numeric($price) || (float) $price < 0 || (float) $price > 999999.99)) {
            $this->error('Price must be between 0 and 999999.99.');

            return self::FAILURE;
        }

        try {
            $playlist = json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException $error) {
            $this->error('Invalid JSON: '.$error->getMessage());

            return self::FAILURE;
        }

        if (! is_array($playlist)
            || ! preg_match('/^[A-Za-z0-9_-]+$/', $playlist['playlist_id'] ?? '')
            || ! is_string($playlist['title'] ?? null)
            || ! is_array($playlist['lessons'] ?? null)) {
            $this->error('Playlist ID, title, or lessons are missing or invalid.');

            return self::FAILURE;
        }

        $categorySlug = $playlist['category_slug'] ?? 'crochet';
        $categoryName = $playlist['category_name'] ?? 'Crochet';
        if (! is_string($categorySlug) || ! preg_match('/^[a-z0-9-]+$/', $categorySlug)
            || ! is_string($categoryName) || trim($categoryName) === '' || strlen($categoryName) > 255
            || (isset($playlist['description']) && ! is_string($playlist['description']))) {
            $this->error('The playlist category or description is invalid.');

            return self::FAILURE;
        }
        if ($this->option('channel-instructor') && (! is_string($playlist['channel_id'] ?? null)
            || ! preg_match('/^UC[A-Za-z0-9_-]+$/', $playlist['channel_id'])
            || ! is_string($playlist['channel'] ?? null) || trim($playlist['channel']) === '')) {
            $this->error('A source channel ID and name are required for a demo instructor.');

            return self::FAILURE;
        }

        $lessons = [];
        $usedOrders = [];
        $duplicates = 0;
        foreach ($playlist['lessons'] as $item) {
            $videoId = $item['video_id'] ?? '';
            $order = $item['order'] ?? null;
            $title = $item['title'] ?? null;
            if (! is_string($videoId) || ! preg_match('/^[A-Za-z0-9_-]{11}$/', $videoId)
                || ! is_int($order) || $order < 1
                || ! is_string($title) || trim($title) === '' || strlen($title) > 255
                || (isset($item['description']) && ! is_string($item['description']))
                || (isset($item['duration']) && (! is_int($item['duration']) || $item['duration'] < 0))
                || (isset($item['thumbnail']) && (! is_string($item['thumbnail'])
                    || ! str_starts_with($item['thumbnail'], 'https://i.ytimg.com/vi/'.$videoId.'/')))) {
                $this->error('A lesson has invalid metadata.');

                return self::FAILURE;
            }
            if (isset($lessons[$videoId])) {
                $duplicates++;

                continue;
            }
            if (isset($usedOrders[$order])) {
                $this->error("Two different lessons use order {$order}.");

                return self::FAILURE;
            }
            $usedOrders[$order] = true;
            $lessons[$videoId] = [
                'title' => trim($title),
                'order' => $order,
                'description' => $item['description'] ?? null,
                'duration' => $item['duration'] ?? null,
                'thumbnail' => $item['thumbnail'] ?? null,
            ];
        }

        uasort($lessons, fn ($first, $second) => $first['order'] <=> $second['order']);
        $firstVideoId = array_key_first($lessons);
        if (! $firstVideoId) {
            $this->error('The playlist has no lessons.');

            return self::FAILURE;
        }

        $created = 0;
        DB::transaction(function () use ($playlist, $lessons, $firstVideoId, $categorySlug, $categoryName, $price, &$created): void {
            if ($this->option('channel-instructor')) {
                $email = 'youtube-'.strtolower($playlist['channel_id']).'@example.test';
                $instructor = User::firstOrCreate(['email' => $email], [
                    'name' => $playlist['channel'],
                    'password' => Str::random(64),
                    'role' => 'instructor',
                    'status' => 'active',
                ]);
                if ($instructor->role !== 'instructor') {
                    throw new \RuntimeException('The source channel email belongs to a non-instructor account.');
                }
                InstructorProfile::firstOrCreate(['user_id' => $instructor->id], [
                    'bio' => 'Demo profile for a public YouTube channel. This account is not claimed by the channel owner.',
                    'specialization' => $categoryName,
                    'portfolio_url' => $playlist['channel_url'] ?? null,
                    'approval_status' => 'pending',
                ]);
            } else {
                $instructor = User::query()->where('email', $this->option('instructor'))
                    ->where('role', 'instructor')->first();
                if (! $instructor) {
                    throw new \RuntimeException('Choose an existing instructor with --instructor=email.');
                }
            }
            $category = Category::firstOrCreate(['slug' => $categorySlug], ['name' => $categoryName]);
            $course = Course::firstOrCreate(
                ['slug' => 'youtube-playlist-'.strtolower($playlist['playlist_id'])],
                [
                    'instructor_id' => $instructor->id,
                    'category_id' => $category->id,
                    'title' => $playlist['title'],
                    'description' => ! empty($playlist['description'])
                        ? $playlist['description']
                        : 'Imported from the '.($playlist['channel'] ?? 'YouTube').' playlist.',
                    'thumbnail' => $lessons[$firstVideoId]['thumbnail'],
                    'preview_video' => 'https://www.youtube.com/watch?v='.$firstVideoId,
                    'price' => $price ?? 0,
                    'level' => 'beginner',
                    'status' => 'draft',
                ],
            );
            if ($course->instructor_id !== $instructor->id) {
                if (! $this->option('reassign-instructor')) {
                    throw new \RuntimeException('This playlist already belongs to a different instructor.');
                }
                $course->instructor_id = $instructor->id;
            }
            $course->category_id = $category->id;
            if ($price !== null) {
                $course->price = $price;
            }
            if ($this->option('publish')) {
                $course->status = 'published';
                $course->published_at ??= now();
            }
            if (! empty($playlist['description'])) {
                $course->description = $playlist['description'];
            }
            if ($lessons[$firstVideoId]['thumbnail']) {
                $course->thumbnail = $lessons[$firstVideoId]['thumbnail'];
            }
            $course->save();
            $existingLessons = $course->lessons()->get()->keyBy('video_url');
            foreach (array_chunk($lessons, self::LESSONS_PER_SECTION, true) as $sectionIndex => $sectionLessons) {
                $first = reset($sectionLessons)['order'];
                $last = end($sectionLessons)['order'];
                $section = $course->sections()->firstOrCreate(
                    ['position_order' => $sectionIndex + 1],
                    ['title' => "الدروس {$first}–{$last}"],
                );
                $section->title = "الدروس {$first}–{$last}";
                $section->save();

                foreach ($sectionLessons as $videoId => $lessonData) {
                    $videoUrl = 'https://www.youtube.com/watch?v='.$videoId;
                    $lesson = $existingLessons->get($videoUrl) ?? new Lesson;
                    if (! $lesson->exists) {
                        $created++;
                    }
                    $lesson->section_id = $section->id;
                    $lesson->video_url = $videoUrl;
                    $lesson->title = $lessonData['title'];
                    $lesson->order = $lessonData['order'];
                    if ($lessonData['description'] !== null) {
                        $lesson->description = $lessonData['description'];
                    }
                    if ($lessonData['duration'] !== null) {
                        $lesson->duration = $lessonData['duration'];
                    }
                    if ($lessonData['thumbnail'] !== null) {
                        $lesson->thumbnail = $lessonData['thumbnail'];
                    }
                    $lesson->save();
                }
            }
        });

        $this->info('Imported '.count($lessons).' ordered lessons ('.$created.' new, '.$duplicates.' duplicate entries skipped).');

        return self::SUCCESS;
    }
}
