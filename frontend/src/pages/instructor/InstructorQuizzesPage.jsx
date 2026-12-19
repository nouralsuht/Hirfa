import { useState } from 'react'
import { Link, useLocation, useOutletContext } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import InstructorFilters from '../../components/instructor/InstructorFilters'
import { Badge, ListState, Notice, PageHead, Pager, StatCard, Tabs } from '../../components/admin/ui'
import { count } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { instructorService } from '../../features/instructor/instructorService'
import { useInstructorListParams } from '../../features/instructor/useInstructorListParams'
import { number } from '../../features/learning/format'

// Every quiz of the instructor, across all courses. A quiz opens in the quiz editor.
export default function InstructorQuizzesPage() {
  const location = useLocation()
  const filters = useInstructorListParams()
  const list = useLoad(`quizzes-${filters.params}`, () => instructorService.quizList(Object.fromEntries(filters.params)))
  const [notice, setNotice] = useState(location.state?.notice || null)

  const response = list.loading ? null : list.data
  const quizzes = response?.items.data || []
  const summary = response?.summary
  const courses = response?.courses || []
  const status = filters.get('status')
  const search = filters.get('search')
  const courseId = filters.get('course_id')
  const sort = filters.get('sort', 'recent')
  // How many quiz attempts have written answers that wait for a grade.
  const waiting = useOutletContext()?.data?.stats.quizzes_to_grade || 0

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

      {!response ? (
        <ListState loading={list.loading} error={list.error} onRetry={list.reload} />
      ) : (
        <>
          <section className="ad-stats is-four" aria-label="Quiz numbers">
            <StatCard label="Total Quizzes" icon="grading" value={count(summary.total)} note={`${count(summary.questions)} total questions`} />
            <StatCard label="Published" icon="check" value={count(summary.published)} note="Students can take them" />
            <StatCard label="Drafts" icon="edit" value={count(summary.draft)} note="Not visible to students" />
            <StatCard label="Avg Pass Rate" icon="chart" value={summary.attempts ? `${Math.round((summary.passed / summary.attempts) * 100)}%` : '—'} note={`${count(summary.attempts)} graded ${summary.attempts === 1 ? 'attempt' : 'attempts'}`} />
          </section>

          <div className="in-filter-panel">
            <Tabs
              label="Quiz status"
              value={status}
              onChange={(value) => filters.set('status', value)}
              tabs={[
                { value: '', label: 'All', count: summary.total },
                { value: 'published', label: 'Published', count: summary.published },
                { value: 'draft', label: 'Draft', count: summary.draft },
                ...(summary.archived ? [{ value: 'archived', label: 'Archived', count: summary.archived }] : []),
              ]}
            />
            <InstructorFilters
              label="Quiz filters"
              search={search}
              onSearch={(value) => filters.set('search', value)}
              placeholder="Search quizzes…"
              shown={response.items.total}
              total={summary.total}
              noun="quizzes"
              onClear={filters.clear}
              debounce
              perPage={filters.get('per_page', '10')}
              onPerPageChange={(value) => filters.set('per_page', value)}
            >
              <label className="ad-select">
                <span className="visually-hidden">Course</span>
                <select value={courseId} onChange={(event) => filters.set('course_id', event.target.value)}>
                  <option value="">Course: All courses</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>{course.title}</option>
                  ))}
                </select>
              </label>
              <label className="ad-select">
                <span className="visually-hidden">Sort quizzes</span>
                <select value={sort} onChange={(event) => filters.set('sort', event.target.value)}>
                  <option value="recent">Sort: Recently created</option>
                  <option value="questions">Sort: Most questions</option>
                  <option value="title">Sort: Title A–Z</option>
                </select>
              </label>
            </InstructorFilters>
          </div>

          {response.items.total === 0 ? (
            <div className="ad-card">
              <ListState empty={summary.total === 0 ? 'You have no quizzes yet. Add your first quiz to a course.' : 'No quizzes match these filters.'} />
            </div>
          ) : (
            <>
            <section className="in-courses">
              {quizzes.map((quiz) => (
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
            <div className="ad-card in-pager"><Pager list={response.items} noun="quizzes" onChange={(page) => filters.set('page', page)} /></div>
            </>
          )}
        </>
      )}
    </div>
  )
}
