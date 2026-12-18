import { useSelector } from 'react-redux'
import { Navigate, Outlet } from 'react-router-dom'
import { destinationFor, loginFor } from '../../features/auth/authSelectors'

export default function ProtectedRoute({ role, approval }) {
  const user = useSelector((state) => state.auth.user)
  if (!user) return <Navigate to={loginFor(role)} replace />
  if (user.role !== role) return <Navigate to="/forbidden" replace />
  if (approval && user.approval_status !== approval) return <Navigate to={destinationFor(user)} replace />
  return <Outlet />
}
