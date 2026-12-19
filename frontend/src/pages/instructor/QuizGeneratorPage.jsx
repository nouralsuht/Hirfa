import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import { ListState } from '../../components/admin/ui'
import { useLoad } from '../../features/admin/useLoad'
import { instructorService } from '../../features/instructor/instructorService'
import { questionTypes } from '../../features/learning/format'
import { Check, Field } from './builder/parts'
import { useSave } from './builder/useSave'

const difficulties = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
]

// The AI quiz generator. The instructor chooses a course and writes the topics;
// the AI writes a draft quiz about them, which then opens in the quiz editor
// to be checked, changed and published.
export default function QuizGeneratorPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const courses = useLoad('courses', instructorService.courses)
  const generate = useSave()
  const [form, setForm] = useState({
    course_id: params.get('course') || '',
    topics: '',
    question_count: '5',
    difficulty: 'medium',
    question_types: ['multiple_choice', 'true_false'],
  })

  const set = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }))

  function toggleType(type, wanted) {
    setForm((current) => ({
      ...current,
      question_types: wanted ? [...current.question_types, type] : current.question_types.filter((item) => item !== type),
    }))
  }

  const ready = form.course_id && form.topics.trim().length >= 3 && form.question_types.length > 0

  async function submit(event) {
    event.preventDefault()
    if (!ready || generate.busy) return

    const result = await generate.run(() =>
      instructorService.generateQuiz(form.course_id, {
        topics: form.topics.trim(),
        question_count: Math.min(15, Math.max(1, Number(form.question_count) || 5)),
        difficulty: form.difficulty,
        question_types: form.question_types,
      }),
    )

    if (result) {
      const written = result.quiz.questions.length
      navigate(`/instructor/quizzes/${result.quiz.id}`, {
        state: { notice: { tone: 'good', text: `The AI wrote ${written} ${written === 1 ? 'question' : 'questions'} as a draft. Check every question and its answer before you publish the quiz.` } },
      })
    }
  }

  if (!courses.data) {
    return (
      <div className="ad-page">
        <ListState loading={courses.loading} error={courses.error} onRetry={courses.reload} />
      </div>
    )
  }

  return (
    <div className="ad-page">
      <header className="cb-top">
        <Link to="/instructor/quizzes" className="ad-back">
          <AdminIcon name="arrowLeft" size={18} />
          Quizzes
        </Link>
        <div className="cb-top-title">
          <strong>Generate AI Quiz</strong>
          <span className="ad-chip">
            <AdminIcon name="spark" size={14} />
            AI
          </span>
        </div>
      </header>

      <div className="qe-layout qg-layout">
        <form className="ad-card qe-settings" onSubmit={submit}>
          <div>
            <h2>What Should the Quiz Cover?</h2>
            <p className="ad-muted">Choose the course and write the topics. The AI uses them, together with your lesson notes.</p>
          </div>

          <Field label="Course" hint={courses.data.length === 0 ? 'Create a course first.' : ''}>
            <select value={form.course_id} onChange={set('course_id')} required disabled={generate.busy}>
              <option value="">Choose a course</option>
              {courses.data.map((course) => (
                <option key={course.id} value={course.id}>{course.title}</option>
              ))}
            </select>
          </Field>

          <Field label="Topics" hint={`${form.topics.length} / 2000 · one topic per line, or a short description`}>
            <textarea
              rows={6}
              value={form.topics}
              onChange={set('topics')}
              maxLength={2000}
              required
              disabled={generate.busy}
              placeholder={'For example:\nTrimming at the leather-hard stage\nKiln safety and slow preheating\nFood-safe glazes'}
            />
          </Field>

          <div className="cb-row is-two">
            <Field label="Questions">
              <input type="number" min="1" max="15" value={form.question_count} onChange={set('question_count')} required disabled={generate.busy} />
            </Field>
            <Field label="Difficulty">
              <select value={form.difficulty} onChange={set('difficulty')} disabled={generate.busy}>
                {difficulties.map((difficulty) => (
                  <option key={difficulty.value} value={difficulty.value}>{difficulty.label}</option>
                ))}
              </select>
            </Field>
          </div>

          <fieldset className="qg-types" disabled={generate.busy}>
            <legend>Question types</legend>
            {Object.entries(questionTypes).map(([type, label]) => (
              <Check key={type} label={label} checked={form.question_types.includes(type)} onChange={(wanted) => toggleType(type, wanted)} />
            ))}
            {form.question_types.length === 0 && <p className="ad-error">Choose at least one type.</p>}
          </fieldset>

          <button type="submit" className="pill-button" disabled={!ready || generate.busy}>
            <AdminIcon name="spark" size={18} />
            {generate.busy ? 'Generating…' : 'Generate with AI'}
          </button>
          <p className="ad-muted">Short answer and essay questions are graded by you, not by the AI.</p>
        </form>

        <section aria-live="polite">
          {generate.busy ? (
            <div className="ad-card qe-empty">
              <span className="qg-spinner" aria-hidden="true" />
              <h2>Writing Your Quiz…</h2>
              <p className="ad-muted">The AI is writing {form.question_count} {Number(form.question_count) === 1 ? 'question' : 'questions'} about your topics. This can take up to a minute. Please keep this page open.</p>
            </div>
          ) : generate.error ? (
            <div className="ad-card qe-empty">
              <AdminIcon name="warning" size={40} />
              <h2>Could Not Generate the Quiz</h2>
              <p className="ad-error" role="alert">{generate.error}</p>
              <button type="button" className="pill-button is-outline" onClick={submit} disabled={!ready}>
                <AdminIcon name="refresh" size={18} />
                Try again
              </button>
            </div>
          ) : (
            <div className="ad-card qe-empty">
              <AdminIcon name="spark" size={40} />
              <h2>Ready to Draft Your Quiz</h2>
              <p className="ad-muted">Choose a course and enter the topics on the left, then press “Generate with AI”. The quiz is saved as a draft and opens in the quiz editor, where you can change every question before students see it.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
