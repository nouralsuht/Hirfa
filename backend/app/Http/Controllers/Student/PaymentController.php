<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Step 3 of the student flow for paid courses: checkout and payment.
 *
 * IMPORTANT: there is no real payment gateway connected yet.
 * confirm() accepts every payment, which is fine for development and demos
 * but must be replaced with a real check before the site takes real money.
 */
class PaymentController extends Controller
{
    /**
     * POST /api/student/courses/{course}/checkout
     * Creates a pending payment for a paid course.
     */
    public function checkout(Request $request, Course $course)
    {
        abort_if($course->status !== 'published', 404);

        $data = $request->validate([
            'payment_method' => ['required', 'in:credit_card,debit_card,paypal,bank_transfer'],
        ]);

        $student = $request->user();

        if ($student->enrollmentFor($course) !== null) {
            return response()->json(['message' => 'You are already enrolled in this course.'], 422);
        }

        if ($course->price <= 0) {
            return response()->json(['message' => 'This course is free. You can enroll directly.'], 422);
        }

        $payment = Payment::create([
            'student_id' => $student->id,
            'course_id' => $course->id,
            'transaction_id' => 'TXN-'.strtoupper(Str::random(12)),
            'amount' => $course->price,
            'currency' => 'JOD',
            'payment_method' => $data['payment_method'],
            'status' => 'pending',
        ]);

        return response()->json(['payment' => $payment], 201);
    }

    /**
     * POST /api/student/payments/{payment}/confirm
     * Verifies the payment and gives the student access to the course.
     */
    public function confirm(Request $request, Payment $payment)
    {
        $student = $request->user();

        abort_if($payment->student_id !== $student->id, 403);

        if ($payment->status !== 'pending') {
            return response()->json(['message' => 'This payment was already processed.'], 422);
        }

        // TODO: ask the real payment gateway if this transaction was paid.
        // For now every payment is accepted.
        $payment->update(['status' => 'completed', 'paid_at' => now()]);

        $enrollment = $student->enrollments()->updateOrCreate(
            ['course_id' => $payment->course_id],
            ['status' => 'active', 'enrolled_at' => now()],
        );

        return [
            'message' => 'Payment confirmed. You are enrolled.',
            'payment' => $payment,
            'enrollment' => $enrollment,
        ];
    }
}
