<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;

class RegisteredUserController extends Controller
{
    /**
     * Handle an incoming registration request.
     *
     * @throws ValidationException
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:'.User::class],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'role' => ['required', 'in:student,instructor'],
            'accept_terms' => ['required', 'accepted'],
        ]);

        // A transaction makes sure we never save an instructor without a profile.
        $user = DB::transaction(function () use ($request) {
            $user = User::create([
                'name' => $request->name,
                'email' => $request->email,
                'password' => Hash::make($request->string('password')),
                'role' => $request->role,
                // A student can start right away; an instructor waits for an admin.
                'status' => $request->role === 'instructor' ? 'pending' : 'active',
                'terms_accepted_at' => now(),
            ]);

            if ($user->role === 'instructor') {
                $user->instructorProfile()->create([
                    'specialization' => '',
                    'approval_status' => 'pending',
                ]);
            }

            return $user;
        });

        event(new Registered($user));

        Auth::login($user);
        $request->session()->regenerate();

        return response()->json([
            'user' => $user->authPayload(),
            'redirect_to' => $user->redirectPath(),
        ], 201);
    }
}
