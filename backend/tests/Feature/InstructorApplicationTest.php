<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class InstructorApplicationTest extends TestCase
{
    use RefreshDatabase;

    private function application(): array
    {
        return [
            'name' => 'Craft Teacher', 'phone' => '0791234567', 'city' => 'Amman',
            'specialization' => 'Pottery', 'experience_years' => 4,
            'bio' => 'I have taught pottery workshops for several years.',
            'teaching_experience' => 'Four years of workshops', 'portfolio_url' => 'https://example.com',
            'cv' => UploadedFile::fake()->create('cv.pdf', 50, 'application/pdf'),
            'certificates' => [UploadedFile::fake()->create('certificate.pdf', 50, 'application/pdf')],
            'work_images' => [UploadedFile::fake()->image('work.jpg')],
            'accept_instructor_terms' => true, 'confirm_accuracy' => true,
        ];
    }

    public function test_submission_review_rejection_and_resubmission(): void
    {
        Storage::fake('local');
        $instructor = User::factory()->create(['role' => 'instructor']);
        $profile = $instructor->instructorProfile()->create(['specialization' => '']);
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($instructor)->postJson('/api/instructor/application', $this->application())->assertCreated();
        $this->assertNotNull($profile->fresh()->instructor_terms_accepted_at);
        $this->assertDatabaseCount('instructor_documents', 3);
        $this->actingAs($instructor)->postJson('/api/instructor/application', $this->application())->assertUnprocessable();
        $this->actingAs($admin)->getJson('/api/admin/instructor-applications')->assertOk()->assertJsonCount(1, 'data');
        $this->actingAs($admin)->postJson("/api/admin/instructor-applications/{$profile->id}/reject", ['rejection_reason' => 'Please include more teaching detail.'])->assertOk();
        $this->actingAs($instructor)->getJson('/api/user')->assertJsonPath('user.approval_status', 'rejected');
        $this->actingAs($instructor)->postJson('/api/instructor/application', $this->application())->assertCreated();
        $this->assertDatabaseCount('instructor_documents', 3);
        $this->actingAs($admin)->postJson("/api/admin/instructor-applications/{$profile->id}/approve")->assertOk();
        $this->actingAs($instructor)->postJson('/api/instructor/application', $this->application())->assertUnprocessable();
        $this->actingAs($instructor)->getJson('/api/user')->assertJsonPath('redirect_to', '/instructor/dashboard');
    }

    public function test_students_cannot_submit_and_instructors_cannot_review(): void
    {
        Storage::fake('local');
        $student = User::factory()->create(['role' => 'student']);
        $instructor = User::factory()->create(['role' => 'instructor']);
        $instructor->instructorProfile()->create(['specialization' => '']);

        $this->actingAs($student)->postJson('/api/instructor/application', $this->application())->assertForbidden();
        $this->actingAs($instructor)->getJson('/api/admin/instructor-applications')->assertForbidden();
    }

    public function test_resubmission_keeps_documents_that_are_not_replaced(): void
    {
        Storage::fake('local');
        $instructor = User::factory()->create(['role' => 'instructor']);
        $profile = $instructor->instructorProfile()->create(['specialization' => '']);
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($instructor)->postJson('/api/instructor/application', $this->application())->assertCreated();
        $originalDocuments = $profile->documents()->get()->keyBy('kind');
        $this->actingAs($admin)->postJson("/api/admin/instructor-applications/{$profile->id}/reject", [
            'rejection_reason' => 'Please update your supporting certificate.',
        ])->assertOk();

        $updatedApplication = $this->application();
        unset($updatedApplication['cv'], $updatedApplication['work_images']);
        $updatedApplication['certificates'] = [UploadedFile::fake()->create('updated-certificate.pdf', 50, 'application/pdf')];
        $this->actingAs($instructor)->postJson('/api/instructor/application', $updatedApplication)->assertCreated();

        $documents = $profile->documents()->get()->keyBy('kind');
        $this->assertCount(3, $documents);
        $this->assertSame($originalDocuments['cv']->id, $documents['cv']->id);
        $this->assertSame($originalDocuments['work_image']->id, $documents['work_image']->id);
        $this->assertNotSame($originalDocuments['certificate']->id, $documents['certificate']->id);
        Storage::disk('local')->assertExists($documents['cv']->path);
        Storage::disk('local')->assertExists($documents['work_image']->path);
        Storage::disk('local')->assertMissing($originalDocuments['certificate']->path);
    }

    public function test_only_owner_or_admin_can_download_documents(): void
    {
        Storage::fake('local');
        $instructor = User::factory()->create(['role' => 'instructor']);
        $profile = $instructor->instructorProfile()->create(['specialization' => '']);
        $this->actingAs($instructor)->postJson('/api/instructor/application', $this->application())->assertCreated();
        $document = $profile->documents()->firstOrFail();
        $student = User::factory()->create(['role' => 'student']);
        $this->actingAs($student)->get("/api/instructor-documents/{$document->id}")->assertForbidden();
        $this->actingAs($instructor)->get("/api/instructor-documents/{$document->id}")->assertOk();
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)->get("/api/instructor-documents/{$document->id}")->assertOk();
    }
}
