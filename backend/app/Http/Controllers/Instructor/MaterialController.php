<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Material;
use Illuminate\Http\Request;

/**
 * The materials a student needs for a course (required or optional).
 */
class MaterialController extends Controller
{
    /**
     * POST /api/instructor/courses/{course}/materials
     */
    public function store(Request $request, Course $course)
    {
        $this->ownCourseOrFail($request, $course);

        $material = $course->materials()->create($request->validate($this->rules()));

        return response()->json(['material' => $material], 201);
    }

    /**
     * PUT /api/instructor/materials/{material}
     */
    public function update(Request $request, Material $material)
    {
        $this->ownCourseOrFail($request, $material->course);

        $material->update($request->validate($this->rules()));

        return ['material' => $material->withoutRelations()];
    }

    /**
     * DELETE /api/instructor/materials/{material}
     */
    public function destroy(Request $request, Material $material)
    {
        $this->ownCourseOrFail($request, $material->course);

        $material->delete();

        return ['message' => 'Material deleted.'];
    }

    private function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string', 'max:2000'],
            'quantity' => ['required', 'string', 'max:100'],
            'estimated_cost' => ['required', 'numeric', 'min:0', 'max:99999'],
            'is_required' => ['required', 'boolean'],
            'image' => ['nullable', 'string', 'max:255'],
        ];
    }
}
