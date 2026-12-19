<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Project;
use App\Models\Quiz;

/**
 * Academic reports: completion rates, quiz performance and project approval rates.
 */
class ReportController extends Controller
{
    /**
     * GET /api/admin/reports
     */
    public function index()
    {
        return [
            'courses' => $this->courseReport(),
            'quizzes' => $this->quizReport(),
            'projects' => $this->projectReport(),
        ];
    }

    /**
     * Enrollments compared with completions, per course.
     */
    private function courseReport(): array
    {
        $courses = Course::where('status', '!=', 'draft')
            ->withCount([
                'enrollments as enrolled_count' => function ($query) {
                    $query->where('status', '!=', 'cancelled');
                },
                'enrollments as completed_count' => function ($query) {
                    $query->where('status', 'completed');
                },
            ])
            ->orderByDesc('enrolled_count')
            ->get();

        $report = [];

        foreach ($courses as $course) {
            $report[] = [
                'course_id' => $course->id,
                'title' => $course->title,
                'enrolled' => $course->enrolled_count,
                'completed' => $course->completed_count,
                'completion_rate' => $this->percent($course->completed_count, $course->enrolled_count),
            ];
        }

        return $report;
    }

    /**
     * Finished attempts, average score and pass rate, per quiz.
     */
    private function quizReport(): array
    {
        $quizzes = Quiz::with('course:id,title')
            ->withCount([
                'quizAttempts as graded_count' => function ($query) {
                    $query->where('status', 'graded');
                },
                'quizAttempts as passed_count' => function ($query) {
                    $query->where('is_passed', true);
                },
            ])
            ->withAvg('quizAttempts', 'score')
            ->get();

        $report = [];

        foreach ($quizzes as $quiz) {
            $average = $quiz->quiz_attempts_avg_score;

            $report[] = [
                'quiz_id' => $quiz->id,
                'title' => $quiz->title,
                'course' => $quiz->course->title,
                'graded_attempts' => $quiz->graded_count,
                'average_score' => $average !== null ? round($average, 1) : null,
                'pass_rate' => $this->percent($quiz->passed_count, $quiz->graded_count),
            ];
        }

        return $report;
    }

    /**
     * Submissions and how many were approved, per project.
     * The approval rate only counts submissions the instructor already reviewed.
     */
    private function projectReport(): array
    {
        $projects = Project::with('course:id,title')
            ->withCount([
                'submissions as waiting_count' => function ($query) {
                    $query->where('status', 'submitted');
                },
                'submissions as approved_count' => function ($query) {
                    $query->where('status', 'graded');
                },
                'submissions as revision_count' => function ($query) {
                    $query->where('status', 'rejected');
                },
            ])
            ->get();

        $report = [];

        foreach ($projects as $project) {
            // Pending submissions must not lower the approval rate before an instructor reviews them.
            $reviewed = $project->approved_count + $project->revision_count;

            $report[] = [
                'project_id' => $project->id,
                'title' => $project->title,
                'course' => $project->course->title,
                'waiting_for_review' => $project->waiting_count,
                'approved' => $project->approved_count,
                'revision_requested' => $project->revision_count,
                'approval_rate' => $this->percent($project->approved_count, $reviewed),
            ];
        }

        return $report;
    }

    /**
     * A percentage with one decimal, or null when there is nothing to divide by.
     */
    private function percent(int $part, int $total)
    {
        if ($total === 0) {
            return null;
        }

        return round($part / $total * 100, 1);
    }
}
