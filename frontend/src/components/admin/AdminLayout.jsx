import { useEffect } from 'react'
import BrandMark from '../common/BrandMark'
import { useDispatch, useSelector } from 'react-redux'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import AdminIcon from './AdminIcon'
import { Avatar } from './ui'
import { logout } from '../../features/auth/authSlice'
import { fetchOverview, selectPendingCount } from '../../features/admin/adminSlice'
import '../site/site.css'
import './admin.css'

const links = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/admin/users', label: 'Users', icon: 'users' },
  { to: '/admin/instructors', label: 'Instructors', icon: 'palette' },
  { to: '/admin/instructor-applications', label: 'Approvals', icon: 'shield', badge: true },
  { to: '/admin/courses', label: 'Courses', icon: 'book' },
  { to: '/admin/categories', label: 'Categories', icon: 'tag' },
  { to: '/admin/payments', label: 'Payments', icon: 'card' },
  { to: '/admin/reports', label: 'Reports', icon: 'chart' },
]

// The frame of every admin page: the brown sidebar and the page next to it.
export default function AdminLayout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, isLoading } = useSelector((state) => state.auth)
  const pending = useSelector(selectPendingCount)

  useEffect(() => {
    dispatch(fetchOverview())
  }, [dispatch])

  async function signOut() {
    const result = await dispatch(logout())
    if (logout.fulfilled.match(result)) navigate('/login', { replace: true })
  }

  return (
    <div className="site admin">
      <aside className="ad-sidebar" aria-label="Admin sidebar">
        <Link to="/admin/dashboard" className="ad-brand">
          <BrandMark size={40} />
          <span>
            <strong>Hirfa</strong>
            <small>Admin Console</small>
          </span>
        </Link>

        <nav className="ad-nav" aria-label="Admin sections">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to}>
              <AdminIcon name={link.icon} />
              <span>{link.label}</span>
              {link.badge && pending > 0 && (
                <span className="ad-nav-badge">
                  {pending}
                  <span className="visually-hidden"> waiting for review</span>
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="ad-me">
          <Avatar name={user.name} />
          <div>
            <strong>{user.name}</strong>
            <span>Platform Admin</span>
          </div>
          <button type="button" onClick={signOut} disabled={isLoading} aria-label="Sign out" title="Sign out">
            <AdminIcon name="logout" size={18} />
          </button>
        </div>
      </aside>

      <main className="ad-main">
        <Outlet />
      </main>
    </div>
  )
}
