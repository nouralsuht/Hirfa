<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\QuizAttempt;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Grade the written quiz answers (short answer and essay).
 * Attempts with written answers wait here with the status "submitted".
 */
class QuizGradingController extends Controller
{
    /**
     * GET /api/instructor/quiz-attempts
     * The attempts waiting for grading, oldest first.
     */
    public function index(Request $request)
    {
        $courseIds = $request->user()->courses()->pluck('id');

        return QuizAttempt::query()
            ->where('status', 'submitted')
            ->whereHas('quiz', function ($query) use ($courseIds) {
                $query->whereIn('course_id', $courseIds);
            })
            ->with(['student:id,name', 'quiz:id,title,course_id', 'quiz.course:id,title'])
            ->oldest('submitted_at')
            ->paginate(15);
    }

    /**
     * GET /api/instructor/quiz-attempts/{attempt}
     * The attempt with every answer, the question and its model answer.
     */
    public function show(Request $request, QuizAttempt $attempt)
    {
        $this->ownCourseOrFail($request, $attempt->quiz->course);

        return $attempt->load([
            'student:id,name',
            'quiz:id,title,passing_score',
            'quizAnswers.question',
            'quizAnswers.selectedOption:id,option_text',
        ]);
    }

    /**
     * POST /api/instructor/quiz-attempts/{attempt}/grade
     * Gives points to every written answer, then calculates the final result.
     *
     * Body example:
     * { "answers": [
     *     { "id": 12, "points_earned": 4, "feedback": "Good, but mention the kiln temperature." }
     * ] }
     */
    public function grade(Request $request, QuizAttempt $attempt)
    {
        $quiz = $attempt->quiz;
        $this->ownCourseOrFail($request, $quiz->course);

        if ($attempt->status !== 'submitted') {
            return response()->json(['message' => 'This attempt is not waiting for grading.'], 422);
        }

        $data = $request->validate([
            'answers' => ['required', 'array'],
            'answers.*.id' => ['required', 'integer'],
            'answers.*.points_earned' => ['required', 'numeric', 'min:0'],
            'answers.*.feedback' => ['nullable', 'string', 'max:5000'],
        ]);

        $grades = collect($data['answers'])->keyBy('id');
        $answers = $attempt->quizAnswers()->with('question')->get();

        // Every written answer needs a grade before the result can be final.
        foreach ($answers as $answer) {
            $isWritten = in_array($answer->question->question_type, ['short_answer', 'essay']);

            if (! $isWritten) {
                continue;
            }

            $grade = $grades->get($answer->id);

            if ($grade === null) {
                throw ValidationException::withMessages(['answers' => 'Give points to every written answer.']);
            }

            if ($grade['points_earned'] > $answer->question->points) {
                throw ValidationException::withMessages(['answers' => 'An answer cannot earn more points than its question is worth.']);
            }
        }

        DB::transaction(function () use ($attempt, $quiz, $answers, $grades) {
            $totalPoints = 0;
            $earnedPoints = 0;

            foreach ($answers as $answer) {
                $grade = $grades->get($answer->id);
                $isWritten = in_array($answer->question->question_type, ['short_answer', 'essay']);

                if ($isWritten) {
                    $answer->update([
                        'points_earned' => $grade['points_earned'],
                        'is_correct' => $grade['points_earned'] > 0,
                        'feedback' => $grade['feedback'] ?? null,
                    ]);
                }

                $totalPoints += $answer->question->points;
                $earnedPoints += $answer->points_earned;
            }

            $score = $totalPoints > 0 ? round($earnedPoints / $totalPoints * 100, 2) : 0;

            $attempt->update([
                'status' => 'graded',
                'score' => $score,
                'is_passed' => $score >= $quiz->passing_score,
            ]);
        });

        // Passing this quiz may complete the course for the student.
        $enrollment = $attempt->student->enrollmentFor($quiz->course);

        if ($enrollment !== null) {
            $enrollment->completeIfFinished();
        }

        return [
            'message' => 'Quiz graded.',
            'attempt' => $attempt->fresh(),
        ];
    }
}
