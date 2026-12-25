import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation } from 'react-router-dom'
import CourseCard from '../components/landing/CourseCard'
import SiteFooter from '../components/site/SiteFooter'
import SiteHeader from '../components/site/SiteHeader'
import { destinationFor, selectUser } from '../features/auth/authSelectors'
import {
  clearFilters,
  fetchCategories,
  fetchCourses,
  selectCatalogReady,
  selectCategories,
  selectCourses,
  selectCoursesError,
  selectCoursesStatus,
  selectCoursesTotal,
  selectFilters,
  selectHasFilters,
  selectIsSample,
  selectLastPage,
  selectPage,
  setFilter,
  setPage,
} from '../features/catalog/catalogSlice'
import './CoursesPage.css'

const levels = [
  { value: '', label: 'All levels' },
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
]

const prices = [
  { value: '', label: 'Any price' },
  { value: 'free', label: 'Free' },
  { value: 'under-20', label: 'Under 20 JOD' },
  { value: '20-40', label: '20 – 40 JOD' },
  { value: 'over-40', label: 'Over 40 JOD' },
]

const ratings = [
  { value: '', label: 'Any rating' },
  { value: '4.5', label: '4.5 & up' },
  { value: '4', label: '4.0 & up' },
  { value: '3', label: '3.0 & up' },
]

function FilterIcon() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M3 6h14M6 10h8M8.5 14h3" />
    </svg>
  )
}

function Chevron() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 8l5 5 5-5" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="6.500" />
      <path d="M16 16l4.500 4.500" />
    </svg>
  )
}

