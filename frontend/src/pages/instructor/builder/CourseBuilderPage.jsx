import { useState } from 'react'
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import AdminIcon from '../../../components/admin/AdminIcon'
import { Badge, Confirm, ListState, Notice } from '../../../components/admin/ui'
import { useLoad } from '../../../features/admin/useLoad'
import { catalogService } from '../../../features/catalog/catalogService'
import { instructorService } from '../../../features/instructor/instructorService'
import BasicInfoStep from './BasicInfoStep'
import CurriculumStep from './CurriculumStep'
import MaterialsStep from './MaterialsStep'
import QuizzesStep from './QuizzesStep'
import { FormError, StepHead } from './parts'
import { useSave } from './useSave'

const steps = ['Basic Info', 'Curriculum', 'Materials', 'Quizzes & Projects', 'Review & Publish']

// What is done in the course so far. Only "lessons" is needed to publish.
function checksOf(course) {
  const lessons = course.sections.flatMap((section) => section.lessons)
  const previews = lessons.filter((lesson) => lesson.is_preview).length
  const required = course.materials.filter((material) => material.is_required).length

  return [
    {
      done: Boolean(course.thumbnail && course.learning_outcomes),
      step: 1,
      text: course.thumbnail && course.learning_outcomes ? 'Basic info, thumbnail and outcomes complete' : `Basic info saved. Still missing: ${[!course.thumbnail && 'a thumbnail', !course.learning_outcomes && 'learning outcomes'].filter(Boolean).join(' and ')}`,
    },
    {
      done: lessons.length > 0,
      needed: true,
      step: 2,
      text: lessons.length > 0
        ? `Curriculum ready (${course.sections.length} ${course.sections.length === 1 ? 'section' : 'sections'}, ${lessons.length} ${lessons.length === 1 ? 'lesson' : 'lessons'}, ${previews} free ${previews === 1 ? 'preview' : 'previews'})`
        : 'Add at least one lesson. A course cannot be published without lessons',
    },
    {
      done: course.materials.length > 0,
      step: 3,
      text: course.materials.length > 0 ? `Materials and tools listed (${required} required ${required === 1 ? 'item' : 'items'})` : 'No materials listed (optional)',
    },
    {
      done: course.quizzes.length + course.projects.length > 0,
      step: 4,
      text: course.quizzes.length + course.projects.length > 0
        ? `${course.quizzes.length} ${course.quizzes.length === 1 ? 'quiz' : 'quizzes'} and ${course.projects.length} ${course.projects.length === 1 ? 'project' : 'projects'} added`
        : 'No quiz or project added (optional)',
    },
  ]
}

// Step 5: a checklist, then publish, unpublish or delete.
function ReviewStep({ course, checks, goTo, onChanged, onDeleted }) {
  const save = useSave()
  const [deleting, setDeleting] = useState(false)
  const published = course.status === 'published'
  const archived = course.status === 'archived'
  const canPublish = checks.every((check) => check.done || !check.needed)
  const draftQuizzes = course.quizzes.filter((quiz) => quiz.status !== 'published').length

  async function toggle() {
    const result = await save.run(() => (published ? instructorService.unpublishCourse(course.id) : instructorService.publishCourse(course.id)))
    if (result) onChanged(published ? 'The course is hidden from the catalog. Enrolled students keep their access.' : 'The course is live in the Hirfa catalog.')
  }

  async function remove() {
    const result = await save.run(() => instructorService.deleteCourse(course.id))
    setDeleting(false)
    if (result) onDeleted()
  }

  return (
    <div className="cb-step">
      <StepHead step={5} heading="Review & Publish" lead="Check the course once more. Publishing makes it live in the Hirfa catalog." />

      <div className="ad-card">
        <ul className="cb-checks">
          {checks.map((check) => (
            <li key={check.step} className={check.done ? 'is-done' : check.needed ? 'is-missing' : ''}>
              <AdminIcon name={check.done ? 'check' : check.needed ? 'warning' : 'block'} />
              <span>{check.text}</span>
              <button type="button" className="cb-link" onClick={() => goTo(check.step)}>{check.done ? 'Edit' : 'Open step'}</button>
            </li>
          ))}
        </ul>

        {draftQuizzes > 0 && (
          <p className="ad-muted">
            {draftQuizzes} {draftQuizzes === 1 ? 'quiz is' : 'quizzes are'} not published, so students will not see {draftQuizzes === 1 ? 'it' : 'them'}. Set the status in step 4.
          </p>
        )}

        {archived ? (
          <p className="ad-callout">This course was archived by an admin, so it cannot be published.</p>
        ) : (
          <div className="cb-publish">
            <p>{published ? 'This course is live. Students can find it in the catalog and enroll.' : 'Publishing makes your course live in the Hirfa catalog.'}</p>
            <button type="button" className={`pill-button is-large${published ? ' is-outline' : ''}`} onClick={toggle} disabled={save.busy || (!published && !canPublish)}>
              {save.busy ? 'Saving…' : published ? 'Unpublish Course' : 'Publish Course Now'}
            </button>
          </div>
        )}
        <FormError error={save.error} />
      </div>

      <div className="ad-card cb-danger">
        <div>
          <h2>Delete Course</h2>
          <p className="ad-muted">Removes the course with its lessons, quizzes and projects. A course that already has students cannot be deleted.</p>
        </div>
        <button type="button" className="pill-button is-outline" onClick={() => setDeleting(true)}>Delete course</button>
      </div>

      {deleting && <Confirm danger heading="Delete this course?" text={`"${course.title}" and everything in it will be removed. This cannot be undone.`} action="Delete course" busy={save.busy} onConfirm={remove} onClose={() => setDeleting(false)} />}
    </div>
  )
}

