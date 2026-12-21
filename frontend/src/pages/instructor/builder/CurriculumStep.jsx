import { useState } from 'react'
import AdminIcon from '../../../components/admin/AdminIcon'
import { Confirm } from '../../../components/admin/ui'
import { instructorService } from '../../../features/instructor/instructorService'
import { clock, duration } from '../../../features/learning/format'
import { AddRow, Check, Field, FormError, StepHead, UploadField } from './parts'
import { useSave } from './useSave'

// The form of one lesson, shown when its row is opened.
function LessonForm({ lesson, onSaved, onDelete }) {
  const save = useSave()
  const [form, setForm] = useState({
    title: lesson.title,
    minutes: lesson.duration ? String(Math.round((lesson.duration / 60) * 10) / 10) : '',
    is_preview: Boolean(lesson.is_preview),
    video_url: lesson.video_url || '',
    resource_url: lesson.resource_url || '',
    content: lesson.content || '',
  })

  const set = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }))
  const put = (name) => (value) => setForm((current) => ({ ...current, [name]: value }))

  async function submit(event) {
    event.preventDefault()
    const result = await save.run(() =>
      instructorService.updateLesson(lesson.id, {
        title: form.title.trim(),
        duration: Math.round((Number(form.minutes) || 0) * 60),
        is_preview: form.is_preview,
        video_url: form.video_url.trim() || null,
        resource_url: form.resource_url.trim() || null,
        content: form.content.trim() || null,
      }),
    )
    if (result) onSaved()
  }

  return (
    <form className="cb-lesson-form" onSubmit={submit}>
      <div className="cb-row is-wide-first">
        <Field label="Lesson Title">
          <input value={form.title} onChange={set('title')} maxLength={255} required />
        </Field>
        <Field label="Length (minutes)">
          <input type="number" min="0" step="0.1" value={form.minutes} onChange={set('minutes')} placeholder="0" />
        </Field>
      </div>

      <UploadField label="Video URL" hint="A YouTube link, or upload an MP4 or WebM file (up to 200 MB)." accept=".mp4,.webm" value={form.video_url} onChange={put('video_url')} />
      <UploadField label="Resource Link (PDF)" hint="A guide or pattern the student can download." accept=".pdf,.zip" value={form.resource_url} onChange={put('resource_url')} />

      <Field label="Reading Content">
        <textarea rows={4} value={form.content} onChange={set('content')} placeholder="Notes, steps or safety tips shown under the video." />
      </Field>

      <Check label="Free Preview (visitors see this lesson marked as a preview)" checked={form.is_preview} onChange={put('is_preview')} />

      <FormError error={save.error} />

      <div className="cb-form-actions">
        <button type="button" className="pill-button is-outline is-small" onClick={onDelete}>Delete lesson</button>
        <button type="submit" className="pill-button is-small" disabled={save.busy || !form.title.trim()}>{save.busy ? 'Saving…' : 'Save lesson'}</button>
      </div>
    </form>
  )
}

