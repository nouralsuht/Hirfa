import { Link, useParams } from 'react-router-dom'
import CourseOutline from '../../components/student/CourseOutline'
import Icon from '../../components/student/Icon'
import PageState from '../../components/student/PageState'
import WorkspaceHeader from '../../components/student/WorkspaceHeader'
import { number } from '../../features/learning/format'
import { useOutline } from '../../features/learning/useOutline'

export default function QuizIntroPage() {
  const { courseId, quizId } = useParams()
  const { data: outline, error, reload } = useOutline(courseId)
  const base = `/student/courses/${courseId}`

  if (!outline) {
    return (
      <div className="site student">
        <WorkspaceHeader />
        <PageState error={error} onRetry={reload} />
      </div>
    )
  }

  const index = outline.quizzes.findIndex((item) => String(item.id) === quizId)
  const quiz = outline.quizzes[index]

  if (!quiz) {
    return (
      <div className="site student">
        <WorkspaceHeader title={outline.course.title} />
        <PageState error="This quiz is not part of the course." />
      </div>
    )
  }

  const attemptsLeft = Math.max(0, quiz.max_attempts - quiz.attempts_used)

  return (
    <div className="site student st-workspace">
      <WorkspaceHeader title={outline.course.title}>
        <span className="st-workbar-note">
          {outline.progress.completed_lessons} of {outline.progress.total_lessons} lessons done
        </span>
        <Link to={`${base}/learn`} className="pill-button is-on-dark">
          <Icon name="arrowLeft" size={18} />
          Back to Course
        </Link>
      </WorkspaceHeader>

      <div className="st-split">
        <main className="st-split-main">
          <div className="st-quiz-intro">
            <div className="st-quiz-intro-top">
              <span className="st-chip is-caps">
                Quiz {index + 1} · {quiz.is_required ? 'Required' : 'Optional'}
              </span>
              {quiz.is_passed && (
                <span className="st-done">
                  <Icon name="checkCircle" size={18} />
                  Passed with {number(quiz.best_score)}%
                </span>
              )}
            </div>

            <h1 className="headline">{quiz.title}</h1>
            {quiz.description && <p className="st-lead st-muted">{quiz.description}</p>}

            <ul className="st-fact-grid">
              <li>
                <span>Questions</span>
                <strong>{quiz.questions_count}</strong>
              </li>
              <li>
                <span>Passing Score</span>
                <strong>{number(quiz.passing_score)}%</strong>
              </li>
              <li>
                <span>Time Limit</span>
                <strong>{quiz.time_limit > 0 ? `${quiz.time_limit} min` : 'None'}</strong>
              </li>
              <li>
                <span>Attempts Left</span>
                <strong>{attemptsLeft}</strong>
                <small>of {quiz.max_attempts}</small>
              </li>
            </ul>

            <div className="st-card">
              <h2 className="st-card-title">Before You Begin</h2>
              <ul className="st-check-list">
                <li>
                  <Icon name="checkCircle" size={18} />
                  You can move freely between questions and change your answers before you finish.
                </li>
                <li>
                  <Icon name="checkCircle" size={18} />
                  Multiple choice and true/false questions are graded straight away. Written answers are graded by your
                  instructor.
                </li>
                {quiz.time_limit > 0 && (
                  <li>
                    <Icon name="checkCircle" size={18} />
                    The {quiz.time_limit}-minute timer starts when you press Start Quiz. The quiz is handed in when the time
                    runs out.
                  </li>
                )}
                <li>
                  <Icon name="checkCircle" size={18} />
                  {quiz.is_required
                    ? `You need ${number(quiz.passing_score)}% or more on this quiz to complete the course.`
                    : 'This quiz is optional and does not count towards completing the course.'}
                </li>
              </ul>
            </div>

            <div className="st-actions">
              {attemptsLeft > 0 ? (
                <Link to={`${base}/quizzes/${quiz.id}/take`} className="pill-button is-large">
                  {quiz.attempts_used > 0 ? 'Start a New Attempt' : 'Start Quiz'}
                  <Icon name="arrowRight" size={20} />
                </Link>
              ) : (
                <p className="st-alert">You have used all {quiz.max_attempts} attempts for this quiz.</p>
              )}
              <Link to={`${base}/learn`} className="pill-button is-outline is-large">
                Not Now
              </Link>
            </div>
          </div>
        </main>

        <CourseOutline courseId={courseId} outline={outline} current={{ type: 'quiz', id: quizId }} />
      </div>
    </div>
  )
}
