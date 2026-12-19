<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * Manage users: search, view, suspend and reactivate accounts.
 */
class UserController extends Controller
{
    /**
     * GET /api/admin/users
     * Optional filters: ?search=sara  ?role=student  ?status=pending
     */
    public function index(Request $request)
    {
        $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', 'in:admin,instructor,student'],
            'status' => ['nullable', 'in:active,pending,suspended'],
        ]);

        $users = User::query()->select('id', 'name', 'email', 'role', 'status', 'created_at');

        if ($request->filled('search')) {
            $search = '%'.$request->input('search').'%';

            // The two "like" checks are grouped so they do not mix with the other filters.
            $users->where(function ($query) use ($search) {
                $query->where('name', 'like', $search)->orWhere('email', 'like', $search);
            });
        }

        if ($request->filled('role')) {
            $users->where('role', $request->input('role'));
        }

        if ($request->filled('status')) {
            $users->where('status', $request->input('status'));
        }

        return $users->latest()->paginate(8);
    }

    /**
     * GET /api/admin/users/{user}
     */
    public function show(User $user)
    {
        $user->load('instructorProfile');

        return [
            'user' => $user,
            'enrollments_count' => $user->enrollments()->count(),
            'completed_courses_count' => $user->enrollments()->where('status', 'completed')->count(),
            'courses_count' => $user->courses()->count(), // courses they teach
            'total_paid' => (float) $user->payments()->where('status', 'completed')->sum('amount'),
        ];
    }

    /**
     * POST /api/admin/users/{user}/suspend
     * A suspended user is logged out and cannot use the platform.
     */
    public function suspend(Request $request, User $user)
    {
        // Protect every admin account, including when a different admin requests the suspension.
        if ($user->role === 'admin') {
            return response()->json(['message' => 'Admin accounts cannot be suspended.'], 422);
        }

        $user->update(['status' => 'suspended']);

        return ['message' => 'Account suspended.', 'user' => $user];
    }

    /**
     * POST /api/admin/users/{user}/reactivate
     * Makes the account active: a suspended user can sign in again, and a
     * pending instructor gets the dashboard without the application review.
     */
    public function reactivate(User $user)
    {
        $user->update(['status' => 'active']);

        return ['message' => 'Account reactivated.', 'user' => $user];
    }
}
