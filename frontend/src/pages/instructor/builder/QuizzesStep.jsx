import { useState } from 'react'
import { Link } from 'react-router-dom'
import AdminIcon from '../../../components/admin/AdminIcon'
import { Badge, Confirm, Overlay } from '../../../components/admin/ui'
import { instructorService } from '../../../features/instructor/instructorService'
import { questionTypes } from '../../../features/learning/format'
import QuestionForm from './QuestionForm'
import { Check, Field, FormError, StepHead } from './parts'
import { useSave } from './useSave'

// ---------- quiz ----------

function QuizForm({ courseId, quiz, onClose, onSaved }) {
  const save = useSave()
  const [form, setForm] = useState({
    title: quiz?.title || '',
    description: quiz?.description || '',
    passing_score: quiz ? String(Number(quiz.passing_score)) : '80',
    time_limit: quiz ? String(quiz.time_limit) : '10',
    max_attempts: quiz ? String(quiz.max_attempts) : '3',
    is_required: quiz ? Boolean(quiz.is_required) : true,
    status: quiz?.status || 'draft',
  })
  const set = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }))

  async function submit(event) {
    event.preventDefault()
    const details = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim() || null,
      passing_score: Number(form.passing_score),
      time_limit: Number(form.time_limit) || 0,
      max_attempts: Number(form.max_attempts) || 1,
    }
    const result = await save.run(() => (quiz ? instructorService.updateQuiz(quiz.id, details) : instructorService.createQuiz(courseId, details)))
    if (result) onSaved()
  }

  return (
    <Overlay eyebrow="Checkpoint Quiz" heading={quiz ? 'Edit Quiz' : 'Add Quiz'} onClose={onClose}>
      <form className="ad-form" onSubmit={submit}>
        <Field label="Quiz Title">
          <input value={form.title} onChange={set('title')} maxLength={255} required />
        </Field>
        <Field label="Description (optional)">
          <textarea rows={2} value={form.description} onChange={set('description')} maxLength={2000} />
        </Field>
        <div className="cb-row">
          <Field label="Passing Score (%)">
            <input type="number" min="0" max="100" value={form.passing_score} onChange={set('passing_score')} required />
          </Field>
          <Field label="Time Limit (minutes)" hint="0 means no limit.">
            <input type="number" min="0" value={form.time_limit} onChange={set('time_limit')} required />
          </Field>
          <Field label="Attempts Allowed">
            <input type="number" min="1" max="20" value={form.max_attempts} onChange={set('max_attempts')} required />
          </Field>
        </div>
        {quiz && (
          <Field label="Status" hint="Students only see a published quiz. It needs at least one question first.">
            <select value={form.status} onChange={set('status')}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
        )}
        <Check label="Required to finish the course" checked={form.is_required} onChange={(value) => setForm((current) => ({ ...current, is_required: value }))} />
        <FormError error={save.error} />
        <div className="ad-form-actions">
          <button type="button" className="pill-button is-outline" onClick={onClose} disabled={save.busy}>Cancel</button>
          <button type="submit" className="pill-button" disabled={save.busy}>{save.busy ? 'Saving…' : 'Save Quiz'}</button>
        </div>
      </form>
    </Overlay>
  )
}

// ---------- project ----------

