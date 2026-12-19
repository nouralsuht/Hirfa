import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate } from 'react-router-dom'
import api from '../api/axios'
import AppHeader from '../components/common/AppHeader'
import { fetchCurrentUser } from '../features/auth/authSlice'

const steps = ['Personal information', 'Professional information', 'Documents & submission']
const maximumFileSize = 5 * 1024 * 1024

const fields = {
  1: [
    { name: 'name', label: 'Full name', type: 'text', maxLength: 255 },
    { name: 'email', label: 'Email', type: 'email', readOnly: true },
    { name: 'phone', label: 'Phone number', type: 'tel', maxLength: 30 },
    { name: 'city', label: 'City', type: 'text', maxLength: 120 },
  ],
  2: [
    { name: 'specialization', label: 'Professional specialization', type: 'text', maxLength: 255 },
    { name: 'experience_years', label: 'Years of experience', type: 'number' },
    { name: 'bio', label: 'Professional biography', type: 'textarea', maxLength: 5000 },
    { name: 'teaching_experience', label: 'Previous training or teaching experience', type: 'textarea', maxLength: 5000 },
    { name: 'portfolio_url', label: 'Portfolio URL', type: 'url', maxLength: 255, optional: true },
  ],
}

const uploadFields = [
  { name: 'cv', kind: 'cv', label: 'CV', accept: '.pdf', limit: 1, extensions: /\.pdf$/i },
  { name: 'certificates', kind: 'certificate', label: 'Certificates', accept: '.pdf,.jpg,.jpeg,.png', limit: 5, extensions: /\.(pdf|jpg|jpeg|png)$/i },
  { name: 'work_images', kind: 'work_image', label: 'Previous work images', accept: '.jpg,.jpeg,.png', limit: 5, extensions: /\.(jpg|jpeg|png)$/i },
]

function ImagePreview({ file }) {
  const [imageUrl, setImageUrl] = useState('')

  useEffect(() => {
    const reader = new FileReader()
    reader.onload = () => setImageUrl(reader.result)
    reader.readAsDataURL(file)
    return () => reader.abort()
  }, [file])

  return imageUrl ? <img src={imageUrl} alt={`Preview of ${file.name}`} /> : null
}

function SelectedFiles({ selected, previous, showImages, onClear }) {
  return <div className="selected-files">
    <ul>{selected.map((file) => <li key={`${file.name}-${file.lastModified}`}>
      {showImages && <ImagePreview file={file} />}
      <span>{file.name}</span>
    </li>)}</ul>
    <button type="button" className="text-button" onClick={onClear}>{previous.length ? 'Keep current files instead' : 'Remove selected files'}</button>
  </div>
}