// The course builder: five steps, with the list of steps on the left.
// Without a course id in the address it creates a new course.
export default function CourseBuilderPage() {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const dashboard = useOutletContext()
  const [step, setStep] = useState(location.state?.step || 1)
  const [notice, setNotice] = useState(location.state?.notice || null)

  const categories = useLoad('categories', catalogService.categories)
  const details = useLoad(`course-${courseId || 'new'}`, () => (courseId ? instructorService.course(courseId) : Promise.resolve(null)))
  const course = courseId ? details.data : null

  function goTo(next) {
    setStep(next)
    window.scrollTo(0, 0)
  }

  function basicsSaved(saved) {
    if (!courseId) {
      navigate(`/instructor/courses/${saved.id}/edit`, { replace: true, state: { step: 2, notice: { tone: 'good', text: 'Course created as a draft. Now add its sections and lessons.' } } })
      return
    }
    details.reload()
    goTo(2)
  }

  function changed(text) {
    setNotice({ tone: 'good', text })
    details.reload()
    dashboard.reload()
  }

  if (courseId && !course) {
    return (
      <div className="ad-page">
        <ListState loading={details.loading} error={details.error} onRetry={details.reload} />
      </div>
    )
  }

  const checks = course ? checksOf(course) : []
  // Saving the basic info is the first of five things, the checks are the rest.
  const readiness = course ? Math.round(((1 + checks.filter((check) => check.done).length) / 5) * 100) : 0

  return (
    <div className="ad-page cb">
      <header className="cb-top">
        <Link to={course ? `/instructor/courses/${course.id}` : '/instructor/courses'} className="ad-back">
          <AdminIcon name="arrowLeft" size={18} />
          {course ? 'Course Details' : 'My Courses'}
        </Link>
        <div className="cb-top-title">
          <strong>{course?.title || 'New Course'}</strong>
          <Badge status={course?.status || 'draft'} />
        </div>
        {course?.status === 'published' && (
          <Link to={`/courses/${course.id}`} className="pill-button is-outline is-small">
            <AdminIcon name="eye" size={16} />
            Preview
          </Link>
        )}
      </header>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <div className="cb-layout">
        <aside className="ad-card cb-steps" aria-label="Course setup steps">
          <div>
            <p className="ad-eyebrow">Course Setup</p>
            <p className="cb-ready">
              Readiness <strong>{readiness}%</strong>
            </p>
            <span className="ad-bar"><span style={{ width: `${readiness}%` }} /></span>
          </div>
          <ol>
            {steps.map((label, index) => {
              const number = index + 1
              const done = course && (number === 5 ? course.status === 'published' : checks[number - 1].done)
              return (
                <li key={label}>
                  <button type="button" aria-current={step === number ? 'step' : undefined} disabled={!course && number > 1} onClick={() => goTo(number)}>
                    <span className={done ? 'is-done' : ''}>{done ? <AdminIcon name="check" size={18} /> : number}</span>
                    {label}
                  </button>
                </li>
              )
            })}
          </ol>
          {!course && <p className="ad-muted">Save the basic info first. The other steps open once the course exists.</p>}
        </aside>

        <div className="cb-content">
          {step === 1 && <BasicInfoStep key={course?.id || 'new'} course={course} categories={categories.data || []} onSaved={basicsSaved} />}
          {course && step === 2 && <CurriculumStep course={course} reload={details.reload} />}
          {course && step === 3 && <MaterialsStep course={course} reload={details.reload} />}
          {course && step === 4 && <QuizzesStep course={course} reload={details.reload} />}
          {course && step === 5 && (
            <ReviewStep
              course={course}
              checks={checks}
              goTo={goTo}
              onChanged={changed}
              onDeleted={() => {
                dashboard.reload()
                navigate('/instructor/courses', { replace: true, state: { notice: { tone: 'good', text: `"${course.title}" is deleted.` } } })
              }}
            />
          )}

          {course && step > 1 && (
            <div className="cb-footer">
              <button type="button" className="pill-button is-outline" onClick={() => goTo(step - 1)}>
                <AdminIcon name="arrowLeft" size={18} />
                Previous Step
              </button>
              {step < 5 && (
                <button type="button" className="pill-button" onClick={() => goTo(step + 1)}>
                  Next: {steps[step]}
                  <AdminIcon name="arrowRight" size={18} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
