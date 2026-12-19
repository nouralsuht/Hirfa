import { Link } from 'react-router-dom'
import craftImage from '../../assets/stitch-crafts.jpg'

export default function AuthShell({ mode, role, children }) {
  const loginPath = role === 'instructor' ? '/instructor/login' : '/login'
  const registerPath = role === 'instructor' ? '/instructor/register' : '/register'

  return (
    <main className="auth-shell">
      <aside className="auth-visual">
        <img src={craftImage} alt="Handmade yarn, embroidery, and pottery in a craft studio" />
        <Link className="brand-mark brand-mark-light" to="/login" aria-label="Hirfa home">
          <span className="brand-initial">H</span>
          <span>HIRFA</span>
        </Link>
        <p className="auth-visual-message">Make something with your hands.<br />Share what you learn.</p>
      </aside>

      <section className="auth-content">
        <div className="auth-inner">
          {/* The admin page has no register tab and no account types to switch between. */}
          {role !== 'admin' && (
            <>
          <nav className="auth-tabs" aria-label="Account action">
            <Link to={loginPath} className={mode === 'login' ? 'is-current' : ''} aria-current={mode === 'login' ? 'page' : undefined}>Login</Link>
            <Link to={registerPath} className={mode === 'register' ? 'is-current' : ''} aria-current={mode === 'register' ? 'page' : undefined}>Register</Link>
          </nav>
          <nav className="role-links" aria-label="Account type">
            <Link to={mode === 'login' ? '/login' : '/register'} className={role === 'student' ? 'is-current' : ''} aria-current={role === 'student' ? 'page' : undefined}>Student <span>Learn crafts</span></Link>
            <Link to={mode === 'login' ? '/instructor/login' : '/instructor/register'} className={role === 'instructor' ? 'is-current' : ''} aria-current={role === 'instructor' ? 'page' : undefined}>Instructor <span>Teach crafts</span></Link>
          </nav>
            </>
          )}
          {role === 'admin' && <p className="auth-admin-tag">Admin area</p>}
          {children}
        </div>
      </section>
    </main>
  )
}
