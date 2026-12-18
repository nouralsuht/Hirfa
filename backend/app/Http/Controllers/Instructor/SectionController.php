<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Section;
use Illuminate\Http\Request;

/**
 * The sections of a course. Each section holds lessons.
 */
class SectionController extends Controller
{
    /**
     * POST /api/instructor/courses/{course}/sections
     * Without a position, the section is added at the end.
     */
    public function store(Request $request, Course $course)
    {
        $this->ownCourseOrFail($request, $course);

        $data = $request->validate($this->rules());

        if (! isset($data['position_order'])) {
            $data['position_order'] = $course->sections()->max('position_order') + 1;
        }

        $section = $course->sections()->create($data);

        return response()->json(['section' => $section], 201);
    }

    /**
     * PUT /api/instructor/sections/{section}
     */
    public function update(Request $request, Section $section)
    {
        $this->ownCourseOrFail($request, $section->course);

        $section->update($request->validate($this->rules()));

        return ['section' => $section->withoutRelations()];
    }

    /**
     * DELETE /api/instructor/sections/{section}
     * Deleting a section also deletes its lessons.
     */
    public function destroy(Request $request, Section $section)
    {
        $this->ownCourseOrFail($request, $section->course);

        $section->delete();

        return ['message' => 'Section deleted.'];
    }

    private function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'position_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
