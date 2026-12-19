<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Models\Submission;

/**
 * Moderate reviews and the public gallery.
 * Nothing here changes a student's grade.
 */
class ModerationController extends Controller
{
    /**
     * GET /api/admin/reviews
     */
    public function reviews()
    {
        return Review::with(['student:id,name', 'course:id,title'])->latest()->paginate(20);
    }

    /**
     * DELETE /api/admin/reviews/{review}
     */
    public function deleteReview(Review $review)
    {
        $review->delete();

        return ['message' => 'Review removed.'];
    }

    /**
     * GET /api/admin/gallery
     * The projects that are public right now. Photos are at /api/gallery/{id}/photo
     */
    public function gallery()
    {
        // Hidden submissions leave this moderation list but remain in the student's project history.
        return Submission::where('is_public', true)
            ->with(['student:id,name', 'project:id,title,course_id', 'project.course:id,title'])
            ->latest('submitted_at')
            ->paginate(20);
    }

    /**
     * DELETE /api/admin/gallery/{submission}
     * Takes the project out of the public gallery. The submission itself,
     * its grade and its feedback are not touched.
     */
    public function hideFromGallery(Submission $submission)
    {
        $submission->update(['is_public' => false]);

        return ['message' => 'Project removed from the gallery.'];
    }
}