export default function InstructorApplicationPage() {
  const user = useSelector((state) => state.auth.user)
  const dispatch = useDispatch()
  const [profile, setProfile] = useState(null)
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    name: user.name, phone: '', city: '', specialization: '', experience_years: '',
    bio: '', teaching_experience: '', portfolio_url: '',
    accept_instructor_terms: false, confirm_accuracy: false,
  })
  const [files, setFiles] = useState({ cv: [], certificates: [], work_images: [] })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/api/instructor/application').then(({ data }) => {
      setProfile(data)
      setForm((current) => ({
        ...current, name: data.user.name, phone: data.user.phone || '', city: data.city || '',
        specialization: data.specialization || '', experience_years: data.experience_years ?? '',
        bio: data.bio || '', teaching_experience: data.teaching_experience || '',
        portfolio_url: data.portfolio_url || '',
      }))
    }).catch(() => setError('Could not load your application.'))
      .finally(() => setLoading(false))
  }, [])

  const previousFiles = (kind) => (profile?.documents || []).filter((document) => document.kind === kind)

  function fieldError(name) {
    const key = Object.keys(errors).find((item) => item === name || item.startsWith(`${name}.`))
    return key ? errors[key]?.[0] : null
  }

  function updateField(event) {
    const { name, type, checked, value } = event.target
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setError('')
  }

  function updateFiles(event) {
    const { name, files: selected } = event.target
    setFiles((current) => ({ ...current, [name]: Array.from(selected) }))
    setErrors((current) => {
      const remaining = { ...current }
      Object.keys(remaining).forEach((key) => {
        if (key === name || key.startsWith(`${name}.`)) delete remaining[key]
      })
      return remaining
    })
    setError('')
  }

  function validateStep(number) {
    const problems = {}
    const required = (value) => String(value).trim().length > 0

    if (number === 1) {
      if (!required(form.name) || form.name.length > 255) problems.name = ['Enter a full name of 255 characters or fewer.']
      if (!required(form.phone) || form.phone.length > 30) problems.phone = ['Enter a phone number of 30 characters or fewer.']
      if (!required(form.city) || form.city.length > 120) problems.city = ['Enter a city of 120 characters or fewer.']
    }
    if (number === 2) {
      if (!required(form.specialization) || form.specialization.length > 255) problems.specialization = ['Enter a specialization of 255 characters or fewer.']
      const years = Number(form.experience_years)
      if (form.experience_years === '' || !Number.isInteger(years) || years < 0 || years > 80) problems.experience_years = ['Enter a whole number from 0 to 80.']
      if (form.bio.trim().length < 30 || form.bio.length > 5000) problems.bio = ['Biography must be between 30 and 5000 characters.']
      if (!required(form.teaching_experience) || form.teaching_experience.length > 5000) problems.teaching_experience = ['Teaching experience is required and must be 5000 characters or fewer.']
      if (form.portfolio_url) {
        try {
          const url = new URL(form.portfolio_url)
          if (!['http:', 'https:'].includes(url.protocol) || form.portfolio_url.length > 255) throw new Error('Invalid URL')
        } catch {
          problems.portfolio_url = ['Enter a valid URL of 255 characters or fewer.']
        }
      }
    }
    if (number === 3) {
      for (const upload of uploadFields) {
        const selected = files[upload.name]
        if (!selected.length && !previousFiles(upload.kind).length) problems[upload.name] = ['Select at least one file.']
        else if (selected.length > upload.limit) problems[upload.name] = [`Select no more than ${upload.limit} files.`]
        else if (selected.some((file) => file.size > maximumFileSize || !upload.extensions.test(file.name))) {
          problems[upload.name] = ['Each file must use an allowed format and be 5 MB or smaller.']
        }
      }
      if (!form.accept_instructor_terms) problems.accept_instructor_terms = ['Accept the instructor terms to continue.']
      if (!form.confirm_accuracy) problems.confirm_accuracy = ['Confirm that your information is accurate.']
    }
    return problems
  }

  function nextStep(event) {
    event.preventDefault()
    const problems = validateStep(step)
    setErrors(problems)
    if (!Object.keys(problems).length) {
      setError('')
      setStep(step + 1)
    }
  }

  function stepForField(name) {
    if (['name', 'phone', 'city'].includes(name)) return 1
    if (['specialization', 'experience_years', 'bio', 'teaching_experience', 'portfolio_url'].includes(name)) return 2
    return 3
  }

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    for (const number of [1, 2, 3]) {
      const problems = validateStep(number)
      if (Object.keys(problems).length) {
        setErrors(problems)
        setStep(number)
        return
      }
    }

    setSaving(true)
    setError('')
    setErrors({})
    const data = new FormData()
    Object.entries(form).forEach(([name, value]) => data.append(name, typeof value === 'boolean' ? (value ? '1' : '0') : value))
    if (files.cv[0]) data.append('cv', files.cv[0])
    files.certificates.forEach((file) => data.append('certificates[]', file))
    files.work_images.forEach((file) => data.append('work_images[]', file))

    try {
      await api.post('/api/instructor/application', data)
      const response = await api.get('/api/instructor/application')
      setProfile(response.data)
      dispatch(fetchCurrentUser())
    } catch (requestError) {
      const serverErrors = requestError.response?.data?.errors || {}
      setErrors(serverErrors)
      setError(requestError.response?.data?.message || 'Could not submit the application. Try again.')
      const firstField = Object.keys(serverErrors)[0]
      if (firstField) setStep(stepForField(firstField))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <main className="center-page" role="status">Loading your application…</main>
  if (!profile) return <main className="center-page"><p role="alert">{error}</p><button type="button" onClick={() => window.location.reload()}>Try again</button></main>
  if (profile.approval_status === 'approved') return <Navigate to="/instructor/dashboard" replace />

  const underReview = Boolean(profile.submitted_at && profile.approval_status === 'pending')
  const rejected = profile.approval_status === 'rejected'

  return <div className="app-page application-page"><AppHeader />
    <main className="status-main page-container">
      <section className="status-panel">
        <p className={`status-tag${rejected ? ' status-tag-error' : ''}`}>{underReview ? 'Pending admin review' : rejected ? 'Application not approved' : 'Instructor application'}</p>
        <h1>{underReview ? 'Your application is under review' : rejected ? 'Update and reapply' : 'Apply to teach at Hirfa'}</h1>
        <p>{underReview ? 'Your application has been submitted for review.' : rejected ? 'Review the note below, then update and resubmit your application.' : 'Complete the three steps below to request teaching access.'}</p>
        {rejected && <div className="review-note"><strong>Reviewer note</strong><p>{profile.rejection_reason}</p></div>}
        {underReview && <ol className="review-steps"><li>Application submitted</li><li>Admin review in progress</li><li>Teaching access after approval</li></ol>}
      </section>

      {underReview ? <article className="content-card submitted-application">
        <h2>Submitted information</h2>
        <p>{profile.user.name} · {user.email} · {profile.user.phone} · {profile.city}</p>
        <p>{profile.specialization} · {profile.experience_years} years of experience</p>
        <p>{profile.bio}</p><p>{profile.teaching_experience}</p>
        {profile.portfolio_url && <p><a href={profile.portfolio_url} target="_blank" rel="noreferrer">View portfolio</a></p>}
        <h3>Documents</h3><DocumentList documents={profile.documents} />
      </article> : <section className="application-content">
        <ol className="application-progress" aria-label="Application progress">{steps.map((name, index) => {
          const number = index + 1
          const state = number < step ? 'completed' : number === step ? 'active' : 'upcoming'
          return <li key={name} className={`progress-${state}`} aria-current={number === step ? 'step' : undefined}><span>{number < step ? '✓' : number}</span><strong>{name}</strong></li>
        })}</ol>

        <form className="content-card application-form" onSubmit={submit} noValidate>
          <div className="step-heading"><p>Step {step} of 3</p><h2>{steps[step - 1]}</h2></div>
          {error && <p className="form-error" role="alert">{fieldError('application') || error}</p>}

          {step < 3 && fields[step].map((field) => <label key={field.name}>
            {field.label} <span className={field.optional || field.readOnly ? 'field-optional' : 'field-required'}>{field.readOnly ? 'From your account' : field.optional ? 'Optional' : field.name === 'bio' ? 'Required · 30 characters minimum' : 'Required'}</span>
            {field.type === 'textarea' ? <textarea name={field.name} value={form[field.name]} onChange={updateField} maxLength={field.maxLength} /> :
              <input name={field.name} type={field.type} value={field.readOnly ? user.email || '' : form[field.name]} onChange={field.readOnly ? undefined : updateField} readOnly={field.readOnly} maxLength={field.maxLength} min={field.type === 'number' ? '0' : undefined} max={field.type === 'number' ? '80' : undefined} step={field.type === 'number' ? '1' : undefined} placeholder={field.type === 'url' ? 'https://example.com' : undefined} />}
            {fieldError(field.name) && <span className="field-error">{fieldError(field.name)}</span>}
          </label>)}

          {step === 3 && <>
            <p className="upload-help">Files must be 5 MB or smaller. New files replace previous files in the same group.</p>
            {uploadFields.map((upload) => {
              const previous = previousFiles(upload.kind)
              const selected = files[upload.name]
              return <div className="upload-group" key={upload.name}>
                <label>{upload.label} <span className={previous.length ? 'field-optional' : 'field-required'}>{previous.length ? 'Current files kept unless replaced' : upload.name === 'cv' ? 'Required · PDF' : 'Required · 1 to 5 files'}</span>
                  <input key={selected.length ? 'selected' : 'empty'} name={upload.name} type="file" accept={upload.accept} multiple={upload.limit > 1} onChange={updateFiles} />
                  {fieldError(upload.name) && <span className="field-error">{fieldError(upload.name)}</span>}
                </label>
                {selected.length ? <SelectedFiles selected={selected} previous={previous} showImages={upload.name === 'work_images'} onClear={() => setFiles((current) => ({ ...current, [upload.name]: [] }))} /> : <DocumentList documents={previous} />}
              </div>
            })}
            <section className="application-summary" aria-label="Application summary"><h3>Application summary</h3><dl>
              <div><dt>Name</dt><dd>{form.name}</dd></div><div><dt>Email</dt><dd>{user.email}</dd></div>
              <div><dt>Phone</dt><dd>{form.phone}</dd></div><div><dt>City</dt><dd>{form.city}</dd></div>
              <div><dt>Specialization</dt><dd>{form.specialization}</dd></div><div><dt>Experience</dt><dd>{form.experience_years} years</dd></div>
              <div><dt>Biography</dt><dd>{form.bio}</dd></div><div><dt>Teaching experience</dt><dd>{form.teaching_experience}</dd></div>
              {form.portfolio_url && <div><dt>Portfolio</dt><dd>{form.portfolio_url}</dd></div>}
            </dl></section>
            <label className="remember"><input name="accept_instructor_terms" type="checkbox" checked={form.accept_instructor_terms} onChange={updateField} />I accept the <Link to="/instructor/terms" target="_blank" rel="noreferrer">Instructor Terms and Conditions</Link>.</label>
            {fieldError('accept_instructor_terms') && <p className="field-error">{fieldError('accept_instructor_terms')}</p>}
            <label className="remember"><input name="confirm_accuracy" type="checkbox" checked={form.confirm_accuracy} onChange={updateField} />I confirm that this information is accurate.</label>
            {fieldError('confirm_accuracy') && <p className="field-error">{fieldError('confirm_accuracy')}</p>}
          </>}
          <div className="step-actions">
            {step > 1 && <button type="button" className="outline-button" onClick={() => { setStep(step - 1); setError('') }} disabled={saving}>Back</button>}
            {step < 3 ? <button type="button" className="primary-button" onClick={nextStep}>Next</button> : <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Submitting…' : 'Submit application'}</button>}
          </div>
        </form>
      </section>}
    </main>
  </div>
}

export function DocumentList({ documents = [] }) {
  if (!documents.length) return null
  return <ul className="document-list">{documents.map((document) => <li key={document.id}><a href={`${api.defaults.baseURL}/api/instructor-documents/${document.id}`} target="_blank" rel="noreferrer">{document.original_name}</a> ({document.kind})</li>)}</ul>
}
