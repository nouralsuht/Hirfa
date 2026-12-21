import { useState } from 'react'
import { Link } from 'react-router-dom'
import InstructorFilters from '../../components/instructor/InstructorFilters'
import { Badge, Facts, ListState, Overlay, PageHead, Pager, Person, StatCard } from '../../components/admin/ui'
import { count } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { instructorService } from '../../features/instructor/instructorService'
import { useInstructorListParams } from '../../features/instructor/useInstructorListParams'
import { number, shortDate } from '../../features/learning/format'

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
  const filters = useInstructorListParams()
  const list = useLoad(`students-${filters.params}`, () => instructorService.studentList(Object.fromEntries(filters.params)))
  const [viewing, setViewing] = useState(null)

  const response = list.loading ? null : list.data
  const rows = response?.items.data || []
  const courses = response?.courses || []
  const summary = response?.summary
  const search = filters.get('search')
  const courseId = filters.get('course') || filters.get('course_id')
  const status = filters.get('status')
  const sort = filters.get('sort', 'recent')

  return (
    <div className="ad-page">
      <PageHead eyebrow="Instructor Studio" heading="Students" lead="Everyone enrolled in your courses, with how far they are. Open a student to see their quizzes and project stages." />

      {!response ? (
        <ListState loading={list.loading} error={list.error} onRetry={list.reload} />
      ) : (
        <>
          <section className="ad-stats is-four" aria-label="Student numbers">
            <StatCard label="Students" icon="users" value={count(summary.people)} note={`${count(summary.enrollments)} enrollments`} />
            <StatCard label="Learning Now" icon="book" value={count(summary.active)} note="Enrollments in progress" />
            <StatCard label="Completed" icon="check" value={count(summary.completed)} note="Finished a course" />
            <StatCard label="Courses" icon="chart" value={count(summary.courses)} note="With enrolled students" />
          </section>

          <InstructorFilters
            label="Student filters"
            search={search}
            onSearch={(value) => filters.set('search', value)}
            placeholder="Search students…"
            shown={response.items.total}
            total={summary.enrollments}
            noun="enrollments"
            onClear={filters.clear}
            debounce
            perPage={filters.get('per_page', '10')}
            onPerPageChange={(value) => filters.set('per_page', value)}
          >
            <label className="ad-select">
              <span className="visually-hidden">Course</span>
              <select value={courseId} onChange={(event) => filters.set('course_id', event.target.value)}>
                <option value="">All Courses ({courses.length})</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.title}</option>
                ))}
              </select>
            </label>
            <label className="ad-select">
              <span className="visually-hidden">Status</span>
              <select value={status} onChange={(event) => filters.set('status', event.target.value)}>
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
              </select>
            </label>
            <label className="ad-select">
              <span className="visually-hidden">Sort students</span>
              <select value={sort} onChange={(event) => filters.set('sort', event.target.value)}>
                <option value="recent">Sort: Recently enrolled</option>
                <option value="oldest">Sort: Earliest enrolled</option>
                <option value="student">Sort: Student name</option>
              </select>
            </label>
          </InstructorFilters>

          <section className="ad-card is-table">
            {response.items.total === 0 ? (
              <ListState empty={summary.enrollments === 0 ? 'No students have enrolled in your courses yet.' : 'No students match these filters.'} />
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
                    {rows.map((row) => (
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
            <Pager list={response.items} noun="students" onChange={(page) => filters.set('page', page)} />
          </section>
        </>
      )}

      {viewing && <StudentPanel row={viewing} onClose={() => setViewing(null)} />}
    </div>
  )
}
