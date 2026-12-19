<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'phone',
        'profile_image',
        'status',
        'terms_accepted_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /**
     * The frontend page this user should be sent to after login.
     */
    public function redirectPath()
    {
        if ($this->role === 'admin') {
            return '/admin/dashboard';
        }

        if ($this->role === 'instructor') {
            $access = $this->instructorAccess();

            if ($access === 'approved') {
                return '/instructor/dashboard';
            }

            if ($access === 'rejected') {
                return '/instructor/rejected';
            }

            return '/instructor/pending';
        }

        return '/student/dashboard';
    }

    /**
     * Where an instructor stands: 'approved', 'rejected' or 'pending'.
     *
     * The account status decides: an ACTIVE instructor has the dashboard, also
     * when no application was approved (an admin can activate an account
     * directly). An instructor who is not active waits, and sees the rejection
     * when the last application was rejected.
     */
    public function instructorAccess(): string
    {
        if ($this->status === 'active') {
            return 'approved';
        }

        return $this->instructorProfile()->value('approval_status') === 'rejected' ? 'rejected' : 'pending';
    }

    public function authPayload(): array
    {
        $payload = $this->only(['id', 'name', 'email', 'role', 'status']);

        if ($this->role === 'instructor') {
            // 'approved' for every active instructor: see instructorAccess().
            $payload['approval_status'] = $this->instructorAccess();
        }

        return $payload;
    }

    public function instructorProfile()
    {
        return $this->hasOne(InstructorProfile::class);
    }

    public function approvedProfiles()
    {
        return $this->hasMany(InstructorProfile::class, 'approved_by');
    }

    public function courses()
    {
        return $this->hasMany(Course::class, 'instructor_id');
    }

    public function enrollments()
    {
        return $this->hasMany(Enrollment::class, 'student_id');
    }

    /**
     * The student's enrollment in a course, or null when they are not enrolled.
     * A cancelled enrollment does not count.
     */
    public function enrollmentFor(Course $course)
    {
        return $this->enrollments()
            ->where('course_id', $course->id)
            ->where('status', '!=', 'cancelled')
            ->first();
    }

    public function quizAttempts()
    {
        return $this->hasMany(QuizAttempt::class, 'student_id');
    }

    public function submissions()
    {
        return $this->hasMany(Submission::class, 'student_id');
    }

    public function payments()
    {
        return $this->hasMany(Payment::class, 'student_id');
    }

    public function reviews()
    {
        return $this->hasMany(Review::class, 'student_id');
    }
}
