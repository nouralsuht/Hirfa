<?php

namespace App\Console\Commands;

use App\Models\Category;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use JsonException;

class ImportScrapedPlaylist extends Command
{
    protected $signature = 'hirfa:import-playlist {file} {--instructor= : Email of the instructor who owns the draft course}';

    protected $description = 'Import a scraped playlist as one draft course with ordered lessons';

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

        $instructor = User::query()->where('email', $this->option('instructor'))
            ->where('role', 'instructor')->first();
        if (! $instructor) {
            $this->error('Choose an existing instructor with --instructor=email.');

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

        $lessons = [];
        $usedOrders = [];
        $duplicates = 0;
        foreach ($playlist['lessons'] as $item) {
            $videoId = $item['video_id'] ?? '';
            $order = $item['order'] ?? null;
            $title = $item['title'] ?? null;
            if (! is_string($videoId) || ! preg_match('/^[A-Za-z0-9_-]{11}$/', $videoId)
                || ! is_int($order) || $order < 1
                || ! is_string($title) || trim($title) === '' || strlen($title) > 255) {
                $this->error('A lesson has an invalid video ID, order, or title.');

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
            $lessons[$videoId] = ['title' => trim($title), 'order' => $order];
        }

        uasort($lessons, fn ($first, $second) => $first['order'] <=> $second['order']);
        $firstVideoId = array_key_first($lessons);
        if (! $firstVideoId) {
            $this->error('The playlist has no lessons.');

            return self::FAILURE;
        }

        $created = 0;
        DB::transaction(function () use ($playlist, $instructor, $lessons, $firstVideoId, &$created): void {
            $category = Category::firstOrCreate(['slug' => 'crochet'], ['name' => 'Crochet']);
            $course = Course::firstOrCreate(
                ['slug' => 'youtube-playlist-'.strtolower($playlist['playlist_id'])],
                [
                    'instructor_id' => $instructor->id,
                    'category_id' => $category->id,
                    'title' => $playlist['title'],
                    'description' => 'Imported from the '.($playlist['channel'] ?? 'YouTube').' crochet playlist.',
                    'preview_video' => 'https://www.youtube.com/watch?v='.$firstVideoId,
                    'price' => 0,
                    'level' => 'beginner',
                    'status' => 'draft',
                ],
            );
            if ($course->instructor_id !== $instructor->id) {
                throw new \RuntimeException('This playlist already belongs to a different instructor.');
            }
            $section = $course->sections()->firstOrCreate(
                ['position_order' => 1],
                ['title' => 'Playlist lessons'],
            );

            foreach ($lessons as $videoId => $lessonData) {
                $lesson = Lesson::firstOrNew([
                    'section_id' => $section->id,
                    'video_url' => 'https://www.youtube.com/watch?v='.$videoId,
                ]);
                if (! $lesson->exists) {
                    $created++;
                }
                $lesson->title = $lessonData['title'];
                $lesson->order = $lessonData['order'];
                $lesson->save();
            }
        });

        $this->info('Imported '.count($lessons).' ordered lessons ('.$created.' new, '.$duplicates.' duplicate entries skipped).');

        return self::SUCCESS;
    }
}
