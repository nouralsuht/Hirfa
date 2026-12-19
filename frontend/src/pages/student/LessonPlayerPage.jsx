import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import CraftCoach from '../../components/student/CraftCoach'
import CourseOutline from '../../components/student/CourseOutline'
import Icon from '../../components/student/Icon'
import PageState from '../../components/student/PageState'
import WorkspaceHeader, { HeaderProgress } from '../../components/student/WorkspaceHeader'
import { fileUrl, learningService, messageOf } from '../../features/learning/learningService'
import { youtubeId } from '../../features/learning/format'
import { useOutline } from '../../features/learning/useOutline'

const SAVE_EVERY = 15 // seconds of video between two saves of the position

export default function LessonPlayerPage() {
  const { courseId, lessonId } = useParams()
  const { data: outline, error: outlineError, reload } = useOutline(courseId)
  const [loaded, setLoaded] = useState(null) // { id, lesson, is_completed, last_position } or { id, error }
  const [tab, setTab] = useState('notes')
  const [isSaving, setIsSaving] = useState(false)
  const [actionError, setActionError] = useState(null)
  const lastSaved = useRef(0)

  useEffect(() => {
    if (!lessonId) return undefined
    let ignore = false

    learningService
      .lesson(lessonId)
      .then((data) => !ignore && setLoaded({ id: lessonId, ...data }))
      .catch((error) => !ignore && setLoaded({ id: lessonId, error: messageOf(error) }))

    return () => {
      ignore = true
    }
  }, [lessonId])

  if (outlineError) {
    return (
      <div className="site student">
        <WorkspaceHeader />
        <PageState error={outlineError} onRetry={reload} />
      </div>
    )
  }

  if (!outline) {
    return (
      <div className="site student">
        <WorkspaceHeader />
        <PageState />
      </div>
    )
  }

  const lessons = outline.sections.flatMap((section, sectionIndex) =>
    section.lessons.map((lesson, lessonIndex) => ({ ...lesson, sectionIndex, lessonIndex })),
  )

  // Without a lesson in the address, open the one the student should do next.
  if (!lessonId && lessons.length > 0) {
    return <Navigate to={`/student/courses/${courseId}/learn/${outline.resume_lesson_id || lessons[0].id}`} replace />
  }

  const position = lessons.findIndex((lesson) => String(lesson.id) === lessonId)
  const entry = lessons[position]
  const nextLesson = lessons[position + 1]
  const current = loaded?.id === lessonId ? loaded : null
  const lesson = current?.lesson
  const isCompleted = Boolean(entry?.is_completed || current?.is_completed)
  const base = `/student/courses/${courseId}`
  const isCourseDone = outline.enrollment_status === 'completed'

  function savePosition(video, force) {
    const seconds = Math.floor(video.currentTime)
    if (!force && Math.abs(seconds - lastSaved.current) < SAVE_EVERY) return
    lastSaved.current = seconds
    learningService.saveProgress(lessonId, seconds).catch(() => {}) // the next save will try again
  }

  async function markComplete() {
    setIsSaving(true)
    setActionError(null)

    try {
      await learningService.completeLesson(lessonId)
      setLoaded((value) => (value?.id === lessonId ? { ...value, is_completed: true } : value))
      reload()
    } catch (error) {
      setActionError(messageOf(error))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="site student">
      <WorkspaceHeader title={outline.course.title}>
        <HeaderProgress progress={outline.progress} />
        <Link to="/student/dashboard" className="pill-button is-on-dark">
          <Icon name="arrowLeft" size={18} />
          My Learning
        </Link>
      </WorkspaceHeader>

      <main className="site-container st-player">
        <div className="st-player-main">
          {isCourseDone && (
            <p className="st-banner">
              <Icon name="award" size={20} />
              <span>You completed this course. Your certificate is ready.</span>
              <Link to="/student/dashboard#certificates">View certificates</Link>
              <Link to={`${base}/review`}>Rate the course</Link>
            </p>
          )}

          {lessons.length === 0 ? (
            <div className="st-empty">
              <h3>This course has no lessons yet</h3>
              <p>The instructor has not published any lessons. Check the quizzes and projects in the course content.</p>
            </div>
          ) : !entry ? (
            <div className="st-empty">
              <h3>Lesson not found</h3>
              <p>This lesson is not part of the course. Pick one from the course content.</p>
            </div>
          ) : current?.error ? (
            <div className="st-empty" role="alert">
              <span className="st-round">
                <Icon name="lock" size={22} />
              </span>
              <h3>{entry.title}</h3>
              <p>{current.error}</p>
              {outline.resume_lesson_id && (
                <Link to={`${base}/learn/${outline.resume_lesson_id}`} className="pill-button">
                  Go to My Next Lesson
                </Link>
              )}
            </div>
          ) : !lesson ? (
            <PageState />
          ) : (
            <>
              <div className="st-video">
                {youtubeId(lesson.video_url) ? (
                  // A YouTube lesson plays in YouTube's own player, which cannot report the watch position.
                  <iframe
                    key={lesson.id}
                    src={`https://www.youtube-nocookie.com/embed/${youtubeId(lesson.video_url)}`}
                    title={lesson.title}
                    allow="encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                  />
                ) : lesson.video_url ? (
                  <video
                    key={lesson.id}
                    src={fileUrl(lesson.video_url)}
                    controls
                    preload="metadata"
                    onLoadedMetadata={(event) => {
                      // Carry on from where the student stopped last time.
                      if (current.last_position > 0 && current.last_position < event.currentTarget.duration - 5) {
                        event.currentTarget.currentTime = current.last_position
                      }
                      lastSaved.current = current.last_position
                    }}
                    onTimeUpdate={(event) => savePosition(event.currentTarget, false)}
                    onPause={(event) => savePosition(event.currentTarget, true)}
                  />
                ) : (
                  <div className="st-video-empty">
                    <Icon name="book" size={32} />
                    <p>This lesson has no video. Read the lesson notes below.</p>
                  </div>
                )}
              </div>

              <div className="st-lesson-head">
                <div>
                  <p className="eyebrow">
                    Section {entry.sectionIndex + 1} · Lesson {entry.lessonIndex + 1}
                  </p>
                  <h1 className="st-title">{lesson.title}</h1>
                </div>
                <div className="st-lesson-actions">
                  {isCompleted ? (
                    <span className="st-done">
                      <Icon name="checkCircle" size={20} />
                      Completed
                    </span>
                  ) : (
                    <button type="button" className="pill-button is-outline" onClick={markComplete} disabled={isSaving}>
                      <Icon name="checkCircle" size={18} />
                      {isSaving ? 'Saving…' : 'Mark Complete'}
                    </button>
                  )}
                  {nextLesson &&
                    (isCompleted ? (
                      <Link to={`${base}/learn/${nextLesson.id}`} className="pill-button">
                        Next Lesson
                        <Icon name="arrowRight" size={18} />
                      </Link>
                    ) : (
                      <button type="button" className="pill-button" disabled title="Complete this lesson to open the next one">
                        Next Lesson
                        <Icon name="arrowRight" size={18} />
                      </button>
                    ))}
                </div>
              </div>

              {actionError && (
                <p className="st-alert" role="alert">
                  {actionError}
                </p>
              )}
              {!isCompleted && nextLesson && <p className="st-muted is-small">Mark this lesson complete to open the next one.</p>}

              <div className="st-tabs" role="tablist" aria-label="Lesson details">
                <button type="button" role="tab" aria-selected={tab === 'notes'} onClick={() => setTab('notes')}>
                  Lesson Notes
                </button>
                <button type="button" role="tab" aria-selected={tab === 'resources'} onClick={() => setTab('resources')}>
                  Resources{lesson.resource_url ? ' (1)' : ''}
                </button>
              </div>

              {tab === 'notes' ? (
                <div className="st-card st-prose" role="tabpanel">
                  {lesson.description && <p className="st-lead">{lesson.description}</p>}
                  {lesson.content ? (
                    <p>{lesson.content}</p>
                  ) : (
                    !lesson.description && <p className="st-muted">There are no written notes for this lesson.</p>
                  )}
                </div>
              ) : (
                <div className="st-card" role="tabpanel">
                  {lesson.resource_url ? (
                    <a className="st-resource" href={fileUrl(lesson.resource_url)} target="_blank" rel="noreferrer" download>
                      <span>
                        <Icon name="file" size={20} />
                        {decodeURIComponent(lesson.resource_url.split('/').pop())}
                      </span>
                      <strong>Download</strong>
                    </a>
                  ) : (
                    <p className="st-muted">This lesson has no downloadable resources.</p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <CourseOutline courseId={courseId} outline={outline} current={{ type: 'lesson', id: lessonId }} />
      </main>

      {/* key: every lesson starts a new conversation */}
      {lesson && <CraftCoach key={lesson.id} courseId={courseId} lesson={lesson} />}
    </div>
  )
}
