import { useState } from 'react'
import { Link, useLocation, useOutletContext } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import InstructorFilters from '../../components/instructor/InstructorFilters'
import { Badge, ListState, Notice, PageHead, Pager, StatCard, Tabs } from '../../components/admin/ui'
import { count } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { usePages } from '../../features/admin/usePages'
import { instructorService } from '../../features/instructor/instructorService'
import { number } from '../../features/learning/format'

// Every quiz of the instructor, across all courses. A quiz opens in the quiz editor.
export default function InstructorQuizzesPage() {
  const location = useLocation()
  const list = useLoad('quizzes', instructorService.quizzes)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [courseId, setCourseId] = useState('')
  const [notice, setNotice] = useState(location.state?.notice || null)

  const quizzes = list.data || []
  // How many quiz attempts have written answers that wait for a grade.
  const waiting = useOutletContext()?.data?.stats.quizzes_to_grade || 0
  const of = (wanted) => quizzes.filter((quiz) => quiz.status === wanted).length

  // The courses that have a quiz, for the course filter.
  const courses = [...new Map(quizzes.map((quiz) => [quiz.course.id, quiz.course])).values()]

  const attempts = quizzes.reduce((sum, quiz) => sum + quiz.attempts_count, 0)
  const passed = quizzes.reduce((sum, quiz) => sum + quiz.passed_count, 0)

  const shown = quizzes
    .filter((quiz) => !status || quiz.status === status)
    .filter((quiz) => !courseId || String(quiz.course.id) === courseId)
    .filter((quiz) => [quiz.title, quiz.course.title]
      .some((value) => value.toLowerCase().includes(search.trim().toLowerCase())))

  const { visible, pages, setPage } = usePages(shown, `${status}|${search}|${courseId}`, 9)

  return (
    <div className="ad-page">
      <PageHead eyebrow="Instructor Studio" heading="Quizzes" lead="All checkpoint quizzes across your courses. Open a quiz to change its settings and questions.">
        <Link to="/instructor/grading?work=quizzes" className="pill-button is-outline">
          <AdminIcon name="review" size={18} />
          Grade Quizzes{waiting > 0 ? ` (${count(waiting)})` : ''}
        </Link>
        <Link to="/instructor/quizzes/generate" className="pill-button is-outline">
          <AdminIcon name="spark" size={18} />
          Generate AI Quiz
        </Link>
        <Link to="/instructor/quizzes/new" className="pill-button">
          <AdminIcon name="plus" size={18} />
          Add New Quiz
        </Link>
      </PageHead>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {!list.data ? (
        <ListState loading={list.loading} error={list.error} onRetry={list.reload} />
      ) : (
        <>
          <section className="ad-stats is-four" aria-label="Quiz numbers">
            <StatCard label="Total Quizzes" icon="grading" value={count(quizzes.length)} note={`${count(quizzes.reduce((sum, quiz) => sum + quiz.questions_count, 0))} total questions`} />
            <StatCard label="Published" icon="check" value={count(of('published'))} note="Students can take them" />
            <StatCard label="Drafts" icon="edit" value={count(of('draft'))} note="Not visible to students" />
            <StatCard label="Avg Pass Rate" icon="chart" value={attempts ? `${Math.round((passed / attempts) * 100)}%` : '—'} note={`${count(attempts)} graded ${attempts === 1 ? 'attempt' : 'attempts'}`} />
          </section>

          <div className="in-filter-panel">
            <Tabs
              label="Quiz status"
              value={status}
              onChange={setStatus}
              tabs={[
                { value: '', label: 'All', count: quizzes.length },
                { value: 'published', label: 'Published', count: of('published') },
                { value: 'draft', label: 'Draft', count: of('draft') },
                ...(of('archived') ? [{ value: 'archived', label: 'Archived', count: of('archived') }] : []),
              ]}
            />
            <InstructorFilters
              label="Quiz filters"
              search={search}
              onSearch={setSearch}
              placeholder="Search quizzes…"
              shown={shown.length}
              total={quizzes.length}
              noun="quizzes"
              onClear={() => { setStatus(''); setSearch(''); setCourseId('') }}
            >
              <label className="ad-select">
                <span className="visually-hidden">Course</span>
                <select value={courseId} onChange={(event) => setCourseId(event.target.value)}>
                  <option value="">Course: All courses</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>{course.title}</option>
                  ))}
                </select>
              </label>
            </InstructorFilters>
          </div>

          {shown.length === 0 ? (
            <div className="ad-card">
              <ListState empty={quizzes.length === 0 ? 'You have no quizzes yet. Add your first quiz to a course.' : 'No quizzes match these filters.'} />
            </div>
          ) : (
            <>
            <section className="in-courses">
              {visible.map((quiz) => (
                <article key={quiz.id} className="ad-card in-quiz-card">
                  <p className="in-detail-tags">
                    <span className="ad-chip">
                      <AdminIcon name={quiz.is_ai_generated ? 'spark' : 'grading'} size={14} />
                      {quiz.is_ai_generated ? 'AI Generated' : 'Checkpoint'}
                    </span>
                    <Badge status={quiz.status} />
                  </p>
                  <h2><Link to={`/instructor/quizzes/${quiz.id}`}>{quiz.title}</Link></h2>
                  <p className="ad-muted">Course: {quiz.course.title}</p>
                  <p className="in-quiz-facts">
                    <span>{count(quiz.questions_count)} {quiz.questions_count === 1 ? 'question' : 'questions'} · {number(quiz.passing_score)}% pass</span>
                    <strong>
                      {quiz.attempts_count ? `${number(quiz.average_score)}% avg score` : quiz.status === 'draft' ? (quiz.questions_count ? 'Ready to publish' : 'Needs questions') : 'No attempts yet'}
                    </strong>
                  </p>
                  <Link to={`/instructor/quizzes/${quiz.id}`} className="pill-button is-outline">
                    <AdminIcon name="edit" size={18} />
                    {quiz.status === 'draft' ? 'Continue Editing' : 'Open Quiz'}
                  </Link>
                </article>
              ))}
            </section>
            <div className="ad-card in-pager"><Pager list={pages} noun="quizzes" onChange={setPage} /></div>
            </>
          )}
        </>
      )}
    </div>
  )
}
