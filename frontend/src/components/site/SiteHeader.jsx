import { useDispatch, useSelector } from 'react-redux'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { selectUser } from '../../features/auth/authSelectors'
import { selectFilters, setFilter } from '../../features/catalog/catalogSlice'
import './site.css'

export function Logo() {
  return (
    <>
      <span className="logo-mark">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <path d="M7.5 8.5c3.5 1 6.5 4 7.5 7.5" />
          <path d="M16.5 7.5c-1 3.5-4 6.5-7.5 7.5" />
          <path d="M18 4l-3 3" />
        </svg>
      </span>
      <span className="logo-name">Hirfa</span>
    </>
  )
}

function SearchIcon({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </svg>
  )
}

// The bar at the top of the public pages (home and courses).
export default function SiteHeader() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector(selectUser)
  const search = useSelector(selectFilters).search

  // Searching from the top bar opens the courses page with the results.
  function submitSearch(event) {
    event.preventDefault()
    dispatch(setFilter({ name: 'search', value: new FormData(event.currentTarget).get('search').trim() }))
    navigate('/courses')
    window.scrollTo(0, 0)
  }

  return (
    <header className="site-nav">
      <div className="site-container site-nav-inner">
        <div className="site-nav-left">
          <Link to="/" className="logo" aria-label="Hirfa home">
            <Logo />
          </Link>

          <NavLink to="/courses" className="site-nav-browse">
            Browse
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 8l5 5 5-5" />
            </svg>
          </NavLink>

          {/* key: the box follows the store when the search is changed elsewhere */}
          <form className="site-nav-search" role="search" onSubmit={submitSearch} key={search}>
            <SearchIcon />
            <input type="search" name="search" defaultValue={search} placeholder="What craft do you want to learn?" aria-label="Search courses" />
          </form>
        </div>

        <div className="site-nav-actions">
          {/* On narrow screens: opens the courses page with the cursor in its search box. */}
          <button
            type="button"
            className="icon-button site-nav-search-button"
            aria-label="Search courses"
            onClick={() => navigate('/courses', { state: { focusSearch: true } })}
          >
            <SearchIcon size={20} />
          </button>

          <Link to="/#teach" className="site-nav-login site-nav-teach">
            Teach on Hirfa
          </Link>

          {!user && (
            <>
              <Link to="/login" className="site-nav-login">
                Sign In
              </Link>
              <Link to="/register" className="pill-button">
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
