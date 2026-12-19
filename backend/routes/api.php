<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\InstructorApplicationController;
use App\Http\Controllers\AdminInstructorApplicationController;
use App\Http\Controllers\CourseCatalogController;
use App\Http\Controllers\GalleryController;
use App\Http\Controllers\Admin;
use App\Http\Controllers\Instructor;
use App\Http\Controllers\Student\CertificateController;
use App\Http\Controllers\Student\CoachController;
use App\Http\Controllers\Student\EnrollmentController;
use App\Http\Controllers\Student\LearningController;
use App\Http\Controllers\Student\PaymentController;
use App\Http\Controllers\Student\ProjectController;
use App\Http\Controllers\Student\QuizController;
use App\Http\Controllers\Student\ReviewController;

// Public routes: anyone can browse the courses and the gallery, even without an account.
Route::get('/categories', [CourseCatalogController::class, 'categories']);
Route::get('/courses', [CourseCatalogController::class, 'index']);
Route::get('/courses/{course}', [CourseCatalogController::class, 'show']);
Route::get('/gallery', [GalleryController::class, 'index']);
Route::get('/gallery/{submission}/photo', [GalleryController::class, 'photo']);

// Every route in this group needs a logged in user whose account is not suspended.
Route::middleware(['auth:sanctum', 'active'])->group(function () {

    Route::get('/user', function (Request $request) {
        return [
            'user' => $request->user()->authPayload(),
            'redirect_to' => $request->user()->redirectPath(),
        ];
    });

    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('/instructor-applications', [AdminInstructorApplicationController::class, 'index']);
        Route::get('/instructor-applications/{profile}', [AdminInstructorApplicationController::class, 'show']);
        Route::post('/instructor-applications/{profile}/approve', [AdminInstructorApplicationController::class, 'approve']);
        Route::post('/instructor-applications/{profile}/reject', [AdminInstructorApplicationController::class, 'reject']);

        // Dashboard and reports
        Route::get('/dashboard', [Admin\DashboardController::class, 'index']);
        Route::get('/reports', [Admin\ReportController::class, 'index']);

        // Users
        Route::get('/users', [Admin\UserController::class, 'index']);
        Route::get('/users/{user}', [Admin\UserController::class, 'show']);
        Route::post('/users/{user}/suspend', [Admin\UserController::class, 'suspend']);
        Route::post('/users/{user}/reactivate', [Admin\UserController::class, 'reactivate']);

        // Categories
        Route::get('/categories', [Admin\CategoryController::class, 'index']);
        Route::post('/categories', [Admin\CategoryController::class, 'store']);
        Route::put('/categories/{category}', [Admin\CategoryController::class, 'update']);
        Route::delete('/categories/{category}', [Admin\CategoryController::class, 'destroy']);

        // Course moderation
        Route::get('/courses', [Admin\CourseController::class, 'index']);
        Route::get('/courses/{course}', [Admin\CourseController::class, 'show']);
        Route::post('/courses/{course}/archive', [Admin\CourseController::class, 'archive']);
        Route::post('/courses/{course}/restore', [Admin\CourseController::class, 'restore']);

        // Payments
        Route::get('/payments', [Admin\PaymentController::class, 'index']);
        Route::get('/payments/{payment}', [Admin\PaymentController::class, 'show']);

        // Reviews and gallery moderation
        Route::get('/reviews', [Admin\ModerationController::class, 'reviews']);
        Route::delete('/reviews/{review}', [Admin\ModerationController::class, 'deleteReview']);
        Route::get('/gallery', [Admin\ModerationController::class, 'gallery']);
        Route::delete('/gallery/{submission}', [Admin\ModerationController::class, 'hideFromGallery']);
    });

    Route::middleware('role:instructor')->prefix('instructor')->group(function () {
        Route::get('/application', [InstructorApplicationController::class, 'show']);
        Route::post('/application', [InstructorApplicationController::class, 'store']);

        Route::middleware('approved.instructor')->group(function () {
            // The controllers here are written as Instructor\SomethingController because
            // some of them have the same name as the student controllers.

            // Dashboard and profile
            Route::get('/dashboard', [Instructor\DashboardController::class, 'index']);
            Route::get('/profile', [Instructor\ProfileController::class, 'show']);
            Route::put('/profile', [Instructor\ProfileController::class, 'update']);

            // Upload a thumbnail, lesson video, image or resource and get its URL back
            Route::post('/uploads', [Instructor\UploadController::class, 'store']);

            // Courses
            Route::get('/courses', [Instructor\CourseController::class, 'index']);
            Route::post('/courses', [Instructor\CourseController::class, 'store']);
            Route::get('/courses/{course}', [Instructor\CourseController::class, 'show']);
            Route::put('/courses/{course}', [Instructor\CourseController::class, 'update']);
            Route::delete('/courses/{course}', [Instructor\CourseController::class, 'destroy']);
            Route::post('/courses/{course}/publish', [Instructor\CourseController::class, 'publish']);
            Route::post('/courses/{course}/unpublish', [Instructor\CourseController::class, 'unpublish']);
            Route::get('/courses/{course}/stats', [Instructor\DashboardController::class, 'course']);

            // Materials
            Route::post('/courses/{course}/materials', [Instructor\MaterialController::class, 'store']);
            Route::put('/materials/{material}', [Instructor\MaterialController::class, 'update']);
            Route::delete('/materials/{material}', [Instructor\MaterialController::class, 'destroy']);

            // Sections and lessons
            Route::post('/courses/{course}/sections', [Instructor\SectionController::class, 'store']);
            Route::put('/sections/{section}', [Instructor\SectionController::class, 'update']);
            Route::delete('/sections/{section}', [Instructor\SectionController::class, 'destroy']);
            Route::post('/sections/{section}/lessons', [Instructor\LessonController::class, 'store']);
            Route::put('/sections/{section}/lessons/order', [Instructor\LessonController::class, 'reorder']);
            Route::put('/lessons/{lesson}', [Instructor\LessonController::class, 'update']);
            Route::delete('/lessons/{lesson}', [Instructor\LessonController::class, 'destroy']);

            // Quizzes and questions
            Route::post('/courses/{course}/quizzes', [Instructor\QuizController::class, 'store']);
            // The AI writes a draft quiz about the topics the instructor gives
            Route::post('/courses/{course}/quizzes/generate', [Instructor\QuizGeneratorController::class, 'store']);
            Route::get('/quizzes', [Instructor\QuizController::class, 'index']);
            Route::get('/quizzes/{quiz}', [Instructor\QuizController::class, 'show']);
            Route::put('/quizzes/{quiz}', [Instructor\QuizController::class, 'update']);
            Route::delete('/quizzes/{quiz}', [Instructor\QuizController::class, 'destroy']);
            Route::post('/quizzes/{quiz}/questions', [Instructor\QuestionController::class, 'store']);
            Route::put('/questions/{question}', [Instructor\QuestionController::class, 'update']);
            Route::delete('/questions/{question}', [Instructor\QuestionController::class, 'destroy']);

            // Projects
            Route::get('/projects', [Instructor\ProjectController::class, 'index']);
            Route::get('/projects/{project}', [Instructor\ProjectController::class, 'show']);
            Route::post('/courses/{course}/projects', [Instructor\ProjectController::class, 'store']);
            Route::put('/projects/{project}', [Instructor\ProjectController::class, 'update']);
            Route::delete('/projects/{project}', [Instructor\ProjectController::class, 'destroy']);

            // Students of a course
            Route::get('/students', [Instructor\StudentController::class, 'all']);
            Route::get('/courses/{course}/students', [Instructor\StudentController::class, 'index']);
            Route::get('/courses/{course}/students/{student}', [Instructor\StudentController::class, 'show']);

            // Review project submissions
            Route::get('/gradebook', [Instructor\GradebookController::class, 'index']);
            Route::get('/submissions', [Instructor\SubmissionController::class, 'index']);
            Route::get('/submissions/{submission}', [Instructor\SubmissionController::class, 'show']);
            Route::post('/submissions/{submission}/review', [Instructor\SubmissionController::class, 'review']);

            // Grade written quiz answers
            Route::get('/quiz-attempts', [Instructor\QuizGradingController::class, 'index']);
            Route::get('/quiz-attempts/{attempt}', [Instructor\QuizGradingController::class, 'show']);
            Route::post('/quiz-attempts/{attempt}/grade', [Instructor\QuizGradingController::class, 'grade']);
        });
    });

    Route::get('/instructor-documents/{document}', [InstructorApplicationController::class, 'download']);

    // A project photo: for the student who uploaded it, the course instructor and admins.
    Route::get('/submissions/{submission}/photo', [ProjectController::class, 'photo']);

    Route::middleware('role:student')->prefix('student')->group(function () {
        // My courses (dashboard) and enrolling
        Route::get('/courses', [EnrollmentController::class, 'index']);
        Route::post('/courses/{course}/enroll', [EnrollmentController::class, 'store']);

        // Paid courses: a Stripe payment page for the cart, then its confirmation
        Route::post('/checkout', [PaymentController::class, 'checkout']);
        Route::post('/checkout/confirm', [PaymentController::class, 'confirm']);

        // Course player: lessons and progress
        Route::get('/courses/{course}/learn', [LearningController::class, 'show']);
        Route::get('/lessons/{lesson}', [LearningController::class, 'lesson']);
        Route::put('/lessons/{lesson}/progress', [LearningController::class, 'saveProgress']);
        Route::post('/lessons/{lesson}/complete', [LearningController::class, 'complete']);

        // Craft Coach: the AI helper of a lesson
        Route::post('/courses/{course}/chat', [CoachController::class, 'chat']);

        // Quizzes
        Route::get('/courses/{course}/quizzes', [QuizController::class, 'index']);
        Route::post('/quizzes/{quiz}/attempts', [QuizController::class, 'start']);
        Route::post('/quiz-attempts/{attempt}/submit', [QuizController::class, 'submit']);
        Route::get('/quiz-attempts/{attempt}', [QuizController::class, 'show']);

        // Projects, submitted stage by stage
        Route::get('/courses/{course}/projects', [ProjectController::class, 'index']);
        Route::get('/projects/{project}', [ProjectController::class, 'show']);
        Route::post('/projects/{project}/stages/{stage}', [ProjectController::class, 'submitStage'])->whereNumber('stage');

        // After completing a course: certificate, review, gallery sharing
        Route::get('/certificates', [CertificateController::class, 'index']);
        Route::get('/certificates/{certificate}', [CertificateController::class, 'show']);
        Route::post('/courses/{course}/review', [ReviewController::class, 'store']);
        Route::post('/projects/{project}/share', [GalleryController::class, 'share']);
        Route::delete('/projects/{project}/share', [GalleryController::class, 'unshare']);
    });
});
