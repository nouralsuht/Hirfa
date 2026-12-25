<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as SentRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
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

    public function test_instructor_lists_can_be_filtered_and_paginated_without_other_instructors_data(): void
    {
        $instructor = $this->approvedInstructor();
        $other = $this->approvedInstructor();
        $category = Category::create(['name' => 'Painting', 'slug' => 'painting']);
        $courseData = [
            'category_id' => $category->id, 'description' => 'Learn painting.',
            'level' => 'beginner', 'price' => 0,
        ];
        $first = $this->actingAs($instructor)->postJson('/api/instructor/courses', ['title' => 'Watercolors'] + $courseData)
            ->assertCreated()->json('course.id');
        $second = $this->actingAs($instructor)->postJson('/api/instructor/courses', ['title' => 'Acrylic painting'] + $courseData)
            ->assertCreated()->json('course.id');
        $this->actingAs($other)->postJson('/api/instructor/courses', ['title' => 'Private course'] + $courseData)->assertCreated();

        $this->actingAs($instructor)->postJson("/api/instructor/courses/$second/quizzes", [
            'title' => 'Color quiz', 'passing_score' => 50, 'time_limit' => 10,
            'max_attempts' => 2, 'is_required' => false, 'status' => 'draft',
        ])->assertCreated();
        $this->actingAs($instructor)->postJson("/api/instructor/courses/$first/quizzes", [
            'title' => 'Basics quiz', 'passing_score' => 50, 'time_limit' => 10,
            'max_attempts' => 2, 'is_required' => false, 'status' => 'draft',
        ])->assertCreated();
        $this->actingAs($instructor)->postJson("/api/instructor/courses/$first/projects", [
            'title' => 'Paint a bowl', 'description' => 'Use watercolor.', 'instructions' => 'Paint it.',
            'total_stages' => 1, 'max_grade' => 100, 'passing_grade' => 50, 'is_required' => false,
        ])->assertCreated();

        $this->actingAs($instructor)->getJson('/api/instructor/courses?paginated=1&search=acrylic&per_page=10')
            ->assertOk()->assertJsonPath('items.total', 1)->assertJsonPath('items.data.0.id', $second)
            ->assertJsonPath('summary.total', 2)->assertJsonCount(1, 'categories');
        $this->actingAs($instructor)->getJson('/api/instructor/quizzes?paginated=1&search=acrylic&per_page=10')
            ->assertOk()->assertJsonPath('items.total', 1)->assertJsonPath('summary.total', 2);
        $this->actingAs($instructor)->getJson('/api/instructor/quizzes?paginated=1&sort=title')
            ->assertOk()->assertJsonPath('items.data.0.title', 'Basics quiz');
        $this->actingAs($instructor)->getJson('/api/instructor/quizzes?paginated=1&sort=invalid')->assertUnprocessable();
        $this->actingAs($instructor)->getJson('/api/instructor/projects?paginated=1&course_id='.$first.'&per_page=10')
            ->assertOk()->assertJsonPath('items.total', 1)->assertJsonPath('summary.total', 1);
        $this->actingAs($instructor)->getJson('/api/instructor/courses?paginated=1&per_page=500')
            ->assertUnprocessable();
    }

    public function test_instructor_student_list_is_paginated_and_scoped_to_owned_courses(): void
    {
        $instructor = $this->approvedInstructor();
        $other = $this->approvedInstructor();
        $category = Category::create(['name' => 'Crafts', 'slug' => 'crafts']);
        $courseData = [
            'category_id' => $category->id, 'description' => 'Learn a craft.',
            'level' => 'beginner', 'price' => 0,
        ];
        $courseId = $this->actingAs($instructor)->postJson('/api/instructor/courses', ['title' => 'Acrylic'] + $courseData)
            ->assertCreated()->json('course.id');
        $otherCourseId = $this->actingAs($other)->postJson('/api/instructor/courses', ['title' => 'Private'] + $courseData)
            ->assertCreated()->json('course.id');
        $student = User::factory()->create(['role' => 'student', 'name' => 'Mariam Paints']);
        $privateStudent = User::factory()->create(['role' => 'student', 'name' => 'Private Student']);
        Course::findOrFail($courseId)->enrollments()->create([
            'student_id' => $student->id, 'status' => 'active', 'enrolled_at' => now(),
        ]);
        Course::findOrFail($otherCourseId)->enrollments()->create([
            'student_id' => $privateStudent->id, 'status' => 'active', 'enrolled_at' => now(),
        ]);

        $this->actingAs($instructor)->getJson('/api/instructor/students?search=Mariam&per_page=10')
            ->assertOk()->assertJsonPath('items.total', 1)
            ->assertJsonPath('items.data.0.student.id', $student->id)
            ->assertJsonPath('summary.people', 1);
        $this->actingAs($instructor)->getJson('/api/instructor/students?course_id='.$otherCourseId)
            ->assertOk()->assertJsonPath('items.total', 0);
        $this->actingAs($instructor)->getJson('/api/instructor/students?per_page=500')->assertUnprocessable();

        $secondStudent = User::factory()->create(['role' => 'student']);
        Course::findOrFail($courseId)->enrollments()->create([
            'student_id' => $secondStudent->id, 'status' => 'active', 'enrolled_at' => now()->addMinute(),
        ]);
        $this->actingAs($instructor)->getJson("/api/instructor/courses/$courseId/students?limit=1")
            ->assertOk()->assertJsonCount(1)->assertJsonPath('0.student.id', $secondStudent->id);
        $this->actingAs($instructor)->getJson("/api/instructor/courses/$courseId/students?limit=101")
            ->assertUnprocessable();
    }

    public function test_instructor_reorders_lessons_without_losing_or_changing_them(): void
    {
        $instructor = $this->approvedInstructor();
        $other = $this->approvedInstructor();
        $category = Category::create(['name' => 'Painting', 'slug' => 'painting']);
        $courseId = $this->actingAs($instructor)->postJson('/api/instructor/courses', [
            'category_id' => $category->id, 'title' => 'Painting basics',
            'description' => 'Learn painting.', 'level' => 'beginner', 'price' => 0,
        ])->assertCreated()->json('course.id');
        $sectionId = $this->actingAs($instructor)->postJson("/api/instructor/courses/$courseId/sections", ['title' => 'Start'])
            ->assertCreated()->json('section.id');
        $lessonIds = [];
        foreach (['First', 'Second', 'Third'] as $title) {
            $lessonIds[] = $this->actingAs($instructor)->postJson("/api/instructor/sections/$sectionId/lessons", ['title' => $title])
                ->assertCreated()->json('lesson.id');
        }
        $url = "/api/instructor/sections/$sectionId/lessons/order";
        $newOrder = [$lessonIds[2], $lessonIds[0], $lessonIds[1]];

        $this->actingAs($other)->putJson($url, ['lesson_ids' => $newOrder])->assertForbidden();
        $this->actingAs($instructor)->putJson($url, ['lesson_ids' => [$lessonIds[0], $lessonIds[0]]])->assertUnprocessable();
        $this->actingAs($instructor)->putJson($url, ['lesson_ids' => [$lessonIds[0], $lessonIds[1]]])->assertUnprocessable();
        $this->actingAs($instructor)->putJson($url, ['lesson_ids' => $newOrder])->assertOk();

        $lessons = $this->actingAs($instructor)->getJson("/api/instructor/courses/$courseId")
            ->assertOk()->json('sections.0.lessons');
        $this->assertSame($newOrder, array_column($lessons, 'id'));
        $this->assertSame([1, 2, 3], array_column($lessons, 'order'));
        $this->assertSame(['Third', 'First', 'Second'], array_column($lessons, 'title'));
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
        // It had no thumbnail, so it got one when it was published
        $this->assertNotEmpty(Course::find($courseId)->thumbnail);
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

        // The quiz list and one quiz, only for the instructor who owns the course
        $this->actingAs($instructor)->getJson("$base/quizzes")->assertOk()
            ->assertJsonCount(1)->assertJsonPath('0.questions_count', 2)->assertJsonPath('0.attempts_count', 0);
        $this->actingAs($instructor)->getJson("$base/quizzes/$quizId")->assertOk()
            ->assertJsonCount(2, 'questions')->assertJsonPath('course.id', $courseId);
        $this->actingAs($other)->getJson("$base/quizzes")->assertOk()->assertJsonCount(0);
        $this->actingAs($other)->getJson("$base/quizzes/$quizId")->assertForbidden();

        // The project list and one project, with the photo that waits for a review
        $this->actingAs($instructor)->getJson("$base/projects")->assertOk()
            ->assertJsonCount(1)->assertJsonPath('0.course.id', $courseId)
            ->assertJsonPath('0.submissions_count', 1)->assertJsonPath('0.waiting_count', 1);
        $this->actingAs($instructor)->getJson("$base/projects/$projectId")->assertOk()
            ->assertJsonPath('title', 'Bowl')->assertJsonPath('course.id', $courseId);
        $this->actingAs($other)->getJson("$base/projects")->assertOk()->assertJsonCount(0);
        $this->actingAs($other)->getJson("$base/projects/$projectId")->assertForbidden();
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
        // The gradebook: one row for the student, with work waiting
        $this->actingAs($instructor)->getJson("$base/gradebook")->assertOk()
            ->assertJsonCount(1, 'rows')->assertJsonPath('rows.0.status', 'needs_grading')
            ->assertJsonPath('rows.0.student.id', $student->id)->assertJsonPath('stats.needs_grading', 1);
        $this->actingAs($instructor)->getJson("$base/gradebook?paginated=1&work=projects&status=needs_grading&per_page=10")
            ->assertOk()->assertJsonPath('items.total', 1)->assertJsonPath('items.data.0.status', 'needs_grading')
            ->assertJsonPath('items.data.0.student.id', $student->id);
        $this->actingAs($instructor)->getJson("$base/gradebook?paginated=1&work=quizzes")
            ->assertOk()->assertJsonPath('items.total', 0);
        $this->actingAs($other)->getJson("$base/gradebook")->assertOk()->assertJsonCount(0, 'rows');
        $this->actingAs($other)->getJson("$base/gradebook?paginated=1")->assertOk()->assertJsonPath('items.total', 0);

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

        $this->actingAs($instructor)->getJson("$base/gradebook")->assertOk()
            ->assertJsonPath('rows.0.status', 'graded')->assertJsonPath('rows.0.project_score', 90)
            ->assertJsonPath('rows.0.pending_submission', null)->assertJsonPath('stats.needs_grading', 0);
        $this->actingAs($instructor)->getJson("$base/gradebook?paginated=1&status=graded")
            ->assertOk()->assertJsonPath('items.total', 1)->assertJsonPath('items.data.0.project_score', 90);

        // The approval completed the course: the student has a certificate and can review
        $this->actingAs($student)->getJson('/api/student/certificates')->assertOk()->assertJsonCount(1);
        $this->actingAs($student)->postJson("/api/student/courses/$courseId/review", ['course_rating' => 4, 'instructor_rating' => 5])->assertCreated();
        $this->actingAs($instructor)->getJson("$base/courses/$courseId/stats")->assertOk()
            ->assertJsonPath('stats.completed', 1)->assertJsonPath('stats.average_course_rating', 4)->assertJsonCount(1, 'reviews');

        // A course with students cannot be deleted
        $this->actingAs($instructor)->deleteJson("$base/courses/$courseId")->assertUnprocessable();
    }

    public function test_ai_writes_a_draft_quiz_about_the_instructors_topics(): void
    {
        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'test-model', 'services.gemini.fallback_model' => null]);
        $answer = ['title' => 'Kiln Safety', 'questions' => [
            ['question_text' => 'What is candling?', 'question_type' => 'multiple_choice', 'points' => 1, 'explanation' => 'It dries the clay slowly.', 'options' => [
                ['option_text' => 'A slow preheat', 'is_correct' => true], ['option_text' => 'A glaze', 'is_correct' => false],
            ]],
            ['question_text' => 'Wet clay can explode in a kiln.', 'question_type' => 'true_false', 'points' => 1, 'explanation' => 'Steam.', 'options' => [
                ['option_text' => 'True', 'is_correct' => true], ['option_text' => 'False', 'is_correct' => false],
            ]],
            // Dropped: no correct option, a type that was not asked for, and an empty text
            ['question_text' => 'Broken?', 'question_type' => 'multiple_choice', 'points' => 1, 'explanation' => '', 'options' => [
                ['option_text' => 'A', 'is_correct' => false], ['option_text' => 'B', 'is_correct' => false],
            ]],
            ['question_text' => 'Describe glazing.', 'question_type' => 'essay', 'points' => 5, 'explanation' => ''],
            ['question_text' => ' ', 'question_type' => 'true_false', 'points' => 1, 'explanation' => ''],
        ]];
        $good = ['candidates' => [['content' => ['parts' => [['text' => json_encode($answer)]]]]]];
        // A good answer, one that is not JSON, a failed request, then good answers again
        Http::fake(['generativelanguage.googleapis.com/*' => Http::sequence()
            ->push($good)
            ->push(['candidates' => [['content' => ['parts' => [['text' => 'Sorry, I cannot.']]]]]])
            ->push(['error' => ['message' => 'API key not valid']], 400)
            ->whenEmpty(Http::response($good))]);

        $instructor = $this->approvedInstructor();
        $other = $this->approvedInstructor();
        $category = Category::create(['name' => 'Pottery', 'slug' => 'pottery']);
        $course = $instructor->courses()->create(['category_id' => $category->id, 'title' => 'Mugs', 'slug' => 'mugs', 'description' => 'Make a mug.', 'level' => 'beginner', 'price' => 0, 'status' => 'draft']);
        $section = $course->sections()->create(['title' => 'Firing', 'order' => 1]);
        $section->lessons()->create(['title' => 'Bisque firing', 'content' => 'Candle the kiln below 100 degrees.', 'order' => 1]);
        $url = "/api/instructor/courses/{$course->id}/quizzes/generate";
        $wish = ['topics' => 'Kiln safety and candling', 'question_count' => 5, 'difficulty' => 'medium', 'question_types' => ['multiple_choice', 'true_false']];

        // Only the owner, and only a complete request; nothing is sent to the AI before that
        $this->actingAs($other)->postJson($url, $wish)->assertForbidden();
        $this->actingAs($instructor)->postJson($url, ['topics' => ''] + $wish)->assertUnprocessable();
        $this->actingAs($instructor)->postJson($url, ['question_types' => ['riddle']] + $wish)->assertUnprocessable();
        Http::assertNothingSent();

        $quizId = $this->actingAs($instructor)->postJson($url, $wish)->assertCreated()
            ->assertJsonPath('quiz.title', 'Kiln Safety')->assertJsonPath('quiz.status', 'draft')->assertJsonPath('quiz.is_ai_generated', true)
            ->assertJsonCount(2, 'quiz.questions')->assertJsonCount(2, 'quiz.questions.0.question_options')
            ->assertJsonPath('quiz.questions.1.question_type', 'true_false')
            ->json('quiz.id');
        $this->assertDatabaseHas('question_options', ['option_text' => 'A slow preheat', 'is_correct' => true]);
        $this->actingAs($instructor)->getJson("/api/instructor/quizzes/$quizId")->assertOk()->assertJsonCount(2, 'questions');

        // The key goes in a header; the model gets the lesson notes, the topics and the JSON shape
        Http::assertSent(function (SentRequest $request) {
            return str_contains($request->url(), '/models/test-model:generateContent')
                && $request->hasHeader('x-goog-api-key', 'test-key')
                && str_contains($request['system_instruction']['parts'][0]['text'], 'Candle the kiln below 100 degrees.')
                && str_contains($request['contents'][0]['parts'][0]['text'], 'Kiln safety and candling')
                && $request['generationConfig']['responseMimeType'] === 'application/json';
        });

        // An answer that is not JSON, or a failed request: no quiz is saved
        $this->actingAs($instructor)->postJson($url, $wish)->assertStatus(502);
        $this->actingAs($instructor)->postJson($url, $wish)->assertStatus(502);
        $this->assertDatabaseCount('quizzes', 1);

        // Ten quizzes an hour
        for ($i = 0; $i < 7; $i++) {
            $this->actingAs($instructor)->postJson($url, $wish)->assertCreated();
        }
        $this->actingAs($instructor)->postJson($url, $wish)->assertStatus(429);
    }

    public function test_ai_refuses_topics_that_are_not_about_the_course(): void
    {
        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'test-model', 'services.gemini.fallback_model' => null]);
        $refusal = ['fits_course' => false, 'title' => '', 'questions' => []];
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response(['candidates' => [['content' => ['parts' => [['text' => json_encode($refusal)]]]]]])]);

        $instructor = $this->approvedInstructor();
        $category = Category::create(['name' => 'Resin Art', 'slug' => 'resin-art']);
        $course = $instructor->courses()->create(['category_id' => $category->id, 'title' => 'Resin trays', 'slug' => 'resin-trays', 'description' => 'Pour a tray.', 'level' => 'beginner', 'price' => 0, 'status' => 'draft']);
        $wish = ['topics' => 'Crochet stitches', 'question_count' => 3, 'difficulty' => 'easy', 'question_types' => ['multiple_choice']];

        // A resin course only gets resin quizzes: the instructor is told, and no quiz is saved
        $this->actingAs($instructor)->postJson("/api/instructor/courses/{$course->id}/quizzes/generate", $wish)
            ->assertStatus(422)->assertJsonPath('message', 'These topics do not fit this course (Resin Art). Write topics about what "Resin trays" teaches.');
        $this->assertDatabaseCount('quizzes', 0);

        // The model is told the craft of the course and has to decide first
        Http::assertSent(function (SentRequest $request) {
            return str_contains($request['system_instruction']['parts'][0]['text'], 'Craft (category) of the course: Resin Art')
                && in_array('fits_course', $request['generationConfig']['responseSchema']['required']);
        });
    }

    public function test_profile_update_and_access_rules(): void
    {
        $instructor = $this->approvedInstructor();
        $pending = User::factory()->create(['role' => 'instructor', 'status' => 'pending']);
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
