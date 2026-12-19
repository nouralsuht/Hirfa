import { useState } from 'react'
import AdminIcon from '../../../components/admin/AdminIcon'
import { messageOf } from '../../../features/admin/adminService'
import { instructorService } from '../../../features/instructor/instructorService'

// A label with its input under it.
export function Field({ label, hint, error, required = false, children }) {
  return (
    <label className="ad-field">
      <span>{label}{required && <abbr className="ad-required" title="Required"> *</abbr>}</span>
      {children}
      {error && <small className="ad-field-error" role="alert">{error}</small>}
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function Check({ label, checked, onChange }) {
  return (
    <label className="ad-check">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  )
}

// The heading of a builder step, with an optional button on the right.
export function StepHead({ step, heading, lead, children }) {
  return (
    <header className="cb-step-head">
      <div>
        <p className="ad-eyebrow">Step {step} of 5</p>
        <h1>{heading}</h1>
        {lead && <p className="ad-lead">{lead}</p>}
      </div>
      {children}
    </header>
  )
}

// A text box with an "Add" button next to it, for new sections and lessons.
export function AddRow({ placeholder, action, busy, onAdd }) {
  const [text, setText] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (!text.trim()) return
    if (await onAdd(text.trim())) setText('')
  }

  return (
    <form className="cb-add" onSubmit={submit}>
      <input value={text} onChange={(event) => setText(event.target.value)} placeholder={placeholder} aria-label={placeholder} maxLength={255} />
      <button type="submit" className="pill-button is-outline is-small" disabled={busy || !text.trim()}>
        <AdminIcon name="plus" size={16} />
        {action}
      </button>
    </form>
  )
}

// A link field with a button that uploads a file and fills in its link.
export function UploadField({ label, hint, value, onChange, accept, placeholder }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  async function pick(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return

    setUploading(true)
    setError('')
    try {
      const { url } = await instructorService.upload(file)
      onChange(url)
    } catch (requestError) {
      setError(messageOf(requestError, 'Could not upload this file.'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="ad-field">
      <span>{label}</span>
      <div className="cb-upload">
        <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder || 'https://…'} maxLength={255} aria-label={label} />
        <label className="pill-button is-outline is-small">
          <AdminIcon name="plus" size={16} />
          {uploading ? 'Uploading…' : 'Upload'}
          <input type="file" accept={accept} onChange={pick} disabled={uploading} className="visually-hidden" />
        </label>
      </div>
      {hint && <small>{hint}</small>}
      {error && <p className="ad-error" role="alert">{error}</p>}
    </div>
  )
}

export function FormError({ error }) {
  return error ? <p className="ad-error" role="alert">{error}</p> : null
}
