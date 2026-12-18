<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Project extends Model
{
    protected $fillable = [
        'course_id',
        'title',
        'description',
        'instructions',
        'example_image',
        'total_stages',
        'max_grade',
        'passing_grade',
        'is_required',
    ];

    // Send these columns as true/false instead of 1/0.
    protected $casts = [
        'is_required' => 'boolean',
    ];

    public function course()
    {
        return $this->belongsTo(Course::class);
    }

    public function submissions()
    {
        return $this->hasMany(Submission::class);
    }
}
