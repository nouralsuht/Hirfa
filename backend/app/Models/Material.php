<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Material extends Model
{
    protected $fillable = [
        'course_id',
        'name',
        'description',
        'quantity',
        'image',
        'estimated_cost',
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
}
