import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from './AuthShell'
import { clearAuthError, login } from '../../features/auth/authSlice'
import { destinationFor } from '../../features/auth/authSelectors'

export default function LoginForm({ role, title, description }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { isLoading, error, validationErrors } = useSelector((state) => state.auth)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const result = await dispatch(login({ email, password, role, remember }))
    if (login.fulfilled.match(result)) {
      navigate(destinationFor(result.payload.user), { replace: true })
    }
  }

  return (
    <AuthShell mode="login" role={role}>
      <div className="auth-heading">
        <h1 id="login-title">{title}</h1>
        <p>{description}</p>
      </div>
      <form className="auth-form" onSubmit={submit} onChange={() => dispatch(clearAuthError())} aria-labelledby="login-title">
        <div className="form-field">
          <label htmlFor="login-email">Email address</label>
          <input id="login-email" type="email" placeholder="Email address" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          {validationErrors.email && <p className="field-error">{validationErrors.email[0]}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="login-password">Password</label>
          <div className="password-field">
            <input id="login-password" className="is-password" type={showPassword ? 'text' : 'password'} placeholder="Password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button>
          </div>
          {validationErrors.password && <p className="field-error">{validationErrors.password[0]}</p>}
        </div>
        <label className="check-row"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />Remember me</label>
        {error && (
          <p className="form-error" role="alert">
            {validationErrors.email?.[0] || error}
            {/* Each role signs in from its own page, so the wrong page looks like a wrong password. */}
            {validationErrors.email && role !== 'admin' && ` Check that you are on the right page: this one is for ${role}s.`}
          </p>
        )}
        <button className="primary-button" type="submit" disabled={isLoading}>{isLoading ? 'Signing in…' : 'Sign in'}</button>
      </form>
      {role === 'admin' ? (
        <p className="auth-switch">Not an admin? <Link to="/login">Go to the student sign in</Link></p>
      ) : (
        <p className="auth-switch">Don&apos;t have an account? <Link to={role === 'student' ? '/register' : '/instructor/register'}>Sign up</Link></p>
      )}
    </AuthShell>
  )
}
