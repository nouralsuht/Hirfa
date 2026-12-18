<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class InstructorProfile extends Model
{
    protected $fillable = [
        'user_id',
        'bio',
        'specialization',
        'experience_years',
        'portfolio_url',
        'approval_status',
        'rejection_reason',
        'approved_by',
        'approved_at',
        'city',
        'teaching_experience',
        'submitted_at',
        'instructor_terms_accepted_at',
        'accuracy_confirmed_at',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function documents()
    {
        return $this->hasMany(InstructorDocument::class);
    }
}
