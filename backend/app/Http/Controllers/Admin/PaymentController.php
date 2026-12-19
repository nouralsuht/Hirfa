<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use Illuminate\Http\Request;

/**
 * Monitor payments and find the ones that look wrong.
 */
class PaymentController extends Controller
{
    /**
     * GET /api/admin/payments
     * Optional filters: ?status=failed  ?search=TXN-ABC  ?missing_enrollment=1
     *
     * missing_enrollment=1 shows completed payments where the student
     * did not get an enrollment: they paid but have no access.
     */
    public function index(Request $request)
    {
        $request->validate([
            'status' => ['nullable', 'in:pending,completed,failed,refunded'],
            'search' => ['nullable', 'string', 'max:100'],
            'missing_enrollment' => ['nullable', 'boolean'],
        ]);

        $payments = Payment::query()->with(['student:id,name,email', 'course:id,title']);

        if ($request->filled('status')) {
            $payments->where('status', $request->input('status'));
        }

        if ($request->filled('search')) {
            $payments->where('transaction_id', 'like', '%'.$request->input('search').'%');
        }

        if ($request->boolean('missing_enrollment')) {
            $this->onlyMissingEnrollment($payments);
        }

        // Summary totals are platform-wide and do not inherit the payment list's filters.
        $missing = Payment::query();
        $this->onlyMissingEnrollment($missing);

        return [
            'summary' => [
                'revenue' => (float) Payment::where('status', 'completed')->sum('amount'),
                'pending' => Payment::where('status', 'pending')->count(),
                'failed' => Payment::where('status', 'failed')->count(),
                'missing_enrollment' => $missing->count(),
            ],
            'payments' => $payments->latest()->paginate(20),
        ];
    }

    /**
     * GET /api/admin/payments/{payment}
     * One payment with the matching enrollment (null when there is none).
     */
    public function show(Payment $payment)
    {
        $payment->load(['student:id,name,email', 'course:id,title,price']);

        $enrollment = $payment->student->enrollments()->where('course_id', $payment->course_id)->first();

        return [
            'payment' => $payment,
            'enrollment' => $enrollment,
            // The amount paid should be the same as the course price.
            'amount_matches_price' => (float) $payment->amount === (float) $payment->course->price,
        ];
    }

    /**
     * Limits a payments query to completed payments that have no enrollment
     * for the same student and course.
     */
    private function onlyMissingEnrollment($payments): void
    {
        $payments->where('status', 'completed')->whereNotExists(function ($query) {
            $query->from('enrollments')
                ->whereColumn('enrollments.student_id', 'payments.student_id')
                ->whereColumn('enrollments.course_id', 'payments.course_id');
        });
    }
}
