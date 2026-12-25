<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Course;
use Illuminate\Http\Request;

/**
 * Step 2 of the student flow: explore categories and courses.
 * These routes are public, so visitors can browse before they register.
 */
class CourseCatalogController extends Controller
{
    /**
     * GET /api/categories
     */
    public function categories()
    {
        return Category::query()
            ->withCount(['courses' => function ($query) {
                $query->where('status', 'published');
            }])
            ->orderBy('name')
            ->get();
    }

    /**
     * GET /api/courses
     * Optional filters: ?category=pottery  ?level=beginner  ?search=clay  ?free=1
     *   ?price=free|under-20|20-40|over-40 (JOD)   ?min_rating=4 (average course rating)
     */
    public function index(Request $request)
    {
        $request->validate([
            'category' => ['nullable', 'string'],
            'level' => ['nullable', 'in:beginner,intermediate,advanced'],
            'search' => ['nullable', 'string', 'max:100'],
            'free' => ['nullable', 'boolean'],
            'price' => ['nullable', 'in:free,under-20,20-40,over-40'],
            'min_rating' => ['nullable', 'numeric', 'min:1', 'max:5'],
        ]);

        $courses = Course::query()
            ->where('status', 'published')
            ->with(['category:id,name,slug', 'instructor:id,name'])
            ->withCount('enrollments')
            ->withAvg('reviews', 'course_rating')
            // Total video time in seconds, sent as "lessons_sum_duration".
            ->withSum('lessons', 'duration');

        if ($request->filled('category')) {
            $slug = $request->input('category');

            $courses->whereHas('category', function ($query) use ($slug) {
                $query->where('slug', $slug);
            });
        }

        if ($request->filled('level')) {
            $courses->where('level', $request->input('level'));
        }

        if ($request->filled('search')) {
            $courses->where('title', 'like', '%'.$request->input('search').'%');
        }

        if ($request->boolean('free')) {
            $courses->where('price', 0);
        }

        // Price bands in JOD. "Under 20" leaves the free courses out.
        match ($request->input('price')) {
            'free' => $courses->where('price', 0),
            'under-20' => $courses->where('price', '>', 0)->where('price', '<', 20),
            '20-40' => $courses->whereBetween('price', [20, 40]),
            'over-40' => $courses->where('price', '>', 40),
            default => null,
        };

        // Courses rated at least this much on average; unrated courses are left out.
        if ($request->filled('min_rating')) {
            $courses->whereRaw(
                '(select avg(reviews.course_rating) from reviews where reviews.course_id = courses.id) >= ?',
                [(float) $request->input('min_rating')]
            );
        }

        return $courses->latest('published_at')->paginate(12);
    }

    /**
     * GET /api/courses/{course}
     * Course details, instructor information, required materials and the
     * list of lessons (titles only, the lesson content needs an enrollment).
     */
    public function show(Course $course)
    {
        // Direct links follow the same visibility rule as the public course listing.
        abort_if($course->status !== 'published', 404);

        $course->load([
            'category:id,name,slug',
            'instructor:id,name,profile_image',
            'instructor.instructorProfile:id,user_id,bio,specialization,experience_years',
            'materials',
            'sections' => function ($query) {
                $query->orderBy('position_order');
            },
            'sections.lessons' => function ($query) {
                $query->select('id', 'section_id', 'title', 'duration', 'order', 'is_preview')->orderBy('order');
            },
        ]);

        $course->loadCount(['enrollments', 'reviews']);
        $course->loadAvg('reviews', 'course_rating');
        $course->loadAvg('reviews', 'instructor_rating');

        // Tell the frontend if the logged in user is already enrolled.
        // This route is public, so there may be no user at all.
        $user = auth('sanctum')->user();
        $isEnrolled = $user !== null && $user->enrollmentFor($course) !== null;

        return [
            'course' => $course,
            'reviews' => $course->reviews()->with('student:id,name')->latest()->take(10)->get(),
            'is_enrolled' => $isEnrolled,
        ];
    }
}
