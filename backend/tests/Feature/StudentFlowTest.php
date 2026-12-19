<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Course;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as SentRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class StudentFlowTest extends TestCase
{
    use RefreshDatabase;

    /**
     * A published course with 2 lessons, 1 quiz (1 question) and 1 project (2 stages).
     */
    private function makeCourse(float $price = 0): Course
    {
        $instructor = User::factory()->create(['role' => 'instructor']);
        $category = Category::create(['name' => 'Pottery', 'slug' => 'pottery']);

        $course = Course::create([
            'instructor_id' => $instructor->id, 'category_id' => $category->id,
            'title' => 'Pottery basics', 'slug' => 'pottery-basics', 'description' => 'Learn pottery.',
            'price' => $price, 'level' => 'beginner', 'status' => 'published', 'published_at' => now(),
        ]);

        $section = $course->sections()->create(['title' => 'Start', 'position_order' => 1]);
        $section->lessons()->create(['title' => 'Lesson 1', 'order' => 1, 'video_url' => 'https://example.com/1.mp4']);
        $section->lessons()->create(['title' => 'Lesson 2', 'order' => 2]);

        $quiz = $course->quizzes()->create([
            'title' => 'Quiz', 'passing_score' => 50, 'time_limit' => 10, 'max_attempts' => 2, 'status' => 'published',
        ]);
        $question = $quiz->questions()->create([
            'question_text' => 'Clay is fired in a kiln?', 'question_type' => 'true_false', 'points' => 1, 'position' => 1,
        ]);
        $question->questionOptions()->create(['option_text' => 'True', 'is_correct' => true, 'position' => 1]);
        $question->questionOptions()->create(['option_text' => 'False', 'is_correct' => false, 'position' => 2]);

        $course->projects()->create([
            'title' => 'Make a bowl', 'description' => 'A small bowl', 'instructions' => 'Shape, then glaze.',
            'total_stages' => 2, 'max_grade' => 100, 'passing_grade' => 50,
        ]);

        return $course;
    }

    public function test_full_student_journey_on_a_free_course(): void
    {
        Storage::fake('local');
        $course = $this->makeCourse();
        $student = User::factory()->create(['role' => 'student']);
        [$lesson1, $lesson2] = $course->orderedLessons()->all();
        $quiz = $course->quizzes()->first();
        $project = $course->projects()->first();

        // Explore (public)
        $this->getJson('/api/categories')->assertOk()->assertJsonPath('0.courses_count', 1);
        $this->getJson('/api/courses?category=pottery')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/courses/{$course->id}")->assertOk()
            ->assertJsonPath('is_enrolled', false)
            ->assertJsonMissingPath('course.sections.0.lessons.0.video_url');

        // No access before enrolling
        $this->actingAs($student)->getJson("/api/student/courses/{$course->id}/learn")->assertForbidden();
        $this->actingAs($student)->getJson("/api/student/lessons/{$lesson1->id}")->assertForbidden();

        // Enroll
        $this->actingAs($student)->postJson("/api/student/courses/{$course->id}/enroll")->assertCreated();
        $this->actingAs($student)->postJson("/api/student/courses/{$course->id}/enroll")->assertUnprocessable();
        $this->actingAs($student)->getJson("/api/courses/{$course->id}")->assertJsonPath('is_enrolled', true);

        // Learn in order
        $this->actingAs($student)->getJson("/api/student/courses/{$course->id}/learn")->assertOk()
            ->assertJsonPath('sections.0.lessons.0.is_locked', false)
            ->assertJsonPath('sections.0.lessons.1.is_locked', true)
            ->assertJsonPath('resume_lesson_id', $lesson1->id);
        $this->actingAs($student)->getJson("/api/student/lessons/{$lesson2->id}")->assertForbidden();
        $this->actingAs($student)->putJson("/api/student/lessons/{$lesson1->id}/progress", ['last_position' => 42])->assertOk();
        $this->actingAs($student)->getJson("/api/student/lessons/{$lesson1->id}")->assertOk()
            ->assertJsonPath('last_position', 42)
            ->assertJsonPath('lesson.video_url', 'https://example.com/1.mp4');
        $this->actingAs($student)->postJson("/api/student/lessons/{$lesson1->id}/complete")->assertOk();
        $this->actingAs($student)->postJson("/api/student/lessons/{$lesson2->id}/complete")->assertOk()
            ->assertJsonPath('progress.completed_lessons', 2)
            ->assertJsonPath('enrollment_status', 'active');

        // Quiz: fail the first attempt, pass the second, no third attempt
        $wrong = $quiz->questions()->first()->questionOptions()->where('is_correct', false)->first();
        $right = $quiz->questions()->first()->questionOptions()->where('is_correct', true)->first();
        $questionId = $quiz->questions()->first()->id;

        $start = $this->actingAs($student)->postJson("/api/student/quizzes/{$quiz->id}/attempts")->assertCreated()
            ->assertJsonMissingPath('questions.0.question_options.0.is_correct');
        $this->actingAs($student)->postJson('/api/student/quiz-attempts/'.$start->json('attempt.id').'/submit', [
            'answers' => [['question_id' => $questionId, 'selected_option_id' => $wrong->id]],
        ])->assertOk()->assertJsonPath('attempt.is_passed', false);

        $start = $this->actingAs($student)->postJson("/api/student/quizzes/{$quiz->id}/attempts")->assertCreated();
        $attemptId = $start->json('attempt.id');
        $this->actingAs($student)->postJson("/api/student/quiz-attempts/{$attemptId}/submit", [
            'answers' => [['question_id' => $questionId, 'selected_option_id' => $right->id]],
        ])->assertOk()->assertJsonPath('attempt.is_passed', true)->assertJsonPath('attempt.status', 'graded');
        $this->actingAs($student)->postJson("/api/student/quiz-attempts/{$attemptId}/submit", ['answers' => []])->assertUnprocessable();
        $this->actingAs($student)->postJson("/api/student/quizzes/{$quiz->id}/attempts")->assertUnprocessable();
        $this->actingAs($student)->getJson("/api/student/courses/{$course->id}/quizzes")->assertOk()
            ->assertJsonPath('0.is_passed', true)->assertJsonPath('0.attempts_used', 2);

        // Project: stage 2 is locked until stage 1 is approved
        $photo = fn () => ['photo' => UploadedFile::fake()->create('stage.jpg', 100, 'image/jpeg')];
        $stageUrl = "/api/student/projects/{$project->id}/stages";
        $this->actingAs($student)->getJson("/api/student/projects/{$project->id}")->assertOk()
            ->assertJsonPath('stages.0.status', 'open')->assertJsonPath('stages.1.status', 'locked');
        $this->actingAs($student)->post("$stageUrl/2", $photo(), ['Accept' => 'application/json'])->assertUnprocessable();
        $this->actingAs($student)->post("$stageUrl/1", $photo(), ['Accept' => 'application/json'])->assertCreated();
        $this->actingAs($student)->post("$stageUrl/1", $photo(), ['Accept' => 'application/json'])->assertUnprocessable();

        // The instructor asks for a revision, the student resubmits, then it is approved
        $stage1 = Submission::where('stage_number', 1)->first();
        $stage1->update(['status' => 'rejected', 'feedback' => 'Smooth the edges.']);
        $this->actingAs($student)->post("$stageUrl/1", $photo(), ['Accept' => 'application/json'])->assertCreated();
        $this->assertDatabaseCount('submissions', 1);
        $stage1->fresh()->update(['status' => 'graded']);

        $this->actingAs($student)->postJson("/api/student/projects/{$project->id}/share")->assertUnprocessable();
        $this->actingAs($student)->post("$stageUrl/2", $photo(), ['Accept' => 'application/json'])->assertCreated();
        $this->actingAs($student)->postJson("/api/student/courses/{$course->id}/review", ['course_rating' => 5, 'instructor_rating' => 5])->assertUnprocessable();
        $stage2 = Submission::where('stage_number', 2)->first();
        $stage2->update(['status' => 'graded']);

        // Course completed: certificate, review, gallery
        $this->actingAs($student)->getJson('/api/student/courses')->assertOk()
            ->assertJsonPath('0.status', 'completed')->assertJsonPath('0.progress.percent', 100);
        $certificates = $this->actingAs($student)->getJson('/api/student/certificates')->assertOk()->assertJsonCount(1);
        $this->actingAs($student)->getJson('/api/student/certificates/'.$certificates->json('0.id'))->assertOk()
            ->assertJsonPath('course_title', 'Pottery basics');

        $this->actingAs($student)->postJson("/api/student/courses/{$course->id}/review", ['course_rating' => 5, 'instructor_rating' => 4])->assertCreated();
        $this->actingAs($student)->postJson("/api/student/courses/{$course->id}/review", ['course_rating' => 4, 'instructor_rating' => 4])->assertCreated();
        $this->assertDatabaseCount('reviews', 1);

        $this->getJson("/api/gallery/{$stage2->id}/photo")->assertNotFound();
        $this->actingAs($student)->postJson("/api/student/projects/{$project->id}/share")->assertOk();
        $this->getJson('/api/gallery')->assertOk()->assertJsonCount(1, 'data');
        $this->get("/api/gallery/{$stage2->id}/photo")->assertOk();
        $this->actingAs($student)->deleteJson("/api/student/projects/{$project->id}/share")->assertOk();
        $this->getJson('/api/gallery')->assertOk()->assertJsonCount(0, 'data');

        // Another student cannot see this student's photo or certificate
        $other = User::factory()->create(['role' => 'student']);
        $this->actingAs($other)->getJson("/api/submissions/{$stage2->id}/photo")->assertForbidden();
        $this->actingAs($other)->getJson('/api/student/certificates/'.$certificates->json('0.id'))->assertForbidden();
        $this->actingAs($student)->get("/api/submissions/{$stage2->id}/photo")->assertOk();
    }

    public function test_paid_course_is_bought_with_stripe_checkout(): void
    {
        config(['services.stripe.secret' => 'sk_test_fake', 'services.stripe.frontend_url' => 'http://localhost:5173', 'services.stripe.currency' => 'usd', 'services.stripe.jod_rate' => 1.41]);

        // Stripe: the page is made, then read twice: not paid yet, then paid
        Http::fake([
            'api.stripe.com/v1/checkout/sessions' => Http::response(['id' => 'cs_test_1', 'url' => 'https://checkout.stripe.com/pay/cs_test_1']),
            'api.stripe.com/v1/checkout/sessions/cs_test_1' => Http::sequence()
                ->push(['id' => 'cs_test_1', 'payment_status' => 'unpaid'])
                ->push(['id' => 'cs_test_1', 'payment_status' => 'paid']),
        ]);

        $course = $this->makeCourse(18.5);
        $student = User::factory()->create(['role' => 'student']);
        $other = User::factory()->create(['role' => 'student']);

        $this->actingAs($student)->postJson("/api/student/courses/{$course->id}/enroll")->assertUnprocessable();
        $this->actingAs($student)->postJson('/api/student/checkout', ['course_ids' => [999]])->assertUnprocessable();

        $this->actingAs($student)->postJson('/api/student/checkout', ['course_ids' => [$course->id]])
            ->assertCreated()->assertJsonPath('url', 'https://checkout.stripe.com/pay/cs_test_1');

        // The price comes from the database: 18.50 JOD is 26.09 USD, sent in cents
        Http::assertSent(function (SentRequest $request) {
            return $request->method() === 'POST'
                && $request->hasHeader('Authorization', 'Bearer sk_test_fake')
                && $request['line_items[0][price_data][unit_amount]'] == 2609
                && $request['line_items[0][price_data][currency]'] === 'usd'
                && str_contains($request['success_url'], '/checkout/success?session_id={CHECKOUT_SESSION_ID}');
        });
        $this->assertDatabaseHas('payments', ['checkout_session_id' => 'cs_test_1', 'status' => 'pending', 'amount' => 18.5]);

        // Starting the checkout does not give access, and neither does coming back unpaid
        $this->actingAs($student)->getJson("/api/student/courses/{$course->id}/learn")->assertForbidden();
        $this->actingAs($other)->postJson('/api/student/checkout/confirm', ['session_id' => 'cs_test_1'])->assertNotFound();
        $this->actingAs($student)->postJson('/api/student/checkout/confirm', ['session_id' => 'cs_test_1'])->assertUnprocessable();
        $this->assertDatabaseCount('enrollments', 0);

        // Paid: enrolled. Asking again gives the same answer without asking Stripe.
        $this->actingAs($student)->postJson('/api/student/checkout/confirm', ['session_id' => 'cs_test_1'])
            ->assertOk()->assertJsonPath('courses.0.id', $course->id);
        $this->actingAs($student)->postJson('/api/student/checkout/confirm', ['session_id' => 'cs_test_1'])->assertOk();
        $this->assertDatabaseHas('payments', ['checkout_session_id' => 'cs_test_1', 'status' => 'completed']);
        $this->actingAs($student)->getJson("/api/student/courses/{$course->id}/learn")->assertOk();

        // An owned course cannot be bought again
        $this->actingAs($student)->postJson('/api/student/checkout', ['course_ids' => [$course->id]])->assertUnprocessable();
    }

    public function test_written_answers_wait_for_the_instructor(): void
    {
        $course = $this->makeCourse();
        $student = User::factory()->create(['role' => 'student']);
        $quiz = $course->quizzes()->first();
        $essay = $quiz->questions()->create([
            'question_text' => 'Describe glazing.', 'question_type' => 'essay', 'points' => 5, 'position' => 2,
        ]);

        $this->actingAs($student)->postJson("/api/student/courses/{$course->id}/enroll")->assertCreated();
        $start = $this->actingAs($student)->postJson("/api/student/quizzes/{$quiz->id}/attempts")->assertCreated();
        $this->actingAs($student)->postJson('/api/student/quiz-attempts/'.$start->json('attempt.id').'/submit', [
            'answers' => [['question_id' => $essay->id, 'answer_text' => 'You dip the piece.']],
        ])->assertOk()->assertJsonPath('attempt.status', 'submitted')->assertJsonPath('waiting_for_instructor', true);
    }

    public function test_only_students_and_only_published_courses(): void
    {
        $course = $this->makeCourse();
        $instructor = User::factory()->create(['role' => 'instructor']);
        $student = User::factory()->create(['role' => 'student']);

        $this->getJson('/api/student/courses')->assertUnauthorized();
        $this->actingAs($instructor)->getJson('/api/student/courses')->assertForbidden();

        $course->update(['status' => 'draft']);
        $this->getJson("/api/courses/{$course->id}")->assertNotFound();
        $this->getJson('/api/courses')->assertJsonCount(0, 'data');
        $this->actingAs($student)->postJson("/api/student/courses/{$course->id}/enroll")->assertNotFound();
    }

    public function test_craft_coach_answers_enrolled_students_only(): void
    {
        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'test-model', 'services.gemini.fallback_model' => null]);
        // Six good answers, then the AI fails
        $answers = Http::sequence();
        for ($i = 0; $i < 6; $i++) {
            $answers->push(['candidates' => [['content' => ['parts' => [['text' => 'Wedge the clay '], ['text' => 'thirty times.']]]]]]);
        }
        $answers->push(['error' => ['message' => 'API key not valid']], 400);
        Http::fake(['generativelanguage.googleapis.com/*' => $answers]);

        $course = $this->makeCourse();
        $lesson = $course->lessons()->first();
        $lesson->update(['content' => 'Wedge the clay before centering.']);
        $student = User::factory()->create(['role' => 'student']);
        $url = "/api/student/courses/{$course->id}/chat";
        $question = ['lesson_id' => $lesson->id, 'messages' => [['role' => 'user', 'text' => 'How long do I wedge?']]];

        // Not enrolled: no answer, and nothing is sent to the AI
        $this->actingAs($student)->postJson($url, $question)->assertForbidden();
        Http::assertNothingSent();

        $this->actingAs($student)->postJson("/api/student/courses/{$course->id}/enroll")->assertCreated();
        $this->actingAs($student)->postJson($url, ['messages' => []])->assertUnprocessable();
        $this->actingAs($student)->postJson($url, ['messages' => [['role' => 'assistant', 'text' => 'Hello']]])->assertUnprocessable();

        $this->actingAs($student)->postJson($url, $question)->assertOk()->assertJsonPath('reply', 'Wedge the clay thirty times.');

        // The key goes in a header, and the model gets the lesson notes and the question
        Http::assertSent(function (SentRequest $request) {
            return str_contains($request->url(), '/models/test-model:generateContent')
                && $request->hasHeader('x-goog-api-key', 'test-key')
                && str_contains($request['system_instruction']['parts'][0]['text'], 'Wedge the clay before centering.')
                && $request['contents'][0] === ['role' => 'user', 'parts' => [['text' => 'How long do I wedge?']]];
        });

        // Six questions a minute, then the student has to wait
        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($student)->postJson($url, $question)->assertOk();
        }
        $this->actingAs($student)->postJson($url, $question)->assertStatus(429);

        // A failure at the AI is reported without its details
        $other = User::factory()->create(['role' => 'student']);
        $this->actingAs($other)->postJson("/api/student/courses/{$course->id}/enroll")->assertCreated();
        $this->actingAs($other)->postJson($url, $question)->assertStatus(502)->assertJsonMissing(['error']);
    }
}
