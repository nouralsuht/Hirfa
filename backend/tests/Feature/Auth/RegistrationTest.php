<?php

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_new_users_can_register(): void
    {
        $response = $this->post('/register', [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'role' => 'student',
            'accept_terms' => true,
        ]);

        $this->assertAuthenticated();
        $response->assertCreated();
        $response->assertJson(['redirect_to' => '/student/dashboard']);
        $this->assertDatabaseHas('users', ['email' => 'test@example.com', 'role' => 'student', 'status' => 'active']);
        $this->assertDatabaseCount('instructor_profiles', 0);
    }

    public function test_new_instructors_get_a_pending_profile(): void
    {
        $response = $this->post('/register', [
            'name' => 'Test Instructor',
            'email' => 'instructor@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'role' => 'instructor',
            'accept_terms' => true,
        ]);

        $response->assertCreated();
        $response->assertJson(['redirect_to' => '/instructor/pending']);
        $this->assertDatabaseHas('instructor_profiles', ['specialization' => '', 'approval_status' => 'pending']);
    }

    public function test_users_can_not_register_as_admin(): void
    {
        $response = $this->postJson('/register', [
            'name' => 'Test Admin',
            'email' => 'admin@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'role' => 'admin',
            'accept_terms' => true,
        ]);

        $response->assertJsonValidationErrors('role');
        $this->assertDatabaseCount('users', 0);
    }
}
