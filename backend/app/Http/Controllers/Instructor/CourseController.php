<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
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
        if (! $request->boolean('paginated')) {
            return $request->user()->courses()
                ->with('category:id,name')
                ->withCount('enrollments')
                ->latest()
                ->get();
        }

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:published,draft,archived'],
            'category_id' => ['nullable', 'integer'],
            'sort' => ['nullable', 'in:recent,students,title'],
            'per_page' => ['nullable', 'integer', 'in:10,25,50,100'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);
        $instructorId = $request->user()->id;
        $query = Course::where('instructor_id', $instructorId)
            ->with('category:id,name')
            ->withCount('enrollments');

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['category_id'])) {
            $query->where('category_id', $filters['category_id']);
        }
        if (! empty($filters['search'])) {
            $term = '%'.trim($filters['search']).'%';
            $query->where(function ($search) use ($term) {
                $search->where('title', 'like', $term)
                    ->orWhere('description', 'like', $term)
                    ->orWhereHas('category', fn ($category) => $category->where('name', 'like', $term));
            });
        }

        match ($filters['sort'] ?? 'recent') {
            'students' => $query->orderByDesc('enrollments_count')->orderByDesc('id'),
            'title' => $query->orderBy('title')->orderBy('id'),
            default => $query->latest(),
        };

        $ownedCourses = Course::where('instructor_id', $instructorId);
        return [
            'items' => $query->paginate($filters['per_page'] ?? 10),
            'summary' => [
                'total' => (clone $ownedCourses)->count(),
                'published' => (clone $ownedCourses)->where('status', 'published')->count(),
                'draft' => (clone $ownedCourses)->where('status', 'draft')->count(),
                'archived' => (clone $ownedCourses)->where('status', 'archived')->count(),
                'enrollments' => Enrollment::whereIn('course_id', (clone $ownedCourses)->select('id'))->count(),
            ],
            'categories' => Category::whereHas('courses', fn ($courses) => $courses->where('instructor_id', $instructorId))
                ->orderBy('name')->get(['id', 'name']),
        ];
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
