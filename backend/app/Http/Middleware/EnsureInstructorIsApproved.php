<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureInstructorIsApproved
{
    /**
     * Allow the request only if the instructor was approved by an admin.
     * Use it on routes that create, edit or publish courses.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $profile = $request->user()->instructorProfile;

        if (! $profile || $profile->approval_status !== 'approved') {
            return response()->json(['message' => 'Your instructor account is not approved yet.'], 403);
        }

        return $next($request);
    }
}
