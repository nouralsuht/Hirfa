import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import { Badge, ListState, Notice, PageHead, Person, StatCard } from '../../components/admin/ui'
import { adminService, messageOf } from '../../features/admin/adminService'
import { fetchOverview, selectOverviewState } from '../../features/admin/adminSlice'
import { count, money, share, title } from '../../features/admin/format'
import { shortDate } from '../../features/learning/format'

// A ring split into parts. parts: [{ label, value, color }]
function Donut({ parts, total }) {
  const length = 2 * Math.PI * 42
  // Each arc starts where the ones before it end.
  const arcs = parts.map((part, index) => ({
    ...part,
    dash: total ? (part.value / total) * length : 0,
    start: total ? (parts.slice(0, index).reduce((sum, earlier) => sum + earlier.value, 0) / total) * length : 0,
  }))

  return (
    <svg viewBox="0 0 120 120" className="ad-donut" role="img" aria-label={parts.map((part) => `${part.label}: ${part.value}`).join(', ')}>
      <circle cx="60" cy="60" r="42" fill="none" stroke="#e8ddd1" strokeWidth="16" />
      {arcs.filter((arc) => arc.dash > 0).map((arc) => (
        <circle
          key={arc.label}
          cx="60" cy="60" r="42" fill="none"
          stroke={arc.color} strokeWidth="16"
          strokeDasharray={`${arc.dash} ${length - arc.dash}`} strokeDashoffset={-arc.start}
          transform="rotate(-90 60 60)"
        />
      ))}
      <text x="60" y="58" textAnchor="middle" className="ad-donut-number">{count(total)}</text>
      <text x="60" y="74" textAnchor="middle" className="ad-donut-label">users</text>
    </svg>
  )
}

// Horizontal bars. rows: [{ id, label, detail, value }]
function Bars({ rows, empty }) {
  const top = Math.max(1, ...rows.map((row) => row.value))
  if (rows.length === 0) return <p className="ad-muted">{empty}</p>

  return (
    <ul className="ad-bars">
      {rows.map((row) => (
        <li key={row.id}>
          <div>
            <span>
              {row.label}
              {row.detail && <small>{row.detail}</small>}
            </span>
            <strong>{count(row.value)}</strong>
          </div>
          <span className="ad-bar"><span style={{ width: `${(row.value / top) * 100}%` }} /></span>
        </li>
      ))}
    </ul>
  )
}

