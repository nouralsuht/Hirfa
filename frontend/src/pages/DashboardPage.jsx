import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { logout } from '../features/auth/authSlice'
import { loginFor } from '../features/auth/authSelectors'

export default function DashboardPage({ title, detail }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, isLoading, error } = useSelector((state) => state.auth)
  async function signOut() {
    const action = await dispatch(logout())
    if (logout.fulfilled.match(action)) navigate(loginFor(user.role), { replace: true })
  }
  return <main className="dashboard"><header><span className="brand">Hirfa</span><button onClick={signOut} disabled={isLoading}>{isLoading ? 'Signing out…' : 'Sign out'}</button></header><section className="dashboard-card"><p className="eyebrow">{user.role}</p><h1>{title}</h1><p>Welcome, {user.name}.</p>{detail && <p>{detail}</p>}{user.role === 'admin' && <p><Link to="/admin/instructor-applications">Review instructor applications</Link></p>}{error && <p className="form-error" role="alert">{error}</p>}</section></main>
}
