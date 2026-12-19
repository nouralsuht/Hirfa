import { Link } from 'react-router-dom'
import CraftIcon from './CraftIcon'
import { priceLabel } from './price'

const levels = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }

// The compact course card of the home page.
// course: one item of GET /api/courses.  to: where the title links.
export default function ClassCard({ course, to, saved, onToggleSaved }) {
  const students = course.enrollments_count || 0
  const isFree = !Number(course.price)

  return (
    <article className="class-card">
      <div>
        <div className="class-cover">
          {course.thumbnail ? (
            <img src={course.thumbnail} alt="" loading="lazy" />
          ) : (
            <CraftIcon slug={course.category?.slug} size={56} />
          )}
          {isFree && <span className="class-badge">Free</span>}
        </div>

        <div className="class-body">
          <p className="class-meta">
            <span>
              {students > 0
                ? `${students.toLocaleString()} ${students === 1 ? 'student' : 'students'}`
                : course.category?.name}
            </span>
            <span>{levels[course.level] || course.level}</span>
          </p>
          <h3>
            <Link to={to}>{course.title}</Link>
          </h3>
        </div>
      </div>

      <div className="class-foot">
        <span>{course.instructor ? course.instructor.name : !isFree && priceLabel(course.price)}</span>
        <span className="class-foot-end">
          {course.instructor && !isFree && <strong>{priceLabel(course.price)}</strong>}
          <button type="button" aria-label={`Save course: ${course.title}`} aria-pressed={saved} onClick={onToggleSaved}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
              <path d="M6.5 4h11v16l-5.5-4-5.5 4z" />
            </svg>
          </button>
        </span>
      </div>
    </article>
  )
}
