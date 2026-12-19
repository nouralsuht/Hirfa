<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * The account status gets a third value:
     *   active    - can use the platform; an active instructor has the dashboard
     *   pending   - an instructor who waits for an admin
     *   suspended - blocked by an admin
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('status', ['active', 'pending', 'suspended'])->default('active')->change();
        });

        // An instructor whose application was rejected does not keep the dashboard.
        DB::table('users')
            ->where('role', 'instructor')
            ->where('status', 'active')
            ->whereIn('id', DB::table('instructor_profiles')->where('approval_status', 'rejected')->select('user_id'))
            ->update(['status' => 'pending']);
    }

    public function down(): void
    {
        DB::table('users')->where('status', 'pending')->update(['status' => 'active']);

        Schema::table('users', function (Blueprint $table) {
            $table->enum('status', ['active', 'suspended'])->default('active')->change();
        });
    }
};
