<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Submission;
use Illuminate\Http\Request;

/**
 * Review the project stages that students submit.
 *
 * What the submission "status" column means:
 *   submitted = waiting for the instructor
 *   rejected  = revision requested, the student can resubmit
 *   graded    = approved, the student's next stage is unlocked
 */
class SubmissionController extends Controller
{
    /**
     * GET /api/instructor/submissions
     * Submissions waiting for review, oldest first.
     * Optional filters: ?status=graded  ?course_id=3
     */
    public function index(Request $request)
    {
        $request->validate([
            'status' => ['nullable', 'in:submitted,graded,rejected'],
            'course_id' => ['nullable', 'integer'],
        ]);

        $courseIds = $request->user()->courses()->pluck('id');

        $submissions = Submission::query()
            ->where('status', $request->input('status', 'submitted'))
            ->whereHas('project', function ($query) use ($courseIds, $request) {
                $query->whereIn('course_id', $courseIds);

                if ($request->filled('course_id')) {
                    $query->where('course_id', $request->input('course_id'));
                }
            })
            ->with(['student:id,name', 'project:id,title,course_id,total_stages', 'project.course:id,title']);

        return $submissions->oldest('submitted_at')->paginate(15);
    }

    /**
     * GET /api/instructor/submissions/{submission}
     * The photo itself is at /api/submissions/{id}/photo
     */
    public function show(Request $request, Submission $submission)
    {
        $this->ownCourseOrFail($request, $submission->project->course);

        return $submission->load(['student:id,name,email', 'project']);
    }

    /**
     * POST /api/instructor/submissions/{submission}/review
     *
     * Body example:
     * { "decision": "approve", "grade": 85, "feedback": "Nice even walls." }
     * { "decision": "revision", "feedback": "Smooth the rim and send a new photo." }
     */
    public function review(Request $request, Submission $submission)
    {
        $project = $submission->project;
        $this->ownCourseOrFail($request, $project->course);

        if ($submission->status !== 'submitted') {
            return response()->json(['message' => 'This submission was already reviewed.'], 422);
        }

        $data = $request->validate([
            'decision' => ['required', 'in:approve,revision'],
            'grade' => ['nullable', 'numeric', 'min:0', 'max:'.$project->max_grade],
            // The student needs to know what to fix, so feedback is required for a revision.
            'feedback' => ['required_if:decision,revision', 'nullable', 'string', 'max:5000'],
        ]);

        $submission->update([
            'status' => $data['decision'] === 'approve' ? 'graded' : 'rejected',
            'grade' => $data['grade'] ?? null,
            'feedback' => $data['feedback'] ?? null,
            'graded_at' => now(),
        ]);

        // Approving the last stage may complete the course for this student.
        if ($data['decision'] === 'approve') {
            $enrollment = $submission->student->enrollmentFor($project->course);

            if ($enrollment !== null) {
                $enrollment->completeIfFinished();
            }
        }

        return [
            'message' => $data['decision'] === 'approve' ? 'Stage approved.' : 'Revision requested.',
            'submission' => $submission->withoutRelations(),
        ];
    }
}
