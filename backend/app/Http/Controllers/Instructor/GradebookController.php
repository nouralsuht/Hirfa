<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use App\Models\QuizAttempt;
use App\Models\Submission;
use Illuminate\Http\Request;

/**
 * The gradebook: one row per student in a course, with the quiz and project
 * grades and what still waits for the instructor.
 */
class GradebookController extends Controller
{
    /**
     * GET /api/instructor/gradebook
     */
    public function index(Request $request)
    {
        $courseIds = $request->user()->courses()->pluck('id');

        $enrollments = Enrollment::whereIn('course_id', $courseIds)
            ->where('status', '!=', 'cancelled')
            ->with(['student:id,name,email', 'course:id,title'])
            ->latest('enrolled_at')
            ->get();

        // All the quiz attempts and project stages of these courses, read once.
        $attempts = QuizAttempt::whereIn('status', ['submitted', 'graded'])
            ->whereHas('quiz', function ($query) use ($courseIds) {
                $query->whereIn('course_id', $courseIds);
            })
            ->with('quiz:id,course_id,title')
            ->oldest('submitted_at')
            ->get();

        $submissions = Submission::whereIn('status', ['submitted', 'graded'])
            ->whereHas('project', function ($query) use ($courseIds) {
                $query->whereIn('course_id', $courseIds);
            })
            ->with('project:id,course_id,title,max_grade')
            ->oldest('submitted_at')
            ->get();

        $rows = [];

        foreach ($enrollments as $enrollment) {
            $ownAttempts = $attempts
                ->where('student_id', $enrollment->student_id)
                ->filter(fn ($attempt) => $attempt->quiz->course_id === $enrollment->course_id);

            $ownSubmissions = $submissions
                ->where('student_id', $enrollment->student_id)
                ->filter(fn ($submission) => $submission->project->course_id === $enrollment->course_id);

            // Quiz grade: the best graded score of every quiz, then the average of them.
            $quizScore = $ownAttempts
                ->where('status', 'graded')
                ->groupBy('quiz_id')
                ->map(fn ($quizAttempts) => (float) $quizAttempts->max('score'))
                ->avg();

            // Project grade: the average of the graded stages, as a percentage.
            $projectScore = $ownSubmissions
                ->where('status', 'graded')
                ->whereNotNull('grade')
                ->map(fn ($submission) => $submission->grade / $submission->project->max_grade * 100)
                ->avg();

            $scores = array_filter([$quizScore, $projectScore], fn ($score) => $score !== null);
            $overall = count($scores) > 0 ? array_sum($scores) / count($scores) : null;

            $pendingSubmission = $ownSubmissions->firstWhere('status', 'submitted');
            $pendingAttempt = $ownAttempts->firstWhere('status', 'submitted');

            if ($pendingSubmission || $pendingAttempt) {
                $status = 'needs_grading';
            } elseif ($overall !== null) {
                $status = 'graded';
            } else {
                $status = 'no_work';
            }

            $rows[] = [
                'student' => $enrollment->student,
                'course' => $enrollment->course,
                'quiz_score' => $quizScore === null ? null : round($quizScore, 1),
                'project_score' => $projectScore === null ? null : round($projectScore, 1),
                'overall_score' => $overall === null ? null : round($overall, 1),
                'status' => $status,
                'pending_submission' => $pendingSubmission ? [
                    'id' => $pendingSubmission->id,
                    'stage_number' => $pendingSubmission->stage_number,
                    'project_title' => $pendingSubmission->project->title,
                ] : null,
                'pending_attempt' => $pendingAttempt ? [
                    'id' => $pendingAttempt->id,
                    'quiz_title' => $pendingAttempt->quiz->title,
                ] : null,
            ];
        }

        $overallScores = collect($rows)->pluck('overall_score')->filter(fn ($score) => $score !== null);
        $weekAgo = now()->subDays(7);

        return [
            'stats' => [
                'needs_grading' => $submissions->where('status', 'submitted')->count() + $attempts->where('status', 'submitted')->count(),
                'class_average' => $overallScores->isEmpty() ? null : round($overallScores->avg(), 1),
                'graded_this_week' => $submissions->filter(fn ($submission) => $submission->status === 'graded' && $weekAgo->lte($submission->graded_at))->count()
                    + $attempts->filter(fn ($attempt) => $attempt->status === 'graded' && $weekAgo->lte($attempt->updated_at))->count(),
            ],
            'rows' => $rows,
        ];
    }
}
