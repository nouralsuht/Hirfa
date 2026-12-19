<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use Illuminate\Http\Request;

/**
 * Step 4 of the student flow: the course player.
 * Lessons are followed in order: a lesson opens when the one before it is completed.
 */
class LearningController extends Controller
{
    /**
     * GET /api/student/courses/{course}/learn
     * The sections and lessons of the course with the student's progress.
     */
    public function show(Request $request, Course $course)
    {
        $enrollment = $this->enrollmentOrFail($request, $course);
        $enrollment->completeIfFinished();

        $lockedIds = $this->lockedLessonIds($enrollment);
        $progressByLesson = $enrollment->lessonProgress()->get()->keyBy('lesson_id');

        $sections = [];
        $resumeLessonId = null; // the first lesson that is not completed yet

        foreach ($course->sections()->orderBy('position_order')->get() as $section) {
            $lessons = [];

            foreach ($section->lessons()->orderBy('order')->get() as $lesson) {
                $progress = $progressByLesson->get($lesson->id);
                $isCompleted = $progress !== null && $progress->is_completed;

                if (! $isCompleted && $resumeLessonId === null) {
                    $resumeLessonId = $lesson->id;
                }

                $lessons[] = [
                    'id' => $lesson->id,
                    'title' => $lesson->title,
                    'duration' => $lesson->duration,
                    'is_completed' => (bool) $isCompleted,
                    'is_locked' => in_array($lesson->id, $lockedIds),
                    'last_position' => $progress ? $progress->last_position : 0,
                ];
            }

            $sections[] = [
                'id' => $section->id,
                'title' => $section->title,
                'description' => $section->description,
                'lessons' => $lessons,
            ];
        }

        return [
            'course' => $course->only(['id', 'title', 'slug', 'thumbnail']),
            'enrollment_status' => $enrollment->status,
            'sections' => $sections,
            'resume_lesson_id' => $resumeLessonId,
            'progress' => $enrollment->progress(),
        ];
    }

    /**
     * GET /api/student/lessons/{lesson}
     * One lesson with its video, text and downloadable resource.
     */
    public function lesson(Request $request, Lesson $lesson)
    {
        $enrollment = $this->enrollmentOrFail($request, $lesson->section->course);

        if (in_array($lesson->id, $this->lockedLessonIds($enrollment))) {
            return response()->json(['message' => 'Complete the previous lesson first.'], 403);
        }

        $progress = $enrollment->lessonProgress()->where('lesson_id', $lesson->id)->first();

        return [
            'lesson' => $lesson->withoutRelations(),
            'is_completed' => $progress ? (bool) $progress->is_completed : false,
            'last_position' => $progress ? $progress->last_position : 0,
        ];
    }

    /**
     * PUT /api/student/lessons/{lesson}/progress
     * Saves where the student stopped in the video (in seconds) so they can resume later.
     */
    public function saveProgress(Request $request, Lesson $lesson)
    {
        $enrollment = $this->enrollmentOrFail($request, $lesson->section->course);

        $data = $request->validate([
            'last_position' => ['required', 'integer', 'min:0'],
        ]);

        if (in_array($lesson->id, $this->lockedLessonIds($enrollment))) {
            return response()->json(['message' => 'Complete the previous lesson first.'], 403);
        }

        $progress = $enrollment->lessonProgress()->updateOrCreate(
            ['lesson_id' => $lesson->id],
            ['last_position' => $data['last_position']],
        );

        return ['last_position' => $progress->last_position];
    }

    /**
     * POST /api/student/lessons/{lesson}/complete
     * Marks the lesson as completed, which opens the next one.
     */
    public function complete(Request $request, Lesson $lesson)
    {
        $enrollment = $this->enrollmentOrFail($request, $lesson->section->course);

        if (in_array($lesson->id, $this->lockedLessonIds($enrollment))) {
            return response()->json(['message' => 'Complete the previous lesson first.'], 403);
        }

        // Replaying a lesson reuses the progress record for this enrollment.
        $progress = $enrollment->lessonProgress()->firstOrCreate(['lesson_id' => $lesson->id]);

        if (! $progress->is_completed) {
            $progress->update(['is_completed' => true, 'completed_at' => now()]);
        }

        // This may have been the last thing the student needed to finish the course.
        $enrollment->completeIfFinished();

        return [
            'message' => 'Lesson completed.',
            'enrollment_status' => $enrollment->status,
            'progress' => $enrollment->progress(),
        ];
    }

    /**
     * The ids of the lessons the student cannot open yet.
     * The first lesson is always open. Every other lesson is locked
     * until the lesson before it is completed.
     */
    private function lockedLessonIds(Enrollment $enrollment): array
    {
        $completedIds = $enrollment->lessonProgress()
            ->where('is_completed', true)
            ->pluck('lesson_id')
            ->all();

        $lockedIds = [];
        $previousIsCompleted = true;

        foreach ($enrollment->course->orderedLessons() as $lesson) {
            if (! $previousIsCompleted) {
                $lockedIds[] = $lesson->id;
            }

            $previousIsCompleted = in_array($lesson->id, $completedIds);
        }

        return $lockedIds;
    }
}
