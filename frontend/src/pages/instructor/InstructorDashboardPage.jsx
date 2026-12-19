import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import { Badge, ListState, Notice, Overlay, Person, StatCard } from '../../components/admin/ui'
import { priceLabel } from '../../components/landing/price'
import { Logo } from '../../components/site/SiteHeader'
import { messageOf } from '../../features/admin/adminService'
import { count, money } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { selectUser } from '../../features/auth/authSelectors'
import { logout } from '../../features/auth/authSlice'
import { instructorService } from '../../features/instructor/instructorService'
import { number, shortDate } from '../../features/learning/format'
import { submissionPhotoUrl } from '../../features/learning/learningService'
import '../../components/site/site.css'
import '../../components/student/student.css'
import '../../components/admin/admin.css'
import './instructor.css'

// The dialog where the instructor looks at one project stage and approves it
// or asks the student for a revision.
function ReviewDialog({ submissionId, onClose, onDone }) {
  const details = useLoad(`submission-${submissionId}`, () => instructorService.submission(submissionId))
  const [grade, setGrade] = useState('')
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  const submission = details.data
  const project = submission?.project

  async function decide(decision) {
    setBusy(decision)
    setError('')
    try {
      await instructorService.reviewSubmission(submissionId, {
        decision,
        grade: decision === 'approve' && grade !== '' ? Number(grade) : null,
        feedback: feedback.trim() || null,
      })
      onDone(decision === 'approve' ? `Stage approved for ${submission.student.name}.` : `Revision requested from ${submission.student.name}.`)
    } catch (requestError) {
      setError(messageOf(requestError, 'Could not save the review.'))
      setBusy('')
    }
  }

  return (
    <Overlay
      side
      eyebrow="Project review"
      heading={project ? `${project.title} · Stage ${submission.stage_number}` : 'Submission'}
      onClose={onClose}
      footer={submission && (
        <>
          <button type="button" className="pill-button is-outline" disabled={Boolean(busy) || !feedback.trim()} onClick={() => decide('revision')}>
            {busy === 'revision' ? 'Saving…' : 'Ask for revision'}
          </button>
          <button type="button" className="pill-button" disabled={Boolean(busy)} onClick={() => decide('approve')}>
            {busy === 'approve' ? 'Saving…' : 'Approve stage'}
          </button>
        </>
      )}
    >
      {!submission ? (
        <ListState loading={details.loading} error={details.error} onRetry={details.reload} />
      ) : (
        <>
          <div className="ad-panel-top">
            <Person name={submission.student.name} detail={`Submitted ${shortDate(submission.submitted_at)}`} />
            <span className="ad-chip">Stage {submission.stage_number} of {project.total_stages}</span>
          </div>

          <a href={submissionPhotoUrl(submission.id)} target="_blank" rel="noreferrer" className="in-photo">
            <img src={submissionPhotoUrl(submission.id)} alt={`Stage ${submission.stage_number} photo by ${submission.student.name}`} />
          </a>

          {submission.description && <p className="ad-prose">{submission.description}</p>}

          <label className="ad-field">
            <span>Grade (optional, out of {project.max_grade})</span>
            <input type="number" min="0" max={project.max_grade} step="any" value={grade} onChange={(event) => setGrade(event.target.value)} />
            {project.passing_grade != null && <small>Passing grade: {project.passing_grade}</small>}
          </label>

          <label className="ad-field">
            <span>Feedback for the student</span>
            <textarea rows={4} maxLength={5000} value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder="What went well, and what to fix…" />
            <small>Needed when you ask for a revision, so the student knows what to change.</small>
          </label>

          {error && <p className="ad-error" role="alert">{error}</p>}
        </>
      )}
    </Overlay>
  )
}

