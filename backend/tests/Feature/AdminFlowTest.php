<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Payment;
use App\Models\QuizAttempt;
use App\Models\Review;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminFlowTest extends TestCase
{
    use RefreshDatabase;

    private function makeCourse(User $instructor, Category $category, string $title, float $price = 0): Course
    {
        $course = Course::create([
            'instructor_id' => $instructor->id, 'category_id' => $category->id,
            'title' => $title, 'slug' => str($title)->slug(), 'description' => 'About '.$title,
            'price' => $price, 'level' => 'beginner', 'status' => 'published', 'published_at' => now(),
        ]);
        $course->sections()->create(['title' => 'Start', 'position_order' => 1])->lessons()->create(['title' => 'Lesson 1', 'order' => 1]);

        return $course;
    }

    public function test_admin_manages_the_platform(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $instructor = User::factory()->create(['role' => 'instructor', 'name' => 'Ina Teacher']);
        $instructor->instructorProfile()->create(['specialization' => 'Pottery', 'approval_status' => 'approved']);
        $student = User::factory()->create(['role' => 'student', 'name' => 'Sara Student']);
        $base = '/api/admin';

        // Categories
        $categoryId = $this->actingAs($admin)->postJson("$base/categories", ['name' => 'Candle making'])
            ->assertCreated()->assertJsonPath('category.slug', 'candle-making')->json('category.id');
        $this->actingAs($admin)->postJson("$base/categories", ['name' => 'Candle making'])->assertUnprocessable();
        $this->actingAs($admin)->putJson("$base/categories/$categoryId", ['name' => 'Candles'])->assertOk()->assertJsonPath('category.slug', 'candles');
        $emptyId = $this->actingAs($admin)->postJson("$base/categories", ['name' => 'Empty'])->json('category.id');

        $category = Category::find($categoryId);
        $paid = $this->makeCourse($instructor, $category, 'Paid candles', 20);
        $free = $this->makeCourse($instructor, $category, 'Free candles');

        $this->actingAs($admin)->deleteJson("$base/categories/$categoryId")->assertUnprocessable(); // used by courses
        $this->actingAs($admin)->deleteJson("$base/categories/$emptyId")->assertOk();

        // Some activity: one completed enrollment, one paid-but-not-enrolled payment, a review, a public project
        Enrollment::create(['student_id' => $student->id, 'course_id' => $free->id, 'status' => 'completed']);
        Payment::create([
            'student_id' => $student->id, 'course_id' => $paid->id, 'transaction_id' => 'TXN-LOST',
            'amount' => 20, 'currency' => 'JOD', 'payment_method' => 'paypal', 'status' => 'completed', 'paid_at' => now(),
        ]);
        $review = Review::create(['student_id' => $student->id, 'course_id' => $free->id, 'course_rating' => 1, 'instructor_rating' => 1, 'comment' => 'Rude words']);
        $quiz = $free->quizzes()->create(['title' => 'Quiz', 'passing_score' => 50, 'time_limit' => 5, 'max_attempts' => 3, 'status' => 'published']);
        QuizAttempt::create(['quiz_id' => $quiz->id, 'student_id' => $student->id, 'score' => 80, 'is_passed' => true, 'status' => 'graded']);
        QuizAttempt::create(['quiz_id' => $quiz->id, 'student_id' => $student->id, 'score' => 20, 'is_passed' => false, 'status' => 'graded']);
        $project = $free->projects()->create(['title' => 'Candle', 'description' => 'd', 'instructions' => 'i', 'total_stages' => 1, 'max_grade' => 100, 'passing_grade' => 50]);
        $submission = Submission::create([
            'project_id' => $project->id, 'student_id' => $student->id, 'stage_number' => 1,
            'status' => 'graded', 'grade' => 90, 'is_public' => true, 'submitted_at' => now(),
        ]);

        // Dashboard
        $this->actingAs($admin)->getJson("$base/dashboard")->assertOk()
            ->assertJsonPath('users.total', 3)->assertJsonPath('courses.published', 2)
            ->assertJsonPath('enrollments.completed', 1)->assertJsonPath('revenue', 20)
            ->assertJsonPath('popular_categories.0.enrollments_count', 1)
            ->assertJsonPath('popular_courses.0.title', 'Free candles');

        // Users: search, view, suspend, reactivate
        $this->actingAs($admin)->getJson("$base/users?search=sara&role=student")->assertOk()->assertJsonCount(1, 'data');
        $this->actingAs($admin)->getJson("$base/users?role=instructor")->assertOk()->assertJsonCount(1, 'data');
        $this->actingAs($admin)->getJson("$base/users/{$student->id}")->assertOk()
            ->assertJsonPath('enrollments_count', 1)->assertJsonPath('total_paid', 20);
        $this->actingAs($admin)->postJson("$base/users/{$admin->id}/suspend")->assertUnprocessable();
        $this->actingAs($admin)->postJson("$base/users/{$student->id}/suspend")->assertOk();
        $this->actingAs($student->fresh())->getJson('/api/student/courses')->assertForbidden();
        $this->actingAs($admin)->getJson("$base/users?status=suspended")->assertOk()->assertJsonCount(1, 'data');
        $this->actingAs($admin)->postJson("$base/users/{$student->id}/reactivate")->assertOk();

        // A new instructor is pending. Approving makes the account active, rejecting takes it back.
        $applicant = User::factory()->create(['role' => 'instructor', 'status' => 'pending']);
        $application = $applicant->instructorProfile()->create(['specialization' => 'Weaving', 'approval_status' => 'pending', 'submitted_at' => now()]);
        $this->actingAs($admin)->getJson("$base/users?status=pending")->assertOk()->assertJsonCount(1, 'data');
        $this->actingAs($applicant)->getJson('/api/instructor/dashboard')->assertForbidden();
        $this->actingAs($admin)->postJson("$base/instructor-applications/{$application->id}/approve")->assertOk();
        $this->assertSame('active', $applicant->fresh()->status);
        $this->actingAs($applicant->fresh())->getJson('/api/instructor/dashboard')->assertOk();

        $application->fresh()->update(['approval_status' => 'pending']);
        $this->actingAs($admin)->postJson("$base/instructor-applications/{$application->id}/reject", ['rejection_reason' => 'Please add your portfolio link.'])->assertOk();
        $this->assertSame('pending', $applicant->fresh()->status);
        $this->assertSame('/instructor/rejected', $applicant->fresh()->redirectPath());

        // The admin can also activate a pending instructor directly, without the review
        $this->actingAs($admin)->postJson("$base/users/{$applicant->id}/reactivate")->assertOk();
        $this->assertSame('/instructor/dashboard', $applicant->fresh()->redirectPath());
        $applicant->delete();
        $this->actingAs($student->fresh())->getJson('/api/student/courses')->assertOk();

        // Course moderation: archive hides the course, keeps the records, blocks re-publishing
        $this->actingAs($admin)->getJson("$base/courses?status=published")->assertOk()->assertJsonCount(2, 'data');
        $this->actingAs($admin)->getJson("$base/courses/{$free->id}")->assertOk()->assertJsonCount(1, 'sections.0.lessons');
        $this->actingAs($admin)->postJson("$base/courses/{$free->id}/archive")->assertOk();
        $this->getJson("/api/courses/{$free->id}")->assertNotFound();
        $this->actingAs($instructor)->postJson("/api/instructor/courses/{$free->id}/publish")->assertUnprocessable();
        $this->actingAs($student)->getJson("/api/student/courses/{$free->id}/learn")->assertOk(); // records preserved
        $this->assertDatabaseCount('enrollments', 1);
        $this->actingAs($admin)->postJson("$base/courses/{$paid->id}/restore")->assertUnprocessable();
        $this->actingAs($admin)->postJson("$base/courses/{$free->id}/restore")->assertOk();
        $this->getJson("/api/courses/{$free->id}")->assertOk();

        // Payments: the paid course has a completed payment but no enrollment
        $this->actingAs($admin)->getJson("$base/payments")->assertOk()
            ->assertJsonPath('summary.missing_enrollment', 1)->assertJsonCount(1, 'payments.data');
        $paymentId = $this->actingAs($admin)->getJson("$base/payments?missing_enrollment=1")->assertOk()
            ->assertJsonCount(1, 'payments.data')->json('payments.data.0.id');
        $this->actingAs($admin)->getJson("$base/payments?status=failed")->assertOk()->assertJsonCount(0, 'payments.data');
        $this->actingAs($admin)->getJson("$base/payments/$paymentId")->assertOk()
            ->assertJsonPath('enrollment', null)->assertJsonPath('amount_matches_price', true);
        Enrollment::create(['student_id' => $student->id, 'course_id' => $paid->id]);
        $this->actingAs($admin)->getJson("$base/payments")->assertJsonPath('summary.missing_enrollment', 0);

        // Reports
        $this->actingAs($admin)->getJson("$base/reports")->assertOk()
            ->assertJsonPath('courses.0.enrolled', 1)
            ->assertJsonPath('quizzes.0.graded_attempts', 2)->assertJsonPath('quizzes.0.pass_rate', 50)->assertJsonPath('quizzes.0.average_score', 50)
            ->assertJsonPath('projects.0.approved', 1)->assertJsonPath('projects.0.approval_rate', 100);

        // Reviews and gallery moderation: the grade is not touched
        $this->actingAs($admin)->getJson("$base/reviews")->assertOk()->assertJsonCount(1, 'data');
        $this->actingAs($admin)->deleteJson("$base/reviews/{$review->id}")->assertOk();
        $this->assertDatabaseCount('reviews', 0);
        $this->actingAs($admin)->getJson("$base/gallery")->assertOk()->assertJsonCount(1, 'data');
        $this->actingAs($admin)->deleteJson("$base/gallery/{$submission->id}")->assertOk();
        $this->getJson('/api/gallery')->assertJsonCount(0, 'data');
        $this->assertEquals(90, $submission->fresh()->grade);
        $this->assertSame('graded', $submission->fresh()->status);
    }

    public function test_only_admins_can_use_admin_routes(): void
    {
        $student = User::factory()->create(['role' => 'student']);
        $instructor = User::factory()->create(['role' => 'instructor']);

        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
        $this->actingAs($student)->getJson('/api/admin/users')->assertForbidden();
        $this->actingAs($instructor)->postJson('/api/admin/categories', ['name' => 'X'])->assertForbidden();
        $this->actingAs($student)->postJson("/api/admin/users/{$instructor->id}/suspend")->assertForbidden();
    }
}
