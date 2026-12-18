<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class QuizAttempt extends Model
{
    protected $fillable = [
        'quiz_id',
        'student_id',
        'score',
        'is_passed',
        'started_at',
        'submitted_at',
        'status',
    ];

    // Send these columns as true/false instead of 1/0.
    protected $casts = [
        'is_passed' => 'boolean',
    ];

    public function quiz()
    {
        return $this->belongsTo(Quiz::class);
    }

    public function student()
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function quizAnswers()
    {
        return $this->hasMany(QuizAnswer::class);
    }
}
