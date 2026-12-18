<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Quiz extends Model
{
    protected $fillable = [
        'course_id',
        'title',
        'description',
        'passing_score',
        'time_limit',
        'max_attempts',
        'is_ai_generated',
        'is_required',
        'status',
    ];

    // Send these columns as true/false instead of 1/0.
    protected $casts = [
        'is_required' => 'boolean',
        'is_ai_generated' => 'boolean',
    ];

    public function course()
    {
        return $this->belongsTo(Course::class);
    }

    public function questions()
    {
        return $this->hasMany(Question::class);
    }

    public function quizAttempts()
    {
        return $this->hasMany(QuizAttempt::class);
    }
}
