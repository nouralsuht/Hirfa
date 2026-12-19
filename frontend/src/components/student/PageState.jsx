import { Link } from 'react-router-dom'

// A centred message for "loading" and "could not load" states.
export default function PageState({ error, onRetry }) {
  if (!error) {
    return (
      <div className="st-state" role="status">
        <span className="st-spinner" aria-hidden="true" />
        Loading…
      </div>
    )
  }

  return (
    <div className="st-state" role="alert">
      <p>{error}</p>
      <div>
        {onRetry && (
          <button type="button" className="pill-button is-outline" onClick={onRetry}>
            Try Again
          </button>
        )}
        <Link to="/student/dashboard" className="pill-button">
          Back to My Learning
        </Link>
      </div>
    </div>
  )
}
