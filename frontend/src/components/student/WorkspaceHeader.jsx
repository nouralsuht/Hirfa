import { Link } from 'react-router-dom'
import { Logo } from '../site/SiteHeader'
import '../site/site.css'
import './student.css'

// The dark top bar of the course player and the quiz pages.
// title: shown next to the logo.  children: what goes on the right.
export default function WorkspaceHeader({ title, children }) {
  return (
    <header className="st-workbar">
      <div className="st-workbar-inner">
        <div className="st-workbar-left">
          <Link to="/student/dashboard" className="logo logo-light" aria-label="My learning">
            <Logo />
          </Link>
          {title && <span className="st-workbar-title">{title}</span>}
        </div>
        <div className="st-workbar-right">{children}</div>
      </div>
    </header>
  )
}

// "6 of 14 lessons · 43%" with a small bar, for the dark top bar.
export function HeaderProgress({ progress }) {
  return (
    <div className="st-workbar-progress">
      <span>
        {progress.completed_lessons} of {progress.total_lessons} lessons · {progress.percent}%
      </span>
      <div className="st-bar is-on-dark" role="img" aria-label={`Course progress ${progress.percent}%`}>
        <div style={{ width: `${progress.percent}%` }} />
      </div>
    </div>
  )
}
