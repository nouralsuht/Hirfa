<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\QuizAttempt;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * Manage students: who is enrolled in a course and how they are doing.
 */
class StudentController extends Controller
{
    /**
     * GET /api/instructor/courses/{course}/students
     */
    public function index(Request $request, Course $course)
    {
        $this->ownCourseOrFail($request, $course);

        $enrollments = $course->enrollments()
            ->where('status', '!=', 'cancelled')
            ->with('student:id,name,email')
            ->latest('enrolled_at')
            ->get();

        $result = [];

        foreach ($enrollments as $enrollment) {
            $result[] = [
                'student' => $enrollment->student,
                'status' => $enrollment->status,
                'enrolled_at' => $enrollment->enrolled_at,
                'progress' => $enrollment->progress(),
            ];
        }

        return $result;
    }

    /**
     * GET /api/instructor/courses/{course}/students/{student}
     * One learner's details: lesson progress, quiz results and project submissions.
     */
    public function show(Request $request, Course $course, User $student)
    {
        $this->ownCourseOrFail($request, $course);

        $enrollment = $student->enrollmentFor($course);
        abort_if($enrollment === null, 404, 'This student is not enrolled in the course.');

        $quizAttempts = QuizAttempt::where('student_id', $student->id)
            ->whereIn('quiz_id', $course->quizzes()->pluck('id'))
            ->with('quiz:id,title,passing_score')
            ->latest()
            ->get();

        $submissions = Submission::where('student_id', $student->id)
            ->whereIn('project_id', $course->projects()->pluck('id'))
            ->with('project:id,title,total_stages')
            ->orderBy('project_id')
            ->orderBy('stage_number')
            ->get();

        return [
            'student' => $student->only(['id', 'name', 'email']),
            'status' => $enrollment->status,
            'enrolled_at' => $enrollment->enrolled_at,
            'progress' => $enrollment->progress(),
            'lessons' => $enrollment->lessonProgress()->with('lesson:id,title')->get(),
            'quiz_attempts' => $quizAttempts,
            'submissions' => $submissions,
        ];
    }
}
