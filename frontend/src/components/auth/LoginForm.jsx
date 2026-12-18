import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { Link } from 'react-router-dom'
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
    const action = await dispatch(login({ email, password, role, remember }))
    if (login.fulfilled.match(action)) navigate(destinationFor(action.payload.user), { replace: true })
  }

  return <main className={`login-page ${role === 'admin' ? 'admin-login' : ''}`}>
    <div className="login-brand"><span className="brand">Hirfa</span><p>Learn the craft. Make it yours.</p></div>
    <section className="login-card" aria-labelledby="login-title">
      <p className="eyebrow">{role} access</p><h1 id="login-title">{title}</h1><p>{description}</p>
      <form onSubmit={submit} onChange={() => dispatch(clearAuthError())}>
        <label htmlFor="email">Email address</label>
        <input id="email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
        {validationErrors.email && <p className="field-error">{validationErrors.email[0]}</p>}
        <label htmlFor="password">Password</label>
        <div className="password-field"><input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button></div>
        {validationErrors.password && <p className="field-error">{validationErrors.password[0]}</p>}
        <label className="remember"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />Remember me</label>
        {error && <p className="form-error" role="alert">{validationErrors.email?.[0] || error}</p>}
        <button className="primary-button" type="submit" disabled={isLoading}>{isLoading ? 'Signing in…' : 'Sign in'}</button>
      </form>
      {role !== 'admin' && <p>New to Hirfa? <Link to={role === 'student' ? '/register' : '/instructor/register'}>Create an account</Link></p>}
    </section>
  </main>
}
