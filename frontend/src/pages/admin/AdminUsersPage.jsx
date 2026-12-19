import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import { Badge, Confirm, Facts, ListState, Notice, Overlay, PageHead, Pager, Person, SearchBox, StatCard, Tabs } from '../../components/admin/ui'
import { adminService, messageOf } from '../../features/admin/adminService'
import { fetchOverview, selectOverview } from '../../features/admin/adminSlice'
import { count, money, title } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { shortDate } from '../../features/learning/format'

// The side panel with one account's details.
function UserPanel({ userId, busy, onClose, onChange }) {
  const details = useLoad(`user-${userId}`, () => adminService.user(userId))
  const data = details.data
  const user = data?.user
  const profile = user?.instructor_profile

  return (
    <Overlay
      side
      eyebrow="Account"
      heading={user?.name || 'User details'}
      onClose={onClose}
      footer={user && user.role !== 'admin' && (
        user.status === 'suspended' ? (
          <button type="button" className="pill-button" disabled={busy} onClick={() => onChange(user, 'reactivate')}>Reactivate account</button>
        ) : (
          <>
            {/* A pending instructor can be let in directly, without the application review */}
            {user.status === 'pending' && (
              <button type="button" className="pill-button" disabled={busy} onClick={() => onChange(user, 'reactivate')}>Activate account</button>
            )}
            <button type="button" className="pill-button is-danger" disabled={busy} onClick={() => onChange(user, 'suspend')}>Suspend account</button>
          </>
        )
      )}
    >
      {!user ? (
        <ListState loading={details.loading} error={details.error} onRetry={details.reload} />
      ) : (
        <>
          <div className="ad-panel-top">
            <Person name={user.name} detail={user.email} />
            <Badge status={user.status} />
          </div>
          <Facts
            items={[
              ['Role', title(user.role)],
              ['Joined', shortDate(user.created_at)],
              user.phone && ['Phone', user.phone],
              ['Courses enrolled', count(data.enrollments_count)],
              ['Courses completed', count(data.completed_courses_count)],
              ['Total paid', money(data.total_paid)],
              user.role === 'instructor' && ['Courses taught', count(data.courses_count)],
            ]}
          />
          {profile && (
            <>
              <h3>Instructor profile</h3>
              <Facts
                items={[
                  ['Specialization', profile.specialization || '–'],
                  ['Experience', profile.experience_years != null ? `${profile.experience_years} years` : '–'],
                  ['Application', <Badge key="status" status={profile.approval_status} />],
                ]}
              />
              {profile.bio && <p className="ad-prose">{profile.bio}</p>}
              {profile.submitted_at && (
                <Link to={`/admin/instructor-applications/${profile.id}`} className="ad-link">Open the application</Link>
              )}
            </>
          )}
        </>
      )}
    </Overlay>
  )
}

