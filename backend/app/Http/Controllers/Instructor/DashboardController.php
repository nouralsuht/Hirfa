<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Payment;
use App\Models\QuizAttempt;
use App\Models\Review;
use App\Models\Submission;
use Illuminate\Http\Request;

/**
 * The instructor dashboard: courses, learners, pending work, sales and ratings.
 */
class DashboardController extends Controller
{
    /**
     * GET /api/instructor/dashboard
     */
    public function index(Request $request)
    {
        $instructor = $request->user();

        // Keep the course scope in SQL instead of loading every course id into PHP.
        $courseIds = Course::query()->select('id')->where('instructor_id', $instructor->id);

        $pendingSubmissions = Submission::where('status', 'submitted')
            ->whereHas('project', function ($query) use ($courseIds) {
                $query->whereIn('course_id', $courseIds);
            })
            ->count();

        $quizzesToGrade = QuizAttempt::where('status', 'submitted')
            ->whereHas('quiz', function ($query) use ($courseIds) {
                $query->whereIn('course_id', $courseIds);
            })
            ->count();

        $averageRating = Review::whereIn('course_id', $courseIds)->avg('course_rating');

        return [
            'stats' => [
                'courses' => $instructor->courses()->count(),
                'published_courses' => $instructor->courses()->where('status', 'published')->count(),
                'learners' => Enrollment::whereIn('course_id', $courseIds)->distinct()->count('student_id'),
                'pending_submissions' => $pendingSubmissions,
                'quizzes_to_grade' => $quizzesToGrade,
                'sales_total' => (float) Payment::whereIn('course_id', $courseIds)->where('status', 'completed')->sum('amount'),
                'average_rating' => $averageRating ? round($averageRating, 1) : null,
            ],
            'courses' => $instructor->courses()
                ->select('id', 'title', 'slug', 'status', 'price', 'thumbnail')
                ->withCount('enrollments')
                ->withAvg('reviews', 'course_rating')
                ->latest()
                ->take(10)
                ->get(),
            // Recent activity: the latest students who joined a course.
            'recent_enrollments' => Enrollment::whereIn('course_id', $courseIds)
                ->with(['student:id,name', 'course:id,title'])
                ->latest('enrolled_at')
                ->take(5)
                ->get(),
        ];
    }

    /**
     * GET /api/instructor/courses/{course}/stats
     * The performance of one course: learners, sales, ratings and reviews.
     */
    public function course(Request $request, Course $course)
    {
        $this->ownCourseOrFail($request, $course);

        $averageCourseRating = $course->reviews()->avg('course_rating');
        $averageInstructorRating = $course->reviews()->avg('instructor_rating');

        return [
            'course' => $course->only(['id', 'title', 'slug', 'status', 'price']),
            'stats' => [
                'learners' => $course->enrollments()->where('status', '!=', 'cancelled')->count(),
                'completed' => $course->enrollments()->where('status', 'completed')->count(),
                'sales_count' => $course->payments()->where('status', 'completed')->count(),
                'sales_total' => (float) $course->payments()->where('status', 'completed')->sum('amount'),
                'reviews_count' => $course->reviews()->count(),
                'average_course_rating' => $averageCourseRating ? round($averageCourseRating, 1) : null,
                'average_instructor_rating' => $averageInstructorRating ? round($averageInstructorRating, 1) : null,
            ],
            'reviews' => $course->reviews()->with('student:id,name')->latest()->take(20)->get(),
        ];
    }
}
