<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Step 5 of the student flow: take quizzes and see the results.
 *
 * Multiple choice and true/false questions are graded automatically.
 * Written answers (short answer and essay) are saved for the instructor to grade.
 */
class QuizController extends Controller
{
    /**
     * GET /api/student/courses/{course}/quizzes
     */
    public function index(Request $request, Course $course)
    {
        $this->enrollmentOrFail($request, $course);

        $student = $request->user();
        $quizzes = $course->quizzes()->where('status', 'published')->withCount('questions')->get();
        $result = [];

        foreach ($quizzes as $quiz) {
            $attempts = $quiz->quizAttempts()->where('student_id', $student->id)->get();

            $result[] = [
                'id' => $quiz->id,
                'title' => $quiz->title,
                'description' => $quiz->description,
                'passing_score' => $quiz->passing_score,
                'time_limit' => $quiz->time_limit,
                'max_attempts' => $quiz->max_attempts,
                'is_required' => $quiz->is_required,
                'questions_count' => $quiz->questions_count,
                'attempts_used' => $attempts->count(),
                'is_passed' => $attempts->contains('is_passed', true),
                'best_score' => $attempts->max('score'),
            ];
        }

        return $result;
    }

    /**
     * POST /api/student/quizzes/{quiz}/attempts
     * Starts a new attempt and returns the questions.
     * If the student left an attempt unfinished, that one is continued instead.
     */
    public function start(Request $request, Quiz $quiz)
    {
        abort_if($quiz->status !== 'published', 404);
        $this->enrollmentOrFail($request, $quiz->course);

        $student = $request->user();
        $attempts = $quiz->quizAttempts()->where('student_id', $student->id);

        $attempt = (clone $attempts)->where('status', 'in_progress')->first();

        if ($attempt === null) {
            if ($attempts->count() >= $quiz->max_attempts) {
                return response()->json(['message' => 'You have used all your attempts for this quiz.'], 422);
            }

            $attempt = QuizAttempt::create([
                'quiz_id' => $quiz->id,
                'student_id' => $student->id,
                'started_at' => now(),
                'status' => 'in_progress',
            ]);
        }

        // Only send the columns the student is allowed to see:
        // no "is_correct" on the options and no model answer.
        $questions = $quiz->questions()
            ->select('id', 'quiz_id', 'question_text', 'question_type', 'points', 'position')
            ->with(['questionOptions' => function ($query) {
                $query->select('id', 'question_id', 'option_text', 'position')->orderBy('position');
            }])
            ->orderBy('position')
            ->get();

        return response()->json([
            'attempt' => $attempt,
            'quiz' => $quiz->only(['id', 'title', 'description', 'time_limit', 'passing_score']),
            'questions' => $questions,
        ], 201);
    }

    /**
     * POST /api/student/quiz-attempts/{attempt}/submit
     *
     * Body example:
     * { "answers": [
     *     { "question_id": 1, "selected_option_id": 4 },
     *     { "question_id": 2, "answer_text": "My written answer" }
     * ] }
     */
    public function submit(Request $request, QuizAttempt $attempt)
    {
        abort_if($attempt->student_id !== $request->user()->id, 403);

        if ($attempt->status !== 'in_progress') {
            return response()->json(['message' => 'This attempt was already submitted.'], 422);
        }

        $data = $request->validate([
            'answers' => ['present', 'array'],
            'answers.*.question_id' => ['required', 'integer'],
            'answers.*.selected_option_id' => ['nullable', 'integer'],
            'answers.*.answer_text' => ['nullable', 'string', 'max:5000'],
        ]);

        $quiz = $attempt->quiz;
        $questions = $quiz->questions()->with('questionOptions')->get();
        $answers = collect($data['answers'])->keyBy('question_id');

        DB::transaction(function () use ($attempt, $quiz, $questions, $answers) {
            $totalPoints = 0;
            $earnedPoints = 0;
            $needsInstructor = false; // true when there is a written answer to grade by hand

            // Go over the quiz questions (not over what the student sent),
            // so a question without an answer simply earns no points.
            foreach ($questions as $question) {
                $answer = $answers->get($question->id);
                $totalPoints += $question->points;

                $isWritten = in_array($question->question_type, ['short_answer', 'essay']);

                if ($isWritten) {
                    $needsInstructor = true;

                    $attempt->quizAnswers()->create([
                        'question_id' => $question->id,
                        'answer_text' => $answer['answer_text'] ?? null,
                        'is_correct' => null, // not graded yet
                        'points_earned' => 0,
                    ]);

                    continue;
                }

                // The chosen option must belong to this question.
                $option = $question->questionOptions->firstWhere('id', $answer['selected_option_id'] ?? null);
                $isCorrect = $option !== null && $option->is_correct;
                $points = $isCorrect ? $question->points : 0;
                $earnedPoints += $points;

                $attempt->quizAnswers()->create([
                    'question_id' => $question->id,
                    'selected_option_id' => $option ? $option->id : null,
                    'is_correct' => $isCorrect,
                    'points_earned' => $points,
                ]);
            }

            if ($needsInstructor) {
                // The final score comes after the instructor grades the written answers.
                $attempt->update(['status' => 'submitted', 'submitted_at' => now()]);

                return;
            }

            // The pass threshold applies to weighted points, so questions need not contribute equally.
            $score = $totalPoints > 0 ? round($earnedPoints / $totalPoints * 100, 2) : 0;

            $attempt->update([
                'status' => 'graded',
                'submitted_at' => now(),
                'score' => $score,
                'is_passed' => $score >= $quiz->passing_score,
            ]);
        });

        // Passing this quiz may have been the last thing needed to finish the course.
        $enrollment = $request->user()->enrollmentFor($quiz->course);

        if ($enrollment !== null) {
            $enrollment->completeIfFinished();
        }

        return $this->show($request, $attempt->fresh());
    }

    /**
     * GET /api/student/quiz-attempts/{attempt}
     * The result of an attempt with the student's answers.
     */
    public function show(Request $request, QuizAttempt $attempt)
    {
        abort_if($attempt->student_id !== $request->user()->id, 403);

        if ($attempt->status === 'in_progress') {
            return ['attempt' => $attempt, 'answers' => []];
        }

        $answers = $attempt->quizAnswers()
            ->with([
                'question:id,question_text,question_type,points,explanation',
                'selectedOption:id,option_text',
            ])
            ->get();

        return [
            'attempt' => $attempt,
            'waiting_for_instructor' => $attempt->status === 'submitted',
            'answers' => $answers,
        ];
    }
}
