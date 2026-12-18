<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LessonProgress extends Model
{
    protected $fillable = [
        'enrollment_id',
        'lesson_id',
        'is_completed',
        'last_position',
        'completed_at',
    ];

    // Send these columns as true/false instead of 1/0.
    protected $casts = [
        'is_completed' => 'boolean',
    ];

    public function enrollment()
    {
        return $this->belongsTo(Enrollment::class);
    }

    public function lesson()
    {
        return $this->belongsTo(Lesson::class);
    }
}
