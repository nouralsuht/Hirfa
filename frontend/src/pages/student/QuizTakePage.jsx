import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icon from '../../components/student/Icon'
import PageState from '../../components/student/PageState'
import WorkspaceHeader from '../../components/student/WorkspaceHeader'
import { clock, isWritten, questionTypes, toDate } from '../../features/learning/format'
import { learningService, messageOf } from '../../features/learning/learningService'

const MAX_WRITTEN = 5000

// Answers are kept in the browser while the attempt is open, so leaving the
// page or reloading it does not lose them.
function readSaved(attemptId) {
  try {
    return JSON.parse(sessionStorage.getItem(`hirfa-quiz-${attemptId}`)) || {}
  } catch {
    return {}
  }
}

export default function QuizTakePage() {
  const { courseId, quizId } = useParams()
  const navigate = useNavigate()
  const [state, setState] = useState(null) // { attempt, quiz, questions } or { error }
  const [answers, setAnswers] = useState({}) // question id -> option id or text
  const [flagged, setFlagged] = useState([])
  const [index, setIndex] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const request = useRef(null)
  const base = `/student/courses/${courseId}/quizzes/${quizId}`

  // Start the attempt once. The backend continues an unfinished attempt.
  useEffect(() => {
    if (!request.current) request.current = learningService.startQuiz(quizId)
    let ignore = false

    request.current
      .then((data) => {
        if (ignore) return
        setState(data)
        setAnswers(readSaved(data.attempt.id))
      })
      .catch((error) => !ignore && setState({ error: messageOf(error) }))

    return () => {
      ignore = true
    }
  }, [quizId])

  const attemptId = state?.attempt?.id
  const questions = state?.questions

  const submit = useCallback(async () => {
    setIsSubmitting(true)
    setSubmitError(null)

    const body = questions.map((question) => {
      const value = answers[question.id]
      return isWritten(question.question_type)
        ? { question_id: question.id, answer_text: value || null }
        : { question_id: question.id, selected_option_id: value || null }
    })

    try {
      await learningService.submitQuiz(attemptId, body)
      sessionStorage.removeItem(`hirfa-quiz-${attemptId}`)
      navigate(`${base}/attempts/${attemptId}`, { replace: true })
    } catch (error) {
      setSubmitError(messageOf(error))
      setIsSubmitting(false)
    }
  }, [answers, attemptId, base, navigate, questions])

  // The timer always calls the newest submit, which knows the newest answers.
  const submitWhenTimeIsUp = useRef(submit)
  useEffect(() => {
    submitWhenTimeIsUp.current = submit
  }, [submit])

  // Count down from the moment the attempt started.
  const limit = state?.quiz?.time_limit || 0
  const startedAt = state?.attempt?.started_at

  useEffect(() => {
    if (!attemptId || limit <= 0) return undefined
    const start = toDate(startedAt)?.getTime() || Date.now()

    function tick() {
      const left = Math.round((start + limit * 60000 - Date.now()) / 1000)
      setSecondsLeft(Math.max(0, Math.min(limit * 60, left)))

      // Hand the quiz in when the time is over.
      if (left <= 0) {
        clearInterval(timer)
        submitWhenTimeIsUp.current()
      }
    }

    const timer = setInterval(tick, 1000)
    tick()
    return () => clearInterval(timer)
  }, [attemptId, limit, startedAt])

  if (!state || state.error) {
    return (
      <div className="site student">
        <WorkspaceHeader />
        <PageState error={state?.error} />
      </div>
    )
  }

  if (questions.length === 0) {
    return (
      <div className="site student">
        <WorkspaceHeader title={state.quiz.title} />
        <PageState error="This quiz has no questions yet." />
      </div>
    )
  }

  const question = questions[index]
  const written = isWritten(question.question_type)
  const value = answers[question.id]
  const isLast = index === questions.length - 1
  const unanswered = questions.filter((item) => !answers[item.id]).length
  const isFlagged = flagged.includes(question.id)

  function answer(newValue) {
    const next = { ...answers, [question.id]: newValue }
    setAnswers(next)
    sessionStorage.setItem(`hirfa-quiz-${attemptId}`, JSON.stringify(next))
  }

  function toggleFlag() {
    setFlagged(isFlagged ? flagged.filter((id) => id !== question.id) : [...flagged, question.id])
  }

  return (
    <div className="site student st-workspace">
      <WorkspaceHeader title={state.quiz.title}>
        {secondsLeft !== null && (
          <span className={`st-timer${secondsLeft < 60 ? ' is-low' : ''}`} role="timer" aria-label="Time left">
            <Icon name="timer" size={18} />
            {clock(secondsLeft)}
          </span>
        )}
        <Link to={base} className="pill-button is-on-dark">
          Save &amp; Exit
        </Link>
      </WorkspaceHeader>

      <main className="st-quiz">
        <div className="st-quiz-bar">
          <div>
            <strong>
              Question {index + 1} of {questions.length} · {questionTypes[question.question_type]}
            </strong>
            <div className="st-dots">
              {questions.map((item, itemIndex) => (
                <button
                  key={item.id}
                  type="button"
                  className={`${answers[item.id] ? 'is-answered' : ''}${flagged.includes(item.id) ? ' is-flagged' : ''}`}
                  aria-current={itemIndex === index ? 'step' : undefined}
                  aria-label={`Question ${itemIndex + 1}${answers[item.id] ? ', answered' : ''}${flagged.includes(item.id) ? ', flagged' : ''}`}
                  onClick={() => setIndex(itemIndex)}
                >
                  {itemIndex + 1}
                </button>
              ))}
            </div>
          </div>
          <button type="button" className="st-flag" aria-pressed={isFlagged} onClick={toggleFlag}>
            <Icon name="flag" size={18} filled={isFlagged} />
            {isFlagged ? 'Flagged' : 'Flag for Review'}
          </button>
        </div>

        <div className="st-question">
          <span className="st-chip is-caps">
            {questionTypes[question.question_type]} · {question.points} {question.points === 1 ? 'point' : 'points'}
          </span>
          <h1 id="question-text">{question.question_text}</h1>
          <p className="st-muted">
            {written
              ? 'Write in your own words. Your instructor will grade this answer.'
              : question.question_type === 'true_false'
                ? 'Choose whether this statement is true or false.'
                : 'Select the single best answer.'}
          </p>

          {written ? (
            <div className="st-field">
              <label htmlFor="written-answer">Your Answer</label>
              <textarea
                id="written-answer"
                rows={question.question_type === 'essay' ? 9 : 5}
                maxLength={MAX_WRITTEN}
                value={value || ''}
                onChange={(event) => answer(event.target.value)}
              />
              <span className="st-count">
                {(value || '').length} / {MAX_WRITTEN} characters
              </span>
            </div>
          ) : (
            <div
              className={question.question_type === 'true_false' ? 'st-options is-pair' : 'st-options'}
              role="radiogroup"
              aria-labelledby="question-text"
            >
              {question.question_options.map((option, optionIndex) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={value === option.id}
                  onClick={() => answer(option.id)}
                >
                  <span className="st-radio" aria-hidden="true" />
                  <span>
                    {question.question_type === 'multiple_choice' && `${String.fromCharCode(65 + optionIndex)}. `}
                    {option.option_text}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="st-quiz-foot">
          <button type="button" className="pill-button is-outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            <Icon name="arrowLeft" size={18} />
            Previous
          </button>

          <p role="status">
            {submitError ? (
              <span className="st-error">{submitError}</span>
            ) : unanswered > 0 ? (
              `${unanswered} of ${questions.length} not answered yet`
            ) : (
              'All questions answered'
            )}
          </p>

          {isLast ? (
            <button type="button" className="pill-button is-dark" disabled={isSubmitting} onClick={submit}>
              {isSubmitting ? 'Submitting…' : 'Finish Test'}
              <Icon name="check" size={18} />
            </button>
          ) : (
            <button type="button" className="pill-button" onClick={() => setIndex(index + 1)}>
              Next Question
              <Icon name="arrowRight" size={18} />
            </button>
          )}
        </div>
      </main>
    </div>
  )
}
