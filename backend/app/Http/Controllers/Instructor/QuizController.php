<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Question;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use Illuminate\Http\Request;

/**
 * The quizzes of a course. The questions are in QuestionController.
 */
class QuizController extends Controller
{
    /**
     * GET /api/instructor/quizzes
     * Every quiz of the instructor's courses, with how students did in it.
     */
    public function index(Request $request)
    {
        // Only graded attempts have a final score.
        $graded = function ($query) {
            $query->where('status', 'graded');
        };

        $query = Quiz::whereIn('course_id', $request->user()->courses()->select('id'))
            ->with('course:id,title')
            ->withCount('questions')
            ->withCount(['quizAttempts as attempts_count' => $graded])
            ->withCount(['quizAttempts as passed_count' => function ($query) {
                $query->where('status', 'graded')->where('is_passed', true);
            }])
            ->withAvg(['quizAttempts as average_score' => $graded], 'score');

        if (! $request->boolean('paginated')) {
            return $query->latest()->get();
        }

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:published,draft,archived'],
            'course_id' => ['nullable', 'integer'],
            'sort' => ['nullable', 'in:recent,title,questions'],
            'per_page' => ['nullable', 'integer', 'in:10,25,50,100'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);
        $ownedCourses = $request->user()->courses()->select('id');
        $ownedQuizzes = Quiz::whereIn('course_id', $ownedCourses);

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['course_id'])) {
            $query->where('course_id', $filters['course_id']);
        }
        if (! empty($filters['search'])) {
            $term = '%'.trim($filters['search']).'%';
            $query->where(fn ($search) => $search->where('title', 'like', $term)
                ->orWhereHas('course', fn ($course) => $course->where('title', 'like', $term)));
        }

        $attempts = QuizAttempt::whereIn('quiz_id', (clone $ownedQuizzes)->select('id'))->where('status', 'graded');

        match ($filters['sort'] ?? 'recent') {
            'title' => $query->orderBy('title')->orderBy('id'),
            'questions' => $query->orderByDesc('questions_count')->orderByDesc('id'),
            default => $query->latest(),
        };

        return [
            'items' => $query->paginate($filters['per_page'] ?? 10),
            'summary' => [
                'total' => (clone $ownedQuizzes)->count(),
                'published' => (clone $ownedQuizzes)->where('status', 'published')->count(),
                'draft' => (clone $ownedQuizzes)->where('status', 'draft')->count(),
                'archived' => (clone $ownedQuizzes)->where('status', 'archived')->count(),
                'questions' => Question::whereIn('quiz_id', (clone $ownedQuizzes)->select('id'))->count(),
                'attempts' => (clone $attempts)->count(),
                'passed' => (clone $attempts)->where('is_passed', true)->count(),
            ],
            'courses' => Course::whereIn('id', (clone $ownedQuizzes)->select('course_id'))->orderBy('title')->get(['id', 'title']),
        ];
    }

    /**
     * GET /api/instructor/quizzes/{quiz}
     * One quiz with its course and its questions.
     */
    public function show(Request $request, Quiz $quiz)
    {
        $this->ownCourseOrFail($request, $quiz->course);

        return $quiz->load(['course:id,title', 'questions.questionOptions']);
    }

    /**
     * POST /api/instructor/courses/{course}/quizzes
     */
    public function store(Request $request, Course $course)
    {
        $this->ownCourseOrFail($request, $course);

        $data = $request->validate($this->rules());

        // A new quiz has no questions yet, so it cannot be published right away.
        if ($data['status'] === 'published') {
            return response()->json(['message' => 'Create the quiz as a draft, add questions, then publish it.'], 422);
        }

        $quiz = $course->quizzes()->create($data);

        return response()->json(['quiz' => $quiz], 201);
    }

    /**
     * PUT /api/instructor/quizzes/{quiz}
     */
    public function update(Request $request, Quiz $quiz)
    {
        $this->ownCourseOrFail($request, $quiz->course);

        $data = $request->validate($this->rules());

        // Students can only take a quiz that has questions.
        if ($data['status'] === 'published' && $quiz->questions()->count() === 0) {
            return response()->json(['message' => 'Add at least one question before publishing the quiz.'], 422);
        }

        $quiz->update($data);

        return ['quiz' => $quiz->withoutRelations()];
    }

    /**
     * DELETE /api/instructor/quizzes/{quiz}
     */
    public function destroy(Request $request, Quiz $quiz)
    {
        $this->ownCourseOrFail($request, $quiz->course);

        $quiz->delete();

        return ['message' => 'Quiz deleted.'];
    }

    private function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'passing_score' => ['required', 'numeric', 'min:0', 'max:100'], // a percentage
            'time_limit' => ['required', 'integer', 'min:0'], // in minutes
            'max_attempts' => ['required', 'integer', 'min:1', 'max:20'],
            'is_required' => ['required', 'boolean'],
            'status' => ['required', 'in:draft,published,archived'],
        ];
    }
}
