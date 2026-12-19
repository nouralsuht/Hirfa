import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import CraftIcon from '../../components/landing/CraftIcon'
import Icon from '../../components/student/Icon'
import PageState from '../../components/student/PageState'
import StudentHeader from '../../components/student/StudentHeader'
import { selectUser } from '../../features/auth/authSelectors'
import { number, shortDate } from '../../features/learning/format'
import { learningService, messageOf } from '../../features/learning/learningService'
import { fetchMyCourses, selectMyCourses } from '../../features/learning/learningSlice'

const MAX_COMMENT = 2000
const STARS = [1, 2, 3, 4, 5]

function Stars({ value }) {
  return (
    <span className="st-stars" role="img" aria-label={`${value} out of 5 stars`}>
      {STARS.map((star) => (
        <Icon key={star} name={star <= Math.round(value) ? 'star' : 'starEmpty'} size={18} />
      ))}
    </span>
  )
}

function StarInput({ label, hint, value, onChange }) {
  return (
    <div className="st-rating">
      <div>
        <strong>{label}</strong>
        <span className="st-accent">{value > 0 ? `${value} of 5 stars` : 'Not rated yet'}</span>
      </div>
      <p className="st-muted is-small">{hint}</p>
      <div role="radiogroup" aria-label={label}>
        {STARS.map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
            onClick={() => onChange(star)}
          >
            <Icon name={star <= value ? 'star' : 'starEmpty'} size={30} />
          </button>
        ))}
      </div>
    </div>
  )
}

