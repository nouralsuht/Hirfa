import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import CraftIcon from '../components/landing/CraftIcon'
import { priceLabel } from '../components/landing/price'
import SiteFooter from '../components/site/SiteFooter'
import SiteHeader from '../components/site/SiteHeader'
import { selectUser } from '../features/auth/authSelectors'
import { removeFromCart, selectCartItems, selectCartTotal } from '../features/cart/cartSlice'
import { levelNames } from '../features/learning/format'
import { fileUrl, learningService, messageOf } from '../features/learning/learningService'
import './CartPage.css'

// The cart: the chosen courses, the total and the checkout.
// A free course is enrolled directly; the paid ones are paid together on Stripe's page.
export default function CartPage() {
  const dispatch = useDispatch()
  const user = useSelector(selectUser)
  const items = useSelector(selectCartItems)
  const total = useSelector(selectCartTotal)
  const [busy, setBusy] = useState(false)
  const [bought, setBought] = useState([]) // the courses of the last checkout that worked
  const [problems, setProblems] = useState([]) // [{ title, text }] for the ones that did not

  const isStudent = user?.role === 'student'

  async function checkout() {
    setBusy(true)
    setProblems([])
    const done = []
    const failed = []

    // The free courses first, one after the other, so one failure does not stop the rest.
    for (const item of items.filter((course) => course.price <= 0)) {
      try {
        await learningService.enroll(item.id)
        done.push(item)
        dispatch(removeFromCart(item.id))
      } catch (error) {
        const text = messageOf(error)
        // Already owned: nothing to buy, so it leaves the cart too.
        if (/already enrolled/i.test(text)) dispatch(removeFromCart(item.id))
        failed.push({ title: item.title, text })
      }
    }

    // The paid courses: Stripe's page takes the card. It sends the student
    // back to /checkout/success, which finishes the enrollment.
    const paid = items.filter((course) => course.price > 0)

    if (paid.length > 0 && failed.length === 0) {
      try {
        const { url } = await learningService.startCheckout(paid.map((course) => course.id))
        window.location.assign(url)
        return
      } catch (error) {
        failed.push({ title: 'Payment', text: messageOf(error) })
      }
    }

    setBought(done)
    setProblems(failed)
    setBusy(false)
    window.scrollTo(0, 0)
  }

  return (
    <div className="site">
      <SiteHeader />

      <main className="site-container cart">
        <header>
          <p className="eyebrow">Your cart</p>
          <h1 className="headline">Shopping Cart</h1>
        </header>

        {bought.length > 0 && (
          <section className="cart-done" role="status">
            <h2>You are enrolled!</h2>
            <p>
              {bought.length === 1 ? `"${bought[0].title}" is` : `${bought.length} courses are`} now in your learning.
            </p>
            <div>
              {bought.length === 1 && <Link to={`/student/courses/${bought[0].id}/learn`} className="pill-button">Start learning</Link>}
              <Link to="/student/dashboard" className={`pill-button${bought.length === 1 ? ' is-outline' : ''}`}>Go to My Learning</Link>
            </div>
          </section>
        )}

        {problems.length > 0 && (
          <ul className="cart-problems" role="alert">
            {problems.map((problem) => (
              <li key={problem.title}><strong>{problem.title}:</strong> {problem.text}</li>
            ))}
          </ul>
        )}

        {items.length === 0 ? (
          bought.length === 0 && (
            <section className="cart-empty">
              <h2>Your cart is empty</h2>
              <p>Find a craft you want to learn and add its course here.</p>
              <Link to="/courses" className="pill-button">Explore courses</Link>
            </section>
          )
        ) : (
          <div className="cart-layout">
            <ul className="cart-items" aria-label="Courses in your cart">
              {items.map((item) => (
                <li key={item.id}>
                  <Link to={`/courses/${item.id}`} className="cart-thumb" tabIndex={-1} aria-hidden="true">
                    {item.thumbnail ? <img src={fileUrl(item.thumbnail)} alt="" loading="lazy" /> : <CraftIcon slug={item.category?.slug} size={36} />}
                  </Link>
                  <div className="cart-item-text">
                    <h2><Link to={`/courses/${item.id}`}>{item.title}</Link></h2>
                    <p>
                      {[item.instructor && `By ${item.instructor}`, item.category?.name, levelNames[item.level]].filter(Boolean).join(' · ')}
                    </p>
                    <button type="button" onClick={() => dispatch(removeFromCart(item.id))} disabled={busy}>Remove</button>
                  </div>
                  <strong className="cart-price">{priceLabel(item.price)}</strong>
                </li>
              ))}
            </ul>

            <aside className="cart-summary" aria-label="Order summary">
              <h2>Order Summary</h2>
              <dl>
                <div>
                  <dt>{items.length} {items.length === 1 ? 'course' : 'courses'}</dt>
                  <dd>{priceLabel(total)}</dd>
                </div>
                <div className="cart-total">
                  <dt>Total</dt>
                  <dd>{priceLabel(total)}</dd>
                </div>
              </dl>

              {!user ? (
                <>
                  <Link to="/login" className="pill-button is-large">Sign in to check out</Link>
                  <p className="cart-note">New here? <Link to="/register">Create a student account</Link>. Your cart is kept on this device.</p>
                </>
              ) : !isStudent ? (
                <p className="cart-note">Only student accounts can enroll in courses.</p>
              ) : (
                <>
                  <button type="button" className="pill-button is-large" onClick={checkout} disabled={busy}>
                    {busy ? 'Working…' : total > 0 ? `Pay ${priceLabel(total)}` : 'Enroll for free'}
                  </button>
                  {total > 0 && <p className="cart-note">You pay by card on Stripe's secure page, then come back here enrolled. Stripe charges the total in US dollars at the fixed rate of the dinar.</p>}
                </>
              )}
            </aside>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  )
}
