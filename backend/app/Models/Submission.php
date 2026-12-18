<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Submission extends Model
{
    protected $fillable = [
        'project_id',
        'student_id',
        'stage_number',
        'description',
        'file_url',
        'grade',
        'feedback',
        'ai_feedback',
        'status',
        'is_public',
        'submitted_at',
        'graded_at',
    ];

    // Send these columns as true/false instead of 1/0.
    protected $casts = [
        'is_public' => 'boolean',
    ];

    public function project()
    {
        return $this->belongsTo(Project::class);
    }

    public function student()
    {
        return $this->belongsTo(User::class, 'student_id');
    }
}
