<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use Illuminate\Http\Request;

/**
 * Step 3 of the student flow: enroll in a course.
 * Also gives the student dashboard its "my courses" list.
 */
class EnrollmentController extends Controller
{
    /**
     * GET /api/student/courses
     * The courses the student is enrolled in, with their progress.
     */
    public function index(Request $request)
    {
        $enrollments = $request->user()->enrollments()
            ->where('status', '!=', 'cancelled')
            ->with(['course:id,title,slug,thumbnail,level,instructor_id', 'course.instructor:id,name'])
            ->latest('enrolled_at')
            ->get();

        $result = [];

        foreach ($enrollments as $enrollment) {
            // The instructor may have approved the last project stage since the
            // student's last visit, so check again if the course is finished.
            $enrollment->completeIfFinished();

            $result[] = [
                'id' => $enrollment->id,
                'status' => $enrollment->status,
                'enrolled_at' => $enrollment->enrolled_at,
                'course' => $enrollment->course,
                'progress' => $enrollment->progress(),
            ];
        }

        return $result;
    }

    /**
     * POST /api/student/courses/{course}/enroll
     * Free courses only. Paid courses go through the checkout first.
     */
    public function store(Request $request, Course $course)
    {
        abort_if($course->status !== 'published', 404);

        $student = $request->user();

        if ($student->enrollmentFor($course) !== null) {
            return response()->json(['message' => 'You are already enrolled in this course.'], 422);
        }

        // Paid enrollment is handled after checkout confirmation, outside this free enrollment route.
        if ($course->price > 0) {
            return response()->json(['message' => 'This course is paid. Please go to the checkout.'], 422);
        }

        // updateOrCreate also brings back an enrollment that was cancelled before.
        $enrollment = $student->enrollments()->updateOrCreate(
            ['course_id' => $course->id],
            ['status' => 'active', 'enrolled_at' => now()],
        );

        return response()->json([
            'message' => 'You are enrolled.',
            'enrollment' => $enrollment,
        ], 201);
    }
}
