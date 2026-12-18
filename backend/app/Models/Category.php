<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Category extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'description',
        'image',
    ];

    public function courses()
    {
        return $this->hasMany(Course::class);
    }

    /**
     * All enrollments in the courses of this category.
     */
    public function enrollments()
    {
        return $this->hasManyThrough(Enrollment::class, Course::class);
    }
}
