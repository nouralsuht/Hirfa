import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import { Badge, Confirm, ListState, Notice } from '../../components/admin/ui'
import { useLoad } from '../../features/admin/useLoad'
import { instructorService } from '../../features/instructor/instructorService'
import { useUnsavedWarning } from '../../features/instructor/useUnsavedWarning'
import { isWritten, questionTypes } from '../../features/learning/format'
import QuestionForm from './builder/QuestionForm'
import { Check, Field, FormError } from './builder/parts'
import { useSave } from './builder/useSave'

// One question as a card: the text, the choices with the right ones marked, the explanation.
function QuestionCard({ question, index, onEdit, onDelete }) {
  return (
    <article className="ad-card qe-question">
      <div className="qe-question-head">
        <span className="cb-number">Q{index + 1}</span>
        <span className="ad-chip">{questionTypes[question.question_type]}</span>
        <span className="ad-muted">{question.points} {question.points === 1 ? 'pt' : 'pts'}</span>
        <div className="ad-actions">
          <button type="button" className="ad-icon-button" onClick={onEdit} aria-label={`Edit question ${index + 1}`} title="Edit question">
            <AdminIcon name="edit" size={18} />
          </button>
          <button type="button" className="ad-icon-button is-bad" onClick={onDelete} aria-label={`Delete question ${index + 1}`} title="Delete question">
            <AdminIcon name="trash" size={18} />
          </button>
        </div>
      </div>

      <p className="qe-text">{question.question_text}</p>

      {!isWritten(question.question_type) && (
        <ul className="qe-options">
          {question.question_options.map((option) => (
            <li key={option.id} className={option.is_correct ? 'is-correct' : ''}>
              <AdminIcon name={option.is_correct ? 'check' : 'block'} size={18} />
              <span>{option.option_text}</span>
              {option.is_correct && <small>Correct</small>}
            </li>
          ))}
        </ul>
      )}

      {isWritten(question.question_type) && (
        <p className="qe-note">
          <strong>Model answer:</strong> {question.model_answer || 'None. You grade this answer yourself.'}
        </p>
      )}
      {question.explanation && (
        <p className="qe-note">
          <strong>Explanation:</strong> {question.explanation}
        </p>
      )}
    </article>
  )
}

// The settings of the quiz, on the left. The page keeps the values, so the
// "Save as draft" and "Publish quiz" buttons at the top can send them.
function Settings({ form, setForm, courses, quiz, errors }) {
  const set = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }))

  return (
    <aside className="ad-card qe-settings">
      <div>
        <h2>Quiz Settings</h2>
        <p className="ad-muted">The course, the passing score and the rules.</p>
      </div>

      {quiz ? (
        <Field label="Course">
          <input value={quiz.course.title} readOnly />
        </Field>
      ) : (
        <Field label="Course" required error={errors.course_id?.[0]} hint={courses.length === 0 ? 'Create a course first.' : ''}>
          <select value={form.course_id} onChange={set('course_id')} required>
            <option value="">Choose a course</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>{course.title}</option>
            ))}
          </select>
        </Field>
      )}

      <Field label="Quiz Title" required error={errors.title?.[0]}>
        <input value={form.title} onChange={set('title')} maxLength={255} required placeholder="For example: Trimming & Kiln Safety" />
      </Field>
      <Field label="Description (optional)">
        <textarea rows={3} value={form.description} onChange={set('description')} maxLength={2000} />
      </Field>

      <div className="cb-row">
        <Field label="Pass %" required error={errors.passing_score?.[0]}>
          <input type="number" min="0" max="100" value={form.passing_score} onChange={set('passing_score')} required />
        </Field>
        <Field label="Time (m)" required error={errors.time_limit?.[0]}>
          <input type="number" min="0" value={form.time_limit} onChange={set('time_limit')} required />
        </Field>
        <Field label="Attempts" required error={errors.max_attempts?.[0]}>
          <input type="number" min="1" max="20" value={form.max_attempts} onChange={set('max_attempts')} required />
        </Field>
      </div>
      <p className="ad-muted">A time of 0 means no limit.</p>

      <Check label="Required to finish the course" checked={form.is_required} onChange={(value) => setForm((current) => ({ ...current, is_required: value }))} />
    </aside>
  )
}

