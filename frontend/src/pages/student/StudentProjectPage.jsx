import { useCallback, useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import Icon from '../../components/student/Icon'
import PageState from '../../components/student/PageState'
import StudentHeader from '../../components/student/StudentHeader'
import { shortDate } from '../../features/learning/format'
import { fileUrl, learningService, messageOf, submissionPhotoUrl } from '../../features/learning/learningService'
import { fetchOutline } from '../../features/learning/learningSlice'

const MAX_NOTES = 2000
const MAX_PHOTO = 5 * 1024 * 1024 // the backend accepts photos up to 5 MB
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const stageLabels = {
  locked: 'Locked',
  open: 'Open',
  submitted: 'Submitted',
  rejected: 'Needs revision',
  graded: 'Approved',
}

export default function StudentProjectPage() {
  const { courseId, projectId } = useParams()
  const dispatch = useDispatch()
  const [state, setState] = useState(null) // { project, stages } or { error }
  const [course, setCourse] = useState(null)
  const [picked, setPicked] = useState(null) // the stage the student clicked
  const [photo, setPhoto] = useState(null)
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [isBusy, setIsBusy] = useState(false)

  const load = useCallback(
    () =>
      learningService
        .project(projectId)
        .then(setState)
        .catch((error) => setState({ error: messageOf(error) })),
    [projectId],
  )

  useEffect(() => {
    load()
    // The course name for the breadcrumb. The page works without it.
    learningService
      .courseDetails(courseId)
      .then((data) => setCourse(data.course))
      .catch(() => {})
  }, [load, courseId])

  if (!state || state.error) {
    return (
      <div className="site student">
        <StudentHeader active="learning" />
        <PageState error={state?.error} onRetry={state?.error ? load : undefined} />
      </div>
    )
  }

  const { project, stages } = state
  const approved = stages.filter((item) => item.status === 'graded').length
  // Open on the stage the student has to work on: the first one not approved yet.
  const working = stages.find((item) => item.status !== 'graded') || stages[stages.length - 1]
  const stage = stages.find((item) => item.stage_number === picked) || working
  const submission = stage.submission
  const canSubmit = stage.status === 'open' || stage.status === 'rejected'
  const finalStage = stages[stages.length - 1]
  const canShare = finalStage.status === 'graded'
  const isShared = Boolean(finalStage.submission?.is_public)
  const base = `/student/courses/${courseId}`

  function pickStage(number) {
    setPicked(number)
    setPhoto(null)
    setNotes('')
    setFormError(null)
    setNotice(null)
  }

  function choosePhoto(event) {
    const file = event.target.files[0]
    event.target.value = '' // so the same file can be picked again
    if (!file) return

    if (!PHOTO_TYPES.includes(file.type)) {
      setFormError('Choose a JPG, PNG or WebP photo.')
    } else if (file.size > MAX_PHOTO) {
      setFormError('This photo is larger than 5 MB. Choose a smaller one.')
    } else {
      setFormError(null)
      setPhoto(file)
    }
  }

  async function submitStage(event) {
    event.preventDefault()

    if (!photo) {
      setFormError('Add a photo of your work for this stage.')
      return
    }

    setIsBusy(true)
    setFormError(null)

    try {
      const data = await learningService.submitStage(project.id, stage.stage_number, photo, notes.trim())
      setNotice(data.message)
      setPhoto(null)
      setNotes('')
      await load()
      dispatch(fetchOutline(courseId))
    } catch (error) {
      const errors = error.response?.data?.errors
      setFormError(errors ? Object.values(errors)[0][0] : messageOf(error))
    } finally {
      setIsBusy(false)
    }
  }

  async function toggleShare() {
    setIsBusy(true)
    setNotice(null)

    try {
      const data = isShared ? await learningService.unshareProject(project.id) : await learningService.shareProject(project.id)
      setNotice(data.message)
      await load()
    } catch (error) {
      setNotice(messageOf(error))
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <div className="site student">
      <StudentHeader active="learning">
        <Link to={`${base}/learn`} className="pill-button is-outline">
          <Icon name="arrowLeft" size={18} />
          Back to Course
        </Link>
      </StudentHeader>

      <main className="st-narrow">
        <section className="st-stack is-tight">
          <p className="st-crumbs">
            <Link to="/student/dashboard">My Learning</Link>
            <span aria-hidden="true">/</span>
            <Link to={`${base}/learn`}>{course?.title || 'Course'}</Link>
            <span aria-hidden="true">/</span>
            <strong>Project</strong>
          </p>

          <div className="st-page-head">
            <div>
              <h1 className="headline">{project.title}</h1>
              {project.description && <p className="st-muted">{project.description}</p>}
            </div>
            <div className="st-stage-count">
              <strong>
                {approved} of {stages.length} stages approved
              </strong>
              <div className="st-bar" role="img" aria-label={`${approved} of ${stages.length} stages approved`}>
                <div style={{ width: `${(approved / stages.length) * 100}%` }} />
              </div>
            </div>
          </div>

          <nav className="st-stages" aria-label="Project stages">
            {stages.map((item) => (
              <button
                key={item.stage_number}
                type="button"
                aria-current={item.stage_number === stage.stage_number ? 'step' : undefined}
                onClick={() => pickStage(item.stage_number)}
              >
                <span className="st-over">Stage {item.stage_number}</span>
                <span className={`st-badge is-${item.status}`}>
                  {item.status === 'graded' && item.submission?.grade != null
                    ? `${item.submission.grade} / ${project.max_grade} pts`
                    : stageLabels[item.status]}
                </span>
              </button>
            ))}
          </nav>
        </section>

        <section className="st-card is-roomy">
          <div className="st-card-head">
            <h2 className="st-title">Project Instructions</h2>
            <strong className="st-accent">
              {project.max_grade} pts max · {project.passing_grade} to pass
            </strong>
          </div>
          <p className="st-prose">{project.instructions || 'Your instructor has not added instructions for this project.'}</p>

          {project.example_image && (
            <div className="st-example">
              <img src={fileUrl(project.example_image)} alt="Example of the finished project from your instructor" />
              <div>
                <span className="st-over st-accent">
                  <Icon name="image" size={16} />
                  Instructor reference example
                </span>
                <p className="st-muted is-small">Use this as a guide for what your finished piece should look like.</p>
              </div>
            </div>
          )}
        </section>

        <section className="st-card is-roomy" aria-live="polite">
          <div className="st-card-head">
            <h2 className="st-title is-small">Stage {stage.stage_number}</h2>
            <span className={`st-badge is-${stage.status}`}>{stageLabels[stage.status]}</span>
          </div>

          {notice && <p className="st-banner">{notice}</p>}

          {stage.status === 'locked' && (
            <p className="st-muted">This stage opens when your instructor approves stage {stage.stage_number - 1}.</p>
          )}

          {submission && (
            <div className="st-submitted">
              <img
                src={`${submissionPhotoUrl(submission.id)}?v=${encodeURIComponent(submission.submitted_at || '')}`}
                alt={`Your photo for stage ${stage.stage_number}`}
              />
              <div>
                <p className="st-over">Submitted {shortDate(submission.submitted_at)}</p>
                {submission.description && <p>{submission.description}</p>}
                {stage.status === 'submitted' && <p className="st-muted">Waiting for your instructor&apos;s feedback.</p>}
                {submission.feedback && (
                  <div className="st-answer-box is-feedback">
                    <p className="st-over">Instructor feedback</p>
                    <p>{submission.feedback}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {canSubmit && (
            <form className="st-form" onSubmit={submitStage} noValidate>
              <div>
                <h3 className="st-card-title">{stage.status === 'rejected' ? 'Submit Your Revision' : 'Submit Your Stage Work'}</h3>
                <p className="st-muted is-small">Upload a photo of your work, add brief notes, and send it for review.</p>
              </div>

              <div className="st-field">
                <span id="photo-label">Photo of your work</span>
                <div className="st-drop">
                  <div>
                    <span className="st-round is-small">
                      <Icon name="upload" size={20} />
                    </span>
                    <div>
                      <strong>Choose a photo of this stage</strong>
                      <span className="st-muted is-small">JPG, PNG or WebP, up to 5 MB</span>
                    </div>
                  </div>
                  <label className="pill-button is-outline">
                    <Icon name="image" size={18} />
                    Browse Files
                    <input
                      type="file"
                      className="visually-hidden"
                      accept="image/jpeg,image/png,image/webp"
                      aria-labelledby="photo-label"
                      onChange={choosePhoto}
                    />
                  </label>
                </div>
                {photo && (
                  <p className="st-file">
                    <Icon name="image" size={16} />
                    <strong>{photo.name}</strong>
                    <span className="st-muted">{(photo.size / 1024 / 1024).toFixed(1)} MB</span>
                    <button type="button" aria-label="Remove the photo" onClick={() => setPhoto(null)}>
                      <Icon name="close" size={16} />
                    </button>
                  </p>
                )}
              </div>

              <div className="st-field">
                <label htmlFor="project-notes">Process description and notes</label>
                <textarea
                  id="project-notes"
                  rows="3"
                  maxLength={MAX_NOTES}
                  placeholder="Describe the materials and tools you used, or any challenges you noticed…"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
                <span className="st-count">
                  {notes.length} / {MAX_NOTES}
                </span>
              </div>

              {formError && (
                <p className="st-alert" role="alert">
                  {formError}
                </p>
              )}

              <div className="st-form-foot">
                <span className="st-muted is-small">
                  {stage.status === 'rejected'
                    ? 'Your new photo replaces the one you sent before.'
                    : 'Your instructor reviews each stage before the next one opens.'}
                </span>
                <button type="submit" className="pill-button is-large" disabled={isBusy}>
                  {isBusy ? 'Submitting…' : `Submit Stage ${stage.stage_number}`}
                  <Icon name="send" size={18} />
                </button>
              </div>
            </form>
          )}
        </section>

        {canShare && (
          <section className="st-row-card">
            <div>
              <h3 id="share-label">Share in the public student gallery</h3>
              <p className="st-muted is-small">Show the photo of your finished project in Hirfa&apos;s gallery.</p>
            </div>
            <button
              type="button"
              className="st-switch"
              role="switch"
              aria-checked={isShared}
              aria-labelledby="share-label"
              disabled={isBusy}
              onClick={toggleShare}
            >
              <span />
            </button>
          </section>
        )}
      </main>
    </div>
  )
}
