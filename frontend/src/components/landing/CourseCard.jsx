import { Link } from 'react-router-dom'
import CraftIcon from './CraftIcon'
import { priceLabel } from './price'
import { duration } from '../../features/learning/format'

const levels = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }

// course: one item of GET /api/courses.  to: where the card links.
export default function CourseCard({ course, to }) {
  const rating = course.reviews_avg_course_rating ? Number(course.reviews_avg_course_rating) : null
  const students = course.enrollments_count || 0
  const isFree = !Number(course.price)
  const seconds = Number(course.lessons_sum_duration) || 0

  return (
    <article className="course-card">
      <div className="course-cover">
        {course.thumbnail ? (
          <img src={course.thumbnail} alt="" loading="lazy" />
        ) : (
          <CraftIcon slug={course.category?.slug} size={64} />
        )}
        {course.category && <span className="course-badge">{course.category.name}</span>}
      </div>

      <div className="course-body">
        <h3>{course.title}</h3>

        {course.instructor && (
          <p className="course-instructor">
            <span aria-hidden="true">{course.instructor.name.charAt(0)}</span>
            {course.instructor.name}
          </p>
        )}

        <p className="course-rating">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
            <path fill="currentColor" d="M10 1.600l2.600 5.300 5.800.8-4.200 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800L1.600 7.700l5.800-.8z" />
          </svg>
          {rating ? (
            <>
              <strong>{rating.toFixed(1)}</strong>
              <span className="visually-hidden"> out of 5</span>
            </>
          ) : (
            <span>New course</span>
          )}
        </p>

        <p className="course-meta">
          <span>{levels[course.level] || course.level}</span>
          {students > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {students.toLocaleString()} {students === 1 ? 'student' : 'students'}
              </span>
            </>
          )}
        </p>

        <p className="course-facts">
          <span className={`course-price${isFree ? ' is-free' : ''}`}>{priceLabel(course.price)}</span>
          {seconds > 0 && (
            <span className="course-duration">
              <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
                <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.500" />
                <path d="M10 5.800V10l2.800 1.800" fill="none" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="visually-hidden">Course length: </span>
              {duration(seconds)}
            </span>
          )}
        </p>
      </div>

      <footer className="course-footer">
        <Link to={to} className="pill-button" aria-label={`View course: ${course.title}`}>
          View Course
        </Link>
      </footer>
    </article>
  )
}
