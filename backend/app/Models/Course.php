<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Course extends Model
{
    protected $fillable = [
        'instructor_id',
        'category_id',
        'title',
        'slug',
        'description',
        'thumbnail',
        'preview_video',
        'price',
        'level',
        'learning_outcomes',
        'status',
        'published_at',
    ];

    // Crafts that have a photo of their own in public/images/course-defaults.
    // Every other craft gets "default.jpg".
    private const DEFAULT_PHOTOS = [
        'crochet' => 'crochet.jpg',
        'macrame' => 'crochet.jpg',
        'pottery' => 'pottery.jpg',
        'painting' => 'painting.jpg',
        'candle-making' => 'candle-making.jpg',
    ];

    /**
     * Gives the course a thumbnail when it has none, and saves it:
     * the picture of its first YouTube lesson, or else a photo of its craft.
     * A thumbnail the instructor chose is never replaced.
     */
    public function fillMissingThumbnail(): void
    {
        if ($this->thumbnail) {
            return;
        }

        $thumbnail = null;

        foreach ($this->orderedLessons() as $lesson) {
            // The id of a YouTube video is the 11 characters after "v=", "youtu.be/", "embed/" or "shorts/".
            if ($lesson->video_url && preg_match('~(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{11})~', $lesson->video_url, $found)) {
                $thumbnail = 'https://i.ytimg.com/vi/'.$found[1].'/hqdefault.jpg';
                break;
            }
        }

        if ($thumbnail === null) {
            $photo = self::DEFAULT_PHOTOS[$this->category?->slug] ?? 'default.jpg';
            $thumbnail = rtrim(config('app.url'), '/').'/images/course-defaults/'.$photo;
        }

        $this->update(['thumbnail' => $thumbnail]);
    }

    public function instructor()
    {
        return $this->belongsTo(User::class, 'instructor_id');
    }

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function sections()
    {
        return $this->hasMany(Section::class);
    }

    /**
     * All lessons of the course (a course has sections, a section has lessons).
     */
    public function lessons()
    {
        return $this->hasManyThrough(Lesson::class, Section::class);
    }

    /**
     * The lessons in the order the student should follow them:
     * section by section, and lesson by lesson inside each section.
     */
    public function orderedLessons()
    {
        $lessons = collect();

        foreach ($this->sections()->orderBy('position_order')->get() as $section) {
            foreach ($section->lessons()->orderBy('order')->get() as $lesson) {
                $lessons->push($lesson);
            }
        }

        return $lessons;
    }

    public function materials()
    {
        return $this->hasMany(Material::class);
    }

    public function enrollments()
    {
        return $this->hasMany(Enrollment::class);
    }

    public function quizzes()
    {
        return $this->hasMany(Quiz::class);
    }

    public function projects()
    {
        return $this->hasMany(Project::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }

    public function reviews()
    {
        return $this->hasMany(Review::class);
    }
}
