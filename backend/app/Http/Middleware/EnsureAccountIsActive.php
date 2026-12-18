<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountIsActive
{
    /**
     * Block suspended users, even if they were already logged in
     * before the admin suspended them.
     */
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()->status === 'suspended') {
            Auth::guard('web')->logout();

            if ($request->hasSession()) {
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            return response()->json([
                'message' => 'Your account is suspended.',
                'suspended' => true,
            ], 403);
        }

        return $next($request);
    }
}
