<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureInstructorIsApproved
{
    /**
     * Allow the request only if the instructor's account is active.
     * Use it on routes that create, edit or publish courses.
     */
    public function handle(Request $request, Closure $next): Response
    {
        // The account status decides: an active instructor has the dashboard.
        // A new instructor is 'pending' until an admin approves or activates them.
        if ($request->user()->status !== 'active') {
            return response()->json(['message' => 'Your instructor account is not approved yet.'], 403);
        }

        return $next($request);
    }
}
