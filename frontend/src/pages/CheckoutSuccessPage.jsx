import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useSearchParams } from 'react-router-dom'
import SiteFooter from '../components/site/SiteFooter'
import SiteHeader from '../components/site/SiteHeader'
import { removeFromCart } from '../features/cart/cartSlice'
import { learningService, messageOf } from '../features/learning/learningService'
import './CartPage.css'

// Where Stripe sends the student back to after paying. The backend asks Stripe
// if the payment went through, and only then are the courses theirs.
export default function CheckoutSuccessPage() {
  const dispatch = useDispatch()
  const [params] = useSearchParams()
  const sessionId = params.get('session_id')
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({ attempt: -1, courses: null, error: '' })

  useEffect(() => {
    if (!sessionId) return undefined
    let active = true

    learningService.confirmCheckout(sessionId).then(
      ({ courses }) => {
        if (!active) return
        // The bought courses leave the cart.
        courses.forEach((course) => dispatch(removeFromCart(course.id)))
        setResult({ attempt, courses, error: '' })
      },
      (error) => {
        if (active) setResult({ attempt, courses: null, error: messageOf(error) })
      },
    )

    return () => {
      active = false
    }
  }, [dispatch, sessionId, attempt])

  // A retry hides the previous result until its own confirmation arrives.
  const checking = Boolean(sessionId) && result.attempt !== attempt
  const courses = checking ? null : result.courses

  return (
    <div className="site">
      <SiteHeader />

      <main className="site-container cart">
        <Link to="/courses" className="cart-back">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
          Back to courses
        </Link>

        <header>
          <p className="eyebrow">Checkout</p>
          <h1 className="headline">{courses ? 'Payment Complete' : 'Your Payment'}</h1>
        </header>

        {!sessionId && (
          <section className="cart-empty">
            <h2>Nothing to confirm</h2>
            <p>This page opens after a payment. Your cart is where you start one.</p>
            <Link to="/cart" className="pill-button">Go to cart</Link>
          </section>
        )}

        {checking && (
          <section className="cart-empty" role="status">
            <h2>Checking your payment…</h2>
            <p>This takes a moment. Please keep this page open.</p>
          </section>
        )}

        {courses && (
          <section className="cart-done" role="status">
            <h2>You are enrolled!</h2>
            <p>Thank you. {courses.length === 1 ? `"${courses[0].title}" is` : `${courses.length} courses are`} now in your learning.</p>
            {courses.length > 1 && (
              <ul className="cart-bought">
                {courses.map((course) => (
                  <li key={course.id}><Link to={`/student/courses/${course.id}/learn`}>{course.title}</Link></li>
                ))}
              </ul>
            )}
            <div>
              {courses.length === 1 && <Link to={`/student/courses/${courses[0].id}/learn`} className="pill-button">Start learning</Link>}
              <Link to="/student/dashboard" className={`pill-button${courses.length === 1 ? ' is-outline' : ''}`}>Go to My Learning</Link>
            </div>
          </section>
        )}

        {!checking && result.error && sessionId && (
          <section className="cart-empty" role="alert">
            <h2>We could not confirm the payment</h2>
            <p>{result.error}</p>
            <div className="cart-actions">
              <button type="button" className="pill-button" onClick={() => setAttempt(attempt + 1)}>Check again</button>
              <Link to="/cart" className="pill-button is-outline">Back to cart</Link>
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  )
}
