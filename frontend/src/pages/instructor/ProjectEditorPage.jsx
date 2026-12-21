import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import { messageOf } from '../../features/admin/adminService'
import { Confirm, ListState, Notice } from '../../components/admin/ui'
import { useLoad } from '../../features/admin/useLoad'
import { instructorService } from '../../features/instructor/instructorService'
import { useUnsavedWarning } from '../../features/instructor/useUnsavedWarning'
import { fileUrl } from '../../features/learning/learningService'
import { Check, Field, FormError } from './builder/parts'
import { useSave } from './builder/useSave'

const MAX_STAGES = 20
const MAX_PHOTO = 5 * 1024 * 1024 // 5 MB

// The example photo: a drop area while there is none, the photo with
// "Replace" and "Remove" when there is one.
function ExamplePhoto({ value, onChange }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [over, setOver] = useState(false)

  async function upload(file) {
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return setError('Choose a PNG, JPG or WEBP photo.')
    if (file.size > MAX_PHOTO) return setError('This photo is larger than 5 MB. Please choose a smaller one.')

    setUploading(true)
    setError('')
    try {
      const { url } = await instructorService.upload(file)
      onChange(url)
    } catch (requestError) {
      setError(messageOf(requestError, 'Could not upload this photo.'))
    } finally {
      setUploading(false)
    }
  }

  function pick(event) {
    upload(event.target.files[0])
    event.target.value = ''
  }

  function drop(event) {
    event.preventDefault()
    setOver(false)
    upload(event.dataTransfer.files[0])
  }

  const picker = (label, outline = true) => (
    <label className={`pill-button is-small${outline ? ' is-outline' : ''}`}>
      {uploading ? 'Uploading…' : label}
      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={pick} disabled={uploading} className="visually-hidden" />
    </label>
  )

  return (
    <div className="pj-photo">
      {value ? (
        <div className="pj-photo-current">
          <img src={fileUrl(value)} alt="The expected final result" />
          <div className="ad-actions">
            {picker('Replace')}
            <button type="button" className="pill-button is-outline is-small" onClick={() => onChange('')} disabled={uploading}>Remove</button>
          </div>
        </div>
      ) : (
        <div
          className={`pj-drop${over ? ' is-over' : ''}`}
          onDragOver={(event) => {
            event.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
        >
          <AdminIcon name="image" size={36} />
          <strong>Drag and drop your example photo here</strong>
          <span className="ad-muted">PNG, JPG or WEBP, up to 5 MB</span>
          {picker('Browse file')}
        </div>
      )}
      {error && <p className="ad-error" role="alert">{error}</p>}
    </div>
  )
}

// What the student will see on the project card, updated while the instructor types.
function Preview({ form, courseTitle }) {
  const max = Number(form.max_grade) || 0
  const passing = Number(form.passing_grade) || 0

  return (
    <aside className="ad-card pj-preview" aria-label="Student preview">
      <p className="ad-eyebrow">Student preview</p>
      <div className="pj-preview-image">
        {form.example_image ? <img src={fileUrl(form.example_image)} alt="" /> : <AdminIcon name="image" size={40} />}
        <span className={`ad-badge ${form.is_required ? 'is-good' : 'is-plain'}`}>{form.is_required ? 'Required' : 'Optional'}</span>
      </div>
      <p className="ad-muted">{courseTitle || 'Your course'}</p>
      <h2>{form.title.trim() || 'Project title'}</h2>
      <p className="pj-preview-text">{form.description.trim() || 'The short description of the project shows here.'}</p>
      <dl className="pj-preview-facts">
        <div>
          <dt>Stages</dt>
          <dd>Stage 1 of {form.total_stages} · one after the other</dd>
        </div>
        <div>
          <dt>Passing grade</dt>
          <dd>{passing} / {max}{max > 0 ? ` (${Math.round((passing / max) * 100)}%)` : ''}</dd>
        </div>
      </dl>
    </aside>
  )
}

function Editor({ project, courses }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const save = useSave()
  const [notice, setNotice] = useState(null)
  const [asking, setAsking] = useState(null) // 'leave' or 'delete'
  const [changed, setChanged] = useState(false)
  useUnsavedWarning(changed && !save.busy)
  const [form, setForm] = useState({
    course_id: params.get('course') || '',
    title: project?.title || '',
    description: project?.description || '',
    instructions: project?.instructions || '',
    example_image: project?.example_image || '',
    total_stages: project?.total_stages || 3,
    max_grade: project ? String(project.max_grade) : '100',
    passing_grade: project ? String(project.passing_grade) : '70',
    is_required: project ? Boolean(project.is_required) : true,
  })

  function change(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
    setChanged(true)
  }
  const set = (name) => (event) => change(name, event.target.value)

  const stages = (value) => change('total_stages', Math.min(MAX_STAGES, Math.max(1, Number(value) || 1)))
  const passingTooHigh = Number(form.passing_grade) > Number(form.max_grade)
  const courseTitle = project ? project.course.title : courses.find((course) => String(course.id) === form.course_id)?.title

  async function submit(event) {
    event.preventDefault()
    if (passingTooHigh) return

    const details = {
      title: form.title.trim(),
      description: form.description.trim(),
      instructions: form.instructions.trim(),
      example_image: form.example_image || null,
      total_stages: form.total_stages,
      max_grade: Number(form.max_grade),
      passing_grade: Number(form.passing_grade),
      is_required: form.is_required,
    }

    if (!project) {
      const result = await save.run(() => instructorService.createProject(form.course_id, details))
      if (result) navigate('/instructor/projects', { state: { notice: { tone: 'good', text: `"${details.title}" is created.` } } })
      return
    }

    const result = await save.run(() => instructorService.updateProject(project.id, details))
    if (result) {
      setChanged(false)
      setNotice({ tone: 'good', text: 'Project saved.' })
    }
  }

  async function deleteProject() {
    const result = await save.run(() => instructorService.deleteProject(project.id))
    setAsking(null)
    if (result) navigate('/instructor/projects', { replace: true, state: { notice: { tone: 'good', text: `"${project.title}" is deleted.` } } })
  }

  const leave = () => (changed ? setAsking('leave') : navigate('/instructor/projects'))

  return (
    <div className="ad-page">
      {/* The dialogs stay outside the form. */}
      <form className="qe-form" onSubmit={submit}>
        <header className="cb-top">
          <button type="button" className="ad-back" onClick={leave}>
            <AdminIcon name="arrowLeft" size={18} />
            Projects
          </button>
          <div className="cb-top-title">
            <strong>{project ? project.title : 'New Project'}</strong>
          </div>
          <div className="ad-actions">
            <button type="button" className="pill-button is-outline is-small" onClick={leave} disabled={save.busy}>Cancel</button>
            <button type="submit" className="pill-button is-small" disabled={save.busy || (!project && courses.length === 0)}>
              {save.busy ? 'Saving…' : project ? 'Save changes' : 'Create project'}
            </button>
          </div>
        </header>

        <Notice notice={notice} onClose={() => setNotice(null)} />
        <FormError error={save.error} />

        <div className="pj-layout">
          <div className="pj-form">
            <section className="ad-card pj-card">
              <div>
                <h2>Project Basics</h2>
                <p className="ad-muted">A stage-based, hands-on assignment that belongs to one of your courses.</p>
              </div>

              {project ? (
                <Field label="Course">
                  <input value={project.course.title} readOnly />
                </Field>
              ) : (
                <Field label="Course" required error={save.errors.course_id?.[0]} hint={courses.length === 0 ? 'Create a course first.' : ''}>
                  <select value={form.course_id} onChange={set('course_id')} required>
                    <option value="">Select one of your courses…</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>{course.title}</option>
                    ))}
                  </select>
                </Field>
              )}

              <Field label="Project title" required error={save.errors.title?.[0]} hint={`${form.title.length} / 255`}>
                <input value={form.title} onChange={set('title')} maxLength={255} required placeholder="For example: Pulled-Handle Stoneware Mug" />
              </Field>
              <Field label="Short description" required error={save.errors.description?.[0]}>
                <textarea rows={3} value={form.description} onChange={set('description')} maxLength={5000} required placeholder="Briefly summarize what students will make…" />
              </Field>
              <Field label="Instructions" required error={save.errors.instructions?.[0]} hint="Explain what students should do in each stage. Tip: start each stage on a new line, for example “Stage 1: Shape the base”.">
                <textarea rows={9} value={form.instructions} onChange={set('instructions')} maxLength={10000} required placeholder={'Stage 1: Shape the base\nCenter the clay and pull an even wall.\n\nStage 2: …'} />
              </Field>
            </section>

            <section className="ad-card pj-card">
              <div>
                <h2>Example Image</h2>
                <p className="ad-muted">Show the expected final result, so students know what to aim for. Optional.</p>
              </div>
              <ExamplePhoto value={form.example_image} onChange={(url) => change('example_image', url)} />
            </section>

            <section className="ad-card pj-card">
              <div>
                <h2>Stages &amp; Grading</h2>
                <p className="ad-muted">Students send one photo per stage, and you review each of them.</p>
              </div>

              <div className="ad-field">
                <span>Number of stages</span>
                <div className="pj-stepper">
                  <button type="button" onClick={() => stages(form.total_stages - 1)} disabled={form.total_stages <= 1} aria-label="One stage less">−</button>
                  <input type="number" min="1" max={MAX_STAGES} value={form.total_stages} onChange={(event) => stages(event.target.value)} aria-label="Number of stages" />
                  <button type="button" onClick={() => stages(form.total_stages + 1)} disabled={form.total_stages >= MAX_STAGES} aria-label="One stage more">+</button>
                </div>
                <small>From 1 to {MAX_STAGES}, done in order.</small>
                {save.errors.total_stages?.[0] && <small className="ad-field-error" role="alert">{save.errors.total_stages[0]}</small>}
              </div>

              <div className="cb-row is-two">
                <Field label="Max grade" required error={save.errors.max_grade?.[0]}>
                  <input type="number" min="1" max="100" value={form.max_grade} onChange={set('max_grade')} required />
                </Field>
                <Field label="Passing grade" required error={save.errors.passing_grade?.[0]}>
                  <input type="number" min="0" max="100" value={form.passing_grade} onChange={set('passing_grade')} required />
                </Field>
              </div>
              {passingTooHigh && <p className="ad-error" role="alert">The passing grade cannot be higher than the max grade.</p>}

              <Check label="Required to complete the course (students must pass this project to earn the certificate)" checked={form.is_required} onChange={(value) => change('is_required', value)} />
            </section>

            {project && (
              <div className="ad-card cb-danger">
                <div>
                  <h2>Delete Project</h2>
                  <p className="ad-muted">Removes the project with the stage photos and grades students have for it. This cannot be undone.</p>
                </div>
                <button type="button" className="pill-button is-outline" onClick={() => setAsking('delete')}>Delete project</button>
              </div>
            )}
          </div>

          <Preview form={form} courseTitle={courseTitle} />
        </div>
      </form>

      {asking === 'leave' && (
        <Confirm
          danger
          heading="Discard unsaved changes?"
          text="You have unsaved changes to this project. Leaving now will discard your edits."
          action="Discard changes"
          onConfirm={() => navigate('/instructor/projects')}
          onClose={() => setAsking(null)}
        />
      )}
      {asking === 'delete' && (
        <Confirm
          danger
          heading="Delete this project?"
          text={`"${project.title}" will be removed together with the stage photos and grades students have for it. This cannot be undone.`}
          action="Delete project"
          busy={save.busy}
          onConfirm={deleteProject}
          onClose={() => setAsking(null)}
        />
      )}
    </div>
  )
}

// The project editor: the form on the left, the student preview on the right.
// Without a project id in the address it creates a new project.
export default function ProjectEditorPage() {
  const { projectId } = useParams()
  const details = useLoad(`project-${projectId || 'new'}`, () => (projectId ? instructorService.project(projectId) : Promise.resolve(null)))
  const courses = useLoad('courses', instructorService.courses)

  const project = projectId ? details.data : null
  const waiting = projectId ? !project : !courses.data

  if (waiting) {
    const source = projectId ? details : courses
    return (
      <div className="ad-page">
        <ListState loading={source.loading} error={source.error} onRetry={source.reload} />
      </div>
    )
  }

  return <Editor key={project?.id || 'new'} project={project} courses={courses.data || []} />
}
