<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\InstructorApplicationController;
use App\Http\Controllers\AdminInstructorApplicationController;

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
    });

    Route::middleware('role:instructor')->prefix('instructor')->group(function () {
        Route::get('/application', [InstructorApplicationController::class, 'show']);
        Route::post('/application', [InstructorApplicationController::class, 'store']);

        Route::middleware('approved.instructor')->group(function () {
            // create, edit and publish course routes go here
        });
    });

    Route::get('/instructor-documents/{document}', [InstructorApplicationController::class, 'download']);

    Route::middleware('role:student')->prefix('student')->group(function () {
        // student routes go here
    });
});