function Editor({ quiz, courses, reload }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const save = useSave()
  const [notice, setNotice] = useState(location.state?.notice || null)
  const [dialog, setDialog] = useState(null) // { question } while the question panel is open
  const [asking, setAsking] = useState(null)
  const [form, setForm] = useState({
    course_id: params.get('course') || '',
    title: quiz?.title || '',
    description: quiz?.description || '',
    passing_score: quiz ? String(Number(quiz.passing_score)) : '80',
    time_limit: quiz ? String(quiz.time_limit) : '10',
    max_attempts: quiz ? String(quiz.max_attempts) : '3',
    is_required: quiz ? Boolean(quiz.is_required) : true,
  })
  const [savedForm, setSavedForm] = useState(form)
  useUnsavedWarning(JSON.stringify(form) !== JSON.stringify(savedForm) && !save.busy)

  const questions = quiz?.questions || []
  const published = quiz?.status === 'published'
  const back = quiz ? `/instructor/courses/${quiz.course.id}` : '/instructor/quizzes'

  // Saves the settings with the given status. A new quiz is always created as a draft.
  async function saveAs(status, text) {
    const details = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      passing_score: Number(form.passing_score),
      time_limit: Number(form.time_limit) || 0,
      max_attempts: Number(form.max_attempts) || 1,
      is_required: form.is_required,
      status,
    }

    if (!quiz) {
      const result = await save.run(() => instructorService.createQuiz(form.course_id, details))
      if (result) navigate(`/instructor/quizzes/${result.quiz.id}`, { replace: true, state: { notice: { tone: 'good', text: 'Quiz created as a draft. Now add its questions.' } } })
      return
    }

    const result = await save.run(() => instructorService.updateQuiz(quiz.id, details))
    if (result) {
      setSavedForm(form)
      setNotice({ tone: 'good', text })
      reload()
    }
  }

  function submit(event) {
    event.preventDefault()
    // The button that was pressed says which status to save.
    const action = event.nativeEvent.submitter?.value
    if (action === 'publish') saveAs('published', 'The quiz is published. Students of the course can take it.')
    else if (action === 'unpublish') saveAs('draft', 'The quiz is a draft again. Students no longer see it.')
    else saveAs(quiz?.status || 'draft', 'Quiz settings saved.')
  }

  async function confirm() {
    const result = await save.run(asking.run)
    setAsking(null)
    if (result) asking.done()
  }

  return (
    <div className="ad-page">
      {/* The dialogs have forms of their own, so they stay outside this form. */}
      <form className="qe-form" onSubmit={submit}>
      <header className="cb-top">
        <Link to="/instructor/quizzes" className="ad-back">
          <AdminIcon name="arrowLeft" size={18} />
          Quizzes
        </Link>
        <div className="cb-top-title">
          <strong>{quiz?.title || 'New Quiz'}</strong>
          <Badge status={quiz?.status || 'draft'} />
          {quiz?.is_ai_generated && <span className="ad-chip">AI Generated</span>}
        </div>
        <div className="ad-actions">
          {quiz && (
            <Link to={back} className="pill-button is-outline is-small">View Course</Link>
          )}
          {published ? (
            <>
              <button type="submit" name="action" value="unpublish" className="pill-button is-outline is-small" disabled={save.busy}>Unpublish</button>
              <button type="submit" name="action" value="save" className="pill-button is-small" disabled={save.busy}>{save.busy ? 'Saving…' : 'Save changes'}</button>
            </>
          ) : (
            <>
              <button type="submit" name="action" value="save" className="pill-button is-outline is-small" disabled={save.busy}>{quiz ? 'Save as draft' : 'Create quiz'}</button>
              {quiz && (
                <button type="submit" name="action" value="publish" className="pill-button is-small" disabled={save.busy || questions.length === 0} title={questions.length === 0 ? 'Add at least one question first' : undefined}>
                  Publish quiz
                </button>
              )}
            </>
          )}
        </div>
      </header>

      <Notice notice={notice} onClose={() => setNotice(null)} />
      <FormError error={save.error} />

      <div className="qe-layout">
        <Settings form={form} setForm={setForm} courses={courses} quiz={quiz} errors={save.errors} />

        <section className="qe-questions" aria-label="Questions">
          <div className="cb-step-head">
            <div>
              <h2>Questions</h2>
              <p className="ad-muted">
                {questions.length} {questions.length === 1 ? 'question' : 'questions'} · {questions.reduce((sum, question) => sum + question.points, 0)} points in total
              </p>
            </div>
            {quiz && (
              <button type="button" className="pill-button is-small" onClick={() => setDialog({})}>
                <AdminIcon name="plus" size={16} />
                Add Question
              </button>
            )}
          </div>

          {!quiz && (
            <div className="ad-card qe-empty">
              <AdminIcon name="grading" size={40} />
              <h2>Ready to Draft Your Quiz</h2>
              <p className="ad-muted">Choose a course, give the quiz a title, then press "Create quiz". After that you can add its questions here.</p>
            </div>
          )}

          {quiz && questions.length === 0 && (
            <div className="ad-card qe-empty">
              <AdminIcon name="grading" size={40} />
              <h2>No Questions Yet</h2>
              <p className="ad-muted">A quiz needs at least one question before it can be published.</p>
              <button type="button" className="pill-button" onClick={() => setDialog({})}>
                <AdminIcon name="plus" size={18} />
                Add the first question
              </button>
            </div>
          )}

          {questions.map((question, index) => (
            <QuestionCard
              key={question.id}
              question={question}
              index={index}
              onEdit={() => setDialog({ question })}
              onDelete={() => setAsking({ heading: 'Delete this question?', text: 'The question will be removed from the quiz.', action: 'Delete question', run: () => instructorService.deleteQuestion(question.id), done: reload })}
            />
          ))}

          {quiz && (
            <div className="ad-card cb-danger">
              <div>
                <h2>Delete Quiz</h2>
                <p className="ad-muted">Removes the quiz with its questions. This cannot be undone.</p>
              </div>
              <button
                type="button"
                className="pill-button is-outline"
                onClick={() =>
                  setAsking({
                    heading: 'Delete this quiz?',
                    text: `"${quiz.title}" and its questions will be removed. This cannot be undone.`,
                    action: 'Delete quiz',
                    run: () => instructorService.deleteQuiz(quiz.id),
                    done: () => navigate('/instructor/quizzes', { replace: true, state: { notice: { tone: 'good', text: `"${quiz.title}" is deleted.` } } }),
                  })
                }
              >
                Delete quiz
              </button>
            </div>
          )}
        </section>
      </div>
      </form>

      {dialog && (
        <QuestionForm
          quizId={quiz.id}
          question={dialog.question}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null)
            reload()
          }}
        />
      )}
      {asking && <Confirm danger heading={asking.heading} text={asking.text} action={asking.action} busy={save.busy} onConfirm={confirm} onClose={() => setAsking(null)} />}
    </div>
  )
}

// The quiz editor: settings on the left, questions on the right.
// Without a quiz id in the address it creates a new quiz.
export default function QuizEditorPage() {
  const { quizId } = useParams()
  const details = useLoad(`quiz-${quizId || 'new'}`, () => (quizId ? instructorService.quiz(quizId) : Promise.resolve(null)))
  const courses = useLoad('courses', instructorService.courses)

  const quiz = quizId ? details.data : null
  const waiting = quizId ? !quiz : !courses.data

  if (waiting) {
    const source = quizId ? details : courses
    return (
      <div className="ad-page">
        <ListState loading={source.loading} error={source.error} onRetry={source.reload} />
      </div>
    )
  }

  return <Editor key={quiz?.id || 'new'} quiz={quiz} courses={courses.data || []} reload={details.reload} />
}
