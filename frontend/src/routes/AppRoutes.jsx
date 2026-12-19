import { Navigate, Route, Routes } from 'react-router-dom'
import LoginForm from '../components/auth/LoginForm'
import GuestRoute from '../components/routing/GuestRoute'
import ProtectedRoute from '../components/routing/ProtectedRoute'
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
      <Route path="/register" element={<RegisterForm role="student" />} />
      <Route path="/instructor/register" element={<RegisterForm role="instructor" />} />
    </Route>
    {/* The old admin sign-in address now leads to the normal one. */}
    <Route path="/admin/login" element={<Navigate to="/login" replace />} />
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
      {/* Admins have no register page: the account is created on the server and signs in from the student or instructor login page. */}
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
    <Route element={<ProtectedRoute role="instructor" approval="approved" />}><Route path="/instructor/dashboard" element={<InstructorDashboardPage />} /></Route>
    <Route element={<ProtectedRoute role="instructor" approval="pending" />}><Route path="/instructor/pending" element={<InstructorApplicationPage />} /></Route>
    <Route element={<ProtectedRoute role="instructor" approval="rejected" />}><Route path="/instructor/rejected" element={<InstructorApplicationPage />} /></Route>
    <Route path="/forbidden" element={<main className="center-page"><h1>Access denied</h1><p>This page is outside your account area.</p></main>} />
    <Route path="/" element={<Landing />} />
    <Route path="/courses" element={<CoursesPage />} />
    <Route path="/courses/:courseId" element={<CourseDetailPage />} />
    <Route path="*" element={<main className="center-page"><h1>Page not found</h1></main>} />
  </Routes>
}
