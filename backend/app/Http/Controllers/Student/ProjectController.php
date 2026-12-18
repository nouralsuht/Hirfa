<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Project;
use App\Models\Submission;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/**
 * Step 6 of the student flow: practical projects, submitted stage by stage.
 *
 * What the submission "status" column means here:
 *   submitted = waiting for the instructor's feedback
 *   rejected  = the instructor asked for a revision, the student can resubmit
 *   graded    = approved, the next stage is unlocked
 */
class ProjectController extends Controller
{
    /**
     * GET /api/student/courses/{course}/projects
     */
    public function index(Request $request, Course $course)
    {
        $this->enrollmentOrFail($request, $course);

        $result = [];

        foreach ($course->projects as $project) {
            $result[] = [
                'project' => $project,
                'stages' => $this->stages($project, $request->user()->id),
            ];
        }

        return $result;
    }

    /**
     * GET /api/student/projects/{project}
     * The project instructions and the state of every stage.
     */
    public function show(Request $request, Project $project)
    {
        $this->enrollmentOrFail($request, $project->course);

        return [
            'project' => $project->withoutRelations(),
            'stages' => $this->stages($project, $request->user()->id),
        ];
    }

    /**
     * POST /api/student/projects/{project}/stages/{stage}
     * Uploads a photo of the finished stage (form field: "photo").
     * Also used to resubmit after the instructor asked for a revision.
     */
    public function submitStage(Request $request, Project $project, int $stage)
    {
        $this->enrollmentOrFail($request, $project->course);
        abort_if($stage < 1 || $stage > $project->total_stages, 404);

        $data = $request->validate([
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'description' => ['nullable', 'string', 'max:2000'],
        ]);

        $student = $request->user();
        $submissions = $project->submissions()->where('student_id', $student->id);

        // Stage 2 and later need the stage before them to be approved.
        if ($stage > 1) {
            $previousIsApproved = (clone $submissions)
                ->where('stage_number', $stage - 1)
                ->where('status', 'graded')
                ->exists();

            if (! $previousIsApproved) {
                return response()->json(['message' => 'The previous stage must be approved first.'], 422);
            }
        }

        $submission = (clone $submissions)->where('stage_number', $stage)->first();

        if ($submission !== null && $submission->status === 'submitted') {
            return response()->json(['message' => 'This stage is waiting for instructor feedback.'], 422);
        }

        if ($submission !== null && $submission->status === 'graded') {
            return response()->json(['message' => 'This stage is already approved.'], 422);
        }

        // Photos are private files: they are served by the photo() method below.
        $path = $request->file('photo')->store('project-submissions/'.$project->id, 'local');

        if ($submission === null) {
            $submission = new Submission([
                'project_id' => $project->id,
                'student_id' => $student->id,
                'stage_number' => $stage,
            ]);
        } else {
            // Resubmission: remove the old photo, keep the instructor's feedback visible.
            Storage::disk('local')->delete($submission->file_url);
        }

        $submission->fill([
            'description' => $data['description'] ?? null,
            'file_url' => $path,
            'status' => 'submitted',
            'grade' => null,
            'submitted_at' => now(),
            'graded_at' => null,
        ]);
        $submission->save();

        return response()->json([
            'message' => 'Stage submitted. Wait for your instructor\'s feedback.',
            'submission' => $submission,
        ], 201);
    }

    /**
     * GET /api/submissions/{submission}/photo
     * The uploaded photo. Only the student who owns it, the course
     * instructor and admins can see it.
     */
    public function photo(Request $request, Submission $submission)
    {
        $user = $request->user();

        $isOwner = $submission->student_id === $user->id;
        $isCourseInstructor = $submission->project->course->instructor_id === $user->id;

        abort_unless($isOwner || $isCourseInstructor || $user->role === 'admin', 403);
        abort_if($submission->file_url === null, 404);

        return Storage::disk('local')->response($submission->file_url);
    }

    /**
     * Builds the list of stages (1, 2, 3 ...) of a project for one student.
     * Each stage has a status: locked, open, submitted, rejected or graded.
     */
    private function stages(Project $project, int $studentId): array
    {
        $submissions = $project->submissions()
            ->where('student_id', $studentId)
            ->get()
            ->keyBy('stage_number');

        $stages = [];
        $previousIsApproved = true; // the first stage is always open

        for ($number = 1; $number <= $project->total_stages; $number++) {
            $submission = $submissions->get($number);

            if ($submission !== null) {
                $status = $submission->status;
            } elseif ($previousIsApproved) {
                $status = 'open';
            } else {
                $status = 'locked';
            }

            $stages[] = [
                'stage_number' => $number,
                'status' => $status,
                'submission' => $submission,
            ];

            $previousIsApproved = $status === 'graded';
        }

        return $stages;
    }
}
