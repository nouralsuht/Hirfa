import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api/axios'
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
      .catch(() => setError('Could not load the application.'))
  }, [id])

  async function review(action) {
    setSaving(true)
    setError('')
    try {
      await api.post(`/api/admin/instructor-applications/${id}/${action}`, action === 'reject' ? { rejection_reason: reason } : {})
      const { data } = await api.get(`/api/admin/instructor-applications/${id}`)
      setProfile(data)
    } catch (requestError) {
      setError(requestError.response?.data?.errors?.rejection_reason?.[0] || requestError.response?.data?.message || 'Could not save the review.')
    } finally { setSaving(false) }
  }

  return <main className="content-page"><Link to="/admin/instructor-applications">← Applications</Link>{error && <p className="form-error" role="alert">{error}</p>}{!profile ? <p role="status">Loading application…</p> : <article className="content-card"><p className="eyebrow">{profile.approval_status}</p><h1>{profile.user.name}</h1><p>{profile.user.email} · {profile.user.phone} · {profile.city}</p><h2>{profile.specialization}</h2><p>{profile.experience_years} years of experience</p><h3>Biography</h3><p>{profile.bio}</p><h3>Teaching experience</h3><p>{profile.teaching_experience}</p>{profile.portfolio_url && <a href={profile.portfolio_url} target="_blank" rel="noreferrer">Portfolio</a>}<h3>Supporting documents</h3><DocumentList documents={profile.documents} />{profile.rejection_reason && <p>Rejection reason: {profile.rejection_reason}</p>}{profile.approval_status === 'pending' && <div className="review-actions"><button className="primary-button" disabled={saving} onClick={() => review('approve')}>Approve</button><label>Reason for rejection<textarea value={reason} onChange={(event) => setReason(event.target.value)} minLength={10} /></label><button disabled={saving || reason.trim().length < 10} onClick={() => review('reject')}>Reject application</button></div>}</article>}</main>
}
