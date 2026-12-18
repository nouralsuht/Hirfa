<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class QuestionOption extends Model
{
    protected $fillable = [
        'question_id',
        'option_text',
        'is_correct',
        'position',
    ];

    // Send these columns as true/false instead of 1/0.
    protected $casts = [
        'is_correct' => 'boolean',
    ];

    public function question()
    {
        return $this->belongsTo(Question::class);
    }

    public function quizAnswers()
    {
        return $this->hasMany(QuizAnswer::class, 'selected_option_id');
    }
}
