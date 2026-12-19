<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_users_can_authenticate_using_the_login_screen(): void
    {
        $user = User::factory()->create();

        $response = $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
            'role' => 'student',
        ]);

        $this->assertAuthenticated();
        $response->assertOk();
        $response->assertJson(['redirect_to' => '/student/dashboard']);
    }

    public function test_suspended_users_can_not_login(): void
    {
        $user = User::factory()->create(['status' => 'suspended']);

        $response = $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
            'role' => 'student',
        ]);

        $this->assertGuest();
        $response->assertSessionHasErrors('email');
    }

    public function test_users_can_not_authenticate_with_invalid_password(): void
    {
        $user = User::factory()->create();

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
            'role' => 'student',
        ]);

        $this->assertGuest();
    }

    public function test_users_can_logout(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/logout');

        $this->assertGuest();
        $response->assertNoContent();
    }

    public function test_any_login_form_signs_the_user_in_to_their_own_area(): void
    {
        $student = User::factory()->create(['role' => 'student']);

        $this->postJson('/login', ['email' => $student->email, 'password' => 'password', 'role' => 'instructor'])
            ->assertOk()->assertJsonPath('user.role', 'student')
            ->assertJsonPath('redirect_to', '/student/dashboard');
        $this->post('/logout')->assertNoContent();

        $instructor = User::factory()->create(['role' => 'instructor']);
        $instructor->instructorProfile()->create(['approval_status' => 'approved', 'specialization' => 'Pottery']);

        $this->postJson('/login', ['email' => $instructor->email, 'password' => 'password', 'role' => 'student'])
            ->assertOk()->assertJsonPath('user.role', 'instructor')
            ->assertJsonPath('redirect_to', '/instructor/dashboard');
    }

    public function test_role_is_required_and_valid(): void
    {
        $user = User::factory()->create();

        foreach ([null, 'owner'] as $role) {
            $this->post('/login', ['email' => $user->email, 'password' => 'password', 'role' => $role])
                ->assertSessionHasErrors('role');
            $this->assertGuest();
        }
    }

    public function test_instructor_redirects_follow_database_approval_status(): void
    {
        foreach (['pending', 'approved', 'rejected'] as $status) {
            $user = User::factory()->create(['role' => 'instructor']);
            $user->instructorProfile()->create(['approval_status' => $status, 'specialization' => 'Pottery']);

            $path = $status === 'approved' ? '/instructor/dashboard' : '/instructor/'.$status;
            $this->postJson('/login', ['email' => $user->email, 'password' => 'password', 'role' => 'instructor'])
                ->assertOk()->assertJsonPath('user.approval_status', $status)
                ->assertJsonPath('redirect_to', $path);
            $this->post('/logout')->assertNoContent();
        }
    }

    public function test_admin_login(): void
    {
        $user = User::factory()->create(['role' => 'admin']);

        $this->postJson('/login', ['email' => $user->email, 'password' => 'password', 'role' => 'admin'])
            ->assertOk()->assertJsonPath('redirect_to', '/admin/dashboard')
            ->assertJsonMissingPath('user.password');
    }

    public function test_admin_can_sign_in_from_the_student_and_instructor_forms(): void
    {
        $user = User::factory()->create(['role' => 'admin']);

        foreach (['student', 'instructor'] as $role) {
            $this->postJson('/login', ['email' => $user->email, 'password' => 'password', 'role' => $role])
                ->assertOk()->assertJsonPath('user.role', 'admin')
                ->assertJsonPath('redirect_to', '/admin/dashboard');
            $this->post('/logout')->assertNoContent();
        }
    }
}
