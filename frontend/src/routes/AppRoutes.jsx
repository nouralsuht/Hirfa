import { Navigate, Route, Routes } from 'react-router-dom'
import LoginForm from '../components/auth/LoginForm'
import GuestRoute from '../components/routing/GuestRoute'
import ProtectedRoute from '../components/routing/ProtectedRoute'
import DashboardPage from '../pages/DashboardPage'

export default function AppRoutes() {
  return <Routes>
    <Route element={<GuestRoute />}>
      <Route path="/login" element={<LoginForm role="student" title="Welcome back" description="Sign in to continue learning your craft." />} />
      <Route path="/instructor/login" element={<LoginForm role="instructor" title="Instructor sign in" description="Access your teaching space." />} />
      <Route path="/admin/login" element={<LoginForm role="admin" title="Admin sign in" description="Access the Hirfa administration area." />} />
    </Route>
    <Route element={<ProtectedRoute role="student" />}><Route path="/student/dashboard" element={<DashboardPage title="Student dashboard" />} /></Route>
    <Route element={<ProtectedRoute role="admin" />}><Route path="/admin/dashboard" element={<DashboardPage title="Admin dashboard" />} /></Route>
    <Route element={<ProtectedRoute role="instructor" approval="approved" />}><Route path="/instructor/dashboard" element={<DashboardPage title="Instructor dashboard" />} /></Route>
    <Route element={<ProtectedRoute role="instructor" approval="pending" />}><Route path="/instructor/pending" element={<DashboardPage title="Approval pending" detail="Your instructor application is awaiting review." />} /></Route>
    <Route element={<ProtectedRoute role="instructor" approval="rejected" />}><Route path="/instructor/rejected" element={<DashboardPage title="Application rejected" detail="Your instructor application was not approved." />} /></Route>
    <Route path="/forbidden" element={<main className="center-page"><h1>Access denied</h1><p>This page is outside your account area.</p></main>} />
    <Route path="/" element={<Navigate to="/login" replace />} />
    <Route path="*" element={<main className="center-page"><h1>Page not found</h1></main>} />
  </Routes>
}
