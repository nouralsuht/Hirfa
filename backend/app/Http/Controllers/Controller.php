<?php

namespace App\Http\Controllers;

use App\Models\Course;
use Illuminate\Http\Request;

abstract class Controller
{
    /**
     * Get the logged in student's enrollment in a course.
     * Stops the request with a 403 error when they are not enrolled.
     */
    protected function enrollmentOrFail(Request $request, Course $course)
    {
        $enrollment = $request->user()->enrollmentFor($course);

        abort_if($enrollment === null, 403, 'You are not enrolled in this course.');

        return $enrollment;
    }

    /**
     * Makes sure the logged in instructor owns the course.
     * Stops the request with a 403 error when the course belongs to someone else.
     */
    protected function ownCourseOrFail(Request $request, Course $course): void
    {
        abort_if($course->instructor_id !== $request->user()->id, 403, 'This course does not belong to you.');
    }
}