export default function CourseReviewPage() {
  const { courseId } = useParams()
  const dispatch = useDispatch()
  const user = useSelector(selectUser)
  const { items: enrollments, status: enrollmentsStatus } = useSelector(selectMyCourses)
  const [state, setState] = useState(null) // { course, reviews } or { error }
  const [courseRating, setCourseRating] = useState(0)
  const [instructorRating, setInstructorRating] = useState(0)
  const [comment, setComment] = useState('')
  const [filter, setFilter] = useState(0) // 0 = all stars
  const [formError, setFormError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [isBusy, setIsBusy] = useState(false)

  const load = useCallback(
    () =>
      learningService
        .courseDetails(courseId)
        .then((data) => {
          setState(data)
          // Fill the form with the review this student already wrote, if any.
          const mine = data.reviews.find((review) => review.student_id === user.id)
          if (mine) {
            setCourseRating(mine.course_rating)
            setInstructorRating(mine.instructor_rating)
            setComment(mine.comment || '')
          }
        })
        .catch((error) => setState({ error: messageOf(error) })),
    [courseId, user.id],
  )

  useEffect(() => {
    load()
    dispatch(fetchMyCourses())
  }, [load, dispatch])

  if (!state || state.error) {
    return (
      <div className="site student">
        <StudentHeader active="learning" />
        <PageState error={state?.error} onRetry={state?.error ? load : undefined} />
      </div>
    )
  }

  const { course, reviews } = state
  const enrollment = enrollments.find((item) => String(item.course.id) === courseId)
  const canReview = enrollment?.status === 'completed'
  const average = course.reviews_avg_course_rating ? Number(course.reviews_avg_course_rating) : null
  const shown = reviews.filter((review) => filter === 0 || review.course_rating === filter)
  const countOf = (star) => reviews.filter((review) => review.course_rating === star).length
  const reviewsLabel = `${course.reviews_count} ${course.reviews_count === 1 ? 'student review' : 'student reviews'}`

  async function submit(event) {
    event.preventDefault()

    if (courseRating === 0 || instructorRating === 0) {
      setFormError('Choose a star rating for the course and for the instructor.')
      return
    }

    setIsBusy(true)
    setFormError(null)
    setNotice(null)

    try {
      await learningService.review(courseId, {
        course_rating: courseRating,
        instructor_rating: instructorRating,
        comment: comment.trim() || null,
      })
      setNotice('Thank you. Your review is saved.')
      await load()
    } catch (error) {
      setFormError(messageOf(error))
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <div className="site student">
      <StudentHeader active="learning">
        <Link to={`/student/courses/${courseId}/learn`} className="pill-button is-outline">
          <Icon name="arrowLeft" size={18} />
          Back to Course
        </Link>
      </StudentHeader>

      <main className="site-container st-page">
        <section className="st-review-hero">
          <span className="st-cover">
            {course.thumbnail ? <img src={course.thumbnail} alt="" /> : <CraftIcon slug={course.category?.slug} size={40} />}
          </span>
          <div>
            <p className="eyebrow">{course.category?.name ? `${course.category.name} · ` : ''}Student feedback</p>
            <h1 className="headline">{course.title} · Reviews</h1>
            <p className="st-muted">
              Taught by <strong>{course.instructor?.name}</strong> · {reviewsLabel}
            </p>
          </div>
        </section>

        <div className="st-review-layout">
          <section className="st-card is-roomy" aria-labelledby="rate-heading">
            <p className="eyebrow">Share your experience</p>
            <h2 id="rate-heading" className="st-title">
              Rate &amp; Review
            </h2>

            {canReview ? (
              <form className="st-form" onSubmit={submit} noValidate>
                <StarInput
                  label="1. Course rating"
                  hint="How helpful were the lessons, pacing and projects?"
                  value={courseRating}
                  onChange={setCourseRating}
                />
                <StarInput
                  label="2. Instructor rating"
                  hint={`How clear and supportive was ${course.instructor?.name || 'the instructor'}?`}
                  value={instructorRating}
                  onChange={setInstructorRating}
                />

                <div className="st-field">
                  <label htmlFor="review-comment">Your review (optional)</label>
                  <textarea
                    id="review-comment"
                    rows="4"
                    maxLength={MAX_COMMENT}
                    placeholder="What did you enjoy most? What did you make?"
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                  />
                  <span className="st-count">
                    {comment.length} / {MAX_COMMENT}
                  </span>
                </div>

                {formError && (
                  <p className="st-alert" role="alert">
                    {formError}
                  </p>
                )}
                {notice && (
                  <p className="st-banner" role="status">
                    {notice}
                  </p>
                )}

                <button type="submit" className="pill-button is-large" disabled={isBusy}>
                  {isBusy ? 'Saving…' : 'Submit Review'}
                  <Icon name="send" size={18} />
                </button>
              </form>
            ) : (
              <p className="st-muted">
                {enrollmentsStatus !== 'succeeded'
                  ? 'Checking your progress in this course…'
                  : enrollment
                    ? 'You can rate this course after you complete it. Finish the lessons, required quizzes and projects first.'
                    : 'Only students who completed this course can rate it.'}
              </p>
            )}
          </section>

          <div className="st-stack is-tight">
            {reviews.length > 0 && (
              <section className="st-card is-roomy st-rating-summary">
                <div>
                  <strong>{average ? number(average) : '–'}</strong>
                  {average && <Stars value={average} />}
                  <span className="st-muted is-small">{reviewsLabel}</span>
                </div>

                {reviews.length > 0 && (
                  <ul aria-label={`Ratings of the latest ${reviews.length} reviews`}>
                    {[5, 4, 3, 2, 1].map((star) => {
                      const percent = Math.round((countOf(star) / reviews.length) * 100)

                      return (
                        <li key={star}>
                          <span>
                            {star} {star === 1 ? 'star' : 'stars'}
                          </span>
                          <div className="st-bar">
                            <div style={{ width: `${percent}%` }} />
                          </div>
                          <span>{percent}%</span>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            )}

            {reviews.length > 0 && (
              <div className="st-tabs is-small" role="group" aria-label="Filter reviews by star rating">
                <button type="button" aria-pressed={filter === 0} onClick={() => setFilter(0)}>
                  All ({reviews.length})
                </button>
                {[5, 4, 3, 2, 1].map((star) => (
                  <button key={star} type="button" aria-pressed={filter === star} onClick={() => setFilter(star)}>
                    {star} {star === 1 ? 'Star' : 'Stars'} ({countOf(star)})
                  </button>
                ))}
              </div>
            )}

            {course.reviews_count > reviews.length && (
              <p className="st-muted is-small">Showing the latest {reviews.length} reviews.</p>
            )}

            {shown.map((review) => (
              <article key={review.id} className="st-card st-review">
                <div className="st-review-top">
                  <div>
                    <span className="st-round is-small" aria-hidden="true">
                      {(review.student?.name || '?').charAt(0).toUpperCase()}
                    </span>
                    <div>
                      <strong>{review.student?.name || 'Student'}</strong>
                      <span className="st-muted is-small">{shortDate(review.created_at)}</span>
                    </div>
                  </div>
                  <Stars value={review.course_rating} />
                </div>
                {review.comment && <p>{review.comment}</p>}
                <p className="st-review-scores">
                  <span>Course: {review.course_rating}/5</span>
                  <span>Instructor: {review.instructor_rating}/5</span>
                </p>
              </article>
            ))}

            {shown.length === 0 && (
              <div className="st-empty">
                <span className="st-round">
                  <Icon name="edit" size={22} />
                </span>
                <h3>{reviews.length === 0 ? 'No reviews yet' : 'No reviews match this filter'}</h3>
                <p>
                  {reviews.length === 0
                    ? 'Be the first to rate this course once you complete it.'
                    : `There are no ${filter}-star reviews among the latest reviews.`}
                </p>
                {reviews.length > 0 && (
                  <button type="button" className="pill-button is-outline" onClick={() => setFilter(0)}>
                    Show All Reviews
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
