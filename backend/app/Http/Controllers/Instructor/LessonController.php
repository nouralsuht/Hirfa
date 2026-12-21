<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\Section;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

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

    /** Save every lesson's position in this section in one request. */
    public function reorder(Request $request, Section $section)
    {
        $this->ownCourseOrFail($request, $section->course);

        $data = $request->validate([
            'lesson_ids' => ['required', 'array'],
            'lesson_ids.*' => ['integer', 'distinct'],
        ]);

        DB::transaction(function () use ($section, $data) {
            $lessons = $section->lessons()->lockForUpdate()->get();
            $currentIds = $lessons->pluck('id')->sort()->values()->all();
            $requestedIds = collect($data['lesson_ids'])->sort()->values()->all();

            if ($currentIds !== $requestedIds) {
                throw ValidationException::withMessages([
                    'lesson_ids' => 'Include every lesson in this section exactly once.',
                ]);
            }

            foreach ($data['lesson_ids'] as $index => $id) {
                $lessons->firstWhere('id', $id)->update(['order' => $index + 1]);
            }
        });

        return ['message' => 'Lesson order saved.'];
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
