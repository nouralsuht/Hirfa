<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\QuizAttempt;
use App\Models\Submission;
use App\Models\User;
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
        if ($request->boolean('paginated')) {
            return $this->paginated($request);
        }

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
            $rows[] = $this->rowFor($enrollment, $attempts, $submissions);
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

    private function paginated(Request $request): array
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'course_id' => ['nullable', 'integer'],
            'status' => ['nullable', 'in:needs_grading,graded,no_work'],
            'work' => ['nullable', 'in:projects,quizzes'],
            'sort' => ['nullable', 'in:recent,oldest,student'],
            'per_page' => ['nullable', 'integer', 'in:10,25,50,100'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);
        $ownedCourseIds = $request->user()->courses()->select('id');
        $all = Enrollment::whereIn('course_id', $ownedCourseIds)->where('status', '!=', 'cancelled');
        $query = (clone $all)->with(['student:id,name,email', 'course:id,title']);

        // These subqueries make status and work filters apply before pagination.
        $hasAttempt = fn ($status) => fn ($exists) => $exists->selectRaw('1')
            ->from('quiz_attempts')->join('quizzes', 'quizzes.id', '=', 'quiz_attempts.quiz_id')
            ->whereColumn('quizzes.course_id', 'enrollments.course_id')
            ->whereColumn('quiz_attempts.student_id', 'enrollments.student_id')
            ->where('quiz_attempts.status', $status);
        $hasSubmission = fn ($status) => fn ($exists) => $exists->selectRaw('1')
            ->from('submissions')->join('projects', 'projects.id', '=', 'submissions.project_id')
            ->whereColumn('projects.course_id', 'enrollments.course_id')
            ->whereColumn('submissions.student_id', 'enrollments.student_id')
            ->where('submissions.status', $status);

        if (! empty($filters['course_id'])) {
            $query->where('course_id', $filters['course_id']);
        }
        if (! empty($filters['search'])) {
            $term = '%'.trim($filters['search']).'%';
            $query->where(fn ($search) => $search
                ->whereHas('student', fn ($student) => $student->where('name', 'like', $term)->orWhere('email', 'like', $term))
                ->orWhereHas('course', fn ($course) => $course->where('title', 'like', $term)));
        }
        if (($filters['work'] ?? '') === 'projects') {
            $query->whereExists($hasSubmission('submitted'));
        } elseif (($filters['work'] ?? '') === 'quizzes') {
            $query->whereExists($hasAttempt('submitted'));
        }

        if (($filters['status'] ?? '') === 'needs_grading') {
            $query->where(fn ($row) => $row->whereExists($hasSubmission('submitted'))->orWhereExists($hasAttempt('submitted')));
        } elseif (($filters['status'] ?? '') === 'graded') {
            $query->whereNotExists($hasSubmission('submitted'))->whereNotExists($hasAttempt('submitted'))
                ->where(fn ($row) => $row->whereExists($hasSubmission('graded'))->orWhereExists($hasAttempt('graded')));
        } elseif (($filters['status'] ?? '') === 'no_work') {
            $query->whereNotExists($hasSubmission('submitted'))->whereNotExists($hasAttempt('submitted'))
                ->whereNotExists($hasSubmission('graded'))->whereNotExists($hasAttempt('graded'));
        }

        match ($filters['sort'] ?? 'recent') {
            'oldest' => $query->orderBy('enrolled_at')->orderBy('id'),
            'student' => $query->orderBy(User::select('name')->whereColumn('users.id', 'enrollments.student_id'))->orderBy('id'),
            default => $query->latest('enrolled_at'),
        };

        $items = $query->paginate($filters['per_page'] ?? 10);
        $studentIds = $items->getCollection()->pluck('student_id');
        $pageCourseIds = $items->getCollection()->pluck('course_id');
        $attempts = QuizAttempt::whereIn('student_id', $studentIds)->whereIn('status', ['submitted', 'graded'])
            ->whereHas('quiz', fn ($quiz) => $quiz->whereIn('course_id', $pageCourseIds))
            ->with('quiz:id,course_id,title')->oldest('submitted_at')->get();
        $submissions = Submission::whereIn('student_id', $studentIds)->whereIn('status', ['submitted', 'graded'])
            ->whereHas('project', fn ($project) => $project->whereIn('course_id', $pageCourseIds))
            ->with('project:id,course_id,title,max_grade')->oldest('submitted_at')->get();
        $items->getCollection()->transform(fn ($enrollment) => $this->rowFor($enrollment, $attempts, $submissions));

        $ownedAttempts = QuizAttempt::whereHas('quiz', fn ($quiz) => $quiz->whereIn('course_id', $ownedCourseIds));
        $ownedSubmissions = Submission::whereHas('project', fn ($project) => $project->whereIn('course_id', $ownedCourseIds));
        $weekAgo = now()->subDays(7);

        return [
            'items' => $items,
            'courses' => Course::whereIn('id', $ownedCourseIds)->orderBy('title')->get(['id', 'title']),
            'stats' => [
                'enrollments' => (clone $all)->count(),
                'needs_grading' => (clone $ownedSubmissions)->where('status', 'submitted')->count()
                    + (clone $ownedAttempts)->where('status', 'submitted')->count(),
                'graded_this_week' => (clone $ownedSubmissions)->where('status', 'graded')->where('graded_at', '>=', $weekAgo)->count()
                    + (clone $ownedAttempts)->where('status', 'graded')->where('updated_at', '>=', $weekAgo)->count(),
            ],
        ];
    }

    private function rowFor($enrollment, $attempts, $submissions): array
    {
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

        return [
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
}
