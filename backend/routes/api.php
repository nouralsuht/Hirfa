<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Every route in this group needs a logged in user whose account is not suspended.
Route::middleware(['auth:sanctum', 'active'])->group(function () {

    Route::get('/user', function (Request $request) {
        return [
            'user' => $request->user()->authPayload(),
            'redirect_to' => $request->user()->redirectPath(),
        ];
    });

    Route::middleware('role:admin')->prefix('admin')->group(function () {
        // admin routes go here
    });

    Route::middleware('role:instructor')->prefix('instructor')->group(function () {
        // routes for every instructor go here (for example: see approval status)

        Route::middleware('approved.instructor')->group(function () {
            // create, edit and publish course routes go here
        });
    });

    Route::middleware('role:student')->prefix('student')->group(function () {
        // student routes go here
    });
});
