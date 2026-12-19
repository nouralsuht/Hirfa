<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Course;
use Illuminate\Http\Request;

/**
 * Moderate courses: inspect them and archive the problematic ones.
 *
 * Archiving only changes the course status. Nothing is deleted, so the
 * enrollments, progress, grades and certificates of the students stay.
 */
class CourseController extends Controller
{
    /**
     * GET /api/admin/courses
     * Optional filters: ?status=published  ?search=clay
     */
    public function index(Request $request)
    {
        $request->validate([
            'status' => ['nullable', 'in:draft,published,archived'],
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        $courses = Course::query()
            ->with(['instructor:id,name', 'category:id,name'])
            ->withCount('enrollments');

        if ($request->filled('status')) {
            $courses->where('status', $request->input('status'));
        }

        if ($request->filled('search')) {
            $courses->where('title', 'like', '%'.$request->input('search').'%');
        }

        return $courses->latest()->paginate(20);
    }

    /**
     * GET /api/admin/courses/{course}
     * The whole course, so the admin can inspect its content.
     */
    public function show(Course $course)
    {
        $course->load([
            'instructor:id,name,email',
            'category:id,name',
            'materials',
            'sections' => function ($query) {
                $query->orderBy('position_order');
            },
            'sections.lessons' => function ($query) {
                $query->orderBy('order');
            },
            'quizzes.questions.questionOptions',
            'projects',
        ]);

        return $course->loadCount(['enrollments', 'reviews']);
    }

    /**
     * POST /api/admin/courses/{course}/archive
     * Hides the course from the catalog. The instructor cannot publish it again.
     */
    public function archive(Course $course)
    {
        $course->update(['status' => 'archived']);

        return ['message' => 'Course archived.', 'course' => $course];
    }

    /**
     * POST /api/admin/courses/{course}/restore
     * Brings an archived course back to the catalog.
     */
    public function restore(Course $course)
    {
        if ($course->status !== 'archived') {
            return response()->json(['message' => 'Only archived courses can be restored.'], 422);
        }

        // Restoration publishes immediately; it does not return the course to a draft review step.
        $course->update(['status' => 'published']);

        return ['message' => 'Course restored.', 'course' => $course];
    }
}
