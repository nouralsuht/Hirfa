<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\Submission;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/**
 * Step 8 of the student flow: the public gallery of finished projects.
 * A student chooses to share their final project and can take it back later.
 */
class GalleryController extends Controller
{
    /**
     * GET /api/gallery   (public)
     * The photo of each item is at /api/gallery/{id}/photo
     */
    public function index()
    {
        return Submission::query()
            ->where('is_public', true)
            ->select('id', 'project_id', 'student_id', 'description', 'submitted_at')
            ->with(['student:id,name', 'project:id,title,course_id', 'project.course:id,title,slug'])
            ->latest('submitted_at')
            ->paginate(12);
    }

    /**
     * GET /api/gallery/{submission}/photo   (public)
     * Only works while the student shares the project.
     */
    public function photo(Submission $submission)
    {
        // Recheck sharing on every photo request so an old URL cannot expose an unshared submission.
        abort_if(! $submission->is_public || $submission->file_url === null, 404);

        return Storage::disk('local')->response($submission->file_url);
    }

    /**
     * POST /api/student/projects/{project}/share
     * Shares the final stage of the project, once it is approved.
     */
    public function share(Request $request, Project $project)
    {
        $finalSubmission = $this->finalSubmission($request, $project);

        if ($finalSubmission === null || $finalSubmission->status !== 'graded') {
            return response()->json(['message' => 'You can share a project after its final stage is approved.'], 422);
        }

        $finalSubmission->update(['is_public' => true]);

        return ['message' => 'Your project is now in the gallery.'];
    }

    /**
     * DELETE /api/student/projects/{project}/share
     * Withdraws the sharing permission.
     */
    public function unshare(Request $request, Project $project)
    {
        $finalSubmission = $this->finalSubmission($request, $project);

        if ($finalSubmission !== null) {
            $finalSubmission->update(['is_public' => false]);
        }

        return ['message' => 'Your project was removed from the gallery.'];
    }

    /**
     * The student's submission for the last stage of the project (or null).
     */
    private function finalSubmission(Request $request, Project $project)
    {
        return $project->submissions()
            ->where('student_id', $request->user()->id)
            ->where('stage_number', $project->total_stages)
            ->first();
    }
}
