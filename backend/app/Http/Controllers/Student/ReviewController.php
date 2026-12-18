<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use Illuminate\Http\Request;

/**
 * Step 8 of the student flow: review the course and the instructor.
 */
class ReviewController extends Controller
{
    /**
     * POST /api/student/courses/{course}/review
     * Only after completing the course. Sending it again updates the review.
     */
    public function store(Request $request, Course $course)
    {
        $enrollment = $this->enrollmentOrFail($request, $course);

        if ($enrollment->status !== 'completed') {
            return response()->json(['message' => 'You can review a course after you complete it.'], 422);
        }

        $data = $request->validate([
            'course_rating' => ['required', 'integer', 'min:1', 'max:5'],
            'instructor_rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['nullable', 'string', 'max:2000'],
        ]);

        $review = $request->user()->reviews()->updateOrCreate(
            ['course_id' => $course->id],
            $data,
        );

        return response()->json(['review' => $review], 201);
    }
}
