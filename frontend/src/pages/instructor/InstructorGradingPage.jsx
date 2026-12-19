import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import InstructorFilters from '../../components/instructor/InstructorFilters'
import { Badge, ListState, Notice, PageHead, Pager, Person, StatCard } from '../../components/admin/ui'
import { count } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { usePages } from '../../features/admin/usePages'
import { instructorService } from '../../features/instructor/instructorService'
import { number } from '../../features/learning/format'

const statusLabels = { needs_grading: 'Needs Grading', graded: 'Graded', no_work: 'No work yet' }
const statusTones = { needs_grading: 'pending', graded: 'approved', no_work: 'draft' }

const percent = (value) => (value === null ? '—' : `${number(value)}%`)

// The gradebook: one row per student in a course, with the quiz and project
// grades. A row with work waiting opens its grading page, the others the students page.
export default function InstructorGradingPage() {
  const location = useLocation()
  const book = useLoad('gradebook', instructorService.gradebook)
  const [search, setSearch] = useState('')
  const [courseId, setCourseId] = useState('')
  const [status, setStatus] = useState('')
  // "projects" or "quizzes": only the students whose work of that kind waits for a grade.
  // The "Grade" buttons of the Projects and Quizzes pages open this page with it set.
  const [params, setParams] = useSearchParams()
  const work = ['projects', 'quizzes'].includes(params.get('work')) ? params.get('work') : ''
  const [notice, setNotice] = useState(location.state?.notice || null)

  const rows = book.data?.rows || []
  const stats = book.data?.stats
  const courses = [...new Map(rows.map((row) => [row.course.id, row.course])).values()]

  const wanted = search.trim().toLowerCase()
  const shown = rows
    .filter((row) => !courseId || String(row.course.id) === courseId)
    .filter((row) => !status || row.status === status)
    .filter((row) => !work || (work === 'projects' ? row.pending_submission : row.pending_attempt))
    .filter((row) => [row.student.name, row.student.email, row.course.title]
      .some((value) => value.toLowerCase().includes(wanted)))

  const { visible, pages, setPage } = usePages(shown, `${status}|${search}|${courseId}|${work}`)

  return (
    <div className="ad-page">
      <PageHead eyebrow="Instructor Studio" heading="Grading & Gradebook" lead="View all student grades across quizzes and studio projects, and open the work that waits for you.">
        {stats?.needs_grading > 0 && (
          <span className="ad-chip is-strong">{count(stats.needs_grading)} Pending {stats.needs_grading === 1 ? 'Review' : 'Reviews'}</span>
        )}
      </PageHead>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {!book.data ? (
        <ListState loading={book.loading} error={book.error} onRetry={book.reload} />
      ) : (
        <>
          <section className="ad-stats is-three" aria-label="Grading numbers">
            <StatCard label="Needs Grading" icon="review" value={count(stats.needs_grading)} note="Project stages and written quiz answers" />
            <StatCard label="Class Average" icon="chart" value={percent(stats.class_average)} note="Across all graded students" />
            <StatCard label="Graded This Week" icon="check" value={count(stats.graded_this_week)} note="In the last 7 days" />
          </section>

          <InstructorFilters
            label="Grading filters"
            search={search}
            onSearch={setSearch}
            placeholder="Search students…"
            shown={shown.length}
            total={rows.length}
            noun="enrollments"
            onClear={() => { setSearch(''); setCourseId(''); setStatus(''); setParams({}) }}
          >
            <label className="ad-select">
              <span className="visually-hidden">Course</span>
              <select value={courseId} onChange={(event) => setCourseId(event.target.value)}>
                <option value="">All Courses ({courses.length})</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.title}</option>
                ))}
              </select>
            </label>
            <label className="ad-select">
              <span className="visually-hidden">Work to grade</span>
              <select value={work} onChange={(event) => setParams(event.target.value ? { work: event.target.value } : {})}>
                <option value="">All Work</option>
                <option value="projects">Projects to grade</option>
                <option value="quizzes">Quizzes to grade</option>
              </select>
            </label>
            <label className="ad-select">
              <span className="visually-hidden">Status</span>
              <select value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="">All Statuses</option>
                <option value="needs_grading">Needs Grading</option>
                <option value="graded">Graded</option>
                <option value="no_work">No work yet</option>
              </select>
            </label>
          </InstructorFilters>

          <section className="ad-card is-table">
            {shown.length === 0 ? (
              <ListState empty={rows.length === 0 ? 'No students have enrolled in your courses yet.' : work === 'projects' ? 'No project photos wait for a grade.' : work === 'quizzes' ? 'No quiz answers wait for a grade.' : 'No students match these filters.'} />
            ) : (
              <div className="ad-table-wrap">
                <table className="ad-table gr-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Course</th>
                      <th>Quiz Grade</th>
                      <th>Project Grade</th>
                      <th>Overall Grade</th>
                      <th>Status</th>
                      <th className="ad-actions-head">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((row) => (
                      <tr key={`${row.student.id}-${row.course.id}`}>
                        <td><Person name={row.student.name} detail={row.student.email} /></td>
                        <td>{row.course.title}</td>
                        <td className="ad-number">
                          {row.pending_attempt ? <span className="ad-muted">Answers to grade</span> : percent(row.quiz_score)}
                        </td>
                        <td className="ad-number">
                          {row.pending_submission ? <span className="ad-muted">Stage {row.pending_submission.stage_number} submitted</span> : percent(row.project_score)}
                        </td>
                        <td className="ad-number"><strong>{percent(row.overall_score)}</strong></td>
                        <td><Badge status={statusTones[row.status]} label={statusLabels[row.status]} /></td>
                        <td>
                          <div className="ad-actions">
                            {row.pending_submission && (
                              <Link to={`/instructor/grading/submissions/${row.pending_submission.id}`} className="pill-button is-small">Grade</Link>
                            )}
                            {row.pending_attempt && (
                              <Link to={`/instructor/grading/quiz-attempts/${row.pending_attempt.id}`} className={`pill-button is-small${row.pending_submission ? ' is-outline' : ''}`}>Grade quiz</Link>
                            )}
                            {row.status !== 'needs_grading' && (
                              <Link to={`/instructor/students?course_id=${row.course.id}`} className="pill-button is-outline is-small">View</Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pager list={pages} noun="students" onChange={setPage} />
          </section>
        </>
      )}
    </div>
  )
}
