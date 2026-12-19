import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import InstructorFilters from '../../components/instructor/InstructorFilters'
import { Badge, ListState, Notice, PageHead, Pager, Person, StatCard } from '../../components/admin/ui'
import { count } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { instructorService } from '../../features/instructor/instructorService'
import { useInstructorListParams } from '../../features/instructor/useInstructorListParams'
import { number } from '../../features/learning/format'

const statusLabels = { needs_grading: 'Needs Grading', graded: 'Graded', no_work: 'No work yet' }
const statusTones = { needs_grading: 'pending', graded: 'approved', no_work: 'draft' }

const percent = (value) => (value === null ? '—' : `${number(value)}%`)

// The gradebook: one row per student in a course, with the quiz and project
// grades. A row with work waiting opens its grading page, the others the students page.
export default function InstructorGradingPage() {
  const location = useLocation()
  const filters = useInstructorListParams()
  const book = useLoad(`gradebook-${filters.params}`, () => instructorService.gradebookList(Object.fromEntries(filters.params)))
  // "projects" or "quizzes": only the students whose work of that kind waits for a grade.
  // The "Grade" buttons of the Projects and Quizzes pages open this page with it set.
  const work = filters.get('work')
  const [notice, setNotice] = useState(location.state?.notice || null)

  const response = book.loading ? null : book.data
  const rows = response?.items.data || []
  const stats = response?.stats
  const courses = response?.courses || []
  const search = filters.get('search')
  const courseId = filters.get('course_id')
  const status = filters.get('status')
  const sort = filters.get('sort', 'recent')

  return (
    <div className="ad-page">
      <PageHead eyebrow="Instructor Studio" heading="Grading & Gradebook" lead="View all student grades across quizzes and studio projects, and open the work that waits for you.">
        {stats?.needs_grading > 0 && (
          <span className="ad-chip is-strong">{count(stats.needs_grading)} Pending {stats.needs_grading === 1 ? 'Review' : 'Reviews'}</span>
        )}
      </PageHead>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {!response ? (
        <ListState loading={book.loading} error={book.error} onRetry={book.reload} />
      ) : (
        <>
          <section className="ad-stats is-three" aria-label="Grading numbers">
            <StatCard label="Needs Grading" icon="review" value={count(stats.needs_grading)} note="Project stages and written quiz answers" />
            <StatCard label="Enrollments" icon="users" value={count(stats.enrollments)} note="Across your courses" />
            <StatCard label="Graded This Week" icon="check" value={count(stats.graded_this_week)} note="In the last 7 days" />
          </section>

          <InstructorFilters
            label="Grading filters"
            search={search}
            onSearch={(value) => filters.set('search', value)}
            placeholder="Search students…"
            shown={response.items.total}
            total={stats.enrollments}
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
              <span className="visually-hidden">Work to grade</span>
              <select value={work} onChange={(event) => filters.set('work', event.target.value)}>
                <option value="">All Work</option>
                <option value="projects">Projects to grade</option>
                <option value="quizzes">Quizzes to grade</option>
              </select>
            </label>
            <label className="ad-select">
              <span className="visually-hidden">Status</span>
              <select value={status} onChange={(event) => filters.set('status', event.target.value)}>
                <option value="">All Statuses</option>
                <option value="needs_grading">Needs Grading</option>
                <option value="graded">Graded</option>
                <option value="no_work">No work yet</option>
              </select>
            </label>
            <label className="ad-select">
              <span className="visually-hidden">Sort grading</span>
              <select value={sort} onChange={(event) => filters.set('sort', event.target.value)}>
                <option value="recent">Sort: Recently enrolled</option>
                <option value="oldest">Sort: Earliest enrolled</option>
                <option value="student">Sort: Student name</option>
              </select>
            </label>
          </InstructorFilters>

          <section className="ad-card is-table">
            {response.items.total === 0 ? (
              <ListState empty={stats.enrollments === 0 ? 'No students have enrolled in your courses yet.' : work === 'projects' ? 'No project photos wait for a grade.' : work === 'quizzes' ? 'No quiz answers wait for a grade.' : 'No students match these filters.'} />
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
                    {rows.map((row) => (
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
            <Pager list={response.items} noun="students" onChange={(page) => filters.set('page', page)} />
          </section>
        </>
      )}
    </div>
  )
}
