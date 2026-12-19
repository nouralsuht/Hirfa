import AdminIcon from '../admin/AdminIcon'
import { count } from '../../features/admin/format'

// The same search, selects, reset action and result count on instructor lists.
export default function InstructorFilters({ label, search, onSearch, placeholder, shown, total, noun, onClear, children }) {
  return (
    <section className="in-filters" aria-label={label}>
      <div className="ad-toolbar">
        <label className="ad-search in-search">
          <AdminIcon name="search" size={18} />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
          />
        </label>
        {children}
        <button type="button" className="pill-button is-outline is-small in-clear-filters" onClick={onClear}>
          Clear filters
        </button>
      </div>
      <p className="ad-muted in-filter-count">Showing {count(shown)} of {count(total)} {noun}</p>
    </section>
  )
}
