<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Quiz;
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
        $courseIds = $request->user()->courses()->pluck('id');

        // Only graded attempts have a final score.
        $graded = function ($query) {
            $query->where('status', 'graded');
        };

        return Quiz::whereIn('course_id', $courseIds)
            ->with('course:id,title')
            ->withCount('questions')
            ->withCount(['quizAttempts as attempts_count' => $graded])
            ->withCount(['quizAttempts as passed_count' => function ($query) {
                $query->where('status', 'graded')->where('is_passed', true);
            }])
            ->withAvg(['quizAttempts as average_score' => $graded], 'score')
            ->latest()
            ->get();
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
