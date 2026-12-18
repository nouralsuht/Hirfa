import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import AppHeader from '../components/common/AppHeader'
import { fetchCurrentUser } from '../features/auth/authSlice'

export default function InstructorApplicationPage() {
  const user = useSelector((state) => state.auth.user)
  const dispatch = useDispatch()
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({ name: user.name, phone: '', city: '', specialization: '', experience_years: '', bio: '', teaching_experience: '', portfolio_url: '', accept_instructor_terms: false, confirm_accuracy: false })
  const [files, setFiles] = useState({})
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/api/instructor/application').then(({ data }) => {
      setProfile(data)
      setForm((current) => ({ ...current, name: data.user.name, phone: data.user.phone || '', city: data.city || '', specialization: data.specialization || '', experience_years: data.experience_years ?? '', bio: data.bio || '', teaching_experience: data.teaching_experience || '', portfolio_url: data.portfolio_url || '' }))
    }).catch(() => setError('Could not load your application.')).finally(() => setLoading(false))
  }, [user.name])

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value })

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setErrors({})
    const data = new FormData()
    Object.entries(form).forEach(([key, value]) => data.append(key, value === true ? '1' : value === false ? '0' : value))
    data.append('cv', files.cv[0])
    Array.from(files.certificates).forEach((file) => data.append('certificates[]', file))
    Array.from(files.work_images).forEach((file) => data.append('work_images[]', file))
    try {
      await api.post('/api/instructor/application', data)
      const response = await api.get('/api/instructor/application')
      setProfile(response.data)
      dispatch(fetchCurrentUser())
    } catch (requestError) {
      setErrors(requestError.response?.data?.errors || {})
      setError(requestError.response?.data?.message || 'Could not submit the application. Try again.')
    } finally { setSaving(false) }
  }

  if (loading) return <main className="center-page" role="status">Loading your application…</main>
  if (!profile) return <main className="center-page"><p role="alert">{error}</p><button onClick={() => window.location.reload()}>Try again</button></main>

  const underReview = profile.submitted_at && profile.approval_status === 'pending'
  const rejected = profile.approval_status === 'rejected'

  return <div className="app-page application-page"><AppHeader />
    <main className="status-main page-container">
      <section className="status-panel">
        <p className={`status-tag${rejected ? ' status-tag-error' : ''}`}>{underReview ? 'Pending admin review' : rejected ? 'Application not approved' : 'Instructor application'}</p>
        <h1>{underReview ? 'Your application is under review' : rejected ? 'Update and reapply' : 'Apply to teach at Hirfa'}</h1>
        <p>{underReview ? 'Your portfolio and qualifications have been submitted for review.' : rejected ? 'You can correct your application and submit it again.' : 'Complete the form below to request teaching access.'}</p>
        {rejected && <div className="review-note"><strong>Reviewer note</strong><p>{profile.rejection_reason}</p></div>}
        {underReview && <ol className="review-steps"><li>Application submitted</li><li>Admin review in progress</li><li>Teaching access after approval</li></ol>}
      </section>
    <section className="application-content">
      {underReview ? <article className="content-card"><h2>Submitted information</h2><p>{profile.specialization} · {profile.city} · {profile.experience_years} years</p><p>{profile.bio}</p><p>{profile.teaching_experience}</p><DocumentList documents={profile.documents} /></article> :
        <form className="content-card application-form" onSubmit={submit}><h2>{rejected ? 'Correct and resubmit' : 'Apply to teach'}</h2>
          {[
            ['name', 'Full name', 'text'], ['phone', 'Phone number', 'tel'], ['city', 'City', 'text'],
            ['specialization', 'Professional specialization', 'text'], ['experience_years', 'Years of experience', 'number'],
            ['bio', 'Professional biography', 'textarea'], ['teaching_experience', 'Previous training or teaching experience', 'textarea'],
            ['portfolio_url', 'Portfolio URL (optional)', 'url'],
          ].map(([name, label, type]) => <label key={name}>{label}{type === 'textarea' ? <textarea name={name} value={form[name]} onChange={update} required /> : <input name={name} type={type} min={type === 'number' ? '0' : undefined} max={type === 'number' ? '80' : undefined} value={form[name]} onChange={update} required={name !== 'portfolio_url'} />}{errors[name] && <span className="field-error">{errors[name][0]}</span>}</label>)}
          <label>CV (PDF, up to 5 MB)<input type="file" accept=".pdf" required onChange={(event) => setFiles({ ...files, cv: event.target.files })} /></label>
          {errors.cv && <p className="field-error">{errors.cv[0]}</p>}
          <label>Certificates (up to 5 files, PDF or image)<input type="file" accept=".pdf,.jpg,.jpeg,.png" multiple required onChange={(event) => setFiles({ ...files, certificates: event.target.files })} /></label>
          {errors.certificates && <p className="field-error">{errors.certificates[0]}</p>}
          <label>Images of previous work (up to 5 files)<input type="file" accept=".jpg,.jpeg,.png" multiple required onChange={(event) => setFiles({ ...files, work_images: event.target.files })} /></label>
          {errors.work_images && <p className="field-error">{errors.work_images[0]}</p>}
          <label className="remember"><input name="accept_instructor_terms" type="checkbox" checked={form.accept_instructor_terms} onChange={update} required />I accept the <Link to="/instructor/terms" target="_blank">Instructor Terms and Conditions</Link>.</label>
          <label className="remember"><input name="confirm_accuracy" type="checkbox" checked={form.confirm_accuracy} onChange={update} required />I confirm that this information is accurate.</label>
          {error && <p className="form-error" role="alert">{errors.application?.[0] || error}</p>}
          <button className="primary-button" disabled={saving}>{saving ? 'Submitting…' : 'Submit application'}</button>
        </form>}
    </section>
    </main>
  </div>
}

export function DocumentList({ documents = [] }) {
  return <ul>{documents.map((document) => <li key={document.id}><a href={`${api.defaults.baseURL}/api/instructor-documents/${document.id}`} target="_blank" rel="noreferrer">{document.original_name}</a> ({document.kind})</li>)}</ul>
}