function ProjectForm({ courseId, project, onClose, onSaved }) {
  const save = useSave()
  const [form, setForm] = useState({
    title: project?.title || '',
    description: project?.description || '',
    instructions: project?.instructions || '',
    total_stages: project ? String(project.total_stages) : '3',
    max_grade: project ? String(project.max_grade) : '100',
    passing_grade: project ? String(project.passing_grade) : '60',
    is_required: project ? Boolean(project.is_required) : true,
  })
  const set = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }))

  async function submit(event) {
    event.preventDefault()
    const details = {
      ...form,
      title: form.title.trim(),
      total_stages: Number(form.total_stages) || 1,
      max_grade: Number(form.max_grade) || 1,
      passing_grade: Number(form.passing_grade) || 0,
      example_image: project?.example_image || null,
    }
    const result = await save.run(() => (project ? instructorService.updateProject(project.id, details) : instructorService.createProject(courseId, details)))
    if (result) onSaved()
  }

  return (
    <Overlay side eyebrow="Capstone Project" heading={project ? 'Edit Project' : 'Add Project'} onClose={onClose}>
      <form className="ad-form" onSubmit={submit}>
        <Field label="Project Title">
          <input value={form.title} onChange={set('title')} maxLength={255} required />
        </Field>
        <Field label="Description" hint="What the student makes.">
          <textarea rows={3} value={form.description} onChange={set('description')} maxLength={5000} required />
        </Field>
        <Field label="Instructions" hint="The steps, and what photo to send at each stage.">
          <textarea rows={5} value={form.instructions} onChange={set('instructions')} maxLength={10000} required />
        </Field>
        <div className="cb-row">
          <Field label="Stages" hint="One photo per stage.">
            <input type="number" min="1" max="20" value={form.total_stages} onChange={set('total_stages')} required />
          </Field>
          <Field label="Maximum Grade">
            <input type="number" min="1" max="100" value={form.max_grade} onChange={set('max_grade')} required />
          </Field>
          <Field label="Passing Grade">
            <input type="number" min="0" max={form.max_grade} value={form.passing_grade} onChange={set('passing_grade')} required />
          </Field>
        </div>
        <Check label="Required to finish the course" checked={form.is_required} onChange={(value) => setForm((current) => ({ ...current, is_required: value }))} />
        <FormError error={save.error} />
        <div className="ad-form-actions">
          <button type="button" className="pill-button is-outline" onClick={onClose} disabled={save.busy}>Cancel</button>
          <button type="submit" className="pill-button" disabled={save.busy}>{save.busy ? 'Saving…' : 'Save Project'}</button>
        </div>
      </form>
    </Overlay>
  )
}

