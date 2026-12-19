import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import { Badge, Facts, ListState, Notice, Overlay, Person } from '../../components/admin/ui'
import { adminService, documentUrl, messageOf } from '../../features/admin/adminService'
import { fetchOverview } from '../../features/admin/adminSlice'
import { title } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { shortDate } from '../../features/learning/format'

const quickReasons = [
  'The portfolio is incomplete. Please add clear photos of finished work.',
  'We need more teaching or craft experience before approving this application.',
  'This craft is outside what Hirfa currently teaches.',
]

export default function AdminApprovalDetailPage() {
  const { id } = useParams()
  const dispatch = useDispatch()
  const details = useLoad(`application-${id}`, () => adminService.application(id))
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)
  const [dialogError, setDialogError] = useState('')

  const profile = details.data
  const reasonLength = reason.trim().length

  async function decide(action) {
    setBusy(true)
    setDialogError('')
    try {
      if (action === 'approve') await adminService.approveApplication(id)
      else await adminService.rejectApplication(id, reason.trim())

      setNotice({
        tone: 'good',
        text: action === 'approve' ? 'Instructor approved. They can now publish courses.' : 'Application rejected. The applicant will see your reason.',
      })
      setRejecting(false)
      setReason('')
      details.reload()
      dispatch(fetchOverview())
    } catch (error) {
      const text = messageOf(error, 'Could not save the decision.')
      if (action === 'reject') setDialogError(text)
      else setNotice({ tone: 'bad', text })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="ad-page is-narrow">
      <Link to="/admin/instructor-applications" className="ad-back">
        <AdminIcon name="arrowLeft" size={18} />
        Instructor Approvals
      </Link>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {!profile ? (
        <ListState loading={details.loading} error={details.error} onRetry={details.reload} />
      ) : (
        <article className="ad-card ad-application">
          <header className="ad-panel-top">
            <Person name={profile.user.name} detail={profile.user.email} />
            <Badge status={profile.approval_status} />
          </header>

          <Facts
            items={[
              ['Specialization', profile.specialization || '–'],
              ['Experience', profile.experience_years != null ? `${profile.experience_years} years` : '–'],
              ['Applied', shortDate(profile.submitted_at)],
              profile.user.phone && ['Phone', profile.user.phone],
              profile.city && ['City', profile.city],
              profile.approved_at && [profile.approval_status === 'approved' ? 'Approved' : 'Reviewed', shortDate(profile.approved_at)],
            ]}
          />

          {profile.bio && (
            <section>
              <h3>Full bio</h3>
              <p className="ad-prose">{profile.bio}</p>
            </section>
          )}

          {profile.teaching_experience && (
            <section>
              <h3>Teaching experience</h3>
              <p className="ad-prose">{profile.teaching_experience}</p>
            </section>
          )}

          <section>
            <h3>Portfolio and documents</h3>
            {profile.portfolio_url && (
              <a href={profile.portfolio_url} target="_blank" rel="noreferrer" className="ad-link">
                Open portfolio
                <AdminIcon name="external" size={16} />
              </a>
            )}
            {profile.documents?.length > 0 ? (
              <ul className="ad-documents">
                {profile.documents.map((document) => (
                  <li key={document.id}>
                    <AdminIcon name="file" />
                    <a href={documentUrl(document.id)} target="_blank" rel="noreferrer">{document.original_name}</a>
                    <span>{title(document.kind)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ad-muted">No documents were uploaded.</p>
            )}
          </section>

          {profile.rejection_reason && (
            <section className="ad-callout">
              <h3>Rejection reason</h3>
              <p className="ad-prose">{profile.rejection_reason}</p>
            </section>
          )}

          {profile.approval_status === 'pending' && (
            <footer className="ad-decision">
              <button type="button" className="pill-button is-outline" disabled={busy} onClick={() => setRejecting(true)}>Reject</button>
              <button type="button" className="pill-button" disabled={busy} onClick={() => decide('approve')}>
                {busy && !rejecting ? 'Approving…' : 'Approve instructor'}
              </button>
            </footer>
          )}
        </article>
      )}

      {rejecting && (
        <Overlay
          heading="Reject Instructor Request"
          onClose={() => setRejecting(false)}
          footer={
            <>
              <button type="button" className="pill-button is-outline" disabled={busy} onClick={() => setRejecting(false)}>Cancel</button>
              <button type="button" className="pill-button is-danger" disabled={busy || reasonLength < 10} onClick={() => decide('reject')}>
                {busy ? 'Saving…' : 'Confirm rejection'}
              </button>
            </>
          }
        >
          <p>Select or write a reason to share with the applicant.</p>
          <div className="ad-quick">
            {quickReasons.map((text) => (
              <button key={text} type="button" onClick={() => setReason(text)}>{text}</button>
            ))}
          </div>
          <label className="ad-field">
            <span>Rejection reason (at least 10 characters)</span>
            <textarea
              rows={4}
              maxLength={2000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Explain what needs to be updated before re-applying…"
            />
            <small>{reason.length} / 2000</small>
          </label>
          {dialogError && <p className="ad-error" role="alert">{dialogError}</p>}
        </Overlay>
      )}
    </div>
  )
}
