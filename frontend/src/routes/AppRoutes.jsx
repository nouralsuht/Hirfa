import { Navigate, Route, Routes } from 'react-router-dom'
import LoginForm from '../components/auth/LoginForm'
import GuestRoute from '../components/routing/GuestRoute'
import ProtectedRoute from '../components/routing/ProtectedRoute'
import InstructorLayout from '../components/instructor/InstructorLayout'
import InstructorCourseDetailPage from '../pages/instructor/InstructorCourseDetailPage'
import InstructorQuizzesPage from '../pages/instructor/InstructorQuizzesPage'
import QuizEditorPage from '../pages/instructor/QuizEditorPage'
import QuizGeneratorPage from '../pages/instructor/QuizGeneratorPage'
import InstructorProjectsPage from '../pages/instructor/InstructorProjectsPage'
import ProjectEditorPage from '../pages/instructor/ProjectEditorPage'
import InstructorGradingPage from '../pages/instructor/InstructorGradingPage'
import SubmissionGradingPage from '../pages/instructor/SubmissionGradingPage'
import QuizAttemptGradingPage from '../pages/instructor/QuizAttemptGradingPage'
import InstructorStudentsPage from '../pages/instructor/InstructorStudentsPage'
import InstructorSettingsPage from '../pages/instructor/InstructorSettingsPage'
import CartPage from '../pages/CartPage'
import CheckoutSuccessPage from '../pages/CheckoutSuccessPage'
import InstructorCoursesPage from '../pages/instructor/InstructorCoursesPage'
import CourseBuilderPage from '../pages/instructor/builder/CourseBuilderPage'
import InstructorDashboardPage from '../pages/instructor/InstructorDashboardPage'
import RegisterForm from '../components/auth/RegisterForm'
import TermsPage from '../pages/TermsPage'
import Landing from '../pages/Landing'
import CoursesPage from '../pages/CoursesPage'
import CourseDetailPage from '../pages/CourseDetailPage'
import InstructorApplicationPage from '../pages/InstructorApplicationPage'
import AdminLayout from '../components/admin/AdminLayout'
import AdminDashboardPage from '../pages/admin/AdminDashboardPage'
import AdminUsersPage from '../pages/admin/AdminUsersPage'
import AdminApprovalsPage from '../pages/admin/AdminApprovalsPage'
import AdminApprovalDetailPage from '../pages/admin/AdminApprovalDetailPage'
import AdminCoursesPage from '../pages/admin/AdminCoursesPage'
import AdminCategoriesPage from '../pages/admin/AdminCategoriesPage'
import AdminPaymentsPage from '../pages/admin/AdminPaymentsPage'
import AdminReportsPage from '../pages/admin/AdminReportsPage'
import StudentDashboardPage from '../pages/student/StudentDashboardPage'
import LessonPlayerPage from '../pages/student/LessonPlayerPage'
import QuizIntroPage from '../pages/student/QuizIntroPage'
import QuizTakePage from '../pages/student/QuizTakePage'
import QuizResultPage from '../pages/student/QuizResultPage'
import StudentProjectPage from '../pages/student/StudentProjectPage'
import CertificatePage from '../pages/student/CertificatePage'
import CourseReviewPage from '../pages/student/CourseReviewPage'

