<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Payment;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Step 3 of the student flow for paid courses: paying with Stripe Checkout.
 *
 * 1. checkout() makes a Stripe payment page for the courses of the cart and
 *    gives its address back. The student pays there, on Stripe's own page,
 *    so card numbers never reach this site.
 * 2. Stripe sends the student back to the site, which calls confirm().
 *    confirm() asks Stripe if the page was really paid, and only then
 *    enrolls the student.
 *
 * The Stripe key is in .env (STRIPE_SECRET_KEY) and never leaves the server.
 */
class PaymentController extends Controller
{
    private const STRIPE = 'https://api.stripe.com/v1/checkout/sessions';

    /**
     * POST /api/student/checkout
     * Body example: { "course_ids": [4, 9] }
     * Answers { url }: the Stripe page to send the student to.
     */
    public function checkout(Request $request)
    {
        $data = $request->validate([
            'course_ids' => ['required', 'array', 'min:1', 'max:20'],
            'course_ids.*' => ['integer', 'distinct'],
        ]);

        if (! config('services.stripe.secret')) {
            return response()->json(['message' => 'Online payment is not set up on the server yet.'], 503);
        }

        $student = $request->user();
        // Use current catalog prices for checkout because the browser may have cached an older price.
        $courses = Course::whereIn('id', $data['course_ids'])->where('status', 'published')->get();

        if ($courses->count() !== count($data['course_ids'])) {
            return response()->json(['message' => 'A course in your cart is no longer available. Remove it and try again.'], 422);
        }

        foreach ($courses as $course) {
            if ($student->enrollmentFor($course) !== null) {
                return response()->json(['message' => 'You are already enrolled in "'.$course->title.'". Remove it from the cart.'], 422);
            }

            if ($course->price <= 0) {
                return response()->json(['message' => '"'.$course->title.'" is free. You can enroll directly.'], 422);
            }
        }

        // What Stripe shows and charges. The prices come from the database,
        // never from the browser.
        $form = [
            'mode' => 'payment',
            'client_reference_id' => $student->id,
            'success_url' => config('services.stripe.frontend_url').'/checkout/success?session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => config('services.stripe.frontend_url').'/cart',
        ];

        foreach ($courses->values() as $index => $course) {
            $form["line_items[$index][quantity]"] = 1;
            $form["line_items[$index][price_data][currency]"] = config('services.stripe.currency');
            $form["line_items[$index][price_data][unit_amount]"] = $this->stripeAmount($course->price);
            $form["line_items[$index][price_data][product_data][name]"] = Str::limit($course->title, 200);
        }

        try {
            $response = Http::withToken(config('services.stripe.secret'))->asForm()->timeout(20)->post(self::STRIPE, $form);
        } catch (ConnectionException $exception) {
            $response = null;
        }

        if ($response === null || $response->failed() || ! $response->json('url')) {
            // The reason goes to the log, not to the student.
            Log::warning('Stripe: could not start the checkout', ['status' => $response?->status(), 'error' => $response?->json('error.message')]);

            return response()->json(['message' => 'The payment page could not be opened. Please try again in a moment.'], 502);
        }

        DB::transaction(function () use ($student, $courses, $response) {
            // A checkout the student started before and left is closed.
            Payment::where('student_id', $student->id)
                ->whereIn('course_id', $courses->pluck('id'))
                ->where('status', 'pending')
                ->update(['status' => 'failed']);

            foreach ($courses as $course) {
                Payment::create([
                    'student_id' => $student->id,
                    'course_id' => $course->id,
                    'transaction_id' => 'TXN-'.strtoupper(Str::random(12)),
                    'checkout_session_id' => $response->json('id'),
                    'amount' => $course->price,
                    'currency' => 'JOD',
                    'payment_method' => 'credit_card',
                    'status' => 'pending',
                ]);
            }
        });

        return response()->json(['url' => $response->json('url')], 201);
    }

    /**
     * POST /api/student/checkout/confirm
     * Body example: { "session_id": "cs_test_..." }
     * Asks Stripe if the session was paid, then enrolls the student in its courses.
     * Safe to call many times: a paid session gives the same answer again.
     */
    public function confirm(Request $request)
    {
        $data = $request->validate([
            'session_id' => ['required', 'string', 'max:255'],
        ]);

        $student = $request->user();

        // Only the student who started the checkout can confirm it.
        $payments = Payment::where('checkout_session_id', $data['session_id'])
            ->where('student_id', $student->id)
            ->with('course:id,title')
            ->get();

        abort_if($payments->isEmpty(), 404, 'This payment was not found.');

        if ($payments->contains('status', 'pending')) {
            try {
                $response = Http::withToken(config('services.stripe.secret'))->timeout(20)->get(self::STRIPE.'/'.$data['session_id']);
            } catch (ConnectionException $exception) {
                $response = null;
            }

            if ($response === null || $response->failed()) {
                Log::warning('Stripe: could not read the checkout', ['status' => $response?->status(), 'error' => $response?->json('error.message')]);

                return response()->json(['message' => 'The payment could not be checked. Please try again in a moment.'], 502);
            }

            if ($response->json('payment_status') !== 'paid') {
                return response()->json(['message' => 'This payment was not completed, so nothing was charged.'], 422);
            }

            DB::transaction(function () use ($student, $payments) {
                foreach ($payments->where('status', 'pending') as $payment) {
                    $payment->update(['status' => 'completed', 'paid_at' => now()]);

                    $student->enrollments()->updateOrCreate(
                        ['course_id' => $payment->course_id],
                        ['status' => 'active', 'enrolled_at' => now()],
                    );
                }
            });
        }

        $paid = $payments->where('status', 'completed');

        if ($paid->isEmpty()) {
            return response()->json(['message' => 'This payment was not completed, so nothing was charged.'], 422);
        }

        return [
            'message' => 'Payment confirmed. You are enrolled.',
            'courses' => $paid->map(fn ($payment) => $payment->course)->values(),
        ];
    }

    /**
     * The course prices are in Jordanian dinars. Stripe wants the amount in the
     * smallest unit of the currency it charges in (services.stripe.currency).
     *
     * - "jod": a dinar has 1000 fils, and Stripe only takes amounts that end
     *   in 0 for it: 18.50 JOD -> 18500. The Stripe account must support JOD.
     * - any other currency, such as "usd": the price is converted with
     *   services.stripe.jod_rate (the dinar is fixed at 1.41 US dollars) and
     *   sent in cents: 18.50 JOD -> 26.09 USD -> 2609.
     */
    private function stripeAmount($price): int
    {
        if (config('services.stripe.currency') === 'jod') {
            return (int) round($price * 100) * 10;
        }

        return (int) round($price * config('services.stripe.jod_rate') * 100);
    }
}
