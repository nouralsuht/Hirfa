<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Certificate;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\InstructorProfile;
use App\Models\Payment;
use App\Models\User;

/**
 * Monitor the platform: users, applications, courses, enrollments and revenue.
 */
class DashboardController extends Controller
{
    /**
     * GET /api/admin/dashboard
     */
    public function index()
    {
        return [
            'users' => [
                'total' => User::count(),
                'students' => User::where('role', 'student')->count(),
                'instructors' => User::where('role', 'instructor')->count(),
                'suspended' => User::where('status', 'suspended')->count(),
            ],
            'instructor_applications' => [
                // "pending" only counts applications that were really submitted.
                'pending' => InstructorProfile::where('approval_status', 'pending')->whereNotNull('submitted_at')->count(),
                'approved' => InstructorProfile::where('approval_status', 'approved')->count(),
                'rejected' => InstructorProfile::where('approval_status', 'rejected')->count(),
            ],
            'courses' => [
                'total' => Course::count(),
                'published' => Course::where('status', 'published')->count(),
                'draft' => Course::where('status', 'draft')->count(),
                'archived' => Course::where('status', 'archived')->count(),
            ],
            'enrollments' => [
                'total' => Enrollment::where('status', '!=', 'cancelled')->count(),
                'completed' => Enrollment::where('status', 'completed')->count(),
                'certificates' => Certificate::count(),
            ],
            // Revenue excludes pending, failed and refunded payments.
            'revenue' => (float) Payment::where('status', 'completed')->sum('amount'),

            // The crafts and courses with the most students.
            'popular_categories' => Category::select('id', 'name')
                ->withCount('enrollments')
                ->orderByDesc('enrollments_count')
                ->take(5)
                ->get(),
            'popular_courses' => Course::select('id', 'title', 'instructor_id')
                ->with('instructor:id,name')
                ->withCount('enrollments')
                ->orderByDesc('enrollments_count')
                ->take(5)
                ->get(),

            // Recent activity.
            'recent_users' => User::select('id', 'name', 'role', 'created_at')->latest()->take(5)->get(),
            'recent_enrollments' => Enrollment::with(['student:id,name', 'course:id,title'])
                ->latest('enrolled_at')
                ->take(5)
                ->get(),
        ];
    }
}
