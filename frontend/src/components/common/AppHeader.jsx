import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { logout } from '../../features/auth/authSlice'
import { destinationFor, loginFor } from '../../features/auth/authSelectors'

export default function AppHeader() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, isLoading, error } = useSelector((state) => state.auth)

  async function signOut() {
    const result = await dispatch(logout())
    if (logout.fulfilled.match(result)) {
      navigate(loginFor(user.role), { replace: true })
    }
  }

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="brand-mark" to={destinationFor(user)}>
          <span className="brand-initial">H</span>
          <span>HIRFA</span>
        </Link>
        <div className="site-header-actions">
          <span className="header-user">{user.name}</span>
          <button type="button" className="outline-button" onClick={signOut} disabled={isLoading}>{isLoading ? 'Signing out…' : 'Sign out'}</button>
        </div>
      </div>
      {error && <p className="header-error" role="alert">{error}</p>}
    </header>
  )
}
