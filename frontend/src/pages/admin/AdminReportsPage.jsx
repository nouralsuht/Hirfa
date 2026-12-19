import AdminIcon from '../../components/admin/AdminIcon'
import { ListState, PageHead, StatCard } from '../../components/admin/ui'
import { adminService } from '../../features/admin/adminService'
import { count, rate, share } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'

// A percentage with a small bar next to it. value: 0–100 or null.
function Meter({ value }) {
  if (value == null) return <span className="ad-muted">–</span>

  return (
    <span className="ad-meter">
      <span className="ad-bar"><span style={{ width: `${Math.min(100, value)}%` }} /></span>
      <strong>{rate(value)}</strong>
    </span>
  )
}

function ReportTable({ heading, lead, columns, rows, empty, children }) {
  return (
    <section className="ad-card is-table">
      <div className="ad-card-head">
        <div>
          <h2>{heading}</h2>
          <p>{lead}</p>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="ad-muted">{empty}</p>
      ) : (
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
            </thead>
            <tbody>{children}</tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default function AdminReportsPage() {
  const report = useLoad('reports', adminService.reports)

  if (!report.data) {
    return <ListState loading={report.loading} error={report.error} onRetry={report.reload} />
  }

  const { courses, quizzes, projects } = report.data
  const enrolled = courses.reduce((sum, course) => sum + course.enrolled, 0)
  const completed = courses.reduce((sum, course) => sum + course.completed, 0)
  const attempts = quizzes.reduce((sum, quiz) => sum + quiz.graded_attempts, 0)
  const waiting = projects.reduce((sum, project) => sum + project.waiting_for_review, 0)

  return (
    <div className="ad-page">
      <PageHead
        eyebrow="Platform Analytics"
        heading="Admin Reports"
        lead="Completion rates, quiz performance and project approval rates across the platform."
      >
        <button type="button" className="pill-button is-outline" onClick={() => window.print()}>
          <AdminIcon name="file" size={18} />
          Print report
        </button>
      </PageHead>

      <section className="ad-stats is-four" aria-label="Report totals">
        <StatCard label="Enrollments" icon="library" value={count(enrolled)} note="In published and archived courses" />
        <StatCard label="Completion Rate" icon="check" value={share(completed, enrolled)} note={`${count(completed)} completed`} />
        <StatCard label="Graded Quiz Attempts" icon="chart" value={count(attempts)} />
        <StatCard label="Projects Waiting" icon="shield" value={count(waiting)} note="Submitted, not reviewed yet" />
      </section>

      <ReportTable
        heading="Course Completion"
        lead="Enrollments compared with completions, per course"
        columns={['Course', 'Enrolled', 'Completed', 'Completion Rate']}
        rows={courses}
        empty="No published courses yet."
      >
        {courses.map((course) => (
          <tr key={course.course_id}>
            <td><strong>{course.title}</strong></td>
            <td className="ad-number">{count(course.enrolled)}</td>
            <td className="ad-number">{count(course.completed)}</td>
            <td><Meter value={course.completion_rate} /></td>
          </tr>
        ))}
      </ReportTable>

      <ReportTable
        heading="Quiz Performance"
        lead="Finished attempts, average score and pass rate, per quiz"
        columns={['Quiz', 'Course', 'Graded Attempts', 'Average Score', 'Pass Rate']}
        rows={quizzes}
        empty="No quizzes yet."
      >
        {quizzes.map((quiz) => (
          <tr key={quiz.quiz_id}>
            <td><strong>{quiz.title}</strong></td>
            <td>{quiz.course}</td>
            <td className="ad-number">{count(quiz.graded_attempts)}</td>
            <td className="ad-number">{rate(quiz.average_score)}</td>
            <td><Meter value={quiz.pass_rate} /></td>
          </tr>
        ))}
      </ReportTable>

      <ReportTable
        heading="Project Reviews"
        lead="Submissions and how many the instructors approved, per project"
        columns={['Project', 'Course', 'Waiting', 'Approved', 'Revision Asked', 'Approval Rate']}
        rows={projects}
        empty="No projects yet."
      >
        {projects.map((project) => (
          <tr key={project.project_id}>
            <td><strong>{project.title}</strong></td>
            <td>{project.course}</td>
            <td className="ad-number">{count(project.waiting_for_review)}</td>
            <td className="ad-number">{count(project.approved)}</td>
            <td className="ad-number">{count(project.revision_requested)}</td>
            <td><Meter value={project.approval_rate} /></td>
          </tr>
        ))}
      </ReportTable>
    </div>
  )
}
