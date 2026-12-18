import { useSelector } from 'react-redux'
import { Navigate, Outlet } from 'react-router-dom'
import { destinationFor } from '../../features/auth/authSelectors'

export default function GuestRoute() {
  const user = useSelector((state) => state.auth.user)
  return user ? <Navigate to={destinationFor(user)} replace /> : <Outlet />
}