export default function AppRoutes() {
  return <Routes>
    <Route element={<GuestRoute />}>
      <Route path="/login" element={<LoginForm role="student" title="Welcome back" description="Sign in to continue learning your craft." />} />
      <Route path="/instructor/login" element={<LoginForm role="instructor" title="Instructor sign in" description="Access your teaching space." />} />
      {/* Admins have their own login page and no register page: the account is created on the server. */}
      <Route path="/admin/login" element={<LoginForm role="admin" title="Admin sign in" description="Manage users, courses and instructor approvals." />} />
      <Route path="/register" element={<RegisterForm role="student" />} />
      <Route path="/instructor/register" element={<RegisterForm role="instructor" />} />
    </Route>
    {/* The old admin sign-in address now leads to the normal one. */}
    <Route path="/terms" element={<TermsPage />} />
    <Route path="/instructor/terms" element={<TermsPage instructor />} />
    <Route element={<ProtectedRoute role="student" />}>
      <Route path="/student/dashboard" element={<StudentDashboardPage />} />
      <Route path="/student/courses/:courseId/learn/:lessonId?" element={<LessonPlayerPage />} />
      <Route path="/student/courses/:courseId/quizzes/:quizId" element={<QuizIntroPage />} />
      <Route path="/student/courses/:courseId/quizzes/:quizId/take" element={<QuizTakePage />} />
      <Route path="/student/courses/:courseId/quizzes/:quizId/attempts/:attemptId" element={<QuizResultPage />} />
      <Route path="/student/courses/:courseId/projects/:projectId" element={<StudentProjectPage />} />
      <Route path="/student/courses/:courseId/review" element={<CourseReviewPage />} />
      <Route path="/student/certificates/:certificateId" element={<CertificatePage />} />
    </Route>
    <Route element={<ProtectedRoute role="admin" />}>
      {/* Admins have no register page: the account is created on the server and signs in at /admin/login. */}
      <Route element={<AdminLayout />}>
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/users" element={<AdminUsersPage key="users" />} />
        <Route path="/admin/instructors" element={<AdminUsersPage key="instructors" role="instructor" />} />
        <Route path="/admin/instructor-applications" element={<AdminApprovalsPage />} />
        <Route path="/admin/instructor-applications/:id" element={<AdminApprovalDetailPage />} />
        <Route path="/admin/courses" element={<AdminCoursesPage />} />
        <Route path="/admin/categories" element={<AdminCategoriesPage />} />
        <Route path="/admin/payments" element={<AdminPaymentsPage />} />
        <Route path="/admin/reports" element={<AdminReportsPage />} />
      </Route>
    </Route>
    <Route element={<ProtectedRoute role="instructor" approval="approved" />}>
      <Route element={<InstructorLayout />}>
        <Route path="/instructor/dashboard" element={<InstructorDashboardPage />} />
        <Route path="/instructor/courses" element={<InstructorCoursesPage />} />
        <Route path="/instructor/courses/new" element={<CourseBuilderPage key="new" />} />
        <Route path="/instructor/students" element={<InstructorStudentsPage />} />
        <Route path="/instructor/settings" element={<InstructorSettingsPage />} />
        <Route path="/instructor/grading" element={<InstructorGradingPage />} />
        <Route path="/instructor/grading/submissions/:submissionId" element={<SubmissionGradingPage />} />
        <Route path="/instructor/grading/quiz-attempts/:attemptId" element={<QuizAttemptGradingPage />} />
        <Route path="/instructor/quizzes" element={<InstructorQuizzesPage />} />
        <Route path="/instructor/quizzes/new" element={<QuizEditorPage />} />
        <Route path="/instructor/quizzes/generate" element={<QuizGeneratorPage />} />
        <Route path="/instructor/quizzes/:quizId" element={<QuizEditorPage />} />
        <Route path="/instructor/projects" element={<InstructorProjectsPage />} />
        <Route path="/instructor/projects/new" element={<ProjectEditorPage />} />
        <Route path="/instructor/projects/:projectId" element={<ProjectEditorPage />} />
        <Route path="/instructor/courses/:courseId" element={<InstructorCourseDetailPage />} />
        <Route path="/instructor/courses/:courseId/edit" element={<CourseBuilderPage key="edit" />} />
      </Route>
    </Route>
    <Route element={<ProtectedRoute role="instructor" approval="pending" />}><Route path="/instructor/pending" element={<InstructorApplicationPage />} /></Route>
    <Route element={<ProtectedRoute role="instructor" approval="rejected" />}><Route path="/instructor/rejected" element={<InstructorApplicationPage />} /></Route>
    <Route path="/forbidden" element={<main className="center-page"><h1>Access denied</h1><p>This page is outside your account area.</p></main>} />
    <Route path="/" element={<Landing />} />
    <Route path="/courses" element={<CoursesPage />} />
    <Route path="/cart" element={<CartPage />} />
    <Route path="/checkout/success" element={<CheckoutSuccessPage />} />
    <Route path="/courses/:courseId" element={<CourseDetailPage />} />
    <Route path="*" element={<main className="center-page"><h1>Page not found</h1></main>} />
  </Routes>
}
