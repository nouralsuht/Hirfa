import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from './AuthShell'
import { clearAuthError, register } from '../../features/auth/authSlice'
import { destinationFor } from '../../features/auth/authSelectors'

const fields = [
  { name: 'name', label: 'Full name', type: 'text' },
  { name: 'email', label: 'Email address', type: 'email' },
  { name: 'password', label: 'Password', type: 'password' },
  { name: 'password_confirmation', label: 'Confirm password', type: 'password' },
]

export default function RegisterForm({ role }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { isLoading, error, validationErrors } = useSelector((state) => state.auth)
  // The home page's sign-up box passes the email typed there.
  const location = useLocation()
  const [details, setDetails] = useState({ name: '', email: location.state?.email || '', password: '', password_confirmation: '', accept_terms: false })

  function update(event) {
    const { name, type, checked, value } = event.target
    setDetails((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
    dispatch(clearAuthError())
  }

  async function submit(event) {
    event.preventDefault()
    const result = await dispatch(register({ ...details, role }))
    if (register.fulfilled.match(result)) {
      navigate(destinationFor(result.payload.user), { replace: true })
    }
  }

  return (
    <AuthShell mode="register" role={role}>
      <div className="auth-heading">
        <h1 id="register-title">Join the studio</h1>
        <p>Create your account to {role === 'instructor' ? 'apply to teach' : 'start learning handmade crafts'}.</p>
      </div>
      {role === 'instructor' && <p className="notice">Instructor accounts need approval before teaching access is available.</p>}
      <form className="auth-form" onSubmit={submit} aria-labelledby="register-title">
        {fields.map(({ name, label, type }) => (
          <div className="form-field" key={name}>
            <label htmlFor={`register-${name}`}>{label}</label>
            <input id={`register-${name}`} name={name} type={type} placeholder={label} value={details[name]} onChange={update} autoComplete={type === 'password' ? 'new-password' : undefined} required />
            {validationErrors[name] && <p className="field-error">{validationErrors[name][0]}</p>}
          </div>
        ))}
        <label className="check-row"><input name="accept_terms" type="checkbox" checked={details.accept_terms} onChange={update} required />I accept the <Link to="/terms" target="_blank" rel="noreferrer">Terms and Conditions</Link>.</label>
        {validationErrors.accept_terms && <p className="field-error">{validationErrors.accept_terms[0]}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={isLoading}>{isLoading ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="auth-switch">Already have an account? <Link to={role === 'student' ? '/login' : '/instructor/login'}>Sign in</Link></p>
    </AuthShell>
  )
}
