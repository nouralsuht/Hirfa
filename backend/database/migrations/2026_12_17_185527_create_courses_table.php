<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('courses', function (Blueprint $table) {
                   $table->id();

        $table->foreignId('instructor_id')
            ->constrained('users')
            ->cascadeOnDelete();

        $table->foreignId('category_id')
            ->constrained('categories')
            ->restrictOnDelete();

        $table->string('title');
        $table->string('slug')->unique();
        $table->text('description');

        $table->string('thumbnail')->nullable();
        $table->string('preview_video')->nullable();

        $table->decimal('price', 10, 2)->default(0);

        $table->enum('level', [
            'beginner',
            'intermediate',
            'advanced'
        ]);

        $table->text('learning_outcomes')->nullable();

        $table->enum('status', [
            'draft',
            'published',
            'archived'
        ])->default('draft');

        $table->timestamp('published_at')->nullable();

        $table->timestamps();
    });
        
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('courses');
    }
};
