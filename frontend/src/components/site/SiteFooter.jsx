import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { destinationFor, selectUser } from '../../features/auth/authSelectors'
import { selectCatalogReady, selectCategories, setFilter } from '../../features/catalog/catalogSlice'

export default function SiteFooter() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector(selectUser)
  const ready = useSelector(selectCatalogReady)
  const categories = useSelector(selectCategories)
  const shown = ready ? categories : []

  function browse(slug) {
    dispatch(setFilter({ name: 'category', value: slug }))
    navigate('/courses')
    window.scrollTo(0, 0)
  }

  function craftList(title, items) {
    if (items.length === 0) return null

    return (
      <div>
        <h3>{title}</h3>
        <ul>
          {items.map((category) => (
            <li key={category.id}>
              <button type="button" onClick={() => browse(category.slug)}>
                {category.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <footer className="site-footer">
      <div className="site-container">
        <div className="site-footer-grid">
          {craftList('Crafts', shown.slice(0, 4))}
          {craftList('More Mediums', shown.slice(4, 8))}

          <div>
            <h3>Learn</h3>
            <ul>
              <li>
                <Link to="/courses">Explore Courses</Link>
              </li>
              <li>
                <Link to="/#how-it-works">How It Works</Link>
              </li>
              <li>
                <Link to="/#faq">Help &amp; FAQ</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3>Account</h3>
            <ul>
              {user ? (
                <li>
                  <Link to={destinationFor(user)}>My Dashboard</Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link to="/login">Sign In</Link>
                  </li>
                  <li>
                    <Link to="/register">Get Started</Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h3>Teach with Us</h3>
            <ul>
              <li>
                <Link to="/instructor/register">Become an Instructor</Link>
              </li>
              <li>
                <Link to="/instructor/login">Instructor Sign In</Link>
              </li>
              <li>
                <Link to="/instructor/terms">Instructor Terms</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="site-footer-bar">
          <span>© Hirfa 2026</span>
          <Link to="/terms">Terms of Service</Link>
        </div>
      </div>
    </footer>
  )
}