function Section({ section, index, collapsed, onToggle, openLesson, setOpenLesson, reload, ask }) {
  const save = useSave()
  const [title, setTitle] = useState(section.title)
  const [lessons, setLessons] = useState(section.lessons)
  const [draggedId, setDraggedId] = useState(null)
  const [targetId, setTargetId] = useState(null)
  const seconds = lessons.reduce((sum, lesson) => sum + (lesson.duration || 0), 0)

  async function moveLesson(lessonId, targetIndex) {
    if (save.busy) return
    const oldIndex = lessons.findIndex((lesson) => lesson.id === lessonId)
    if (oldIndex < 0 || oldIndex === targetIndex) return

    const reordered = [...lessons]
    const [moved] = reordered.splice(oldIndex, 1)
    reordered.splice(targetIndex, 0, moved)
    setLessons(reordered)
    const result = await save.run(() => instructorService.reorderLessons(section.id, reordered.map((lesson) => lesson.id)))
    if (result) reload()
    else setLessons(lessons)
  }

  function dropLesson(event, targetIndex) {
    event.preventDefault()
    const lessonId = Number(event.dataTransfer.getData('text/plain'))
    setDraggedId(null)
    setTargetId(null)
    if (lessons.some((lesson) => lesson.id === lessonId)) moveLesson(lessonId, targetIndex)
  }

  async function rename(event) {
    event.preventDefault()
    if (await save.run(() => instructorService.updateSection(section.id, { title: title.trim() }))) reload()
  }

  async function addLesson(lessonTitle) {
    const result = await save.run(() => instructorService.createLesson(section.id, { title: lessonTitle }))
    if (!result) return false
    setOpenLesson(result.lesson.id)
    reload()
    return true
  }

  return (
    <article className="ad-card cb-section">
      <form className="cb-section-head" onSubmit={rename}>
        <span className="cb-number">Section {index + 1}</span>
        <input value={title} onChange={(event) => setTitle(event.target.value)} aria-label={`Title of section ${index + 1}`} maxLength={255} required />
        {title.trim() !== section.title && (
          <button type="submit" className="pill-button is-small" disabled={save.busy || !title.trim()}>Save</button>
        )}
        <span className="ad-muted">
          {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
          {seconds > 0 && ` · ${duration(seconds)}`}
        </span>
        <button
          type="button"
          className={`cb-section-toggle${collapsed ? '' : ' is-expanded'}`}
          aria-label={`${collapsed ? 'Expand' : 'Collapse'} section ${index + 1}`}
          aria-expanded={!collapsed}
          aria-controls={`cb-section-content-${section.id}`}
          title={collapsed ? 'Show lessons' : 'Hide lessons'}
          onClick={onToggle}
        />
        <button
          type="button"
          className="ad-icon-button is-bad"
          aria-label={`Delete section ${index + 1}`}
          title="Delete section"
          onClick={() => ask({
            heading: 'Delete this section?',
            text: `"${section.title}" and its ${section.lessons.length} ${section.lessons.length === 1 ? 'lesson' : 'lessons'} will be removed. This cannot be undone.`,
            action: 'Delete section',
            run: () => instructorService.deleteSection(section.id),
          })}
        >
          <AdminIcon name="trash" size={18} />
        </button>
      </form>

      <div id={`cb-section-content-${section.id}`} className="cb-section-content" hidden={collapsed}>
      <ul className="cb-lessons">
        {lessons.map((lesson, lessonIndex) => {
          const open = openLesson === lesson.id
          return (
            <li
              key={lesson.id}
              className={`${open ? 'is-open ' : ''}${targetId === lesson.id ? 'is-drop-target' : ''}`}
              onDragOver={(event) => {
                if (draggedId === null || draggedId === lesson.id || save.busy) return
                event.preventDefault()
                setTargetId(lesson.id)
              }}
              onDragLeave={() => setTargetId(null)}
              onDrop={(event) => dropLesson(event, lessonIndex)}
            >
              <div className="cb-lesson-line">
                <button
                  type="button"
                  className="cb-drag-handle"
                  draggable={!save.busy}
                  aria-label={`Move ${lesson.title}. Use arrow keys or drag to change position`}
                  title="Drag to reorder, or use arrow keys"
                  onDragStart={(event) => {
                    event.dataTransfer.setData('text/plain', String(lesson.id))
                    event.dataTransfer.effectAllowed = 'move'
                    setDraggedId(lesson.id)
                  }}
                  onDragEnd={() => { setDraggedId(null); setTargetId(null) }}
                  onKeyDown={(event) => {
                    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
                    event.preventDefault()
                    const nextIndex = lessonIndex + (event.key === 'ArrowUp' ? -1 : 1)
                    if (nextIndex >= 0 && nextIndex < lessons.length) moveLesson(lesson.id, nextIndex)
                  }}
                >
                  <span aria-hidden="true">⠿</span>
                </button>
                <button type="button" className="cb-lesson-row" aria-expanded={open} onClick={() => setOpenLesson(open ? null : lesson.id)}>
                  <span className="cb-number">{index + 1}.{lessonIndex + 1}</span>
                  <strong>{lesson.title}</strong>
                  {lesson.is_preview && <span className="ad-chip">Free Preview</span>}
                  {!lesson.video_url && !lesson.content && <span className="ad-badge is-warn">No content yet</span>}
                  {lesson.duration > 0 && <span className="ad-muted">{clock(lesson.duration)}</span>}
                  <AdminIcon name={open ? 'close' : 'edit'} size={18} />
                </button>
              </div>
              {open && (
                <LessonForm
                  lesson={lesson}
                  onSaved={() => {
                    setOpenLesson(null)
                    reload()
                  }}
                  onDelete={() => ask({
                    heading: 'Delete this lesson?',
                    text: `"${lesson.title}" will be removed. This cannot be undone.`,
                    action: 'Delete lesson',
                    run: () => instructorService.deleteLesson(lesson.id),
                  })}
                />
              )}
            </li>
          )
        })}
      </ul>

      <p className="ad-muted cb-reorder-hint">Drag a lesson onto another lesson to change its position. You can also focus the handle and use the arrow keys.</p>

      <AddRow placeholder={`New lesson title for section ${index + 1}`} action="Add Lesson" busy={save.busy} onAdd={addLesson} />
      <FormError error={save.error} />
      </div>
    </article>
  )
}

// Step 2: the sections of the course and the lessons inside them.
export default function CurriculumStep({ course, reload }) {
  const save = useSave()
  const [openLesson, setOpenLesson] = useState(null)
  const [asking, setAsking] = useState(null)
  const [collapsedSections, setCollapsedSections] = useState([])

  function toggleSection(sectionId) {
    setCollapsedSections((current) => current.includes(sectionId)
      ? current.filter((id) => id !== sectionId)
      : [...current, sectionId])
  }

  async function addSection(title) {
    const result = await save.run(() => instructorService.createSection(course.id, { title }))
    if (result) reload()
    return Boolean(result)
  }

  async function confirm() {
    const result = await save.run(asking.run)
    setAsking(null)
    if (result) reload()
  }

  return (
    <div className="cb-step">
      <StepHead step={2} heading="Curriculum & Lessons" lead="Group your lessons into sections. A course needs at least one lesson before it can be published." />

      {course.sections.length === 0 && <p className="ad-card ad-muted">No sections yet. Add the first one below, then add lessons to it.</p>}

      {course.sections.map((section, index) => (
        <Section key={`${section.id}:${section.lessons.map((lesson) => `${lesson.id}-${lesson.order}-${lesson.updated_at}`).join(',')}`} section={section} index={index} collapsed={collapsedSections.includes(section.id)} onToggle={() => toggleSection(section.id)} openLesson={openLesson} setOpenLesson={setOpenLesson} reload={reload} ask={setAsking} />
      ))}

      <div className="ad-card">
        <h2>Add Section</h2>
        <AddRow placeholder="New section title, for example: Clay Prep & Centering" action="Add Section" busy={save.busy} onAdd={addSection} />
        <FormError error={save.error} />
      </div>

      {asking && <Confirm danger heading={asking.heading} text={asking.text} action={asking.action} busy={save.busy} onConfirm={confirm} onClose={() => setAsking(null)} />}
    </div>
  )
}
