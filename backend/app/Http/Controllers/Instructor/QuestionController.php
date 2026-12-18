<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Question;
use App\Models\Quiz;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The questions of a quiz.
 *
 * Multiple choice and true/false questions come with options, and at least
 * one option must be marked as correct. Short answer and essay questions
 * have no options: the instructor grades them by hand.
 *
 * Body example:
 * {
 *   "question_text": "Clay is fired in a kiln?",
 *   "question_type": "true_false",
 *   "points": 1,
 *   "options": [
 *     { "option_text": "True", "is_correct": true },
 *     { "option_text": "False", "is_correct": false }
 *   ]
 * }
 */
class QuestionController extends Controller
{
    /**
     * POST /api/instructor/quizzes/{quiz}/questions
     */
    public function store(Request $request, Quiz $quiz)
    {
        $this->ownCourseOrFail($request, $quiz->course);

        $data = $this->validateQuestion($request);

        if (! isset($data['position'])) {
            $data['position'] = $quiz->questions()->max('position') + 1;
        }

        // A transaction saves the question and its options together:
        // if one of them fails, nothing is saved.
        $question = DB::transaction(function () use ($quiz, $data) {
            $question = $quiz->questions()->create($data);
            $this->saveOptions($question, $data['options'] ?? []);

            return $question;
        });

        return response()->json(['question' => $question->load('questionOptions')], 201);
    }

    /**
     * PUT /api/instructor/questions/{question}
     * The old options are replaced by the ones that are sent.
     */
    public function update(Request $request, Question $question)
    {
        $this->ownCourseOrFail($request, $question->quiz->course);

        $data = $this->validateQuestion($request);

        DB::transaction(function () use ($question, $data) {
            $question->update($data);
            $question->questionOptions()->delete();
            $this->saveOptions($question, $data['options'] ?? []);
        });

        return ['question' => $question->withoutRelations()->load('questionOptions')];
    }

    /**
     * DELETE /api/instructor/questions/{question}
     */
    public function destroy(Request $request, Question $question)
    {
        $this->ownCourseOrFail($request, $question->quiz->course);

        $question->delete();

        return ['message' => 'Question deleted.'];
    }

    private function validateQuestion(Request $request): array
    {
        $data = $request->validate([
            'question_text' => ['required', 'string', 'max:2000'],
            'question_type' => ['required', 'in:multiple_choice,true_false,short_answer,essay'],
            'points' => ['required', 'integer', 'min:1', 'max:100'],
            'position' => ['sometimes', 'integer', 'min:0'],
            'explanation' => ['nullable', 'string', 'max:2000'],
            'model_answer' => ['nullable', 'string', 'max:5000'],
            'options' => ['nullable', 'array', 'max:10'],
            'options.*.option_text' => ['required', 'string', 'max:500'],
            'options.*.is_correct' => ['required', 'boolean'],
        ]);

        $isWritten = in_array($data['question_type'], ['short_answer', 'essay']);

        if ($isWritten) {
            $data['options'] = []; // written questions have no options

            return $data;
        }

        $options = collect($data['options'] ?? []);

        if ($options->count() < 2) {
            throw ValidationException::withMessages(['options' => 'Add at least two options.']);
        }

        if (! $options->contains('is_correct', true)) {
            throw ValidationException::withMessages(['options' => 'Mark at least one option as correct.']);
        }

        return $data;
    }

    /**
     * Saves the options in the order they were sent.
     */
    private function saveOptions(Question $question, array $options): void
    {
        foreach ($options as $index => $option) {
            $question->questionOptions()->create([
                'option_text' => $option['option_text'],
                'is_correct' => $option['is_correct'],
                'position' => $index + 1,
            ]);
        }
    }
}
