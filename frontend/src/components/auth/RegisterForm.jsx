import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../../features/auth/authSlice'
import { destinationFor } from '../../features/auth/authSelectors'

export default function RegisterForm({ role }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { isLoading, error, validationErrors } = useSelector((state) => state.auth)
  const [details, setDetails] = useState({ name: '', email: '', password: '', password_confirmation: '', accept_terms: false })
  const update = (event) => setDetails({ ...details, [event.target.name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value })

  async function submit(event) {
    event.preventDefault()
    const action = await dispatch(register({ ...details, role }))
    if (register.fulfilled.match(action)) navigate(destinationFor(action.payload.user), { replace: true })
  }

  return <main className="login-page"><div className="login-brand"><span className="brand">Hirfa</span><p>Start making something meaningful.</p></div>
    <section className="login-card"><p className="eyebrow">{role} registration</p><h1>Create your account</h1>
      <form onSubmit={submit}>
        {[
          ['name', 'Full name', 'text'], ['email', 'Email address', 'email'],
          ['password', 'Password', 'password'], ['password_confirmation', 'Confirm password', 'password'],
        ].map(([name, label, type]) => <div className="form-field" key={name}><label htmlFor={name}>{label}</label><input id={name} name={name} type={type} value={details[name]} onChange={update} required autoComplete={name === 'password' ? 'new-password' : name === 'password_confirmation' ? 'new-password' : undefined} />{validationErrors[name] && <p className="field-error">{validationErrors[name][0]}</p>}</div>)}
        <label className="remember"><input name="accept_terms" type="checkbox" checked={details.accept_terms} onChange={update} required />I accept the <Link to="/terms" target="_blank">Terms and Conditions</Link>.</label>
        {validationErrors.accept_terms && <p className="field-error">{validationErrors.accept_terms[0]}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" disabled={isLoading}>{isLoading ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p>Already have an account? <Link to={role === 'student' ? '/login' : '/instructor/login'}>Sign in</Link></p>
    </section>
  </main>
}
