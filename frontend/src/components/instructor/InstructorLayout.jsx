import { useDispatch, useSelector } from 'react-redux'
import BrandMark from '../common/BrandMark'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import AdminIcon from '../admin/AdminIcon'
import { Avatar } from '../admin/ui'
import { useLoad } from '../../features/admin/useLoad'
import { logout } from '../../features/auth/authSlice'
import { instructorService } from '../../features/instructor/instructorService'
import '../site/site.css'
import '../admin/admin.css'
import './instructor.css'

// to: where it leads.  section: it leads to a part of the dashboard.  No "to": the page is not built yet.
const links = [
  { label: 'Dashboard', icon: 'dashboard', to: '/instructor/dashboard' },
  { label: 'Course Builder', icon: 'book', to: '/instructor/courses', nested: true },
  { label: 'Quizzes', icon: 'grading', to: '/instructor/quizzes', nested: true },
  { label: 'Projects', icon: 'hammer', to: '/instructor/projects', nested: true },
  { label: 'Students', icon: 'users', to: '/instructor/students', nested: true },
  { label: 'Grading', icon: 'review', to: '/instructor/grading', nested: true, badge: true },
  { label: 'Settings', icon: 'settings', to: '/instructor/settings' },
]

// The frame of the instructor pages: the brown sidebar and the page next to it.
// The dashboard numbers are loaded here, because the sidebar shows how much
// work waits for grading, and are handed to the page through the outlet.
export default function InstructorLayout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isLoading } = useSelector((state) => state.auth)
  const dashboard = useLoad('dashboard', instructorService.dashboard)

  const stats = dashboard.data?.stats
  const waiting = stats ? stats.pending_submissions + stats.quizzes_to_grade : 0

  async function signOut() {
    const result = await dispatch(logout())
    if (logout.fulfilled.match(result)) navigate('/instructor/login', { replace: true })
  }

  return (
    <div className="site admin instructor">
      <a className="in-skip-link" href={`${location.pathname}${location.search}#instructor-main`}>Skip to main content</a>
      <aside className="ad-sidebar" aria-label="Instructor sidebar">
        <Link to="/instructor/dashboard" className="ad-brand">
          <BrandMark size={40} />
          <span>
            <strong>Hirfa</strong>
            <small>Instructor Studio</small>
          </span>
        </Link>

        <nav className="ad-nav" aria-label="Instructor sections">
          {links.map((link) => {
            const content = (
              <>
                <AdminIcon name={link.icon} />
                <span>{link.label}</span>
                {link.badge && waiting > 0 && (
                  <span className="ad-nav-badge">
                    {waiting}
                    <span className="visually-hidden"> waiting for grading</span>
                  </span>
                )}
              </>
            )

            // A link to a part of the dashboard is never shown as the current page.
            if (link.section) return <Link key={link.label} to={link.to}>{content}</Link>
            if (link.to) return <NavLink key={link.label} to={link.to} end={!link.nested}>{content}</NavLink>
            return (
              <span key={link.label} className="ad-nav-soon" aria-disabled="true">
                {content}
                <em>Soon</em>
              </span>
            )
          })}
        </nav>

        <div className="ad-me">
          <Avatar name={user.name} />
          <div>
            <strong>{user.name}</strong>
            <span>Instructor</span>
          </div>
          <button type="button" onClick={signOut} disabled={isLoading} aria-label="Sign out" title="Sign out">
            <AdminIcon name="logout" size={18} />
          </button>
        </div>
      </aside>

      <main className="ad-main" id="instructor-main" tabIndex={-1}>
        <Outlet context={dashboard} />
      </main>
    </div>
  )
}
