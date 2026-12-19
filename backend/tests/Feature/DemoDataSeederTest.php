<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Course;
use App\Models\InstructorDocument;
use App\Models\Submission;
use App\Models\User;
use Database\Seeders\DemoDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DemoDataSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_data_can_be_seeded_twice_without_changing_courses_or_duplicating_activity(): void
    {
        Storage::fake('local');
        $instructor = User::factory()->create(['role' => 'instructor']);
        $admin = User::factory()->create(['role' => 'admin']);
        $category = Category::create(['name' => 'Crochet', 'slug' => 'crochet']);
        $course = Course::create([
            'instructor_id' => $instructor->id,
            'category_id' => $category->id,
            'title' => 'Test crochet course',
            'slug' => 'test-crochet-course',
            'description' => 'Original course description',
            'price' => 20,
            'level' => 'beginner',
            'status' => 'published',
        ]);
        $section = $course->sections()->create(['title' => 'Start', 'position_order' => 1]);
        $section->lessons()->create(['title' => 'First lesson', 'order' => 1]);
        $section->lessons()->create(['title' => 'Second lesson', 'order' => 2]);
        $originalCourse = $course->fresh()->getAttributes();

        $this->seed(DemoDataSeeder::class);
        $this->assertDatabaseCount('courses', 1);
        $this->assertDatabaseCount('sections', 1);
        $this->assertDatabaseCount('lessons', 2);
        $this->assertDatabaseCount('enrollments', 3);
        $this->assertDatabaseCount('certificates', 1);
        $this->assertDatabaseCount('reviews', 1);
        $this->assertDatabaseCount('instructor_documents', 9);
        $this->assertNotNull($category->fresh()->description);
        $this->assertSame($originalCourse, $course->fresh()->getAttributes());
        Storage::disk('local')->assertExists('demo/projects/crochet.svg');
        $cv = InstructorDocument::query()->where('kind', 'cv')->firstOrFail();
        $this->assertStringStartsWith('%PDF', Storage::disk('local')->get($cv->path));
        $publicSubmission = Submission::query()->where('is_public', true)->firstOrFail();
        $this->getJson('/api/gallery')->assertOk()->assertJsonCount(1, 'data');
        $this->get('/api/gallery/'.$publicSubmission->id.'/photo')->assertOk();
        $this->actingAs($admin)->getJson('/api/admin/dashboard')
            ->assertOk()->assertJsonPath('enrollments.total', 3)
            ->assertJsonPath('users.suspended', 1);
        $this->getJson('/api/admin/payments')->assertOk()->assertJsonPath('summary.pending', 1);
        $this->getJson('/api/admin/reports')->assertOk();

        $counts = [
            'users' => 14,
            'materials' => 2,
            'payments' => 5,
            'quizzes' => 1,
            'questions' => 3,
            'question_options' => 4,
            'quiz_attempts' => 3,
            'quiz_answers' => 9,
            'projects' => 1,
            'submissions' => 4,
        ];
        foreach ($counts as $table => $count) {
            $this->assertDatabaseCount($table, $count);
        }

        User::query()->where('email', 'demo.student01@example.test')->update(['name' => 'ليان أحمد']);
        $category->update(['description' => 'تعلّم أساسيات قطعة كروشيه صغيرة من خلال دروس وتطبيقات عملية.']);
        $course->materials()->where('name', 'Cotton yarn')->update(['name' => 'خيط قطني']);
        $course->quizzes()->firstOrFail()->update(['title' => 'مراجعة الأساسيات (تجريبي)']);
        $course->projects()->firstOrFail()->update(['title' => 'مشروع: قطعة كروشيه صغيرة (تجريبي)']);

        $this->seed(DemoDataSeeder::class);
        foreach ($counts as $table => $count) {
            $this->assertDatabaseCount($table, $count);
        }
        $this->assertDatabaseCount('enrollments', 3);
        $this->assertDatabaseCount('certificates', 1);
        $this->assertDatabaseCount('reviews', 1);
        $this->assertDatabaseCount('instructor_documents', 9);
        $this->assertSame($originalCourse, $course->fresh()->getAttributes());
        $this->assertSame('Layan Ahmad', User::query()->where('email', 'demo.student01@example.test')->value('name'));
        $this->assertStringStartsWith('Learn the basics', $category->fresh()->description);
        $this->assertSame(1, $course->materials()->where('name', 'Cotton yarn')->count());
        $this->assertSame(1, $course->quizzes()->where('title', 'Fundamentals Review (Demo)')->count());
        $this->assertSame(1, $course->projects()->where('title', 'Project: Small crochet piece (Demo)')->count());
        foreach ([
            'users', 'instructor_profiles', 'categories', 'materials', 'quizzes',
            'questions', 'question_options', 'quiz_answers', 'projects',
            'submissions', 'reviews',
        ] as $table) {
            $this->assertDoesNotMatchRegularExpression(
                '/\p{Arabic}/u',
                json_encode(DB::table($table)->get(), JSON_UNESCAPED_UNICODE),
                "Arabic demo text remains in {$table}.",
            );
        }
    }
}
