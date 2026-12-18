<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Enrollment extends Model
{
    protected $fillable = [
        'student_id',
        'course_id',
        'enrolled_at',
        'status',
    ];

    public function student()
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function course()
    {
        return $this->belongsTo(Course::class);
    }

    public function lessonProgress()
    {
        return $this->hasMany(LessonProgress::class);
    }

    public function certificate()
    {
        return $this->hasOne(Certificate::class);
    }

    /**
     * How far the student is in the course.
     *
     * A course is finished when the student has:
     *  - completed every lesson,
     *  - passed every required quiz,
     *  - had every stage of every required project approved.
     */
    public function progress(): array
    {
        $course = $this->course;

        // Lessons
        $totalLessons = $course->lessons()->count();
        $completedLessons = $this->lessonProgress()->where('is_completed', true)->count();

        // Required quizzes: passed when at least one attempt is passed.
        $requiredQuizzes = $course->quizzes()->where('status', 'published')->where('is_required', true)->get();
        $passedQuizzes = 0;

        foreach ($requiredQuizzes as $quiz) {
            $passed = $quiz->quizAttempts()
                ->where('student_id', $this->student_id)
                ->where('is_passed', true)
                ->exists();

            if ($passed) {
                $passedQuizzes++;
            }
        }

        // Required projects: approved when every stage has a "graded" submission.
        $requiredProjects = $course->projects()->where('is_required', true)->get();
        $approvedProjects = 0;

        foreach ($requiredProjects as $project) {
            $approvedStages = $project->submissions()
                ->where('student_id', $this->student_id)
                ->where('status', 'graded')
                ->distinct()
                ->count('stage_number');

            if ($approvedStages >= $project->total_stages) {
                $approvedProjects++;
            }
        }

        $total = $totalLessons + $requiredQuizzes->count() + $requiredProjects->count();
        $done = $completedLessons + $passedQuizzes + $approvedProjects;

        return [
            'total_lessons' => $totalLessons,
            'completed_lessons' => $completedLessons,
            'required_quizzes' => $requiredQuizzes->count(),
            'passed_quizzes' => $passedQuizzes,
            'required_projects' => $requiredProjects->count(),
            'approved_projects' => $approvedProjects,
            'percent' => $total > 0 ? (int) round($done / $total * 100) : 0,
            'is_finished' => $total > 0 && $done === $total,
        ];
    }

    /**
     * If the student has finished everything, mark the enrollment as completed
     * and give them a certificate. Safe to call many times.
     */
    public function completeIfFinished(): void
    {
        if ($this->status !== 'active' || ! $this->progress()['is_finished']) {
            return;
        }

        $this->update(['status' => 'completed']);

        if (! $this->certificate()->exists()) {
            $code = 'HIRFA-'.strtoupper(Str::random(10));

            $this->certificate()->create([
                'certificate_code' => $code,
                'certificate_url' => '/certificates/'.$code, // page on the frontend
                'issued_at' => now(),
            ]);
        }
    }
}
