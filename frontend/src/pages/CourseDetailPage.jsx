import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import CraftIcon from '../components/landing/CraftIcon'
import { priceLabel } from '../components/landing/price'
import SiteFooter from '../components/site/SiteFooter'
import SiteHeader from '../components/site/SiteHeader'
import Icon from '../components/student/Icon'
import { selectUser } from '../features/auth/authSelectors'
import { addToCart, selectInCart } from '../features/cart/cartSlice'
import { catalogService } from '../features/catalog/catalogService'
import { clock, duration, levelNames, number, shortDate, youtubeId } from '../features/learning/format'
import { fileUrl, learningService, messageOf } from '../features/learning/learningService'
import './CourseDetailPage.css'

const STARS = [5, 4, 3, 2, 1]

function Stars({ value, size = 16 }) {
  return (
    <span className="cd-stars" role="img" aria-label={`${number(value)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Icon key={star} name={star <= Math.round(value) ? 'star' : 'starEmpty'} size={size} />
      ))}
    </span>
  )
}

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('')
}

// Loads the course, its latest reviews and a few courses of the same craft.
function useCourse(courseId) {
  const [state, setState] = useState({ id: null, data: null, related: [], error: '' })
  const [attempt, setAttempt] = useState(0)
  const key = `${courseId}#${attempt}`

  useEffect(() => {
    let active = true

    learningService.courseDetails(courseId).then(
      async (data) => {
        let related = []
        try {
          const sameCraft = await catalogService.courses({ category: data.course.category?.slug })
          related = sameCraft.data.filter((course) => course.id !== data.course.id).slice(0, 3)
        } catch {
          // the page works without the related courses
        }
        if (active) setState({ id: key, data, related, error: '' })
      },
      (error) => {
        if (!active) return
        const missing = error.response?.status === 404
        setState({ id: key, data: null, related: [], error: missing ? 'This course does not exist or is not published.' : messageOf(error) })
      },
    )

    return () => {
      active = false
    }
  }, [courseId, key])

  const loading = state.id !== key
  return { ...state, loading, error: loading ? '' : state.error, reload: () => setAttempt((value) => value + 1) }
}

export default function CourseDetailPage() {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector(selectUser)
  const inCart = useSelector(selectInCart(courseId))
  const { data, related, loading, error, reload } = useCourse(courseId)
  const [allOpen, setAllOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [enrolling, setEnrolling] = useState(false)
  const [enrollError, setEnrollError] = useState('')

  // Coming from a card further down another page: start at the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [courseId])

  async function enroll() {
    setEnrolling(true)
    setEnrollError('')
    try {
      await learningService.enroll(courseId)
      navigate(`/student/courses/${courseId}/learn`)
    } catch (requestError) {
      setEnrollError(messageOf(requestError))
      setEnrolling(false)
    }
  }

  // Puts the course in the cart and opens the cart, where the purchase is finished.
  function buyNow() {
    dispatch(addToCart(data.course))
    navigate('/cart')
  }

  if (!data) {
    return (
      <div className="site">
        <SiteHeader />
        <main className="cd-state" role={error ? 'alert' : 'status'}>
          {loading ? (
            <p>Loading the course…</p>
          ) : (
            <>
              <p>{error}</p>
              <div>
                <button type="button" className="pill-button is-outline" onClick={reload}>Try Again</button>
                <Link to="/courses" className="pill-button">Explore Courses</Link>
              </div>
            </>
          )}
        </main>
        <SiteFooter />
      </div>
    )
  }

  const { course, reviews, is_enrolled: isEnrolled } = data
  const sections = course.sections || []
  const lessons = sections.flatMap((section) => section.lessons)
  const seconds = lessons.reduce((sum, lesson) => sum + (lesson.duration || 0), 0)
  const materials = course.materials || []
  const outcomes = (course.learning_outcomes || '').split('\n').map((line) => line.replace(/^[-•*\d.\s]+/, '').trim()).filter(Boolean)
  const rating = course.reviews_avg_course_rating ? Number(course.reviews_avg_course_rating) : null
  const instructorRating = course.reviews_avg_instructor_rating ? Number(course.reviews_avg_instructor_rating) : null
  const students = course.enrollments_count || 0
  const isFree = !Number(course.price)
  const profile = course.instructor?.instructor_profile
  const previewId = youtubeId(course.preview_video)
  const required = materials.filter((material) => material.is_required)
  const cost = (list) => list.reduce((sum, material) => sum + Number(material.estimated_cost || 0), 0)
  const countOf = (star) => reviews.filter((review) => review.course_rating === star).length

  return (
    <div className="site">
      <SiteHeader />

      <main className="cd">
        {/* dark band with the title */}
        <section className="cd-hero">
          <div className="site-container cd-columns">
            <div className="cd-hero-text">
              <nav className="cd-crumbs" aria-label="Breadcrumb">
                <Link to="/courses">Courses</Link>
                {course.category && (
                  <>
                    <span aria-hidden="true">›</span>
                    <span>{course.category.name}</span>
                  </>
                )}
              </nav>

              <h1>{course.title}</h1>
              {course.description && <p className="cd-summary">{course.description}</p>}

              <p className="cd-line">
                {rating ? (
                  <>
                    <strong>{number(rating)}</strong>
                    <Stars value={rating} />
                    <a href="#reviews">({course.reviews_count} {course.reviews_count === 1 ? 'rating' : 'ratings'})</a>
                  </>
                ) : (
                  <span className="cd-new">New course</span>
                )}
                <span>{students.toLocaleString()} {students === 1 ? 'student' : 'students'}</span>
              </p>

              {course.instructor && (
                <p className="cd-line">
                  Created by <a href="#instructor">{course.instructor.name}</a>
                </p>
              )}

              <p className="cd-line is-small">
                <span>
                  <Icon name="replay" size={16} />
                  Last updated {shortDate(course.updated_at)}
                </span>
                <span>
                  <Icon name="flag" size={16} />
                  {levelNames[course.level] || course.level}
                </span>
              </p>
            </div>
          </div>
        </section>

        <div className="site-container cd-columns cd-body">
          <div className="cd-main">
            {outcomes.length > 0 && (
              <section className="cd-box">
                <h2>What you&apos;ll learn</h2>
                <ul className="cd-outcomes">
                  {outcomes.map((outcome) => (
                    <li key={outcome}>
                      <Icon name="check" size={18} />
                      {outcome}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section>
              <div className="cd-section-head">
                <div>
                  <h2>Course content</h2>
                  <p>
                    {sections.length} {sections.length === 1 ? 'section' : 'sections'} · {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
                    {seconds > 0 && ` · ${duration(seconds)} total length`}
                  </p>
                </div>
                {sections.length > 1 && (
                  <button type="button" className="cd-text-button" onClick={() => setAllOpen(!allOpen)}>
                    {allOpen ? 'Collapse all sections' : 'Expand all sections'}
                  </button>
                )}
              </div>

              {sections.length === 0 ? (
                <p className="cd-muted">The lessons of this course are not listed yet.</p>
              ) : (
                <div className="cd-outline">
                  {/* the key makes "expand all" reset each section */}
                  {sections.map((section, index) => {
                    const length = section.lessons.reduce((sum, lesson) => sum + (lesson.duration || 0), 0)
                    return (
                      <details key={`${section.id}-${allOpen}`} open={allOpen || index === 0}>
                        <summary>
                          <Icon name="chevron" size={18} />
                          <strong>{section.title}</strong>
                          <span>
                            {section.lessons.length} {section.lessons.length === 1 ? 'lesson' : 'lessons'}
                            {length > 0 && ` · ${duration(length)}`}
                          </span>
                        </summary>
                        <ul>
                          {section.lessons.map((lesson) => (
                            <li key={lesson.id}>
                              <Icon name="play" size={16} />
                              <span>{lesson.title}</span>
                              {lesson.is_preview && <em>Preview</em>}
                              {lesson.duration > 0 && <small>{clock(lesson.duration)}</small>}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )
                  })}
                </div>
              )}
            </section>

            {materials.length > 0 && (
              <section>
                <div className="cd-section-head">
                  <h2>Materials needed</h2>
                  {cost(materials) > 0 && (
                    <span className="cd-chip">
                      Est. {priceLabel(cost(required))} required · {priceLabel(cost(materials))} all-in
                    </span>
                  )}
                </div>
                <div className="cd-materials">
                  {materials.map((material) => (
                    <article key={material.id}>
                      <div>
                        <span className={`cd-tag${material.is_required ? ' is-required' : ''}`}>{material.is_required ? 'Required' : 'Optional'}</span>
                        {Number(material.estimated_cost) > 0 && <strong>{priceLabel(material.estimated_cost)}</strong>}
                      </div>
                      <h3>{material.name}</h3>
                      {(material.quantity || material.description) && (
                        <p>{[material.quantity, material.description].filter(Boolean).join(' · ')}</p>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            )}

            {course.instructor && (
              <section id="instructor">
                <h2>Instructor</h2>
                <div className="cd-instructor">
                  <span className="cd-avatar" aria-hidden="true">
                    {course.instructor.profile_image ? <img src={fileUrl(course.instructor.profile_image)} alt="" /> : initials(course.instructor.name)}
                  </span>
                  <div>
                    <h3>{course.instructor.name}</h3>
                    {profile?.specialization && <p className="cd-role">{profile.specialization}</p>}
                    <ul>
                      {instructorRating && (
                        <li>
                          <Icon name="star" size={16} />
                          {number(instructorRating)} instructor rating
                        </li>
                      )}
                      {profile?.experience_years > 0 && (
                        <li>
                          <Icon name="award" size={16} />
                          {profile.experience_years} years of experience
                        </li>
                      )}
                    </ul>
                    {profile?.bio && <p className="cd-prose">{profile.bio}</p>}
                  </div>
                </div>
              </section>
            )}

            <section id="reviews">
              <h2>Student feedback</h2>
              {reviews.length === 0 ? (
                <p className="cd-muted">No reviews yet. Enrolled students can rate the course after they start learning.</p>
              ) : (
                <>
                  <div className="cd-rating">
                    <div>
                      <strong>{number(rating)}</strong>
                      <Stars value={rating} size={18} />
                      <span>Course rating</span>
                    </div>
                    <ul aria-label="Ratings in the latest reviews">
                      {STARS.map((star) => (
                        <li key={star}>
                          <span>{star} ★</span>
                          <span className="cd-bar"><span style={{ width: `${(countOf(star) / reviews.length) * 100}%` }} /></span>
                          <span>{Math.round((countOf(star) / reviews.length) * 100)}%</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="cd-reviews">
                    {reviews.map((review) => (
                      <article key={review.id}>
                        <header>
                          <span className="cd-avatar is-small" aria-hidden="true">{initials(review.student?.name)}</span>
                          <div>
                            <strong>{review.student?.name || 'Student'}</strong>
                            <span>
                              <Stars value={review.course_rating} size={14} /> · {shortDate(review.created_at)}
                            </span>
                          </div>
                        </header>
                        {review.comment && <p>{review.comment}</p>}
                      </article>
                    ))}
                  </div>
                </>
              )}
            </section>

            {related.length > 0 && (
              <section>
                <h2>More {course.category?.name} courses</h2>
                <div className="cd-related">
                  {related.map((other) => (
                    <article key={other.id}>
                      <div className="cd-related-cover">
                        {other.thumbnail ? <img src={fileUrl(other.thumbnail)} alt="" loading="lazy" /> : <CraftIcon slug={other.category?.slug} size={40} />}
                      </div>
                      <h3>{other.title}</h3>
                      <p>{other.instructor?.name}</p>
                      <div>
                        <strong>{priceLabel(other.price)}</strong>
                        <Link to={`/courses/${other.id}`} className="pill-button is-outline" aria-label={`View course: ${other.title}`}>View Course</Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* the card that floats over the dark band */}
          <aside className="cd-card" aria-label="Enroll in this course">
            <div className="cd-cover">
              {playing && previewId ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${previewId}?autoplay=1`}
                  title={`Preview of ${course.title}`}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <>
                  {course.thumbnail ? <img src={fileUrl(course.thumbnail)} alt="" /> : <CraftIcon slug={course.category?.slug} size={72} />}
                  {previewId && (
                    <button type="button" onClick={() => setPlaying(true)}>
                      <span><Icon name="play" size={28} /></span>
                      Preview this course
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="cd-card-body">
              <p className="cd-price">
                <strong>{priceLabel(course.price)}</strong>
                {!isFree && <span>One-time purchase</span>}
              </p>

              {isEnrolled ? (
                <Link to={`/student/courses/${course.id}/learn`} className="pill-button is-large">Continue learning</Link>
              ) : user && user.role !== 'student' ? (
                <p className="cd-note">Only student accounts can enroll in courses.</p>
              ) : (
                <>
                  {/* A signed-in student takes a free course right away; everything else goes through the cart. */}
                  {user && isFree ? (
                    <button type="button" className="pill-button is-large" onClick={enroll} disabled={enrolling}>
                      {enrolling ? 'Enrolling…' : 'Enroll for free'}
                    </button>
                  ) : (
                    <button type="button" className="pill-button is-large" onClick={buyNow}>
                      {isFree ? 'Get this course' : 'Buy now'}
                    </button>
                  )}
                  {inCart ? (
                    <Link to="/cart" className="pill-button is-outline is-large">In your cart · View cart</Link>
                  ) : (
                    <button type="button" className="pill-button is-outline is-large" onClick={() => dispatch(addToCart(course))}>Add to cart</button>
                  )}
                  {!user && <p className="cd-note">Already have an account? <Link to="/login">Sign in</Link></p>}
                </>
              )}

              {enrollError && <p className="cd-error" role="alert">{enrollError}</p>}

              <div className="cd-includes">
                <h3>This course includes:</h3>
                <ul>
                  <li>
                    <Icon name="play" size={18} />
                    {seconds > 0 ? `${duration(seconds)} of video` : `${lessons.length} video ${lessons.length === 1 ? 'lesson' : 'lessons'}`}
                  </li>
                  {seconds > 0 && (
                    <li>
                      <Icon name="book" size={18} />
                      {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
                    </li>
                  )}
                  {materials.length > 0 && (
                    <li>
                      <Icon name="file" size={18} />
                      A list of {materials.length} {materials.length === 1 ? 'material' : 'materials'}
                    </li>
                  )}
                  <li>
                    <Icon name="award" size={18} />
                    Certificate of completion
                  </li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
