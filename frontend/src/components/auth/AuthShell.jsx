import { Link } from 'react-router-dom'
import BrandMark from '../common/BrandMark'
import tablePhoto from '../../assets/auth-wood-table.jpg'

// The frame of the sign in and register pages: a photo that fills the screen,
// the logo in the corner and a frosted glass card in the middle with the form.
export default function AuthShell({ mode, role, children }) {
  return (
    <main className={`auth-shell is-${mode}`}>
      <img className="auth-photo" src={tablePhoto} alt="" />

      <header className="auth-top">
        <Link className="brand-mark brand-mark-light" to="/" aria-label="Hirfa home">
          <BrandMark size={38} />
          <span className="brand-word">Hirfa</span>
        </Link>
      </header>

      <section className="auth-card">
        {/* The admin page has one account type, so there is nothing to switch between. */}
        {role !== 'admin' && (
          <nav className="role-links" aria-label="Account type">
            <Link to={mode === 'login' ? '/login' : '/register'} className={role === 'student' ? 'is-current' : ''} aria-current={role === 'student' ? 'page' : undefined}>Student</Link>
            <Link to={mode === 'login' ? '/instructor/login' : '/instructor/register'} className={role === 'instructor' ? 'is-current' : ''} aria-current={role === 'instructor' ? 'page' : undefined}>Instructor</Link>
          </nav>
        )}
        {role === 'admin' && <p className="auth-admin-tag">Admin area</p>}

        {children}
      </section>
    </main>
  )
}
