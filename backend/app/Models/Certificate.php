<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Certificate extends Model
{
    protected $fillable = [
        'enrollment_id',
        'certificate_code',
        'certificate_url',
        'issued_at',
    ];

    public function enrollment()
    {
        return $this->belongsTo(Enrollment::class);
    }
}
