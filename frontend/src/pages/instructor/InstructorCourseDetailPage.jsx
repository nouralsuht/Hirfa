import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import { Badge, Facts, ListState, Person, StatCard } from '../../components/admin/ui'
import { priceLabel } from '../../components/landing/price'
import { count, money } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { instructorService } from '../../features/instructor/instructorService'
import { clock, duration, levelNames, number, shortDate } from '../../features/learning/format'

// A link into one step of the course builder.
function BuilderLink({ courseId, step, className = 'pill-button is-outline is-small', children }) {
  return (
    <Link to={`/instructor/courses/${courseId}/edit`} state={{ step }} className={className}>
      {children}
    </Link>
  )
}

const plural = (amount, word, many = `${word}s`) => `${count(amount)} ${amount === 1 ? word : many}`

// One course of the instructor: its numbers, what is in it, its students and reviews.
// Editing happens in the course builder.
export default function InstructorCourseDetailPage() {
  const { courseId } = useParams()
  const [collapsedSections, setCollapsedSections] = useState([])

  function toggleSection(sectionId) {
    setCollapsedSections((current) => current.includes(sectionId)
      ? current.filter((id) => id !== sectionId)
      : [...current, sectionId])
  }

  const details = useLoad(`course-${courseId}`, () => instructorService.course(courseId))
  const numbers = useLoad(`course-stats-${courseId}`, () => instructorService.courseStats(courseId))
  const learners = useLoad(`course-students-${courseId}`, () => instructorService.courseStudents(courseId))
  const waiting = useLoad(`course-submissions-${courseId}`, () => instructorService.courseSubmissions(courseId))

  const course = details.data
  if (!course) {
    return (
      <div className="ad-page">
        <ListState loading={details.loading} error={details.error} onRetry={details.reload} />
      </div>
    )
  }

  const stats = numbers.data?.stats
  const reviews = numbers.data?.reviews || []
  const students = learners.data || []
  const pending = waiting.data?.total || 0

  const lessons = course.sections.flatMap((section) => section.lessons)
  const seconds = (list) => list.reduce((sum, lesson) => sum + (lesson.duration || 0), 0)
  const completion = stats && stats.learners > 0 ? `${Math.round((stats.completed / stats.learners) * 100)}%` : '—'

  return (
    <div className="ad-page">
      <Link to="/instructor/courses" className="ad-back">
        <AdminIcon name="arrowLeft" size={18} />
        Back to My Courses
      </Link>

      <header className="ad-head">
        <div>
          <p className="in-detail-tags">
            <Badge status={course.status} />
            <span className="ad-eyebrow">{course.category?.name || 'No category'}</span>
            <span className="ad-muted">Updated {shortDate(course.updated_at)}</span>
          </p>
          <h1>{course.title}</h1>
          {course.description && <p className="ad-lead in-detail-lead">{course.description}</p>}
        </div>
        <div className="ad-head-actions">
          {course.status === 'published' && (
            <Link to={`/courses/${course.id}`} className="pill-button is-outline">
              <AdminIcon name="eye" size={18} />
              Preview Public Page
            </Link>
          )}
          <BuilderLink courseId={course.id} step={1} className="pill-button">
            <AdminIcon name="edit" size={18} />
            Open in Course Builder
          </BuilderLink>
        </div>
      </header>

      <section className="ad-stats is-four" aria-label="Course numbers">
        <StatCard label="Enrolled Students" icon="users" value={stats ? count(stats.learners) : '—'} note={stats ? `${count(stats.completed)} finished the course` : ''} />
        <StatCard label="Course Revenue" icon="card" value={stats ? money(stats.sales_total) : '—'} note={stats ? plural(stats.sales_count, 'paid enrollment') : ''} />
        <StatCard label="Average Rating" icon="spark" value={stats?.average_course_rating ? `${number(stats.average_course_rating)} ★` : '—'} note={stats ? (stats.reviews_count ? `From ${plural(stats.reviews_count, 'review')}` : 'No reviews yet') : ''} />
        <StatCard label="Completion Rate" icon="chart" value={completion} note={`${plural(lessons.length, 'lesson')} · ${duration(seconds(lessons))}`} />
      </section>

      <div className="in-detail">
        <div className="in-detail-main">
          <section className="ad-card">
            <div className="ad-card-head">
              <div>
                <h2>Curriculum & Lessons</h2>
                <p>{plural(course.sections.length, 'section')} · {plural(lessons.length, 'lesson')} · {duration(seconds(lessons))} total</p>
              </div>
              <BuilderLink courseId={course.id} step={2}>
                <AdminIcon name="edit" size={16} />
                Edit Curriculum
              </BuilderLink>
            </div>

            {course.sections.length === 0 && <p className="ad-muted">No sections yet. Add them in the course builder.</p>}

            {course.sections.map((section, index) => (
              <div className="in-module" key={section.id}>
                <div className="in-module-head">
                  <strong>Section {index + 1}: {section.title}</strong>
                  <div className="in-module-head-actions">
                    <span className="ad-muted">{plural(section.lessons.length, 'lesson')} · {duration(seconds(section.lessons))}</span>
                    <button
                      type="button"
                      className={`cb-section-toggle${collapsedSections.includes(section.id) ? '' : ' is-expanded'}`}
                      aria-label={`${collapsedSections.includes(section.id) ? 'Expand' : 'Collapse'} section ${index + 1}`}
                      aria-expanded={!collapsedSections.includes(section.id)}
                      aria-controls={`in-module-lessons-${section.id}`}
                      title={collapsedSections.includes(section.id) ? 'Show lessons' : 'Hide lessons'}
                      disabled={section.lessons.length === 0}
                      onClick={() => toggleSection(section.id)}
                    />
                  </div>
                </div>
                {section.lessons.length > 0 && (
                  <ul id={`in-module-lessons-${section.id}`} hidden={collapsedSections.includes(section.id)}>
                    {section.lessons.map((lesson) => (
                      <li key={lesson.id}>
                        <AdminIcon name="file" size={18} />
                        <span>{lesson.title}</span>
                        {lesson.is_preview && <span className="ad-chip">Free Preview</span>}
                        <span className="ad-muted ad-number">{clock(lesson.duration)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>

          <section className="ad-card">
            <div className="ad-card-head">
              <div>
                <h2>Course Quizzes</h2>
                <p>{plural(course.quizzes.length, 'checkpoint')} attached to this course</p>
              </div>
              <Link to={`/instructor/quizzes/new?course=${course.id}`} className="pill-button is-outline is-small">
                <AdminIcon name="plus" size={16} />
                Add New Quiz
              </Link>
            </div>

            {course.quizzes.length === 0 && <p className="ad-muted">No quizzes yet.</p>}

            <ul className="ad-queue">
              {course.quizzes.map((quiz) => (
                <li key={quiz.id}>
                  <div className="ad-two-lines">
                    <strong>{quiz.title}</strong>
                    <span>
                      {plural(quiz.questions.length, 'question')} · {number(quiz.passing_score)}% to pass · {quiz.is_required ? 'Required' : 'Optional'}
                    </span>
                  </div>
                  <div>
                    <Badge status={quiz.status} />
                    <Link to={`/instructor/quizzes/${quiz.id}`} className="pill-button is-outline is-small">Edit Quiz</Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="ad-card">
            <div className="ad-card-head">
              <div>
                <h2>Course Projects</h2>
                <p>{plural(course.projects.length, 'hands-on assignment')} for student photo submission</p>
              </div>
              <Link to={`/instructor/projects/new?course=${course.id}`} className="pill-button is-outline is-small">
                <AdminIcon name="plus" size={16} />
                Add Project
              </Link>
            </div>

            {course.projects.length === 0 && <p className="ad-muted">No projects yet.</p>}

            <ul className="ad-queue">
              {course.projects.map((project) => (
                <li key={project.id}>
                  <div className="ad-two-lines">
                    <strong>{project.title}</strong>
                    <span>
                      {plural(project.total_stages, 'stage')} · pass {project.passing_grade} of {project.max_grade} · {project.is_required ? 'Required' : 'Optional'}
                    </span>
                  </div>
                  <div>
                    <Link to={`/instructor/projects/${project.id}`} className="pill-button is-outline is-small">Edit Project</Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="in-detail-side">
          <section className="ad-card">
            <div className="ad-card-head">
              <h2>Course Info</h2>
              <BuilderLink courseId={course.id} step={1} className="ad-link">Edit</BuilderLink>
            </div>
            <Facts
              items={[
                ['Price', priceLabel(course.price)],
                ['Skill Level', levelNames[course.level] || course.level],
                ['Category', course.category?.name || '—'],
                ['Materials', plural(course.materials.length, 'item')],
              ]}
            />
          </section>

          <section className="ad-card">
            <div className="ad-card-head">
              <h2>Students</h2>
              <Link to={`/instructor/students?course_id=${course.id}`} className="ad-link">View all ({count(students.length)})</Link>
            </div>

            {pending > 0 && (
              <div className="in-pending">
                <div className="ad-two-lines">
                  <strong>{plural(pending, 'Pending Submission')}</strong>
                  <span>Project photos waiting for your review</span>
                </div>
                <Link to="/instructor/grading" className="pill-button is-small">Grade</Link>
              </div>
            )}

            {!learners.data ? (
              <ListState loading={learners.loading} error={learners.error} onRetry={learners.reload} />
            ) : students.length === 0 ? (
              <p className="ad-muted">No students have enrolled yet.</p>
            ) : (
              <ul className="ad-queue">
                {students.slice(0, 6).map((entry) => (
                  <li key={entry.student.id}>
                    <Person name={entry.student.name} detail={`Joined ${shortDate(entry.enrolled_at)}`} />
                    <span className="ad-chip">{entry.progress.percent}%</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="ad-card">
            <div className="ad-card-head">
              <h2>Recent Reviews</h2>
            </div>
            {!numbers.data ? (
              <ListState loading={numbers.loading} error={numbers.error} onRetry={numbers.reload} />
            ) : reviews.length === 0 ? (
              <p className="ad-muted">No reviews yet.</p>
            ) : (
              <ul className="in-reviews">
                {reviews.slice(0, 4).map((review) => (
                  <li key={review.id}>
                    <div>
                      <strong>{review.student?.name || 'Student'}</strong>
                      <span>{number(review.course_rating)} ★</span>
                    </div>
                    {review.comment && <p>"{review.comment}"</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}
