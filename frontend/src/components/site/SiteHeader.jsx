import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { destinationFor, selectUser } from '../../features/auth/authSelectors'
import { selectCartCount } from '../../features/cart/cartSlice'
import './site.css'

export function Logo() {
  return (
    <>
      <span className="logo-mark">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <path d="M7.5 8.5c3.5 1 6.5 4 7.5 7.5" />
          <path d="M16.5 7.5c-1 3.5-4 6.5-7.5 7.5" />
          <path d="M18 4l-3 3" />
        </svg>
      </span>
      <span className="logo-name">Hirfa</span>
    </>
  )
}

const accountLabels = { student: 'My Learning', instructor: 'Instructor Studio', admin: 'Admin Dashboard' }

// The bar at the top of the public pages (home and courses).
export default function SiteHeader() {
  const user = useSelector(selectUser)
  const cartCount = useSelector(selectCartCount)
  // Only students buy courses; a visitor can fill a cart before signing in.
  const showCart = !user || user.role === 'student'

  return (
    <header className="site-nav">
      <div className="site-container site-nav-inner">
        <div className="site-nav-left">
          <Link to="/" className="logo" aria-label="Hirfa home">
            <Logo />
          </Link>
        </div>

        <div className="site-nav-actions">
          {showCart && (
            <Link to="/cart" className="icon-button site-nav-cart" aria-label={`Cart, ${cartCount} ${cartCount === 1 ? 'course' : 'courses'}`}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="20" r="1.5" />
                <circle cx="18" cy="20" r="1.5" />
                <path d="M2.5 3.5h3l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.3a1.5 1.5 0 0 0 1.5-1.1l1.6-6.3H6.6" />
              </svg>
              {cartCount > 0 && <span aria-hidden="true">{cartCount}</span>}
            </Link>
          )}

          {/* Signed in: the way back to the visitor's own pages. */}
          {user && (
            <Link to={destinationFor(user)} className="pill-button site-nav-account" title={user.name}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20.5c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" />
              </svg>
              {accountLabels[user.role] || 'My Account'}
            </Link>
          )}

          {!user && (
            <>
              <Link to="/login" className="site-nav-login">
                Sign In
              </Link>
              <Link to="/register" className="pill-button">
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
