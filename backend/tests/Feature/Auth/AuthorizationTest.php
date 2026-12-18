<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class AuthorizationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Route::middleware(['api', 'auth:sanctum', 'active', 'role:admin'])
            ->get('/api/test/admin', fn () => 'ok');

        Route::middleware(['api', 'auth:sanctum', 'active', 'role:instructor', 'approved.instructor'])
            ->get('/api/test/courses', fn () => 'ok');
    }

    public function test_guests_can_not_get_the_user(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();
    }

    public function test_logged_in_users_can_get_their_information(): void
    {
        $user = User::factory()->create(['role' => 'admin']);

        $this->actingAs($user)->getJson('/api/user')
            ->assertOk()
            ->assertJson(['user' => ['role' => 'admin'], 'redirect_to' => '/admin/dashboard']);
    }

    public function test_instructor_session_recovery_returns_approval_from_database(): void
    {
        $instructor = User::factory()->create(['role' => 'instructor']);
        $instructor->instructorProfile()->create(['specialization' => 'Pottery', 'approval_status' => 'rejected']);

        $this->actingAs($instructor)->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('user.approval_status', 'rejected')
            ->assertJsonPath('redirect_to', '/instructor/rejected')
            ->assertJsonMissingPath('user.remember_token');
    }

    public function test_suspended_users_can_not_use_protected_routes(): void
    {
        $user = User::factory()->create(['status' => 'suspended']);

        $this->actingAs($user)->getJson('/api/user')->assertForbidden();
    }

    public function test_users_can_only_use_their_role_routes(): void
    {
        $student = User::factory()->create(['role' => 'student']);
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($student)->getJson('/api/test/admin')->assertForbidden();
        $this->actingAs($student)->getJson('/api/test/courses')->assertForbidden();
        $this->actingAs($admin)->getJson('/api/test/admin')->assertOk();
        $this->actingAs($admin)->getJson('/api/test/courses')->assertForbidden();
    }

    public function test_only_approved_instructors_can_manage_courses(): void
    {
        $instructor = User::factory()->create(['role' => 'instructor']);
        $profile = $instructor->instructorProfile()->create(['specialization' => 'Pottery']);

        $this->actingAs($instructor)->getJson('/api/test/courses')->assertForbidden();

        $profile->update(['approval_status' => 'approved']);

        $this->actingAs($instructor->fresh())->getJson('/api/test/courses')->assertOk();
        $this->assertSame('/instructor/dashboard', $instructor->fresh()->redirectPath());

        $profile->update(['approval_status' => 'rejected']);

        $this->assertSame('/instructor/rejected', $instructor->fresh()->redirectPath());
    }
}
