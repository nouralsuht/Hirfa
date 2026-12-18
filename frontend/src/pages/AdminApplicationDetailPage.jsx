import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api/axios'
import AppHeader from '../components/common/AppHeader'
import { DocumentList } from './InstructorApplicationPage'

export default function AdminApplicationDetailPage() {
  const { id } = useParams()
  const [profile, setProfile] = useState(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get(`/api/admin/instructor-applications/${id}`)
      .then(({ data }) => setProfile(data))
      .catch(() => setError('Could not load this application.'))
  }, [id])

  async function review(action) {
    setSaving(true)
    setError('')

    try {
      const details = action === 'reject' ? { rejection_reason: reason } : {}
      await api.post(`/api/admin/instructor-applications/${id}/${action}`, details)
      const { data } = await api.get(`/api/admin/instructor-applications/${id}`)
      setProfile(data)
    } catch (requestError) {
      setError(requestError.response?.data?.errors?.rejection_reason?.[0]
        || requestError.response?.data?.message
        || 'Could not save the review.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="app-page">
      <AppHeader />
      <main className="page-container content-page">
        <Link className="back-link" to="/admin/instructor-applications">← Applications</Link>
        {error && <p className="form-error" role="alert">{error}</p>}
        {!profile && !error && <p role="status">Loading application…</p>}
        {profile && <article className="detail-panel">
          <div className="page-title-row">
            <div><h1>{profile.user.name}</h1><p>{profile.user.email} · {profile.user.phone} · {profile.city}</p></div>
            <span className="status-tag">{profile.approval_status}</span>
          </div>
          <dl className="application-facts"><div><dt>Specialization</dt><dd>{profile.specialization}</dd></div><div><dt>Experience</dt><dd>{profile.experience_years} years</dd></div></dl>
          <section><h2>Biography</h2><p>{profile.bio}</p></section>
          <section><h2>Teaching experience</h2><p>{profile.teaching_experience}</p></section>
          {profile.portfolio_url && <p><a href={profile.portfolio_url} target="_blank" rel="noreferrer">View portfolio</a></p>}
          <section><h2>Supporting documents</h2><DocumentList documents={profile.documents} /></section>
          {profile.rejection_reason && <div className="review-note"><strong>Reviewer note</strong><p>{profile.rejection_reason}</p></div>}
          {profile.approval_status === 'pending' && <div className="review-actions">
            <button className="primary-button" type="button" disabled={saving} onClick={() => review('approve')}>Approve application</button>
            <label htmlFor="rejection-reason">Reason for rejection</label>
            <textarea id="rejection-reason" value={reason} onChange={(event) => setReason(event.target.value)} minLength={10} />
            <button className="outline-button" type="button" disabled={saving || reason.trim().length < 10} onClick={() => review('reject')}>Reject application</button>
          </div>}
        </article>}
      </main>
    </div>
  )
}
