<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\QuizAttempt;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * Manage students: who is enrolled in a course and how they are doing.
 */
class StudentController extends Controller
{
    /** A paginated view of enrollments across the instructor's courses. */
    public function all(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'course_id' => ['nullable', 'integer'],
            'course' => ['nullable', 'integer'],
            'status' => ['nullable', 'in:active,completed'],
            'sort' => ['nullable', 'in:recent,oldest,student'],
            'per_page' => ['nullable', 'integer', 'in:10,25,50,100'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);
        $courses = $request->user()->courses()->orderBy('title')->get(['id', 'title']);
        $ownedCourseIds = $request->user()->courses()->select('id');
        $all = Enrollment::whereIn('course_id', $ownedCourseIds)->where('status', '!=', 'cancelled');
        $query = (clone $all)->with(['student:id,name,email', 'course:id,title']);

        if (! empty($filters['course_id']) || ! empty($filters['course'])) {
            $query->where('course_id', $filters['course_id'] ?? $filters['course']);
        }
        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['search'])) {
            $term = '%'.trim($filters['search']).'%';
            $query->where(fn ($search) => $search
                ->whereHas('student', fn ($student) => $student->where('name', 'like', $term)->orWhere('email', 'like', $term))
                ->orWhereHas('course', fn ($course) => $course->where('title', 'like', $term)));
        }

        match ($filters['sort'] ?? 'recent') {
            'oldest' => $query->orderBy('enrolled_at')->orderBy('id'),
            'student' => $query->orderBy(User::select('name')->whereColumn('users.id', 'enrollments.student_id'))->orderBy('id'),
            default => $query->latest('enrolled_at'),
        };

        $items = $query->paginate($filters['per_page'] ?? 10);
        $items->getCollection()->transform(fn ($enrollment) => [
            'student' => $enrollment->student,
            'course' => $enrollment->course,
            'status' => $enrollment->status,
            'enrolled_at' => $enrollment->enrolled_at,
            'progress' => $enrollment->progress(),
        ]);

        return [
            'items' => $items,
            'courses' => $courses,
            'summary' => [
                'people' => (clone $all)->distinct()->count('student_id'),
                'enrollments' => (clone $all)->count(),
                'active' => (clone $all)->where('status', 'active')->count(),
                'completed' => (clone $all)->where('status', 'completed')->count(),
                'courses' => $courses->count(),
            ],
        ];
    }

    /**
     * GET /api/instructor/courses/{course}/students
     */
    public function index(Request $request, Course $course)
    {
        $this->ownCourseOrFail($request, $course);
        $filters = $request->validate(['limit' => ['nullable', 'integer', 'min:1', 'max:100']]);

        $enrollments = $course->enrollments()
            ->where('status', '!=', 'cancelled')
            ->with('student:id,name,email')
            ->latest('enrolled_at')
            ->when(isset($filters['limit']), fn ($query) => $query->take($filters['limit']))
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
