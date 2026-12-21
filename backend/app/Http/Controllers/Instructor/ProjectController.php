<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Project;
use App\Models\Submission;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * The practical projects of a course.
 * "total_stages" is how many stages the student submits, one after the other.
 */
class ProjectController extends Controller
{
    /**
     * GET /api/instructor/projects
     * Every project of the instructor's courses, with how many stage photos
     * students sent in and how many of them still wait for a review.
     */
    public function index(Request $request)
    {
        $query = Project::whereIn('course_id', $request->user()->courses()->select('id'))
            ->with('course:id,title')
            ->withCount('submissions')
            ->withCount(['submissions as waiting_count' => function ($query) {
                $query->where('status', 'submitted');
            }]);

        if (! $request->boolean('paginated')) {
            return $query->latest()->get();
        }

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'course_id' => ['nullable', 'integer'],
            'sort' => ['nullable', 'in:recent,title,submissions'],
            'per_page' => ['nullable', 'integer', 'in:10,25,50,100'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);
        $ownedProjects = Project::whereIn('course_id', $request->user()->courses()->select('id'));
        if (! empty($filters['course_id'])) {
            $query->where('course_id', $filters['course_id']);
        }
        if (! empty($filters['search'])) {
            $term = '%'.trim($filters['search']).'%';
            $query->where(fn ($search) => $search->where('title', 'like', $term)
                ->orWhereHas('course', fn ($course) => $course->where('title', 'like', $term)));
        }

        match ($filters['sort'] ?? 'recent') {
            'title' => $query->orderBy('title')->orderBy('id'),
            'submissions' => $query->orderByDesc('submissions_count')->orderByDesc('id'),
            default => $query->latest(),
        };

        $submissions = Submission::whereIn('project_id', (clone $ownedProjects)->select('id'));

        return [
            'items' => $query->paginate($filters['per_page'] ?? 10),
            'summary' => [
                'total' => (clone $ownedProjects)->count(),
                'courses' => (clone $ownedProjects)->distinct()->count('course_id'),
                'submissions' => (clone $submissions)->count(),
                'waiting' => (clone $submissions)->where('status', 'submitted')->count(),
            ],
            'courses' => Course::whereIn('id', (clone $ownedProjects)->select('course_id'))->orderBy('title')->get(['id', 'title']),
        ];
    }

    /**
     * GET /api/instructor/projects/{project}
     * One project with its course, for the edit page.
     */
    public function show(Request $request, Project $project)
    {
        $this->ownCourseOrFail($request, $project->course);

        return $project->load('course:id,title');
    }

    /**
     * POST /api/instructor/courses/{course}/projects
     */
    public function store(Request $request, Course $course)
    {
        $this->ownCourseOrFail($request, $course);

        $project = $course->projects()->create($this->validateProject($request));

        return response()->json(['project' => $project], 201);
    }

    /**
     * PUT /api/instructor/projects/{project}
     */
    public function update(Request $request, Project $project)
    {
        $this->ownCourseOrFail($request, $project->course);

        $project->update($this->validateProject($request));

        return ['project' => $project->withoutRelations()];
    }

    /**
     * DELETE /api/instructor/projects/{project}
     */
    public function destroy(Request $request, Project $project)
    {
        $this->ownCourseOrFail($request, $project->course);

        $project->delete();

        return ['message' => 'Project deleted.'];
    }

    private function validateProject(Request $request): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string', 'max:5000'],
            'instructions' => ['required', 'string', 'max:10000'],
            'example_image' => ['nullable', 'string', 'max:255'],
            'total_stages' => ['required', 'integer', 'min:1', 'max:20'],
            'max_grade' => ['required', 'integer', 'min:1', 'max:100'],
            'passing_grade' => ['required', 'integer', 'min:0'],
            'is_required' => ['required', 'boolean'],
        ]);

        if ($data['passing_grade'] > $data['max_grade']) {
            throw ValidationException::withMessages(['passing_grade' => 'The passing grade cannot be higher than the maximum grade.']);
        }

        return $data;
    }
}