// Step 4: the quizzes with their questions, and the projects.
export default function QuizzesStep({ course, reload }) {
  const save = useSave()
  const [dialog, setDialog] = useState(null) // { kind: 'quiz' | 'question' | 'project', item, quizId }
  const [asking, setAsking] = useState(null)
  const [openQuiz, setOpenQuiz] = useState(null)

  function saved() {
    setDialog(null)
    reload()
  }

  async function confirm() {
    const result = await save.run(asking.run)
    setAsking(null)
    if (result) reload()
  }

  return (
    <div className="cb-step">
      <StepHead step={4} heading="Quizzes & Capstone Projects" lead="Check what students learned with quizzes, and let them make something with a project you review stage by stage. Both are optional." />

      <section className="ad-card">
        <div className="ad-card-head">
          <div>
            <h2>Checkpoint Quizzes</h2>
            <p>{course.quizzes.length} {course.quizzes.length === 1 ? 'quiz' : 'quizzes'}</p>
          </div>
          {/* A new quiz is made on the quiz page, with this course already chosen */}
          <Link to={`/instructor/quizzes/new?course=${course.id}`} className="pill-button is-small">
            <AdminIcon name="plus" size={16} />
            Add Quiz
          </Link>
        </div>

        {course.quizzes.length === 0 && <p className="ad-muted">No quizzes yet.</p>}

        {course.quizzes.map((quiz, index) => {
          const open = openQuiz === quiz.id
          return (
            <div className="cb-quiz" key={quiz.id}>
              <div className="cb-quiz-head">
                <button type="button" className="cb-lesson-row" aria-expanded={open} onClick={() => setOpenQuiz(open ? null : quiz.id)}>
                  <span className="cb-number">Q{index + 1}</span>
                  <strong>{quiz.title}</strong>
                  <span className="ad-muted">
                    {quiz.questions.length} {quiz.questions.length === 1 ? 'question' : 'questions'} · {Number(quiz.passing_score)}% to pass
                  </span>
                  <Badge status={quiz.status} />
                </button>
                <div className="ad-actions">
                  <button type="button" className="ad-icon-button" onClick={() => setDialog({ kind: 'quiz', item: quiz })} aria-label={`Edit quiz ${quiz.title}`} title="Edit quiz">
                    <AdminIcon name="edit" size={18} />
                  </button>
                  <button
                    type="button"
                    className="ad-icon-button is-bad"
                    aria-label={`Delete quiz ${quiz.title}`}
                    title="Delete quiz"
                    onClick={() => setAsking({ heading: 'Delete this quiz?', text: `"${quiz.title}" and its questions will be removed. This cannot be undone.`, action: 'Delete quiz', run: () => instructorService.deleteQuiz(quiz.id) })}
                  >
                    <AdminIcon name="trash" size={18} />
                  </button>
                </div>
              </div>

              {open && (
                <div className="cb-questions">
                  {quiz.questions.length === 0 && <p className="ad-muted">No questions yet. Add one, then set the quiz to Published.</p>}
                  <ol>
                    {quiz.questions.map((question) => (
                      <li key={question.id}>
                        <div>
                          <strong>{question.question_text}</strong>
                          <span className="ad-muted">
                            {questionTypes[question.question_type]} · {question.points} {question.points === 1 ? 'point' : 'points'}
                          </span>
                        </div>
                        <div className="ad-actions">
                          <button type="button" className="ad-icon-button" onClick={() => setDialog({ kind: 'question', item: question, quizId: quiz.id })} aria-label="Edit question" title="Edit question">
                            <AdminIcon name="edit" size={18} />
                          </button>
                          <button
                            type="button"
                            className="ad-icon-button is-bad"
                            aria-label="Delete question"
                            title="Delete question"
                            onClick={() => setAsking({ heading: 'Delete this question?', text: 'The question will be removed from the quiz.', action: 'Delete question', run: () => instructorService.deleteQuestion(question.id) })}
                          >
                            <AdminIcon name="trash" size={18} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <button type="button" className="pill-button is-outline is-small" onClick={() => setDialog({ kind: 'question', quizId: quiz.id })}>
                    <AdminIcon name="plus" size={16} />
                    Add Question
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </section>

      <section className="ad-card">
        <div className="ad-card-head">
          <div>
            <h2>Capstone Projects</h2>
            <p>{course.projects.length} {course.projects.length === 1 ? 'project' : 'projects'}</p>
          </div>
          <Link to={`/instructor/projects/new?course=${course.id}`} className="pill-button is-small">
            <AdminIcon name="plus" size={16} />
            Add Project
          </Link>
        </div>

        {course.projects.length === 0 && <p className="ad-muted">No projects yet.</p>}

        {course.projects.map((project) => (
          <div className="cb-quiz" key={project.id}>
            <div className="cb-quiz-head">
              <div className="cb-lesson-row is-static">
                <strong>{project.title}</strong>
                <span className="ad-muted">
                  {project.total_stages} {project.total_stages === 1 ? 'stage' : 'stages'} · pass {project.passing_grade} of {project.max_grade}
                </span>
                <span className="ad-badge">{project.is_required ? 'Required' : 'Optional'}</span>
              </div>
              <div className="ad-actions">
                <button type="button" className="ad-icon-button" onClick={() => setDialog({ kind: 'project', item: project })} aria-label={`Edit project ${project.title}`} title="Edit project">
                  <AdminIcon name="edit" size={18} />
                </button>
                <button
                  type="button"
                  className="ad-icon-button is-bad"
                  aria-label={`Delete project ${project.title}`}
                  title="Delete project"
                  onClick={() => setAsking({ heading: 'Delete this project?', text: `"${project.title}" will be removed. This cannot be undone.`, action: 'Delete project', run: () => instructorService.deleteProject(project.id) })}
                >
                  <AdminIcon name="trash" size={18} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </section>

      <FormError error={save.error} />

      {dialog?.kind === 'quiz' && <QuizForm courseId={course.id} quiz={dialog.item} onClose={() => setDialog(null)} onSaved={saved} />}
      {dialog?.kind === 'question' && <QuestionForm quizId={dialog.quizId} question={dialog.item} onClose={() => setDialog(null)} onSaved={saved} />}
      {dialog?.kind === 'project' && <ProjectForm courseId={course.id} project={dialog.item} onClose={() => setDialog(null)} onSaved={saved} />}
      {asking && <Confirm danger heading={asking.heading} text={asking.text} action={asking.action} busy={save.busy} onConfirm={confirm} onClose={() => setAsking(null)} />}
    </div>
  )
}
