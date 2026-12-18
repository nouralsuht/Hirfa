<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\Section;
use Illuminate\Http\Request;

/**
 * The lessons inside a section: a video, text content and a downloadable resource.
 */
class LessonController extends Controller
{
    /**
     * POST /api/instructor/sections/{section}/lessons
     * Without an order, the lesson is added at the end of the section.
     */
    public function store(Request $request, Section $section)
    {
        $this->ownCourseOrFail($request, $section->course);

        $data = $request->validate($this->rules());

        if (! isset($data['order'])) {
            $data['order'] = $section->lessons()->max('order') + 1;
        }

        $lesson = $section->lessons()->create($data);

        return response()->json(['lesson' => $lesson], 201);
    }

    /**
     * PUT /api/instructor/lessons/{lesson}
     */
    public function update(Request $request, Lesson $lesson)
    {
        $this->ownCourseOrFail($request, $lesson->section->course);

        $lesson->update($request->validate($this->rules()));

        return ['lesson' => $lesson->withoutRelations()];
    }

    /**
     * DELETE /api/instructor/lessons/{lesson}
     */
    public function destroy(Request $request, Lesson $lesson)
    {
        $this->ownCourseOrFail($request, $lesson->section->course);

        $lesson->delete();

        return ['message' => 'Lesson deleted.'];
    }

    private function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'content' => ['nullable', 'string'],
            'video_url' => ['nullable', 'string', 'max:255'],
            'resource_url' => ['nullable', 'string', 'max:255'],
            'duration' => ['sometimes', 'integer', 'min:0'], // in seconds
            'order' => ['sometimes', 'integer', 'min:0'],
            'is_preview' => ['sometimes', 'boolean'],
        ];
    }
}
