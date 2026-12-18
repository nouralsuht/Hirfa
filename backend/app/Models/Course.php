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
