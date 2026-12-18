<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use RuntimeException;
use Tests\TestCase;

class AdminSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeder_is_repeatable_and_preserves_existing_admin_password(): void
    {
        putenv('ADMIN_NAME=Site Admin');
        putenv('ADMIN_EMAIL=admin@example.com');
        putenv('ADMIN_PASSWORD=initial-password');

        try {
            $this->seed(AdminSeeder::class);
            $this->seed(AdminSeeder::class);

            $this->assertDatabaseCount('users', 1);
            $admin = User::firstOrFail();
            $this->assertSame('admin', $admin->role);
            $this->assertSame('active', $admin->status);
            $this->assertTrue(Hash::check('initial-password', $admin->password));
        } finally {
            putenv('ADMIN_NAME');
            putenv('ADMIN_EMAIL');
            putenv('ADMIN_PASSWORD');
        }
    }

    public function test_seeder_refuses_to_promote_an_existing_student(): void
    {
        User::factory()->create(['email' => 'admin@example.com']);
        putenv('ADMIN_NAME=Site Admin');
        putenv('ADMIN_EMAIL=admin@example.com');
        putenv('ADMIN_PASSWORD=initial-password');

        try {
            $this->expectException(RuntimeException::class);
            $this->seed(AdminSeeder::class);
        } finally {
            putenv('ADMIN_NAME');
            putenv('ADMIN_EMAIL');
            putenv('ADMIN_PASSWORD');
        }
    }
}
