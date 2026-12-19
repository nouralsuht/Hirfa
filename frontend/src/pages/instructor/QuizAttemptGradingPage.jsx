import { useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import { Badge, ListState } from '../../components/admin/ui'
import { useLoad } from '../../features/admin/useLoad'
import { instructorService } from '../../features/instructor/instructorService'
import { isWritten, number, questionTypes, shortDate } from '../../features/learning/format'
import { FormError } from './builder/parts'
import { useSave } from './builder/useSave'

function Grading({ attempt }) {
  const navigate = useNavigate()
  const dashboard = useOutletContext()
  const save = useSave()
  const answers = attempt.quiz_answers
  const written = answers.filter((answer) => isWritten(answer.question.question_type))
  const waiting = attempt.status === 'submitted'

  // The points and feedback of every written answer, by answer id.
  const [grades, setGrades] = useState(() =>
    Object.fromEntries(written.map((answer) => [answer.id, { points: waiting ? '' : String(Number(answer.points_earned)), feedback: answer.feedback || '' }])),
  )
  const change = (id, values) => setGrades((current) => ({ ...current, [id]: { ...current[id], ...values } }))

  async function submit(event) {
    event.preventDefault()
    const result = await save.run(() =>
      instructorService.gradeQuizAttempt(attempt.id, {
        answers: written.map((answer) => ({
          id: answer.id,
          points_earned: Number(grades[answer.id].points),
          feedback: grades[answer.id].feedback.trim() || null,
        })),
      }),
    )
    if (!result) return

    dashboard.reload()
    const outcome = result.attempt.is_passed ? 'passed' : 'did not pass'
    navigate('/instructor/grading', { state: { notice: { tone: 'good', text: `Quiz graded: ${attempt.student.name} scored ${number(result.attempt.score)}% and ${outcome}.` } } })
  }

  return (
    <form className="ad-page is-narrow" onSubmit={submit}>
      <header className="cb-top">
        <Link to="/instructor/grading" className="ad-back">
          <AdminIcon name="arrowLeft" size={18} />
          Back to Grading
        </Link>
        <div className="cb-top-title">
          <strong>Quiz Grading · {attempt.student.name}</strong>
          <Badge status={waiting ? 'pending' : 'approved'} label={waiting ? 'Needs Grading' : 'Graded'} />
        </div>
      </header>

      <section className="ad-card">
        <div>
          <h2>{attempt.quiz.title}</h2>
          <p className="ad-muted">
            Submitted {shortDate(attempt.submitted_at)} · {number(attempt.quiz.passing_score)}% to pass
            {!waiting && ` · scored ${number(attempt.score)}%, ${attempt.is_passed ? 'passed' : 'not passed'}`}
          </p>
        </div>
        <p className="ad-muted">The choice questions were marked automatically. Give points to the written answers to finish the result.</p>
      </section>

      {answers.map((answer, index) => {
        const question = answer.question
        const own = isWritten(question.question_type)

        return (
          <section className="ad-card qe-question" key={answer.id}>
            <div className="qe-question-head">
              <span className="cb-number">Q{index + 1}</span>
              <span className="ad-chip">{questionTypes[question.question_type]}</span>
              <span className="ad-muted">{question.points} {question.points === 1 ? 'pt' : 'pts'}</span>
              {!own && (
                <div className="ad-actions">
                  <Badge status={answer.is_correct ? 'approved' : 'rejected'} label={answer.is_correct ? 'Correct' : 'Wrong'} />
                </div>
              )}
            </div>

            <p className="qe-text">{question.question_text}</p>

            <div className="gr-answer">
              <p className="ad-eyebrow">Student answer</p>
              <p className="ad-prose">{own ? answer.answer_text || 'No answer given.' : answer.selected_option?.option_text || 'No choice selected.'}</p>
            </div>

            {own && question.model_answer && (
              <p className="qe-note">
                <strong>Model answer:</strong> {question.model_answer}
              </p>
            )}

            {own && (
              <div className="gr-grade">
                <label className="ad-field">
                  <span>Points (out of {question.points})</span>
                  <input type="number" min="0" max={question.points} step="any" required readOnly={!waiting} value={grades[answer.id].points} onChange={(event) => change(answer.id, { points: event.target.value })} />
                </label>
                <label className="ad-field">
                  <span>Feedback (optional)</span>
                  <textarea rows={2} maxLength={5000} readOnly={!waiting} value={grades[answer.id].feedback} onChange={(event) => change(answer.id, { feedback: event.target.value })} />
                </label>
              </div>
            )}
          </section>
        )
      })}

      <FormError error={save.error} />

      {waiting && (
        <div className="gr-actions">
          <Link to="/instructor/grading" className="pill-button is-outline">Cancel</Link>
          <button type="submit" className="pill-button" disabled={save.busy}>
            <AdminIcon name="check" size={18} />
            {save.busy ? 'Saving…' : 'Save grades'}
          </button>
        </div>
      )}
    </form>
  )
}

// Grade the written answers of one quiz attempt.
export default function QuizAttemptGradingPage() {
  const { attemptId } = useParams()
  const details = useLoad(`quiz-attempt-${attemptId}`, () => instructorService.quizAttempt(attemptId))

  if (!details.data) {
    return (
      <div className="ad-page">
        <ListState loading={details.loading} error={details.error} onRetry={details.reload} />
      </div>
    )
  }

  return <Grading key={details.data.id} attempt={details.data} />
}
