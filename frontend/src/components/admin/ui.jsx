import { useEffect, useState } from 'react'
import AdminIcon from './AdminIcon'
import { count, initials, title } from '../../features/admin/format'

const tones = {
  active: 'good', published: 'good', approved: 'good', completed: 'good', graded: 'good',
  pending: 'warn', draft: 'warn',
  suspended: 'bad', rejected: 'bad', failed: 'bad', archived: 'bad',
}

// A coloured status pill: <Badge status="suspended" />
export function Badge({ status, label }) {
  return <span className={`ad-badge is-${tones[status] || 'plain'}`}>{label || title(status)}</span>
}

export function Avatar({ name }) {
  return <span className="ad-avatar" aria-hidden="true">{initials(name) || '?'}</span>
}

// Name with the email (or any second line) under it, used in the tables.
export function Person({ name, detail }) {
  return (
    <div className="ad-person">
      <Avatar name={name} />
      <div>
        <strong>{name}</strong>
        {detail && <span>{detail}</span>}
      </div>
    </div>
  )
}

export function PageHead({ eyebrow, heading, lead, children }) {
  return (
    <section className="ad-head">
      <div>
        {eyebrow && <p className="ad-eyebrow">{eyebrow}</p>}
        <h1>{heading}</h1>
        {lead && <p className="ad-lead">{lead}</p>}
      </div>
      {children && <div className="ad-head-actions">{children}</div>}
    </section>
  )
}

export function StatCard({ label, value, note, icon }) {
  return (
    <article className="ad-stat">
      <div className="ad-stat-top">
        <span>{label}</span>
        {icon && <AdminIcon name={icon} />}
      </div>
      <strong>{value}</strong>
      {note && <p>{note}</p>}
    </article>
  )
}

// tabs: [{ value, label, count }]
export function Tabs({ tabs, value, onChange, label }) {
  return (
    <div className="ad-tabs" role="group" aria-label={label}>
      {tabs.map((tab) => (
        <button key={tab.value} type="button" aria-pressed={tab.value === value} onClick={() => onChange(tab.value)}>
          {tab.label}
          {tab.count != null && <span>{count(tab.count)}</span>}
        </button>
      ))}
    </div>
  )
}

// A search field that applies when the form is sent, or when it is emptied.
export function SearchBox({ value, onSearch, placeholder, label }) {
  const [text, setText] = useState(value)

  function change(event) {
    setText(event.target.value)
    if (event.target.value === '' && value !== '') onSearch('')
  }

  function submit(event) {
    event.preventDefault()
    onSearch(text.trim())
  }

  return (
    <form className="ad-search" role="search" onSubmit={submit}>
      <AdminIcon name="search" size={18} />
      <input type="search" value={text} onChange={change} placeholder={placeholder} aria-label={label || placeholder} maxLength={100} />
      <button type="submit">Search</button>
    </form>
  )
}

// What a list shows instead of rows: loading, an error with "Retry", or "nothing here".
export function ListState({ loading, error, empty, onRetry }) {
  if (loading) {
    return (
      <div className="ad-state" role="status">
        <span className="ad-spinner" aria-hidden="true" />
        Loading…
      </div>
    )
  }

  if (error) {
    return (
      <div className="ad-state" role="alert">
        <p>{error}</p>
        {onRetry && (
          <button type="button" className="pill-button is-outline" onClick={onRetry}>
            <AdminIcon name="refresh" size={18} />
            Retry
          </button>
        )}
      </div>
    )
  }

  return <div className="ad-state"><p>{empty}</p></div>
}

// list: a Laravel paginator ({ current_page, last_page, from, to, total }).
export function Pager({ list, noun, onChange }) {
  if (!list || !list.total) return null

  return (
    <nav className="ad-pager" aria-label={`${noun} pages`}>
      <p>Showing {list.from}–{list.to} of {count(list.total)} {noun}</p>
      {list.last_page > 1 && (
        <div>
          <button type="button" disabled={list.current_page === 1} onClick={() => onChange(list.current_page - 1)}>Previous</button>
          <span>Page {list.current_page} of {list.last_page}</span>
          <button type="button" disabled={list.current_page === list.last_page} onClick={() => onChange(list.current_page + 1)}>Next</button>
        </div>
      )}
    </nav>
  )
}

// A message at the top of a page after an action: notice = { tone: 'good' | 'bad', text }
export function Notice({ notice, onClose }) {
  if (!notice) return null

  return (
    <div className={`ad-notice is-${notice.tone}`} role={notice.tone === 'bad' ? 'alert' : 'status'}>
      <AdminIcon name={notice.tone === 'bad' ? 'warning' : 'check'} />
      <p>{notice.text}</p>
      <button type="button" onClick={onClose} aria-label="Dismiss message">
        <AdminIcon name="close" size={18} />
      </button>
    </div>
  )
}

// A dialog over the page. side: true makes it a panel on the right edge.
export function Overlay({ heading, eyebrow, side = false, onClose, children, footer }) {
  useEffect(() => {
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className={`ad-overlay${side ? ' is-side' : ''}`}>
      <div className="ad-backdrop" onClick={onClose} />
      <section className="ad-dialog" role="dialog" aria-modal="true" aria-label={heading}>
        <header>
          <div>
            {eyebrow && <p className="ad-eyebrow">{eyebrow}</p>}
            <h2>{heading}</h2>
          </div>
          <button type="button" className="ad-icon-button" onClick={onClose} aria-label="Close" autoFocus>
            <AdminIcon name="close" />
          </button>
        </header>
        <div className="ad-dialog-body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </section>
    </div>
  )
}

// "Are you sure?" before an action that changes an account or a course.
export function Confirm({ heading, text, action, busy, danger = false, onConfirm, onClose }) {
  return (
    <Overlay
      heading={heading}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="pill-button is-outline" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className={`pill-button${danger ? ' is-danger' : ''}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Saving…' : action}
          </button>
        </>
      }
    >
      <p>{text}</p>
    </Overlay>
  )
}

// One row of facts in a side panel.
export function Facts({ items }) {
  return (
    <dl className="ad-facts">
      {items.filter(Boolean).map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
