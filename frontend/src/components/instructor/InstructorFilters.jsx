import { useEffect, useState } from 'react'
import AdminIcon from '../admin/AdminIcon'
import { count } from '../../features/admin/format'

// The same search, selects, reset action and result count on instructor lists.
export default function InstructorFilters({ label, search, onSearch, placeholder, shown, total, noun, onClear, perPage, onPerPageChange, debounce = false, children }) {
  const [searchText, setSearchText] = useState(search)

  useEffect(() => {
    if (!debounce || searchText === search) return
    const timer = setTimeout(() => onSearch(searchText.trim()), 350)
    return () => clearTimeout(timer)
  }, [debounce, searchText, search, onSearch])

  useEffect(() => {
    if (!debounce) return
    const timer = setTimeout(() => setSearchText(search), 0)
    return () => clearTimeout(timer)
  }, [debounce, search])

  return (
    <section className="in-filters" aria-label={label}>
      <div className="ad-toolbar">
        <label className="ad-search in-search">
          <AdminIcon name="search" size={18} />
          <input
            type="search"
            value={debounce ? searchText : search}
            onChange={(event) => debounce ? setSearchText(event.target.value) : onSearch(event.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
          />
        </label>
        {children}
        {perPage && (
          <label className="ad-select">
            <span className="visually-hidden">Rows per page</span>
            <select value={perPage} onChange={(event) => onPerPageChange(event.target.value)}>
              {[10, 25, 50, 100].map((size) => <option key={size} value={size}>{size} per page</option>)}
            </select>
          </label>
        )}
        <button type="button" className="pill-button is-outline is-small in-clear-filters" onClick={onClear}>
          Clear filters
        </button>
      </div>
      <p className="ad-muted in-filter-count">Showing {count(shown)} of {count(total)} {noun}</p>
    </section>
  )
}
