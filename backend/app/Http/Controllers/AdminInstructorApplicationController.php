<?php

namespace App\Http\Controllers;

use App\Models\InstructorProfile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminInstructorApplicationController extends Controller
{
    public function index(Request $request)
    {
        $status = $request->validate(['status' => ['nullable', 'in:pending,approved,rejected']])['status'] ?? null;
        return InstructorProfile::with('user:id,name,email,phone')->whereNotNull('submitted_at')
            ->when($status, fn ($query) => $query->where('approval_status', $status))
            ->latest('submitted_at')->paginate(8);
    }

    public function show(InstructorProfile $profile)
    {
        abort_unless($profile->submitted_at, 404);
        return $profile->load(['user:id,name,email,phone', 'documents']);
    }

    public function approve(Request $request, InstructorProfile $profile)
    {
        DB::transaction(function () use ($request, $profile) {
            $locked = $profile->newQuery()->whereKey($profile->id)->lockForUpdate()->firstOrFail();
            abort_unless($locked->submitted_at && $locked->approval_status === 'pending', 409);
            $locked->update(['approval_status' => 'approved', 'rejection_reason' => null, 'approved_by' => $request->user()->id, 'approved_at' => now()]);
            // The approval opens the dashboard: a pending account becomes active.
            // A suspended account stays suspended.
            $locked->user()->where('status', 'pending')->update(['status' => 'active']);
        });
        return response()->json(['message' => 'Application approved.']);
    }

    public function reject(Request $request, InstructorProfile $profile)
    {
        $data = $request->validate(['rejection_reason' => ['required', 'string', 'min:10', 'max:2000']]);
        DB::transaction(function () use ($request, $profile, $data) {
            $locked = $profile->newQuery()->whereKey($profile->id)->lockForUpdate()->firstOrFail();
            abort_unless($locked->submitted_at && $locked->approval_status === 'pending', 409);
            $locked->update(['approval_status' => 'rejected', 'rejection_reason' => $data['rejection_reason'], 'approved_by' => $request->user()->id, 'approved_at' => now()]);
            // A rejected instructor has no dashboard, also when the account was active before.
            $locked->user()->where('status', 'active')->update(['status' => 'pending']);
        });
        return response()->json(['message' => 'Application rejected.']);
    }
}
