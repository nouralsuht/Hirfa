<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\InstructorProfile;
use App\Models\LessonProgress;
use App\Models\Payment;
use App\Models\Project;
use App\Models\Quiz;
use App\Models\QuizAnswer;
use App\Models\QuizAttempt;
use App\Models\Review;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class DemoDataSeeder extends Seeder
{
    private const STUDENT_NAMES = [
        'ليان أحمد', 'عمر خالد', 'سارة محمود', 'يوسف علي',
        'نور إبراهيم', 'مريم حسن', 'أحمد سامر', 'رنا فادي',
    ];

    private const CRAFTS = [
        'crochet' => ['خيط قطني', 'إبرة كروشيه', 'قطعة كروشيه صغيرة', '#e88e9e'],
        'candle-making' => ['شمع صويا', 'فتيل قطني', 'شمعة في وعاء', '#eabf6b'],
        'painting' => ['ألوان أكريليك', 'فرشاة رسم', 'لوحة ألوان بسيطة', '#8ab8d7'],
        'pottery' => ['طين تشكيل', 'أداة نحت', 'وعاء طيني صغير', '#c89a7b'],
        'macrame' => ['حبل مكرمية', 'حلقة خشبية', 'معلّقة حائط صغيرة', '#c8aa82'],
        'soap-making' => ['قاعدة صابون', 'قالب سيليكون', 'قطعة صابون مزخرفة', '#9cc9b5'],
        'resin-art' => ['مادة ريزن', 'قالب سيليكون', 'قطعة ريزن صغيرة', '#a9a3d3'],
        'jewelry-making' => ['خرز ملوّن', 'خيط أساور', 'سوار يدوي', '#d6a1bc'],
        'flower-arranging' => ['زهور تدريبية', 'مزهرية', 'تنسيق زهور بسيط', '#b5c993'],
    ];

    public function run(): void
    {
        if (! app()->environment(['local', 'testing'])) {
            throw new RuntimeException('DemoDataSeeder only runs in local or testing environments.');
        }
        if (! Course::query()->where('status', 'published')->exists()) {
            throw new RuntimeException('Import published courses before running DemoDataSeeder.');
        }

        DB::transaction(function (): void {
            $this->categoryDescriptions();
            $students = $this->students();
            $this->instructorApplications();

            $courses = Course::query()->where('status', 'published')
                ->with(['category:id,slug,name', 'sections.lessons'])->orderBy('id')->get();

            foreach ($courses as $index => $course) {
                $craft = self::CRAFTS[$course->category->slug] ?? ['أدوات يدوية', 'مقص', 'مشروع يدوي صغير', '#b6a0c7'];
                $this->materials($course, $craft);
                $quiz = $this->quiz($course);
                $project = $this->project($course, $craft);
                $this->courseActivity($course, $index, $students, $quiz, $project, $craft);
            }
            $this->existingStudentActivity($courses);
            $this->unprocessedPayments($courses, $students);
        });
    }

    private function categoryDescriptions(): void
    {
        foreach (self::CRAFTS as $slug => $craft) {
            Category::query()->where('slug', $slug)->whereNull('description')->update([
                'description' => 'تعلّم أساسيات '.$craft[2].' من خلال دروس وتطبيقات عملية.',
            ]);
        }
    }

    private function students(): array
    {
        $students = [];
        foreach (self::STUDENT_NAMES as $index => $name) {
            $students[] = User::firstOrCreate(
                ['email' => sprintf('demo.student%02d@example.test', $index + 1)],
                ['name' => $name, 'password' => Str::random(48), 'role' => 'student', 'status' => 'active'],
            );
        }
        User::firstOrCreate(
            ['email' => 'demo.suspended@example.test'],
            ['name' => 'حساب طالب موقوف (تجريبي)', 'password' => Str::random(48), 'role' => 'student', 'status' => 'suspended'],
        );

        return $students;
    }

    private function instructorApplications(): void
    {
        $applications = [
            ['هند منصور', 'crochet', 'عمّان', 'pending', null],
            ['ريم سليم', 'pottery', 'إربد', 'rejected', 'يرجى إضافة نماذج أوضح من الأعمال السابقة.'],
            ['يزن العبد', 'painting', 'الزرقاء', 'approved', null],
        ];
        $adminId = User::query()->where('role', 'admin')->value('id');

        foreach ($applications as $index => [$name, $specialization, $city, $status, $reason]) {
            $user = User::firstOrCreate(
                ['email' => sprintf('demo.applicant%02d@example.test', $index + 1)],
                ['name' => $name.' (تجريبي)', 'password' => Str::random(48), 'role' => 'instructor', 'status' => 'active'],
            );
            $profile = InstructorProfile::firstOrCreate(['user_id' => $user->id], [
                'specialization' => $specialization,
                'city' => $city,
                'experience_years' => 2 + $index,
                'bio' => 'ملف مدرّب تجريبي لعرض دورة مراجعة الطلبات في لوحة الإدارة. يصف خبرة عملية في الحرف اليدوية والتدريب للمبتدئين.',
                'teaching_experience' => 'ورش تدريبية تجريبية للمجموعات الصغيرة.',
                'approval_status' => $status,
                'rejection_reason' => $reason,
                'approved_by' => $status === 'approved' ? $adminId : null,
                'approved_at' => $status === 'approved' ? now()->subDays(3) : null,
                'submitted_at' => now()->subDays(8 - $index),
                'instructor_terms_accepted_at' => now()->subDays(8 - $index),
                'accuracy_confirmed_at' => now()->subDays(8 - $index),
            ]);

            $folder = "demo/instructor-applications/{$profile->id}";
            foreach (['cv' => 'demo-cv.pdf', 'certificate' => 'demo-certificate.pdf'] as $kind => $filename) {
                $path = "{$folder}/{$filename}";
                Storage::disk('local')->put($path, $this->demoPdf());
                $profile->documents()->firstOrCreate(
                    ['kind' => $kind, 'path' => $path],
                    ['original_name' => $filename],
                );
            }
            $imagePath = "{$folder}/demo-work.png";
            Storage::disk('local')->put($imagePath, base64_decode(
                'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO9+x5kAAAAASUVORK5CYII=',
            ));
            $profile->documents()->firstOrCreate(
                ['kind' => 'work_image', 'path' => $imagePath],
                ['original_name' => 'demo-work.png'],
            );
        }
    }

    private function demoPdf(): string
    {
        $stream = 'BT /F1 20 Tf 70 700 Td (DEMO APPLICATION DOCUMENT) Tj ET';
        $objects = [
            '<< /Type /Catalog /Pages 2 0 R >>',
            '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
            '<< /Length '.strlen($stream).' >>'."\nstream\n{$stream}\nendstream",
            '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        ];
        $pdf = "%PDF-1.4\n";
        $offsets = [];
        foreach ($objects as $index => $object) {
            $offsets[] = strlen($pdf);
            $pdf .= ($index + 1)." 0 obj\n{$object}\nendobj\n";
        }
        $start = strlen($pdf);
        $pdf .= "xref\n0 6\n0000000000 65535 f \n";
        foreach ($offsets as $offset) {
            $pdf .= sprintf("%010d 00000 n \n", $offset);
        }

        return $pdf."trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n{$start}\n%%EOF\n";
    }

    private function materials(Course $course, array $craft): void
    {
        foreach ([$craft[0], $craft[1]] as $index => $name) {
            $course->materials()->firstOrCreate(['name' => $name], [
                'description' => 'مادة تدريبية تجريبية تُستخدم في التمارين العملية.',
                'quantity' => $index === 0 ? 'عبوة واحدة' : 'قطعة واحدة',
                'estimated_cost' => $index === 0 ? 5 : 3,
                'is_required' => $index === 0,
            ]);
        }
    }

    private function quiz(Course $course): Quiz
    {
        $quiz = $course->quizzes()->firstOrCreate(['title' => 'مراجعة الأساسيات (تجريبي)'], [
            'description' => 'أسئلة قصيرة للتأكد من فهم خطوات العمل والسلامة.',
            'passing_score' => 60,
            'time_limit' => 15,
            'max_attempts' => 3,
            'is_ai_generated' => false,
            'is_required' => true,
            'status' => 'published',
        ]);
        $questions = [
            ['ما الخطوة الأولى قبل بدء العمل؟', 'تجهيز الأدوات ومراجعة التعليمات', 'بدء العمل قبل قراءة الخطوات'],
            ['ما التصرف الصحيح عند ظهور خطأ في التطبيق؟', 'مراجعة الخطوة وإصلاحها بهدوء', 'متابعة العمل دون تصحيح'],
        ];
        foreach ($questions as $index => [$text, $correct, $wrong]) {
            $question = $quiz->questions()->firstOrCreate(['position' => $index + 1], [
                'question_text' => $text,
                'question_type' => 'multiple_choice',
                'points' => 40,
                'explanation' => $correct,
            ]);
            foreach ([$correct, $wrong] as $optionIndex => $answer) {
                $question->questionOptions()->firstOrCreate(['position' => $optionIndex + 1], [
                    'option_text' => $answer,
                    'is_correct' => $optionIndex === 0,
                ]);
            }
        }
        $quiz->questions()->firstOrCreate(['position' => 3], [
            'question_text' => 'اذكر خطوة واحدة تساعدك على تحسين نتيجة مشروعك.',
            'question_type' => 'short_answer',
            'points' => 20,
            'model_answer' => 'مراجعة التعليمات والتدرّب على الخطوات الأساسية.',
        ]);

        return $quiz->load('questions.questionOptions');
    }

    private function project(Course $course, array $craft): Project
    {
        $project = $course->projects()->firstOrCreate(['title' => 'مشروع: '.$craft[2].' (تجريبي)'], [
            'description' => 'طبّق ما تعلمته في مشروع حرفي صغير.',
            'instructions' => 'المرحلة الأولى: جهّز الأدوات وصوّر البداية. المرحلة الثانية: أكمل القطعة وصوّر النتيجة النهائية.',
            'total_stages' => 2,
            'max_grade' => 100,
            'passing_grade' => 60,
            'is_required' => true,
        ]);

        $path = 'demo/projects/'.($course->category->slug ?? 'crafts').'.svg';
        $label = htmlspecialchars($craft[2], ENT_QUOTES | ENT_XML1, 'UTF-8');
        $color = $craft[3];
        Storage::disk('local')->put($path,
            '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">'
            .'<rect width="640" height="420" fill="#faf6ef"/><circle cx="320" cy="175" r="112" fill="'.$color.'"/>'
            .'<circle cx="320" cy="175" r="64" fill="#faf6ef" opacity=".7"/>'
            .'<text x="320" y="340" text-anchor="middle" font-size="28" font-family="sans-serif" fill="#413b38">'.$label.'</text>'
            .'<text x="320" y="380" text-anchor="middle" font-size="16" font-family="sans-serif" fill="#776e68">DEMO PROJECT</text></svg>');

        return $project;
    }

    private function courseActivity(Course $course, int $courseIndex, array $students, Quiz $quiz, Project $project, array $craft): void
    {
        $lessons = $course->orderedLessons();
        for ($place = 0; $place < 3; $place++) {
            $student = $students[($courseIndex * 2 + $place) % count($students)];
            $complete = $place === 0 && $courseIndex % 3 === 0;
            $enrollment = Enrollment::firstOrCreate(
                ['student_id' => $student->id, 'course_id' => $course->id],
                ['enrolled_at' => now()->subDays(20 - $place), 'status' => 'active'],
            );
            if ($course->price > 0) {
                Payment::firstOrCreate(['transaction_id' => "DEMO-C{$course->id}-S{$student->id}"], [
                    'student_id' => $student->id,
                    'course_id' => $course->id,
                    'amount' => $course->price,
                    'currency' => 'JOD',
                    'payment_method' => $place === 0 ? 'credit_card' : 'paypal',
                    'status' => 'completed',
                    'paid_at' => now()->subDays(20 - $place),
                ]);
            }

            $completedCount = $complete ? $lessons->count() : min($lessons->count(), $place + 2);
            foreach ($lessons->take($completedCount) as $lesson) {
                LessonProgress::firstOrCreate(
                    ['enrollment_id' => $enrollment->id, 'lesson_id' => $lesson->id],
                    ['is_completed' => true, 'last_position' => $lesson->duration ?? 0, 'completed_at' => now()->subDays(5)],
                );
            }
            $this->attempt($quiz, $student, $place, $complete);
            $this->submission($project, $student, $place, $complete, $craft, $course);

            if ($complete) {
                $enrollment->completeIfFinished();
                Review::firstOrCreate(['student_id' => $student->id, 'course_id' => $course->id], [
                    'course_rating' => 4 + ($courseIndex % 2),
                    'instructor_rating' => 5,
                    'comment' => 'تجربة تعليمية تجريبية واضحة، والخطوات العملية ساعدتني على إنجاز المشروع.',
                ]);
            }
        }
    }

    private function existingStudentActivity($courses): void
    {
        $student = User::query()->where('email', 'phase2-student@example.test')->where('role', 'student')->first();
        if (! $student) {
            return;
        }
        foreach ($courses->take(3) as $course) {
            $enrollment = Enrollment::firstOrCreate(
                ['student_id' => $student->id, 'course_id' => $course->id],
                ['enrolled_at' => now()->subDays(9), 'status' => 'active'],
            );
            if ($course->price > 0) {
                Payment::firstOrCreate(['transaction_id' => "DEMO-C{$course->id}-S{$student->id}"], [
                    'student_id' => $student->id,
                    'course_id' => $course->id,
                    'amount' => $course->price,
                    'currency' => 'JOD',
                    'payment_method' => 'credit_card',
                    'status' => 'completed',
                    'paid_at' => now()->subDays(9),
                ]);
            }
            foreach ($course->orderedLessons()->take(3) as $lesson) {
                LessonProgress::firstOrCreate(
                    ['enrollment_id' => $enrollment->id, 'lesson_id' => $lesson->id],
                    ['is_completed' => true, 'last_position' => $lesson->duration ?? 0, 'completed_at' => now()->subDays(2)],
                );
            }
        }
    }

    private function unprocessedPayments($courses, array $students): void
    {
        $course = $courses->first(fn ($item) => $item->price > 0);
        if (! $course) {
            return;
        }
        foreach (['pending', 'failed'] as $index => $status) {
            $student = $students[$index + 3];
            if ($student->enrollmentFor($course)) {
                continue;
            }
            Payment::firstOrCreate(['transaction_id' => "DEMO-{$status}-C{$course->id}-S{$student->id}"], [
                'student_id' => $student->id,
                'course_id' => $course->id,
                'amount' => $course->price,
                'currency' => 'JOD',
                'payment_method' => 'bank_transfer',
                'status' => $status,
            ]);
        }
    }

    private function attempt(Quiz $quiz, User $student, int $place, bool $complete): void
    {
        $attempt = QuizAttempt::firstOrCreate(['quiz_id' => $quiz->id, 'student_id' => $student->id], [
            'started_at' => now()->subDays(6),
            'submitted_at' => now()->subDays(6),
            'status' => $place === 1 ? 'submitted' : 'graded',
            'score' => $place === 1 ? null : ($complete ? 100 : 40),
            'is_passed' => $complete,
        ]);
        foreach ($quiz->questions as $question) {
            $written = $question->question_type === 'short_answer';
            $correct = $complete || $place === 1 || ($place === 2 && $question->position === 1);
            $option = $written ? null : $question->questionOptions->firstWhere('is_correct', $correct);
            QuizAnswer::firstOrCreate(['quiz_attempt_id' => $attempt->id, 'question_id' => $question->id], [
                'selected_option_id' => $option?->id,
                'answer_text' => $written ? 'أراجع الخطوات وأجرّب مرة أخرى.' : null,
                'is_correct' => $place === 1 && $written ? null : $correct,
                'points_earned' => $place === 1 && $written ? 0 : ($correct ? $question->points : 0),
                'feedback' => $written && $complete ? 'إجابة جيدة.' : null,
            ]);
        }
    }

    private function submission(Project $project, User $student, int $place, bool $complete, array $craft, Course $course): void
    {
        $path = 'demo/projects/'.($course->category->slug ?? 'crafts').'.svg';
        $project->submissions()->firstOrCreate(['student_id' => $student->id, 'stage_number' => 1], [
            'description' => 'بدأت بتجهيز المواد وتنفيذ الخطوات الأولى من '.$craft[2].'.',
            'file_url' => $path,
            'grade' => $complete ? 85 : null,
            'feedback' => $complete ? 'بداية ممتازة.' : ($place === 2 ? 'يرجى تعديل التفاصيل وإعادة رفع الصورة.' : null),
            'status' => $complete ? 'graded' : ($place === 1 ? 'submitted' : 'rejected'),
            'submitted_at' => now()->subDays(5),
            'graded_at' => $complete || $place === 2 ? now()->subDays(4) : null,
        ]);
        if ($complete) {
            $project->submissions()->firstOrCreate(['student_id' => $student->id, 'stage_number' => 2], [
                'description' => 'النتيجة النهائية لمشروع '.$craft[2].' (عرض تجريبي).',
                'file_url' => $path,
                'grade' => 92,
                'feedback' => 'النتيجة النهائية مكتملة.',
                'status' => 'graded',
                'is_public' => true,
                'submitted_at' => now()->subDays(3),
                'graded_at' => now()->subDays(2),
            ]);
        }
    }
}
