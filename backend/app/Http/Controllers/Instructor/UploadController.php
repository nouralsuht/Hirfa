<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/**
 * Uploads a course file (thumbnail, lesson video, material image, resource)
 * and returns its URL. The frontend then puts that URL in the right field,
 * for example "thumbnail" on a course or "video_url" on a lesson.
 *
 * The files go to the "public" disk, so run this once: php artisan storage:link
 */
class UploadController extends Controller
{
    /**
     * POST /api/instructor/uploads   (form field: "file")
     */
    public function store(Request $request)
    {
        $request->validate([
            // max is in kilobytes: 204800 = 200 MB
            'file' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,mp4,webm,pdf,zip', 'max:204800'],
        ]);

        $path = $request->file('file')->store('course-files/'.$request->user()->id, 'public');

        return response()->json(['url' => Storage::disk('public')->url($path)], 201);
    }
}