// role: leave empty for the Users page; "instructor" makes it the Instructors page.
export default function AdminUsersPage({ role: fixedRole = '' }) {
  const dispatch = useDispatch()
  const overview = useSelector(selectOverview)
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState(null)
  const [asking, setAsking] = useState(null) // the user about to be suspended
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)

  const filters = { search, role: fixedRole || role, status, page }
  const list = useLoad(JSON.stringify(filters), () => adminService.users(filters))
  const users = list.data?.data || []
  const totals = overview?.users
  const noun = fixedRole ? 'instructors' : 'users'

  function filter(change) {
    change()
    setPage(1)
  }

  async function change(user, action) {
    if (action === 'suspend' && asking?.id !== user.id) {
      setAsking(user)
      return
    }

    setBusy(true)
    try {
      await (action === 'suspend' ? adminService.suspendUser(user.id) : adminService.reactivateUser(user.id))
      const done = action === 'suspend'
        ? `${user.name} is suspended and signed out.`
        : user.status === 'pending' ? `${user.name} is active and can open the instructor dashboard.` : `${user.name} can use Hirfa again.`
      setNotice({ tone: 'good', text: done })
      setOpenId(null)
      list.reload()
      dispatch(fetchOverview())
    } catch (error) {
      setNotice({ tone: 'bad', text: messageOf(error, 'Could not update this account.') })
    } finally {
      setBusy(false)
      setAsking(null)
    }
  }

  return (
    <div className="ad-page">
      {fixedRole ? (
        <PageHead
          eyebrow={`Artisan Studios${totals ? ` · ${count(totals.instructors)} Instructors` : ''}`}
          heading="Instructors Management"
          lead="See every instructor account, open their profile, and suspend or reactivate access."
        >
          <Link to="/admin/instructor-applications" className="pill-button">
            <AdminIcon name="shield" size={18} />
            Review applications
          </Link>
        </PageHead>
      ) : (
        <PageHead
          eyebrow={`Community Directory${totals ? ` · ${count(totals.total)} Accounts` : ''}`}
          heading="Users Management"
          lead="Search, filter and moderate students, craft instructors and administrators."
        />
      )}

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {fixedRole && overview && (
        <section className="ad-stats is-three" aria-label="Instructor numbers">
          <StatCard label="Total Instructors" icon="palette" value={count(totals.instructors)} />
          <StatCard label="Approved" icon="check" value={count(overview.instructor_applications.approved)} note="Can publish courses" />
          <StatCard label="Pending Approvals" icon="shield" value={count(overview.instructor_applications.pending)} note="Waiting for a portfolio review" />
        </section>
      )}

      {!fixedRole && (
        <Tabs
          label="Role"
          value={role}
          onChange={(value) => filter(() => setRole(value))}
          tabs={[
            { value: '', label: 'All Users', count: totals?.total },
            { value: 'student', label: 'Students', count: totals?.students },
            { value: 'instructor', label: 'Instructors', count: totals?.instructors },
            { value: 'admin', label: 'Admins', count: totals ? totals.total - totals.students - totals.instructors : null },
          ]}
        />
      )}

      <section className="ad-toolbar">
        <SearchBox value={search} onSearch={(value) => filter(() => setSearch(value))} placeholder="Search by name or email…" />
        <label className="ad-select">
          <span className="visually-hidden">Filter by status</span>
          <select value={status} onChange={(event) => filter(() => setStatus(event.target.value))}>
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
          </select>
        </label>
      </section>

      <section className="ad-card is-table">
        {list.loading || list.error || users.length === 0 ? (
          <ListState loading={list.loading} error={list.error} onRetry={list.reload} empty={`No ${noun} match these filters.`} />
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th className="ad-actions-head">Actions</th></tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td><Person name={user.name} detail={user.email} /></td>
                    <td>{title(user.role)}</td>
                    <td><Badge status={user.status} /></td>
                    <td className="ad-nowrap">{shortDate(user.created_at)}</td>
                    <td>
                      <div className="ad-actions">
                        <button type="button" className="ad-icon-button" onClick={() => setOpenId(user.id)} aria-label={`View ${user.name}`} title="View">
                          <AdminIcon name="eye" />
                        </button>
                        {user.role !== 'admin' && (user.status === 'suspended' ? (
                          <button type="button" className="ad-icon-button is-good" disabled={busy} onClick={() => change(user, 'reactivate')} aria-label={`Reactivate ${user.name}`} title="Reactivate">
                            <AdminIcon name="check" />
                          </button>
                        ) : (
                          <>
                            {user.status === 'pending' && (
                              <button type="button" className="ad-icon-button is-good" disabled={busy} onClick={() => change(user, 'reactivate')} aria-label={`Activate ${user.name}`} title="Activate">
                                <AdminIcon name="check" />
                              </button>
                            )}
                            <button type="button" className="ad-icon-button is-bad" disabled={busy} onClick={() => change(user, 'suspend')} aria-label={`Suspend ${user.name}`} title="Suspend">
                              <AdminIcon name="block" />
                            </button>
                          </>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!list.loading && <Pager list={list.data} noun={noun} onChange={setPage} />}
      </section>

      {openId && !asking && <UserPanel userId={openId} busy={busy} onClose={() => setOpenId(null)} onChange={change} />}

      {asking && (
        <Confirm
          danger
          heading="Suspend this account?"
          text={`${asking.name} will be signed out and cannot use Hirfa until the account is reactivated. Their courses, progress and certificates are kept.`}
          action="Suspend account"
          busy={busy}
          onConfirm={() => change(asking, 'suspend')}
          onClose={() => setAsking(null)}
        />
      )}
    </div>
  )
}