export default function AdminDashboardPage() {
  const dispatch = useDispatch()
  const { overview, isLoading, error } = useSelector(selectOverviewState)
  const [approving, setApproving] = useState(null)
  const [notice, setNotice] = useState(null)

  async function approve(profile) {
    setApproving(profile.id)
    try {
      await adminService.approveApplication(profile.id)
      setNotice({ tone: 'good', text: `${profile.user.name} is approved and can now publish courses.` })
      dispatch(fetchOverview())
    } catch (requestError) {
      setNotice({ tone: 'bad', text: messageOf(requestError, 'Could not approve this application.') })
    } finally {
      setApproving(null)
    }
  }

  if (!overview) {
    return <ListState loading={isLoading || !error} error={error} onRetry={() => dispatch(fetchOverview())} />
  }

  const { users, courses, enrollments, instructor_applications: applications } = overview
  const admins = Math.max(0, users.total - users.students - users.instructors)
  const roles = [
    { label: 'Students', value: users.students, color: '#a66032' },
    { label: 'Instructors', value: users.instructors, color: '#3b281b' },
    { label: 'Admins', value: admins, color: '#bba38d' },
  ]

  return (
    <div className="ad-page">
      <PageHead
        eyebrow="Hirfa Admin · Platform Operations"
        heading="Platform Admin Dashboard"
        lead="Monitor community growth, course revenue, recent payments and instructor applications."
      >
        <Link to="/admin/instructor-applications" className="pill-button">
          <AdminIcon name="shield" size={18} />
          Review Queue ({applications.pending})
        </Link>
      </PageHead>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <section className="ad-stats is-five" aria-label="Key numbers">
        <StatCard label="Total Users" icon="users" value={count(users.total)} note={`${count(users.suspended)} suspended`} />
        <StatCard label="Students" icon="school" value={count(users.students)} note={`${share(users.students, users.total)} of all users`} />
        <StatCard label="Instructors" icon="palette" value={count(users.instructors)} note={`${count(applications.pending)} pending approval`} />
        <StatCard label="Total Revenue" icon="card" value={money(overview.revenue)} note="Completed payments" />
        <StatCard label="Enrollments" icon="library" value={count(enrollments.total)} note={`${count(enrollments.completed)} completed · ${count(enrollments.certificates)} certificates`} />
      </section>

      <section className="ad-grid" aria-label="Platform numbers">
        <article className="ad-card is-wide">
          <div className="ad-card-head">
            <div>
              <h2>Popular Crafts</h2>
              <p>Categories by student enrollments</p>
            </div>
            <span className="ad-chip">{count(courses.total)} courses</span>
          </div>
          <Bars
            empty="No enrollments yet."
            rows={overview.popular_categories.map((category) => ({ id: category.id, label: category.name, value: category.enrollments_count }))}
          />
          <ul className="ad-split">
            <li><strong>{count(courses.published)}</strong> Published</li>
            <li><strong>{count(courses.draft)}</strong> Draft</li>
            <li><strong>{count(courses.archived)}</strong> Archived</li>
          </ul>
        </article>

        <article className="ad-card">
          <div className="ad-card-head">
            <div>
              <h2>Users by Role</h2>
              <p>Account breakdown</p>
            </div>
          </div>
          <Donut parts={roles} total={users.total} />
          <ul className="ad-legend">
            {roles.map((role) => (
              <li key={role.label}>
                <span style={{ background: role.color }} />
                {role.label}
                <strong>{count(role.value)} ({share(role.value, users.total)})</strong>
              </li>
            ))}
          </ul>
        </article>

        <article className="ad-card">
          <div className="ad-card-head">
            <div>
              <h2>Top Courses</h2>
              <p>By student enrollments</p>
            </div>
          </div>
          <Bars
            empty="No courses yet."
            rows={overview.popular_courses.map((course) => ({ id: course.id, label: course.title, detail: course.instructor?.name, value: course.enrollments_count }))}
          />
        </article>
      </section>

      <section className="ad-grid is-halves">
        <article className="ad-card is-table">
          <div className="ad-card-head">
            <div>
              <h2>Recent Payments</h2>
              <p>Latest course purchases</p>
            </div>
            <Link to="/admin/payments" className="ad-link">View all payments</Link>
          </div>
          {overview.recent_payments.length === 0 ? (
            <p className="ad-muted">No payments yet.</p>
          ) : (
            <div className="ad-table-wrap">
              <table className="ad-table">
                <thead>
                  <tr><th>Student</th><th>Course</th><th>Amount</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {overview.recent_payments.map((payment) => (
                    <tr key={payment.id}>
                      <td><Person name={payment.student?.name || 'Deleted user'} detail={payment.student?.email} /></td>
                      <td>
                        <div className="ad-two-lines">
                          <strong>{payment.course?.title || '–'}</strong>
                          <span>{shortDate(payment.paid_at || payment.created_at)}</span>
                        </div>
                      </td>
                      <td className="ad-number">{money(payment.amount, payment.currency)}</td>
                      <td><Badge status={payment.status} label={payment.status === 'completed' ? 'Paid' : undefined} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="ad-card">
          <div className="ad-card-head">
            <div>
              <h2>Pending Instructor Approvals</h2>
              <p>Check portfolios and credentials before they can publish</p>
            </div>
            <span className="ad-chip is-strong">{applications.pending}</span>
          </div>
          {overview.pending_applications.length === 0 ? (
            <p className="ad-muted">No pending requests. You are all caught up.</p>
          ) : (
            <ul className="ad-queue">
              {overview.pending_applications.map((profile) => (
                <li key={profile.id}>
                  <Person name={profile.user.name} detail={`${profile.specialization} · ${shortDate(profile.submitted_at)}`} />
                  <div>
                    <Link to={`/admin/instructor-applications/${profile.id}`} className="pill-button is-outline is-small">Review</Link>
                    <button type="button" className="pill-button is-small" disabled={approving === profile.id} onClick={() => approve(profile)}>
                      {approving === profile.id ? 'Approving…' : 'Approve'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>

      <section className="ad-grid is-halves">
        <article className="ad-card">
          <div className="ad-card-head">
            <div>
              <h2>New Accounts</h2>
              <p>The five latest sign-ups</p>
            </div>
            <Link to="/admin/users" className="ad-link">All users</Link>
          </div>
          <ul className="ad-queue">
            {overview.recent_users.map((user) => (
              <li key={user.id}>
                <Person name={user.name} detail={shortDate(user.created_at)} />
                <Badge status="plain" label={title(user.role)} />
              </li>
            ))}
          </ul>
        </article>

        <article className="ad-card">
          <div className="ad-card-head">
            <div>
              <h2>Recent Enrollments</h2>
              <p>Students who just joined a course</p>
            </div>
          </div>
          {overview.recent_enrollments.length === 0 ? (
            <p className="ad-muted">No enrollments yet.</p>
          ) : (
            <ul className="ad-queue">
              {overview.recent_enrollments.map((enrollment) => (
                <li key={enrollment.id}>
                  <Person name={enrollment.student?.name || 'Deleted user'} detail={enrollment.course?.title} />
                  <span className="ad-muted">{shortDate(enrollment.enrolled_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </div>
  )
}