export default function InstructorDashboardPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector(selectUser)
  const signingOut = useSelector((state) => state.auth.isLoading)

  const dashboard = useLoad('dashboard', instructorService.dashboard)
  const submissions = useLoad('submissions', instructorService.submissions)
  const attempts = useLoad('attempts', instructorService.quizAttempts)

  const [reviewing, setReviewing] = useState(null)
  const [changing, setChanging] = useState(null)
  const [notice, setNotice] = useState(null)

  async function signOut() {
    const result = await dispatch(logout())
    if (logout.fulfilled.match(result)) navigate('/instructor/login', { replace: true })
  }

  async function togglePublished(course) {
    const publish = course.status !== 'published'
    setChanging(course.id)
    try {
      await (publish ? instructorService.publishCourse(course.id) : instructorService.unpublishCourse(course.id))
      setNotice({ tone: 'good', text: publish ? `"${course.title}" is published in the catalog.` : `"${course.title}" is hidden from the catalog. Enrolled students keep their access.` })
      dashboard.reload()
    } catch (error) {
      setNotice({ tone: 'bad', text: messageOf(error, 'Could not update this course.') })
    } finally {
      setChanging(null)
    }
  }

  function reviewed(text) {
    setReviewing(null)
    setNotice({ tone: 'good', text })
    submissions.reload()
    dashboard.reload()
  }

  const data = dashboard.data
  const stats = data?.stats
  const courses = data?.courses || []
  const mostStudents = Math.max(1, ...courses.map((course) => course.enrollments_count))
  const waiting = submissions.data?.data || []
  const toGrade = attempts.data?.data || []

  return (
    <div className="site admin instructor">
      <header className="site-nav st-nav">
        <div className="site-container site-nav-inner">
          <div className="site-nav-left">
            <Link to="/" className="logo" aria-label="Hirfa home">
              <Logo />
            </Link>
            <nav className="st-nav-links" aria-label="Main">
              <Link to="/instructor/dashboard" aria-current="page">Instructor Studio</Link>
              <Link to="/courses">Public Catalog</Link>
            </nav>
          </div>
          <div className="site-nav-actions">
            <span className="st-user">
              <span aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span>
              <strong>{user.name}</strong>
            </span>
            <button type="button" className="st-signout" onClick={signOut} disabled={signingOut}>
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>
      </header>

      <main className="ad-main">
        {!data ? (
          <ListState loading={dashboard.loading} error={dashboard.error} onRetry={dashboard.reload} />
        ) : (
          <div className="ad-page">
            <section className="ad-head">
              <div>
                <p className="ad-eyebrow">Instructor Studio</p>
                <h1>Welcome Back, {user.name}</h1>
                <p className="ad-lead">Track your enrollments, review student projects and manage which courses are published.</p>
              </div>
            </section>

            <Notice notice={notice} onClose={() => setNotice(null)} />

            <section className="ad-stats is-four" aria-label="Key numbers">
              <StatCard label="Total Students" icon="users" value={count(stats.learners)} note="Across all your courses" />
              <StatCard label="Courses" icon="book" value={count(stats.courses)} note={`${count(stats.published_courses)} published · ${count(stats.courses - stats.published_courses)} not published`} />
              <StatCard label="Sales" icon="card" value={money(stats.sales_total)} note="Completed payments" />
              <StatCard label="Average Rating" icon="check" value={stats.average_rating ? number(stats.average_rating) : '–'} note={stats.average_rating ? 'Across your course reviews' : 'No reviews yet'} />
            </section>

            <section className="ad-grid is-halves">
              <article className="ad-card">
                <div className="ad-card-head">
                  <div>
                    <h2>Students by Course</h2>
                    <p>Enrollments in each of your courses</p>
                  </div>
                </div>
                {courses.length === 0 ? (
                  <p className="ad-muted">You have no courses yet.</p>
                ) : (
                  <ul className="ad-bars">
                    {courses.map((course) => (
                      <li key={course.id}>
                        <div>
                          <span>{course.title}</span>
                          <strong>{count(course.enrollments_count)}</strong>
                        </div>
                        <span className="ad-bar"><span style={{ width: `${(course.enrollments_count / mostStudents) * 100}%` }} /></span>
                      </li>
                    ))}
                  </ul>
                )}
              </article>

              <article className="ad-card">
                <div className="ad-card-head">
                  <div>
                    <h2>Waiting for You</h2>
                    <p>Student work that needs your review</p>
                  </div>
                </div>
                <ul className="in-waiting">
                  <li>
                    <AdminIcon name="file" size={24} />
                    <strong>{count(stats.pending_submissions)}</strong>
                    <span>Project {stats.pending_submissions === 1 ? 'stage' : 'stages'} to review</span>
                  </li>
                  <li>
                    <AdminIcon name="edit" size={24} />
                    <strong>{count(stats.quizzes_to_grade)}</strong>
                    <span>Quiz {stats.quizzes_to_grade === 1 ? 'attempt' : 'attempts'} with written answers to grade</span>
                  </li>
                </ul>
              </article>
            </section>

            <section className="ad-card is-table">
              <div className="ad-card-head">
                <div>
                  <h2>Your Courses</h2>
                  <p>Students, rating and catalog status of each course</p>
                </div>
              </div>
              {courses.length === 0 ? (
                <p className="ad-muted">You have no courses yet.</p>
              ) : (
                <div className="ad-table-wrap">
                  <table className="ad-table">
                    <thead>
                      <tr><th>Course</th><th>Students</th><th>Rating</th><th>Price</th><th>Status</th><th className="ad-actions-head">Actions</th></tr>
                    </thead>
                    <tbody>
                      {courses.map((course) => (
                        <tr key={course.id}>
                          <td><strong>{course.title}</strong></td>
                          <td className="ad-number">{count(course.enrollments_count)}</td>
                          <td className="ad-number">{course.reviews_avg_course_rating ? `${number(course.reviews_avg_course_rating)} ★` : '–'}</td>
                          <td className="ad-number">{priceLabel(course.price)}</td>
                          <td><Badge status={course.status} /></td>
                          <td>
                            <div className="ad-actions">
                              {course.status === 'published' && (
                                <Link to={`/courses/${course.id}`} className="pill-button is-outline is-small">View page</Link>
                              )}
                              {course.status !== 'archived' && (
                                <button type="button" className={`pill-button is-small${course.status === 'published' ? ' is-outline' : ''}`} disabled={changing === course.id} onClick={() => togglePublished(course)}>
                                  {changing === course.id ? 'Saving…' : course.status === 'published' ? 'Unpublish' : 'Publish'}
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
            </section>

            <section className="ad-grid is-halves">
              <article className="ad-card">
                <div className="ad-card-head">
                  <div>
                    <h2>Pending Submissions to Grade</h2>
                    <p>Project stages your students sent in, oldest first</p>
                  </div>
                  <span className="ad-chip is-strong">{count(stats.pending_submissions)} Pending</span>
                </div>
                {submissions.loading || submissions.error ? (
                  <ListState loading={submissions.loading} error={submissions.error} onRetry={submissions.reload} />
                ) : waiting.length === 0 ? (
                  <p className="ad-muted">Nothing to grade. You are all caught up.</p>
                ) : (
                  <ul className="ad-queue">
                    {waiting.map((submission) => (
                      <li key={submission.id}>
                        <Person
                          name={submission.student.name}
                          detail={`${submission.project.title} (Stage ${submission.stage_number}) · ${shortDate(submission.submitted_at)}`}
                        />
                        <div>
                          <button type="button" className="pill-button is-small" onClick={() => setReviewing(submission.id)}>Grade Now</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </article>

              <article className="ad-card">
                <div className="ad-card-head">
                  <div>
                    <h2>Recent Enrollments</h2>
                    <p>The latest students who joined your courses</p>
                  </div>
                </div>
                {data.recent_enrollments.length === 0 ? (
                  <p className="ad-muted">No students have enrolled yet.</p>
                ) : (
                  <ul className="ad-queue">
                    {data.recent_enrollments.map((enrollment) => (
                      <li key={enrollment.id}>
                        <Person name={enrollment.student?.name || 'Student'} detail={enrollment.course?.title} />
                        <span className="ad-muted">{shortDate(enrollment.enrolled_at)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            </section>

            {toGrade.length > 0 && (
              <section className="ad-card">
                <div className="ad-card-head">
                  <div>
                    <h2>Quizzes to Grade</h2>
                    <p>Attempts with written answers that wait for your grade</p>
                  </div>
                  <span className="ad-chip is-strong">{count(stats.quizzes_to_grade)} Pending</span>
                </div>
                <ul className="ad-queue">
                  {toGrade.map((attempt) => (
                    <li key={attempt.id}>
                      <Person name={attempt.student.name} detail={`${attempt.quiz.title} · ${attempt.quiz.course?.title}`} />
                      <span className="ad-muted">{shortDate(attempt.submitted_at)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </main>

      {reviewing && <ReviewDialog submissionId={reviewing} onClose={() => setReviewing(null)} onDone={reviewed} />}
    </div>
  )
}
