<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class InstructorDocument extends Model
{
    protected $fillable = ['kind', 'path', 'original_name'];

    protected $hidden = ['path'];

    public function instructorProfile()
    {
        return $this->belongsTo(InstructorProfile::class);
    }
}
