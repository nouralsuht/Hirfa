<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class InstructorFlowTest extends TestCase
{
    use RefreshDatabase;

    private function approvedInstructor(): User
    {
        $instructor = User::factory()->create(['role' => 'instructor']);
        $instructor->instructorProfile()->create(['specialization' => 'Pottery', 'approval_status' => 'approved']);

        return $instructor;
    }

    public function test_instructor_builds_a_course_and_a_student_completes_it(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        $instructor = $this->approvedInstructor();
        $student = User::factory()->create(['role' => 'student']);
        $category = Category::create(['name' => 'Pottery', 'slug' => 'pottery']);
        $base = '/api/instructor';

        // Create the course
        $courseData = [
            'category_id' => $category->id, 'title' => 'Pottery basics', 'description' => 'Learn pottery.',
            'level' => 'beginner', 'price' => 0,
        ];
        $courseId = $this->actingAs($instructor)->postJson("$base/courses", $courseData)
            ->assertCreated()->assertJsonPath('course.status', 'draft')->json('course.id');
        $this->getJson("/api/courses/$courseId")->assertNotFound(); // drafts are hidden
        $this->actingAs($instructor)->postJson("$base/courses/$courseId/publish")->assertUnprocessable(); // no lessons yet

        // Upload a thumbnail and save its URL on the course
        $url = $this->actingAs($instructor)->post("$base/uploads", [
            'file' => UploadedFile::fake()->create('thumb.jpg', 50, 'image/jpeg'),
        ], ['Accept' => 'application/json'])->assertCreated()->json('url');
        $this->actingAs($instructor)->putJson("$base/courses/$courseId", $courseData + ['thumbnail' => $url])->assertOk();

        // Materials, sections, lessons
        $this->actingAs($instructor)->postJson("$base/courses/$courseId/materials", [
            'name' => 'Clay', 'description' => 'Air-dry clay', 'quantity' => '1 kg', 'estimated_cost' => 5, 'is_required' => true,
        ])->assertCreated();
        $sectionId = $this->actingAs($instructor)->postJson("$base/courses/$courseId/sections", ['title' => 'Start'])
            ->assertCreated()->assertJsonPath('section.position_order', 1)->json('section.id');
        $lessonId = $this->actingAs($instructor)->postJson("$base/sections/$sectionId/lessons", ['title' => 'Lesson 1'])
            ->assertCreated()->json('lesson.id');
        $this->actingAs($instructor)->postJson("$base/sections/$sectionId/lessons", ['title' => 'Lesson 2'])
            ->assertCreated()->assertJsonPath('lesson.order', 2);
        $this->actingAs($instructor)->putJson("$base/lessons/$lessonId", ['title' => 'Welcome', 'video_url' => 'https://example.com/1.mp4'])->assertOk();

        // Quiz with one automatic question and one essay
        $quizData = ['title' => 'Quiz', 'passing_score' => 50, 'time_limit' => 10, 'max_attempts' => 2, 'is_required' => true, 'status' => 'draft'];
        $this->actingAs($instructor)->postJson("$base/courses/$courseId/quizzes", ['status' => 'published'] + $quizData)->assertUnprocessable();
        $quizId = $this->actingAs($instructor)->postJson("$base/courses/$courseId/quizzes", $quizData)->assertCreated()->json('quiz.id');
        $this->actingAs($instructor)->putJson("$base/quizzes/$quizId", ['status' => 'published'] + $quizData)->assertUnprocessable();
        $this->actingAs($instructor)->postJson("$base/quizzes/$quizId/questions", [
            'question_text' => 'Kiln?', 'question_type' => 'true_false', 'points' => 1,
            'options' => [['option_text' => 'True', 'is_correct' => false], ['option_text' => 'False', 'is_correct' => false]],
        ])->assertUnprocessable(); // no correct option
        $question = $this->actingAs($instructor)->postJson("$base/quizzes/$quizId/questions", [
            'question_text' => 'Clay is fired in a kiln?', 'question_type' => 'true_false', 'points' => 1,
            'options' => [['option_text' => 'True', 'is_correct' => true], ['option_text' => 'False', 'is_correct' => false]],
        ])->assertCreated()->assertJsonCount(2, 'question.question_options');
        $essayId = $this->actingAs($instructor)->postJson("$base/quizzes/$quizId/questions", [
            'question_text' => 'Describe glazing.', 'question_type' => 'essay', 'points' => 4,
        ])->assertCreated()->assertJsonPath('question.position', 2)->json('question.id');
        $this->actingAs($instructor)->putJson("$base/quizzes/$quizId", ['status' => 'published'] + $quizData)->assertOk();

        // Project with one stage, then publish the course
        $projectId = $this->actingAs($instructor)->postJson("$base/courses/$courseId/projects", [
            'title' => 'Bowl', 'description' => 'A small bowl', 'instructions' => 'Shape it.',
            'total_stages' => 1, 'max_grade' => 100, 'passing_grade' => 50, 'is_required' => true,
        ])->assertCreated()->json('project.id');
        $this->actingAs($instructor)->getJson("$base/courses/$courseId")->assertOk()
            ->assertJsonCount(2, 'sections.0.lessons')->assertJsonCount(2, 'quizzes.0.questions');
        $this->actingAs($instructor)->postJson("$base/courses/$courseId/publish")->assertOk();
        $this->getJson("/api/courses/$courseId")->assertOk();

        // Another instructor cannot touch this course
        $other = $this->approvedInstructor();
        $this->actingAs($other)->getJson("$base/courses/$courseId")->assertForbidden();
        $this->actingAs($other)->putJson("$base/lessons/$lessonId", ['title' => 'Hacked'])->assertForbidden();
        $this->actingAs($other)->getJson("$base/courses/$courseId/students")->assertForbidden();

        // The student enrolls, finishes the lessons, takes the quiz and submits the project
        $course = Course::find($courseId);
        $this->actingAs($student)->postJson("/api/student/courses/$courseId/enroll")->assertCreated();
        foreach ($course->orderedLessons() as $lesson) {
            $this->actingAs($student)->postJson("/api/student/lessons/{$lesson->id}/complete")->assertOk();
        }
        $attemptId = $this->actingAs($student)->postJson("/api/student/quizzes/$quizId/attempts")->assertCreated()->json('attempt.id');
        $this->actingAs($student)->postJson("/api/student/quiz-attempts/$attemptId/submit", ['answers' => [
            ['question_id' => $question->json('question.id'), 'selected_option_id' => $question->json('question.question_options.0.id')],
            ['question_id' => $essayId, 'answer_text' => 'You dip the piece in glaze.'],
        ]])->assertOk()->assertJsonPath('attempt.status', 'submitted');
        $this->actingAs($student)->post("/api/student/projects/$projectId/stages/1", [
            'photo' => UploadedFile::fake()->create('bowl.jpg', 100, 'image/jpeg'),
        ], ['Accept' => 'application/json'])->assertCreated();

        // Dashboard and students
        $this->actingAs($instructor)->getJson("$base/dashboard")->assertOk()
            ->assertJsonPath('stats.learners', 1)->assertJsonPath('stats.pending_submissions', 1)->assertJsonPath('stats.quizzes_to_grade', 1);
        $this->actingAs($other)->getJson("$base/dashboard")->assertOk()->assertJsonPath('stats.learners', 0);
        $this->actingAs($instructor)->getJson("$base/courses/$courseId/students")->assertOk()
            ->assertJsonPath('0.progress.completed_lessons', 2);
        $this->actingAs($instructor)->getJson("$base/courses/$courseId/students/{$student->id}")->assertOk()
            ->assertJsonCount(1, 'submissions')->assertJsonCount(1, 'quiz_attempts');

        // Grade the essay
        $this->actingAs($other)->getJson("$base/quiz-attempts/$attemptId")->assertForbidden();
        $this->actingAs($instructor)->getJson("$base/quiz-attempts")->assertOk()->assertJsonCount(1, 'data');
        $answers = $this->actingAs($instructor)->getJson("$base/quiz-attempts/$attemptId")->assertOk()->json('quiz_answers');
        $essayAnswer = collect($answers)->firstWhere('question_id', $essayId);
        $this->actingAs($instructor)->postJson("$base/quiz-attempts/$attemptId/grade", ['answers' => []])->assertUnprocessable();
        $this->actingAs($instructor)->postJson("$base/quiz-attempts/$attemptId/grade", [
            'answers' => [['id' => $essayAnswer['id'], 'points_earned' => 9]],
        ])->assertUnprocessable(); // more than the question is worth
        $this->actingAs($instructor)->postJson("$base/quiz-attempts/$attemptId/grade", [
            'answers' => [['id' => $essayAnswer['id'], 'points_earned' => 3, 'feedback' => 'Good.']],
        ])->assertOk()->assertJsonPath('attempt.status', 'graded')->assertJsonPath('attempt.is_passed', true);
        $this->assertEquals(80, $this->actingAs($student)->getJson("/api/student/quiz-attempts/$attemptId")->json('attempt.score'));

        // Review the project: ask for a revision, then approve the new photo
        $submissionId = $this->actingAs($instructor)->getJson("$base/submissions")->assertOk()->assertJsonCount(1, 'data')->json('data.0.id');
        $this->actingAs($other)->postJson("$base/submissions/$submissionId/review", ['decision' => 'approve'])->assertForbidden();
        $this->actingAs($instructor)->get("/api/submissions/$submissionId/photo")->assertOk();
        $this->actingAs($instructor)->postJson("$base/submissions/$submissionId/review", ['decision' => 'revision'])->assertUnprocessable(); // feedback needed
        $this->actingAs($instructor)->postJson("$base/submissions/$submissionId/review", ['decision' => 'revision', 'feedback' => 'Smooth the rim.'])->assertOk();
        $this->actingAs($student)->post("/api/student/projects/$projectId/stages/1", [
            'photo' => UploadedFile::fake()->create('bowl2.jpg', 100, 'image/jpeg'),
        ], ['Accept' => 'application/json'])->assertCreated();
        $this->actingAs($instructor)->postJson("$base/submissions/$submissionId/review", ['decision' => 'approve', 'grade' => 500])->assertUnprocessable();
        $this->actingAs($instructor)->postJson("$base/submissions/$submissionId/review", ['decision' => 'approve', 'grade' => 90, 'feedback' => 'Lovely.'])->assertOk();
        $this->actingAs($instructor)->postJson("$base/submissions/$submissionId/review", ['decision' => 'approve'])->assertUnprocessable();

        // The approval completed the course: the student has a certificate and can review
        $this->actingAs($student)->getJson('/api/student/certificates')->assertOk()->assertJsonCount(1);
        $this->actingAs($student)->postJson("/api/student/courses/$courseId/review", ['course_rating' => 4, 'instructor_rating' => 5])->assertCreated();
        $this->actingAs($instructor)->getJson("$base/courses/$courseId/stats")->assertOk()
            ->assertJsonPath('stats.completed', 1)->assertJsonPath('stats.average_course_rating', 4)->assertJsonCount(1, 'reviews');

        // A course with students cannot be deleted
        $this->actingAs($instructor)->deleteJson("$base/courses/$courseId")->assertUnprocessable();
    }

    public function test_profile_update_and_access_rules(): void
    {
        $instructor = $this->approvedInstructor();
        $pending = User::factory()->create(['role' => 'instructor']);
        $pending->instructorProfile()->create(['specialization' => '']);
        $student = User::factory()->create(['role' => 'student']);

        $this->actingAs($pending)->getJson('/api/instructor/dashboard')->assertForbidden();
        $this->actingAs($student)->getJson('/api/instructor/courses')->assertForbidden();

        $this->actingAs($instructor)->putJson('/api/instructor/profile', [
            'name' => 'Craft Teacher', 'city' => 'Amman', 'specialization' => 'Ceramics', 'experience_years' => 6,
            'bio' => 'I have taught pottery workshops for several years.', 'portfolio_url' => 'https://example.com',
        ])->assertOk()->assertJsonPath('specialization', 'Ceramics')->assertJsonPath('name', 'Craft Teacher');
    }
}
