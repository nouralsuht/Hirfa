import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { selectUser } from '../../features/auth/authSelectors'
import { logout } from '../../features/auth/authSlice'
import { Logo } from '../site/SiteHeader'
import '../site/site.css'
import './student.css'

// The light top bar of the student pages.
// active: 'learning' or 'certificates'.  children: an extra button on the right.
export default function StudentHeader({ active, children }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector(selectUser)
  const isLoading = useSelector((state) => state.auth.isLoading)

  async function signOut() {
    const result = await dispatch(logout())
    if (logout.fulfilled.match(result)) navigate('/login', { replace: true })
  }

  return (
    <header className="site-nav st-nav">
      <div className="site-container site-nav-inner">
        <div className="site-nav-left">
          <Link to="/" className="logo" aria-label="Hirfa home">
            <Logo />
          </Link>

          <nav className="st-nav-links" aria-label="Main">
            <Link to="/courses">Explore Courses</Link>
            <Link to="/student/dashboard" aria-current={active === 'learning' ? 'page' : undefined}>
              My Learning
            </Link>
            <Link to="/student/dashboard#certificates" aria-current={active === 'certificates' ? 'page' : undefined}>
              Certificates
            </Link>
          </nav>
        </div>

        <div className="site-nav-actions">
          {children}
          <span className="st-user">
            <span aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span>
            <strong>{user.name}</strong>
          </span>
          <button type="button" className="st-signout" onClick={signOut} disabled={isLoading}>
            {isLoading ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </div>
    </header>
  )
}
