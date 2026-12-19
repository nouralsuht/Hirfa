import { useState } from 'react'
import AdminIcon from '../../../components/admin/AdminIcon'
import { Overlay } from '../../../components/admin/ui'
import { instructorService } from '../../../features/instructor/instructorService'
import { isWritten, questionTypes } from '../../../features/learning/format'
import { Field, FormError } from './parts'
import { useSave } from './useSave'

const trueFalse = [{ option_text: 'True', is_correct: true }, { option_text: 'False', is_correct: false }]
const twoBlank = [{ option_text: '', is_correct: true }, { option_text: '', is_correct: false }]

// The side panel that adds or changes one quiz question.
export default function QuestionForm({ quizId, question, onClose, onSaved }) {
  const save = useSave()
  const [form, setForm] = useState({
    question_text: question?.question_text || '',
    question_type: question?.question_type || 'multiple_choice',
    points: question ? String(question.points) : '1',
    explanation: question?.explanation || '',
    model_answer: question?.model_answer || '',
  })
  const [options, setOptions] = useState(
    question?.question_options?.length
      ? question.question_options.map((option) => ({ option_text: option.option_text, is_correct: Boolean(option.is_correct) }))
      : twoBlank,
  )

  const set = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }))
  const written = isWritten(form.question_type)
  const fixed = form.question_type === 'true_false'

  function changeType(event) {
    const type = event.target.value
    setForm((current) => ({ ...current, question_type: type }))
    if (type === 'true_false') setOptions(trueFalse)
    else if (type === 'multiple_choice' && form.question_type === 'true_false') setOptions(twoBlank)
  }

  function setOption(index, change) {
    setOptions((current) => current.map((option, at) => (at === index ? { ...option, ...change } : option)))
  }

  // True or false has exactly one right answer.
  function markCorrect(index, checked) {
    if (fixed) setOptions((current) => current.map((option, at) => ({ ...option, is_correct: at === index })))
    else setOption(index, { is_correct: checked })
  }

  async function submit(event) {
    event.preventDefault()
    const details = {
      question_text: form.question_text.trim(),
      question_type: form.question_type,
      points: Number(form.points) || 1,
      explanation: form.explanation.trim() || null,
      model_answer: written ? form.model_answer.trim() || null : null,
      options: written ? [] : options.map((option) => ({ option_text: option.option_text.trim(), is_correct: option.is_correct })),
    }
    const result = await save.run(() => (question ? instructorService.updateQuestion(question.id, details) : instructorService.createQuestion(quizId, details)))
    if (result) onSaved()
  }

  return (
    <Overlay side eyebrow="Quiz Question" heading={question ? 'Edit Question' : 'Add Question'} onClose={onClose}>
      <form className="ad-form" onSubmit={submit}>
        <Field label="Question">
          <textarea rows={3} value={form.question_text} onChange={set('question_text')} maxLength={2000} required />
        </Field>
        <div className="cb-row is-two">
          <Field label="Type">
            <select value={form.question_type} onChange={changeType}>
              {Object.entries(questionTypes).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </Field>
          <Field label="Points">
            <input type="number" min="1" max="100" value={form.points} onChange={set('points')} required />
          </Field>
        </div>

        {written ? (
          <Field label="Model Answer (optional)" hint="Only you see it, when you grade the written answers.">
            <textarea rows={3} value={form.model_answer} onChange={set('model_answer')} maxLength={5000} />
          </Field>
        ) : (
          <fieldset className="cb-options">
            <legend>Answer choices (tick the correct {fixed ? 'one' : 'ones'})</legend>
            {options.map((option, index) => (
              <div className="cb-inline" key={index}>
                <input
                  type={fixed ? 'radio' : 'checkbox'}
                  name="correct"
                  checked={option.is_correct}
                  onChange={(event) => markCorrect(index, event.target.checked)}
                  aria-label={`Choice ${index + 1} is correct`}
                />
                <input
                  value={option.option_text}
                  onChange={(event) => setOption(index, { option_text: event.target.value })}
                  readOnly={fixed}
                  required
                  maxLength={500}
                  aria-label={`Choice ${index + 1}`}
                  placeholder={`Choice ${index + 1}`}
                />
                {!fixed && options.length > 2 && (
                  <button type="button" className="ad-icon-button" onClick={() => setOptions((current) => current.filter((_, at) => at !== index))} aria-label={`Remove choice ${index + 1}`}>
                    <AdminIcon name="close" size={18} />
                  </button>
                )}
              </div>
            ))}
            {!fixed && options.length < 10 && (
              <button type="button" className="pill-button is-outline is-small" onClick={() => setOptions((current) => [...current, { option_text: '', is_correct: false }])}>
                <AdminIcon name="plus" size={16} />
                Add Choice
              </button>
            )}
          </fieldset>
        )}

        <Field label="Explanation (optional)" hint="Shown to the student in the quiz result.">
          <textarea rows={2} value={form.explanation} onChange={set('explanation')} maxLength={2000} />
        </Field>

        <FormError error={save.error} />
        <div className="ad-form-actions">
          <button type="button" className="pill-button is-outline" onClick={onClose} disabled={save.busy}>Cancel</button>
          <button type="submit" className="pill-button" disabled={save.busy}>{save.busy ? 'Saving…' : 'Save Question'}</button>
        </div>
      </form>
    </Overlay>
  )
}
