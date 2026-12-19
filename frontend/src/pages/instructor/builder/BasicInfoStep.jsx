import { useState } from 'react'
import AdminIcon from '../../../components/admin/AdminIcon'
import { instructorService } from '../../../features/instructor/instructorService'
import { fileUrl } from '../../../features/learning/learningService'
import { useUnsavedWarning } from '../../../features/instructor/useUnsavedWarning'
import { Field, FormError, StepHead, UploadField } from './parts'
import { useSave } from './useSave'

// Step 1: title, category, level, price, description, cover and outcomes.
// course is null while a new course is being created.
export default function BasicInfoStep({ course, categories, onSaved }) {
  const save = useSave()
  const [form, setForm] = useState({
    title: course?.title || '',
    category_id: course?.category_id || '',
    level: course?.level || 'beginner',
    price: course ? String(Number(course.price)) : '0',
    description: course?.description || '',
    preview_video: course?.preview_video || '',
    thumbnail: course?.thumbnail || '',
  })
  // The backend keeps the outcomes as one text, one outcome per line.
  const [outcomes, setOutcomes] = useState(() => {
    const lines = (course?.learning_outcomes || '').split('\n').map((line) => line.trim()).filter(Boolean)
    return lines.length ? lines : ['']
  })
  const [savedValues, setSavedValues] = useState(() => JSON.stringify({ form, outcomes }))
  useUnsavedWarning(JSON.stringify({ form, outcomes }) !== savedValues && !save.busy)

  const set = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }))
  const setOutcome = (index, value) => setOutcomes((current) => current.map((line, at) => (at === index ? value : line)))

  async function submit(event) {
    event.preventDefault()

    const details = {
      ...form,
      title: form.title.trim(),
      price: Number(form.price) || 0,
      preview_video: form.preview_video.trim() || null,
      thumbnail: form.thumbnail.trim() || null,
      learning_outcomes: outcomes.map((line) => line.trim()).filter(Boolean).join('\n') || null,
    }

    const result = await save.run(() => (course ? instructorService.updateCourse(course.id, details) : instructorService.createCourse(details)))
    if (result) {
      setSavedValues(JSON.stringify({ form, outcomes }))
      onSaved(result.course)
    }
  }

  return (
    <form className="cb-step" onSubmit={submit}>
      <StepHead step={1} heading="Basic Info & Media" lead="Set your course title, craft category, pricing, cover image and key student outcomes." />

      <div className="ad-card">
        <Field label="Course Title" required error={save.errors.title?.[0]}>
          <input value={form.title} onChange={set('title')} maxLength={255} required />
        </Field>

        <div className="cb-row">
          <Field label="Craft Category" required error={save.errors.category_id?.[0]} hint={categories.length === 0 ? 'No categories yet. An admin has to add one first.' : undefined}>
            <select value={form.category_id} onChange={set('category_id')} required>
              <option value="">Choose a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Skill Level" required error={save.errors.level?.[0]}>
            <select value={form.level} onChange={set('level')}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </Field>
          <Field label="Price (JOD)" required error={save.errors.price?.[0]} hint="0 makes the course free.">
            <input type="number" min="0" max="99999" step="0.01" value={form.price} onChange={set('price')} required />
          </Field>
        </div>

        <Field label="Description" required error={save.errors.description?.[0]} hint="Shown at the top of the course page.">
          <textarea rows={5} value={form.description} onChange={set('description')} maxLength={10000} required />
        </Field>

        <Field label="Preview Video URL (optional)" hint="A YouTube link plays on the course page.">
          <input type="url" value={form.preview_video} onChange={set('preview_video')} maxLength={255} placeholder="https://www.youtube.com/watch?v=…" />
        </Field>
      </div>

      <div className="ad-card">
        <h2>Course Thumbnail</h2>
        <div className="cb-thumb">
          <div>
            {form.thumbnail ? <img src={fileUrl(form.thumbnail)} alt="Course thumbnail" /> : <AdminIcon name="book" size={40} />}
          </div>
          <UploadField
            label="Thumbnail image"
            hint="Recommended: 1280×720px JPG or PNG. Paste a link or upload a picture."
            accept=".jpg,.jpeg,.png,.webp"
            value={form.thumbnail}
            onChange={(value) => setForm((current) => ({ ...current, thumbnail: value }))}
          />
        </div>
      </div>

      <div className="ad-card">
        <div className="ad-card-head">
          <div>
            <h2>Learning Outcomes</h2>
            <p>What students can do after the course, one per line</p>
          </div>
          <button type="button" className="pill-button is-outline is-small" onClick={() => setOutcomes((current) => [...current, ''])}>
            <AdminIcon name="plus" size={16} />
            Add Outcome
          </button>
        </div>
        <div className="cb-list">
          {outcomes.map((line, index) => (
            <div className="cb-inline" key={index}>
              <input value={line} onChange={(event) => setOutcome(index, event.target.value)} aria-label={`Outcome ${index + 1}`} maxLength={300} placeholder="Students will be able to…" />
              {outcomes.length > 1 && (
                <button type="button" className="ad-icon-button" onClick={() => setOutcomes((current) => current.filter((_, at) => at !== index))} aria-label={`Remove outcome ${index + 1}`}>
                  <AdminIcon name="close" size={18} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <FormError error={save.error} />

      <div className="cb-footer">
        <span />
        <button type="submit" className="pill-button" disabled={save.busy}>
          {save.busy ? 'Saving…' : course ? 'Save and continue' : 'Create course and continue'}
          <AdminIcon name="arrowRight" size={18} />
        </button>
      </div>
    </form>
  )
}