export default function CoursesPage() {
  const dispatch = useDispatch()
  const location = useLocation()
  const searchInput = useRef(null)
  const [filtersOpen, setFiltersOpen] = useState(true)
  const user = useSelector(selectUser)
  const filters = useSelector(selectFilters)
  const hasFilters = useSelector(selectHasFilters)
  const page = useSelector(selectPage)
  const lastPage = useSelector(selectLastPage)
  const categories = useSelector(selectCategories)
  const courses = useSelector(selectCourses)
  const status = useSelector(selectCoursesStatus)
  const error = useSelector(selectCoursesError)
  const total = useSelector(selectCoursesTotal)
  const isSample = useSelector(selectIsSample)
  const ready = useSelector(selectCatalogReady)

  useEffect(() => {
    dispatch(fetchCategories())
  }, [dispatch])

  // Load the courses again every time a filter or the page changes.
  useEffect(() => {
    dispatch(fetchCourses())
  }, [dispatch, filters, page])

  // The search icon in the top bar sends people here with the cursor in the box.
  useEffect(() => {
    if (location.state?.focusSearch) searchInput.current?.focus()
  }, [location])

  // "View Course" opens the course page. The sample courses have none, so they lead to sign up (or the dashboard).
  const courseLink = (course) => (isSample ? (user ? destinationFor(user) : '/register') : `/courses/${course.id}`)
  const loading = !ready || (status === 'loading' && !isSample)
  const count = isSample ? courses.length : total
  const activeCategory = categories.find((category) => category.slug === filters.category)

  function change(name, value) {
    dispatch(setFilter({ name, value }))
  }

  function submitSearch(event) {
    event.preventDefault()
    change('search', new FormData(event.currentTarget).get('search').trim())
  }

  function goToPage(number) {
    dispatch(setPage(number))
    document.getElementById('catalog-top')?.scrollIntoView()
  }

  // The filters in use, shown as chips that remove them.
  const chips = []
  if (filters.search) chips.push({ label: `“${filters.search}”`, name: 'search', value: '' })
  if (activeCategory) chips.push({ label: activeCategory.name, name: 'category', value: '' })
  if (filters.level) chips.push({ label: levels.find((level) => level.value === filters.level).label, name: 'level', value: '' })
  if (filters.price) chips.push({ label: prices.find((price) => price.value === filters.price).label, name: 'price', value: '' })
  if (filters.rating) chips.push({ label: `${ratings.find((rating) => rating.value === filters.rating).label} stars`, name: 'rating', value: '' })

  return (
    <div className="site">
      <SiteHeader />

      <main id="catalog-top">
        <div className={`site-container catalog${filtersOpen ? '' : ' is-filters-closed'}`}>
          {/* The filters stay in view inside this column while the page scrolls. */}
          <div className="filters-slot">
          {!filtersOpen && (
            <button type="button" className="filters-open" aria-expanded="false" onClick={() => setFiltersOpen(true)}>
              <FilterIcon />
              <span>Filters</span>
              {chips.length > 0 && <strong aria-label={`${chips.length} active`}>{chips.length}</strong>}
            </button>
          )}

          <aside className="filters" id="course-filters" aria-label="Filters" hidden={!filtersOpen}>
            <div className="filters-head">
              <h2>Filters</h2>
              <button type="button" onClick={() => dispatch(clearFilters())} disabled={!hasFilters}>
                Reset all
              </button>
              <button type="button" className="filters-close" aria-label="Close filters" aria-expanded="true" onClick={() => setFiltersOpen(false)}>
                <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 5l-5 5 5 5" />
                </svg>
              </button>
            </div>

            <details open>
              <summary>
                Craft Category
                <Chevron />
              </summary>
              <div role="group" aria-label="Craft Category">
              <label>
                <input type="radio" name="category" checked={!filters.category} onChange={() => change('category', '')} />
                All crafts
              </label>
              {ready &&
                categories.map((category) => (
                  <label key={category.id}>
                    <input
                      type="radio"
                      name="category"
                      checked={filters.category === category.slug}
                      onChange={() => change('category', category.slug)}
                    />
                    {category.name}
                    {category.courses_count > 0 && <span>{category.courses_count}</span>}
                  </label>
                ))}
              </div>
            </details>

            <details open>
              <summary>
                Level
                <Chevron />
              </summary>
              <div role="group" aria-label="Level">
              {levels.map((level) => (
                <label key={level.value}>
                  <input
                    type="radio"
                    name="level"
                    checked={filters.level === level.value}
                    onChange={() => change('level', level.value)}
                  />
                  {level.label}
                </label>
              ))}
              </div>
            </details>

            <details open>
              <summary>
                Price
                <Chevron />
              </summary>
              <div role="group" aria-label="Price">
              {prices.map((price) => (
                <label key={price.value}>
                  <input type="radio" name="price" checked={filters.price === price.value} onChange={() => change('price', price.value)} />
                  {price.label}
                </label>
              ))}
              </div>
            </details>

            <details open>
              <summary>
                Rating
                <Chevron />
              </summary>
              <div role="group" aria-label="Rating">
              {ratings.map((rating) => (
                <label key={rating.value}>
                  <input type="radio" name="rating" checked={filters.rating === rating.value} onChange={() => change('rating', rating.value)} />
                  {rating.value && (
                    <svg className="filters-star" viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
                      <path d="M10 1.8l2.5 5.2 5.7.8-4.100 4 1 5.700L10 14.800 4.900 17.500l1-5.700-4.100-4 5.700-.8z" />
                    </svg>
                  )}
                  {rating.label}
                </label>
              ))}
              </div>
            </details>
          </aside>
          </div>

          <div className="catalog-main">
        <section className="catalog-head">
          <div>
            <p className="eyebrow">Curated studio workshops</p>
            <h1 className="headline">Explore all courses</h1>
            <p className="catalog-lead">
              Hands-on video courses taught by practising makers, each with a material list, quizzes and a project of
              your own.
            </p>
          </div>

          {/* key: the box follows the store when the search is cleared by a chip */}
          <form className="search-field" role="search" onSubmit={submitSearch} key={filters.search}>
            <SearchIcon />
            <input
              ref={searchInput}
              type="search"
              name="search"
              defaultValue={filters.search}
              maxLength={100}
              placeholder="Search crochet, pottery, embroidery..."
              aria-label="Search courses by title"
            />
            <button type="submit" className="pill-button">
              Search
            </button>
          </form>
        </section>

          <div className="results">
            <div className="results-head">
              <div className="results-start">
                <p role="status">
                  {loading
                    ? 'Loading courses...'
                    : status === 'failed'
                      ? ''
                      : `Showing ${courses.length} of ${count} ${count === 1 ? 'course' : 'courses'}`}
                </p>
              </div>

              {chips.length > 0 && (
                <div className="chips">
                  <span>Active filters:</span>
                  {chips.map((chip) => (
                    <button key={chip.name} type="button" onClick={() => change(chip.name, chip.value)} aria-label={`Remove filter: ${chip.label}`}>
                      {chip.label}
                      <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <path d="M5 5l10 10M15 5L5 15" />
                      </svg>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {loading ? (
              <div className="course-grid" aria-hidden="true">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="course-skeleton" />
                ))}
              </div>
            ) : status === 'failed' ? (
              <div className="empty-state" role="alert">
                <h3>Could not load the courses</h3>
                <p>{error}</p>
                <button type="button" className="pill-button" onClick={() => dispatch(fetchCourses())}>
                  Try Again
                </button>
              </div>
            ) : courses.length === 0 ? (
              <div className="empty-state">
                <h3>No courses match your filters</h3>
                <p>Try another craft category, level or search term to explore more courses.</p>
                <button type="button" className="pill-button" onClick={() => dispatch(clearFilters())}>
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="course-grid">
                {courses.map((course) => (
                  <CourseCard key={course.id} course={course} to={courseLink(course)} />
                ))}
              </div>
            )}

            {isSample && <p className="sample-note">Sample courses, shown until the first real course is published.</p>}

            {!loading && lastPage > 1 && (
              <nav className="pagination-bar" aria-label="Course pages">
                <button type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)}>
                  <span aria-hidden="true">←</span> Previous
                </button>
                <div>
                  {Array.from({ length: lastPage }, (_, index) => index + 1).map((number) => (
                    <button
                      key={number}
                      type="button"
                      className="page-number"
                      aria-current={number === page ? 'page' : undefined}
                      aria-label={`Page ${number}`}
                      onClick={() => goToPage(number)}
                    >
                      {number}
                    </button>
                  ))}
                </div>
                <button type="button" disabled={page >= lastPage} onClick={() => goToPage(page + 1)}>
                  Next <span aria-hidden="true">→</span>
                </button>
              </nav>
            )}
          </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
