import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { learningService } from '../../features/learning/learningService'

const suggestions = ['Explain this lesson in simple steps', 'What materials do I need for this lesson?', 'What mistakes should I avoid here?']

function CoachIcon({ size = 22 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-6.5L8 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z" />
      <path d="M12 8.2l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8z" fill="currentColor" stroke="none" />
    </svg>
  )
}

// The chat with the AI helper of a course: a round button in the corner of the
// lesson page that opens a panel. Each lesson starts a new conversation
// (the page gives this component key={lesson.id}).
export default function CraftCoach({ courseId, lesson }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([]) // { role: 'user' | 'assistant', text }
  const [draft, setDraft] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState('')
  const list = useRef(null)
  const input = useRef(null)

  // Keep the newest message in view.
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [messages, waiting, open])

  useEffect(() => {
    if (!open) return undefined
    input.current?.focus()

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open])

  async function ask(text) {
    const question = text.trim()
    if (!question || waiting) return

    const history = [...messages, { role: 'user', text: question }]
    setMessages(history)
    setDraft('')
    setError('')
    setWaiting(true)

    try {
      const { reply } = await learningService.askCoach(courseId, lesson.id, history)
      setMessages([...history, { role: 'assistant', text: reply }])
    } catch (requestError) {
      // 404: the backend has no chat route yet.
      setError(
        requestError?.response?.status === 404
          ? 'The Craft Coach is not connected yet, so it cannot answer for now.'
          : requestError?.response?.data?.message || 'The Craft Coach could not answer. Please try again in a moment.',
      )
    } finally {
      setWaiting(false)
    }
  }

  function submit(event) {
    event.preventDefault()
    ask(draft)
  }

  // Enter sends, Shift+Enter makes a new line.
  function onKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      ask(draft)
    }
  }

  return (
    <div className="st-coach">
      {open && (
        <section className="st-coach-panel" role="dialog" aria-label="Craft Coach chat">
          <header>
            <span className="st-coach-mark"><CoachIcon /></span>
            <div>
              <strong>Craft Coach</strong>
              <span>AI helper · {lesson.title}</span>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat">
              <Icon name="close" size={20} />
            </button>
          </header>

          <div className="st-coach-messages" ref={list} aria-live="polite">
            {messages.length === 0 && (
              <div className="st-coach-intro">
                <p>Ask anything about this lesson: a step you did not follow, a tool, a material or a mistake you want to avoid.</p>
                {suggestions.map((suggestion) => (
                  <button type="button" key={suggestion} onClick={() => ask(suggestion)} disabled={waiting}>{suggestion}</button>
                ))}
              </div>
            )}

            {messages.map((message, index) => (
              <p key={index} className={`st-coach-message is-${message.role}`}>
                <span className="visually-hidden">{message.role === 'user' ? 'You: ' : 'Craft Coach: '}</span>
                {message.text}
              </p>
            ))}

            {waiting && (
              <p className="st-coach-message is-assistant is-typing" aria-label="The Craft Coach is writing">
                <i /><i /><i />
              </p>
            )}

            {error && <p className="st-coach-error" role="alert">{error}</p>}
          </div>

          <form onSubmit={submit}>
            <textarea
              ref={input}
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onKeyDown}
              maxLength={2000}
              placeholder="Ask about this lesson…"
              aria-label="Your question"
            />
            <button type="submit" disabled={waiting || !draft.trim()} aria-label="Send">
              <Icon name="send" size={20} />
            </button>
          </form>
          <small>AI answers can be wrong. Check safety steps with your instructor.</small>
        </section>
      )}

      <button type="button" className="st-coach-button" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? <Icon name="close" size={22} /> : <CoachIcon />}
        <span>{open ? 'Close' : 'Ask the Craft Coach'}</span>
      </button>
    </div>
  )
}
