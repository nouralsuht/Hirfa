import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon'
import { Badge, Confirm, Facts, ListState, Notice, Overlay, PageHead, Pager, SearchBox, Tabs } from '../../components/admin/ui'
import { priceLabel } from '../../components/landing/price'
import { adminService, messageOf } from '../../features/admin/adminService'
import { fetchOverview, selectOverview } from '../../features/admin/adminSlice'
import { count, title } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'
import { duration } from '../../features/learning/format'

// The side panel with the whole course, so the admin can inspect its content.
function CoursePanel({ courseId, onClose }) {
  const details = useLoad(`course-${courseId}`, () => adminService.course(courseId))
  const course = details.data

  return (
    <Overlay side eyebrow="Course" heading={course?.title || 'Course details'} onClose={onClose}>
      {!course ? (
        <ListState loading={details.loading} error={details.error} onRetry={details.reload} />
      ) : (
        <>
          <div className="ad-panel-top">
            <span>{course.category?.name || 'No category'}</span>
            <Badge status={course.status} />
          </div>
          <Facts
            items={[
              ['Instructor', course.instructor ? `${course.instructor.name} (${course.instructor.email})` : '–'],
              ['Price', priceLabel(course.price)],
              ['Level', title(course.level)],
              ['Students', count(course.enrollments_count)],
              ['Reviews', count(course.reviews_count)],
              ['Quizzes', count(course.quizzes?.length)],
              ['Projects', count(course.projects?.length)],
              ['Materials', count(course.materials?.length)],
            ]}
          />
          {course.description && <p className="ad-prose">{course.description}</p>}

          <h3>Lessons</h3>
          {course.sections?.length ? (
            <ol className="ad-outline">
              {course.sections.map((section) => (
                <li key={section.id}>
                  <strong>{section.title}</strong>
                  <ul>
                    {section.lessons.map((lesson) => (
                      <li key={lesson.id}>
                        <span>{lesson.title}</span>
                        {lesson.duration > 0 && <small>{duration(lesson.duration)}</small>}
                      </li>
                    ))}
                    {section.lessons.length === 0 && <li><span className="ad-muted">No lessons in this section.</span></li>}
                  </ul>
                </li>
              ))}
            </ol>
          ) : (
            <p className="ad-muted">This course has no lessons yet.</p>
          )}
        </>
      )}
    </Overlay>
  )
}

export default function AdminCoursesPage() {
  const dispatch = useDispatch()
  const totals = useSelector(selectOverview)?.courses
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState(null)
  const [asking, setAsking] = useState(null) // { course, action }
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)

  const filters = { status, search, page }
  const list = useLoad(JSON.stringify(filters), () => adminService.courses(filters))
  const courses = list.data?.data || []

  function filter(change) {
    change()
    setPage(1)
  }

  async function confirm() {
    const { course, action } = asking
    setBusy(true)
    try {
      await (action === 'archive' ? adminService.archiveCourse(course.id) : adminService.restoreCourse(course.id))
      setNotice({
        tone: 'good',
        text: action === 'archive' ? `"${course.title}" is archived and hidden from the catalog.` : `"${course.title}" is back in the catalog.`,
      })
      list.reload()
      dispatch(fetchOverview())
    } catch (error) {
      setNotice({ tone: 'bad', text: messageOf(error, 'Could not update this course.') })
    } finally {
      setBusy(false)
      setAsking(null)
    }
  }

  return (
    <div className="ad-page">
      <PageHead
        eyebrow={`Catalog Moderation${totals ? ` · ${count(totals.total)} Courses` : ''}`}
        heading="Courses Moderation"
        lead="Inspect every course, archive the problematic ones, and restore archived classes."
      >
        <Link to="/courses" className="pill-button is-outline">
          <AdminIcon name="external" size={18} />
          Public Catalog
        </Link>
      </PageHead>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <Tabs
        label="Course status"
        value={status}
        onChange={(value) => filter(() => setStatus(value))}
        tabs={[
          { value: '', label: 'All Courses', count: totals?.total },
          { value: 'published', label: 'Published', count: totals?.published },
          { value: 'draft', label: 'Draft', count: totals?.draft },
          { value: 'archived', label: 'Archived', count: totals?.archived },
        ]}
      />

      <section className="ad-toolbar">
        <SearchBox value={search} onSearch={(value) => filter(() => setSearch(value))} placeholder="Search by course title…" />
      </section>

      <section className="ad-card is-table">
        {list.loading || list.error || courses.length === 0 ? (
          <ListState loading={list.loading} error={list.error} onRetry={list.reload} empty="No courses match these filters." />
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr><th>Course</th><th>Instructor</th><th>Price</th><th>Students</th><th>Status</th><th className="ad-actions-head">Actions</th></tr>
              </thead>
              <tbody>
                {courses.map((course) => (
                  <tr key={course.id}>
                    <td>
                      <div className="ad-two-lines">
                        <strong>{course.title}</strong>
                        <span>{course.category?.name || 'No category'}</span>
                      </div>
                    </td>
                    <td>{course.instructor?.name || '–'}</td>
                    <td className="ad-number">{priceLabel(course.price)}</td>
                    <td className="ad-number">{count(course.enrollments_count)}</td>
                    <td><Badge status={course.status} /></td>
                    <td>
                      <div className="ad-actions">
                        <button type="button" className="ad-icon-button" onClick={() => setOpenId(course.id)} aria-label={`View ${course.title}`} title="View">
                          <AdminIcon name="eye" />
                        </button>
                        {course.status === 'archived' ? (
                          <button type="button" className="ad-icon-button is-good" onClick={() => setAsking({ course, action: 'restore' })} aria-label={`Restore ${course.title}`} title="Restore">
                            <AdminIcon name="restore" />
                          </button>
                        ) : (
                          <button type="button" className="ad-icon-button is-bad" onClick={() => setAsking({ course, action: 'archive' })} aria-label={`Archive ${course.title}`} title="Archive">
                            <AdminIcon name="archive" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!list.loading && <Pager list={list.data} noun="courses" onChange={setPage} />}
      </section>

      {openId && <CoursePanel courseId={openId} onClose={() => setOpenId(null)} />}

      {asking && (
        <Confirm
          danger={asking.action === 'archive'}
          heading={asking.action === 'archive' ? 'Archive this course?' : 'Restore this course?'}
          text={asking.action === 'archive'
            ? `"${asking.course.title}" will be hidden from the catalog and the instructor cannot publish it again. Enrollments, progress, grades and certificates are kept.`
            : `"${asking.course.title}" will be published in the catalog again.`}
          action={asking.action === 'archive' ? 'Archive course' : 'Restore course'}
          busy={busy}
          onConfirm={confirm}
          onClose={() => setAsking(null)}
        />
      )}
    </div>
  )
}
