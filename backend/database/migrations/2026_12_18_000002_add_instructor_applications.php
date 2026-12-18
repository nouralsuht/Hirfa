<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('instructor_profiles', function (Blueprint $table) {
            $table->string('city')->nullable();
            $table->text('teaching_experience')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('instructor_terms_accepted_at')->nullable();
            $table->timestamp('accuracy_confirmed_at')->nullable();
        });

        Schema::create('instructor_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('instructor_profile_id')->constrained()->cascadeOnDelete();
            $table->string('kind');
            $table->string('path');
            $table->string('original_name');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('instructor_documents');
        Schema::table('instructor_profiles', function (Blueprint $table) {
            $table->dropColumn(['city', 'teaching_experience', 'submitted_at', 'instructor_terms_accepted_at', 'accuracy_confirmed_at']);
        });
    }
};
