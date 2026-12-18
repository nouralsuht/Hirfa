<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Calls the edit, delete and list routes that the three flow tests do not reach.
 */
class RemainingRoutesTest extends TestCase
{
    use RefreshDatabase;

    public function test_instructor_edit_and_delete_routes(): void
    {
        $instructor = User::factory()->create(['role' => 'instructor']);
        $instructor->instructorProfile()->create(['specialization' => 'Pottery', 'approval_status' => 'approved']);
        $admin = User::factory()->create(['role' => 'admin']);
        $student = User::factory()->create(['role' => 'student']);
        $category = Category::create(['name' => 'Pottery', 'slug' => 'pottery']);
        $base = '/api/instructor';

        $this->actingAs($admin)->getJson('/api/admin/categories')->assertOk()->assertJsonCount(1);
        $this->actingAs($instructor)->getJson("$base/profile")->assertOk()->assertJsonPath('specialization', 'Pottery');

        $courseId = $this->actingAs($instructor)->postJson("$base/courses", [
            'category_id' => $category->id, 'title' => 'Bowls', 'description' => 'Make bowls.', 'level' => 'beginner', 'price' => 0,
        ])->assertCreated()->json('course.id');
        $this->actingAs($instructor)->getJson("$base/courses")->assertOk()->assertJsonCount(1);

        // Material
        $material = ['name' => 'Clay', 'description' => 'Air-dry', 'quantity' => '1 kg', 'estimated_cost' => 5, 'is_required' => true];
        $materialId = $this->actingAs($instructor)->postJson("$base/courses/$courseId/materials", $material)->json('material.id');
        $this->actingAs($instructor)->putJson("$base/materials/$materialId", ['name' => 'Red clay'] + $material)->assertOk()->assertJsonPath('material.name', 'Red clay');
        $this->actingAs($instructor)->deleteJson("$base/materials/$materialId")->assertOk();

        // Section and lesson
        $sectionId = $this->actingAs($instructor)->postJson("$base/courses/$courseId/sections", ['title' => 'One'])->json('section.id');
        $this->actingAs($instructor)->putJson("$base/sections/$sectionId", ['title' => 'Intro'])->assertOk()->assertJsonPath('section.title', 'Intro');
        $lessonId = $this->actingAs($instructor)->postJson("$base/sections/$sectionId/lessons", ['title' => 'L1'])->json('lesson.id');
        $keptLessonId = $this->actingAs($instructor)->postJson("$base/sections/$sectionId/lessons", ['title' => 'L2'])->json('lesson.id');
        $this->actingAs($instructor)->deleteJson("$base/lessons/$lessonId")->assertOk();

        // Quiz and question
        $quiz = ['title' => 'Quiz', 'passing_score' => 50, 'time_limit' => 10, 'max_attempts' => 2, 'is_required' => true, 'status' => 'draft'];
        $quizId = $this->actingAs($instructor)->postJson("$base/courses/$courseId/quizzes", $quiz)->json('quiz.id');
        $question = [
            'question_text' => 'Pick one', 'question_type' => 'multiple_choice', 'points' => 2,
            'options' => [['option_text' => 'A', 'is_correct' => true], ['option_text' => 'B', 'is_correct' => false]],
        ];
        $questionId = $this->actingAs($instructor)->postJson("$base/quizzes/$quizId/questions", $question)->json('question.id');
        $question['options'][] = ['option_text' => 'C', 'is_correct' => false];
        $this->actingAs($instructor)->putJson("$base/questions/$questionId", $question)->assertOk()->assertJsonCount(3, 'question.question_options');
        $this->assertDatabaseCount('question_options', 3);
        $this->actingAs($instructor)->deleteJson("$base/questions/$questionId")->assertOk();
        $this->actingAs($instructor)->deleteJson("$base/quizzes/$quizId")->assertOk();

        // Project
        $project = ['title' => 'Bowl', 'description' => 'd', 'instructions' => 'i', 'total_stages' => 2, 'max_grade' => 100, 'passing_grade' => 50, 'is_required' => true];
        $projectId = $this->actingAs($instructor)->postJson("$base/courses/$courseId/projects", $project)->json('project.id');
        $this->actingAs($instructor)->putJson("$base/projects/$projectId", ['passing_grade' => 200] + $project)->assertUnprocessable();
        $this->actingAs($instructor)->putJson("$base/projects/$projectId", ['total_stages' => 3] + $project)->assertOk()->assertJsonPath('project.total_stages', 3);

        // Publish, student lists the projects, unpublish
        $this->actingAs($instructor)->postJson("$base/courses/$courseId/publish")->assertOk();
        $this->actingAs($student)->postJson("/api/student/courses/$courseId/enroll")->assertCreated();
        $this->actingAs($student)->getJson("/api/student/courses/$courseId/projects")->assertOk()
            ->assertJsonCount(1)->assertJsonCount(3, '0.stages');
        $this->actingAs($instructor)->postJson("$base/courses/$courseId/unpublish")->assertOk()->assertJsonPath('course.status', 'draft');
        $this->getJson("/api/courses/$courseId")->assertNotFound();

        // Submission detail
        $this->actingAs($student)->postJson("/api/student/lessons/$keptLessonId/complete")->assertOk();
        $submission = \App\Models\Submission::create(['project_id' => $projectId, 'student_id' => $student->id, 'stage_number' => 1, 'status' => 'submitted', 'submitted_at' => now()]);
        $this->actingAs($instructor)->getJson("$base/submissions/{$submission->id}")->assertOk()->assertJsonPath('student.id', $student->id);

        // Deleting: project and section go, a course without students can be deleted
        $this->actingAs($instructor)->deleteJson("$base/projects/$projectId")->assertOk();
        $this->actingAs($instructor)->deleteJson("$base/sections/$sectionId")->assertOk();
        $this->assertDatabaseCount('lessons', 0);
        $emptyId = $this->actingAs($instructor)->postJson("$base/courses", [
            'category_id' => $category->id, 'title' => 'Empty', 'description' => 'x', 'level' => 'beginner', 'price' => 0,
        ])->json('course.id');
        $this->actingAs($instructor)->deleteJson("$base/courses/$emptyId")->assertOk();
        $this->assertDatabaseCount('courses', 1);
    }
}
