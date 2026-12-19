import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import CraftIcon from '../../components/landing/CraftIcon'
import Icon from '../../components/student/Icon'
import StudentHeader from '../../components/student/StudentHeader'
import { selectUser } from '../../features/auth/authSelectors'
import { usePages } from '../../features/admin/usePages'
import { levelNames, shortDate } from '../../features/learning/format'
import { fetchCertificates, fetchMyCourses, selectCertificates, selectMyCourses } from '../../features/learning/learningSlice'

function Cover({ course, size }) {
  return course.thumbnail ? <img src={course.thumbnail} alt="" /> : <CraftIcon slug={course.slug} size={size} />
}

function Bar({ percent }) {
  return (
    <div className="st-bar" role="img" aria-label={`Progress ${percent}%`}>
      <div style={{ width: `${percent}%` }} />
    </div>
  )
}

export default function StudentDashboardPage() {
  const dispatch = useDispatch()
  const location = useLocation()
  const user = useSelector(selectUser)
  const { items: enrollments, status, error } = useSelector(selectMyCourses)
  const certificates = useSelector(selectCertificates)
  // 6 courses on a page: two full rows of three.
  const courses = usePages(enrollments, '', 6)

  useEffect(() => {
    dispatch(fetchMyCourses())
    dispatch(fetchCertificates())
  }, [dispatch])

  // "Certificates" in the top bar scrolls to that section.
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [location.hash, status])

  const loaded = status === 'succeeded' || enrollments.length > 0
  const inProgress = enrollments.filter((item) => item.status === 'active')
  const completedLessons = enrollments.reduce((sum, item) => sum + item.progress.completed_lessons, 0)
  const next = inProgress[0] // the list comes newest first

  const stats = [
    { icon: 'book', value: enrollments.length, label: 'Enrolled Courses' },
    { icon: 'checkCircle', value: completedLessons, label: 'Completed Lessons' },
    { icon: 'award', value: certificates.length, label: 'Certificates Earned' },
    { icon: 'check', value: enrollments.length - inProgress.length, label: 'Completed Courses' },
  ]

  return (
    <div className="site student">
      <StudentHeader active="learning" />

      <main className="site-container st-page">
        <section className="st-stack">
          <div className="st-page-head">
            <div>
              <p className="eyebrow">Your handmade studio</p>
              <h1 className="headline">Welcome back, {user.name.split(' ')[0]}</h1>
              <p className="st-muted">
                {!loaded
                  ? 'Loading your courses…'
                  : inProgress.length > 0
                    ? `You have ${inProgress.length} ${inProgress.length === 1 ? 'course' : 'courses'} in progress. Keep your creative rhythm going.`
                    : 'Pick a course to start making something with your hands.'}
              </p>
            </div>
            <Link to="/courses" className="pill-button is-outline">
              Browse New Courses
            </Link>
          </div>

          <ul className="st-stat-row">
            {stats.map((stat) => (
              <li key={stat.label}>
                <span className="st-round">
                  <Icon name={stat.icon} size={22} />
                </span>
                <div>
                  <strong>{loaded ? stat.value : '–'}</strong>
                  <span>{stat.label}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {error && (
          <p className="st-alert" role="alert">
            {error}{' '}
            <button type="button" onClick={() => dispatch(fetchMyCourses())}>
              Try again
            </button>
          </p>
        )}

        {next && (
          <section className="st-stack is-tight">
            <h2 className="st-title">Continue Learning</h2>
            <div className="st-continue">
              <div className="st-cover">
                <Cover course={next.course} size={64} />
              </div>
              <div className="st-continue-body">
                <div className="st-continue-top">
                  <span className="st-chip">{levelNames[next.course.level] || 'Course'}</span>
                  <span className="st-muted is-small">
                    Lesson {Math.min(next.progress.completed_lessons + 1, next.progress.total_lessons)} of{' '}
                    {next.progress.total_lessons}
                  </span>
                </div>
                <div>
                  <h3>{next.course.title}</h3>
                  {next.course.instructor && <p className="st-muted">with {next.course.instructor.name}</p>}
                </div>
                <div className="st-progress">
                  <p>
                    <span>Course Progress</span>
                    <strong>{next.progress.percent}%</strong>
                  </p>
                  <Bar percent={next.progress.percent} />
                </div>
                <div>
                  <Link to={`/student/courses/${next.course.id}/learn`} className="pill-button">
                    <Icon name="play" size={18} />
                    {next.progress.completed_lessons > 0 ? 'Resume Lesson' : 'Start Course'}
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="st-stack is-tight" id="my-courses">
          <h2 className="st-title">My Courses</h2>

          {!loaded && !error && (
            <div className="st-course-grid" aria-hidden="true">
              <div className="course-skeleton" />
              <div className="course-skeleton" />
              <div className="course-skeleton" />
            </div>
          )}

          {loaded && enrollments.length === 0 && (
            <div className="st-empty">
              <span className="st-round">
                <Icon name="book" size={22} />
              </span>
              <h3>You are not enrolled in a course yet</h3>
              <p>Browse the catalog and enrol in your first course. It will appear here with your progress.</p>
              <Link to="/courses" className="pill-button">
                Explore Courses
              </Link>
            </div>
          )}

          {enrollments.length > 0 && (
            <div className="st-course-grid">
              {courses.visible.map((item) => {
                const isDone = item.status === 'completed'

                return (
                  <article key={item.id} className="st-course">
                    <div>
                      <div className="st-cover">
                        <Cover course={item.course} size={48} />
                      </div>
                      <div className="st-course-body">
                        <span className="st-accent">{levelNames[item.course.level] || 'Course'}</span>
                        <h3>
                          <Link to={`/student/courses/${item.course.id}/learn`}>{item.course.title}</Link>
                        </h3>
                        {item.course.instructor && <span className="st-muted is-small">{item.course.instructor.name}</span>}
                      </div>
                    </div>
                    <div className="st-course-foot">
                      <p>
                        {isDone ? (
                          <span className="st-accent">Completed</span>
                        ) : (
                          <span>
                            {item.progress.completed_lessons}/{item.progress.total_lessons} lessons
                          </span>
                        )}
                        <strong>{item.progress.percent}%</strong>
                      </p>
                      <Bar percent={item.progress.percent} />
                      {isDone && (
                        <Link to={`/student/courses/${item.course.id}/review`} className="st-link">
                          Rate this course <Icon name="arrowRight" size={16} />
                        </Link>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}

          {courses.pages.last_page > 1 && (
            <nav className="st-pager" aria-label="My course pages">
              <button type="button" disabled={courses.pages.current_page === 1} onClick={() => courses.setPage(courses.pages.current_page - 1)}>Previous</button>
              <span>Page {courses.pages.current_page} of {courses.pages.last_page}</span>
              <button type="button" disabled={courses.pages.current_page === courses.pages.last_page} onClick={() => courses.setPage(courses.pages.current_page + 1)}>Next</button>
            </nav>
          )}
        </section>

        <section className="st-stack is-tight" id="certificates">
          <h2 className="st-title">Certificates</h2>

          {certificates.length === 0 ? (
            <p className="st-row-card st-muted">
              Finish every lesson, required quiz and required project of a course to earn its certificate.
            </p>
          ) : (
            certificates.map((certificate) => (
              <div key={certificate.id} className="st-row-card">
                <div className="st-row-main">
                  <span className="st-round">
                    <Icon name="award" size={22} />
                  </span>
                  <div>
                    <h3>{certificate.enrollment?.course?.title} — Certificate of Completion</h3>
                    <span className="st-muted is-small">
                      Issued {shortDate(certificate.issued_at)} · ID {certificate.certificate_code}
                    </span>
                  </div>
                </div>
                <Link to={`/student/certificates/${certificate.id}`} className="pill-button is-outline">
                  View Certificate
                </Link>
              </div>
            ))
          )}
        </section>
      </main>

      <footer className="st-footer">
        <div className="site-container">
          <span>© 2026 Hirfa · The art of learning by hand</span>
          <span>
            <Link to="/courses">Explore Courses</Link>
            <Link to="/terms">Terms</Link>
          </span>
        </div>
      </footer>
    </div>
  )
}
