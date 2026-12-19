import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import InstructorFilters from '../../components/instructor/InstructorFilters'
import { Badge, Facts, ListState, Overlay, PageHead, Pager, Person, StatCard } from '../../components/admin/ui'
import { count } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { usePages } from '../../features/admin/usePages'
import { instructorService } from '../../features/instructor/instructorService'
import { number, shortDate } from '../../features/learning/format'

// Every student of every course: the course list first, then the students of each course.
async function loadStudents() {
  const courses = await instructorService.courses()
  const lists = await Promise.all(courses.map((course) => instructorService.courseStudents(course.id)))

  return {
    courses,
    rows: lists
      .flatMap((list, index) => list.map((entry) => ({ ...entry, course: courses[index] })))
      .sort((a, b) => new Date(b.enrolled_at) - new Date(a.enrolled_at)),
  }
}

const submissionLabels = { submitted: 'Waiting for review', graded: 'Approved', rejected: 'Revision requested' }
const submissionTones = { submitted: 'pending', graded: 'approved', rejected: 'rejected' }

// The side panel with one student's work in one course.
function StudentPanel({ row, onClose }) {
  const details = useLoad(`student-${row.course.id}-${row.student.id}`, () => instructorService.courseStudent(row.course.id, row.student.id))
  const student = details.data

  return (
    <Overlay side eyebrow={row.course.title} heading={row.student.name} onClose={onClose}>
      {!student ? (
        <ListState loading={details.loading} error={details.error} onRetry={details.reload} />
      ) : (
        <>
          <Facts
            items={[
              ['Email', student.student.email],
              ['Joined', shortDate(student.enrolled_at)],
              ['Progress', `${student.progress.percent}%`],
              ['Lessons', `${student.progress.completed_lessons} of ${student.progress.total_lessons} done`],
              student.progress.required_quizzes > 0 && ['Required quizzes', `${student.progress.passed_quizzes} of ${student.progress.required_quizzes} passed`],
              student.progress.required_projects > 0 && ['Required projects', `${student.progress.approved_projects} of ${student.progress.required_projects} approved`],
            ]}
          />

          <section className="in-panel-part">
            <h3 className="ad-eyebrow">Quiz attempts</h3>
            {student.quiz_attempts.length === 0 ? (
              <p className="ad-muted">No quiz attempts yet.</p>
            ) : (
              <ul className="ad-queue">
                {student.quiz_attempts.map((attempt) => (
                  <li key={attempt.id}>
                    <div className="ad-two-lines">
                      <strong>{attempt.quiz.title}</strong>
                      <span>{shortDate(attempt.submitted_at || attempt.started_at)}</span>
                    </div>
                    <div>
                      {attempt.status === 'graded' && <Badge status={attempt.is_passed ? 'approved' : 'rejected'} label={`${number(attempt.score)}% · ${attempt.is_passed ? 'Passed' : 'Not passed'}`} />}
                      {attempt.status === 'submitted' && (
                        <Link to={`/instructor/grading/quiz-attempts/${attempt.id}`} className="pill-button is-small">Grade</Link>
                      )}
                      {attempt.status !== 'graded' && attempt.status !== 'submitted' && <Badge status="draft" label="In progress" />}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="in-panel-part">
            <h3 className="ad-eyebrow">Project stages</h3>
            {student.submissions.length === 0 ? (
              <p className="ad-muted">No project photos sent yet.</p>
            ) : (
              <ul className="ad-queue">
                {student.submissions.map((submission) => (
                  <li key={submission.id}>
                    <div className="ad-two-lines">
                      <strong>{submission.project.title}</strong>
                      <span>
                        Stage {submission.stage_number} of {submission.project.total_stages}
                        {submission.grade !== null && ` · grade ${number(submission.grade)}`}
                      </span>
                    </div>
                    <div>
                      {submission.status === 'submitted' ? (
                        <Link to={`/instructor/grading/submissions/${submission.id}`} className="pill-button is-small">Grade</Link>
                      ) : (
                        <Link to={`/instructor/grading/submissions/${submission.id}`} className="in-plain-link">
                          <Badge status={submissionTones[submission.status]} label={submissionLabels[submission.status]} />
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </Overlay>
  )
}

// All the students of the instructor, one row per student in a course.
export default function InstructorStudentsPage() {
  const [params, setParams] = useSearchParams()
  const list = useLoad('students', loadStudents)
  const [search, setSearch] = useState('')
  const courseId = params.get('course') || ''
  const [status, setStatus] = useState('')
  const [viewing, setViewing] = useState(null)

  const rows = list.data?.rows || []
  const courses = list.data?.courses || []

  const wanted = search.trim().toLowerCase()
  const shown = rows
    .filter((row) => !courseId || String(row.course.id) === courseId)
    .filter((row) => !status || row.status === status)
    .filter((row) => [row.student.name, row.student.email, row.course.title]
      .some((value) => value.toLowerCase().includes(wanted)))

  const people = new Set(rows.map((row) => row.student.id)).size
  const finished = rows.filter((row) => row.status === 'completed').length
  const average = rows.length ? Math.round(rows.reduce((sum, row) => sum + row.progress.percent, 0) / rows.length) : null

  const { visible, pages, setPage } = usePages(shown, `${status}|${search}|${courseId}`)

  return (
    <div className="ad-page">
      <PageHead eyebrow="Instructor Studio" heading="Students" lead="Everyone enrolled in your courses, with how far they are. Open a student to see their quizzes and project stages." />

      {!list.data ? (
        <ListState loading={list.loading} error={list.error} onRetry={list.reload} />
      ) : (
        <>
          <section className="ad-stats is-four" aria-label="Student numbers">
            <StatCard label="Students" icon="users" value={count(people)} note={`${count(rows.length)} ${rows.length === 1 ? 'enrollment' : 'enrollments'}`} />
            <StatCard label="Learning Now" icon="book" value={count(rows.length - finished)} note="Enrollments in progress" />
            <StatCard label="Completed" icon="check" value={count(finished)} note="Finished a course" />
            <StatCard label="Average Progress" icon="chart" value={average === null ? '—' : `${average}%`} note="Across all enrollments" />
          </section>

          <InstructorFilters
            label="Student filters"
            search={search}
            onSearch={setSearch}
            placeholder="Search students…"
            shown={shown.length}
            total={rows.length}
            noun="enrollments"
            onClear={() => { setSearch(''); setStatus(''); setParams({}) }}
          >
            <label className="ad-select">
              <span className="visually-hidden">Course</span>
              <select value={courseId} onChange={(event) => setParams(event.target.value ? { course: event.target.value } : {})}>
                <option value="">All Courses ({courses.length})</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.title}</option>
                ))}
              </select>
            </label>
            <label className="ad-select">
              <span className="visually-hidden">Status</span>
              <select value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
              </select>
            </label>
          </InstructorFilters>

          <section className="ad-card is-table">
            {shown.length === 0 ? (
              <ListState empty={rows.length === 0 ? 'No students have enrolled in your courses yet.' : 'No students match these filters.'} />
            ) : (
              <div className="ad-table-wrap">
                <table className="ad-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Course</th>
                      <th>Joined</th>
                      <th>Progress</th>
                      <th>Status</th>
                      <th className="ad-actions-head">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((row) => (
                      <tr key={`${row.student.id}-${row.course.id}`}>
                        <td><Person name={row.student.name} detail={row.student.email} /></td>
                        <td>{row.course.title}</td>
                        <td className="ad-nowrap">{shortDate(row.enrolled_at)}</td>
                        <td>
                          <div className="in-progress">
                            <span className="ad-bar"><span style={{ width: `${row.progress.percent}%` }} /></span>
                            <span className="ad-number">{row.progress.percent}%</span>
                          </div>
                        </td>
                        <td><Badge status={row.status} /></td>
                        <td>
                          <div className="ad-actions">
                            <button type="button" className="pill-button is-outline is-small" onClick={() => setViewing(row)}>View</button>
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

      {viewing && <StudentPanel row={viewing} onClose={() => setViewing(null)} />}
    </div>
  )
}
