<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Create a course: the course information, pricing and publishing.
 * Materials, sections, lessons, quizzes and projects have their own controllers.
 */
class CourseController extends Controller
{
    /**
     * GET /api/instructor/courses
     */
    public function index(Request $request)
    {
        return $request->user()->courses()
            ->with('category:id,name')
            ->withCount('enrollments')
            ->latest()
            ->get();
    }

    /**
     * POST /api/instructor/courses
     * A new course always starts as a draft.
     */
    public function store(Request $request)
    {
        $data = $request->validate($this->rules());

        // The slug is the title in URL form plus a few random letters to keep it unique,
        // for example "pottery-basics-x7k2pq".
        $data['slug'] = Str::slug($data['title']).'-'.Str::lower(Str::random(6));
        $data['status'] = 'draft';

        $course = $request->user()->courses()->create($data);

        return response()->json(['course' => $course], 201);
    }

    /**
     * GET /api/instructor/courses/{course}
     * The whole course with everything inside it, for the course editor.
     */
    public function show(Request $request, Course $course)
    {
        $this->ownCourseOrFail($request, $course);

        return $course->load([
            'category:id,name',
            'materials',
            'sections' => function ($query) {
                $query->orderBy('position_order');
            },
            'sections.lessons' => function ($query) {
                $query->orderBy('order');
            },
            'quizzes.questions' => function ($query) {
                $query->orderBy('position');
            },
            'quizzes.questions.questionOptions' => function ($query) {
                $query->orderBy('position');
            },
            'projects',
        ]);
    }

    /**
     * PUT /api/instructor/courses/{course}
     */
    public function update(Request $request, Course $course)
    {
        $this->ownCourseOrFail($request, $course);

        $course->update($request->validate($this->rules()));

        return ['course' => $course];
    }

    /**
     * DELETE /api/instructor/courses/{course}
     * A course that already has students cannot be deleted.
     */
    public function destroy(Request $request, Course $course)
    {
        $this->ownCourseOrFail($request, $course);

        if ($course->enrollments()->exists()) {
            return response()->json(['message' => 'This course has students, so it cannot be deleted. You can unpublish it instead.'], 422);
        }

        $course->delete();

        return ['message' => 'Course deleted.'];
    }

    /**
     * POST /api/instructor/courses/{course}/publish
     * Makes the course visible to students. It needs at least one lesson.
     */
    public function publish(Request $request, Course $course)
    {
        $this->ownCourseOrFail($request, $course);

        if ($course->status === 'archived') {
            return response()->json(['message' => 'This course was archived by an admin.'], 422);
        }

        if ($course->lessons()->count() === 0) {
            return response()->json(['message' => 'Add at least one lesson before publishing.'], 422);
        }

        $course->update(['status' => 'published', 'published_at' => now()]);

        // A course in the catalog always has a picture.
        $course->fillMissingThumbnail();

        return ['message' => 'Course published.', 'course' => $course];
    }

    /**
     * POST /api/instructor/courses/{course}/unpublish
     * Hides the course from the catalog. Students who are already enrolled keep their access.
     */
    public function unpublish(Request $request, Course $course)
    {
        $this->ownCourseOrFail($request, $course);

        if ($course->status === 'archived') {
            return response()->json(['message' => 'This course was archived by an admin.'], 422);
        }

        $course->update(['status' => 'draft']);

        return ['message' => 'Course unpublished.', 'course' => $course];
    }

    /**
     * The validation rules shared by store() and update().
     * A price of 0 means the course is free.
     */
    private function rules(): array
    {
        return [
            'category_id' => ['required', 'exists:categories,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string', 'max:10000'],
            'level' => ['required', 'in:beginner,intermediate,advanced'],
            'price' => ['required', 'numeric', 'min:0', 'max:99999'],
            'learning_outcomes' => ['nullable', 'string', 'max:5000'],
            'thumbnail' => ['nullable', 'string', 'max:255'],
            'preview_video' => ['nullable', 'string', 'max:255'],
        ];
    }
}
