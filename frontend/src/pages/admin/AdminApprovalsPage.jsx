import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import { Badge, ListState, Notice, PageHead, Pager, Person, StatCard, Tabs } from '../../components/admin/ui'
import { adminService, messageOf } from '../../features/admin/adminService'
import { fetchOverview, selectOverview } from '../../features/admin/adminSlice'
import { count } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { shortDate } from '../../features/learning/format'

const empty = {
  pending: 'No pending requests. You are all caught up.',
  approved: 'No approved applications yet.',
  rejected: 'No rejected applications.',
  '': 'No instructor has applied yet.',
}

export default function AdminApprovalsPage() {
  const dispatch = useDispatch()
  const totals = useSelector(selectOverview)?.instructor_applications
  const [status, setStatus] = useState('pending')
  const [page, setPage] = useState(1)
  const [approving, setApproving] = useState(null)
  const [notice, setNotice] = useState(null)

  const list = useLoad(`${status}-${page}`, () => adminService.applications({ status, page }))
  const applications = list.data?.data || []

  async function approve(profile) {
    setApproving(profile.id)
    try {
      await adminService.approveApplication(profile.id)
      setNotice({ tone: 'good', text: `${profile.user.name} is approved and can now publish courses.` })
      list.reload()
      dispatch(fetchOverview())
    } catch (error) {
      setNotice({ tone: 'bad', text: messageOf(error, 'Could not approve this application.') })
    } finally {
      setApproving(null)
    }
  }

  return (
    <div className="ad-page">
      <PageHead
        eyebrow="Instructor Applications"
        heading="Instructor Approvals"
        lead="Review new instructor requests before they can publish courses."
      />

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {totals && (
        <section className="ad-stats is-three" aria-label="Application numbers">
          <StatCard label="Pending" icon="shield" value={count(totals.pending)} note="Waiting for a decision" />
          <StatCard label="Approved" icon="check" value={count(totals.approved)} />
          <StatCard label="Rejected" icon="block" value={count(totals.rejected)} />
        </section>
      )}

      <Tabs
        label="Application status"
        value={status}
        onChange={(value) => {
          setStatus(value)
          setPage(1)
        }}
        tabs={[
          { value: 'pending', label: 'Pending', count: totals?.pending },
          { value: 'approved', label: 'Approved', count: totals?.approved },
          { value: 'rejected', label: 'Rejected', count: totals?.rejected },
          { value: '', label: 'All' },
        ]}
      />

      <section className="ad-card is-table">
        {list.loading || list.error || applications.length === 0 ? (
          <ListState loading={list.loading} error={list.error} onRetry={list.reload} empty={empty[status]} />
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr><th>Applicant</th><th>Specialization</th><th>Experience</th><th>Applied</th><th>Status</th><th className="ad-actions-head">Actions</th></tr>
              </thead>
              <tbody>
                {applications.map((profile) => (
                  <tr key={profile.id}>
                    <td><Person name={profile.user.name} detail={profile.user.email} /></td>
                    <td>{profile.specialization || '–'}</td>
                    <td>{profile.experience_years != null ? `${profile.experience_years} years` : '–'}</td>
                    <td className="ad-nowrap">{shortDate(profile.submitted_at)}</td>
                    <td><Badge status={profile.approval_status} /></td>
                    <td>
                      <div className="ad-actions">
                        <Link to={`/admin/instructor-applications/${profile.id}`} className="pill-button is-outline is-small">
                          <AdminIcon name="eye" size={16} />
                          Review
                        </Link>
                        {profile.approval_status === 'pending' && (
                          <button type="button" className="pill-button is-small" disabled={approving === profile.id} onClick={() => approve(profile)}>
                            {approving === profile.id ? 'Approving…' : 'Approve'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!list.loading && <Pager list={list.data} noun="requests" onChange={setPage} />}
      </section>
    </div>
  )
}
