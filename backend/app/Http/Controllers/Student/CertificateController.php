<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Certificate;
use Illuminate\Http\Request;

/**
 * Steps 7 and 8 of the student flow: the certificate of a completed course.
 * The certificate itself is created in Enrollment::completeIfFinished().
 */
class CertificateController extends Controller
{
    /**
     * GET /api/student/certificates
     */
    public function index(Request $request)
    {
        $studentId = $request->user()->id;

        return Certificate::query()
            ->whereHas('enrollment', function ($query) use ($studentId) {
                $query->where('student_id', $studentId);
            })
            ->with('enrollment.course:id,title,slug')
            ->latest('issued_at')
            ->get();
    }

    /**
     * GET /api/student/certificates/{certificate}
     * Everything the frontend needs to show the certificate for printing or download.
     */
    public function show(Request $request, Certificate $certificate)
    {
        $enrollment = $certificate->enrollment;

        // Resolving a certificate by ID does not authorize access; ownership comes from its enrollment.
        abort_if($enrollment->student_id !== $request->user()->id, 403);

        return [
            'certificate_code' => $certificate->certificate_code,
            'certificate_url' => $certificate->certificate_url,
            'issued_at' => $certificate->issued_at,
            'student_name' => $request->user()->name,
            'course_title' => $enrollment->course->title,
            'instructor_name' => $enrollment->course->instructor->name,
        ];
    }
}
