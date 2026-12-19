import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import CourseOutline from '../../components/student/CourseOutline'
import Icon from '../../components/student/Icon'
import PageState from '../../components/student/PageState'
import WorkspaceHeader from '../../components/student/WorkspaceHeader'
import { isWritten, number, questionTypes, toDate } from '../../features/learning/format'
import { learningService, messageOf } from '../../features/learning/learningService'
import { useOutline } from '../../features/learning/useOutline'

const RING = 2 * Math.PI * 62 // the length of the score ring

function statusOf(answer) {
  if (answer.is_correct === true) return 'correct'
  if (answer.is_correct === false) return 'incorrect'
  return 'written' // not graded yet
}

export default function QuizResultPage() {
  const { courseId, quizId, attemptId } = useParams()
  const { data: outline, error: outlineError, reload } = useOutline(courseId)
  const [result, setResult] = useState(null) // what the backend sends, or { error }
  const [filter, setFilter] = useState('all')
  const base = `/student/courses/${courseId}`

  useEffect(() => {
    let ignore = false

    learningService
      .attempt(attemptId)
      .then((data) => !ignore && setResult(data))
      .catch((error) => !ignore && setResult({ error: messageOf(error) }))

    return () => {
      ignore = true
    }
  }, [attemptId])

  const error = outlineError || result?.error

  if (!outline || !result || error) {
    return (
      <div className="site student">
        <WorkspaceHeader />
        <PageState error={error} onRetry={outlineError ? reload : undefined} />
      </div>
    )
  }

  const { attempt, answers } = result
  const quiz = outline.quizzes.find((item) => String(item.id) === quizId)

  // An attempt that was never handed in has no result yet.
  if (attempt.status === 'in_progress') return <Navigate to={`${base}/quizzes/${quizId}/take`} replace />

  if (!quiz || String(attempt.quiz_id) !== quizId) {
    return (
      <div className="site student">
        <WorkspaceHeader title={outline.course.title} />
        <PageState error="This result does not belong to this quiz." />
      </div>
    )
  }

  const waiting = result.waiting_for_instructor
  const passed = attempt.is_passed === true
  const score = waiting ? null : Number(attempt.score)
  const earned = answers.reduce((sum, answer) => sum + Number(answer.points_earned || 0), 0)
  const total = answers.reduce((sum, answer) => sum + (answer.question?.points || 0), 0)
  const attemptsLeft = Math.max(0, quiz.max_attempts - quiz.attempts_used)
  const started = toDate(attempt.started_at)
  const submitted = toDate(attempt.submitted_at)
  const minutes = started && submitted ? Math.max(1, Math.round((submitted - started) / 60000)) : null

  const counts = { all: answers.length, correct: 0, incorrect: 0, written: 0 }
  answers.forEach((answer) => {
    counts[statusOf(answer)] += 1
  })
  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'correct', label: 'Correct' },
    { key: 'incorrect', label: 'Incorrect' },
    { key: 'written', label: 'Written' },
  ].filter((tab) => tab.key === 'all' || counts[tab.key] > 0)
  const shown = answers
    .map((answer, index) => ({ answer, index }))
    .filter(({ answer }) => filter === 'all' || statusOf(answer) === filter)

  return (
    <div className="site student st-workspace">
      <WorkspaceHeader title={`${quiz.title} · Results`}>
        <Link to={`${base}/learn`} className="pill-button is-on-dark">
          <Icon name="arrowLeft" size={18} />
          Back to Course
        </Link>
      </WorkspaceHeader>

      <div className="st-split">
        <main className="st-split-main">
          <div className="st-result">
            <section className="st-card st-score">
              <div className="st-ring">
                <svg viewBox="0 0 144 144" width="144" height="144" aria-hidden="true">
                  <circle cx="72" cy="72" r="62" className="st-ring-track" />
                  {score !== null && (
                    <circle
                      cx="72"
                      cy="72"
                      r="62"
                      className={passed ? 'st-ring-value' : 'st-ring-value is-failed'}
                      strokeDasharray={`${(RING * Math.min(100, score)) / 100} ${RING}`}
                      transform="rotate(-90 72 72)"
                    />
                  )}
                </svg>
                <div>
                  <strong>{score === null ? '…' : `${number(score)}%`}</strong>
                  <span>{waiting ? 'Pending' : passed ? 'Passed' : 'Not passed'}</span>
                </div>
              </div>

              <div className="st-score-body">
                <span className={`st-badge${waiting ? '' : passed ? ' is-dark' : ' is-error'}`}>
                  <Icon name={waiting ? 'timer' : passed ? 'checkCircle' : 'xCircle'} size={16} />
                  {waiting ? 'Waiting for your instructor' : `${passed ? 'Passed' : 'Not passed'} · ${number(quiz.passing_score)}% required`}
                </span>
                <h1 className="headline">
                  {waiting ? 'Quiz submitted' : passed ? 'Great studio instincts!' : 'Not quite there yet'}
                </h1>
                <p className="st-muted">
                  {waiting
                    ? 'Your written answers need to be graded by your instructor. Your final score will appear here afterwards.'
                    : passed
                      ? `You scored ${number(earned)} out of ${total} points.`
                      : `You scored ${number(earned)} out of ${total} points. You need ${number(quiz.passing_score)}% to pass.`}
                </p>

                <dl className="st-score-facts">
                  <div>
                    <dt>Points:</dt>
                    <dd>
                      {number(earned)} / {total}
                    </dd>
                  </div>
                  {minutes !== null && (
                    <div>
                      <dt>Time spent:</dt>
                      <dd>{minutes} min</dd>
                    </div>
                  )}
                  <div>
                    <dt>Attempts remaining:</dt>
                    <dd>
                      {attemptsLeft} of {quiz.max_attempts}
                    </dd>
                  </div>
                </dl>

                <div className="st-actions">
                  {attemptsLeft > 0 && !passed && !waiting && (
                    <Link to={`${base}/quizzes/${quizId}/take`} className="pill-button is-outline">
                      <Icon name="replay" size={18} />
                      Retake Test
                    </Link>
                  )}
                  <Link to={`${base}/learn`} className="pill-button">
                    Continue the Course
                    <Icon name="arrowRight" size={18} />
                  </Link>
                </div>
              </div>
            </section>

            <section className="st-stack is-tight" aria-labelledby="review-heading">
              <div className="st-review-head">
                <h2 id="review-heading" className="st-title">
                  Review Questions
                </h2>
                <div className="st-tabs is-small" role="group" aria-label="Filter the questions">
                  {tabs.map((tab) => (
                    <button key={tab.key} type="button" aria-pressed={filter === tab.key} onClick={() => setFilter(tab.key)}>
                      {tab.label} ({counts[tab.key]})
                    </button>
                  ))}
                </div>
              </div>

              {shown.map(({ answer, index }) => {
                const status = statusOf(answer)
                const question = answer.question || {}
                const written = isWritten(question.question_type)
                const points = `${number(answer.points_earned || 0)}/${question.points} pt`

                return (
                  <article key={answer.id} className="st-card st-answer">
                    <div className="st-answer-top">
                      <span className="st-over">
                        Question {index + 1} · {questionTypes[question.question_type]}
                      </span>
                      <span className={`st-badge${status === 'incorrect' ? ' is-error' : ''}`}>
                        <Icon name={status === 'correct' ? 'checkCircle' : status === 'incorrect' ? 'xCircle' : 'timer'} size={16} />
                        {status === 'correct' && `Correct (${points})`}
                        {status === 'incorrect' && `Incorrect (${points})`}
                        {status === 'written' && (waiting ? 'Waiting for grading' : `Graded (${points})`)}
                      </span>
                    </div>

                    <h3>{question.question_text}</h3>

                    <div className="st-answer-box">
                      {written ? (
                        <>
                          <p className="st-over">Your written answer</p>
                          <p className="st-quote">{answer.answer_text || 'No answer given.'}</p>
                        </>
                      ) : (
                        <p>
                          <span className={status === 'incorrect' ? 'st-error' : 'st-muted'}>Your answer:</span>{' '}
                          <strong>{answer.selected_option?.option_text || 'No answer given'}</strong>
                        </p>
                      )}
                      {question.explanation && (
                        <p className="st-muted">
                          <strong>Explanation:</strong> {question.explanation}
                        </p>
                      )}
                    </div>

                    {answer.feedback && (
                      <div className="st-answer-box is-feedback">
                        <p className="st-over">Instructor feedback</p>
                        <p>{answer.feedback}</p>
                      </div>
                    )}
                  </article>
                )
              })}
            </section>
          </div>
        </main>

        <CourseOutline courseId={courseId} outline={outline} current={{ type: 'quiz', id: quizId }} />
      </div>
    </div>
  )
}
