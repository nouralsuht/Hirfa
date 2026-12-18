<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Lesson extends Model
{
    protected $fillable = [
        'section_id',
        'title',
        'description',
        'thumbnail',
        'content',
        'video_url',
        'resource_url',
        'duration',
        'order',
        'is_preview',
    ];

    public function section()
    {
        return $this->belongsTo(Section::class);
    }

    public function lessonProgress()
    {
        return $this->hasMany(LessonProgress::class);
    }
}
