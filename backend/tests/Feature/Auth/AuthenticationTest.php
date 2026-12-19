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

    public function test_each_role_signs_in_only_from_its_own_login_page(): void
    {
        $users = [
            'student' => User::factory()->create(['role' => 'student']),
            'instructor' => User::factory()->create(['role' => 'instructor']),
            'admin' => User::factory()->create(['role' => 'admin']),
        ];
        $users['instructor']->instructorProfile()->create(['approval_status' => 'approved', 'specialization' => 'Pottery']);

        foreach ($users as $ownRole => $user) {
            foreach (array_keys($users) as $formRole) {
                $response = $this->postJson('/login', ['email' => $user->email, 'password' => 'password', 'role' => $formRole]);

                if ($formRole === $ownRole) {
                    $response->assertOk()->assertJsonPath('user.role', $ownRole);
                    $this->post('/logout')->assertNoContent();
                } else {
                    $response->assertUnprocessable()->assertJsonValidationErrors('email');
                    $this->assertGuest();
                }
            }
        }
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

    public function test_instructor_redirects_follow_the_account_status(): void
    {
        foreach (['pending', 'approved', 'rejected'] as $status) {
            // An approved instructor is active; the others wait as pending accounts.
            $user = User::factory()->create(['role' => 'instructor', 'status' => $status === 'approved' ? 'active' : 'pending']);
            $user->instructorProfile()->create(['approval_status' => $status, 'specialization' => 'Pottery']);

            $path = $status === 'approved' ? '/instructor/dashboard' : '/instructor/'.$status;
            $this->postJson('/login', ['email' => $user->email, 'password' => 'password', 'role' => 'instructor'])
                ->assertOk()->assertJsonPath('user.approval_status', $status)
                ->assertJsonPath('redirect_to', $path);
            $this->post('/logout')->assertNoContent();
        }

        // An active instructor has the dashboard, also without an approved application
        $active = User::factory()->create(['role' => 'instructor', 'status' => 'active']);
        $active->instructorProfile()->create(['approval_status' => 'pending', 'specialization' => 'Pottery']);
        $this->postJson('/login', ['email' => $active->email, 'password' => 'password', 'role' => 'instructor'])
            ->assertOk()->assertJsonPath('user.status', 'active')->assertJsonPath('redirect_to', '/instructor/dashboard');
    }

    public function test_admin_login(): void
    {
        $user = User::factory()->create(['role' => 'admin']);

        $this->postJson('/login', ['email' => $user->email, 'password' => 'password', 'role' => 'admin'])
            ->assertOk()->assertJsonPath('redirect_to', '/admin/dashboard')
            ->assertJsonMissingPath('user.password');
    }
}
